import { getStore } from '@netlify/blobs';

export const extensionId = 'aemijichdmmlihokhlianpllklnjnnfm';
export const readScope = 'https://www.googleapis.com/auth/chromewebstore.readonly';
export const snapshotKey = 'confirmed-versions';
const versionPattern = /^\d{1,5}(?:\.\d{1,5}){0,3}$/;
const activeStates = new Set(['PENDING_REVIEW', 'STAGED', 'PUBLISHED_TO_TESTERS']);
const submittedStates = new Set([...activeStates, 'REJECTED', 'CANCELLED']);

export function statusStore() {
  return getStore({ name: 'chrome-store-status', consistency: 'strong' });
}

export function checkedToken(token) {
  if (token?.scope !== readScope || typeof token.access_token !== 'string' || !token.access_token) {
    throw new Error('Chrome Web Store OAuth must grant only the read-only scope');
  }
  return token;
}

export async function requestToken(params) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams(params), signal: AbortSignal.timeout(8000), redirect: 'error'
  });
  if (!response.ok) throw new Error(`Google token endpoint returned HTTP ${response.status}`);
  const token = await response.json().catch(() => null);
  return checkedToken(token);
}

export async function fetchStoreStatus(publisherId, accessToken) {
  if (!/^[\w-]{1,128}$/.test(publisherId)) throw new Error('Invalid Chrome Web Store publisher ID');
  const response = await fetch(
    `https://chromewebstore.googleapis.com/v2/publishers/${publisherId}/items/${extensionId}:fetchStatus`,
    { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000), redirect: 'error' }
  );
  if (!response.ok) throw new Error(`Chrome Web Store API returned HTTP ${response.status}`);
  const status = await response.json().catch(() => null);
  if (status?.itemId !== extensionId) throw new Error('Store response did not identify the expected extension');
  return status;
}

function versionsFor(revision) {
  return (Array.isArray(revision?.distributionChannels) ? revision.distributionChannels : [])
    .map(channel => channel?.crxVersion).filter(version => typeof version === 'string' && versionPattern.test(version));
}

export function confirmedVersions(status, previous, checkedAt = new Date().toISOString()) {
  const published = status.publishedItemRevisionStatus;
  const submitted = status.submittedItemRevisionStatus;
  const current = new Map();
  const pending = submittedStates.has(submitted?.state) ? versionsFor(submitted) : [];
  const released = ['PUBLISHED', 'PUBLISHED_TO_TESTERS'].includes(published?.state) ? versionsFor(published) : [];
  for (const version of pending) current.set(version, submitted.state);
  for (const version of released) {
    // A tester channel must not mask a pending public submission of the same version.
    if (published.state === 'PUBLISHED' || !current.has(version)) current.set(version, published.state);
  }
  if (!current.size) throw new Error('Chrome Web Store did not report a versioned status');

  const versions = { ...previous?.versions };
  for (const [version, value] of current) {
    const prior = versions[version];
    if (prior?.state !== value && prior?.state !== 'PUBLISHED') {
      versions[version] = { state: value, observedAt: checkedAt };
    }
  }
  // A completed or removed submission is no longer an active review. Keep
  // the last good record when Google omits version data from an active revision.
  if ((!submitted || pending.length) && (!published || released.length)) {
    for (const [version, prior] of Object.entries(versions)) {
      if (!current.has(version) && activeStates.has(prior.state)) {
        versions[version] = { state: 'INACTIVE', observedAt: checkedAt };
      }
    }
  }
  const recent = Object.entries(versions).sort((a, b) => b[1].observedAt.localeCompare(a[1].observedAt)).slice(0, 256);
  const publicVersions = published?.state === 'PUBLISHED' ? released : [];
  return { checkedAt, publicVersions, versions: Object.fromEntries(recent) };
}

export async function syncConfirmedStoreStatus() {
  const secret = Netlify.env.get('GMAIL_PRO_STORE_OAUTH');
  if (!secret) return true;
  let stage = 'read credentials';
  try {
    const { publisherId, clientId, clientSecret, refreshToken } = JSON.parse(secret);
    if (!publisherId || !clientId || !clientSecret || !refreshToken) throw new Error('Missing OAuth configuration');
    const store = statusStore();
    stage = 'read saved status';
    const previous = await store.getWithMetadata(snapshotKey, { type: 'json' });
    stage = 'refresh read-only authorization';
    const { access_token } = await requestToken({
      client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token'
    });
    stage = 'read Chrome Web Store status';
    const status = await fetchStoreStatus(publisherId, access_token);
    stage = 'save confirmed status';
    const { modified } = await store.setJSON(snapshotKey, confirmedVersions(status, previous?.data),
      previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true });
    if (modified) console.info('Chrome Web Store status snapshot refreshed');
    return true;
  } catch {
    // Keep the last confirmed snapshot and avoid logging any OAuth or API payload.
    console.error(`Chrome Web Store status sync failed during: ${stage}`);
    return false;
  }
}

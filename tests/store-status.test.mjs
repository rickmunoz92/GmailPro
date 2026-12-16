import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmedVersions, checkedToken, readScope } from '../website/lib/store-status.mjs';

const revision = (state, ...versions) => ({
  state, distributionChannels: versions.map(crxVersion => ({ crxVersion }))
});
const day = '2026-12-10T05:00:00.000Z';
const later = '2026-12-11T05:00:00.000Z';

test('keeps the first observed approval and advances the matching version to published', () => {
  const approved = {
    publishedItemRevisionStatus: revision('PUBLISHED', '1.0.15'),
    submittedItemRevisionStatus: revision('STAGED', '1.0.17')
  };
  const first = confirmedVersions(approved, undefined, day);
  assert.deepEqual(first.versions['1.0.17'], { state: 'STAGED', observedAt: day });
  assert.deepEqual(confirmedVersions(approved, first, later).versions, first.versions);

  const published = confirmedVersions({ publishedItemRevisionStatus: revision('PUBLISHED', '1.0.17') }, first, later);
  assert.deepEqual(published.versions['1.0.17'], { state: 'PUBLISHED', observedAt: later });
  assert.equal(published.versions['1.0.15'].state, 'PUBLISHED');
  assert.equal(confirmedVersions(approved, published, later).versions['1.0.17'].state, 'PUBLISHED');
});

test('keeps a last confirmed approval when a pending revision has no version', () => {
  const previous = { versions: { '1.0.17': { state: 'STAGED', observedAt: day } } };
  const status = { publishedItemRevisionStatus: revision('PUBLISHED', '1.0.15') };
  assert.equal(confirmedVersions({ ...status, submittedItemRevisionStatus: revision('PENDING_REVIEW') },
    previous, later).versions['1.0.17'].state, 'STAGED');
  assert.equal(confirmedVersions(status, previous, later).versions['1.0.17'].state, 'INACTIVE');
  assert.throws(() => confirmedVersions({ submittedItemRevisionStatus: revision('STAGED', 'unknown') }, previous, later),
    /versioned status/);
});

test('rejects OAuth tokens with write access or an unknown scope', () => {
  const token = { access_token: 'fixture-token', scope: readScope };
  assert.equal(checkedToken(token), token);
  assert.throws(() => checkedToken({ ...token, scope: `${readScope} https://www.googleapis.com/auth/chromewebstore` }));
  assert.throws(() => checkedToken({ ...token, scope: undefined }));
});

test('distinguishes public versions, tester releases, replacements and unsuccessful reviews', () => {
  const publishedItemRevisionStatus = revision('PUBLISHED', '1.0.15');
  const staged = confirmedVersions({ publishedItemRevisionStatus,
    submittedItemRevisionStatus: revision('STAGED', '1.0.17') }, undefined, day);
  const pending = confirmedVersions({ publishedItemRevisionStatus,
    submittedItemRevisionStatus: revision('PENDING_REVIEW', '1.0.18') }, staged, later);
  assert.deepEqual(pending.publicVersions, ['1.0.15']);
  assert.equal(pending.versions['1.0.17'].state, 'INACTIVE');
  assert.equal(pending.versions['1.0.18'].state, 'PENDING_REVIEW');
  for (const state of ['CANCELLED', 'REJECTED', 'PUBLISHED_TO_TESTERS']) {
    const result = confirmedVersions({ publishedItemRevisionStatus,
      submittedItemRevisionStatus: revision(state, '1.0.18') }, pending, later);
    assert.equal(result.versions['1.0.18'].state, state);
    assert.deepEqual(result.publicVersions, ['1.0.15']);
  }
  const testers = confirmedVersions({ publishedItemRevisionStatus: revision('PUBLISHED_TO_TESTERS', '1.0.18') }, pending, later);
  assert.deepEqual(testers.publicVersions, []);
  assert.equal(testers.versions['1.0.18'].state, 'PUBLISHED_TO_TESTERS');
  const live = confirmedVersions({ publishedItemRevisionStatus: revision('PUBLISHED', '1.0.18') }, testers, later);
  assert.deepEqual(live.publicVersions, ['1.0.18']);
  assert.equal(live.versions['1.0.15'].state, 'PUBLISHED');
  assert.equal(live.versions['1.0.18'].state, 'PUBLISHED');
});

test('an unknown revision state cannot silently close a pending review', () => {
  const result = confirmedVersions({
    publishedItemRevisionStatus: revision('PUBLISHED', '1.0.15'),
    submittedItemRevisionStatus: revision('ITEM_STATE_UNSPECIFIED', '1.0.18')
  }, { versions: { '1.0.18': { state: 'PENDING_REVIEW', observedAt: day } } }, later);
  assert.equal(result.versions['1.0.18'].state, 'PENDING_REVIEW');
});

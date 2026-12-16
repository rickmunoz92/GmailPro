import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { fetchStoreStatus, readScope, requestToken } from '../website/lib/store-status.mjs';

const [clientFile, publisherId] = process.argv.slice(2);
if (!clientFile || !/^[\w-]{1,128}$/.test(publisherId ?? '')) {
  console.error('Usage: node scripts/connect-store-status.mjs <desktop-client.json> <publisher-id>');
  process.exit(1);
}
const { installed } = await readFile(clientFile, 'utf8').then(JSON.parse).catch(() => ({}));
if (!installed?.client_id || !installed.client_secret) throw new Error('Use a Google Desktop OAuth client JSON file');
const clientId = installed.client_id;
const clientSecret = installed.client_secret;
const cli = fileURLToPath(new URL('../node_modules/netlify-cli/bin/run.js', import.meta.url));
const siteId = 'eeedc220-c1b7-499c-bfb6-5f47acb5537a';
const accountId = '68ae4f9b3433354ea443d4b9';
const key = 'GMAIL_PRO_STORE_OAUTH';
// Netlify Free uses all scopes permitted for secrets. Only set a production value.
const scopes = ['builds', 'functions', 'runtime'];

async function netlifyAPI(method, data, allowMissing = false) {
  // Pass the secret over stdin so it stays out of the shell and OS command line.
  const runner = `
    import { readFileSync } from 'node:fs';
    import { pathToFileURL } from 'node:url';
    const [cli, method] = process.argv.slice(1);
    process.argv.splice(0, process.argv.length, process.execPath, cli, 'api', method, '--data', readFileSync(0, 'utf8'));
    await import(pathToFileURL(cli));
  `;
  const child = spawn(process.execPath, ['--input-type=module', '-e', runner, cli, method],
    { stdio: ['pipe', 'pipe', 'pipe'] });
  const done = once(child, 'close');
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.stdin.end(JSON.stringify(data));
  const [exitCode] = await done;
  if (allowMissing && exitCode !== 0 && /404|not found/i.test(stderr + stdout)) return null;
  if (exitCode !== 0) throw new Error(`Netlify ${method} failed`);
  try { return JSON.parse(stdout); }
  catch { throw new Error(`Netlify did not return metadata for ${method}`); }
}

async function saveSecret(value) {
  const params = { accountId, siteId, key };
  const existing = await netlifyAPI('getEnvVar', params, true);
  const secret = {
    key, is_secret: true, scopes, values: [{ context: 'production', value: JSON.stringify(value) }]
  };
  if (existing) await netlifyAPI('updateEnvVar', { ...params, body: secret });
  else await netlifyAPI('createEnvVars', { accountId, siteId, body: [secret] });
  const saved = await netlifyAPI('getEnvVar', params);
  if (saved?.key !== key || saved.is_secret !== true || !saved.scopes?.includes('functions') ||
      saved.scopes.includes('post_processing') ||
      saved.values?.length !== 1 || saved.values[0].context !== 'production') {
    throw new Error('Netlify did not confirm the production-only secret');
  }
}

const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(32).toString('base64url');
let origin;
let used = false;
const server = createServer(async (request, response) => {
  const path = new URL(request.url, origin);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Referrer-Policy', 'no-referrer');
  if (request.method === 'GET' && path.pathname === '/start' && !used) {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: clientId, redirect_uri: origin + '/callback', response_type: 'code',
      scope: readScope, access_type: 'offline', prompt: 'consent', state,
      code_challenge: challenge, code_challenge_method: 'S256'
    });
    response.writeHead(302, { Location: url.toString() }).end();
    return;
  }
  if (request.method !== 'GET' || path.pathname !== '/callback' || path.searchParams.get('state') !== state || used) {
    response.writeHead(404).end('No active Gmail Pro authorization here.');
    return;
  }
  used = true;
  clearTimeout(deadline);
  try {
    const code = path.searchParams.get('code');
    if (!code) throw new Error('Google authorization was declined or incomplete');
    const credential = await requestToken({ client_id: clientId, client_secret: clientSecret,
      redirect_uri: origin + '/callback', grant_type: 'authorization_code', code_verifier: verifier, code });
    if (!credential.refresh_token) throw new Error('Google did not grant offline access');
    const refreshed = await requestToken({ client_id: clientId, client_secret: clientSecret,
      grant_type: 'refresh_token', refresh_token: credential.refresh_token });
    await fetchStoreStatus(publisherId, refreshed.access_token);
    await saveSecret({ publisherId, clientId, clientSecret, refreshToken: credential.refresh_token });
    console.log('Verified Google read-only access and saved the production-only Netlify secret.');
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('Gmail Pro Store authorization verified. You can close this tab.');
  } catch (error) {
    console.error(error.message);
    response.writeHead(502, { 'Content-Type': 'text/plain' }).end('Gmail Pro could not finish setup. See the local setup result.');
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
origin = `http://127.0.0.1:${server.address().port}`;
const deadline = setTimeout(() => {
  console.error('Google authorization expired. Start setup again.');
  process.exitCode = 1;
  server.close();
}, 15 * 60 * 1000);
console.log(`Open ${origin}/start in the Gmail Pro publisher's Chrome profile and review Google's read-only consent prompt.`);

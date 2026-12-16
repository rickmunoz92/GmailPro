import { syncConfirmedStoreStatus } from '../../lib/store-status.mjs';

export default async function syncStoreStatus(_request, context) {
  if (context.deploy.context !== 'production') return new Response(null, { status: 204 });
  const ok = await syncConfirmedStoreStatus();
  return new Response(null, { status: ok ? 204 : 503 });
}

export const config = { schedule: '17,47 * * * *' };

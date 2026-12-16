import { syncConfirmedStoreStatus } from '../../lib/store-status.mjs';

export default async function refreshAfterProductionDeploy(request) {
  const { payload } = await request.json();
  if (payload?.context !== 'production') return new Response(null, { status: 204 });
  const ok = await syncConfirmedStoreStatus();
  return new Response(null, { status: ok ? 204 : 503 });
}

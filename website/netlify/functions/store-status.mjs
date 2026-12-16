import { snapshotKey, statusStore } from '../../lib/store-status.mjs';

export default async function storeStatus() {
  try {
    const snapshot = await statusStore().get(snapshotKey, { type: 'json' });
    return Response.json(snapshot ?? { versions: {} }, {
      headers: {
        'Cache-Control': 'public, max-age=120',
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=300, stale-while-revalidate=300',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch {
    return Response.json({ versions: {} }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

export const config = { path: '/api/store-status', method: 'GET' };

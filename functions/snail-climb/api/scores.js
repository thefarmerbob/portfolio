// Snail Climb leaderboard at maradumitru.com/snail-climb/api/scores.
// Forwards to the Vercel function (which holds the Neon database), so the
// scoreboard stays shared and no database secret lives in this repo.
const UPSTREAM = 'https://snail-climb.vercel.app/api/scores';

export async function onRequest({ request }) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
  }
  const init = { method: request.method, headers: { 'Content-Type': 'application/json' } };
  if (request.method === 'POST') init.body = await request.text();
  try {
    const r = await fetch(UPSTREAM, init);
    return new Response(await r.text(), {
      status: r.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'leaderboard unreachable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

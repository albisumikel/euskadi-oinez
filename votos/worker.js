// Ratings for Euskadi oinez. A Cloudflare Worker with a small D1 database, free plan. No accounts, no names, no addresses kept.
//   GET  /v1            {"txindoki":[votes, sum], ...}
//   POST /v1/<route>    {s: 1..5, d: device id, t: Turnstile token}  ->  {n, sum, mine}
// One vote per device and route: voting again changes the vote. The device is a random number that the browser keeps and
// that a cookie of this server backs up. A second limit per connection stops anyone clearing it again and again.
const ORIGINS = ['https://euskadioinez.com', 'https://www.euskadioinez.com'];
const PER_ROUTE = 4, PER_DAY = 40;   // new votes from one connection in a day: a family or a bar on one wifi is fine, a script is not
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function mac(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text))).slice(0, 32);
}
// an IPv6 line owns a whole /64: count it as one
const net = ip => ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', ok = ORIGINS.includes(origin) || (env.DEV && /^http:\/\/localhost:\d+$/.test(origin));
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0], 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' };
    const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...cors, ...h } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    try {
      if (req.method === 'GET' && url.pathname === '/v1') {
        const { results } = await env.DB.prepare('SELECT route, COUNT(*) n, SUM(stars) s FROM votes GROUP BY route').all();
        return json(Object.fromEntries(results.map(r => [r.route, [r.n, r.s]])), 200, { 'Cache-Control': 'public, max-age=120' });
      }
      const m = url.pathname.match(/^\/v1\/([a-z0-9-]{2,40})$/);
      if (req.method !== 'POST' || !m) return json({ e: 'no' }, 404);
      if (!ok) return json({ e: 'origin' }, 403);
      const b = await req.json().catch(() => ({})), route = m[1], stars = b.s, cookie = (req.headers.get('Cookie') || '').match(/(?:^|; )eo_d=([0-9a-f-]{36})/)?.[1];
      if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !/^[0-9a-f-]{36}$/.test(b.d || '')) return json({ e: 'bad' }, 400);
      if (!env.ROUTES.split(',').includes(route)) return json({ e: 'route' }, 404);
      const ip = req.headers.get('CF-Connecting-IP') || '0';
      const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', String(b.t || '').slice(0, 2048)); f.append('remoteip', ip);
      const v = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f })).json();
      if (!v.success || (!env.DEV && v.hostname && !ORIGINS.includes('https://' + v.hostname))) return json({ e: 'robot' }, 403);
      const id = cookie || b.d, dev = await mac(env.SALT, 'd' + id), day = new Date().toISOString().slice(0, 10), line = await mac(env.SALT, 'n' + day + net(ip));
      const old = await env.DB.prepare('SELECT stars FROM votes WHERE route=? AND device=?').bind(route, dev).first();
      if (!old) {
        // counted first, so that votes sent at the same time cannot slip through together
        const [a, c] = await env.DB.batch([route, '*'].map(k => env.DB.prepare('INSERT INTO limits(day,line,route,n) VALUES(?,?,?,1) ON CONFLICT(day,line,route) DO UPDATE SET n=n+1 RETURNING n').bind(day, line, k)));
        if (a.results[0].n > PER_ROUTE || c.results[0].n > PER_DAY) return json({ e: 'many' }, 429);
      }
      await env.DB.prepare('INSERT INTO votes(route,device,stars,day) VALUES(?,?,?,?) ON CONFLICT(route,device) DO UPDATE SET stars=excluded.stars, day=excluded.day').bind(route, dev, stars, day).run();
      ctx.waitUntil(env.DB.prepare('DELETE FROM limits WHERE day<>?').bind(day).run());
      const t = await env.DB.prepare('SELECT COUNT(*) n, SUM(stars) s FROM votes WHERE route=?').bind(route).first();
      return json({ n: t.n, sum: t.s, mine: stars }, 200, { 'Set-Cookie': `eo_d=${id}; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Lax` });
    } catch (e) { return json({ e: 'fail' }, 500); }
  }
};

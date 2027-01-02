// Ratings for Euskadi oinez. A Cloudflare Worker with a small D1 database, free plan. No accounts, no names, no addresses kept.
//   GET  /v1            {"txindoki":[votes, sum], ...}
//   GET  /v1/pase       {k}: a signed pass with the time, asked for when the stars come into view
//   POST /v1/<route>    {s: 1..5, d: device id, k: pass}  ->  {n, sum, mine}
// One vote per device and route: voting again changes the vote. The device is a random number that the browser keeps and
// that a cookie of this server backs up. A second limit per connection stops anyone clearing it again and again.
// Robots: a vote needs a pass that is at least a second and a half old, it has to come from our pages, and machines in
// data centres, where robots live, cannot vote. Nothing is asked of the visitor and nothing is loaded from anyone else.
const ORIGINS = ['https://euskadioinez.com', 'https://www.euskadioinez.com'];
const PER_ROUTE = 4, PER_DAY = 40;   // new votes from one connection in a day: a family or a bar on one wifi is fine, a script is not
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function mac(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text))).slice(0, 32);
}
// an IPv6 line owns a whole /64: count it as one
const net = ip => ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
const YOUNG = 1500, OLD = 6 * 3600e3, TEST = 'prueba';   // TEST: a route that only the installer uses; its votes are never shown
const HOSTING = /amazon|\baws\b|google cloud|google llc|microsoft|azure|digitalocean|\bovh|hetzner|linode|akamai connected cloud|vultr|choopa|constant company|contabo|scaleway|online s\.?a\.?s|leaseweb|oracle|alibaba|tencent|huawei cloud|hostinger|\bionos\b|m247|datacamp|colocrossing|hostwinds|kamatera|upcloud/i;
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', ok = ORIGINS.includes(origin) || (env.DEV && /^http:\/\/localhost:\d+$/.test(origin));
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0], 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' };
    const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...cors, ...h } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    try {
      if (req.method === 'GET' && url.pathname === '/v1') {
        const { results } = await env.DB.prepare('SELECT route, COUNT(*) n, SUM(stars) s FROM votes WHERE route<>? GROUP BY route').bind(TEST).all();
        return json(Object.fromEntries(results.map(r => [r.route, [r.n, r.s]])), 200, { 'Cache-Control': 'public, max-age=120' });
      }
      if (req.method === 'GET' && url.pathname === '/v1/pase') { const t = Date.now().toString(36); return json({ k: t + '.' + await mac(env.SALT, 'p' + t) }, 200, { 'Cache-Control': 'no-store' }); }
      const m = url.pathname.match(/^\/v1\/([a-z0-9-]{2,40})$/);
      if (req.method !== 'POST' || !m) return json({ e: 'no' }, 404);
      if (!ok) return json({ e: 'origin' }, 403);
      const b = await req.json().catch(() => ({})), route = m[1], stars = b.s, cookie = (req.headers.get('Cookie') || '').match(/(?:^|; )eo_d=([0-9a-f-]{36})/)?.[1];
      if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !/^[0-9a-f-]{36}$/.test(b.d || '')) return json({ e: 'bad' }, 400);
      if (route !== TEST && !env.ROUTES.split(',').includes(route)) return json({ e: 'route' }, 404);
      const ip = req.headers.get('CF-Connecting-IP') || '0';
      if (b.k) {
        const [t, sig] = String(b.k).slice(0, 80).split('.'), age = Date.now() - parseInt(t, 36);
        if (sig !== await mac(env.SALT, 'p' + t)) return json({ e: 'robot' }, 403);
        if (!(age >= YOUNG && age <= OLD)) return json({ e: 'pase' }, 403);   // the page asks for another one and tries again
        if (route !== TEST && HOSTING.test(req.cf?.asOrganization || '')) return json({ e: 'robot' }, 403);
      } else {
        // pages kept from the first version still bring a Turnstile token instead
        if (!b.t || !env.TURNSTILE_SECRET) return json({ e: 'robot' }, 403);
        const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', String(b.t).slice(0, 2048)); f.append('remoteip', ip);
        const v = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f })).json();
        if (!v.success || (!env.DEV && v.hostname && !ORIGINS.includes('https://' + v.hostname))) return json({ e: 'robot' }, 403);
      }
      const id = cookie || b.d, dev = await mac(env.SALT, 'd' + id), day = new Date().toISOString().slice(0, 10), line = await mac(env.SALT, 'n' + day + net(ip));
      const old = await env.DB.prepare('SELECT stars FROM votes WHERE route=? AND device=?').bind(route, dev).first();
      if (!old) {
        // counted first, so that votes sent at the same time cannot slip through together
        const [a, c] = await env.DB.batch([route, '*'].map(k => env.DB.prepare('INSERT INTO limits(day,line,route,n) VALUES(?,?,?,1) ON CONFLICT(day,line,route) DO UPDATE SET n=n+1 RETURNING n').bind(day, line, k)));
        if (a.results[0].n > PER_ROUTE || c.results[0].n > PER_DAY) return json({ e: 'many' }, 429);
      }
      const [, c] = await env.DB.batch([env.DB.prepare('INSERT INTO votes(route,device,stars,day) VALUES(?,?,?,?) ON CONFLICT(route,device) DO UPDATE SET stars=excluded.stars, day=excluded.day').bind(route, dev, stars, day),
        env.DB.prepare('SELECT COUNT(*) n, SUM(stars) s FROM votes WHERE route=?').bind(route)]), t = c.results[0];
      ctx.waitUntil(env.DB.prepare('DELETE FROM limits WHERE day<>?').bind(day).run());
      return json({ n: t.n, sum: t.s, mine: stars }, 200, { 'Set-Cookie': `eo_d=${id}; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Lax` });
    } catch (e) { return json({ e: 'fail' }, 500); }
  }
};

// Works without coverage: the app itself plus every saved route (its page, aerial photo, relief and pictures).
const V='__V__',CORE='core-'+V,SAVED='saved-1';
const FILES=['./','app.css?v='+V,'app.js?v='+V,'content.js?v='+V,'map.js?v='+V,'xp.js?v='+V,'malla.js?v='+V,'cima.js?v='+V,'mas.js?v='+V,'opendata.json?v='+V,'stage.js?v='+V,'mt.json?v='+V,'data.js?v='+V,'routes.json?v='+V,'wl.json?v='+V,'ph/index.json?v='+V,'fonts/archivo.woff2','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/lines/LineSegments2.js','vendor/lines/LineSegmentsGeometry.js','vendor/lines/LineMaterial.js','vendor/DRACOLoader.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('core-')&&x!==CORE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const page=u=>!/\.[a-z0-9]+$/i.test(u.pathname);
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 // pages: always the newest when there is a connection; without one, the saved copy (any page can open any address)
 if(r.mode==='navigate'||page(u)){e.respondWith((async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);try{return await fetch(r.url,{signal:c.signal,credentials:'same-origin'})}catch(x){return (await caches.open(CORE)).match('./')}finally{clearTimeout(t)}})());return}
 e.respondWith((async()=>{const m=await (await caches.open(CORE)).match(r)||await (await caches.open(SAVED)).match(r,{ignoreSearch:true});return m||fetch(r)})())});
self.addEventListener('message',e=>{const m=e.data||{};if(m.type==='save')e.waitUntil(save(m,e.source));if(m.type==='drop')e.waitUntil(drop(m.id))});
async function save(m,client){let ok=true;try{const c=await caches.open(SAVED);let hd=null;try{hd=await (await fetch('hd/index.json')).json()}catch(x){}
  const list=[];for(const u of m.urls){if(u.startsWith('@pack/')){const id=u.slice(6),p=hd?.pack?.[id];if(p)list.push(`hd/p_${id}.jpg`,`hd/${p.hf}.png`)}else if(/\.[a-z0-9]+$/i.test(u))list.push(u)}
  for(const u of list)if(!await c.match(u)){const r=await fetch(u);if(r.ok)await c.put(u,r);else if(!/^ph\/t\//.test(u))ok=false}
  await c.put('_/'+m.id,new Response(JSON.stringify(list)))}catch(x){ok=false}client?.postMessage({type:'saved',id:m.id,ok})}
// free the space of a route nobody keeps any more; files shared with another saved route stay
async function drop(id){const c=await caches.open(SAVED),k='_/'+id,r=await c.match(k);if(!r)return;const mine=await r.json();await c.delete(k);const keep=new Set();for(const q of await c.keys())if(q.url.includes('/_/'))for(const u of await (await c.match(q)).json())keep.add(u);for(const u of mine)if(!keep.has(u)&&/^(hd\/[ph]_|ph\/|mt\/)/.test(u))await c.delete(u)}

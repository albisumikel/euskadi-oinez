// node prueba.mjs (needs miniflare): the Worker with a real local D1 and a stand-in for Turnstile
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import assert from 'assert';
const {Miniflare,Response}=createRequire(path.join(process.cwd(),'x.js'))('miniflare'),here=path.dirname(new URL(import.meta.url).pathname);
const mf=new Miniflare({modules:true,script:fs.readFileSync(here+'/../worker.js','utf8'),compatibilityDate:'2026-06-01',d1Databases:['DB'],bindings:{DEV:'1',SALT:'x',TURNSTILE_SECRET:'s',ROUTES:'txindoki,jata'},
 outboundService:async r=>{const t=await r.text();return Response.json({success:/good/.test(t),hostname:'euskadioinez.com'})}});
const db=await mf.getD1Database('DB');for(const q of fs.readFileSync(here+'/../esquema.sql','utf8').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(q).run();
const O='https://euskadioinez.com',uid=()=>crypto.randomUUID(),post=(r,b,h={})=>mf.dispatchFetch('https://v/v1/'+r,{method:'POST',headers:{Origin:O,'CF-Connecting-IP':'1.1.1.1',...h},body:JSON.stringify(b)});
const all=async()=>(await mf.dispatchFetch('https://v/v1')).json();
let d=uid(),r=await post('txindoki',{s:5,d,t:'good'});assert.equal(r.status,200);assert.deepEqual(await r.json(),{n:1,sum:5,mine:5});const ck=r.headers.get('set-cookie').split(';')[0];assert(/HttpOnly/.test(r.headers.get('set-cookie')));
r=await post('txindoki',{s:3,d,t:'good'});assert.deepEqual(await r.json(),{n:1,sum:3,mine:3});                      // same device: changes its vote
r=await post('txindoki',{s:1,d:uid(),t:'good'},{Cookie:ck});assert.deepEqual(await r.json(),{n:1,sum:1,mine:1});   // browser data cleared, cookie still there
assert.equal((await post('txindoki',{s:5,d:uid(),t:'bot'})).status,403);
assert.equal((await post('txindoki',{s:5,d:uid(),t:'good'},{Origin:'https://evil.com'})).status,403);
for(const s of [0,6,2.5,'5',null])assert.equal((await post('txindoki',{s,d:uid(),t:'good'})).status,400);
assert.equal((await post('nada',{s:5,d:uid(),t:'good'})).status,404);
const many=await Promise.all([...Array(20)].map(()=>post('txindoki',{s:5,d:uid(),t:'good'})));assert.equal(many.filter(x=>x.status===200).length,3);assert.equal(many.filter(x=>x.status===429).length,17);
assert.deepEqual(await all(),{txindoki:[4,16]});
for(let i=0;i<4;i++)await post('jata',{s:4,d:uid(),t:'good'},{'CF-Connecting-IP':'2001:db8:1:2:'+i+'::1'});assert.equal((await post('jata',{s:4,d:uid(),t:'good'},{'CF-Connecting-IP':'2001:db8:1:2:99::1'})).status,429);
const raw=JSON.stringify((await db.prepare('select * from votes').all()).results)+JSON.stringify((await db.prepare('select * from limits').all()).results);assert(!raw.includes('1.1.1.1')&&!raw.includes(d));
// the pass of the current version
const pase=async()=>(await (await mf.dispatchFetch('https://v/v1/pase')).json()).k,H2={'CF-Connecting-IP':'9.9.9.9'};let k=await pase();d=uid();
assert.deepEqual(await (await post('jata',{s:5,d,k},H2)).json(),{e:'pase'});await new Promise(r=>setTimeout(r,1600));
assert.equal((await post('jata',{s:5,d,k:k+'0'},H2)).status,403);assert.equal((await post('jata',{s:5,d,k:'0.'+k.split('.')[1]},H2)).status,403);assert.equal((await post('jata',{s:5,d},H2)).status,403);
r=await post('jata',{s:5,d,k},H2);assert.equal(r.status,200);assert.deepEqual(await r.json(),{n:5,sum:21,mine:5});assert.deepEqual(await (await post('jata',{s:2,d,k},H2)).json(),{n:5,sum:18,mine:2});
const cf=o=>mf.dispatchFetch('https://v/v1/jata',{method:'POST',headers:{Origin:O,'CF-Connecting-IP':'8.8.4.4'},body:JSON.stringify({s:5,d:uid(),k}),cf:{asOrganization:o}});
assert.equal((await cf('Hetzner Online GmbH')).status,403);assert.equal((await cf('Euskaltel S.A.')).status,200);
assert.equal((await post('prueba',{s:5,d:uid(),k},H2)).status,200);assert(!('prueba' in await all()));
console.log('todo bien');await mf.dispose();

// The photographic 3D mesh of Euskadi (flights of 2025 and 2026), streamed live from geoEuskadi's public I3S scene service.
// © Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi, CC BY 4.0. https://www.geo.euskadi.eus/escenas-3d/webgeo00-content/es/
// Each sheet is a tree of small meshes, from a whole district to a single farmhouse at 8 cm a pixel. Only the pieces the camera needs are fetched.
// If the service does not answer, nothing here shows and the map keeps its own relief.
import { DRACOLoader } from './vendor/DRACOLoader.js';
const SRV='https://www.geo.euskadi.eus/server/rest/services/I3S_';
// sheet: west, south, east, north in web mercator metres
const SHEETS={'037':[-354920,5362691,-317617,5382937],'038':[-317851,5362635,-280487,5384001],'039':[-280844,5362700,-269029,5372364],'040':[-223069,5362337,-206215,5371840],'041':[-206830,5362447,-185086,5376190],'060':[-392106,5337148,-354692,5363083],'061':[-354968,5337278,-317604,5362941],'062':[-317840,5337162,-280390,5363064],'063':[-280838,5337012,-243190,5363215],'064':[-243836,5336865,-205977,5363354],'065':[-206834,5337268,-185039,5363510],'085':[-392174,5311895,-354704,5337608],'086':[-354966,5311873,-317607,5337480],'087':[-317843,5311757,-280399,5337590],'088':[-280832,5311608,-243191,5337740],'089':[-243834,5311555,-205983,5337893],'110':[-376647,5286493,-354703,5312202],'111':[-354964,5286536,-317610,5312075],'112':[-317845,5286421,-280394,5312184],'113':[-280838,5286272,-243191,5312334],'114':[-243831,5286536,-213362,5312486],'136':[-375911,5272399,-354726,5286865],'137':[-354962,5261276,-317600,5286738],'138':[-317848,5261166,-280402,5286847],'139':[-280831,5261077,-243190,5286996],'169':[-339642,5238581,-317603,5261468],'170':[-317832,5235964,-280395,5261590],'171':[-280837,5235950,-249147,5261725],'203':[-310996,5226874,-280402,5236373],'204':[-280739,5226826,-258630,5236535]};
export const meshU=THREE=>({uMR:{value:new THREE.Vector4(1e9,1e9,1e9+1,1e9+1)},uMC:{value:null},uMK:{value:0},uFR:{value:new THREE.Vector4(1e9,1e9,1e9+1,1e9+1)},uFC:{value:null},uFK:{value:0}});
// for the relief's vertex shader: under the mesh, our own relief goes down out of sight
const SINK1='uniform vec4 uMR;uniform sampler2D uMC;uniform float uMK;\nfloat mSink1(vec4 R,sampler2D C,float k,vec2 p){vec2 q=(p-R.xy)/(R.zw-R.xy);if(k<.01||q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture2D(C,q).r*k*.075;}\n';
export const SINKV=SINK1+'uniform vec4 uFR;uniform sampler2D uFC;uniform float uFK;\nfloat mSink(vec2 p){return max(mSink1(uMR,uMC,uMK,p),mSink1(uFR,uFC,uFK,p)*1.6);}\n';

// `far` (the uniforms of the detailed mesh) makes a second, coarse one: the landscape around, which ducks under the detailed one
export function createMalla({THREE,scene,renderer,U,XU,SUNLIB,meta,K,low,invalidate,sea,far=null}){
 const M1Z=156543.03392804097/2048,S=K/M1Z,OX=20037508.342789244,mapX=mx=>((mx+OX)/M1Z-meta.x0*256-meta.cx)*K-meta.w*K/2,mapZ=my=>((OX-my)/M1Z-meta.y0*256-meta.cy)*K-meta.h*K/2;
 const draco=new DRACOLoader();draco.setDecoderPath(new URL('./vendor/draco/',import.meta.url).href);draco.setWorkerLimit(low||far?2:4);
 const G=new THREE.Group();G.visible=false;G.matrixAutoUpdate=false;scene.add(G);
 const NC=176,cov=new Uint8Array(NC*NC),num=new Uint16Array(NC*NC),ct=new THREE.DataTexture(cov,NC,NC,THREE.RedFormat);ct.minFilter=ct.magFilter=THREE.LinearFilter;ct.needsUpdate=true;U.uMC.value=ct;
 let R=null,trees=[],on=false,ready=false,bad=0,stats={n:0,tx:0,q:0,get:0,mb:0},Q=far?9:low?5:3,EX=1,OFF=0,need=new Map(),flying=0,seen=0,all=new Set(),vf=new THREE.Frustum(),mt=new THREE.Matrix4(),sp=new THREE.Sphere(),cp=new THREE.Vector3(),drawn=[],settled=false;
 const VS=`varying vec2 vU;varying vec3 vXW;varying vec3 vN;varying vec3 vP;uniform float uEX;uniform float uOF;
${far?SINK1:''}
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.0);vXW=vec3(w.x,(w.y/uEX-uOF),w.z);${far?'w.y-=mSink1(uMR,uMC,uMK,w.xz)*uEX;':''}vP=w.xyz;vN=normalize(vec3(normal.x/${.732},normal.z,-normal.y/${.732}));gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
 const FS=`varying vec2 vU;varying vec3 vXW;varying vec3 vN;varying vec3 vP;uniform sampler2D map;uniform vec4 ${far?'uFR':'uMR'};
`+SUNLIB+`
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){vec4 rc=${far?'uFR':'uMR'};if(vXW.x<rc.x||vXW.z<rc.y||vXW.x>rc.z||vXW.z>rc.w)discard;
#include <logdepthbuf_fragment>
 vec3 t=texture2D(map,vU).rgb;vec3 n=normalize(vN);if(n.y<0.)n=-n;
 if(uXP>0.5){vec3 a=t*1.5;n=normalize(n+vec3(0.,.35,0.));vec3 c=xpShade(a,n,vXW);gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}
 else gl_FragColor=vec4(pow(t,vec3(.4545))*(.90+.10*n.y),1.);}`;
 const uEX={value:1},uOF={value:0};const mat=t=>{const m=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,uniforms:{map:{value:t}}});Object.assign(m.uniforms,XU,far?{uMR:far.uMR,uMC:far.uMC,uMK:far.uMK,uFR:U.uMR}:{uMR:U.uMR},{uEX,uOF});return m};
 // ---------- tree ----------
 const page=(T,p)=>T.pg[p]||(T.pg[p]={s:0});
 function getPage(T,p){const P=page(T,p);if(P.s||bad>24)return;P.s=1;fetch(`${T.url}nodepages/${p}`).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(j=>{P.n=j.nodes.map(o=>{const b=o.obb,q=b.halfSize;return {T,o,x:mapX(b.center[0]),z:mapZ(b.center[1]),y:b.center[2]/1000,r:Math.hypot(q[0],q[1],q[2])*S,th:o.lodThreshold||0,kids:o.children||[],s:0,used:0}});P.s=2;bad=0;settled=false;invalidate()}).catch(()=>{P.s=0;bad++;P.wait=performance.now()+4000})}
 function node(T,i){const P=page(T,i>>6);if(P.s===2)return P.n[i&63];if(!P.wait||performance.now()>P.wait)getPage(T,i>>6);return null}
 const inR=n=>n.x+n.r>R[0]&&n.z+n.r>R[1]&&n.x-n.r<R[2]&&n.z-n.r<R[3];
 const DR=far?3.2:1.45; // km: pieces bigger than this are too coarse to replace our own relief
 function want(n,p){if(n.s===0||n.s===3&&performance.now()>n.wait)need.set(n,p)}
 function vis(n){sp.center.set(n.x,(n.y+OFF)*EX,n.z);sp.radius=n.r*Math.max(1,EX);return vf.intersectsSphere(sp)}
 const PAR=far?5:low?6:12,CAP=far?130:low?90:300;let hv=1,wait=false;
 function kidsOf(n){const a=[];for(const i of n.kids){let k=node(n.T,i);if(!k){wait=true;return null}
   // a piece with a single, sharper version of itself: go straight to it when that one is wanted too
   a.push(k)}return a}
 function sel(n,big){if(!inR(n))return;const v=vis(n);if(far){if(!v)return;const m=far.uMR.value;if(n.x-n.r>m.x&&n.z-n.r>m.y&&n.x+n.r<m.z&&n.z+n.r<m.w)return}n.used=seen;
  if(n.r>DR||!n.o.mesh){const k=kidsOf(n);if(k)for(const c of k)sel(c,true);return}
  const first=big;n.top=first;if(!n.obj){if(v||stats.tx<CAP*.55){want(n,first&&v?1e6-n.r:1e3);wait=true}}
  if(!v)return;
  sp.center.set(n.x,(n.y+OFF)*EX,n.z);const d=Math.max(.004,cp.distanceTo(sp.center)),px=d<n.r?1e9:n.r/d*hv;const ar=Math.PI*px*px;
  if(ar>n.th*Q&&n.kids.length){let k=kidsOf(n);if(k){k=k.filter(inR);
    // skip the middle step of single chains
    k=k.map(c=>{if(c.kids.length===1&&!c.obj){const q=d<c.r?1e9:c.r/d*hv;if(Math.PI*q*q>c.th*Q){const g=node(c.T,c.kids[0]);if(g)return g}}return c});
    let ok=true;for(const c of k)if(!c.obj&&vis(c)&&c.o.mesh){ok=false;wait=true;want(c,Math.min(9e5,1e4+ar/(n.th*Q+1)*100/(d+.2)))}
    if(ok||!n.obj){for(const c of k)sel(c,false);if(ok)return}}}
  if(n.obj)drawn.push(n)}
 // ---------- loading ----------
 function mark(g,n){if(n.cells)return;const cells=n.cells=[],seenC=new Set();const p=g.attributes.position,W=R[2]-R[0],H=R[3]-R[1];const ix=g.index;let ch=false;const put=(x,z)=>{const u=Math.floor((x-R[0])/W*NC),v=Math.floor((z-R[1])/H*NC);if(u>=0&&v>=0&&u<NC&&v<NC){const k=v*NC+u;if(!seenC.has(k)){seenC.add(k);cells.push(k);if(!num[k]++){cov[k]=255;ch=true}}}};
  const c=ix?ix.count:p.count,cell=W/NC*.7;for(let t=0;t<c;t+=3){const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,d=ix?ix.getX(t+2):t+2;const ax=n.x+p.getX(a)*S,az=n.z-p.getY(a)*S,bx=n.x+p.getX(b)*S,bz=n.z-p.getY(b)*S,dx=n.x+p.getX(d)*S,dz=n.z-p.getY(d)*S;const m=Math.min(24,Math.ceil(Math.max(Math.hypot(bx-ax,bz-az),Math.hypot(dx-ax,dz-az),Math.hypot(dx-bx,dz-bz))/cell));
   for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=m?i/m:0,v=m?j/m:0;put(ax+(bx-ax)*u+(dx-ax)*v,az+(bz-az)*u+(dz-az)*v)}}if(ch)ct.needsUpdate=true}
 async function load(n){n.s=1;flying++;const T=n.T,me=n.o.mesh;try{const [gb,tb]=await Promise.all([fetch(`${T.url}nodes/${me.geometry.resource}/geometries/1`).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}),fetch(`${T.url}nodes/${me.material.resource}/textures/0`).then(r=>{if(!r.ok)throw r.status;return r.blob()})]);
   stats.mb+=(gb.byteLength+tb.size)/1048576;const max=low||far?512:1024;let bmp=await createImageBitmap(tb);if(bmp.width>max){const b2=await createImageBitmap(bmp,{resizeWidth:max,resizeHeight:Math.round(bmp.height*max/bmp.width),resizeQuality:'medium'});bmp.close();bmp=b2}
   const g=await new Promise((r,j)=>draco.parse(gb,r,j));if(n.T.dead){g.dispose();bmp.close();n.s=0;return}
   // photogrammetry makes up islets out of the waves: flat sea where our relief says there is no land around
   if(sea&&n.T.id<'066'){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(sea(n.x+p.getX(i)*S,n.z-p.getY(i)*S))p.setZ(i,-n.y*1000)}
   if(!g.attributes.normal)g.computeVertexNormals();const t=new THREE.Texture(bmp);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(low?2:4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;
   n.fin=()=>{const m=new THREE.Mesh(g,mat(t));m.matrixAutoUpdate=false;m.matrix.set(S,0,0,n.x, 0,0,.001,n.y, 0,-S,0,n.z, 0,0,0,1);m.frustumCulled=false;m.visible=false;m.renderOrder=1;G.add(m);n.obj=m;n.px=bmp.width*bmp.height*5.4/1048576+g.attributes.position.count*32/1048576;stats.tx+=n.px;stats.n++;all.add(n);n.s=2;if(!T.mk.has(n)&&n.r<=DR){T.mk.add(n);if(n.r>.25||!ready)mark(g,n)}renderer.initTexture(t);settled=false};fin.push(n)
  }catch(e){n.s=3;n.wait=performance.now()+5000;bad++}finally{flying--;invalidate()}}
 // a piece let go gives its ground back to our own relief
 function drop(n){if(n.cells){for(const k of n.cells)if(num[k]&&!--num[k])cov[k]=0;n.cells=null;n.T.mk.delete(n);ct.needsUpdate=true}G.remove(n.obj);n.obj.geometry.dispose();n.obj.material.uniforms.map.value.image.close?.();n.obj.material.uniforms.map.value.dispose();n.obj.material.dispose();n.obj=null;n.s=0;stats.tx-=n.px;stats.n--;all.delete(n)}
 // ---------- api ----------
 function area(x0,z0,x1,z1){const a=[x0,z0,x1,z1];if(R&&a.every((v,i)=>Math.abs(v-R[i])<.01))return;R=a;U.uMR.value.set(...a);cov.fill(0);num.fill(0);for(const n of all)n.cells=null;ct.needsUpdate=true;ready=false;settled=false;U.uMK.value=0;
  const keep=new Map(trees.map(t=>[t.id,t]));trees=[];for(const [id,e] of Object.entries(SHEETS)){const w=mapX(e[0]),s=mapZ(e[1]),q=mapX(e[2]),n=mapZ(e[3]);if(q<x0||w>x1||s<z0||n>z1)continue;const t=keep.get(id)||{id,url:SRV+id+'/SceneServer/layers/0/',pg:{},mk:new Set()};t.mk.clear();keep.delete(id);trees.push(t)}
  for(const t of keep.values())t.dead=true;for(const n of [...all])if(n.T.dead||!inR(n))drop(n);for(const n of all){n.T.mk.add(n);if(n.r>.12)mark(n.obj.geometry,n)}}
 let lm=null,lk=0;const fin=[];
 function update(cam,h,now){if(!on||!R)return false;let nw=false;for(let i=ready?1:8;i&&fin.length;i--){const n=fin.shift(),f=n.fin;n.fin=null;if(n.T.dead||!inR(n)){n.s=0;continue}f();nw=true}const same=lm&&lm.equals(cam.matrixWorld)&&settled;if(same&&!flying&&!need.size&&!nw)return false;if(now-lk<(settled?0:90)&&lm){pump();return false}lk=now;lm=(lm||new THREE.Matrix4()).copy(cam.matrixWorld);
  mt.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);vf.setFromProjectionMatrix(mt);cp.setFromMatrixPosition(cam.matrixWorld);hv=h/2/Math.tan(cam.fov*Math.PI/360);
  seen++;need.clear();const old=drawn;drawn=[];wait=false;for(const T of trees){const r=node(T,0);if(r)sel(r,true);else wait=true}
  if(!ready&&![...need.values()].some(p=>p>9e5)&&!flying&&!fin.length&&drawn.length){ready=true}
  if(ready){U.uMK.value=1;G.visible=true}else G.visible=false;
  for(const n of old)if(n.obj)n.obj.visible=false;for(const n of drawn)n.obj.visible=true;settled=!wait&&!need.size&&!fin.length;stats.tri=drawn.reduce((a,n)=>a+(n.obj.geometry.index?.count||0)/3,0);stats.drawn=drawn.length;
  // memory: let go of what has not been looked at for longest
  if(stats.tx>CAP){const a=[...all].filter(n=>!n.obj.visible&&(n.used<seen-6||!n.top)).sort((p,q)=>(p.top?1:0)-(q.top?1:0)||p.used-q.used);for(const n of a){if(stats.tx<CAP*.85)break;drop(n)}}
  stats.q=need.size;pump();return true}
 function pump(){if(bad>24||flying>=PAR||!need.size)return false;const a=[...need].sort((p,q)=>q[1]-p[1]);for(const [n] of a){if(flying>=PAR)break;need.delete(n);if(n.s!==1&&n.s!==2)load(n)}return false}
 // how much of a box the mesh covers, 0 to 1
 function covers(x0,z0,x1,z1){if(!ready)return 0;let n=0,k=0;for(let j=0;j<24;j++)for(let i=0;i<24;i++){const u=Math.floor((x0+(x1-x0)*(i+.5)/24-R[0])/(R[2]-R[0])*NC),v=Math.floor((z0+(z1-z0)*(j+.5)/24-R[1])/(R[3]-R[1])*NC);n++;if(u>=0&&v>=0&&u<NC&&v<NC&&cov[v*NC+u])k++}return k/n}
 return {area,update,stats,covers,get ready(){return ready},get on(){return on},get bad(){return bad},
  // the ordinary map stretches heights; the 3D walk shows them true
  scale(ex,off){EX=ex;OFF=off;uEX.value=ex;uOF.value=off;G.matrix.makeScale(1,ex,1);G.matrix.setPosition(0,off*ex,0);G.matrixWorldNeedsUpdate=true;settled=false;lm=null},
  use(v){if(on===v)return;on=v;if(!v){G.visible=false;U.uMK.value=0}else{settled=false;lm=null}},quality(q){if(q!==Q){Q=q;settled=false}}};
}

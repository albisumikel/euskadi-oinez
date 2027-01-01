// The 3D map. Loaded only when a map is on screen (on phones, when someone opens it).
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { LineSegments2 } from './vendor/lines/LineSegments2.js';
import { LineSegmentsGeometry } from './vendor/lines/LineSegmentsGeometry.js';
import { LineMaterial } from './vendor/lines/LineMaterial.js';
import { SUNLIB, xpU, createXP } from './xp.js?v=__V__';
import { meshU, SINKV, createMalla } from './malla.js?v=__V__';
export const GC=['#ffcd00','#1f6fd6','#8a3fc2','#0f8f6b']; // the ways up of one summit
export async function createMap(cb,ROUTES,DCOL){
const EO=window.EO;const {COM,H,WAY}=EO;const {EUSLINE,COMLINES,CITIES,AREAS}=EO.MAP;
const $=id=>document.getElementById(id);const TOUCH=matchMedia('(max-width:860px)').matches,LINE='#ffcd00';
const grp=h=>{const p=h.of?H.find(x=>x.id===h.of):h;return [p,...H.filter(x=>x.of===p.id)]};
let zone='all',current=null,USER=null,XSAVE=null,patchP=Promise.resolve(),hdOk;const hdP=new Promise(r=>{hdOk=r});
// ---------- three ----------
const canvas=$('map');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,stencil:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,TOUCH?2:1.5));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,0.5,3000);
const controls=new OrbitControls(camera,canvas);
Object.assign(controls,{mouseButtons:{LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE},touches:{ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN},keyPanSpeed:25,zoomSpeed:TOUCH?1:1.6,panSpeed:1,enableDamping:true,dampingFactor:.08,minDistance:2.5,maxDistance:900,maxPolarAngle:1.3,minPolarAngle:.05,screenSpacePanning:false,zoomToCursor:true});
scene.add(new THREE.HemisphereLight(0xfffaf0,0xb8ad96,1.55));
const sun=new THREE.DirectionalLight(0xffffff,1.25);sun.position.set(-60,90,-50);scene.add(sun);
let EX=1.9;const bgU={value:new THREE.Vector3(.925,.894,.827)};
const comU={value:null},cSelU={value:0},cHovU={value:0},cOnU={value:0};const provU={value:null},pSelU={value:new THREE.Vector3(1,1,1)},pHovU={value:new THREE.Vector3()},pOnU={value:0},pBdU={value:1};
const holeU={value:new THREE.Vector4(1e9,1e9,-1e9,-1e9)},bU={value:new THREE.Vector2(1,1)},sinkU={value:new THREE.Vector4(1e9,1e9,-1e9,-1e9)},sinkB={value:1};
const lzU={value:null},lzOn={value:0},liU={value:1},hzU={value:100},inU={value:1};
const XU=xpU(THREE);let XP=null;const MU=meshU(THREE);let MAL=null,FAR=null;
const XPF='if(uXP>0.5){vec3 xc=xpShade(diffuseColor.rgb,normalize((vec4(normalize(vNormal),0.0)*viewMatrix).xyz),vXW);gl_FragColor.rgb=pow(max(xc,0.0),vec3(0.4545));}\n';
// open water around the relief, out to a horizon that the sky of the page takes over from
const FARZ=1.1;let AGUA=null;
function agua(Wk,Hk){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uB:bU,uHz:hzU},
 vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`varying vec3 vW;uniform vec2 uB;uniform float uHz;void main(){vec3 V=normalize(cameraPosition-vW);float gr=pow(1.0-clamp(V.y,0.,1.),3.0);vec3 c=vec3(.006,.030,.046)+gr*vec3(.05,.09,.13);
  float n=-vW.z/uB.y,k=smoothstep(.45,${FARZ},n);c=mix(c,vec3(.50,.29,.22),k*k*.8);c=mix(c,vec3(.0037,.0194,.0296),smoothstep(-.3,.9,-n));float a=smoothstep(0.0,.035,${FARZ}-n);gl_FragColor=vec4(pow(c/(1.0+c*.18),vec3(.4545))*a,a);}`});
 const g=new THREE.PlaneGeometry(Wk*6,Hk*(FARZ/2+2.5));g.rotateX(-Math.PI/2);AGUA=new THREE.Mesh(g,m);AGUA.position.set(0,-.06,Hk*(2.5-FARZ/2)/2);AGUA.renderOrder=-3;AGUA.frustumCulled=false;scene.add(AGUA)}
function terrainMat(tex){const m=new THREE.MeshLambertMaterial({map:tex,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,XU,MU,{uBg:bgU,uHole:holeU,uB:bU,uSink:sinkU,uSinkB:sinkB,uProv:provU,uPSel:pSelU,uPHov:pHovU,uPOn:pOnU,uCom:comU,uCSel:cSelU,uCHov:cHovU,uCOn:cOnU});
  // under the detail patch the overview sinks out of sight, so the photo is never covered by the coarser relief
  sh.vertexShader=SINKV+'varying vec3 vW;varying vec3 vXW;uniform vec4 uSink;uniform float uSinkB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 w0=modelMatrix*vec4(transformed,1.0);vec2 dd=min(w0.xz-uSink.xy,uSink.zw-w0.xz);transformed.y-=smoothstep(0.0,uSinkB,min(dd.x,dd.y))*0.45+mSink(w0.xz);}').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;vXW=(modelMatrix*vec4(position,1.0)).xyz;');
  sh.uniforms.uLz=lzU;sh.uniforms.uLzOn=lzOn;sh.uniforms.uHz=hzU;sh.uniforms.uIn=inU;sh.uniforms.uLi=liU;
  sh.fragmentShader='varying vec3 vXW;uniform float uMK;\n'+SUNLIB+'uniform vec3 uBg;uniform vec4 uHole;uniform vec2 uB;varying vec3 vW;uniform sampler2D uProv;uniform vec3 uPSel;uniform vec3 uPHov;uniform float uPOn;uniform sampler2D uCom;uniform float uCSel;uniform float uCHov;uniform float uCOn;uniform sampler2D uLz;uniform float uLzOn,uHz,uIn,uLi;\n'+sh.fragmentShader
   .replace('void main() {','void main() {\nif(vW.x>uHole.x&&vW.x<uHole.z&&vW.z>uHole.y&&vW.z<uHole.w)discard;')
   .replace('#include <dithering_fragment>',`vec2 q=vW.xz/(2.0*uB)+0.5;float eg=1.0;
if(uXP>0.5){diffuseColor.rgb*=.86;}
`+XPF+`
if(uXP<0.5){
 // the ground is an aerial photo; the light, a low sun worked out once with its shadows (luz.webp: light, sea, shallows)
 vec3 lz=uLzOn>.5?texture2D(uLz,q).rgb:vec3(.55,0.,0.);float L=lz.r,se=smoothstep(.35,.65,lz.g);
 vec3 al=diffuseColor.rgb;float lu=dot(al,vec3(.3,.59,.11));
 float ins=1.0;if(uPOn>.5){vec3 pm=texture2D(uProv,q).rgb;float inE=smoothstep(.3,.7,pm.r+pm.g+pm.b),sl=clamp(dot(pm,uPSel),0.,1.);ins=inE*mix(.0,1.,step(.5,sl));}
 if(uCOn>.5){float ci=floor(texture2D(uCom,q).r*25.5+.5);if(uCSel>.5)ins*=abs(ci-uCSel)<.5?1.:.25;if(uCHov>.5&&abs(ci-uCHov)<.5)al*=1.35;}
 ins=mix(1.0,ins,uIn);
 vec3 lit=uLi*al*(mix(vec3(.24,.34,.48),vec3(3.3,2.6,1.8),L*1.2));
 // what lies beyond is there, in the shade of the evening
 vec3 dim=mix(al,vec3(lu),.55)*mix(vec3(.10,.18,.26),vec3(.56,.72,.86),L);
 vec3 c=mix(dim,lit,ins);
 vec3 V=normalize(cameraPosition-vW);float gr=pow(1.0-clamp(V.y,0.,1.),3.0);
 vec3 sea=mix(vec3(.006,.030,.046),vec3(.030,.115,.155),clamp(lz.b,0.,1.)*.9)+gr*vec3(.05,.09,.13);
 {float kk=smoothstep(.45,1.1,1.0-2.0*q.y);sea=mix(sea,vec3(.50,.29,.22),kk*kk*.8);}
 c=mix(c,sea,se);
 // evening air: thicker the farther away
 float d=length(cameraPosition-vW)/uHz,hz=1.0-exp(-pow(max(d-.95,0.0),1.5)*1.6);c=mix(c,mix(vec3(.11,.16,.19),vec3(.36,.26,.27),step(.9,uLi)),hz*.75*(1.0-se));
 c=c/(1.0+c*.18);gl_FragColor.rgb=pow(max(c,0.),vec3(.4545));
 vec2 e2=min(q,1.0-q);eg=smoothstep(0.0,.13,e2.x)*smoothstep(0.0,mix(.10,.02,se),e2.y);
}
gl_FragColor=vec4(gl_FragColor.rgb*eg,eg);
#include <dithering_fragment>`)};
 return m}
function patchMat(tex){const m=new THREE.MeshLambertMaterial({map:tex,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,XU,MU);sh.vertexShader=SINKV+'varying vec3 vXW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y-=mSink((modelMatrix*vec4(transformed,1.0)).xz);').replace('#include <project_vertex>','#include <project_vertex>\nvXW=(modelMatrix*vec4(transformed,1.0)).xyz;');sh.fragmentShader='varying vec3 vXW;\n'+SUNLIB+sh.fragmentShader.replace('#include <dithering_fragment>',XPF+'gl_FragColor.a*=smoothstep(0.0,0.14,min(min(vMapUv.x,1.0-vMapUv.x),min(vMapUv.y,1.0-vMapUv.y)));\n#include <dithering_fragment>')};return m}
async function texFrom(url){const b=await (await fetch(url)).blob();const bmp=await createImageBitmap(b,{imageOrientation:'flipY'});
 const t=new THREE.Texture(bmp);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;
 renderer.initTexture(t);await new Promise(r=>requestAnimationFrame(r));return t}
async function heightsFrom(buf){const ib=await createImageBitmap(new Blob([buf],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(ib.width,ib.height),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(ib,0,0);const px=cx.getImageData(0,0,ib.width,ib.height).data;
 const d=new Int16Array(ib.width*ib.height);for(let i=0;i<d.length;i++)d[i]=px[i*4]*256+px[i*4+1]-1000;return {d,w:ib.width,h:ib.height}}
function sampleGrid(G,px,py){let gx=Math.min(Math.max((px-G.ox)/G.s,0),G.w-1.001),gy=Math.min(Math.max((py-G.oy)/G.s,0),G.h-1.001);
 const x0=gx|0,y0=gy|0,fx=gx-x0,fy=gy-y0,i=y0*G.w+x0,d=G.d;return (d[i]*(1-fx)+d[i+1]*fx)*(1-fy)+(d[i+G.w]*(1-fx)+d[i+G.w+1]*fx)*fy}
// a mesh over part of a height grid: cols x rows cells from (c0,r0); grid cells are G.s overview px
function gridMesh(G,c0,r0,cols,rows,mat){const K=meta.mPerPx/1000,cell=G.s*K;
 const geo=new THREE.PlaneGeometry(cols*cell,rows*cell,cols,rows);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;
 for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)pos.setY(r*(cols+1)+c,G.d[(r0+r)*G.w+c0+c]/1000);
 geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);m.scale.y=EX;
 m.renderOrder=mat.blending===THREE.CustomBlending?-2:0;m.position.set((G.ox+c0*G.s)*K-meta.w*K/2+cols*cell/2,0,(G.oy+r0*G.s)*K-meta.h*K/2+rows*cell/2);return m}
let GG=null,HDX=null,base=null,hdBlocks=[];
function readBg(){const m=getComputedStyle($('mapwrap')).backgroundColor.match(/[\d.]+/g);if(m)bgU.value.set(m[0]/255,m[1]/255,m[2]/255)}
readBg();new MutationObserver(readBg).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',readBg);let meta,heights,toXZ,elevAt;

async function getBuf(url,onp){const r=await fetch(url);const tot=+r.headers.get('content-length')||0;const rd=r.body.getReader();const parts=[];let got=0;
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp(got,tot)}const out=new Uint8Array(got);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out.buffer}

async function boot(){
 meta=await (await fetch('meta.json')).json();
 const prog={a:[0,.3e6],b:[0,.36e6]};const upd=()=>{const g=prog.a[0]+prog.b[0],t=prog.a[1]+prog.b[1];cb.progress(Math.min(1,g/t))};
 const [jb,hb]=await Promise.all([getBuf('relief.webp',(g,t)=>{prog.a=[g,t||.3e6];upd()}),getBuf('height.png',(g,t)=>{prog.b=[g,t||.36e6];upd()})]);
 {const g=await heightsFrom(hb);heights=g.d}
 const {mw,mh,w,h,step,mPerPx}=meta,K=mPerPx/1000,N=2**meta.z*256;
 const Wk=w*K,Hk=h*K;
 toXZ=(lat,lon)=>{const px=(lon+180)/360*N-meta.x0*256-meta.cx;const s=Math.sin(lat*Math.PI/180);const py=(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*N-meta.y0*256-meta.cy;return [px*K-Wk/2,py*K-Hk/2,px,py]};
 GG={d:heights,w:mw,h:mh,s:step,ox:0,oy:0};bU.value.set(Wk/2,Hk/2);
 elevAt=(px,py)=>{for(const G of PATCHES)if(px>G.ox&&py>G.oy&&px<G.ox+(G.w-1)*G.s&&py<G.oy+(G.h-1)*G.s)return sampleGrid(G,px,py);return sampleGrid(GG,px,py)};
 const geo=new THREE.PlaneGeometry(Wk,Hk,mw-1,mh-1);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,heights[i]/1000);
 geo.computeVertexNormals();
 const bmp=await createImageBitmap(new Blob([jb],{type:'image/webp'}),{imageOrientation:'flipY'});
 const tex=new THREE.Texture(bmp);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;
 base=new THREE.Mesh(geo,terrainMat(tex));base.scale.y=EX;base.renderOrder=-2;scene.add(base);agua(Wk,Hk);
 // skirt below the edges so the plinth reads as a slab
 bounds={x:Wk/2,z:Hk/2};
 drapeRoutes();drapeCom();buildBorders();buildRouteLines();
 buildLabels();labelText();resize();setMode(MODE,true);
 loadHD();loadProv();loadCom();loadLuz();
 loop();
}
let bounds={x:1,z:1},camKey='';
function drapeRoutes(only){for(const hk of H){if(only&&hk!==only)continue;const c=ROUTES[hk.id];if(c)hk.r3=c.map(p=>{const [x,z,px,py]=toXZ(p[1],p[0]);return new THREE.Vector3(x,elevAt(px,py)/1000*EX+.012,z)})}}
const PV=[['bi','Bizkaia'],['gi','Gipuzkoa'],['ar','Araba']];let PMASK=null;
async function loadProv(){try{const b=await (await fetch('prov.png')).blob();const bmp=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(bmp.width,bmp.height),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0);PMASK={d:cx.getImageData(0,0,bmp.width,bmp.height).data,w:bmp.width,h:bmp.height};
 const t=new THREE.Texture(bmp);t.flipY=false;t.needsUpdate=true;provU.value=t;pOnU.value=1;}catch(e){}}
function provAtPx(px,py){if(!PMASK)return null;const i=Math.floor(px/meta.w*PMASK.w),j=Math.floor(py/meta.h*PMASK.h);if(i<0||j<0||i>=PMASK.w||j>=PMASK.h)return null;const o=(j*PMASK.w+i)*4,d=PMASK.d;
 const m=Math.max(d[o],d[o+1],d[o+2]);if(m<128)return null;return m===d[o]?'bi':m===d[o+1]?'gi':'ar'}
function provAtLL(ll){const r=toXZ(ll[0],ll[1]);return provAtPx(r[2],r[3])}
const oneHot=k=>new THREE.Vector3(k==='bi'?1:0,k==='gi'?1:0,k==='ar'?1:0);
const ray=new THREE.Raycaster(),mxy=new THREE.Vector2();let hovProv=null,downXY=null;
function pickProv(e){if(!PMASK||current)return null;const r=canvas.getBoundingClientRect();mxy.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mxy,camera);
 const hit=ray.intersectObjects(hdBlocks.length?hdBlocks:[base],false)[0];if(!hit)return null;const K=meta.mPerPx/1000;return provAtPx((hit.point.x+meta.w*K/2)/K,(hit.point.z+meta.h*K/2)/K)}
function setHovProv(k){if(k===hovProv)return;hovProv=k;pHovU.value.copy(k?oneHot(k):new THREE.Vector3());canvas.style.cursor=k?'pointer':'';}
async function loadLuz(){try{const t=new THREE.Texture(await createImageBitmap(await (await fetch('luz.webp')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));t.flipY=false;t.needsUpdate=true;lzU.value=t;lzOn.value=1;invalidate()}catch(e){console.warn('luz',e)}}
let CMASK=null;
async function loadCom(){try{const b=await (await fetch('com.png')).blob();const bmp=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(bmp.width,bmp.height),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0);CMASK={d:cx.getImageData(0,0,bmp.width,bmp.height).data,w:bmp.width,h:bmp.height};
 const t=new THREE.Texture(bmp);t.flipY=false;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;comU.value=t;cOnU.value=1}catch(e){console.warn('com',e)}}
function comAtPx(px,py){if(!CMASK)return null;const i=Math.floor(px/meta.w*CMASK.w),j=Math.floor(py/meta.h*CMASK.h);if(i<0||j<0||i>=CMASK.w||j>=CMASK.h)return null;return COM[Math.round(CMASK.d[(j*CMASK.w+i)*4]/10)-1]||null}
function pickCom(e){if(!CMASK||current)return null;const r=canvas.getBoundingClientRect();mxy.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mxy,camera);
 const hit=ray.intersectObjects(hdBlocks.length?hdBlocks:[base],false)[0];if(!hit)return null;const K=meta.mPerPx/1000;return comAtPx((hit.point.x+meta.w*K/2)/K,(hit.point.z+meta.h*K/2)/K)}
let hovCom=null;
function setHovCom(c){const k=c?c.k:null;if(k===hovCom)return;hovCom=k;cHovU.value=c?c.i:0;canvas.style.cursor=c?'pointer':'';
 for(const it of items)if(it.kind==='com')it.el.classList.toggle('on',it.c.k===k||zone===it.c.k)}
canvas.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch'){setHovCom(null);return}setHovCom(pickCom(e))});
canvas.addEventListener('pointerleave',()=>setHovCom(null));
canvas.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY]});
canvas.addEventListener('pointerup',e=>{if(!downXY||Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>6)return;if(e.pointerType==='touch'){cb.empty();return}const c=pickCom(e);if(c&&zone!==c.k)cb.com(c.k)});
function setEX(v){if(v===EX)return;EX=v;for(const o of [base,...hdBlocks,...patchMeshes])if(o)o.scale.y=v;mScale();drapeAll()}
let EUS3=[];function drapeCom(){const K=meta.mPerPx/1000,X0=meta.w*K/2,Z0=meta.h*K/2;const ring=f=>{const a=[];for(let i=0;i<f.length;i+=2)a.push(new THREE.Vector3(f[i]*K-X0,elevAt(f[i],f[i+1])/1000*EX+.03,f[i+1]*K-Z0));a.push(a[0]);return a};EUS3=EUSLINE.map(ring);for(const c of COM)c.l3=(COMLINES[c.k]||[]).map(f=>{const a=[];for(let i=0;i<f.length;i+=2)a.push(new THREE.Vector3(f[i]*K-X0,elevAt(f[i],f[i+1])/1000*EX+.03,f[i+1]*K-Z0));a.push(a[0]);return a})}
function drapeAll(){drapeCom();buildBorders();for(const it of items)if(it.ll)it.p.copy(P(...it.ll));drapeRoutes();buildRouteLines();camKey=''}
// sharper overview (28 m) in 2x2 blocks, loaded after the first picture
async function loadHD(){try{HDX=await (await fetch('hd/index.json')).json()}catch(e){console.warn('HD index',e);hdOk();return}
 if(current){patchP=openPatch(current);await patchP}hdOk();
 try{const g=HDX.global;if(!g)return;
 const G=await heightsFrom(await (await fetch('hd/g_h.png')).arrayBuffer());const s=g.step/2;const GH={...G,s,ox:0,oy:0};
 const cols=g.bw/g.step,rows=g.bh/g.step,blocks=[];
 for(let j=0;j<g.blocks[1];j++)for(let i=0;i<g.blocks[0];i++){const t=await texFrom(`hd/g_${i}_${j}.webp`);blocks.push(gridMesh(GH,i*cols,j*rows,cols,rows,terrainMat(t)));await new Promise(r=>requestAnimationFrame(r))}
 while(XP?.on)await new Promise(r=>setTimeout(r,500));
 for(const b of blocks){b.scale.y=EX;scene.add(b)}hdBlocks=blocks;scene.remove(base);base.geometry.dispose();base.material.map.dispose();
 GG=GH;drapeAll()}catch(e){console.warn('HD relief not loaded',e)}}
// 7 m relief around one hike, shown while its card is open
const patchCache=new Map();let patchMeshes=[],patchFor=null,PATCHES=[];
// two layers around the open hike: a wide one (~3.5 m/px, 'w') and a sharp one along the trail (~1.75 m/px, 'o')
const PACKS=new Map();
// both detail layers of a route travel stacked in one JPEG and one PNG; hd/index.json says where each sits
function pack(id){if(!PACKS.has(id))PACKS.set(id,Promise.all([`hd/p_${id}.jpg`,`hd/${HDX.pack[id].hf}.png`].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.blob()}))));if(PACKS.size>4){const k=PACKS.keys().next().value;if(k!==id)PACKS.delete(k)}return PACKS.get(id)}
async function cropTex(blob,[y,w,h]){const bmp=await createImageBitmap(blob,0,y,w,h,{imageOrientation:'flipY'});const t=new THREE.Texture(bmp);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;
 renderer.initTexture(t);await new Promise(r=>requestAnimationFrame(r));return t}
async function cropHeights(blob,[y,w,h]){const ib=await createImageBitmap(blob,0,y,w,h,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(w,h),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(ib,0,0);const px=cx.getImageData(0,0,w,h).data;
 const d=new Int16Array(w*h);for(let i=0;i<d.length;i++)d[i]=px[i*4]*256+px[i*4+1]-1000;return {d,w,h}}
async function loadLayer(pre,key,id,offset){const P0=HDX[key][id];
 const [jb,hb]=await pack(id),L=HDX.pack[id][pre];const [t,G]=await Promise.all([cropTex(jb,L.t),cropHeights(hb,L.h)]);
 const PG={...G,s:P0.w/(G.w-1),ox:P0.x,oy:P0.y};const mat=patchMat(t);mat.polygonOffsetFactor=-offset;mat.polygonOffsetUnits=-offset*2;
 const mesh=gridMesh(PG,0,0,PG.w-1,PG.h-1,mat);mesh.renderOrder=offset;return {G:PG,mesh,P0}}
async function openPatch(h){const pk=h.of||h.id;if(!HDX||patchFor===pk)return;const L=[];if(HDX.wide&&HDX.wide[pk])L.push(['w','wide',2]);if(HDX.ortho&&HDX.ortho[pk])L.push(['o','ortho',4]);
 if(!L.length)return;patchFor=pk;const PL=$('pload');
 try{let e=patchCache.get(pk);
  if(!e){PL.textContent=cb.t().loadimg;PL.hidden=false;e=await Promise.all(L.map(([pre,key,off])=>loadLayer(pre,key,pk,off)));patchCache.set(pk,e);
   if(patchCache.size>3){const [k,o]=patchCache.entries().next().value;if(k!==pk){for(const x of o){x.mesh.geometry.dispose();x.mesh.material.map.dispose()}patchCache.delete(k)}}}
  if(patchFor!==pk)return;
  for(const m of patchMeshes)scene.remove(m);patchMeshes=e.map(x=>x.mesh);for(const m of patchMeshes){m.scale.y=EX;scene.add(m)}
  PATCHES=e.map(x=>x.G).reverse();   // sharpest first for elevation lookups
  const P0=e[0].P0,K=meta.mPerPx/1000,x0=P0.x*K-meta.w*K/2,z0=P0.y*K-meta.h*K/2,ww=P0.w*K,hh=P0.h*K;holeU.value.set(x0+ww*.2,z0+hh*.2,x0+ww*.8,z0+hh*.8);sinkU.value.set(x0,z0,x0+ww,z0+hh);sinkB.value=Math.min(ww,hh)*.13;
  for(const x of grp(h))drapeRoutes(x);h.p.copy(P(...h.ll));camKey=''}catch(err){console.warn('patch',err)}finally{if(patchFor===pk||!patchFor)PL.hidden=true}}
function closePatch(){$('pload').hidden=true;patchFor=null;for(const m of patchMeshes)scene.remove(m);patchMeshes=[];PATCHES=[];holeU.value.set(1e9,1e9,-1e9,-1e9);sinkU.value.set(1e9,1e9,-1e9,-1e9);drapeAll()}
const P=(lat,lon)=>{const [x,z,px,py]=toXZ(lat,lon);return new THREE.Vector3(x,elevAt(px,py)/1000*EX+.15,z)};

// ---------- labels & pins ----------
const LB=$('labels');const items=[];
// zooming with the pointer over a pin works as it does over the map
LB.addEventListener('wheel',e=>{e.preventDefault();canvas.dispatchEvent(new WheelEvent('wheel',e))},{passive:false});
function buildLabels(){
 for(const a of AREAS){const el=document.createElement('div');el.className='lbl '+a[0];LB.append(el);items.push({el,p:P(a[4],a[5]),ll:[a[4],a[5]],txt:a.slice(1,4),kind:a[0]})}
 for(const c of CITIES){const el=document.createElement('div');el.className='lbl city';LB.append(el);items.push({el,p:P(c[3],c[4]),ll:[c[3],c[4]],txt:c.slice(0,3),kind:'city'})}
 for(const c of COM){const b=document.createElement('button');b.className='lbl cname';b.tabIndex=-1;b.onclick=()=>cb.com(c.k);b.onmouseenter=()=>setHovCom(c);b.onmouseleave=()=>setHovCom(null);LB.append(b);items.push({el:b,p:P(c.ll[0],c.ll[1]),ll:c.ll,kind:'com',c})}
 for(const hk of H){hk.p=P(hk.ll[0],hk.ll[1]);if(hk.of)continue;const b=document.createElement('button');b.className='lbl pin';b.tabIndex=-1;b.style.setProperty('--c',DCOL[hk.diff]);b.setAttribute('aria-label',hk.name);b.innerHTML='<i></i><span class="nm"></span>';
  b.addEventListener('click',()=>cb.pin(hk.id));b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')cb.hover(hk.id)});b.addEventListener('pointerleave',()=>cb.hover(null));
  LB.append(b);hk.pin=b;items.push({el:b,p:hk.p,ll:hk.ll,kind:'pin',hk,nm:b.lastChild})}
}
const v=new THREE.Vector3();
const RT=$('rt');
function routePath(pts,W,Hh){let d='',pen=false;for(const q of pts){v.copy(q).project(camera);if(v.z>1){pen=false;continue}
 const x=((v.x+1)/2*W).toFixed(1),y=((1-v.y)/2*Hh).toFixed(1);d+=(pen?'L':'M')+x+' '+y;pen=true}return d}
const MKS=$('mk-s'),MKE=$('mk-e'),ME=$('me');
function placeMarks(W,Hh){const on=current&&current.r3;MKS.hidden=MKE.hidden=!on;$('wps').hidden=!on;if(!on)return;
 const put=(el,q)=>{v.copy(q).project(camera);const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;el.style.display=v.z<1?'':'none';const lf=x>W*.58;el.classList.toggle('lf',lf);el.style.transform=`translate(${x}px,${y}px) translate(${lf?'calc(-100% + 11px)':'-11px'},-50%)`};
 put(MKS,current.r3[0]);const line=current.type==='line';MKE.hidden=!line;if(line)put(MKE,current.r3[current.r3.length-1]);
 MKS.textContent=line?cb.t().mstart:cb.t().mboth;MKE.textContent=cb.t().mend;
 const W2=$('wps'),list=(WAY[current.id]||[]).filter(w=>Math.hypot(w[1]-current.ll[0],w[2]-current.ll[1])>0.002);
 if(W2.dataset.id!==current.id){W2.dataset.id=current.id;W2.innerHTML=list.map(()=>'<div class="lbl wp"></div>').join('');[...W2.children].forEach((el,i)=>el.textContent=list[i][0])}
 [...W2.children].forEach((el,i)=>{v.copy(P(list[i][1],list[i][2])).project(camera);const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;el.style.display=v.z<1?'':'none';const lf=x>W*.58;el.classList.toggle('lf',lf);el.style.transform=`translate(${x}px,${y}px) translate(${lf?'calc(-100% + 11px)':'-11px'},-50%)`})}
// chevrons every ~70 px along the way out, so the walking direction reads at a glance
let ARWC='#333';function arrows(pts,W,Hh,n){let out='',acc=35,prev=null;for(let i=0;i<n;i++){v.copy(pts[i]).project(camera);if(v.z>1){prev=null;continue}
 const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;if(prev){const dx=x-prev[0],dy=y-prev[1],L=Math.hypot(dx,dy);acc+=L;
  if(acc>=70&&L>0.5){acc=0;out+=`<path class="arw" stroke="${ARWC}" d="M-5 -5.5L4 0L-5 5.5L-2.5 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dy,dx)*180/Math.PI).toFixed(0)})"/>`}}prev=[x,y]}return out}
let PDOT=-1;
function placeRoutes(W,Hh){let out='';placeMarks(W,Hh);
 
 if(current){if(current.r3){const g=grp(current),multi=g.length>1;let alt='';if(multi)g.forEach((x,i)=>{if(x!==current&&x.r3)alt+=`<path class="cas" style="stroke-width:6;opacity:.6" d="${routePath(x.r3,W,Hh)}"/><path class="faint alt" stroke="${GC[i]}" d="${routePath(x.r3,W,Hh)}"/>`});
  const d=routePath(current.r3,W,Hh),col=multi?GC[g.indexOf(current)]:LINE,n=current.type==='oab'?Math.ceil(current.r3.length/2):current.r3.length;ARWC=col;out=alt+`<path class="cas" d="${d}"/><path class="ln" stroke="${col}" d="${d}"/>`+arrows(current.r3,W,Hh,n);
  if(PDOT>=0&&current.r3[PDOT]){v.copy(current.r3[PDOT]).project(camera);if(v.z<1)out+=`<circle class="pdot" r="7" stroke="${col}" cx="${((v.x+1)/2*W).toFixed(1)}" cy="${((1-v.y)/2*Hh).toFixed(1)}"/>`}}}
 RT.innerHTML=out}
// px per km on screen at the map's centre: what decides how much text fits
const ppk=()=>canvas.clientHeight/(2*Math.tan(Math.PI/12)*camera.position.distanceTo(controls.target));
function placeLabels(force){
 const key=camera.position.toArray().map(n=>n.toFixed(3)).join()+controls.target.toArray().map(n=>n.toFixed(3)).join()+canvas.clientWidth+'x'+canvas.clientHeight+(current?current.id:'')+cb.key()+zone+HOT+SEL+insets.join()+(USER?USER.join():'');
 syncRouteLines();if(key===camKey&&!force)return;camKey=key;
 const W=canvas.clientWidth,Hh=canvas.clientHeight;if(!W)return;placeRoutes(W,Hh);
 if(USER){v.copy(P(USER[0],USER[1])).project(camera);ME.hidden=v.z>1;ME.style.transform=`translate(${(v.x+1)/2*W}px,${(1-v.y)/2*Hh}px)`;const r=Math.max(0,(USER[2]||0)/1000*ppk());ME.style.setProperty('--r',Math.min(r,400)+'px')}else ME.hidden=true;
 {v.set(controls.target.x,0,-bounds.z*FARZ).project(camera);const y=v.z<1?(1-v.y)/2*Hh:-999;const hy=Math.round(Math.max(-400,Math.min(Hh,y)));if(hy!==placeLabels.hy){placeLabels.hy=hy;$('mapwrap').style.setProperty('--hz',hy+'px');$('mname').style.opacity=hy<Hh*.24?0:1}}
 const z=ppk(),used=[],free=(x,y,w,h)=>{for(const u of used)if(x<u[0]+u[2]&&x+w>u[0]&&y<u[1]+u[3]&&y+h>u[1])return false;used.push([x,y,w,h]);return true};
 LB.classList.toggle('big',z>16);LB.classList.toggle('sml',z<4.2);
 // 1st pass: where everything falls; pins always win over text
 const vis=[],near=.15-Math.min(.15,camera.position.distanceTo(controls.target)*.012);for(const it of items){v.copy(it.p);if(it.ll)v.y-=near;v.project(camera);const k=it.kind;let on=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;
  if(on){if(k==='pin')on=current?it.hk===grp(current)[0]||z>9:cb.shown(it.hk);else if(k==='com')on=!current&&z>5.5&&z<60;else if(k==='city')on=!current&&z>3;else on=!current&&z<9}
  it._v=on;if(on){it.x=(v.x+1)/2*W;it.y=(1-v.y)/2*Hh;vis.push(it);if(k==='pin')used.push([it.x-9,it.y-9,18,18])}}
 const rank=it=>it.kind==='pin'?(it.hk.id===HOT||it.hk.id===SEL?0:current?(it.hk===grp(current)[0]?0:6):3):it.kind==='city'?2:it.kind==='com'?(it.c.k===zone?5:4):5;
 vis.sort((a,b)=>rank(a)-rank(b)||a.y-b.y);
 for(const it of vis){const k=it.kind;if(!it.w){const e=k==='pin'?it.nm:it.el;if(k==='pin'){e.style.display='block'}it.el.style.display='';it._on=true;it.w=e.offsetWidth+6;it.h=e.offsetHeight||18}
  if(k==='pin'){const must=rank(it)===0,nm=must||(z>4.5&&free(it.x+11,it.y-it.h/2,it.w,it.h));if(must)used.push([it.x+11,it.y-it.h/2,it.w,it.h]);if(it._nm!==nm){it._nm=nm;it.nm.style.display=nm?'block':'none'}}
  else if(k==='city')it._v=free(it.x-6,it.y-9,it.w,it.h);
  else it._v=free(it.x-it.w/2,it.y-it.h/2,it.w,it.h)}
 for(const it of items){const on=!!it._v;if(it._on!==on){it._on=on;it.el.style.display=on?'':'none'}if(!on)continue;
  const x=Math.round(it.x*2)/2,y=Math.round(it.y*2)/2;if(it._x===x&&it._y===y)continue;it._x=x;it._y=y;const k=it.kind;
  it.el.style.transform=k==='pin'?`translate(${x}px,${y}px)`:k==='city'?`translate(${x-6}px,${y-9}px)`:`translate(${x}px,${y}px) translate(-50%,-50%)`}
}
function labelText(){const l=cb.lang(),li=l==='es'?0:l==='eu'?1:2;for(const it of items){if(it.kind==='com')it.el.textContent=it.c.n[l];else if(it.kind!=='pin')it.el.textContent=it.txt[li];else it.nm.textContent=it.hk.name;it.w=0}camKey=''}
let HOT='',SEL='';
function hover(id){if((id||'')===HOT)return;HOT=id||'';mark()}
function select(id){SEL=id||'';mark()}
function mark(){camKey='';for(const h of H)h.pin?.classList.toggle('hot',h.id===HOT||h.id===SEL||!!current&&h===grp(current)[0])}

// ---------- camera ----------
let anim=null;
function sph(){const o=camera.position.clone().sub(controls.target);const s=new THREE.Spherical().setFromVector3(o);return s}
function flyTo(t,dist,polar,az,ms=1700){
 GOAL={t:t.clone(),dist,polar,az};
 const s0=sph(),t0=controls.target.clone();let da=az-s0.theta;da=Math.atan2(Math.sin(da),Math.cos(da));
 const st=performance.now(),red=matchMedia('(prefers-reduced-motion: reduce)').matches;
 anim=now=>{let k=red?1:Math.min(1,(now-st)/ms);const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  // rise in the middle of the flight for long hops
  const hop=Math.sin(Math.PI*e)*Math.min(80,t0.distanceTo(t)*.45);
  controls.target.lerpVectors(t0,t,e);
  const s=new THREE.Spherical(s0.radius+(dist-s0.radius)*e+hop,s0.phi+(polar-s0.phi)*e,s0.theta+da*e);
  camera.position.setFromSpherical(s).add(controls.target);camera.lookAt(controls.target);if(k>=1)anim=null};
}
// distance from which all the points fit in the part of the screen that nothing covers
let insets=[0,0]; // px covered at the top and at the bottom
function fit(pts,polar,az,ms,min=4,near=1){const b=new THREE.Box3().setFromPoints(pts),c=b.getCenter(new THREE.Vector3());const W=canvas.clientWidth||1,Hh=canvas.clientHeight||1;
 const dir=new THREE.Vector3().setFromSpherical(new THREE.Spherical(1,polar,az)),f=dir.clone().negate(),r=new THREE.Vector3().crossVectors(f,new THREE.Vector3(0,1,0)).normalize(),u=new THREE.Vector3().crossVectors(r,f);
 const tv=Math.tan(Math.PI/12),fh=Math.max(.3,(Hh-insets[0]-insets[1])/Hh),th=tv*W/Hh*(1-Math.min(.4,(TOUCH?150:70)/W)),tV=tv*fh*.86;let d=min;const q=new THREE.Vector3();
 for(const p of pts){q.copy(p).sub(c);const z=q.dot(f);d=Math.max(d,Math.abs(q.dot(r))/th-z,Math.abs(q.dot(u))/tV-z)}
 d*=near;
 if(ms===0){camera.position.setFromSpherical(new THREE.Spherical(d,polar,az)).add(c);controls.target.copy(c);controls.update();GOAL=null}else flyTo(c,d,polar,az,ms)}
let MODE={kind:'home'};
// kind: home | prov | com | route | list (list = whatever the filters leave)
function setMode(m,now){MODE=m;if(!base)return;const ms=now?0:undefined,polar=TOUCH?.8:.96;
 if(m.kind==='route'){const h=H.find(x=>x.id===m.id),g=grp(h),same=current&&grp(current)[0]===g[0];if(current&&!same)closePatch();current=h;mark();zone='all';cSelU.value=0;pSelU.value.set(1,1,1);setHovCom(null);setEX(1.3);patchP=openPatch(h);showBorders();
  const pts=h.r3||[h.p],b=new THREE.Box3().setFromPoints(pts),c=b.getCenter(new THREE.Vector3());let az=now?0:sph().theta;const st=pts[0],dx=st.x-c.x,dz=st.z-c.z;if(Math.hypot(dx,dz)>.3)az=Math.atan2(dx,dz);
  if(TOUCH)az=bestAz(pts,az);fit(pts,TOUCH?.62:.9,az,ms);camKey='';return}
 if(current){closePatch();current=null;mark()}setEX(1.9);const c=m.kind==='com'?COM.find(x=>x.k===m.k):null;zone=c?c.k:'all';cSelU.value=c?c.i:0;pSelU.value.copy(m.kind==='prov'?oneHot(m.k):new THREE.Vector3(1,1,1));selBorder();showBorders();
 for(const it of items)if(it.kind==='com')it.el.classList.toggle('on',zone===it.c.k);
 const hs=H.filter(h=>!h.of&&cb.shown(h));let pts=c?hs.filter(h=>h.r===c.k).map(h=>h.p).concat((c.l3||[]).flat()):m.kind==='prov'?COM.filter(x=>x.p===m.k).flatMap(x=>(x.l3||[]).flat()):m.kind==='list'&&hs.length?hs.flatMap(h=>h.r3||[h.p]):EUS3.flat();
 if(!pts.length)pts=EUS3.flat();fit(pts,polar,0,ms,18,TOUCH&&!c?.66:1);camKey=''}
// on a tall screen, turn the map so the longest side of the hike runs up the screen, keeping the start at the bottom
function bestAz(pts,az){const W=canvas.clientWidth,Hh=canvas.clientHeight-insets[0]-insets[1];if(!W||W>Hh)return az;let best=az,bd=1e9;
 for(let i=-6;i<=6;i++){const a=az+i*Math.PI/12,c=Math.cos(a),s=Math.sin(a);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){const x=p.x*c-p.z*s,y=p.x*s+p.z*c;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const d=Math.max((x1-x0)/W,(y1-y0)/Hh)*(1+Math.abs(i)*.012);if(d<bd){bd=d;best=a}}return best}
// +/- keep any flight in progress going to its destination, only nearer or farther
let GOAL=null;function zoom(f){const s=sph(),g=anim&&GOAL?GOAL:{t:controls.target.clone(),dist:s.radius,polar:s.phi,az:s.theta};flyTo(g.t,Math.min(900,Math.max(controls.minDistance,g.dist*f)),g.polar,g.az,anim?700:380)}
$('zin').onclick=()=>zoom(.6);$('zout').onclick=()=>zoom(1.65);
$('fit').onclick=()=>setMode(MODE);
$('compass').onclick=()=>{const s=sph();flyTo(controls.target.clone(),s.radius,s.phi,0,600)};
$('tilt').onclick=()=>{const s=sph();flyTo(controls.target.clone(),s.radius,s.phi<.3?.96:.06,s.theta,700)};
controls.addEventListener('start',()=>{anim=null;cb.moved()});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;for(const m of LMATS)m.resolution.set(w,h);invalidate();renderer.setSize(w,h,false);camera.aspect=w/h;
 // the centre of the map sits in the middle of what stays uncovered
 camera.setViewOffset(w,h,0,(insets[1]-insets[0])/2,w,h);camera.updateProjectionMatrix();camKey='';XP?.resize()}
new ResizeObserver(resize).observe(canvas);
const comp=$('compass');

// ---------- district and Euskadi borders: drawn by the GPU, rebuilt only when the relief or the selection changes ----------
const LMATS=[];let SREF=0;const lmat=(color,w,op)=>{SREF=SREF%254+1;const m=new LineMaterial({color,linewidth:w,transparent:true,opacity:op,depthTest:false,depthWrite:false,
 stencilWrite:true,stencilRef:SREF,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp});m.resolution.set(canvas.clientWidth||1,canvas.clientHeight||1);LMATS.push(m);return m};
const BORD={all:null,eus:[],sel:[]};
const segsOf=rings=>{const a=[];for(const r of rings)for(let i=0;i<r.length-1;i++)a.push(r[i].x,r[i].y,r[i].z,r[i+1].x,r[i+1].y,r[i+1].z);return a};
function lineObj(pos,mat,order){const g=new LineSegmentsGeometry();g.setPositions(pos);const o=new LineSegments2(g,mat);o.renderOrder=order;o.frustumCulled=false;scene.add(o);return o}
function dropLines(list){for(const o of list){scene.remove(o);o.geometry.dispose()}list.length=0}
function buildBorders(){if(BORD.all){scene.remove(BORD.all);BORD.all.geometry.dispose()}dropLines(BORD.eus);
 BORD.all=lineObj(segsOf(COM.flatMap(c=>c.l3||[])),lmat(0xfffdf4,1,.26),10);
 const e=segsOf(EUS3);BORD.eus.push(lineObj(e,lmat(0xffe9c4,1.6,.62),12));selBorder();showBorders()}
function selBorder(){dropLines(BORD.sel);const c=COM.find(x=>x.k===zone);if(!c||!c.l3)return;const p=segsOf(c.l3);
 BORD.sel.push(lineObj(p,lmat(0xfffdf4,2.2,.95),14));showBorders()}
// overview trails: one GPU line per hike, built once; the camera moves for free
const RL=new Map();
function buildRouteLines(){for(const o of RL.values()){scene.remove(o);o.geometry.dispose()}RL.clear();
 for(const h of H){if(!h.r3||h.of)continue;if(!h._lm)h._lm=lmat(new THREE.Color(0xffcd00),2,.95);
  const o=lineObj(segsOf([h.r3]),h._lm,20);o.visible=false;RL.set(h.id,o)}syncRouteLines(true)}
let rlKey='';
function syncRouteLines(force){const k=[!!current,cb.key(),zone,HOT,SEL].join('|');if(k===rlKey&&!force)return;rlKey=k;
 for(const h of H){const o=RL.get(h.id);if(!o)continue;o.visible=!current&&cb.shown(h);const hot=HOT===h.id||SEL===h.id;o.material.linewidth=hot?4.5:1.6;o.renderOrder=hot?21:20}invalidate()}
function showBorders(){const v=!current;if(BORD.all)BORD.all.visible=v;for(const o of [...BORD.eus,...BORD.sel])o.visible=v;invalidate()}
// ---------- draw only when something changed: an idle map costs nothing ----------
let dirty=3;function invalidate(){dirty=3}
const lastCam=new THREE.Matrix4(),lastProj=new THREE.Matrix4();let lastState='';
function renderIfNeeded(){camera.updateMatrixWorld();if(AGUA)AGUA.visible=!XP?.on&&!current;liU.value=current?.5:1;hzU.value=camera.position.distanceTo(controls.target);
 const st=[cHovU.value,cSelU.value,cOnU.value,pOnU.value,pSelU.value.toArray(),pHovU.value.toArray(),bgU.value.toArray(),holeU.value.toArray(),sinkU.value.toArray(),EX,!!comU.value,!!provU.value,scene.children.length,canvas.width,canvas.height].join();
 if(dirty>0||st!==lastState||!camera.matrixWorld.equals(lastCam)||!camera.projectionMatrix.equals(lastProj)){
  renderer.render(scene,camera);lastCam.copy(camera.matrixWorld);lastProj.copy(camera.projectionMatrix);lastState=st;if(dirty>0)dirty--}}
// ---------- geoEuskadi's photographic mesh: around the route, or wherever someone zooms in ----------
const SAVEDATA=navigator.connection?.saveData;let MREAL=false;
const isSea=(x,z)=>{const k=meta.mPerPx/1000,e=(a,b)=>elevAt((a+meta.w*k/2)/k,(b+meta.h*k/2)/k)<1.2,r=.07;return e(x,z)&&e(x+r,z)&&e(x-r,z)&&e(x,z+r)&&e(x,z-r)};
function malla(){if(SAVEDATA)return null;if(!MAL){MAL=createMalla({THREE,scene,renderer,U:MU,XU,SUNLIB,meta,K:meta.mPerPx/1000,sea:isSea,low:TOUCH,invalidate});mScale()}return MAL}
const mScale=()=>MAL?.scale(MREAL?1:EX,MREAL?0:.14);
// from the top, the hills around are the real ones too (computers only: it is another 20 MB)
function farOn(x,z){if(TOUCH||SAVEDATA||!MAL)return;FAR=FAR||createMalla({THREE,scene,renderer,U:{uMR:MU.uFR,uMC:MU.uFC,uMK:MU.uFK},XU,SUNLIB,meta,K:meta.mPerPx/1000,sea:isSea,low:false,invalidate,far:MU});FAR.area(x-12,z-12,x+12,z+12);FAR.use(true)}
function mArea(){if(current){const pts=(current.r3||[current.p]),b=new THREE.Box3().setFromPoints(pts),m=TOUCH?1.1:2.2;malla()?.area(b.min.x-m,b.min.z-m,b.max.x+m,b.max.z+m);MAL?.quality(TOUCH?5:3);MAL?.use(true);return}
 const r=camera.position.distanceTo(controls.target),t=controls.target;if(r>(TOUCH?6:8)){if(r>11)MAL?.use(false);return}
 const h=TOUCH?2.4:3.6,c=mArea.c;if(!c||Math.hypot(c[0]-t.x,c[1]-t.z)>h*.4||!MAL?.on){mArea.c=[t.x,t.z];malla()?.area(t.x-h,t.z-h,t.x+h,t.z+h);MAL?.quality(TOUCH?7:5);MAL?.use(true)}}
const mTick=(cam,ts)=>{if(!MAL?.on)return false;let u=MAL.update(cam,canvas.clientHeight,ts);const on=MAL.ready&&MAL.on;if(on&&FAR?.on)u=FAR.update(cam,canvas.clientHeight,ts)||u;if(on!==mTick.o||mTick.p!==patchMeshes){mTick.o=on;mTick.p=patchMeshes;for(const m of patchMeshes){const b=new THREE.Box3().setFromObject(m),w=(b.max.x-b.min.x)*.14;m.visible=!(on&&MAL.covers(b.min.x+w,b.min.z+w,b.max.x-w,b.max.z-w)>.97)}cb.mesh?.(on)}return u};
function loop(ts){requestAnimationFrame(loop);if(!canvas.clientWidth)return;ts=ts||performance.now();if(XP?.on){XP.frame(ts);return}
 {const r=camera.position.distanceTo(controls.target),near=Math.max(.02,Math.min(.5,r*.12)),far=Math.min(3000,Math.max(120,r*60));controls.minDistance=MAL?.ready&&MAL.on?.35:2.5;if(Math.abs(near-camera.near)>near*.05){camera.near=near;camera.far=far;camera.updateProjectionMatrix()}mArea();if(mTick(camera,ts))invalidate()}
 if(anim)anim(performance.now());else controls.update();
 const t=controls.target;t.x=Math.max(-bounds.x,Math.min(bounds.x,t.x));t.z=Math.max(-bounds.z,Math.min(bounds.z,t.z));
 const th=sph().theta;comp.hidden=Math.abs(th)<.02;comp.firstElementChild.style.transform=`rotate(${-th}rad)`;$('tilt').textContent=sph().phi<.3?'3D':'2D';pBdU.value=0;
 renderIfNeeded();placeLabels()}


// The overview is a scale model: the Basque Country stands on a 140 m plinth and its neighbours are flattened.
// Sun, shade and horizons need the ground as it is, so the 3D view swaps in the true heights and puts the model back on leaving.
let REAL=null,KEEP=null;
const sheet=(m,f)=>{const p=m.geometry.attributes.position,K=meta.mPerPx/1000,X=meta.w*K/2,Z=meta.h*K/2;for(let i=0;i<p.count;i++)p.setY(i,f((p.getX(i)+m.position.x+X)/K,(p.getZ(i)+m.position.z+Z)/K)/1000);p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere()};
function coarse(g){const c=g.parameters.widthSegments,r=g.parameters.heightSegments,w=c+1,o=[];for(let y=0;y<r;y+=2)for(let x=0;x<c;x+=2){const X=Math.min(c,x+2),Y=Math.min(r,y+2),a=y*w+x,b=Y*w+x,d=Y*w+X,e=y*w+X;o.push(a,b,e,b,d,e)}return new THREE.BufferAttribute(new Uint32Array(o),1)}
function toReal(){if(KEEP||!REAL)return;MREAL=true;mScale();const ms=[...(hdBlocks.length?hdBlocks:[base]),...patchMeshes];KEEP={GG,PATCHES,ms:ms.map(m=>[m,m.geometry.attributes.position.array.slice(),m.geometry.attributes.normal.array.slice()])};
 // far relief with a quarter of the triangles while the 3D is on; the ground near the walker comes from the detail patches
 KEEP.ix=patchMeshes.length?(hdBlocks.length?hdBlocks:[base]).map(m=>{const g=m.geometry,o=g.index;g.setIndex(g.userData.far??=coarse(g));return [g,o]}):[];
 // widest first: each patch meets, at its edge, the relief it lies on
 let under=REAL;const inU=(U,x,y)=>U!==REAL&&x>=U.ox&&y>=U.oy&&x<=U.ox+(U.w-1)*U.s&&y<=U.oy+(U.h-1)*U.s?sampleGrid(U,x,y):sampleGrid(REAL,x,y);
 PATCHES=PATCHES.slice().reverse().map(G=>{const U=under;const d=new Int16Array(G.d.length);for(let j=0,i=0;j<G.h;j++)for(let k=0;k<G.w;k++,i++){const e=Math.min(k/(G.w-1),1-k/(G.w-1),j/(G.h-1),1-j/(G.h-1)),w=Math.max(0,Math.min(1,(e-.09)/.05)),v=Math.max(0,G.d[i]-140);d[i]=w>=1?v:v*w+inU(U,G.ox+k*G.s,G.oy+j*G.s)*(1-w)}return under={...G,d}}).reverse();
 // the wide patch drops below the sharp one, so the two never flicker through each other
 const sharp=PATCHES.length>1?PATCHES[0]:null,drop=(x,y)=>{const u=(x-sharp.ox)/((sharp.w-1)*sharp.s),v=(y-sharp.oy)/((sharp.h-1)*sharp.s),e=Math.min(u,1-u,v,1-v);return e<=.01?0:Math.min(1,(e-.01)/.05)*70};
 GG=REAL;for(const m of ms){const i=patchMeshes.indexOf(m),G=i<0?REAL:PATCHES[PATCHES.length-1-i];sheet(m,sharp&&i===0?(x,y)=>sampleGrid(G,x,y)-drop(x,y):(x,y)=>sampleGrid(G,x,y));m.scale.y=1}}
function toModel(){if(!KEEP)return;MREAL=false;mScale();GG=KEEP.GG;PATCHES=KEEP.PATCHES;for(const [m,p,n] of KEEP.ms){const g=m.geometry;g.attributes.position.array.set(p);g.attributes.normal.array.set(n);g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;m.scale.y=EX}for(const [g,o] of KEEP.ix)g.setIndex(o);KEEP=null}
await boot();
return {setMode,hover,select,resize,lang:labelText,
 insets(t,b){if(insets[0]===t&&insets[1]===b)return;insets=[t,b];resize()},
 dot(i){PDOT=i;camKey=''},
 user(ll,acc){USER=ll?[ll[0],ll[1],acc]:null;camKey=''},
 center(ll,dist){const s=sph();flyTo(P(ll[0],ll[1]),dist||Math.min(s.radius,10),s.phi,s.theta,900)},
 // what the dots say: how hard, or what the sky will do that day
 tint(f){for(const h of H)h.pin?.style.setProperty('--c',f(h));camKey=''},
 refresh(){camKey='';invalidate()},ready:()=>hdP.then(()=>patchP),
 // "live the route": see xp.js
 async xpLoad(){if(!REAL){const g=await heightsFrom(await (await fetch('real.png')).arrayBuffer());REAL={...g,s:3,ox:0,oy:0}}},
 xp(h,o){if(!XP)XP=createXP({THREE,scene,camera,renderer,U:XU,K:meta.mPerPx/1000,meta,EX:()=>1,GG:()=>GG,patches:()=>PATCHES,elevAt,LineMaterial,LineSegments2,LineSegmentsGeometry,touch:TOUCH,resize,labels:$('pano'),lang:cb.lang,fmt:cb.fmt,mesh:t=>mTick(camera,t),meshOn:()=>!!(MAL?.on&&MAL.ready),still:matchMedia('(prefers-reduced-motion: reduce)').matches,
   targets:()=>cb.peaks().map(t=>{const q=toXZ(t.ll[0],t.ll[1]);return {...t,x:q[0],z:q[1]}})});
  toReal();mArea();anim=null;controls.enabled=false;XSAVE=[camera.position.clone(),controls.target.clone()];const m=toXZ(o.top.ll[0],o.top.ll[1]);farOn(m[0],m[1]);
  XP.start({...o,pts:o.pts.map(p=>{const q=toXZ(p.la,p.lo);return {k:p.k,e:p.e,t:p.t,x:q[0],z:q[1]}}),top:{...o.top,x:m[0],z:m[1],orb:o.top.orb?(()=>{const q=toXZ(o.top.orb[0],o.top.orb[1]);return {x:q[0],z:q[1],e:elevAt((q[0]+meta.w*meta.mPerPx/2000)/(meta.mPerPx/1000),(q[1]+meta.h*meta.mPerPx/2000)/(meta.mPerPx/1000)),r:.55}})():null}});return XP},
 xpEnd(){if(!XP?.on)return;XP.stop();FAR?.use(false);toModel();camera.near=.5;camera.far=3000;controls.enabled=true;$('pano').hidden=true;setMode(MODE,true);resize();invalidate();camKey=''}};
}

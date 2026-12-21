import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { LineSegments2 } from './vendor/lines/LineSegments2.js';
import { LineSegmentsGeometry } from './vendor/lines/LineSegmentsGeometry.js';
import { LineMaterial } from './vendor/lines/LineMaterial.js';
{
// ---------- content ----------
const T={
 es:{title:'Euskadi oinez',sub:'Rutas de un día por montes y costa de Euskadi',zone:'Zona',gpx:'Descargar GPX',profhint:'Pasa el cursor o el dedo por el perfil para verlo en el mapa.',wltracks:'Tracks en Wikiloc',wlmore:'Más rutas en Wikiloc',wlnote:'Rutas grabadas por usuarios de Wikiloc que salen del mismo sitio y tienen una distancia parecida. Valoraciones y TrailRank de Wikiloc.',ratings:'valoraciones',addph:'¿Tienes fotos de esta ruta? Súbelas a Wikimedia Commons ↗',search:'Buscar ruta o pueblo',none:'Ninguna ruta coincide.',prov:'Provincia',allprov:'Todas',share:'Copiar enlace',copied:'Enlace copiado',allzones:'Todas las zonas',h_move:'Arrastra para mover',h_zoom:'Rueda para acercar',h_rot:'Botón derecho o Ctrl + arrastrar: girar',h_move_t:'Un dedo: mover',h_zoom_t:'Pellizca: acercar',h_rot_t:'Dos dedos: girar e inclinar',helpt:'Cómo moverte',wikiloc:'Opiniones y tracks en Wikiloc',photos:'Fotos',photo:'Foto',loading:'Modelando el relieve…',all:'Todas',summit:'Cimas',coast:'Costa',family:'En familia',back:'‹ Mapa completo',
  dist:'Distancia',time:'Tiempo',gain:'Desnivel +',diff:'Dificultad',diffs:['','fácil','moderada','difícil'],type:'Tipo',types:{loop:'circular',line:'lineal',oab:'ida y vuelta'},
  loadimg:'Cargando ortofoto y relieve de 5 m…',start:'Inicio',startfin:'Inicio y fin',fin:'Fin',top:'Punto alto',drive:'En coche',drvnote:'Sin tráfico, calculado con OSRM sobre OpenStreetMap',when:'Cuándo ir',best:'mejor época',maybe:'posible, con precauciones',diffl:'Dificultad',alld:'Todas',mwin:'En invierno puede haber nieve o hielo arriba, barro en el camino y pocas horas de luz. Mira el parte antes de salir.',mcoast:'En julio y agosto hace calor en los tramos sin sombra y hay mucha gente; en invierno, los temporales hacen peligrosos los acantilados.',mlow:'En invierno hay barro y pocas horas de luz.',src:'Fuentes',gmaps:'Abrir inicio en Google Maps',
  months:['E','F','M','A','M','J','J','A','S','O','N','D'],withb:'con paradas',prof:'Perfil',calc:'Distancia, desnivel y tiempo calculados sobre el trazado dibujado y el modelo de elevación de 5 m del IGN.',signs:'Senderos señalizados:',routes:n=>n+' rutas',
  kicker:'Bizkaia · Gipuzkoa · Araba',headline:'Rutas de un día por los montes y la costa de Euskadi',dek:'Elige una comarca o busca una cima. Cada ruta trae su trazado sobre el relieve, el perfil, la mejor época y el GPX.',nroutes:'rutas',ncom:'comarcas',nalt:'subidas alternativas',ncomr:(c,n)=>c+' comarcas · '+n+' rutas',clear:'Quitar filtros',allcom:'Comarcas',near:p=>'Otras comarcas de '+p,access:n=>n+' formas de subir',ways:n=>n+' formas de subir',from:s=>'Desde '+s,dark:'Modo oscuro',light:'Modo claro',
  foot:'Datos de distancia, desnivel y tiempo tomados de las fuentes enlazadas en cada ruta; los tiempos en coche son aproximados. Las líneas de ruta siguen los senderos señalizados (GR, PR, SL) de OpenStreetMap donde existen; el resto se traza con BRouter sobre caminos de OpenStreetMap. Fuentes del mapa: ortofoto PNOA y MDT05 cedidos por © Instituto Geográfico Nacional (CC BY 4.0); relieve general de Mapzen/AWS Terrain Tiles; límites del IGN vía es-atlas; caminos © colaboradores de OpenStreetMap. Comprueba siempre el estado del terreno y el tiempo antes de salir. Fotos de Wikimedia Commons, con autor y licencia en cada una.'},
 eu:{title:'Euskadi oinez',sub:'Egun bateko ibilbideak Euskadiko mendi eta kostaldean',zone:'Eremua',gpx:'GPX deskargatu',profhint:'Pasatu kurtsorea edo hatza profilaren gainetik mapan ikusteko.',wltracks:'Trackak Wikiloc-en',wlmore:'Ibilbide gehiago Wikiloc-en',wlnote:'Wikilocen erabiltzaileek grabatutako ibilbideak, leku beretik abiatzen direnak eta antzeko distantzia dutenak. Balorazioak eta TrailRank Wikilocenak dira.',ratings:'balorazio',addph:'Ibilbide honen argazkiak dituzu? Igo itzazu Wikimedia Commons-era ↗',search:'Bilatu ibilbidea edo herria',none:'Ez dago bat datorren ibilbiderik.',prov:'Lurraldea',allprov:'Guztiak',share:'Esteka kopiatu',copied:'Esteka kopiatuta',allzones:'Eremu guztiak',h_move:'Arrastatu mugitzeko',h_zoom:'Gurpila hurbiltzeko',h_rot:'Eskuineko botoia edo Ctrl + arrastatu: biratu',h_move_t:'Hatz bat: mugitu',h_zoom_t:'Atximurkatu: hurbildu',h_rot_t:'Bi hatz: biratu eta makurtu',helpt:'Nola mugitu',wikiloc:'Iritziak eta trackak Wikiloc-en',photos:'Argazkiak',photo:'Argazkia',loading:'Erliebea eraikitzen…',all:'Guztiak',summit:'Gailurrak',coast:'Kostaldea',family:'Familian',back:'‹ Mapa osoa',
  dist:'Distantzia',time:'Denbora',gain:'Igoera',diff:'Zailtasuna',diffs:['','erraza','ertaina','zaila'],type:'Mota',types:{loop:'zirkularra',line:'lineala',oab:'joan-etorria'},
  loadimg:'Ortoargazkia eta 5 m-ko erliebea kargatzen…',start:'Abiapuntua',startfin:'Hasiera eta amaiera',fin:'Amaiera',top:'Punturik garaiena',drive:'Autoz',drvnote:'Trafikorik gabe, OSRM eta OpenStreetMap erabiliz kalkulatua',when:'Noiz joan',best:'garairik onena',maybe:'posible, kontuz ibilita',diffl:'Zailtasuna',alld:'Guztiak',mwin:'Neguan elurra edo izotza egon daiteke goian, lokatza bidean eta argi-ordu gutxi. Begiratu eguraldia irten aurretik.',mcoast:'Uztailean eta abuztuan beroa egiten du itzalik gabeko zatietan eta jende asko dago; neguan, ekaitzek arriskutsu bihurtzen dituzte itsaslabarrak.',mlow:'Neguan lokatza eta argi-ordu gutxi daude.',src:'Iturriak',gmaps:'Ireki abiapuntua Google Mapsen',
  months:['U','O','M','A','M','E','U','A','I','U','A','A'],withb:'atsedenekin',prof:'Profila',calc:'Distantzia, igoera eta denbora marraztutako ibilbidearen eta IGNren 5 m-ko altuera-ereduaren gainean kalkulatuak.',signs:'Seinaleztatutako bideak:',routes:n=>n+' ibilbide',
  kicker:'Bizkaia · Gipuzkoa · Araba',headline:'Egun bateko ibilbideak Euskadiko mendi eta kostaldean',dek:'Aukeratu eskualde bat edo bilatu gailur bat. Ibilbide bakoitzak bere trazadura du erliebearen gainean, profila, garairik onena eta GPXa.',nroutes:'ibilbide',ncom:'eskualde',nalt:'beste igoera',ncomr:(c,n)=>c+' eskualde · '+n+' ibilbide',clear:'Kendu iragazkiak',allcom:'Eskualdeak',near:p=>({Bizkaia:'Bizkaiko',Gipuzkoa:'Gipuzkoako',Araba:'Arabako'}[p]||p)+' beste eskualdeak',access:n=>'Igotzeko '+n+' modu',ways:n=>'Igotzeko '+n+' modu',from:s=>s,dark:'Modu iluna',light:'Modu argia',
  foot:'Distantzia, igoera eta denbora datuak ibilbide bakoitzean lotutako iturrietatik hartuak dira; autoko denborak gutxi gorabeherakoak dira. Ibilbide-lerroek OpenStreetMapeko seinaleztatutako bideak (GR, PR, SL) jarraitzen dituzte daudenean; gainerakoa BRouterrekin marraztuta dago OpenStreetMapeko bideen gainean. Maparen iturriak: PNOA ortoargazkia eta MDT05, © Instituto Geográfico Nacional-ek lagata (CC BY 4.0); erliebe orokorra Mapzen/AWS Terrain Tiles; mugak IGNrenak es-atlas bidez; bideak © OpenStreetMapeko laguntzaileak. Egiaztatu beti lurraren egoera eta eguraldia irten aurretik. Argazkiak Wikimedia Commons-etik, egilea eta lizentzia bakoitzean.'},
 en:{title:'Euskadi oinez',sub:'Day hikes across the Basque mountains and coast',zone:'Area',gpx:'Download GPX',profhint:'Move the cursor or your finger along the profile to see it on the map.',wltracks:'Tracks on Wikiloc',wlmore:'More routes on Wikiloc',wlnote:'Routes recorded by Wikiloc users that start from the same place and have a similar distance. Ratings and TrailRank are Wikiloc’s.',ratings:'ratings',addph:'Got photos of this route? Upload them to Wikimedia Commons ↗',search:'Search a route or town',none:'No route matches.',prov:'Province',allprov:'All',share:'Copy link',copied:'Link copied',allzones:'All areas',h_move:'Drag to move',h_zoom:'Scroll to zoom',h_rot:'Right-drag or Ctrl + drag: rotate',h_move_t:'One finger: move',h_zoom_t:'Pinch: zoom',h_rot_t:'Two fingers: rotate and tilt',helpt:'Getting around',wikiloc:'Reviews and tracks on Wikiloc',photos:'Photos',photo:'Photo',loading:'Shaping the terrain…',all:'All',summit:'Summits',coast:'Coast',family:'Family',back:'‹ Full map',
  dist:'Distance',time:'Time',gain:'Elevation gain',diff:'Difficulty',diffs:['','easy','moderate','hard'],type:'Type',types:{loop:'loop',line:'one way',oab:'out and back'},
  loadimg:'Loading aerial photo and 5 m terrain…',start:'Start',startfin:'Start and finish',fin:'Finish',top:'High point',drive:'By car',drvnote:'Without traffic, computed with OSRM on OpenStreetMap',when:'When to go',best:'best time',maybe:'possible, take care',diffl:'Difficulty',alld:'All',mwin:'In winter there can be snow or ice on top, mud on the path and short daylight. Check the forecast before you set out.',mcoast:'In July and August the unshaded stretches get hot and busy; in winter, storms make the cliffs dangerous.',mlow:'In winter expect mud and short daylight.',src:'Sources',gmaps:'Open start in Google Maps',
  months:['J','F','M','A','M','J','J','A','S','O','N','D'],withb:'with breaks',prof:'Profile',calc:'Distance, gain and time are computed from the drawn route and IGN\'s 5 m elevation model.',signs:'Waymarked trails:',routes:n=>n+' routes',
  kicker:'Bizkaia · Gipuzkoa · Araba',headline:'Day hikes across the mountains and coast of the Basque Country',dek:'Pick a district or search for a summit. Each route comes with its line on the relief, the profile, the best months and a GPX.',nroutes:'routes',ncom:'districts',nalt:'alternative ascents',ncomr:(c,n)=>c+' districts · '+n+' routes',clear:'Clear filters',allcom:'Districts',near:p=>'Other districts in '+p,access:n=>n+' ways up',ways:n=>n+' ways up',from:s=>'From '+s,dark:'Dark mode',light:'Light mode',
  foot:'Distance, gain and time come from the sources linked on each route; drive times are approximate. Route lines follow the OpenStreetMap waymarked trails (GR, PR, SL) where they exist; the rest is drawn with BRouter on OpenStreetMap paths. Map sources: PNOA aerial photos and MDT05 terrain courtesy of © Instituto Geográfico Nacional (CC BY 4.0); overview relief from Mapzen/AWS Terrain Tiles; boundaries from IGN via es-atlas; paths © OpenStreetMap contributors. Always check trail conditions and the forecast before you set out. Photos from Wikimedia Commons, with author and licence on each.'}
};
// content comes from data.js, which tools/build.py writes from data/
const EO=window.EO;const {COM,DRV,H,WAY}=EO;const {EUSLINE,COMLINES,CITIES,AREAS}=EO.MAP;const REG=COM;
for(const h of H)if(h.of){const p=H.find(x=>x.id===h.of);for(const k of ['name','ll','note'])if(h[k]==null&&p[k]!=null)h[k]=p[k]}
const ICONS={peak:'<path d="M2 20 9 7l4 6 3-4 6 11z"/>',coast:'<path d="M2 15c3 0 3-2 6-2s3 2 6 2 3-2 6-2v3c-3 0-3 2-6 2s-3-2-6-2-3 2-6 2zM6 11l4-7 4 7z"/>',
 falls:'<path d="M7 3h4v18H7zM13 3h4v10h-4zM4 19c2 0 3 2 4 2H3zM13 17c1-1 4-1 5 0v4h-5z"/>',forest:'<path d="M12 2 5 12h4l-5 7h7v3h2v-3h7l-5-7h4z"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const regOf=k=>REG.find(r=>r.k===k);

// ---------- state ----------
let lang='es';try{const s=localStorage.getItem('eo-lang');if(T[s])lang=s;else if(/^eu/.test(navigator.language))lang='eu';else if(!/^es/.test(navigator.language))lang='en'}catch(e){}
let filter='all',dfl='all',dur='all',car='all',typ='all',zone='all',prov='all',query='',current=null,PH={},WL={},PROV=null;
fetch('wl.json').then(r=>r.ok?r.json():{}).then(j=>{WL=j;if(current)renderDetail(current)}).catch(()=>{});
fetch('ph/index.json').then(r=>r.ok?r.json():{}).then(j=>{PH=j;if(current)renderDetail(current)}).catch(()=>{});

// ---------- three ----------
const canvas=document.getElementById('map');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,stencil:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,0.5,2000);
const controls=new OrbitControls(camera,canvas);
Object.assign(controls,{mouseButtons:{LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE},touches:{ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN},keyPanSpeed:25,zoomSpeed:1.6,panSpeed:1.2,enableDamping:true,dampingFactor:.08,minDistance:2.5,maxDistance:330,maxPolarAngle:1.2,minPolarAngle:.05,screenSpacePanning:false,zoomToCursor:true});
scene.add(new THREE.HemisphereLight(0xfffaf0,0xb8ad96,1.55));
const sun=new THREE.DirectionalLight(0xffffff,1.25);sun.position.set(-60,90,-50);scene.add(sun);
controls.listenToKeyEvents(window);
let EX=1.9;const bgU={value:new THREE.Vector3(.925,.894,.827)};
const comU={value:null},cSelU={value:0},cHovU={value:0},cOnU={value:0};const provU={value:null},pSelU={value:new THREE.Vector3(1,1,1)},pHovU={value:new THREE.Vector3()},pOnU={value:0},pBdU={value:1};
const holeU={value:new THREE.Vector4(1e9,1e9,-1e9,-1e9)},bU={value:new THREE.Vector2(1,1)},sinkU={value:new THREE.Vector4(1e9,1e9,-1e9,-1e9)},sinkB={value:1};
function terrainMat(tex){const m=new THREE.MeshLambertMaterial({map:tex});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uBg:bgU,uHole:holeU,uB:bU,uSink:sinkU,uSinkB:sinkB,uProv:provU,uPSel:pSelU,uPHov:pHovU,uPOn:pOnU,uPBd:pBdU,uCom:comU,uCSel:cSelU,uCHov:cHovU,uCOn:cOnU});
  // under the detail patch the overview sinks out of sight, so the photo is never covered by the coarser relief
  sh.vertexShader='varying vec3 vW;uniform vec4 uSink;uniform float uSinkB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 w0=modelMatrix*vec4(transformed,1.0);vec2 dd=min(w0.xz-uSink.xy,uSink.zw-w0.xz);transformed.y-=smoothstep(0.0,uSinkB,min(dd.x,dd.y))*0.45;}').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;');
  sh.fragmentShader='uniform vec3 uBg;uniform vec4 uHole;uniform vec2 uB;varying vec3 vW;uniform sampler2D uProv;uniform vec3 uPSel;uniform vec3 uPHov;uniform float uPOn;uniform float uPBd;uniform sampler2D uCom;uniform float uCSel;uniform float uCHov;uniform float uCOn;\n'+sh.fragmentShader
   .replace('void main() {','void main() {\nif(vW.x>uHole.x&&vW.x<uHole.z&&vW.z>uHole.y&&vW.z<uHole.w)discard;')
   .replace('#include <dithering_fragment>','if(uPOn>0.5){vec3 pm=texture2D(uProv,vW.xz/(2.0*uB)+0.5).rgb;float inE=clamp(pm.r+pm.g+pm.b,0.0,1.0);float sl=clamp(dot(pm,uPSel),0.0,1.0);vec3 c=gl_FragColor.rgb;float gy=dot(c,vec3(.3,.59,.11));gl_FragColor.rgb=mix(c,mix(c,vec3(gy),.65)*.86,(inE-sl));gl_FragColor.rgb+=clamp(dot(pm,uPHov),0.0,1.0)*vec3(.09,.08,.05);vec3 b3=1.0-smoothstep(vec3(0.0),vec3(.24),abs(pm-.5));float bd=max(b3.r,max(b3.g,b3.b));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.0,.98,.93),bd*.8*uPBd);}\nif(uCOn>0.5){vec2 cq=vW.xz/(2.0*uB)+0.5;vec2 tx=vec2(1.0/675.0,1.0/576.0);float ci=floor(texture2D(uCom,cq).r*25.5+.5);float n1=floor(texture2D(uCom,cq+vec2(tx.x,0.)).r*25.5+.5),n2=floor(texture2D(uCom,cq-vec2(tx.x,0.)).r*25.5+.5),n3=floor(texture2D(uCom,cq+vec2(0.,tx.y)).r*25.5+.5),n4=floor(texture2D(uCom,cq-vec2(0.,tx.y)).r*25.5+.5);float cb=(ci>.5&&(n1!=ci||n2!=ci||n3!=ci||n4!=ci))?1.:0.;vec3 c2=gl_FragColor.rgb;bool sel=uCSel>.5&&abs(ci-uCSel)<.5;if(uCSel>.5&&!sel){float gy=dot(c2,vec3(.3,.59,.11));c2=mix(c2,vec3(gy),.62)*.84;}if(uCHov>.5&&abs(ci-uCHov)<.5)c2+=vec3(.09,.08,.05);gl_FragColor.rgb=c2;}\nvec2 q=vW.xz/(2.0*uB)+0.5;float eg=smoothstep(0.0,0.09,min(min(q.x,1.0-q.x),min(q.y,1.0-q.y)));gl_FragColor.rgb=mix(uBg,gl_FragColor.rgb,eg);\n#include <dithering_fragment>')};
 return m}
function patchMat(tex){const m=new THREE.MeshLambertMaterial({map:tex,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a*=smoothstep(0.0,0.14,min(min(vMapUv.x,1.0-vMapUv.x),min(vMapUv.y,1.0-vMapUv.y)));\n#include <dithering_fragment>')};return m}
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
 m.position.set((G.ox+c0*G.s)*K-meta.w*K/2+cols*cell/2,0,(G.oy+r0*G.s)*K-meta.h*K/2+rows*cell/2);return m}
let GG=null,HDX=null,base=null,hdBlocks=[];
function readBg(){const m=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);if(m)bgU.value.set(m[0]/255,m[1]/255,m[2]/255)}
readBg();new MutationObserver(readBg).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',readBg);let meta,heights,toXZ,elevAt;

async function getBuf(url,onp){const r=await fetch(url);const tot=+r.headers.get('content-length')||0;const rd=r.body.getReader();const parts=[];let got=0;
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp(got,tot)}const out=new Uint8Array(got);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out.buffer}

async function boot(){
 meta=await (await fetch('meta.json')).json();
 const prog={a:[0,1.0e6],b:[0,0.5e6]};const upd=()=>{const g=prog.a[0]+prog.b[0],t=prog.a[1]+prog.b[1];document.getElementById('bar').style.width=Math.min(100,g/t*100)+'%'};
 const rtP=fetch('routes.json').then(r=>r.json()).catch(()=>({}));
 const [jb,hb]=await Promise.all([getBuf('relief.jpg',(g,t)=>{prog.a=[g,t||1.0e6];upd()}),getBuf('height.png',(g,t)=>{prog.b=[g,t||0.5e6];upd()})]);
 {const g=await heightsFrom(hb);heights=g.d}
 const {mw,mh,w,h,step,mPerPx}=meta,K=mPerPx/1000,N=2**meta.z*256;
 const Wk=w*K,Hk=h*K;
 toXZ=(lat,lon)=>{const px=(lon+180)/360*N-meta.x0*256-meta.cx;const s=Math.sin(lat*Math.PI/180);const py=(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*N-meta.y0*256-meta.cy;return [px*K-Wk/2,py*K-Hk/2,px,py]};
 GG={d:heights,w:mw,h:mh,s:step,ox:0,oy:0};bU.value.set(Wk/2,Hk/2);
 elevAt=(px,py)=>{for(const G of PATCHES)if(px>G.ox&&py>G.oy&&px<G.ox+(G.w-1)*G.s&&py<G.oy+(G.h-1)*G.s)return sampleGrid(G,px,py);return sampleGrid(GG,px,py)};
 const geo=new THREE.PlaneGeometry(Wk,Hk,mw-1,mh-1);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,heights[i]/1000);
 geo.computeVertexNormals();
 const bmp=await createImageBitmap(new Blob([jb],{type:'image/jpeg'}),{imageOrientation:'flipY'});
 const tex=new THREE.Texture(bmp);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;
 base=new THREE.Mesh(geo,terrainMat(tex));base.scale.y=EX;scene.add(base);
 // skirt below the edges so the plinth reads as a slab
 bounds={x:Wk/2,z:Hk/2};
 ROUTES=await rtP;drapeRoutes();drapeCom();buildBorders();buildRouteLines();
 buildLabels();homeView(true);resize();applyLang();route();
 loadHD();loadProv();loadCom();
 const L=document.getElementById('load');L.style.opacity=0;setTimeout(()=>L.remove(),650);
 loop();
}
let bounds={x:1,z:1},ROUTES={},camKey='';
function drapeRoutes(only){for(const hk of H){if(only&&hk!==only)continue;const c=ROUTES[hk.id];if(c)hk.r3=c.map(p=>{const [x,z,px,py]=toXZ(p[1],p[0]);return new THREE.Vector3(x,elevAt(px,py)/1000*EX+.012,z)})}}
const PV=[['bi','Bizkaia'],['gi','Gipuzkoa'],['ar','Araba']];let PMASK=null;
async function loadProv(){try{const b=await (await fetch('prov.png')).blob();const bmp=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(bmp.width,bmp.height),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0);PMASK={d:cx.getImageData(0,0,bmp.width,bmp.height).data,w:bmp.width,h:bmp.height};
 const t=new THREE.Texture(bmp);t.flipY=false;t.needsUpdate=true;provU.value=t;pOnU.value=1;for(const h of H){const c=ROUTES[h.id];h.pv=(c&&provAtLL([c[0][1],c[0][0]]))||provAtLL(h.ll)}if(!current)rerender()}catch(e){}}
function provAtPx(px,py){if(!PMASK)return null;const i=Math.floor(px/meta.w*PMASK.w),j=Math.floor(py/meta.h*PMASK.h);if(i<0||j<0||i>=PMASK.w||j>=PMASK.h)return null;const o=(j*PMASK.w+i)*4,d=PMASK.d;
 const m=Math.max(d[o],d[o+1],d[o+2]);if(m<128)return null;return m===d[o]?'bi':m===d[o+1]?'gi':'ar'}
function provAtLL(ll){const r=toXZ(ll[0],ll[1]);return provAtPx(r[2],r[3])}
const oneHot=k=>new THREE.Vector3(k==='bi'?1:0,k==='gi'?1:0,k==='ar'?1:0);
const ray=new THREE.Raycaster(),mxy=new THREE.Vector2();let hovProv=null,downXY=null;
function pickProv(e){if(!PMASK||current)return null;const r=canvas.getBoundingClientRect();mxy.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mxy,camera);
 const hit=ray.intersectObjects(hdBlocks.length?hdBlocks:[base],false)[0];if(!hit)return null;const K=meta.mPerPx/1000;return provAtPx((hit.point.x+meta.w*K/2)/K,(hit.point.z+meta.h*K/2)/K)}
function setHovProv(k){if(k===hovProv)return;hovProv=k;pHovU.value.copy(k?oneHot(k):new THREE.Vector3());canvas.style.cursor=k?'pointer':'';for(const it of items)if(it.kind==='prov')it.el.classList.toggle('on',it.pk===k||prov===it.pk)}
let CMASK=null;
async function loadCom(){try{const b=await (await fetch('com.png')).blob();const bmp=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const oc=new OffscreenCanvas(bmp.width,bmp.height),cx=oc.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0);CMASK={d:cx.getImageData(0,0,bmp.width,bmp.height).data,w:bmp.width,h:bmp.height};
 const t=new THREE.Texture(bmp);t.flipY=false;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;comU.value=t;cOnU.value=1}catch(e){console.warn('com',e)}}
function comAtPx(px,py){if(!CMASK)return null;const i=Math.floor(px/meta.w*CMASK.w),j=Math.floor(py/meta.h*CMASK.h);if(i<0||j<0||i>=CMASK.w||j>=CMASK.h)return null;return COM[Math.round(CMASK.d[(j*CMASK.w+i)*4]/10)-1]||null}
function pickCom(e){if(!CMASK||current)return null;const r=canvas.getBoundingClientRect();mxy.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mxy,camera);
 const hit=ray.intersectObjects(hdBlocks.length?hdBlocks:[base],false)[0];if(!hit)return null;const K=meta.mPerPx/1000;return comAtPx((hit.point.x+meta.w*K/2)/K,(hit.point.z+meta.h*K/2)/K)}
let hovCom=null;
function setHovCom(c){const k=c?c.k:null;if(k===hovCom)return;hovCom=k;cHovU.value=c?c.i:0;canvas.style.cursor=c?'pointer':'';
 for(const it of items)if(it.kind==='com')it.el.classList.toggle('on',it.c.k===k||zone===it.c.k);document.querySelectorAll('.cc').forEach(x=>x.classList.toggle('hot',x.dataset.c===k))}
canvas.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch'){setHovCom(null);return}setHovCom(pickCom(e))});
canvas.addEventListener('pointerleave',()=>setHovCom(null));
canvas.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY]});
canvas.addEventListener('pointerup',e=>{if(!downXY||Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>6)return;const c=pickCom(e);if(c&&zone!==c.k)nav('c-'+c.k)});
// choose a province: frame it, grey out the others and keep only its routes
function setProv(k){prov=k;for(const it of items)if(it.kind==='prov')it.el.classList.toggle('on',prov===it.pk);
 if(curKey()){nav('');return}
 pSelU.value.copy(k==='all'?new THREE.Vector3(1,1,1):oneHot(k));rerender();$('scroll').scrollTop=0;frameProv()}
function frameProv(){if(prov==='all'){homeView(false);return}
 const hs=H.filter(h=>!h.of&&h.pv===prov&&h.p);if(!hs.length)return;const b=new THREE.Box3().setFromPoints(hs.map(h=>h.p));const c=b.getCenter(new THREE.Vector3());
 flyTo(c,Math.min(260,b.getSize(new THREE.Vector3()).length()*1.05+30),.8,sph().theta)}
function flyCom(c){const pts=H.filter(h=>!h.of&&h.r===c.k&&h.p).map(h=>h.p);pts.push(P(c.ll[0],c.ll[1]));const b=new THREE.Box3().setFromPoints(pts);const ctr=b.getCenter(new THREE.Vector3());
 const rad=Math.max(8,b.getSize(new THREE.Vector3()).length()/2);flyTo(ctr,Math.min(200,rad*3.2+24),.8,sph().theta)}
function setEX(v){if(v===EX)return;EX=v;for(const o of [base,...hdBlocks,...patchMeshes])if(o)o.scale.y=v;drapeAll()}
let EUS3=[];function drapeCom(){const K=meta.mPerPx/1000,X0=meta.w*K/2,Z0=meta.h*K/2;const ring=f=>{const a=[];for(let i=0;i<f.length;i+=2)a.push(new THREE.Vector3(f[i]*K-X0,elevAt(f[i],f[i+1])/1000*EX+.03,f[i+1]*K-Z0));a.push(a[0]);return a};EUS3=EUSLINE.map(ring);for(const c of COM)c.l3=(COMLINES[c.k]||[]).map(f=>{const a=[];for(let i=0;i<f.length;i+=2)a.push(new THREE.Vector3(f[i]*K-X0,elevAt(f[i],f[i+1])/1000*EX+.03,f[i+1]*K-Z0));a.push(a[0]);return a})}
function drapeAll(){drapeCom();buildBorders();for(const it of items)if(it.ll)it.p.copy(P(...it.ll));drapeRoutes();buildRouteLines();camKey=''}
// sharper overview (28 m) in 2x2 blocks, loaded after the first picture
async function loadHD(){try{
 HDX=await (await fetch('hd/index.json')).json();const g=HDX.global;
 const G=await heightsFrom(await (await fetch('hd/g_h.png')).arrayBuffer());const s=g.step/2;const GH={...G,s,ox:0,oy:0};
 const cols=g.bw/g.step,rows=g.bh/g.step,blocks=[];
 for(let j=0;j<g.blocks[1];j++)for(let i=0;i<g.blocks[0];i++){const t=await texFrom(`hd/g_${i}_${j}.jpg`);blocks.push(gridMesh(GH,i*cols,j*rows,cols,rows,terrainMat(t)));await new Promise(r=>requestAnimationFrame(r))}
 for(const b of blocks)scene.add(b);hdBlocks=blocks;scene.remove(base);base.geometry.dispose();base.material.map.dispose();
 GG=GH;drapeAll();if(current)openPatch(current)}catch(e){console.warn('HD relief not loaded',e)}}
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
 if(!L.length)return;patchFor=pk;const PL=document.getElementById('pload');
 try{let e=patchCache.get(pk);
  if(!e){PL.textContent=T[lang].loadimg;PL.hidden=false;e=await Promise.all(L.map(([pre,key,off])=>loadLayer(pre,key,pk,off)));patchCache.set(pk,e);
   if(patchCache.size>3){const [k,o]=patchCache.entries().next().value;if(k!==pk){for(const x of o){x.mesh.geometry.dispose();x.mesh.material.map.dispose()}patchCache.delete(k)}}}
  if(patchFor!==pk)return;
  for(const m of patchMeshes)scene.remove(m);patchMeshes=e.map(x=>x.mesh);for(const m of patchMeshes){m.scale.y=EX;scene.add(m)}
  PATCHES=e.map(x=>x.G).reverse();   // sharpest first for elevation lookups
  const P0=e[0].P0,K=meta.mPerPx/1000,x0=P0.x*K-meta.w*K/2,z0=P0.y*K-meta.h*K/2,ww=P0.w*K,hh=P0.h*K;holeU.value.set(x0+ww*.2,z0+hh*.2,x0+ww*.8,z0+hh*.8);sinkU.value.set(x0,z0,x0+ww,z0+hh);sinkB.value=Math.min(ww,hh)*.13;
  for(const x of grp(h))drapeRoutes(x);h.p.copy(P(...h.ll));camKey=''}catch(err){console.warn('patch',err)}finally{if(patchFor===pk||!patchFor)PL.hidden=true}}
function closePatch(){document.getElementById('pload').hidden=true;patchFor=null;for(const m of patchMeshes)scene.remove(m);patchMeshes=[];PATCHES=[];holeU.value.set(1e9,1e9,-1e9,-1e9);sinkU.value.set(1e9,1e9,-1e9,-1e9);drapeAll()}
const P=(lat,lon)=>{const [x,z,px,py]=toXZ(lat,lon);return new THREE.Vector3(x,elevAt(px,py)/1000*EX+.15,z)};

// ---------- labels & pins ----------
const LB=document.getElementById('labels');const items=[];
function buildLabels(){
 for(const a of AREAS){const pk=a[0]==='prov'?({BIZKAIA:'bi',GIPUZKOA:'gi','ÁLAVA':'ar'})[a[1]]:null;const el=document.createElement(pk?'button':'div');el.className='lbl '+a[0];if(pk){el.onclick=()=>setProv(prov===pk?'all':pk);el.onmouseenter=()=>setHovProv(pk);el.onmouseleave=()=>setHovProv(null)}LB.append(el);items.push({el,p:P(a[4],a[5]),ll:[a[4],a[5]],txt:a.slice(1,4),kind:a[0],pk})}
 for(const c of CITIES){const el=document.createElement('div');el.className='lbl city';LB.append(el);items.push({el,p:P(c[3],c[4]),ll:[c[3],c[4]],txt:c.slice(0,3),kind:'city'})}
 for(const c of COM){const b=document.createElement('button');b.className='lbl cname';b.onclick=()=>{nav('c-'+c.k)};b.onmouseenter=()=>setHovCom(c);b.onmouseleave=()=>setHovCom(null);LB.append(b);items.push({el:b,p:P(c.ll[0],c.ll[1]),ll:c.ll,kind:'com',c})}
 for(const hk of H){if(!hk.ll)hk.ll=H.find(x=>x.id===hk.of).ll;hk.p=P(hk.ll[0],hk.ll[1]);if(hk.of)continue;const r=regOf(hk.r);const b=document.createElement('button');b.className='lbl pin';b.style.background=r.c;b.innerHTML=svg(hk.ic)+'<span class="nm"></span>';
  b.addEventListener('click',()=>open(hk.id));b.addEventListener('mouseenter',()=>hot(hk.id,true));b.addEventListener('mouseleave',()=>hot(hk.id,false));
  LB.append(b);hk.pin=b;hk.p=P(hk.ll[0],hk.ll[1]);items.push({el:b,p:hk.p,ll:hk.ll,kind:'pin',hk})}
}
const v=new THREE.Vector3();
const RT=document.getElementById('rt');
function routePath(pts,W,Hh){let d='',pen=false;for(const q of pts){v.copy(q).project(camera);if(v.z>1){pen=false;continue}
 const x=((v.x+1)/2*W).toFixed(1),y=((1-v.y)/2*Hh).toFixed(1);d+=(pen?'L':'M')+x+' '+y;pen=true}return d}
const MKS=document.getElementById('mk-s'),MKE=document.getElementById('mk-e');
function placeMarks(W,Hh){const on=current&&current.r3;MKS.hidden=MKE.hidden=!on;document.getElementById('wps').hidden=!on;if(!on)return;
 const put=(el,q)=>{v.copy(q).project(camera);const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;el.style.display=v.z<1?'':'none';el.style.transform=`translate(${x}px,${y}px) translate(-12px,-50%)`};
 put(MKS,current.r3[0]);const line=current.type==='line';MKE.hidden=!line;if(line)put(MKE,current.r3[current.r3.length-1]);
 MKS.textContent=line?T[lang].start:T[lang].startfin;MKE.textContent=T[lang].fin;
 const W2=document.getElementById('wps'),list=(WAY[current.id]||[]).filter(w=>Math.hypot(w[1]-current.ll[0],w[2]-current.ll[1])>0.002);
 if(W2.dataset.id!==current.id){W2.dataset.id=current.id;W2.innerHTML=list.map(()=>'<div class="lbl wp"></div>').join('');[...W2.children].forEach((el,i)=>el.textContent=list[i][0])}
 [...W2.children].forEach((el,i)=>{v.copy(P(list[i][1],list[i][2])).project(camera);const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;el.style.display=v.z<1?'':'none';el.style.transform=`translate(${x}px,${y}px) translate(-6px,-50%)`})}
// chevrons every ~70 px along the way out, so the walking direction reads at a glance
let ARWC='#333';function arrows(pts,W,Hh,n){let out='',acc=35,prev=null;for(let i=0;i<n;i++){v.copy(pts[i]).project(camera);if(v.z>1){prev=null;continue}
 const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh;if(prev){const dx=x-prev[0],dy=y-prev[1],L=Math.hypot(dx,dy);acc+=L;
  if(acc>=70&&L>0.5){acc=0;out+=`<path class="arw" stroke="${ARWC}" d="M-5 -5.5L4 0L-5 5.5L-2.5 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.atan2(dy,dx)*180/Math.PI).toFixed(0)})"/>`}}prev=[x,y]}return out}
let PDOT=-1;
function placeRoutes(W,Hh){let out='';placeMarks(W,Hh);
 
 if(current){if(current.r3){const g=grp(current),multi=g.length>1;let alt='';if(multi)g.forEach((x,i)=>{if(x!==current&&x.r3)alt+=`<path class="cas" style="stroke-width:6;opacity:.6" d="${routePath(x.r3,W,Hh)}"/><path class="faint alt" stroke="${GC[i]}" d="${routePath(x.r3,W,Hh)}"/>`});
  const d=routePath(current.r3,W,Hh),col=multi?GC[g.indexOf(current)]:regOf(current.r).c,n=current.type==='oab'?Math.ceil(current.r3.length/2):current.r3.length;ARWC=col;out=alt+`<path class="cas" d="${d}"/><path class="ln" stroke="${col}" d="${d}"/>`+arrows(current.r3,W,Hh,n);
  if(PDOT>=0&&current.r3[PDOT]){v.copy(current.r3[PDOT]).project(camera);if(v.z<1)out+=`<circle class="pdot" r="7" stroke="${col}" cx="${((v.x+1)/2*W).toFixed(1)}" cy="${((1-v.y)/2*Hh).toFixed(1)}"/>`}}}
 RT.innerHTML=out}
function placeLabels(force){
 const key=camera.position.toArray().map(n=>n.toFixed(3)).join()+controls.target.toArray().map(n=>n.toFixed(3)).join()+canvas.clientWidth+'x'+canvas.clientHeight+(current?current.id:'')+filter+dfl+dur+car+typ+zone+prov+query+HOT;
 syncRouteLines();if(key===camKey&&!force)return;camKey=key;
 placeRoutes(canvas.clientWidth,canvas.clientHeight);
 const W=canvas.clientWidth,Hh=canvas.clientHeight,li=lang==='es'?0:lang==='eu'?1:2,d=camera.position.distanceTo(controls.target);
 LB.classList.toggle('near',d<70);LB.classList.toggle('far',!current&&zone==='all'&&d>=70);
 for(const it of items){v.copy(it.p).project(camera);
  const vis=v.z<1&&v.x>-1.1&&v.x<1.1&&v.y>-1.1&&v.y<1.1;
  const k=it.kind;const on=k==='zone'?false:k==='com'?vis&&!current&&d<175&&d>16:(k==='nb'||k==='prov'||k==='sea')?vis&&d>55:k==='city'?vis&&d<260:vis;
  if(it._on!==on){it._on=on;it.el.style.display=on?'':'none'}if(!on)continue;
  const x=Math.round((v.x+1)/2*W*2)/2,y=Math.round((1-v.y)/2*Hh*2)/2;if(it._x===x&&it._y===y)continue;it._x=x;it._y=y;
  it.el.style.transform=k==='pin'?`translate(${x}px,${y}px)`:k==='city'?`translate(${x-6}px,${y-9}px)`:`translate(${x}px,${y}px) translate(-50%,-50%)`;
 }
}
function labelText(){const li=lang==='es'?0:lang==='eu'?1:2;for(const it of items){if(it.kind==='com')it.el.textContent=it.c.n[lang];else if(it.kind!=='pin')it.el.textContent=it.txt[li];else it.el.querySelector('.nm').textContent=it.hk.name}}
let HOT='';
function hot(id,on){HOT=on?id:(HOT===id?'':HOT);camKey='';const hk=H.find(x=>x.id===id);hk.pin?.classList.toggle('hot',on);document.querySelector(`.rc[data-id="${id}"]`)?.classList.toggle('hot',on)}

// ---------- camera ----------
const HOME={t:new THREE.Vector3(-2,0,4),dist:225,polar:.78,az:0};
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
function homeView(now){if(now){camera.position.setFromSpherical(new THREE.Spherical(HOME.dist,HOME.polar,HOME.az)).add(HOME.t);controls.target.copy(HOME.t);controls.update()}else flyTo(HOME.t,HOME.dist,HOME.polar,HOME.az)}
// +/- keep any flight in progress going to its destination, only nearer or farther
let GOAL=null;function zoom(f){const s=sph(),g=anim&&GOAL?GOAL:{t:controls.target.clone(),dist:s.radius,polar:s.phi,az:s.theta};flyTo(g.t,Math.min(330,Math.max(2.5,g.dist*f)),g.polar,g.az,anim?700:380)}
document.getElementById('zin').onclick=()=>zoom(.65);document.getElementById('zout').onclick=()=>zoom(1.5);
document.getElementById('home').onclick=()=>{if(curKey())nav('');else homeView(false)};
document.getElementById('compass').onclick=()=>{const s=sph();flyTo(controls.target.clone(),s.radius,s.phi,0,700)};
controls.addEventListener('start',()=>{anim=null;if(!helpSeen){helpSeen=true;setHelp(false)}});
let helpSeen=false;try{helpSeen=localStorage.getItem('eo-help')==='1'}catch(e){}
function setHelp(on){document.getElementById('help').hidden=!on;document.getElementById('helpbtn').hidden=on;if(!on){try{localStorage.setItem('eo-help','1')}catch(e){}}}
setHelp(!helpSeen&&innerWidth>760);document.getElementById('helpx').onclick=()=>{helpSeen=true;setHelp(false)};document.getElementById('helpbtn').onclick=()=>setHelp(true);

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;for(const m of LMATS)m.resolution.set(w,h);invalidate();if(innerWidth<=760&&!$('help').hidden)setHelp(false);renderer.setSize(w,h,false);camera.aspect=w/h;
 // keep the map's centre in the part of the screen the panel leaves free
 const pr=document.getElementById('panel').getBoundingClientRect(),side=w>760;
 const ox=side?(w-pr.left)/2:0,oy=side?0:(h-pr.top)/2*0.9;
 VOT={w,h,ox,oy};if(!VO||VO.w!==w||VO.h!==h)VO={...VOT};camera.setViewOffset(w,h,VO.ox,VO.oy,w,h);camera.updateProjectionMatrix()}
// the map's centre glides to its new place when the panel opens or folds
let VO=null,VOT=null;function stepVO(){if(!VO||!VOT)return;const dx=VOT.ox-VO.ox,dy=VOT.oy-VO.oy;if(Math.abs(dx)<.5&&Math.abs(dy)<.5){if(dx||dy){VO.ox=VOT.ox;VO.oy=VOT.oy;camera.setViewOffset(VO.w,VO.h,VO.ox,VO.oy,VO.w,VO.h);camera.updateProjectionMatrix();camKey=''}return}VO.ox+=dx*.18;VO.oy+=dy*.18;camera.setViewOffset(VO.w,VO.h,VO.ox,VO.oy,VO.w,VO.h);camera.updateProjectionMatrix();camKey=''}
addEventListener('resize',resize);
const comp=document.querySelector('#compass svg');

// ---------- district and Euskadi borders: drawn by the GPU, rebuilt only when the relief or the selection changes ----------
const LMATS=[];let SREF=0;const lmat=(color,w,op)=>{SREF=SREF%254+1;const m=new LineMaterial({color,linewidth:w,transparent:true,opacity:op,depthTest:false,depthWrite:false,
 stencilWrite:true,stencilRef:SREF,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp});m.resolution.set(canvas.clientWidth||1,canvas.clientHeight||1);LMATS.push(m);return m};
const BORD={all:null,eus:[],sel:[]};
const segsOf=rings=>{const a=[];for(const r of rings)for(let i=0;i<r.length-1;i++)a.push(r[i].x,r[i].y,r[i].z,r[i+1].x,r[i+1].y,r[i+1].z);return a};
function lineObj(pos,mat,order){const g=new LineSegmentsGeometry();g.setPositions(pos);const o=new LineSegments2(g,mat);o.renderOrder=order;o.frustumCulled=false;scene.add(o);return o}
function dropLines(list){for(const o of list){scene.remove(o);o.geometry.dispose()}list.length=0}
function buildBorders(){if(BORD.all){scene.remove(BORD.all);BORD.all.geometry.dispose()}dropLines(BORD.eus);
 BORD.all=lineObj(segsOf(COM.flatMap(c=>c.l3||[])),lmat(0xfffdf4,1.2,.6),10);
 const e=segsOf(EUS3);BORD.eus.push(lineObj(e,lmat(0x2a2620,5,.22),11),lineObj(e,lmat(0xfffdf4,2.4,.95),12));selBorder();showBorders()}
function selBorder(){dropLines(BORD.sel);const c=COM.find(x=>x.k===zone);if(!c||!c.l3)return;const p=segsOf(c.l3);
 BORD.sel.push(lineObj(p,lmat(0x1d1b17,6,.35),13),lineObj(p,lmat(0xfffdf4,2.6,1),14));showBorders()}
// overview trails: one GPU line per hike, built once; the camera moves for free
const RL=new Map();
function buildRouteLines(){for(const o of RL.values()){scene.remove(o);o.geometry.dispose()}RL.clear();
 for(const h of H){if(!h.r3||h.of)continue;if(!h._lm)h._lm=lmat(new THREE.Color(regOf(h.r).c).lerp(new THREE.Color(0xffffff),.18),2,1);
  const o=lineObj(segsOf([h.r3]),h._lm,20);o.visible=false;RL.set(h.id,o)}syncRouteLines(true)}
let rlKey='';
function syncRouteLines(force){const k=[!!current,filter,dfl,dur,car,typ,zone,prov,query,HOT,lang].join('|');if(k===rlKey&&!force)return;rlKey=k;
 for(const h of H){const o=RL.get(h.id);if(!o)continue;o.visible=!current&&shown(h);const hot=HOT===h.id;o.material.linewidth=hot?4:2;o.renderOrder=hot?21:20}invalidate()}
function showBorders(){const v=!current;if(BORD.all)BORD.all.visible=v;for(const o of [...BORD.eus,...BORD.sel])o.visible=v;invalidate()}
// ---------- draw only when something changed: an idle map costs nothing ----------
let dirty=3;function invalidate(){dirty=3}
const lastCam=new THREE.Matrix4(),lastProj=new THREE.Matrix4();let lastState='';
function renderIfNeeded(){camera.updateMatrixWorld();
 const st=[cHovU.value,cSelU.value,cOnU.value,pOnU.value,pSelU.value.toArray(),pHovU.value.toArray(),bgU.value.toArray(),holeU.value.toArray(),sinkU.value.toArray(),EX,!!comU.value,!!provU.value,scene.children.length,canvas.width,canvas.height].join();
 if(dirty>0||st!==lastState||!camera.matrixWorld.equals(lastCam)||!camera.projectionMatrix.equals(lastProj)){
  renderer.render(scene,camera);lastCam.copy(camera.matrixWorld);lastProj.copy(camera.projectionMatrix);lastState=st;if(dirty>0)dirty--}}
function loop(){requestAnimationFrame(loop);stepVO();
 if(anim)anim(performance.now());else controls.update();
 const t=controls.target;t.x=Math.max(-bounds.x,Math.min(bounds.x,t.x));t.z=Math.max(-bounds.z,Math.min(bounds.z,t.z));
 comp.style.transform=`rotate(${-sph().theta}rad)`;pBdU.value=0;
 renderIfNeeded();placeLabels()}

// ---------- panel ----------
const $=id=>document.getElementById(id);
// ---------- addresses: /rutas/<id>/, /comarcas/<k>/, /guia/, /recomienda/ on the real site; #<key> elsewhere ----------
const PATHS=document.documentElement.dataset.paths==='1';
const ROOT=new URL('.',document.baseURI).pathname;
function keyFromPath(p){const r=p.startsWith(ROOT)?p.slice(ROOT.length):p;let m;
 if((m=r.match(/^rutas\/([a-z0-9-]+)\/?$/)))return m[1];if((m=r.match(/^comarcas\/([a-z0-9-]+)\/?$/)))return 'c-'+m[1];
 if((m=r.match(/^(guia|recomienda|legal)\/?$/)))return m[1];return ''}
function navUrl(key){if(!PATHS)return '#'+key;if(!key)return ROOT;if(key.startsWith('c-'))return ROOT+'comarcas/'+key.slice(2)+'/';
 if(key==='guia'||key==='recomienda'||key==='legal')return ROOT+key+'/';return ROOT+'rutas/'+key+'/'}
function curKey(){if(!PATHS)return decodeURIComponent(location.hash.slice(1));return keyFromPath(location.pathname)}
if(PATHS&&location.hash.length>1){const k=decodeURIComponent(location.hash.slice(1));history.replaceState(null,'',navUrl(k))} // old #links
function nav(key){if(PATHS){if(curKey()===key)return;history.pushState(null,'',navUrl(key));dispatchEvent(new Event('eo-nav'))}else location.hash=key}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-nav]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();nav(a.dataset.nav)});

function bars(n){return `<span class="bars">${[1,2,3].map(i=>`<s class="${i<=n?'on':''}"></s>`).join('')}</span>`}
function fmtKm(x){return (lang==='en'?String(x):String(x).replace('.',','))+' km'}
function fmtM(x){return '+'+(lang==='en'?x.toLocaleString('en'):x.toLocaleString('es'))+' m'}
const GUIDE={
 title:{es:'Antes de salir',eu:'Irten aurretik',en:'Before you go'},
 dek:{es:'Lo que conviene saber para andar por el monte en Euskadi: el tiempo, la seguridad, el ganado, la caza y cómo llegar sin coche.',
      eu:'Euskadiko mendian ibiltzeko jakin beharrekoak: eguraldia, segurtasuna, abereak, ehiza eta autorik gabe nola iritsi.',
      en:'What to know before walking in the Basque hills: weather, safety, livestock, hunting and getting there without a car.'},
 cta:{es:'Consejos antes de salir',eu:'Irten aurretiko aholkuak',en:'Tips before you go'},
 items:[
  {k:'tiempo',t:{es:'Mira el tiempo de la cima, no el de casa',eu:'Begiratu gailurreko eguraldia, ez etxekoa',en:'Check the summit forecast, not the town one'},
   p:{es:'En la costa y en los montes del interior la niebla entra en minutos, sobre todo en Gorbeia, Aizkorri y Aralar. Consulta Euskalmet la víspera y la mañana de la salida, y en invierno ten en cuenta que anochece antes de las seis.',
      eu:'Kostaldean eta barnealdeko mendietan lainoa minutu gutxitan sartzen da, batez ere Gorbeian, Aizkorrin eta Aralarren. Begiratu Euskalmet bezperan eta irteera-goizean, eta neguan kontuan izan seiak baino lehen iluntzen duela.',
      en:'On the coast and the inland ranges fog can roll in within minutes, especially on Gorbeia, Aizkorri and Aralar. Check Euskalmet the day before and on the morning, and remember that in winter it gets dark before six.'},
   l:['Euskalmet','https://www.euskalmet.euskadi.eus/']},
  {k:'112',t:{es:'112 y la app SOS Deiak',eu:'112 eta SOS Deiak app-a',en:'112 and the SOS Deiak app'},
   p:{es:'En una emergencia llama al 112. La app gratuita 112 SOS Deiak del Gobierno Vasco envía tu posición con la llamada, y su función Camino Seguro guarda tus últimos movimientos por si alguien tiene que buscarte.',
      eu:'Larrialdi batean deitu 112ra. Eusko Jaurlaritzaren 112 SOS Deiak doako app-ak zure kokapena bidaltzen du deiarekin batera, eta Bide Segurua aukerak zure azken mugimenduak gordetzen ditu norbaitek bilatu behar bazaitu.',
      en:'In an emergency call 112. The Basque Government\'s free 112 SOS Deiak app sends your position with the call, and its Safe Path feature keeps your last movements in case someone has to look for you.'},
   l:['112 SOS Deiak','https://www.euskadi.eus/app-112-sos-deiak/web01-a2larri/es/']},
  {k:'senal',t:{es:'Las marcas del camino',eu:'Bideko markak',en:'Trail markings'},
   p:{es:'GR en blanco y rojo para las travesías largas, PR en blanco y amarillo para las de un día y SL en blanco y verde para los paseos cortos. Una X del mismo color indica que por ahí no es. Lleva el GPX en el móvil para los tramos sin marcar.',
      eu:'GR zuri-gorria ibilbide luzeetarako, PR zuri-horia egun batekoetarako eta SL zuri-berdea ibilaldi laburretarako. Kolore bereko X batek bide hori ez dela adierazten du. Eraman GPXa mugikorrean markarik gabeko zatietarako.',
      en:'White and red for long-distance GR routes, white and yellow for one-day PR routes and white and green for short SL walks. An X in the same colours means wrong way. Keep the GPX on your phone for unmarked stretches.'}},
  {k:'ganado',t:{es:'Ganado y perros pastores',eu:'Abereak eta artzain-txakurrak',en:'Livestock and guard dogs'},
   p:{es:'En las campas de verano hay vacas, yeguas y ovejas sueltas. Rodea a las vacas con crías, cierra las portillas que abras y lleva al perro atado. Si se acerca un mastín, sigue andando despacio, sin correr ni levantar el palo.',
      eu:'Udako larreetan behiak, behorrak eta ardiak aske daude. Inguratu txahalak dituzten behiak, itxi irekitzen dituzun ateak eta eraman txakurra lotuta. Mastin bat hurbiltzen bada, jarraitu poliki oinez, korrika egin edo makila altxatu gabe.',
      en:'Cows, mares and sheep graze freely on the summer pastures. Give cows with calves a wide berth, close any gate you open and keep dogs on a lead. If a guard dog comes over, keep walking slowly without running or raising your pole.'}},
  {k:'caza',t:{es:'Temporada de caza',eu:'Ehiza-denboraldia',en:'Hunting season'},
   p:{es:'Entre septiembre y febrero hay batidas de jabalí, sobre todo en fin de semana. Se avisan con carteles en los accesos al monte: si ves uno, elige otra ruta ese día y no salgas de los caminos.',
      eu:'Iraila eta otsaila artean basurde-ehizaldiak egiten dira, batez ere asteburuetan. Mendirako sarbideetan kartelekin iragartzen dira: bat ikusten baduzu, aukeratu beste ibilbide bat egun horretan eta ez atera bideetatik.',
      en:'From September to February there are wild boar hunts, mostly at weekends. They are announced with signs at the trailheads: if you see one, pick another route that day and stay on the paths.'}},
  {k:'bus',t:{es:'Sin coche',eu:'Autorik gabe',en:'Without a car'},
   p:{es:'Muchas rutas salen de pueblos con autobús: Bizkaibus en Bizkaia, Lurraldebus en Gipuzkoa y Alavabus en Araba. Euskotren llega a la costa de Urdaibai y de Gipuzkoa, y permite hacer lineales como la del flysch volviendo en tren.',
      eu:'Ibilbide asko autobusa duten herrietatik irteten dira: Bizkaibus Bizkaian, Lurraldebus Gipuzkoan eta Alavabus Araban. Euskotrenek Urdaibaiko eta Gipuzkoako kostaldera iristen da, eta flyscharena bezalako ibilbide linealak trenez itzuliz egiteko aukera ematen du.',
      en:'Many routes start from villages served by bus: Bizkaibus in Bizkaia, Lurraldebus in Gipuzkoa and Alavabus in Araba. Euskotren reaches the coast of Urdaibai and Gipuzkoa, so one-way walks like the flysch can end with a train ride back.'}},
  {k:'reserva',t:{es:'Sitios con reserva',eu:'Erreserba behar duten lekuak',en:'Places that need booking'},
   p:{es:'San Juan de Gaztelugatxe es gratis, pero los días de acceso controlado (verano y fines de semana de temporada alta) hace falta un tique reservado en la web de la Diputación de Bizkaia.',
      eu:'Gaztelugatxeko Doniene doakoa da, baina sarbide kontrolatuko egunetan (udan eta denboraldi gorako asteburuetan) Bizkaiko Foru Aldundiaren webgunean erreserbatutako txartela behar da.',
      en:'San Juan de Gaztelugatxe is free, but on controlled-access days (summer and busy weekends) you need a ticket booked on the Bizkaia provincial council\'s website.'},
   l:['bizkaia.eus/gaztelugatxe','https://www.bizkaia.eus/es/gaztelugatxe']},
  {k:'mochila',t:{es:'En la mochila',eu:'Motxilan',en:'In your pack'},
   p:{es:'Agua de sobra, porque muchas fuentes se secan en verano; un chubasquero aunque salga el sol; algo de abrigo para la cima; el móvil cargado con el GPX descargado y, en invierno, frontal.',
      eu:'Ur nahikoa, iturri asko udan lehortzen baitira; euritakoa eguzkia egon arren; zerbait epela gailurrerako; mugikorra kargatuta eta GPXa deskargatuta, eta neguan, buruko argia.',
      en:'Plenty of water, as many springs dry up in summer; a rain jacket even if it is sunny; a warm layer for the top; a charged phone with the GPX downloaded and, in winter, a head torch.'}},
  {k:'cuida',t:{es:'Deja el monte como estaba',eu:'Utzi mendia zegoen bezala',en:'Leave no trace'},
   p:{es:'Llévate la basura, también las pieles de fruta. No hagas fuego. En las zonas de nidificación y en las cuevas, guarda silencio y no te salgas del camino.',
      eu:'Eraman zaborra, fruta-azalak ere bai. Ez egin surik. Habia-eremuetan eta kobazuloetan, isilik egon eta ez atera bidetik.',
      en:'Take your rubbish home, fruit peel included. Do not light fires. Near nesting areas and in caves, keep quiet and stay on the path.'}}
 ]};
const GIC={tiempo:'<path d="M6 17a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.6 1.5A3.5 3.5 0 0 1 17 17z"/>','112':'<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5zm-1 6h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',senal:'<path d="M5 3h2v18H5zM8 4h11l-2 4 2 4H8z"/>',ganado:'<path d="M4 9c0-2 2-3 3-3l1-2 2 2h4l2-2 1 2c1 0 3 1 3 3v2l-2 1v5h-2v-3h-8v3H6v-5l-2-1z"/>',caza:'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3v4m0 6v4M5 12h4m6 0h4" fill="none" stroke="currentColor" stroke-width="2"/>',bus:'<path d="M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2v2h-3v-2H8v2H5v-2a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 3v5h14V6zm2 8a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm10 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>',reserva:'<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zm5 2v8h2V8z"/>',mochila:'<path d="M9 2h6v3h1a4 4 0 0 1 4 4v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a4 4 0 0 1 4-4h1zm2 3h2V4h-2zm-3 8v2h8v-2z"/>',cuida:'<path d="M12 2c4 3 7 7 7 11a7 7 0 0 1-14 0c0-4 3-8 7-11zm-1 9v9h2v-9z"/>'};
const MAIL='rutas@euskadioinez.com';
const RT_={
 es:{t:'Recomienda una ruta',dek:'¿Conoces una ruta de un día que debería estar aquí? Cuéntanosla. Solo añadimos rutas que alguien ha recorrido hace poco, así que antes de enviarla comprueba que el camino sigue abierto.',cta:'Recomienda una ruta',name:'Nombre de la ruta o cima',com:'Comarca',start:'Punto de salida',track:'Enlace al track (Wikiloc, GPX…)',why:'Por qué merece la pena',date:'Fecha en que la recorriste',verify:'He recorrido este camino recientemente y he comprobado que está abierto, señalizado o fácil de seguir, y sin tramos cortados ni peligrosos.',you:'Tu nombre (opcional)',send:'Preparar correo',sent:'Se abrirá tu programa de correo con el mensaje listo para enviar a',must:'Marca la casilla de verificación y pon la fecha.',fix:'Avisar de un cambio en esta ruta',fixs:'Cambio en la ruta',fixb:'Describe qué has encontrado (camino cortado, marcas borradas, fuente seca...) y la fecha en que pasaste por ahí:'},
 eu:{t:'Gomendatu ibilbide bat',dek:'Hemen egon beharko lukeen egun bateko ibilbide bat ezagutzen duzu? Kontaiguzu. Duela gutxi norbaitek egindako ibilbideak bakarrik gehitzen ditugu; beraz, bidali aurretik egiaztatu bidea irekita dagoela.',cta:'Gomendatu ibilbide bat',name:'Ibilbidearen edo gailurraren izena',com:'Eskualdea',start:'Abiapuntua',track:'Trackaren esteka (Wikiloc, GPX…)',why:'Zergatik merezi duen',date:'Noiz egin zenuen',verify:'Bide hau duela gutxi egin dut eta egiaztatu dut irekita dagoela, seinaleztatuta edo jarraitzeko erraza, eta itxitako edo arriskutsuko zatirik gabe.',you:'Zure izena (aukerakoa)',send:'Prestatu mezua',sent:'Zure posta-programa irekiko da, mezua honi bidaltzeko prest:',must:'Markatu egiaztapen-laukia eta jarri data.',fix:'Ibilbide honetako aldaketa baten berri eman',fixs:'Aldaketa ibilbidean',fixb:'Azaldu zer aurkitu duzun (bidea itxita, markak ezabatuta, iturria lehor...) eta noiz igaro zinen:'},
 en:{t:'Recommend a route',dek:'Know a day hike that should be here? Tell us about it. We only add routes someone has walked recently, so before sending it please check the path is still open.',cta:'Recommend a route',name:'Route or summit name',com:'District',start:'Starting point',track:'Link to the track (Wikiloc, GPX…)',why:'Why it is worth it',date:'Date you walked it',verify:'I have walked this path recently and checked that it is open, waymarked or easy to follow, with no closed or dangerous sections.',you:'Your name (optional)',send:'Prepare email',sent:'Your email app will open with the message ready to send to',must:'Tick the verification box and add the date.',fix:'Report a change on this route',fixs:'Change on route',fixb:'Describe what you found (path closed, markings gone, spring dry...) and the date you were there:'}};
// ---------- legal notice and privacy ----------
const LEGAL={upd:'2026-12-21',
 es:{t:'Aviso legal y privacidad',dek:'Qué es esta web, hasta dónde llega su información y qué datos se tratan cuando la usas.',link:'Aviso legal y privacidad',s:[
  ['Información orientativa','Las rutas, distancias, desniveles, tiempos, trazados y previsiones de esta web son orientativos. Muchos trazados son estimaciones hechas con OpenStreetMap y el relieve, y el terreno cambia: caminos cerrados, desprendimientos, obras, vallas o ganado. Antes de salir, compara la ruta con otras fuentes, mira la previsión de la cima y decide según tu experiencia, tu forma física y el material que llevas.'],
  ['Tu responsabilidad en el monte','Andar por el monte tiene riesgos. Cada persona es responsable de su seguridad y de la de quienes la acompañan. Euskadi oinez no se hace responsable de los daños, accidentes o pérdidas que puedan derivarse del uso de esta información. En caso de emergencia, llama al 112.'],
  ['Propiedad y normas','Algunas rutas cruzan fincas privadas, pastos o espacios protegidos con normas propias. Respeta cierres, señales y temporadas de caza, y deja todo como lo encontraste.'],
  ['Quién está detrás','Euskadi oinez es un proyecto personal, sin ánimo de lucro y sin publicidad. Para avisar de un error o pedir que retiremos algo, escribe a {MAIL}.'],
  ['Datos que tratamos','No hay cuentas de usuario, no usamos cookies propias ni publicidad. {STATS}La web está alojada en GitHub Pages, que, como cualquier servidor, registra la dirección IP de cada visita. Las tipografías están alojadas en la propia web, así que no se pide nada a Google.'],
  ['Previsión del tiempo','Al abrir una ruta, tu navegador pide la previsión a Open-Meteo enviando las coordenadas de la ruta. Open-Meteo recibe también tu dirección IP, como cualquier petición en internet. No le enviamos ningún dato tuyo.'],
  ['Lugares cercanos','Al abrir una ruta, tu navegador pide a Wikipedia los artículos con coordenadas a menos de 10 km de la salida. Wikimedia recibe esas coordenadas y tu dirección IP. Los textos y fotos de esos lugares son de Wikipedia y Wikimedia Commons (CC BY-SA).'],
  ['Recomendaciones por correo','El formulario «Recomienda una ruta» no envía nada por sí mismo: abre tu programa de correo con el mensaje preparado. Solo recibimos lo que tú decidas enviar a {MAIL}, y lo usamos para valorar la ruta y responderte. Puedes pedir en cualquier momento que borremos tu mensaje y tus datos escribiendo a esa misma dirección.'],
  ['Enlaces a otras webs','Los enlaces a Wikiloc, Google Maps, Wikimedia Commons y otras webs llevan a servicios con sus propias condiciones y políticas de privacidad.'],
  ['Fuentes y licencias','Ortofoto PNOA y modelos del terreno © Instituto Geográfico Nacional (CC BY 4.0). Caminos y senderos © colaboradores de OpenStreetMap (ODbL). Previsión meteorológica de Open-Meteo (CC BY 4.0). Fotos de Wikimedia Commons, con autor y licencia en cada una. Los textos son propios.']],
  stats:'Contamos las visitas con Cloudflare Web Analytics, que no usa cookies ni sigue a nadie entre webs. ',upd:'Última actualización:'},
 eu:{t:'Lege-oharra eta pribatutasuna',dek:'Zer den webgune hau, bere informazioa noraino iristen den eta erabiltzen duzunean zer datu tratatzen diren.',link:'Lege-oharra eta pribatutasuna',s:[
  ['Informazio orientagarria','Webgune honetako ibilbideak, distantziak, desnibelak, denborak, trazadurak eta iragarpenak orientagarriak dira. Trazadura asko OpenStreetMaparekin eta erliebearekin egindako estimazioak dira, eta lurra aldatu egiten da: bide itxiak, luiziak, obrak, hesiak edo abereak. Irten aurretik, alderatu ibilbidea beste iturri batzuekin, begiratu gailurreko iragarpena eta erabaki zure esperientziaren, sasoiaren eta daramazun materialaren arabera.'],
  ['Zure ardura mendian','Mendian ibiltzeak arriskuak ditu. Pertsona bakoitza da bere segurtasunaren eta laguntzen dutenen segurtasunaren arduraduna. Euskadi oinez ez da informazio hau erabiltzeak eragin ditzakeen kalte, istripu edo galeren erantzule. Larrialdietan, deitu 112ra.'],
  ['Jabetza eta arauak','Ibilbide batzuek finka pribatuak, larreak edo arau propioak dituzten babestutako guneak zeharkatzen dituzte. Errespetatu itxiturak, seinaleak eta ehiza-garaiak, eta utzi dena aurkitu duzun bezala.'],
  ['Nor dago atzean','Euskadi oinez proiektu pertsonala da, irabazi-asmorik eta publizitaterik gabea. Akats baten berri emateko edo zerbait kentzeko eskatzeko, idatzi {MAIL} helbidera.'],
  ['Tratatzen ditugun datuak','Ez dago erabiltzaile-konturik, eta ez dugu cookie propiorik ez publizitaterik erabiltzen. {STATS}Webgunea GitHub Pages-en dago ostatatuta, eta edozein zerbitzarik bezala bisita bakoitzaren IP helbidea erregistratzen du. Letra-tipoak webgunean bertan daude, beraz ez zaio ezer eskatzen Googleri.'],
  ['Eguraldi-iragarpena','Ibilbide bat irekitzean, zure nabigatzaileak iragarpena eskatzen dio Open-Meteori ibilbidearen koordenatuak bidaliz. Open-Meteok zure IP helbidea ere jasotzen du, interneteko edozein eskaeratan bezala. Ez diogu zure daturik bidaltzen.'],
  ['Inguruko lekuak','Ibilbide bat irekitzean, zure nabigatzaileak irteeratik 10 km baino gutxiagora dauden artikuluak eskatzen dizkio Wikipediari. Wikimediak koordenatu horiek eta zure IP helbidea jasotzen ditu. Leku horien testuak eta argazkiak Wikipediakoak eta Wikimedia Commons-ekoak dira (CC BY-SA).'],
  ['Gomendioak posta bidez','«Gomendatu ibilbide bat» inprimakiak ez du ezer bidaltzen berez: zure posta-programa irekitzen du mezua prestatuta. Zuk {MAIL} helbidera bidaltzea erabakitzen duzuna baino ez dugu jasotzen, eta ibilbidea baloratzeko eta erantzuteko erabiltzen dugu. Edozein unetan eska dezakezu zure mezua eta datuak ezabatzeko, helbide berera idatziz.'],
  ['Beste webguneetarako estekak','Wikiloc, Google Maps, Wikimedia Commons eta beste webgune batzuetarako estekek beren baldintzak eta pribatutasun-politikak dituzten zerbitzuetara eramaten dute.'],
  ['Iturriak eta lizentziak','PNOA ortoargazkia eta lur-ereduak © Instituto Geográfico Nacional (CC BY 4.0). Bideak eta bidezidorrak © OpenStreetMapeko laguntzaileak (ODbL). Eguraldi-iragarpena Open-Meteorena (CC BY 4.0). Argazkiak Wikimedia Commons-etik, egilea eta lizentzia bakoitzean. Testuak geureak dira.']],
  stats:'Bisitak Cloudflare Web Analytics-ekin zenbatzen ditugu; ez du cookierik erabiltzen eta ez du inor jarraitzen webguneen artean. ',upd:'Azken eguneratzea:'},
 en:{t:'Legal notice and privacy',dek:'What this site is, how far its information goes and what data is handled when you use it.',link:'Legal notice and privacy',s:[
  ['For guidance only','Routes, distances, climbs, times, lines and forecasts on this site are a guide. Many lines are estimates drawn from OpenStreetMap and the relief, and the ground changes: closed paths, rockfalls, works, fences or livestock. Before you go, compare the route with other sources, check the summit forecast and decide based on your experience, fitness and gear.'],
  ['Your responsibility in the hills','Walking in the hills has risks. Everyone is responsible for their own safety and that of the people with them. Euskadi oinez accepts no liability for damage, accidents or losses arising from the use of this information. In an emergency, call 112.'],
  ['Land and rules','Some routes cross private land, pastures or protected areas with their own rules. Respect gates, signs and hunting seasons, and leave everything as you found it.'],
  ['Who runs it','Euskadi oinez is a personal, non-profit project with no advertising. To report a mistake or ask us to remove something, write to {MAIL}.'],
  ['Data we handle','There are no user accounts, and we use no cookies of our own and no advertising. {STATS}The site is hosted on GitHub Pages, which, like any server, logs the IP address of each visit. Fonts are served from this site, so nothing is requested from Google.'],
  ['Weather forecast','When you open a route, your browser asks Open-Meteo for the forecast, sending the route’s coordinates. Open-Meteo also receives your IP address, as with any request on the internet. We send it no data about you.'],
  ['Nearby places','When you open a route, your browser asks Wikipedia for articles with coordinates within 10 km of the start. Wikimedia receives those coordinates and your IP address. Texts and photos of those places come from Wikipedia and Wikimedia Commons (CC BY-SA).'],
  ['Recommendations by email','The “Recommend a route” form sends nothing by itself: it opens your email program with the message ready. We only receive what you choose to send to {MAIL}, and use it to assess the route and reply to you. You can ask us at any time to delete your message and details by writing to the same address.'],
  ['Links to other sites','Links to Wikiloc, Google Maps, Wikimedia Commons and other sites lead to services with their own terms and privacy policies.'],
  ['Sources and licences','PNOA aerial photos and terrain models © Instituto Geográfico Nacional (CC BY 4.0). Paths and trails © OpenStreetMap contributors (ODbL). Weather forecast by Open-Meteo (CC BY 4.0). Photos from Wikimedia Commons, with author and licence on each. The texts are our own.']],
  stats:'We count visits with Cloudflare Web Analytics, which uses no cookies and does not follow anyone across sites. ',upd:'Last updated:'}};
function renderLegal(){const g=LEGAL[lang],m=`<a href="mailto:${MAIL}">${MAIL}</a>`;
 const fill=x=>esc(x).replace(/\{MAIL\}/g,m).replace('{STATS}',EO.STATS?esc(g.stats):'');
 $('list').innerHTML=`<section class="intro pad"><p class="kick">Euskadi oinez</p><h2 class="big">${g.t}</h2><p class="dek">${g.dek}</p></section>
 <div class="pad legal">${g.s.map(([h,p])=>`<section><h3>${esc(h)}</h3><p>${fill(p)}</p></section>`).join('')}
 <p class="calc">${g.upd} ${new Date(LEGAL.upd+'T12:00').toLocaleDateString(lang==='eu'?'eu':lang==='en'?'en-GB':'es-ES',{day:'numeric',month:'long',year:'numeric'})}</p></div>`}
const legalLink=()=>`<a class="flegal" href="${navUrl('legal')}" data-nav="legal">${LEGAL[lang].link}</a>`;
function renderRec(){const r=RT_[lang];
 $('list').innerHTML=`<section class="intro pad"><p class="kick">Euskadi oinez</p><h2 class="big">${r.t}</h2><p class="dek">${r.dek}</p></section>
 <form class="pad rec" id="recf" novalidate>
  <label>${r.name}<input name="n" required autocomplete="off"></label>
  <label>${r.com}<select name="c">${COM.map(c=>`<option>${esc(c.n[lang])}</option>`).join('')}</select></label>
  <label>${r.start}<input name="s" autocomplete="off"></label>
  <label>${r.track}<input name="l" type="url" inputmode="url" autocomplete="off" placeholder="https://"></label>
  <label>${r.why}<textarea name="w" rows="4"></textarea></label>
  <label>${r.date}<input name="d" type="date" required></label>
  <label class="chk"><input name="v" type="checkbox" required><span>${r.verify}</span></label>
  <label>${r.you}<input name="y" autocomplete="name"></label>
  <p class="err" id="recerr" hidden>${r.must}</p>
  <button class="lnkbtn big2" type="submit">${r.send} →</button>
  <p class="calc">${r.sent} <a href="mailto:${MAIL}">${MAIL}</a></p>
 </form><p class="foot pad">${esc(T[lang].foot)} ${legalLink()}</p>`;
 $('recf').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(!f.get('v')||!f.get('d')||!f.get('n')){$('recerr').hidden=false;return}
  const body=[[r.name,f.get('n')],[r.com,f.get('c')],[r.start,f.get('s')],[r.track,f.get('l')],[r.why,f.get('w')],[r.date,f.get('d')],['✔',r.verify],[r.you,f.get('y')]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n\n');
  location.href=`mailto:${MAIL}?subject=${encodeURIComponent(r.t+': '+f.get('n'))}&body=${encodeURIComponent(body)}`}}
const fixMail=h=>{const r=RT_[lang];return `mailto:${MAIL}?subject=${encodeURIComponent(r.fixs+': '+h.name+(h.lab?' ('+h.lab[lang]+')':''))}&body=${encodeURIComponent(r.fixb+'\n\n')}`};
function renderGuide(){const g=GUIDE;
 $('list').innerHTML=`<section class="intro pad"><p class="kick">Euskadi oinez</p><h2 class="big">${g.title[lang]}</h2><p class="dek">${g.dek[lang]}</p></section>
 <div class="pad"><div class="guide">${g.items.map((x,i)=>`<article class="gi${i<2?' wide':''}"><span class="gic"><svg viewBox="0 0 24 24" aria-hidden="true">${GIC[x.k]}</svg></span><h3>${x.t[lang]}</h3><p>${x.p[lang]}</p>${x.l?`<a href="${x.l[1]}" target="_blank" rel="noopener">${x.l[0]} ↗</a>`:''}</article>`).join('')}</div><a class="gcta rcta" href="${navUrl('recomienda')}" data-nav="recomienda"><b>${RT_[lang].cta}</b><span>${RT_[lang].dek.split('. ')[0]}.</span><i>→</i></a><p class="foot">${esc(T[lang].foot)} ${legalLink()}</p></div>`}
const GC=['#b23a22','#2f6fb0','#5b7a2e','#8a4fb0'];
const MAIN=()=>H.filter(h=>!h.of);
const grp=h=>{const p=h.of?H.find(x=>x.id===h.of):h;return [p,...H.filter(x=>x.of===p.id)]};
const lab=x=>x.lab?x.lab[lang]:T[lang].from(x.start.split(' (')[0]);
const pname=k=>PV.find(p=>p[0]===k)[1];
const thumb=h=>{const p=(PH[h.of||h.id]||[])[0];return p?'ph/t/'+p.f:null};
function cover(c){const hs=MAIN().filter(h=>h.r===c.k&&(PH[h.id]||[]).length).sort((a,b)=>PH[b.id].length-PH[a.id].length||b.gain-a.gain);return hs[0]?thumb(hs[0]):null}
const filtering=()=>query||filter!=='all'||dfl!=='all'||dur!=='all'||car!=='all'||typ!=='all';
// extra filters: walking time, drive time from a city, shape of the route
const FX={es:{dur:'Duración',durs:{all:'Cualquier duración',3:'Menos de 3 h',5:'De 3 a 5 h',9:'Más de 5 h'},car:'En coche',cars:{all:'Desde cualquier sitio',0:'A 1 h de Bilbao',1:'A 1 h de Donostia',2:'A 1 h de Vitoria'},typ:'Tipo',typs:{all:'Todos los tipos',loop:'Circular',oab:'Ida y vuelta',line:'Travesía'}},
 eu:{dur:'Iraupena',durs:{all:'Edozein iraupen',3:'3 h baino gutxiago',5:'3 eta 5 h artean',9:'5 h baino gehiago'},car:'Autoz',cars:{all:'Edozein lekutatik',0:'Bilbotik 1 h-ra',1:'Donostiatik 1 h-ra',2:'Gasteiztik 1 h-ra'},typ:'Mota',typs:{all:'Mota guztiak',loop:'Zirkularra',oab:'Joan-etorria',line:'Zeharkaldia'}},
 en:{dur:'Duration',durs:{all:'Any duration',3:'Under 3 h',5:'3 to 5 h',9:'Over 5 h'},car:'By car',cars:{all:'From anywhere',0:'Within 1 h of Bilbao',1:'Within 1 h of San Sebastián',2:'Within 1 h of Vitoria'},typ:'Type',typs:{all:'All types',loop:'Loop',oab:'Out and back',line:'One way'}}};
const tmin=h=>{const t=String(h.time),m=t.match(/(\d+)\s*h(?:\s*(\d+))?/);if(m)return +m[1]*60+(+m[2]||0);const n=t.match(/(\d+)\s*min/);return n?+n[1]:0};
function fxOk(h){if(dur!=='all'){const m=tmin(h);if(dur==='3'&&!(m<180))return false;if(dur==='5'&&!(m>=180&&m<=300))return false;if(dur==='9'&&!(m>300))return false}
 if(car!=='all'){const d=DRV[h.id];if(!d||!(d[+car]<=60))return false}
 if(typ!=='all'&&h.type!==typ)return false;return true}
const fsel=(k,lab,opts,val)=>`<label class="fsel"><span>${lab}</span><select data-x="${k}" aria-label="${lab}">${Object.entries(opts).map(([v,n])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${n}</option>`).join('')}</select></label>`;
function card(h){const t=T[lang],c=regOf(h.r),im=thumb(h),nv=grp(h).length;
 return `<button class="rc" data-id="${h.id}" style="--c:${c.c}"><span class="th">${im?`<img src="${im}" alt="" loading="lazy" onerror="this.onerror=null;this.src=this.src.replace('/t/','/')">`:svg(h.ic)}</span><span>${zone==='all'?`<span class="cmn">${esc(c.n[lang])}</span>`:''}<h4>${esc(h.name)}</h4><span class="mm"><span>${fmtKm(h.km)}</span><span>${fmtM(h.gain)}</span><span>${esc(h.time)}</span><span>${bars(h.diff)}${t.diffs[h.diff]}</span></span>${(h.status||{}).level==='recorrida'?`<span class="vv">✓ ${LVT[lang].recorrida(fmtDate(h.status.date))}</span> `:''}${nv>1?`<span class="vv">↟ ${t.access(nv)}</span>`:''}</span></button>`}
function filters(){const t=T[lang];return `<input id="q" type="search" placeholder="${t.search}" value="${esc(query)}" autocomplete="off" aria-label="${t.search}">`+
 `<div class="chips" role="group">${['all','summit','coast','family'].map(f=>`<button data-f="${f}" aria-pressed="${f===filter}">${t[f]}</button>`).join('')}</div>`+
 `<div class="dseg" role="group" aria-label="${t.diffl}">${['all',1,2,3].map(d=>`<button data-d="${d}" aria-pressed="${String(d)===String(dfl)}">${d==='all'?t.alld:`${bars(d)}${t.diffs[d]}`}</button>`).join('')}</div>`+
 `<div class="fx">${fsel('dur',FX[lang].dur,FX[lang].durs,dur)}${fsel('car',FX[lang].car,FX[lang].cars,car)}${fsel('typ',FX[lang].typ,FX[lang].typs,typ)}</div>`}
function sizes(n){const o=[];let a=true;while(n>0){if(n===1){o.push('s6');n--}else if(n===2||n===4||!a){o.push('s3','s3');n-=2}else{o.push('s1','s2','s2');n-=3}a=!a}return o}
function renderList(){
 const t=T[lang],all=MAIN();
 let h=`<section class="intro pad"><p class="kick">${t.kicker}</p><h2 class="big">${t.headline}</h2><p class="dek">${t.dek}</p>
 <div class="nums"><div><b>${all.length}</b><span>${t.nroutes}</span></div><div><b>${COM.length}</b><span>${t.ncom}</span></div><div><b>${H.length-all.length}</b><span>${t.nalt}</span></div></div><a class="gcta" href="${navUrl('guia')}" data-nav="guia"><b>${GUIDE.cta[lang]}</b><span>${GUIDE.items.slice(0,4).map(x=>x.t[lang]).join(' · ')}</span><i>→</i></a><a class="gcta rcta" href="${navUrl('recomienda')}" data-nav="recomienda"><b>${RT_[lang].cta}</b><span>${RT_[lang].dek.split('. ')[0]}.</span><i>→</i></a>${filters()}`;
 if(filtering()){const vis=all.filter(shown);h+=`<p class="zinfo">${vis.length?t.routes(vis.length):t.none} · <button class="lnk" id="zclear">${t.clear}</button></p></section><div class="pad res"><div class="cards">${vis.map(card).join('')}</div></div>`}
 else{h+=`<div class="seg" role="group" aria-label="${t.prov}">${[['all',t.allprov],...PV].map(([k,n])=>`<button data-p="${k}" aria-pressed="${prov===k}">${n}</button>`).join('')}</div></section><div class="pad">`+
  PV.filter(([k])=>prov==='all'||prov===k).map(([k,n])=>{const cnt=c=>all.filter(h=>h.r===c.k).length;const cs=COM.filter(c=>c.p===k).sort((a,b)=>cnt(b)-cnt(a));const sz=sizes(cs.length);
   return `<div class="ph"><h3>${n}</h3><small>${t.ncomr(cs.length,cs.reduce((a,c)=>a+cnt(c),0))}</small></div><div class="bento">${cs.map((c,i)=>{const im=cover(c);
    return `<button class="cc ${sz[i]}" data-c="${c.k}" style="--c:${c.c}">${im?`<img src="${im}" alt="" loading="lazy" onerror="this.onerror=null;this.src=this.src.replace('/t/','/')">`:''}<span class="cd"></span><span class="cn">${esc(c.n[lang])}</span><span class="cm">${t.routes(cnt(c))}</span></button>`}).join('')}</div>`}).join('')+'</div>'}
 $('list').innerHTML=h+`<p class="foot pad">${esc(t.foot)} ${legalLink()}</p>`;wire()}
function renderCom(c){const t=T[lang],hs=MAIN().filter(h=>h.r===c.k),vis=hs.filter(shown),im=cover(c),pn=pname(c.p);
 $('list').innerHTML=`<header class="chero" style="--c:${c.c}">${im?`<img src="${im.replace('ph/t/','ph/')}" alt="">`:''}<div class="ov"><p class="kick">${pn} · ${t.routes(hs.length)}</p><h2 class="big">${esc(c.n[lang])}</h2></div></header>
 <div class="pad"><p class="dek">${esc(c.d[lang])}</p>${filters()}${filtering()?`<p class="zinfo">${vis.length?t.routes(vis.length):t.none} · <button class="lnk" id="zclear">${t.clear}</button></p>`:''}
 <div class="cards" style="margin-top:18px">${vis.map(card).join('')}</div>
 <div class="sec"><h4>${t.near(pn)}</h4><div class="others">${COM.filter(x=>x.p===c.p&&x!==c).map(x=>`<a href="${navUrl('c-'+x.k)}" data-nav="c-${x.k}"><i style="background:${x.c}"></i>${esc(x.n[lang])}</a>`).join('')}</div></div><p class="foot">${esc(t.foot)} ${legalLink()}</p></div>`;wire()}
function rerender(){if(current)return;const c=COM.find(x=>x.k===zone);c?renderCom(c):curKey()==='guia'?renderGuide():curKey()==='recomienda'?renderRec():curKey()==='legal'?renderLegal():renderList();dimPins();camKey=''}
function wire(){const L=$('list'),q=$('q');
 if(q)q.oninput=()=>{query=q.value;const pos=q.selectionStart;rerender();const q2=$('q');q2.focus();q2.setSelectionRange(pos,pos)};
 L.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>setProv(b.dataset.p));
 L.querySelectorAll('.chips button[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;rerender()});
 L.querySelectorAll('.dseg button').forEach(b=>b.onclick=()=>{dfl=b.dataset.d;rerender()});
 L.querySelectorAll('.fx select').forEach(sl=>sl.onchange=()=>{const v=sl.value;if(sl.dataset.x==='dur')dur=v;else if(sl.dataset.x==='car')car=v;else typ=v;rerender()});
 if($('zclear'))$('zclear').onclick=()=>{query='';filter='all';dfl='all';dur='all';car='all';typ='all';rerender()};
 L.querySelectorAll('.rc').forEach(b=>{b.onclick=()=>open(b.dataset.id);b.onmouseenter=()=>hot(b.dataset.id,true);b.onmouseleave=()=>hot(b.dataset.id,false)});
 L.querySelectorAll('.cc').forEach(b=>{const c=COM.find(x=>x.k===b.dataset.c);b.onclick=()=>{nav('c-'+c.k)};b.onmouseenter=()=>setHovCom(c);b.onmouseleave=()=>setHovCom(null)})}
function setZone(z){nav(z==='all'?'':'c-'+z)}
const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function shown(h){return !h.of&&fxOk(h)&&(filter==='all'||h.tags.includes(filter))&&(dfl==='all'||h.diff===+dfl)&&(zone==='all'||h.r===zone)&&(prov==='all'||h.pv===prov)&&(!query||norm(h.name+' '+h.start+' '+regOf(h.r).n[lang]).includes(norm(query)))}
function dimPins(){const cg=current&&grp(current)[0];for(const h of H)h.pin?.classList.toggle('dim',!shown(h)&&h!==cg)}
let PROF=null;
function profHover(e){const svg=e.currentTarget,r=svg.getBoundingClientRect(),P=PROF;if(!P)return;const sx=(e.clientX-r.left)/r.width*P.W;const k=Math.max(0,Math.min(P.km,(sx-P.L)/(P.W-P.L-4)*P.km));
 let i=0;while(i<P.pts.length-1&&P.pts[i][0]<k)i++;PDOT=i;camKey='';const x=P.X(P.pts[i][0]);const cur=svg.querySelector('#pcur'),tip=svg.querySelector('#ptip');cur.setAttribute('x1',x);cur.setAttribute('x2',x);cur.setAttribute('visibility','visible');
 tip.textContent=`${fmtKm(Math.round(P.pts[i][0]*10)/10)} · ${Math.round(P.pts[i][1])} m`;tip.setAttribute('x',x>P.W*0.6?x-6:x+6);tip.setAttribute('text-anchor',x>P.W*0.6?'end':'start');tip.setAttribute('visibility','visible')}
function profOut(e){PDOT=-1;camKey='';e.currentTarget.querySelector('#pcur')?.setAttribute('visibility','hidden');e.currentTarget.querySelector('#ptip')?.setAttribute('visibility','hidden')}
function profile(c,h){
 const R=6371000,pts=[];let dist=0;for(let i=0;i<c.length;i++){if(i){const a=c[i-1],b=c[i];const dx=(b[0]-a[0])*Math.PI/180*R*Math.cos(b[1]*Math.PI/180),dy=(b[1]-a[1])*Math.PI/180*R;dist+=Math.hypot(dx,dy)}pts.push([dist/1000,c[i][2]])}
 const km=dist/1000,lo=Math.min(...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1])),span=Math.max(hi-lo,60),W=340,Hh=110,L=50,B=18,T=8;
 const X=k=>L+k/km*(W-L-4),Y=e=>T+(1-(e-lo)/span)*(Hh-T-B);
 const line=pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
 const col=regOf(h.r).c,step=km>12?4:km>6?2:1;let ticks='';for(let k=0;k<=km+.01;k+=step)ticks+=`<text x="${X(k)}" y="${Hh-4}" text-anchor="middle">${k} km</text>`;
 PROF={pts,X,Y,km,L,W};
 return `<svg id="profsvg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${Math.round(lo)}–${Math.round(hi)} m">
 <line id="pcur" y1="${T}" y2="${Hh-B}" stroke="#22201c" stroke-width="1" visibility="hidden"/><text id="ptip" y="${T+8}" visibility="hidden" style="font-weight:700"></text>
 <path d="${line}L${X(km)} ${Hh-B}L${L} ${Hh-B}Z" fill="${col}" opacity=".18"/><path d="${line}" fill="none" stroke="${col}" stroke-width="2"/>
 <text x="${L-4}" y="${Y(hi)+4}" text-anchor="end">${Math.round(hi)} m</text><text x="${L-4}" y="${Y(lo)}" text-anchor="end">${Math.round(lo)} m</text>${ticks}</svg>`}
const fmtMin=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');
function drv(h){const d=DRV[h.id];if(!d)return esc(h.drive);const n=lang==='eu'?['Bilbo','Donostia','Gasteiz']:lang==='en'?['Bilbao','San Sebastián','Vitoria']:['Bilbao','Donostia','Vitoria'];const mi=d.indexOf(Math.min(...d));return `<span class="drv">${d.map((m,i)=>`<span${i===mi?' class="near"':''}>${n[i]} <b>${fmtMin(m)}</b></span>`).join('')}</span><small class="drvn">${T[lang].drvnote}</small>`}
const LVT={es:{oficial:'Sigue senderos señalizados',calculada:'Trazado estimado: compáralo con otras fuentes',recorrida:d=>'Recorrida y comprobada el '+d,oficialx:'La mayor parte del recorrido va por senderos homologados o balizados.',calculadax:'El camino es una estimación hecha con los senderos de OpenStreetMap y el relieve. Antes de salir, compáralo con los enlaces de Wikiloc que tienes más abajo o con otras plataformas.',recorridax:'Alguien la ha hecho entera y ha comprobado que el camino está abierto.'},
 eu:{oficial:'Seinaleztatutako bideetatik doa',calculada:'Trazadura estimatua: alderatu beste iturri batzuekin',recorrida:d=>'Eginda eta egiaztatuta: '+d,oficialx:'Ibilbidearen zatirik handiena homologatutako edo markatutako bideetatik doa.',calculadax:'Bidea OpenStreetMapeko bideekin eta erliebearekin egindako estimazio bat da. Irten aurretik, alderatu behean dituzun Wikilocen estekekin edo beste plataforma batzuekin.',recorridax:'Norbaitek osorik egin du eta bidea irekita dagoela egiaztatu du.'},
 en:{oficial:'Follows waymarked trails',calculada:'Estimated line: compare it with other sources',recorrida:d=>'Walked and checked on '+d,oficialx:'Most of the route is on official or waymarked trails.',calculadax:'The path is an estimate based on OpenStreetMap trails and the relief. Before you go, compare it with the Wikiloc links further down or with other platforms.',recorridax:'Someone has walked all of it and checked the path is open.'}};
function fmtDate(s){try{return new Date(s+'T12:00').toLocaleDateString(lang==='eu'?'eu':lang==='en'?'en-GB':'es-ES',{day:'numeric',month:'long',year:'numeric'})}catch(e){return s}}
function lvl(h){const s=h.status||{level:'calculada'},t=LVT[lang],k=s.level;const txt=k==='recorrida'?t.recorrida(fmtDate(s.date)):t[k];return `<p class="lvl lvl-${k}" title="${esc(t[k+'x'])}"><i></i><span><b>${esc(txt)}</b><small>${esc(t[k+'x'])}</small></span></p>`}
// ---------- three-day forecast at the summit (Open-Meteo, asked from the visitor's browser) ----------
const WXT={es:{h:'Tiempo en la cima',hz:'Tiempo en la zona',now:'Ahora',wind:'viento',gust:'rachas',rain:'lluvia',fog:'Niebla probable: lleva el track en el móvil.',gusty:'Rachas fuertes arriba: cuidado en crestas y cimas expuestas.',storm:'Tormenta prevista: evita las cimas por la tarde.',err:'No se ha podido cargar la previsión.',src:'Previsión de Open-Meteo para',sun:'Luz'},
 eu:{h:'Eguraldia gailurrean',hz:'Eguraldia inguruan',now:'Orain',wind:'haizea',gust:'boladak',rain:'euria',fog:'Lainoa litekeena: eraman tracka mugikorrean.',gusty:'Bolada indartsuak goian: kontuz gailur eta ertz agerietan.',storm:'Ekaitza aurreikusita: saihestu gailurrak arratsaldean.',err:'Ezin izan da iragarpena kargatu.',src:'Open-Meteoren iragarpena',sun:'Argia'},
 en:{h:'Weather at the summit',hz:'Weather in the area',now:'Now',wind:'wind',gust:'gusts',rain:'rain',fog:'Fog likely: carry the track on your phone.',gusty:'Strong gusts up high: take care on ridges and exposed tops.',storm:'Thunderstorms forecast: stay off the tops in the afternoon.',err:'The forecast could not be loaded.',src:'Open-Meteo forecast for',sun:'Daylight'}};
const WXC=c=>c===0?['☀️',{es:'Despejado',eu:'Oskarbi',en:'Clear'}]:c<=2?['⛅',{es:'Algunas nubes',eu:'Hodei batzuk',en:'Some cloud'}]:c===3?['☁️',{es:'Nublado',eu:'Hodeitsu',en:'Cloudy'}]:c<=48?['🌫️',{es:'Niebla',eu:'Lainoa',en:'Fog'}]:c<=57?['🌦️',{es:'Llovizna',eu:'Zirimiria',en:'Drizzle'}]:c<=67?['🌧️',{es:'Lluvia',eu:'Euria',en:'Rain'}]:c<=77?['🌨️',{es:'Nieve',eu:'Elurra',en:'Snow'}]:c<=82?['🌦️',{es:'Chubascos',eu:'Zaparradak',en:'Showers'}]:c<=86?['🌨️',{es:'Chubascos de nieve',eu:'Elur-zaparradak',en:'Snow showers'}]:['⛈️',{es:'Tormenta',eu:'Ekaitza',en:'Thunderstorm'}];
const WXCACHE=new Map();
const topM=h=>{const m=String(h.top||'').replace(/[.\s]/g,'').match(/(\d{2,4})m/);return m?+m[1]:null};
async function weather(h){const el=document.getElementById('wx');if(!el||el.dataset.id!==h.id)return;
 const w=WXT[lang],el_m=topM(h),summit=h.tags.includes('summit');const key=h.id;
 let d=WXCACHE.get(key);
 if(!d||Date.now()-d.t>30*60e3){try{const [lat,lon]=h.ll;
  const u=`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}${el_m?`&elevation=${el_m}`:''}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset&timezone=Europe%2FMadrid&forecast_days=3&wind_speed_unit=kmh`;
  const r=await fetch(u);if(!r.ok)throw new Error(r.status);d={t:Date.now(),j:await r.json()};WXCACHE.set(key,d)}catch(e){if(el.isConnected&&el.dataset.id===h.id)el.innerHTML=`<h4>${summit?w.h:w.hz}</h4><p class="calc">${w.err}</p>`;return}}
 if(!el.isConnected||el.dataset.id!==h.id)return;
 const j=d.j,D=j.daily,loc=lang==='eu'?'eu':lang==='en'?'en-GB':'es-ES';
 const day=i=>i===0?(lang==='eu'?'Gaur':lang==='en'?'Today':'Hoy'):new Date(D.time[i]+'T12:00').toLocaleDateString(loc,{weekday:'long'});
 const hm=s=>s.slice(11,16);const warn=[];
 if(D.weather_code.some(c=>c===45||c===48))warn.push(w.fog);if(D.wind_gusts_10m_max.some(g=>g>=60))warn.push(w.gusty);if(D.weather_code.some(c=>c>=95))warn.push(w.storm);
 const cur=j.current,ci=WXC(cur.weather_code);
 el.innerHTML=`<h4>${summit?w.h:w.hz}${el_m?` · ${fmtM(el_m).replace('+','')}`:''}</h4>
 <p class="wxnow"><span class="wxi">${ci[0]}</span><b>${Math.round(cur.temperature_2m)}°</b><span>${w.now} · ${ci[1][lang]} · ${w.wind} ${Math.round(cur.wind_speed_10m)} km/h</span></p>
 <div class="wxd">${D.time.map((_,i)=>{const c=WXC(D.weather_code[i]);return `<div><p class="wxday">${day(i)}</p><p class="wxi" title="${c[1][lang]}">${c[0]}</p><p class="wxt"><b>${Math.round(D.temperature_2m_max[i])}°</b> ${Math.round(D.temperature_2m_min[i])}°</p><p>${w.rain} ${D.precipitation_probability_max[i]??'–'}%</p><p>${w.gust} ${Math.round(D.wind_gusts_10m_max[i])} km/h</p><p>${w.sun} ${hm(D.sunrise[i])}–${hm(D.sunset[i])}</p></div>`}).join('')}</div>
 ${warn.map(x=>`<p class="wxw">${x}</p>`).join('')}<p class="calc">${w.src} ${h.ll[0].toFixed(3)}, ${h.ll[1].toFixed(3)}${el_m?` (${el_m} m)`:''} · <a href="https://open-meteo.com/" target="_blank" rel="noopener">open-meteo.com</a> (CC BY 4.0)</p>`}
// ---------- route page: getting there and what is nearby ----------
const DX={es:{go:'Cómo llegar',start:'Punto de salida',maps:'Abrir en Google Maps',dir:'Cómo llegar',car:'En coche desde',near:'Cerca de aquí',neardek:'Pueblos y lugares a menos de 10 km de la salida, para completar el día.',wiki:'Wikipedia',km:'a',none:'No hemos encontrado lugares cercanos.',err:'No se han podido cargar los lugares cercanos.',src:'Lugares de Wikipedia (CC BY-SA)'},
 eu:{go:'Nola iritsi',start:'Abiapuntua',maps:'Ireki Google Mapsen',dir:'Nola iritsi',car:'Autoz hemendik',near:'Inguruan',neardek:'Irteeratik 10 km baino gutxiagora dauden herriak eta lekuak, eguna osatzeko.',wiki:'Wikipedia',km:'',none:'Ez dugu inguruko lekurik aurkitu.',err:'Ezin izan dira inguruko lekuak kargatu.',src:'Wikipediako lekuak (CC BY-SA)'},
 en:{go:'Getting there',start:'Starting point',maps:'Open in Google Maps',dir:'Directions',car:'By car from',near:'Nearby',neardek:'Villages and places within 10 km of the start, to round off the day.',wiki:'Wikipedia',km:'',none:'No nearby places found.',err:'Nearby places could not be loaded.',src:'Places from Wikipedia (CC BY-SA)'}};
const startLL=h=>{const r=ROUTES[h.id];return r&&r.length?[r[0][1],r[0][0]]:h.ll};
const fmtNear=k=>(k<1?`${Math.round(k*1000)} m`:`${k.toFixed(1).replace('.',lang==='en'?'.':',')} km`);
const hav=(a,b)=>{const R=6371,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,x=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function goCard(h){const d=DX[lang],[la,lo]=startLL(h),dest=`${la.toFixed(5)},${lo.toFixed(5)}`;
 const dir=`https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
 const D=DRV[h.id],cn=lang==='eu'?['Bilbo','Donostia','Gasteiz']:lang==='en'?['Bilbao','San Sebastián','Vitoria']:['Bilbao','Donostia','Vitoria'];
 const mi=D?D.indexOf(Math.min(...D)):-1;
 return `<div class="card go"><h4>${d.go}</h4>
 <div class="gostart"><span class="gopin" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg></span>
  <div><small>${d.start}</small><b>${esc(h.start)}</b><span class="gocoord">${dest}</span></div></div>
 <a class="gobtn" href="${dir}" target="_blank" rel="noopener">${d.maps} ↗</a>
 ${D?`<p class="gocar">${d.car}</p><div class="drvt">${D.map((m,i)=>`<div${i===mi?' class="near"':''}><small>${cn[i]}</small><b>${fmtMin(m)}</b></div>`).join('')}</div>`:`<p class="gocar">${esc(h.drive)}</p>`}</div>`}
const NEARC=new Map();
const NEARK={es:{ok:/patrimonio|bien de interés cultural|municipio|localidad|pueblo|villa|ciudad|concejo|barrio|aldea|anteiglesia|ermita|iglesia|basílica|santuario|monasterio|convento|castillo|torre|palacio|casa torre|puente|cueva|playa|puerto|faro|museo|parque|jardín|mirador|ferrería|molino|dolmen|yacimiento|cascada|embalse|lago|humedal|biotopo|reserva|plaza|calzada|muralla|caserío/i,no:/club|equipo|empresa|futbol|fútbol|estación|apeadero|carretera|autopista|batalla|político|futbolista|cantante|escritor|pelotari|ciclista|monte |montaña|pico |sierra|río |arroyo|elecciones|partido|cooperativa|colegio|instituto|hospital|cementerio|polígono/i},
 eu:{ok:/ondare|kultura-ondasun|udalerri|herri|hiri|auzo|kontzeju|elizate|baseliza|ermita|eliza|santutegi|monasterio|komentu|gaztelu|dorre|jauregi|zubi|kobazulo|leize|hondartza|portu|itsasargi|museo|parke|lorategi|begiratoki|burdinola|errota|trikuharri|aztarnategi|ur-jauzi|urtegi|aintzira|hezegune|biotopo|plaza|harresi|baserri/i,no:/klub|talde|enpresa|futbol|geltoki|errepide|autobide|gudu|politikari|futbolari|abeslari|idazle|pilotari|txirrindulari|mendia|ibaia|erreka|hauteskunde|alderdi|kooperatiba|ikastetxe|ospitale|hilerri|industrialde/i},
 en:{ok:/heritage|cultural interest|municipality|village|town|city|council|neighbourhood|hamlet|hermitage|church|basilica|sanctuary|monastery|convent|castle|tower|palace|bridge|cave|beach|port|harbour|lighthouse|museum|park|garden|viewpoint|forge|mill|dolmen|archaeological|waterfall|reservoir|lake|wetland|biotope|reserve|square|wall|farmhouse/i,no:/club|team|company|football|station|road|motorway|battle|politician|footballer|singer|writer|cyclist|mountain|peak|river|election|party|cooperative|school|hospital|cemetery|industrial/i}};
const NEARW=/municipio|villa|ciudad|udalerri|hiri|municipality|town|city/i,NEARH=/entidad de población|barrio|aldea|caserío|lugar de|auzo|herrixka|baserri|hamlet|neighbourhood|farmhouse/i;
async function nearby(h){const el=document.getElementById('near');if(!el||el.dataset.id!==h.id)return;const d=DX[lang],c=startLL(h);
 const get=async wl=>{const u=`https://${wl}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${c[0].toFixed(5)}%7C${c[1].toFixed(5)}&ggsradius=10000&ggslimit=50&prop=coordinates%7Cpageimages%7Cdescription%7Cinfo&inprop=url&piprop=thumbnail&pithumbsize=320&colimit=50`;
  const r=await fetch(u);if(!r.ok)throw new Error(r.status);const j=await r.json();const K=NEARK[wl];
  return Object.values(j.query?.pages||{}).filter(p=>p.coordinates&&p.description&&K.ok.test(p.description)&&!K.no.test(p.description)&&!K.no.test(p.title)&&!NEARH.test(p.description))
   .map(p=>{const ll=[p.coordinates[0].lat,p.coordinates[0].lon];return {t:p.title,d:p.description,u:p.fullurl,img:p.thumbnail&&!/\.svg|flag|bandera|escudo|coat.of.arms|armas|blas|ikur|mapa|map[_.-]|locat|localiz|kokapen|situaci/i.test(decodeURIComponent(p.thumbnail.source))?p.thumbnail.source:null,ll,km:hav(c,ll),town:NEARW.test(p.description)}})};
 const key=h.id+'|'+lang;let list=NEARC.get(key);
 if(!list){try{let a=await get(lang);if(lang!=='es'&&a.length<4){const b=await get('es');const seen=new Set(a.map(x=>x.ll.join()));a=a.concat(b.filter(x=>!seen.has(x.ll.join())))}
  const seen=new Set();list=a.filter(x=>{const k=x.t.toLowerCase();if(seen.has(k))return false;seen.add(k);return x.km>0.15})
   ;const by=(x,y)=>(!!y.img-!!x.img)||(x.km-y.km);const tw=list.filter(x=>x.town).sort(by),ot=list.filter(x=>!x.town).sort(by);
  list=tw.slice(0,Math.max(4,6-ot.length)).concat(ot).slice(0,6);NEARC.set(key,list)}
  catch(e){if(el.isConnected&&el.dataset.id===h.id)el.innerHTML=`<h4>${d.near}</h4><p class="calc">${d.err}</p>`;return}}
 if(!el.isConnected||el.dataset.id!==h.id)return;
 if(!list.length){el.innerHTML=`<h4>${d.near}</h4><p class="calc">${d.none}</p>`;return}
 el.innerHTML=`<h4>${d.near}</h4><p class="ndek">${d.neardek}</p><div class="nears">${list.map(x=>`<article class="nr">
  ${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:`<div class="noimg" aria-hidden="true">${x.town?'⌂':'✦'}</div>`}
  <div class="nrb"><b>${esc(x.t)}</b><span>${esc(x.d.charAt(0).toUpperCase()+x.d.slice(1))}</span>
  <p><em>${d.km?d.km+' ':''}${fmtNear(x.km)}</em> · <a href="${esc(x.u)}" target="_blank" rel="noopener">${d.wiki} ↗</a> · <a href="https://www.google.com/maps/search/?api=1&query=${x.ll[0].toFixed(5)},${x.ll[1].toFixed(5)}" target="_blank" rel="noopener">Maps ↗</a></p></div></article>`).join('')}</div><p class="calc">${d.src}</p>`}
function renderDetail(h){
 const t=T[lang],r=regOf(h.r),g=grp(h),pid=h.of||h.id;
 const ph=PH[pid]||[];$('d').className=ph.length?'':'nohero';
 $('d').innerHTML=`${ph.length?`<figure class="hero"><img id="heroimg" src="ph/${esc(ph[0].f)}" alt="${esc(ph[0].alt||h.name)}" onerror="this.parentNode.remove()"><figcaption id="herocap"></figcaption></figure>${ph.length>1?`<div class="thumbs">${ph.map((p,i)=>`<button data-i="${i}" aria-label="${esc(p.alt||h.name)}"${i?'':' aria-pressed="true"'}><img src="ph/t/${esc(p.f)}" alt="" loading="lazy" onerror="this.onerror=null;this.src=this.src.replace('/t/','/')"></button>`).join('')}</div>`:''}`:''}<div class="pad">
 <div class="head"><p class="kick"><a href="${navUrl('c-'+r.k)}" data-nav="c-${r.k}">${esc(r.n[lang])}</a> · ${pname(r.p)}</p><h2 class="big">${esc(h.name)}</h2></div><p class="lead">${esc(h.lead[lang])}</p>${lvl(h)}
 ${g.length>1?`<div class="vt"><h4>${t.ways(g.length)}</h4><div class="vtabs">${g.map((x,i)=>`<button data-v="${x.id}" aria-pressed="${x===h}"><b><i style="background:${GC[i]}"></i>${esc(lab(x))}</b><span>${fmtKm(x.km)} · ${fmtM(x.gain)} · ${t.diffs[x.diff]}</span></button>`).join('')}</div></div>`:''}
 <div class="stats">
  <div class="st"><small>${t.dist}</small><b>${fmtKm(h.km)}</b><i>${t.types[h.type]}</i></div>
  <div class="st"><small>${t.time}</small><b>${esc(h.time)}</b><i>${t.withb}</i></div>
  <div class="st"><small>${t.gain}</small><b>${fmtM(h.gain)}</b><i>${t.top}: ${esc(h.top)}</i></div>
  <div class="st"><small>${t.diff}</small><b>${bars(h.diff)}${t.diffs[h.diff]}</b></div>
 </div>
 <div class="acts"><a class="act pri" href="https://www.google.com/maps/dir/?api=1&destination=${startLL(h).map(v=>v.toFixed(5)).join(',')}&travelmode=driving" target="_blank" rel="noopener">${DX[lang].dir} ↗</a><button class="act" id="gpxbtn">${t.gpx} ↓</button><button class="act" id="sharebtn">${t.share}</button></div>
 ${h.refs&&h.refs.length?`<p class="refs"><b>${t.signs}</b> ${esc(h.refs.join(' · '))}</p>`:''}
 ${h.calc?`<p class="calc">${esc(t.calc)}</p>`:''}
 ${h.note?`<div class="note">${esc(h.note[lang])}</div>`:''}<a class="glink" href="${navUrl('guia')}" data-nav="guia">${GUIDE.cta[lang]} →</a> <a class="glink" href="${fixMail(h)}">${RT_[lang].fix} →</a>
 ${goCard(h)}
 <div class="card wx" id="wx" data-id="${h.id}"></div>
 ${ROUTES[h.id]?`<div class="sec prof"><h4>${t.prof}</h4>${profile(ROUTES[h.id],h)}<p class="calc">${t.profhint}</p></div>`:''}
 <div class="sec"><h4>${t.when}</h4><div class="months">${h.months.map(m=>`<span class="m${m}"></span>`).join('')}</div>
  <div class="mlab">${t.months.map(m=>`<span>${m}</span>`).join('')}</div>
  <div class="leg"><span><i style="background:#5f9b62"></i>${t.best}</span><span><i style="background:#e7b96b"></i>${t.maybe}</span></div>${h.months.includes(1)?`<p class="calc">${h.tags.includes('coast')?t.mcoast:h.tags.includes('summit')?t.mwin:t.mlow}</p>`:''}</div>
 <div class="sec near" id="near" data-id="${h.id}"></div>
 ${(WL[h.id]||[]).length?`<div class="sec"><h4>${t.wltracks}</h4><ul class="wl">${WL[h.id].map(w=>`<li><a href="https://es.wikiloc.com${esc(w.u)}" target="_blank" rel="noopener">${esc(w.n)} ↗</a><span>${fmtKm(w.km)} · +${w.up} m${w.nr?` · ★ ${String(w.r).replace('.',lang==='en'?'.':',')} (${w.nr} ${t.ratings})`:''}${w.tr?` · TrailRank ${w.tr}`:''}</span></li>`).join('')}</ul><p class="calc">${esc(t.wlnote)}</p></div>`:''}
 <div class="sec links"><a href="https://www.google.com/search?q=${encodeURIComponent('site:wikiloc.com '+h.name.split(' · ')[0]+' '+h.start.split(' (')[0])}" target="_blank" rel="noopener">${(WL[h.id]||[]).length?t.wlmore:t.wikiloc} ↗</a><a href="https://commons.wikimedia.org/wiki/Special:UploadWizard" target="_blank" rel="noopener">${t.addph}</a></div>
 <div class="sec"><h4>${t.src}</h4><div class="links">${h.src.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])} ↗</a>`).join('')}</div></div><p class="foot">${{es:'Información orientativa: cada uno es responsable de su seguridad en el monte. En caso de emergencia, llama al 112.',eu:'Informazio orientagarria: bakoitza da bere segurtasunaren arduraduna mendian. Larrialdietan, deitu 112ra.',en:'For guidance only: everyone is responsible for their own safety in the hills. In an emergency, call 112.'}[lang]} ${legalLink()}</p></div>`;
 $('d').querySelectorAll('.vtabs button').forEach(b=>b.onclick=()=>{nav(b.dataset.v)});
 const ps=document.getElementById('profsvg');if(ps){ps.onpointermove=profHover;ps.onpointerleave=profOut;ps.onpointerdown=profHover}
 const cap=i=>{const p=ph[i];document.getElementById('herocap').innerHTML=`${t.photo}: <a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.art||'Wikimedia Commons')}</a> · ${esc(p.lic)}`};
 if(ph.length){cap(0);$('d').querySelectorAll('.thumbs button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;const im=document.getElementById('heroimg');im.src='ph/'+ph[i].f;im.alt=ph[i].alt||h.name;cap(i);$('d').querySelectorAll('.thumbs button').forEach(x=>x.setAttribute('aria-pressed',x===b))})}
 document.getElementById('gpxbtn').onclick=()=>gpx(h);
 document.getElementById('sharebtn').onclick=e=>{const u=location.href;(navigator.clipboard?.writeText(u)||Promise.reject()).then(()=>{e.target.textContent=t.copied}).catch(()=>{prompt('',u)})};

 weather(h);nearby(h);
}
// the drawn line as a GPX file, for the phone or the watch
function gpx(h){const c=ROUTES[h.id];if(!c)return;const x=c.map(p=>`<trkpt lat="${p[1]}" lon="${p[0]}"><ele>${p[2]}</ele></trkpt>`).join('\n');
 const g=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Euskadi oinez" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${esc(h.name)}</name><copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/</license></copyright></metadata><trk><name>${esc(h.name)}</name><trkseg>\n${x}\n</trkseg></trk></gpx>`;
 // inside Claude the viewer saves through the downloads capability; on the site's own domain a plain link works
 DL.then(d=>{if(d)return d.save({filename:h.id+'.gpx',data:g}).catch(()=>{});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([g],{type:'application/gpx+xml'}));a.download=h.id+'.gpx';document.body.append(a);a.click();a.remove()})}
const DL=(window.claude?.use?window.claude.use('downloads'):Promise.resolve(null)).catch(()=>null);
function open(id){if(curKey()!==id)nav(id);else route()}
function backBtn(){const B=$('back');
 if(current){const rc=regOf(current.r);B.style.display='inline-block';B.textContent='← '+rc.n[lang];B.onclick=()=>{nav('c-'+rc.k)}}
 else if(zone!=='all'){B.style.display='inline-block';B.textContent='← '+T[lang].allcom;B.onclick=()=>{nav('')}}
 else if(curKey()==='guia'||curKey()==='recomienda'||curKey()==='legal'){B.style.display='inline-block';B.textContent='← '+T[lang].allcom;B.onclick=()=>{nav('')}}
 else B.style.display='none'}
function route(){
 if(!toXZ)return; // boot() calls route() once the map is ready
 const id=curKey(),h=H.find(x=>x.id===id),c=id.startsWith('c-')?COM.find(x=>x.k===id.slice(2)):null;
 for(const x of H)x.pin?.classList.remove('hot');
 document.body.classList.toggle('detail',!!h);document.body.classList.toggle('incom',!!c);
 if(h){const g=grp(h);if(current&&grp(current)[0]!==g[0])closePatch();const same=current&&grp(current)[0]===g[0];current=h;setEX(1.3);openPatch(h);cSelU.value=0;pSelU.value.set(1,1,1);setHovCom(null);
  $('list').hidden=true;$('d').hidden=false;renderDetail(h);if(!same)$('scroll').scrollTop=0;g[0].pin?.classList.add('hot');
  const s=sph();let ctr=h.p.clone(),rad=3;
  if(h.r3){const b=new THREE.Box3().setFromPoints(h.r3);b.getCenter(ctr);rad=Math.max(1.5,b.getSize(new THREE.Vector3()).length()/2)}
  // look from the trailhead side, so the climb faces the camera
  let az=s.theta;if(h.r3){const st=h.r3[0];const dx=st.x-ctr.x,dz=st.z-ctr.z;if(Math.hypot(dx,dz)>.3)az=Math.atan2(dx,dz)}
  flyTo(ctr,Math.min(60,Math.max(9,rad*4.2)),.92,az)}
 else{if(current)closePatch();current=null;setEX(1.9);zone=c?c.k:'all';cSelU.value=c?c.i:0;pSelU.value.copy(c||prov==='all'?new THREE.Vector3(1,1,1):oneHot(prov));selBorder();
  for(const it of items)if(it.kind==='com')it.el.classList.toggle('on',zone===it.c.k);
  $('list').hidden=false;$('d').hidden=true;if(c)renderCom(c);else if(id==='guia')renderGuide();else if(id==='recomienda')renderRec();else if(id==='legal')renderLegal();else renderList();$('scroll').scrollTop=0;if(meta&&id!=='guia'&&id!=='recomienda'&&id!=='legal'){if(c)flyCom(c);else frameProv()}}
 backBtn();dimPins();camKey='';showBorders();if(typeof peek==='function')peek();
 document.title=h?`${h.name}${h.lab?' · '+h.lab[lang]:''} · Euskadi oinez`:c?`${c.n[lang]} · Euskadi oinez`:id==='guia'?`${GUIDE.title[lang]} · Euskadi oinez`:id==='recomienda'?`${RT_[lang].t} · Euskadi oinez`:id==='legal'?`${LEGAL[lang].t} · Euskadi oinez`:'Euskadi oinez';
}
addEventListener('hashchange',route);addEventListener('popstate',route);addEventListener('eo-nav',route);
// phone: the panel is a sheet that folds down to show the map
const mob=()=>innerWidth<=760;
function sheet(open){document.body.classList.toggle('sheet-min',!open);$('grab').setAttribute('aria-expanded',open);peek();resize();setTimeout(resize,340)}
function peek(){const id=curKey(),c=id.startsWith('c-')&&COM.find(x=>x.k===id.slice(2));$('peekt').textContent=current?current.name:c?c.n[lang]:id==='guia'?GUIDE.title[lang]:id==='recomienda'?RT_[lang].t:id==='legal'?LEGAL[lang].t:T[lang].routes(H.filter(h=>!h.of).length);$('peeks').textContent={es:'Ver ▲',eu:'Ikusi ▲',en:'Show ▲'}[lang]}
$('peek').onclick=()=>sheet(true);
$('grab').onclick=()=>sheet(document.body.classList.contains('sheet-min'));
canvas.addEventListener('pointerdown',()=>{if(mob()&&!document.body.classList.contains('sheet-min'))sheet(false)});
for(const ev of ['hashchange','popstate','eo-nav'])addEventListener(ev,()=>{if(mob())sheet(true)});

addEventListener('keydown',e=>{if(e.key==='Escape'&&(current||zone!=='all')&&document.activeElement?.id!=='q')$('back').click()});
$('brand').onclick=()=>{nav('')};$('brand').onkeydown=e=>{if(e.key==='Enter')nav('')};
const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
const isDark=()=>{const m=document.documentElement.dataset.theme;return m?m==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
function paintTheme(){const d=isDark();$('theme').innerHTML=d?SUN:MOON;$('theme').setAttribute('aria-label',T[lang][d?'light':'dark']);$('theme').title=T[lang][d?'light':'dark']}
try{const m=localStorage.getItem('eo-theme');if(m)document.documentElement.dataset.theme=m}catch(e){}
$('theme').onclick=()=>{const m=isDark()?'light':'dark';document.documentElement.dataset.theme=m;try{localStorage.setItem('eo-theme',m)}catch(e){}paintTheme()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',paintTheme);
function applyLang(){
 const t=T[lang];document.documentElement.lang=lang;
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t[el.dataset.t]);
 backBtn();paintTheme();
 document.querySelectorAll('#langs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));
 labelText();if(current)renderDetail(current);else rerender();dimPins();
}
document.querySelectorAll('#langs button').forEach(b=>b.onclick=()=>{lang=b.dataset.l;try{localStorage.setItem('eo-lang',lang)}catch(e){}applyLang()});
document.querySelectorAll('[data-t]').forEach(el=>el.textContent=T[lang][el.dataset.t]);
addEventListener('claude:export',e=>e.detail.setRows('#list',H.map(h=>({Route:h.name,Region:regOf(h.r).n.en,km:h.km,'Gain m':h.gain,Time:h.time,Difficulty:T.en.diffs[h.diff],Start:h.start}))));

boot().catch(err=>{console.error('BOOT',err.stack);document.querySelector('#load div').textContent='No se pudo cargar el mapa: '+err.message});
}
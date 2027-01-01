// "Live the route": the real relief under the sun, cloud and cold forecast for a day and an hour.
// Loaded only when someone presses the button. Uses what map.js already has in memory (relief, aerial photo, line).
export const SUNLIB=`uniform float uXP;uniform sampler2D uShN;uniform sampler2D uShF;uniform vec4 uBxN;uniform vec4 uBxF;uniform vec3 uSunD;uniform vec3 uSunC;uniform vec3 uSkyC;uniform vec3 uHazC;uniform float uHazD;uniform float uFrost;uniform vec3 uCld;uniform float uXEX;uniform float uTm;uniform vec2 uBnd;uniform sampler2D uNz;
float xh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float xn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(xh(i),xh(i+vec2(1,0)),f.x),mix(xh(i+vec2(0,1)),xh(i+vec2(1,1)),f.x),f.y);}
float xf(vec2 p){return texture2D(uNz,p*.0625).r;}
vec3 xpShade(vec3 alb,vec3 N,vec3 W){
 vec2 a=(W.xz-uBxN.xy)/(uBxN.zw-uBxN.xy),b=(W.xz-uBxF.xy)/(uBxF.zw-uBxF.xy);
 float inN=step(0.,min(min(a.x,1.-a.x),min(a.y,1.-a.y))),inF=step(0.,min(min(b.x,1.-b.x),min(b.y,1.-b.y)));
 float s=mix(mix(1.,texture2D(uShF,b).r,inF),texture2D(uShN,a).r,inN);
 float h=W.y/uXEX,nd=max(dot(N,uSunD),0.);
 float fr=smoothstep(uFrost-.06,uFrost+.12,h+(xn(W.xz*9.)-.5)*.12)*smoothstep(.35,.8,N.y);
 alb=mix(alb,vec3(.70,.77,.86),fr*.62);
 alb=mix(vec3(.030,.095,.135),alb,smoothstep(.0008,.004,h));
 vec3 c=alb*(uSkyC*(.55+.45*N.y)+uSunC*nd*s);
 float d=distance(cameraPosition,W);
 // the hill inside the cloud layer fades to white; its upper edge is soft
 float inC=smoothstep(uCld.x-.03,uCld.x+.05,h)*(1.-smoothstep(uCld.y-.05,uCld.y+.02,h))*uCld.z*smoothstep(.1,.8,d);
 vec3 cl=uSkyC*.75+uSunC*.30;c=mix(c,cl,inC*.9);
 float hz=1.-exp(-pow(d/uHazD,1.35));vec2 ed=uBnd-abs(W.xz);hz=max(hz,(1.-smoothstep(2.,14.,min(ed.x,ed.y)))*smoothstep(2.,13.,d));c=mix(c,uHazC,hz);return c*(1.+c*.16)/(1.+c*.62);}
`;
// cloud noise worked out once into a tile that repeats every 16 units; much cheaper than computing it in every pixel
function noiseTex(THREE){const n=256,a=new Uint8Array(n*n*4),tb=m=>{const t=new Float32Array(m*m);let s=m*7919;for(let i=0;i<t.length;i++){s=(s*1103515245+12345)%2147483648;t[i]=s/2147483648}return (x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const g=(p,q)=>t[(q%m)*m+p%m];return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v}},A=tb(16),B=tb(37),C=tb(82);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,k=(y*n+x)*4;a[k]=a[k+1]=a[k+2]=255*(A(u*16,v*16)*.55+B(u*37,v*37)*.3+C(u*82,v*82)*.15);a[k+3]=255}
 const t=new THREE.DataTexture(a,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
export const xpU=THREE=>({uNz:{value:null},uXP:{value:0},uShN:{value:null},uShF:{value:null},uBxN:{value:new THREE.Vector4(0,0,1,1)},uBxF:{value:new THREE.Vector4(0,0,1,1)},uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(1,1,1)},uSkyC:{value:new THREE.Color(.4,.5,.7)},uHazC:{value:new THREE.Color(.7,.8,.9)},uHazD:{value:60},uFrost:{value:99},uCld:{value:new THREE.Vector3(9,9,0)},uXEX:{value:1.3},uTm:{value:0},uBnd:{value:new THREE.Vector2(75,64)}});
const RAD=Math.PI/180;
// azimuth from north clockwise and height of the sun, in radians
export function sunAt(ms,lat,lon){const n=ms/864e5-10957.5,Lm=(280.46+.9856474*n)*RAD,g=(357.528+.9856003*n)*RAD,l=Lm+(1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),H=((280.46061837+360.98564736629*n+lon)*RAD-ra),f=lat*RAD;
 return {alt:Math.asin(Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(H)),az:Math.atan2(-Math.sin(H),Math.tan(de)*Math.cos(f)-Math.sin(f)*Math.cos(H))}}
// clock time in Euskadi -> instant
export function madrid(day,min){const u=Date.parse(day+'T00:00:00Z')+min*6e4,o=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(t/6e4)*6e4};return u-o(u)}
// cloud layers from cover (%) and height (m) at the pressure levels: the lowest thick one is what the walker meets
export function cloudLayers(lv){const o=[];const a=lv.filter(x=>x[0]!=null&&x[1]!=null).sort((p,q)=>p[0]-q[0]);let b=null;for(let i=0;i<a.length;i++){if(a[i][1]>=55){const lo=i?(a[i-1][1]<55?(a[i][0]+a[i-1][0])/2:a[i-1][0]):Math.max(0,a[i][0]-150),hi=i<a.length-1?(a[i][0]+a[i+1][0])/2:a[i][0]+200;if(!b)b=[lo,hi,a[i][1]/100];else{b[1]=hi;b[2]=Math.max(b[2],a[i][1]/100)}}else if(b){o.push(b);b=null}}if(b)o.push(b);return o.filter(l=>l[0]<2600)}

export function createXP(c){
 const {THREE,scene,camera,renderer,U,K,meta,EX}=c,NZ=U.uNz.value??=noiseTex(THREE),HW=meta.w*K/2,HH=meta.h*K/2,V=(x,y,z)=>new THREE.Vector3(x,y,z),low=c.touch;
 // ---------- relief as textures ----------
 const tex=G=>{const n=G.w*G.h,a=new Uint16Array(n);for(let i=0;i<n;i++)a[i]=THREE.DataUtils.toHalfFloat(G.d[i]);const t=new THREE.DataTexture(a,G.w,G.h,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
 const box=G=>new THREE.Vector4(G.ox*K-HW,G.oy*K-HH,(G.ox+(G.w-1)*G.s)*K-HW,(G.oy+(G.h-1)*G.s)*K-HH);
 let gT=null,gB=null,gFor=null,pT=null,pB=null;
 function relief(){if(gFor!==c.GG()){gT?.dispose();gFor=c.GG();gT=tex(gFor);gB=box(gFor)}const P=c.patches();const w=P[P.length-1];if(w&&w!==pT?.src){pT?.dispose();pT=tex(w);pT.src=w;pB=box(w)}if(!w){pT=gT;pB=gB}
  Object.assign(sm.uniforms.uG,{value:gT});sm.uniforms.uGB.value=gB;sm.uniforms.uP.value=pT;sm.uniforms.uPB.value=pB}
 // ---------- cast shadows: every pixel of a map walks towards the sun over the real relief ----------
 const N=low?512:768,rt=()=>new THREE.WebGLRenderTarget(N,N,{depthBuffer:false,generateMipmaps:false}),rN=rt(),rF=rt();
 const sm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uG:{value:null},uP:{value:null},uGB:{value:null},uPB:{value:null},uB:{value:new THREE.Vector4()},uD:{value:new THREE.Vector2()},uT:{value:0}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;varying vec2 vU;uniform sampler2D uG;uniform sampler2D uP;uniform vec4 uGB;uniform vec4 uPB;uniform vec4 uB;uniform vec2 uD;uniform float uT;
  float H(vec2 p){vec2 a=(p-uPB.xy)/(uPB.zw-uPB.xy);float e=min(min(a.x,1.-a.x),min(a.y,1.-a.y));vec2 g=(p-uGB.xy)/(uGB.zw-uGB.xy);float q=texture2D(uG,g).r;return e>0.?mix(q,texture2D(uP,a).r,smoothstep(0.,.03,e)):q;}
  void main(){vec2 p=mix(uB.xy,uB.zw,vU);float h=H(p)+3.,t=.012,s=1.;for(int i=0;i<${low?70:110};i++){float r=h+t*1000.*uT;if(r>1600.)break;float d=r-H(p+uD*t);s=min(s,.5+d/(t*22.+.6));if(s<=0.)break;t+=max(.012,t*${low?'.085':'.055'});}gl_FragColor=vec4(vec3(clamp(s,0.,1.)),1.);}`});
 const qs=new THREE.Scene(),qc=new THREE.Camera(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),sm);quad.frustumCulled=false;qs.add(quad);
 function mask(r,b,sun){sm.uniforms.uB.value=b;sm.uniforms.uD.value.set(Math.sin(sun.az),-Math.cos(sun.az));sm.uniforms.uT.value=Math.tan(Math.max(sun.alt,.004));renderer.setRenderTarget(r);renderer.render(qs,qc);renderer.setRenderTarget(null)}
 // ---------- sky, cloud top, line, walker ----------
 const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{uS:U.uSunD,uZ:{value:new THREE.Color()},uNz:U.uNz,uH:U.uHazC,uW:{value:new THREE.Color()},uO:{value:0},uT:U.uTm},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:SUNLIB.split('vec3 xpShade')[0].replace('uniform vec3 uSunD;','').replace(/uniform (vec3|float) uHaz[CD];/g,'')+`varying vec3 vD;uniform vec3 uS;uniform vec3 uZ;uniform vec3 uH;uniform vec3 uW;uniform float uO;uniform float uT;void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uH,uZ,pow(y,.45));float m=max(dot(d,uS),0.);c+=uW*(pow(m,900.)*3.+pow(m,40.)*.22+pow(m,6.)*.10)*(1.-uO*.85);
  if(d.y>.02){vec2 q=d.xz/(d.y+.12)*1.4+uT*.004;float k=smoothstep(1.02-uO*.75,1.25-uO*.55,xf(q)+xf(q*3.)*.45);c=mix(c,uH*1.03+uW*.05,k*smoothstep(.02,.16,d.y)*.85);}gl_FragColor=vec4(pow(max(c,0.),vec3(.4545)),1.);}`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(200,32,20),skyM);sky.renderOrder=-20;sky.frustumCulled=false;
 const clM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uNz:U.uNz,uK:U.uSkyC,uC:U.uSunC,uS:U.uSunD,uH:U.uHazC,uD:U.uHazD,uA:{value:0},uT:U.uTm},vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:SUNLIB.split('vec3 xpShade')[0].replace(/uniform float uTm;/,'').replace(/uniform vec3 uSunD;|uniform vec3 uSunC;|uniform vec3 uSkyC;|uniform vec3 uHazC;|uniform float uHazD;/g,'')+`varying vec3 vW;uniform vec3 uK;uniform vec3 uC;uniform vec3 uS;uniform vec3 uH;uniform float uD;uniform float uA;uniform float uT;void main(){vec2 p=vW.xz*.42+uT*.012;float n=xf(p),n2=xf(p+uS.xz*.16);float a=smoothstep(.72-uA*.72,.95-uA*.6,n);float d=distance(cameraPosition,vW);vec3 c=uK*.85+uC*(.30+clamp((n-n2)*2.2,-.18,.4));if(cameraPosition.y<vW.y)c=uK*.75;c=mix(c,uH,1.-exp(-pow(d/uD,1.35)));gl_FragColor=vec4(pow(c,vec3(.4545)),a*smoothstep(.05,.9,d)*.96);}`});
 const cl=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(260,260),clM);m.rotation.x=-Math.PI/2;m.renderOrder=40+i;m.frustumCulled=false;m.visible=false;return m});
 const lineMat=(col,w)=>new c.LineMaterial({color:col,linewidth:w,depthTest:true,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
 let ln=[],me=null;
 // ---------- state ----------
 let S=null;
 const elev=(x,z)=>c.elevAt((x+HW)/K,(z+HH)/K)/1000; // km, true
 function exposure(day,st){const o=[];for(let i=0;i<S.p.length;i+=1){const q=S.p[i],s=sunAt(madrid(day,st+q.t),S.lat,S.lon);o.push(s.alt<=.005?2:blocked(q.x,q.z,q.e/1000,s)?0:1)}return o}
 function blocked(x,z,h,s){const t=Math.tan(s.alt),dx=Math.sin(s.az),dz=-Math.cos(s.az);h+=.004;for(let d=.04;d<30;d+=Math.max(.03,d*.06)){const r=h+d*t;if(r>1.6)return false;if(elev(x+dx*d,z+dz*d)>r)return true}return false}
 // what the sky does at a given moment, from the hourly forecast (or a clear sky when there is none)
 const wx=ms=>S.clear?null:fore(ms);
 function fore(ms){const w=S.wx;if(!w)return null;const i=Math.max(0,Math.min(w.t.length-1,Math.round((ms-w.t[0])/36e5)));return w.h[i]}
 let lastF=0,sN=[9,9],far=false;
 // cloud layers around a height: inside one, above one, between two… and how much of the sun they take
 function cond(w,ch){const Ls=w?.layers||[],inside=Ls.find(l=>ch>=l[0]&&ch<=l[1]),dnL=Ls.filter(l=>l[1]<ch),upL=Ls.filter(l=>l[0]>ch),lay=inside||dnL[dnL.length-1]||upL[0]||null,aboveLay=!inside&&dnL.length>0,wet=(w?.mm||0)>=.2,over=w?Math.min(1,(w.cc||0)/100):0;
  // cloud below the camera does not hide the sun; cloud above it does
  return {inside,dnL,upL,lay,aboveLay,wet,veil:lay?(aboveLay?Math.max((w.high||0)/100*.6,wet?.8:0,...upL.map(l=>l[2]*.9)):Math.max(over*.9,.8*lay[2])):over*.75}}
 function light(ms,force){const s=sunAt(ms,S.lat,S.lon),up=Math.max(0,Math.sin(s.alt)),w=wx(ms),ch=S.mode==='fly'?at(S.k).e:S.top.e,{inside,upL,lay,aboveLay,wet,veil}=cond(w,ch);
  U.uSunD.value.set(Math.sin(s.az)*Math.cos(s.alt),Math.sin(s.alt),-Math.cos(s.az)*Math.cos(s.alt));
  const warm=Math.exp(-up*7),day=Math.min(1,Math.max(0,(s.alt+.10)/.22));
  U.uSunC.value.setRGB(2.15,2.10-.85*warm,2.0-1.45*warm).multiplyScalar(Math.min(1,up*9)*(1-veil*.93));
  U.uSkyC.value.setRGB(.42+.18*veil,.53+.10*veil,.74-.06*veil).multiplyScalar(.10+.95*day*(.75+.35*veil));
  const hz=U.uHazC.value.setRGB(.60+.22*warm*(1-veil),.72-.06*warm,.86-.26*warm*(1-veil)).multiplyScalar(.05+.95*day);if(veil>.4)hz.lerp(new THREE.Color(.66,.70,.74).multiplyScalar(.06+.9*day),(veil-.4)*1.4);
  skyM.uniforms.uZ.value.setRGB(.10,.25,.56).multiplyScalar(.05+.95*day).lerp(hz,veil*.8);skyM.uniforms.uW.value.copy(U.uSunC.value).multiplyScalar(.4);skyM.uniforms.uO.value=veil;
  U.uFrost.value=w&&w.fz!=null?w.fz/1000:99;
  if(lay){U.uCld.value.set(lay[0]/1000,lay[1]/1000,lay[2]);clM.uniforms.uA.value=lay[2];cl.forEach((m,i)=>{m.visible=true;m.position.set(camera.position.x,(lay[1]/1000-i*.035)*U.uXEX.value,camera.position.z)})}else{U.uCld.value.set(9,9,0);cl.forEach(m=>m.visible=false)}
  if(lay&&S.mode==='fly'&&ch<lay[1]+15&&camera.position.y*1000>lay[0])cl.forEach(m=>m.visible=false);U.uHazD.value+=((inside?.9:veil>.6?24:30)-U.uHazD.value)*(force?1:.08);
  // shadows are redrawn when the sun has moved half a degree, and the near and far maps never in the same frame
  const f=performance.now(),mv=Math.abs(s.alt-sN[0])+Math.abs(s.az-sN[1]);if(force){mask(rN,U.uBxN.value,s);mask(rF,U.uBxF.value,s);sN=[s.alt,s.az];lastF=f;far=false}else if(far&&f-lastF>1200){mask(rF,U.uBxF.value,s);lastF=f;far=false}else if(mv>.009){mask(rN,U.uBxN.value,s);sN=[s.alt,s.az];far=true}
  return {s,w,veil,lay,inside:!!inside,above:aboveLay&&!upL.length&&!wet,between:aboveLay&&upL.length>0,below:lay===upL[0],roof:upL[0]}}
 // ---------- cameras ----------
 const at=k=>{const a=S.f;let lo=0,hi=a.length-1;while(hi-lo>1){const m=lo+hi>>1;a[m].k<k?lo=m:hi=m}const A=a[lo],B=a[hi],u=B.k>A.k?Math.min(1,Math.max(0,(k-A.k)/(B.k-A.k))):0,x=n=>A[n]+(B[n]-A[n])*u;return {x:x('x'),z:x('z'),e:x('e'),t:x('t'),k:x('k')}};
 const soft=(k,r)=>{let x=0,z=0,e=0,n=0;for(let i=-4;i<=4;i++){const q=at(Math.max(0,Math.min(S.end,k+i*r/4)));x+=q.x;z+=q.z;e+=q.e;n++}return V(x/n,e/n/1000,z/n)};
 let yaw=0,pit=0,cam=null,dirS=null;
 function chase(k,snap){const X=U.uXEX.value,q=at(k),a=soft(k-.18,.3),b=soft(k+.22,.3),d=b.clone().sub(a);d.y=0;if(d.lengthSq()<1e-6)d.copy(dirS||V(0,0,-1));d.normalize();if(!dirS||snap)dirS=d.clone();else dirS.lerp(d,.022).normalize();
  const h=Math.atan2(dirS.x,dirS.z)+yaw,back=.52,up=.15+pit*.5,p=V(q.x-Math.sin(h)*back,0,q.z-Math.cos(h)*back);p.y=Math.max(q.e/1000*X+up,elev(p.x,p.z)*X+.09);
  let up2=0;for(let i=1;i<5;i++){const u=i/7,m=elev(p.x+(q.x-p.x)*u,p.z+(q.z-p.z)*u)*X+.035,l=p.y+(q.e/1000*X-p.y)*u;if(m>l)up2=Math.max(up2,(m-l)/(1-u))}p.y+=Math.min(up2,.45);
  if(!cam||snap)cam=p;else cam.lerp(p,.06);camera.position.copy(cam);camera.lookAt(q.x+Math.sin(h)*.5,q.e/1000*X+.10,q.z+Math.cos(h)*.5)}
 function pano(){const X=U.uXEX.value,q=S.top;
  // no summit to look out from: fly round the place instead
  if(q.orb){const o=q.orb,R=o.r,a=yaw+Math.PI,y=o.e/1000*X+R*(.42+pit*.8),x=o.x+Math.sin(a)*R,z=o.z-Math.cos(a)*R;camera.position.set(x,Math.max(y,elev(x,z)*X+.06),z);camera.lookAt(o.x,o.e/1000*X,o.z);return}
  camera.position.set(q.x,Math.max(q.e/1000,elev(q.x,q.z))*X+.07,q.z);const cp=Math.cos(pit);camera.lookAt(q.x+Math.sin(yaw)*cp,camera.position.y+Math.sin(pit),q.z-Math.cos(yaw)*cp)}
 // summits in sight from the top: straight line over the relief, with the Earth's curvature and refraction
 function sights(){const q=S.top,e0=Math.max(q.e,elev(q.x,q.z)*1000)+3,o=[];for(const t of c.targets()){const dx=t.x-q.x,dz=t.z-q.z,d=Math.hypot(dx,dz);if(d<1.2||d>120)continue;const e1=t.e+15,dr=x=>x*x/(2*6371*1.15)*1000;let ok=true;const n=Math.min(700,Math.ceil(d/.08));for(let i=2;i<n-Math.max(3,.25/(d/n));i++){const u=i/n;if(elev(q.x+dx*u,q.z+dz*u)*1000-dr(d*u)>e0+(e1-dr(d)-e0)*u){ok=false;break}}if(ok)o.push({...t,d,p:V(t.x,t.e/1000*U.uXEX.value+.02,t.z)})}
  return o.sort((a,b)=>b.e/Math.sqrt(b.d)-a.e/Math.sqrt(a.d))}
 // ---------- pointer: look around ----------
 let dn=null;const cv=renderer.domElement;
 const pd=e=>{dn=[e.clientX,e.clientY,yaw,pit];cv.setPointerCapture?.(e.pointerId);S.touched=performance.now()},pm=e=>{if(!dn||!S)return;const f=S.mode==='pano'?camera.fov/cv.clientHeight*RAD:.005;yaw=dn[2]+(S.mode==='pano'?-1:-1)*(e.clientX-dn[0])*f;pit=Math.max(-.5,Math.min(.75,dn[3]+(e.clientY-dn[1])*f));S.touched=performance.now();S.dirty=3},pu=()=>{dn=null},wh=e=>{e.preventDefault();if(S.mode==='pano'){camera.fov=Math.max(18,Math.min(70,camera.fov*Math.exp(e.deltaY*.001)));camera.updateProjectionMatrix();S.dirty=3}};
 // ---------- control ----------
 function start(o){const P=o.pts;relief();U.uBnd.value.set(HW,HH);U.uXEX.value=EX();
  S={day:o.day,st:o.st,wx:null,p:P,f:P.slice(0,o.half+1),end:P[o.half].k,top:o.top,nop:o.nop,lat:o.lat,lon:o.lon,k:0,play:false,mode:'fly',dirty:4,cb:o.cb,sg:null,touched:0,save:[camera.fov,camera.near,camera.far]};
  const w=pB,mx=(w.z-w.x)*.12,mz=(w.w-w.y)*.12;U.uBxN.value.set(w.x-mx,w.y-mz,w.z+mx,w.w+mz);const cx=(w.x+w.z)/2,cz=(w.y+w.w)/2;U.uBxF.value.set(cx-38,cz-38,cx+38,cz+38);U.uShN.value=rN.texture;U.uShF.value=rF.texture;
  scene.add(sky,...cl);const seg=[];for(let i=0;i<S.f.length-1;i++){const a=S.f[i],b=S.f[i+1],n=Math.max(1,Math.ceil((b.k-a.k)/.03));for(let j=0;j<n;j++)for(const u of [j/n,(j+1)/n]){const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;seg.push(x,elev(x,z)*EX()+.006,z)}}
  for(const [col,wd,ro,xr] of [[0xffcd00,low?2.4:2.8,29,1],[0x0c2630,low?6:7,30],[0xffcd00,low?3.6:4.4,31]]){const g=new c.LineSegmentsGeometry();g.setPositions(seg);const m=lineMat(col,wd);if(xr){m.depthTest=false;m.opacity=.6} // seen faintly through the trees
   m.resolution.set(cv.clientWidth,cv.clientHeight);const l=new c.LineSegments2(g,m);l.frustumCulled=false;l.renderOrder=ro;scene.add(l);ln.push(l)}
  me=new THREE.Group();const b1=new THREE.Mesh(new THREE.SphereGeometry(.013,16,12),new THREE.MeshBasicMaterial({color:0xffffff})),b2=new THREE.Mesh(new THREE.SphereGeometry(.0095,16,12),new THREE.MeshBasicMaterial({color:0xffd21f}));b1.renderOrder=32;b2.renderOrder=33;b1.material.depthTest=b2.material.depthTest=false;b1.material.transparent=b2.material.transparent=true;me.add(b1,b2);scene.add(me);
  U.uXP.value=1;camera.fov=low?58:48;camera.near=.02;camera.far=420;camera.updateProjectionMatrix();yaw=0;pit=0;cam=null;dirS=null;
  for(const [e,f] of [['pointerdown',pd],['pointermove',pm],['pointerup',pu],['pointercancel',pu]])cv.addEventListener(e,f);cv.addEventListener('wheel',wh,{passive:false});S.clear=o.clear;seek(0)}
 function stop(){if(!S)return;U.uXP.value=0;if(S.pr)renderer.setPixelRatio(S.pr);pr=ref=0;fix=false;nf=-30;scene.remove(sky,...cl,me,...ln);for(const l of ln){l.geometry.dispose();l.material.dispose()}ln=[];[camera.fov,camera.near,camera.far]=S.save;camera.updateProjectionMatrix();for(const [e,f] of [['pointerdown',pd],['pointermove',pm],['pointerup',pu],['pointercancel',pu],['wheel',wh]])cv.removeEventListener(e,f);S=null}
 const now=()=>S.mode==='pano'?madrid(S.day,S.st+at(S.end).t+(S.dt||0)):madrid(S.day,S.st+at(S.k).t);
 function seek(k){S.k=Math.max(0,Math.min(S.end,k));if(S.mode!=='fly')mode('fly');chase(S.k,true);light(now(),true);S.dirty=4;tick(true)}
 // follow the page's scroll: the walker eases towards the point instead of jumping
 function glide(k){if(!S)return;S.to=Math.max(0,Math.min(S.end,k));S.play=false;S.dirty=Math.max(S.dirty,2)}
 function mode(m){S.mode=m;yaw=m==='pano'?S.top.look||0:0;pit=m==='pano'?-.02:0;if(m==='pano'){S.play=false;camera.fov=S.top.orb?(low?52:42):low?62:52;S.sg=S.top.orb?[]:sights();if(S.sg[0])yaw=Math.atan2(S.sg[0].x-S.top.x,-(S.sg[0].z-S.top.z))}else{camera.fov=low?58:48;cam=null}camera.updateProjectionMatrix();me.visible=m==='fly';ln.forEach(l=>l.visible=m==='fly');S.dt=0;S.dirty=4}
 let pt=0,lt=0,sl=0,nf=-30,pr=0,ref=0,fix=false;const setQ=()=>{S.pr??=renderer.getPixelRatio();renderer.setPixelRatio(pr?Math.max(.6,S.pr*(pr===1?.7:.5)):S.pr);c.resize()};
 function tick(force){const L=S.last,q=at(S.mode==='pano'?S.end:S.k),ms=now(),sh=L&&L.s.alt>.01?(S.mode==='pano'?blocked(S.top.x,S.top.z,S.top.e/1000,L.s):blocked(q.x,q.z,q.e/1000,L.s)):true,fw=fore(ms),C=cond(fw,S.mode==='pano'?S.top.e:q.e);S.cb({k:q.k,e:q.e,ms,mode:S.mode,play:S.play,alt:L?.s.alt,sun:!sh&&C.veil<.55,shade:sh,wx:fw,clear:S.clear,inside:!!C.inside,above:C.aboveLay&&!C.upL.length&&!C.wet,between:C.aboveLay&&C.upL.length>0,dull:C.veil>=.6})}
 function frame(t){if(!S)return;const raw=t-pt,dt=Math.min(.1,raw/1000);pt=t;
  // a phone that cannot keep up draws fewer pixels instead of stuttering
  if(!S.play&&!(S.to!=null&&Math.abs(S.to-S.k)>.002)){if(S.to==null){nf=-30;sl=0}}else if(raw<400&&++nf>0){sl+=raw;if(nf===40){const av=sl/nf;nf=-10;sl=0;
   if(ref&&av>ref*.85){pr--;ref=0;fix=true;setQ()} // fewer pixels did not help: the limit is elsewhere, so give the sharpness back
   else{ref=0;if(av>42&&pr<2&&!fix){ref=av;pr++;setQ()}}}}
  if(S.play&&S.mode==='fly'){S.k+=dt*S.end/S.dur;if(S.k>=S.end){S.k=S.end;S.play=false;if(S.toPano)setTimeout(()=>{if(S&&S.k===S.end){mode('pano');tick(true)}},900)}S.dirty=2}
  if(S.to!=null&&!S.play&&S.mode==='fly'){const d=S.to-S.k;if(Math.abs(d)>.002){S.k+=d*Math.min(1,dt*4.5);S.dirty=Math.max(S.dirty,3)}}
  if(S.mode==='pano'&&!dn&&t-S.touched>2500&&!c.still){yaw+=dt*.045;S.dirty=2}
  if(S.mode==='fly'&&!dn&&S.play&&t-S.touched>2500){yaw*=.97;pit*=.97}
  const lay=U.uCld.value.z>0;if(lay&&!c.still&&t-lt>60)S.dirty=Math.max(S.dirty,1);
  if(c.mesh?.(t))S.dirty=Math.max(S.dirty,2);
  if(S.dirty<=0)return;S.dirty--;if(S.mode==='fly'){chase(S.k,false);if(cam&&!S.play)S.dirty=Math.max(S.dirty,cam.distanceTo(camera.position)>.001?1:0);const q=at(S.k);me.position.set(q.x,elev(q.x,q.z)*EX()+.012,q.z);const sc=Math.max(.35,camera.position.distanceTo(me.position)*1.15);me.scale.setScalar(sc)}else pano();
  U.uTm.value=t/1000;S.last=light(now(),false);sky.position.copy(camera.position);camera.updateMatrixWorld();renderer.render(scene,camera);labels();if(t-lt>120){lt=t;tick()}}
 // ---------- names on the horizon ----------
 const LX=c.labels;let els=[];function labels(){const on=S.mode==='pano';LX.hidden=!on;if(!on)return;const W=cv.clientWidth,Hh=cv.clientHeight,use=[],v=V(),free=W>860&&document.body.classList.contains('wkl')?540:0;/* the text of the walk is on the left */if(LX.dataset.n!==S.top.n+c.lang()){LX.dataset.n=S.top.n+c.lang();LX.innerHTML=S.sg.map(t=>`<div class="pk"><b></b><i></i></div>`).join('');els=[...LX.children];els.forEach((e,i)=>{const t=S.sg[i];e.firstChild.textContent=t.n;e.firstChild.insertAdjacentHTML('beforeend',`<span>${c.fmt(t)}</span>`)})}
  const LL=S.last||{},lay=LL.lay;S.sg.forEach((t,i)=>{const e=els[i];v.copy(t.p).project(camera);let ok=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1.2;if(ok&&lay&&(LL.inside||(!LL.below&&t.e<lay[1])||(LL.roof&&t.e>LL.roof[0])))ok=false;if(ok){const x=(v.x+1)/2*W,y=(1-v.y)/2*Hh,w=e._w||(e.style.display='',e._w=e.firstChild.offsetWidth+8);let h=24,k=0,b;while((b=use.find(u=>Math.abs(u[0]-x)<(u[1]+w)/2&&Math.abs(u[2]-(y-h))<34))&&k++<9)h=Math.max(h+2,y-b[2]+35);if(b||h>170||y-h-32<56||x-w/2<free)ok=false;else{use.push([x,w,y-h]);e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;e.style.setProperty('--h',h.toFixed(0)+'px')}}e.style.display=ok?'':'none'})}
 return {start,stop,seek,glide,frame,mode:m=>{mode(m);S.last=light(now(),true);tick(true)},get on(){return !!S},get S(){return S},
  play(v,dur){S.dur=dur||S.dur||60;if(v&&S.mode==='pano')mode('fly');if(v&&S.k>=S.end-.001){S.k=0;cam=null}S.play=v;S.toPano=!S.nop;S.dirty=2;tick(true)},
  when(day,st){S.day=day;S.st=st;light(now(),true);S.last=light(now(),false);S.dirty=4;tick(true)},clear(v){S.clear=v;light(now(),true);S.last=light(now(),false);S.dirty=4;tick(true)},hour(m){S.dt=m;S.last=light(now(),true);S.dirty=3;tick(true)},
  weather(w){S.wx=w;light(now(),true);S.dirty=4;tick(true)},exposure,resize(){for(const l of ln)l.material.resolution.set(cv.clientWidth,cv.clientHeight);if(S)S.dirty=4},relief(){if(S){relief();light(now(),true);S.dirty=4}},sights}
}

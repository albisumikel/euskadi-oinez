// The view from a summit, all the way round: a picture painted beforehand from geoEuskadi's 3D mesh, with the live page drawn on top of it.
// Nothing to compute here: four pieces of a sphere on a small WebGL canvas. Names, forecast and links are text and follow the language.
const R=Math.PI/180,SKY=[[2.5,196,211,219],[7,150,186,212],[16,98,149,194],[35,52,104,160],[90,36,84,142]];
export async function open(h,F,A){
 const {L,ic,mt,num,esc,km}=A,D=await fetch(`${A.base}${F.id}.json?v=${F.k}`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
 const el=document.createElement('div');el.id='fly';el.className='ci';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',L(`Vista desde ${A.n}`,`${A.n}: ikuspegia`,`View from ${A.n}`));el.tabIndex=-1;
 const V=D.v.map(([k,d,az,e])=>({...A.peak(k),d,az,el:e})).filter(p=>p.n).sort((a,b)=>score(b)-score(a)),best=V.filter(p=>p.id).slice(0,14).sort((a,b)=>a.az-b.az);
 function score(p){return p.id?Math.max(p.el,-3)+14/Math.sqrt(Math.max(p.d,1.5)):-2+4/Math.sqrt(p.d/4)}
 el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="fl"></div>
 <div class="fh"><b>${esc(A.n)}</b><button class="ib" data-a="x" aria-label="${L('Salir','Irten','Exit')}">${ic('x',26)}</button></div>
 <div class="fb"><p class="fk"><b>${esc(A.e)}</b><span></span></p><p class="fw"></p>
  <div class="cv" role="group" aria-label="${L('Montes a la vista','Ikusten diren mendiak','Hills in sight')}">${best.map(p=>`<button data-p="${V.indexOf(p)}"><b>${esc(p.n)}</b><span>${num(p.d,0)} km</span></button>`).join('')}</div>
  <p class="fc">${L(`Día despejado, unos ${Math.round(D.h/10)*10} metros por encima de la cima. `,`Egun oskarbia, tontorretik ${Math.round(D.h/10)*10} bat metro gorago. `,`A clear day, about ${Math.round(D.h/10)*10} metres above the top. `)}© geoEuskadi, ${L('Gobierno Vasco','Eusko Jaurlaritza','Basque Government')} (CC BY 4.0), IGN</p></div>`;
 const q=s=>el.querySelector(s),cv=q('canvas'),box=q('.fl'),say=q('.fk span'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const gl=cv.getContext('webgl',{antialias:false,depth:false,alpha:false,powerPreference:'low-power'});if(!gl)throw new Error('webgl');
 // ---------- drawing ----------
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pg=gl.createProgram();
 gl.attachShader(pg,sh(gl.VERTEX_SHADER,`attribute vec2 a;uniform vec4 r;uniform vec2 uo;uniform mat3 m;uniform vec2 f;varying vec2 t;varying float e;void main(){vec2 g=mix(r.xy,r.zw,a);e=g.y;float c=cos(g.y);vec3 d=m*vec3(c*sin(g.x),sin(g.y),-c*cos(g.x));t=vec2(mix(uo.x,1.-uo.x,a.x),mix(uo.y,1.-uo.y,a.y));gl_Position=vec4(d.x*f.x,d.y*f.y,0.,d.z);}`));
 gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 t;varying float e;uniform sampler2D s;uniform float k;uniform float o;uniform vec4 c[${SKY.length}];void main(){if(k>.5){float d=e*57.29578;vec3 x=c[0].yzw;${SKY.slice(1).map((_,i)=>`x=mix(x,c[${i+1}].yzw,clamp((d-c[${i}].x)/(c[${i+1}].x-c[${i}].x),0.,1.));`).join('')}gl_FragColor=vec4(x/255.,1.);}else gl_FragColor=vec4(texture2D(s,t).rgb,o);}`));
 gl.linkProgram(pg);gl.useProgram(pg);const u=n=>gl.getUniformLocation(pg,n),U=Object.fromEntries(['r','uo','m','f','k','o','c'].map(n=>[n,u(n)]));
 const N=40,vx=[],ix=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)vx.push(i/N,j/N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vx),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);const la=gl.getAttribLocation(pg,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
 gl.uniform4fv(U.c,new Float32Array(SKY.flat()));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.05,.15,.19,1);
 const tex=(im,w,hh)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);for(const [a,b] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return {t,o:[.5/w,.5/hh]}};
 const load=async n=>{const i=new Image();i.decoding='async';i.src=`${A.base}${F.id}-${n}.webp?v=${F.k}`;await i.decode();return i};
 const fovs=()=>innerHeight>innerWidth?64:50;let yaw=D.az,pit=-5,fov=fovs(),vy=0,vp=0,to=null,shut=false,raf=0,pt=0,touched=performance.now()+800,dirty=true,base=null,T=[];
 const lim=()=>{const H=innerWidth/innerHeight;fov=Math.max(H<1?24:14,Math.min(H<1?78:66,fov));pit=Math.max(-D.bot+fov/2+1,Math.min(38,pit));yaw=(yaw%360+360)%360};
 function size(){const d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);gl.viewport(0,0,cv.width,cv.height);lim();dirty=true}
 const DIR=['el norte','el noreste','el este','el sureste','el sur','el suroeste','el oeste','el noroeste'],DEU=['iparraldera','ipar-ekialdera','ekialdera','hego-ekialdera','hegoaldera','hego-mendebaldera','mendebaldera','ipar-mendebaldera'],DEN=['north','north-east','east','south-east','south','south-west','west','north-west'];
 let dd=-1;
 function draw(){const a=yaw*R,p=pit*R,sa=Math.sin(a),ca=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p),f=1/Math.tan(fov*R/2),W=innerWidth,H=innerHeight;
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniformMatrix3fv(U.m,false,[ca,-sa*sp,sa*cp,0,cp,sp,sa,ca*sp,-ca*cp]);gl.uniform2f(U.f,f*H/W,f);
  const part=(x0,y0,x1,y1,t,k,o)=>{gl.uniform4f(U.r,x0*R,y0*R,x1*R,y1*R);gl.uniform1f(U.k,k);gl.uniform1f(U.o,o);if(t){gl.uniform2f(U.uo,...t.o);gl.bindTexture(gl.TEXTURE_2D,t.t)}gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)};
  part(0,D.top-.05,360,90,null,1,1);if(base)part(0,D.top,360,-D.bot,base,0,1);for(let i=0;i<4;i++)if(T[i]){const x=T[i];x.a=Math.min(1,x.a+.08);if(x.a<1)dirty=true;part(i*90,D.top,i*90+90,-D.bot,x,0,x.a)}
  // names
  const floor=q('.fb').offsetTop+6,use=[],pj=(az,e)=>{const b=(az-yaw)*R,c=Math.cos(e*R),x=c*Math.sin(b),y=Math.sin(e*R)*cp-c*Math.cos(b)*sp,z=c*Math.cos(b)*cp+Math.sin(e*R)*sp;return z>.05?[W/2+x/z*f*H/2,H/2-y/z*f*H/2]:null};
  for(const s of V){const c=pj(s.az,s.el);let on=false,hh=26;if(c){const [x,y]=c,w=s.w/2;if(x-w>4&&x+w<W-4&&y<floor&&y>70){on=true;for(let n=0;n<4;n++,hh+=46){const r=[x-w,y-hh-s.hh,x+w,y-hh];if(r[1]<66){on=false;break}on=!use.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]);if(on){use.push(r,[x-3,y-hh,x+3,y]);break}}}if(on){s.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;s.e.style.setProperty('--h',hh+'px')}}if(on!==s.on){s.on=on;s.e.classList.toggle('on',on);const k=s.e.querySelector('a');if(k)k.tabIndex=on?0:-1}}
  const n=Math.round(yaw/45)%8;if(n!==dd){dd=n;say.textContent=L(`Mirando hacia ${DIR[n]}`,`${DEU[n][0].toUpperCase()+DEU[n].slice(1)} begira`,`Looking ${DEN[n]}`)}}
 box.innerHTML='';for(const s of V){const e=document.createElement('div');e.className='pk';const t=`${esc(s.n)}<span>${s.e?mt(s.e)+', ':''}${num(s.d,0)} km</span>`;e.innerHTML=`<b>${s.id?`<a href="${A.url(s.id)}" data-go="${s.id}" draggable="false" tabindex="-1">${t}</a>`:t}</b><i></i>`;s.e=e;s.on=false}
 // ---------- moving ----------
 function frame(t){if(shut)return;const dt=Math.min(.05,(t-pt)/1000||0);pt=t;
  if(to){let d=((to.az-yaw)%360+540)%360-180,k=still?1:1-Math.exp(-dt*3.6);yaw+=d*k;pit+=(to.p-pit)*k;fov+=(to.f-fov)*k;if(Math.abs(d)<.05)to=null;dirty=true}
  else if(!ptr.size&&(Math.abs(vy)>.5||Math.abs(vp)>.5)){yaw+=vy*dt;pit+=vp*dt;const k=Math.exp(-dt*3.5);vy*=k;vp*=k;dirty=true}
  else if(!ptr.size&&!still&&t>touched&&!document.hidden){yaw+=dt*1.8;dirty=true}
  if(dirty){dirty=false;lim();draw()}raf=requestAnimationFrame(frame)}
 const ptr=new Map();let pin=0,mov=0,lt=0;const touch=()=>{touched=performance.now()+2e4;to=null};
 const dn=e=>{if(e.button)return;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)mov=0;vy=vp=0;touch();pin=0;lt=performance.now()};
 const mv=e=>{const o=ptr.get(e.pointerId);if(!o){/* names stand still while the pointer looks for them */touched=Math.max(touched,performance.now()+4e3);return}const dx=e.clientX-o[0],dy=e.clientY-o[1];o[0]=e.clientX;o[1]=e.clientY;mov+=Math.abs(dx)+Math.abs(dy);if(mov>6&&!el.classList.contains('dr')){el.classList.add('dr');try{el.setPointerCapture(e.pointerId)}catch(x){}}
  if(ptr.size===2){const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)fov*=pin/d;pin=d;dirty=true;return}
  const k=fov/innerHeight,n=performance.now(),s=Math.max(8,n-lt)/1000;lt=n;yaw-=dx*k/Math.max(.35,Math.cos(pit*R));pit+=dy*k;vy=vy*.6-dx*k/s*.4;vp=vp*.6+dy*k/s*.4;dirty=true};
 const up=e=>{if(!ptr.delete(e.pointerId))return;pin=0;if(performance.now()-lt>90||ptr.size)vy=vp=0;touch();setTimeout(()=>{if(!ptr.size)el.classList.remove('dr')},0)};
 el.addEventListener('pointerdown',e=>{if(!e.target.closest('.fh,button,.cv'))dn(e)});el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{if(e.target.closest('.cv')&&Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();touch();fov*=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0016);dirty=true},{passive:false});
 // ---------- in and out ----------
 const from=document.activeElement;
 function close(back=true){if(shut)return;shut=true;cancelAnimationFrame(raf);removeEventListener('popstate',pop);removeEventListener('resize',size);removeEventListener('keydown',key,true);gl.getExtension('WEBGL_lose_context')?.loseContext();el.remove();document.documentElement.classList.remove('flying');document.querySelectorAll('[data-inert]').forEach(x=>{x.inert=false;delete x.dataset.inert});if(back&&history.state?.fly)history.back();else from?.focus?.({preventScroll:true})}
 const pop=()=>close(false),leave=f=>{close(false);if(history.state?.fly){addEventListener('popstate',()=>setTimeout(f),{once:true});history.back()}else f()};
 const key=e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}else if(d){e.preventDefault();e.stopImmediatePropagation();const o=to||{az:yaw,p:pit,f:fov};touch();to={az:o.az+d[0],p:Math.max(-40,Math.min(30,o.p+d[1])),f:o.f}}else if(e.key==='+'||e.key==='-'){touch();to={az:yaw,p:pit,f:fov*(e.key==='+'?.75:1.33)}}};
 el.onclick=e=>{const g=e.target.closest('[data-go]');if(g){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(mov<=6)leave(()=>A.go(g.dataset.go));return}
  if(e.target.closest('[data-a=x]'))close();const b=e.target.closest('[data-p]');if(b){const p=V[+b.dataset.p];touch();to={az:p.az,p:p.el-4,f:Math.min(fovs(),p.d>18?34:44)*(innerHeight>innerWidth?1.15:1)}}};
 for(const x of document.body.children)if(!x.inert&&x.tagName!=='SCRIPT'){x.inert=true;x.dataset.inert=1}
 document.body.append(el);document.documentElement.classList.add('flying');history.replaceState({...history.state,y:scrollY},'');history.pushState({...history.state,fly:1},'');addEventListener('popstate',pop);addEventListener('resize',size);addEventListener('keydown',key,true);el.focus({preventScroll:true});
 for(const s of V){box.append(s.e);s.w=s.e.firstChild.offsetWidth+12;s.hh=s.e.firstChild.offsetHeight+4}
 size();raf=requestAnimationFrame(frame);
 A.wx().then(w=>{if(!shut&&w){q('.fw').innerHTML=w;dirty=true}}).catch(()=>{});
 const big=!A.small&&!F.o&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3072,s=big?'':'m',z=big?3072:2048;
 load('s').then(i=>{if(!shut){base=tex(i,i.width,i.height);dirty=true}}).catch(()=>{});
 // the side in front first
 const ord=[0,1,2,3].sort((a,b)=>Math.abs(((a*90+45-yaw)%360+540)%360-180)-Math.abs(((b*90+45-yaw)%360+540)%360-180));let bad=0;
 for(const i of ord)load(i+s).then(im=>{if(!shut){T[i]={...tex(im,z,z),a:0};dirty=true}}).catch(()=>{if(!bad++&&!shut)q('.fw').textContent=L('La vista no se ha podido cargar entera. Comprueba la conexión.','Ikuspegia ezin izan da osorik kargatu. Egiaztatu konexioa.','The view could not be fully loaded. Check your connection.')});
 return {close}}

// The flight over a route: a film worked out beforehand from geoEuskadi's 3D mesh, with the live page drawn on top of it.
// The film carries the hills and the path; names, clock, forecast and profile are text, so they follow the language and the day chosen.
export async function open(h,F,A){
 const {L,ic,km,mt,num,esc,hhmm}=A,BASE=A.base,D=await fetch(`${BASE}${h.id}.json?v=__V__`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
 const S=A.scene,pts=S.pts.slice(0,S.half+1),end=pts[pts.length-1].k,M=D.u.length-1,fps=D.fps/D.step;
 const el=document.createElement('div');el.id='fly';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',L(`Vuelo por ${h.name}`,`${h.name}: hegaldia`,`Flight over ${h.name}`));el.tabIndex=-1;
 el.innerHTML=`<video muted playsinline preload="auto"></video><div class="fl" aria-hidden="true"></div>
 <div class="fh"><b>${esc(h.name)}</b><button class="ib" data-a="x" aria-label="${L('Salir','Irten','Exit')}">${ic('x',26)}</button></div>
 <div class="fb"><p class="fk"><b></b><span></span></p><p class="fw"></p>
  <div class="fs"><button class="ib" data-a="p"></button><div class="fp"><svg preserveAspectRatio="none" viewBox="0 0 1000 100" aria-hidden="true"><path class="a"/><path class="d"/><path class="l"/></svg><i></i><input type="range" min="0" max="1000" value="0" step="1" aria-label="${L('Punto del recorrido','Ibilbideko puntua','Point on the route')}"></div></div>
  <p class="fc">${L('Día despejado. ','Egun oskarbia. ','Shown on a clear day. ')}© geoEuskadi, ${L('Gobierno Vasco','Eusko Jaurlaritza','Basque Government')} (CC BY 4.0)</p></div>
 <div class="fe" hidden><h2>${esc(S.sm?S.top.n:h.name)}</h2><p>${A.sum}</p><div><a class="cta" href="${A.dir}" target="_blank" rel="noopener">${ic('nav')}${L('Cómo llegar','Nola iritsi','Directions')}</a><button class="gh" data-a="m">${ic('gps')}${L('Mapa y GPS','Mapa eta GPSa','Map and GPS')}</button>${A.go.top?`<button class="gh" data-a="t">${ic('eye')}${L('La vista desde la cima','Tontorretik ikusten dena','The view from the top')}</button>`:`<button class="gh" data-a="3">${ic('cube')}${L('Explorar en 3D','Arakatu 3Dn','Explore in 3D')}</button>`}<button class="gh" data-a="r">${ic('play')}${L('Ver otra vez','Ikusi berriro','Watch again')}</button></div></div>`;
 const q=s=>el.querySelector(s),v=q('video'),box=q('.fl'),rg=q('input'),ck=q('.fk b'),cs=q('.fk span'),fw=q('.fw'),fe=q('.fe'),pb=q('[data-a=p]'),dn=q('.fp .d');
 // ---------- the film: upright on a phone held upright, wide elsewhere ----------
 let side='',shut=false,raf=0,wx=null,ended=false;
 const want=()=>innerHeight>innerWidth?'v':'h';
 async function source(){const s=want();if(s===side)return;side=s;const f=F[s],t=v.currentTime||0,was=v.paused&&t>0;let av=false;
  if(f.av1&&v.canPlayType('video/mp4; codecs="av01.0.08M.08"')){av=true;try{const i=await navigator.mediaCapabilities.decodingInfo({type:'file',video:{contentType:'video/mp4; codecs="av01.0.08M.08"',width:s==='h'?1920:1080,height:s==='h'?1080:1920,bitrate:4e6,framerate:30}});av=i.supported&&i.smooth&&(i.powerEfficient||!matchMedia('(pointer:coarse)').matches)}catch(e){}}
  if(shut||side!==s)return;
  // some networks in Spain cut off the films' server while there is football on: then the same film comes from the spare one
  const hs=A.spare?(window.EO.FLYX?[A.spare,A.film]:[A.film,A.spare]):[A.film],Q=(av?['av1','h264']:['h264']).flatMap(x=>hs.map(b=>[b,x]));let tm=0;
  const next=()=>{clearTimeout(tm);if(shut||side!==s)return;const c=Q.shift();if(!c)return fail();const [b,x]=c;v.poster=`${b}${h.id}-${s}0.jpg${A.ver}`;v.src=`${b}${h.id}-${s}.${x}.mp4${A.ver}`;if(t)v.currentTime=t;if(!was)v.play().catch(()=>paint());
   if(Q.length)tm=setTimeout(()=>{if(v.readyState<1)bad(b)},7000)};
  const bad=b=>{if(b===A.film&&A.spare)window.EO.FLYX=1;next()};
  v.onloadedmetadata=()=>clearTimeout(tm);v.onerror=()=>bad(v.src.startsWith(A.film)?A.film:A.spare);next();names()}
 const fail=()=>{fw.textContent=L('El vídeo no se ha podido cargar. Comprueba la conexión.','Ezin izan da bideoa kargatu. Egiaztatu konexioa.','The film could not be loaded. Check your connection.')};
 // ---------- names, pinned to the place they belong to ----------
 const way=A.way,nm=p=>p.k==='s'?{n:h.start.replace(/ \(.*/,''),c:'st'}:p.k[0]==='w'?{n:way[+p.k.slice(1)]?.[0],c:'st'}:p.k==='top'?(/–/.test(S.top.n)?null:{n:S.top.n,e:S.sm?S.top.e:0,c:'st'}):(()=>{const o=A.peak(p.k.slice(2));return o?{...o,c:'pe'}:null})();
 let P=[];
 function names(){box.innerHTML='';P=[];for(const p of D.pts){const o=nm(p);if(!o?.n||!p[side]?.length)continue;const e=document.createElement('div');e.className='pk '+o.c;e.innerHTML=`<b>${esc(o.n)}${o.e?`<span>${mt(o.e)}</span>`:''}</b><i></i>`;box.append(e);P.push({e,s:p[side],w:e.firstChild.offsetWidth+14,hh:e.firstChild.offsetHeight+6,on:false})}}
 function pins(f){const W=innerWidth,H=innerHeight,[vw,vh]=side==='v'?[1080,1920]:[1920,1080],z=Math.max(W/vw,H/vh),ox=(W-vw*z)/2,oy=(H-vh*z)/2,floor=q('.fb').offsetTop+20,use=[];
  for(const p of P){let on=false,x=0,y=0;for(const [a,l] of p.s){const n=l.length/2-1,i=f-a;if(i<0||i>n)continue;const j=Math.min(n-1,Math.floor(i)),t=n?i-j:0,g=n?j:0;x=ox+z*(l[g*2]+(n?(l[g*2+2]-l[g*2])*t:0));y=oy+z*(l[g*2+1]+(n?(l[g*2+3]-l[g*2+1])*t:0));on=i>=(a?1:0)&&i<=n-1;break}
   const up=p.hh+(p.e.classList.contains('st')?34:22),r=[x-p.w/2,y-up,x+p.w/2,y-up+p.hh];if(on&&(r[0]<6||r[2]>W-6||r[1]<64||y>floor||ended))on=false;if(on&&use.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]))on=false;if(on)use.push(r);
   if(x||y)p.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;if(on!==p.on){p.on=on;p.e.classList.toggle('on',on)}}}
 // ---------- where the walker is, at what time and in what weather ----------
 const at=k=>{let i=1;while(i<pts.length-1&&pts[i].k<k)i++;const a=pts[i-1],b=pts[i],u=b.k>a.k?Math.max(0,Math.min(1,(k-a.k)/(b.k-a.k))):0;return {k,e:a.e+(b.e-a.e)*u,t:a.t+(b.t-a.t)*u}};
 const day0=A.day0,uAt=f=>{const i=Math.max(0,Math.min(M-1,Math.floor(f)));return D.u[i]+(D.u[i+1]-D.u[i])*Math.max(0,Math.min(1,f-i))};
 let hw=-1;
 function weather(ms){if(!wx)return;let i=0;while(i<wx.t.length-1&&wx.t[i+1]<=ms+18e5)i++;if(i===hw)return;hw=i;const w=wx.h[i];if(!w||Math.abs(wx.t[i]-ms)>72e5){fw.textContent='';return}
  const snow=w.fz!=null&&S.top.e>w.fz-100,sky=w.mm>=.2?(snow?L('nieve','elurra','snow'):L('lluvia','euria','rain')):w.cc>80?L('cubierto','estalita','overcast'):w.cc>30?L('nubes y claros','hodei-tarteak','some cloud'):L('despejado','oskarbi','clear');
  fw.innerHTML=`${L('Previsto','Iragarpena','Forecast')}: <b>${sky}</b>, ${Math.round(w.tp)}°, ${L('rachas de','boladak','gusts of')} ${Math.round(w.g)} km/h`}
 let hold=false,lastK=-1;
 function paint(){const f=(v.currentTime||0)*fps,u=uAt(f),k=u*end,o=at(k),ms=day0+(S.st+o.t)*6e4,arr=u>.999;
  if(Math.abs(k-lastK)>.004||arr!==paint.arr){lastK=k;paint.arr=arr;ck.textContent=hhmm(new Date(ms));cs.textContent=arr?`${A.fin}, ${mt(S.sm&&h.type==="oab"?S.top.e:o.e).replace(" ","\u00a0")}`:`${km(k)}, ${mt(o.e)}`;const x=u*1000;if(!hold)rg.value=x;rg.setAttribute('aria-valuetext',`${km(k)}, ${mt(o.e)}`);dn.style.clipPath=`inset(0 ${(100-x/10).toFixed(2)}% 0 0)`;q('.fp i').style.left=x/10+'%';weather(ms)}
  pins(f)}
 const loop=()=>{if(shut)return;paint();if(!v.paused)raf=requestAnimationFrame(loop)};
 const btn=()=>{pb.innerHTML=ic(v.paused?'play':'pause',26);pb.setAttribute('aria-label',v.paused?L('Seguir','Jarraitu','Play'):L('Parar','Gelditu','Pause'))};
 // ---------- profile, also the way to jump along the path ----------
 {const lo=Math.min(...pts.map(p=>p.e)),hi=Math.max(lo+120,...pts.map(p=>p.e)),d=pts.map((p,i)=>(i?'L':'M')+(p.k/end*1000).toFixed(1)+' '+(92-(p.e-lo)/(hi-lo)*84).toFixed(1)).join('');q('.fp .a').setAttribute('d',d+'L1000 100L0 100Z');dn.setAttribute('d',d+'L1000 100L0 100Z');q('.fp .l').setAttribute('d',d)}
 rg.oninput=()=>{hold=true;const x=rg.value/1000;let i=0;while(i<M&&D.u[i]<x)i++;const a=D.u[Math.max(0,i-1)],b=D.u[i],f=i?i-1+(b>a?(x-a)/(b-a):1):0;done(false);v.currentTime=Math.min(v.duration||D.n/D.fps,f/fps);paint()};rg.onchange=()=>{hold=false};
 v.ontimeupdate=()=>{if(v.paused)paint()};v.onseeked=paint;v.onplay=()=>{done(false);btn();cancelAnimationFrame(raf);loop()};v.onpause=btn;v.onended=()=>done(true);v.onwaiting=()=>el.classList.add('wait');v.onplaying=v.oncanplay=()=>el.classList.remove('wait');
 function done(x){if(ended===x)return;ended=x;el.classList.toggle('end',x);fe.hidden=!x;paint();if(x)fe.querySelector('a').focus({preventScroll:true})}
 const toggle=()=>{if(ended){v.currentTime=0;v.play()}else if(v.paused)v.play().catch(()=>{});else v.pause()};
 // ---------- in and out ----------
 const from=document.activeElement,go=A.go;
 function close(back=true){if(shut)return;shut=true;cancelAnimationFrame(raf);removeEventListener('popstate',pop);removeEventListener('resize',size);removeEventListener('keydown',key,true);v.pause();v.removeAttribute('src');v.load();el.remove();document.documentElement.classList.remove('flying');document.querySelectorAll('[data-inert]').forEach(x=>{x.inert=false;delete x.dataset.inert});if(back&&history.state?.fly)history.back();else from?.focus?.({preventScroll:true})}
 const pop=()=>close(false),size=()=>{source();requestAnimationFrame(paint)};
 const leave=f=>{close(false);if(history.state?.fly){addEventListener('popstate',()=>setTimeout(f),{once:true});history.back()}else f()};
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}else if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggle()}};
 el.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='x')close();else if(a==='p'||a==='r')toggle();else if(a==='m')leave(go.map);else if(a==='3')leave(go.free);else if(a==='t')leave(go.top);else if(e.target===v||e.target===box)toggle()};
 for(const x of document.body.children)if(!x.inert&&x.tagName!=='SCRIPT'){x.inert=true;x.dataset.inert=1}
 document.body.append(el);document.documentElement.classList.add('flying');history.replaceState({...history.state,y:scrollY},'');history.pushState({...history.state,fly:1},'');addEventListener('popstate',pop);addEventListener('resize',size);addEventListener('keydown',key,true);el.focus({preventScroll:true});
 btn();el.classList.add('wait');await source();paint();A.hourly().then(w=>{wx=w;lastK=-1;if(!shut)paint()}).catch(()=>{});return {close}}

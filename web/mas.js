// What was added to each route in January 2027: parking, where to eat and sleep, ratings, and search that forgives typos.
// app.js calls mas(ctx) once and gets these pieces back.
export function mas(C){
 const {EO,H,L,esc,ic,num,km,mt,fmtDate,dirUrl,fixMail,store,keep,norm,comOf,PROV,WAY,PATHS,wall,foot,done,lang}=C,$=id=>document.getElementById(id);

 // ---------- search: other names people use, and the five hills that called the Assemblies of Bizkaia with horns ----------
 const BOC=['gorbeia','oiz','sollube','ganekogorta','kolitza'];
 const ALIAS={gorbeia:'gorbea',txindoki:'larrunarri txindoqui',anboto:'amboto',tologorri:'tologorri',saibi:'saibigain',izazpi:'izaspi',erlo:'izarraitz',aizkorri:'aitxuri aketegi aizcorri',aiako:'peñas de aya',ganekogorta:'ganecogorta',kolitza:'kolitxa colisa',udalatx:'udalaitz',ernio:'ernio',gaztelugatxe:'gastelugache doniene'};
 const HAY={},hay=h=>HAY[h.id]??=norm([h.name,h.start,...Object.values(comOf(h).n),PROV[comOf(h).p],...(h.refs||[]),...(WAY[h.id]||[]).map(w=>w[0]),ALIAS[h.id]||'',BOC.includes(h.id)?'montes bocineros deiadar mendiak':''].join(' '));
 // how many letters apart two words are; gives up early
 function apart(a,b,max){if(Math.abs(a.length-b.length)>max)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(Math.min(...r)>max)return 9;p=r}return p[b.length]<=max?p[b.length]:9}
 const SMALL=/^(de|del|la|el|los|las|y|a|en|monte|montes|pico|ruta|the)$/;
 function matchQ(h,q,near){const s=hay(h),w=norm(q).split(/[\s·–-]+/).filter(Boolean);return w.every(x=>s.includes(x)||near&&(SMALL.test(x)||x.length>3&&s.split(/[^a-z0-9]+/).some(y=>y.length>3&&apart(x,y,x.length>6?2:1)<9)))}

 // ---------- parking by the start: OpenStreetMap (data/aparca.json) and notes of our own (data/aparca_notas.json) ----------
 function parking(h){const o=EO.PARK?.[h.id],n=EO.PARKN?.[h.id];if(!o&&!n)return '';const has=o?.ll,b=[];
  if(has){if(o.fee===false)b.push(L('gratis','doakoa','free'));if(o.fee)b.push(L('de pago','ordaindu beharrekoa','paid'));if(o.s)b.push(o.s==='hard'?L('asfaltado','asfaltatua','surfaced'):L('de tierra','lurrezkoa','unsurfaced'));if(o.n)b.push(L(`${o.n} plazas`,`${o.n} plaza`,`${o.n} spaces`))}
  const d=has&&(o.d<60?L('junto a la salida','irteeraren ondoan','right by the start'):L(`a ${o.d} m de la salida`,`irteeratik ${o.d} m-ra`,`${o.d} m from the start`));
  const t=!has?L('No consta ningún aparcamiento a menos de un kilómetro. Deja el coche donde no corte el paso a vecinos ni a fincas.','Ez dago aparkalekurik jasota kilometro bat baino gutxiagora. Utzi autoa bizilagunei eta finkei bidea oztopatu gabe.','No car park on record within a kilometre. Leave the car where it does not block neighbours or field gates.')
   :(o.k==='street'?L(`Plazas en la calle ${d}`,`Kalean aparkatzeko lekua ${d}`,`Roadside spaces ${d}`):o.k==='under'?L(`Aparcamiento cubierto ${d}`,`Aparkaleku estalia ${d}`,`Covered car park ${d}`):L(`Aparcamiento ${d}`,`Aparkalekua ${d}`,`Car park ${d}`))+(o.name?` (${esc(o.name)})`:'')+(b.length?': '+b.join(', '):'')+'.'+(o.dis?' '+L(`${o.dis} plazas para personas con discapacidad.`,`Desgaitasuna duten pertsonentzako ${o.dis} plaza.`,`${o.dis} disabled spaces.`):'')+(o.more?' '+L('Hay más aparcamientos alrededor.','Inguruan aparkaleku gehiago daude.','There is more parking around.'):'');
  return `<div class="pkg"><h3>${ic('park',22)}${L('Aparcamiento','Aparkalekua','Parking')}</h3><p>${!has&&n?'':t+' '}${n?`${esc(n[lang()])}${n.u?` <a href="${esc(n.u)}" target="_blank" rel="noopener">${L('Más información','Informazio gehiago','More')}</a>`:''}`:''}</p><p class="nt">${has?`<a href="${dirUrl(o.ll,'driving')}" target="_blank" rel="noopener">${L('Ir a este aparcamiento','Joan aparkaleku honetara','Drive to this car park')}</a>. `:''}${L('Datos de OpenStreetMap.','OpenStreetMap-eko datuak.','Data from OpenStreetMap.')} <a href="${fixMail(h)}">${L('¿Ha cambiado?','Aldatu da?','Has it changed?')}</a></p></div>`}

 // ---------- where to eat and sleep: the tourism register of the Basque Government, from Open Data Euskadi (data/opendata.json) ----------
 const OK=()=>({rest:L('Restaurante','Jatetxea','Restaurant'),sidr:L('Sidrería','Sagardotegia','Cider house'),asad:L('Asador','Erretegia','Grill house'),bode:L('Bodega de vino','Ardo-upategia','Winery'),txak:L('Bodega de txakoli','Txakolindegia','Txakoli winery'),casa:L('Casa rural','Landetxea','Rural house'),agro:L('Agroturismo','Nekazaritza-turismoa','Farm stay')});
 let ODP=null;
 async function eatSleep(h){ODP=ODP||fetch('opendata.json?v=__V__').then(r=>r.json()).catch(()=>{ODP=null;return {R:{}}});const o=await ODP,e=$('eat'),l=o.R[h.of||h.id];if(!e||e.dataset.id!==h.id||!l||!(l.c||l.a))return;const K=OK(),ends=h.type==='line';
  const town=x=>{const p=x.l.split('/');return p[p.length>1&&lang()==='eu'?1:0]};
  const row=([i,d])=>{const x=o.P[i];return `<li><div><a href="https://turismoa.euskadi.eus/${esc(x.u)}" target="_blank" rel="noopener">${esc(x.n)}</a><p>${K[x.k]}, ${esc(town(x))}${x.c?`, ${L(`${x.c} plazas`,`${x.c} plaza`,`sleeps ${x.c}`)}`:''}${x.t?`. <a class="tel" href="tel:${x.t.replace(/[^+\d]/g,'')}">${esc(x.t)}</a>`:''}</p></div><a class="ds" href="https://www.google.com/maps/search/?api=1&query=${x.ll[0]},${x.ll[1]}" target="_blank" rel="noopener">${d<1?Math.max(1,Math.round(d*10))*100+' m':km(d)}</a></li>`};
  const col=(t,a)=>a?.length?`<div><h3>${t}</h3><ul class="es">${a.slice(0,3).map(row).join('')}</ul>${a.length>3?`<details><summary>${L(`Ver ${a.length-3} más`,`Ikusi beste ${a.length-3}`,`Show ${a.length-3} more`)}</summary><ul class="es">${a.slice(3).map(row).join('')}</ul></details>`:''}</div>`:'';
  e.innerHTML=`<h2>${L('Comer y dormir cerca','Inguruan jan eta lo egin','Food and a bed nearby')}</h2><div class="esc">${col(L('Comer','Jan','Eat'),l.c)}${col(L('Dormir en casa rural','Landetxean lo egin','Rural places to stay'),l.a)}</div><p class="nt">${L(`Registro de turismo de Open Data Euskadi, Gobierno Vasco (CC BY 4.0), ${fmtDate(o.upd)}. Distancia en línea recta desde la salida${ends?' o la llegada':''}. Nadie paga por salir aquí. Llama antes de ir, porque los horarios cambian.`,`Open Data Euskadiko turismo-erregistroa, Eusko Jaurlaritza (CC BY 4.0), ${fmtDate(o.upd)}. Distantzia lerro zuzenean, irteeratik${ends?' edo helmugatik':''}. Inork ez du ordaintzen hemen agertzeko. Deitu joan aurretik, ordutegiak aldatu egiten direlako.`,`Tourism register, Open Data Euskadi, Basque Government (CC BY 4.0), ${fmtDate(o.upd)}. Distance in a straight line from the start${ends?' or the finish':''}. Nobody pays to be listed. Call before you go, as opening times change.`)}</p>`}

 // ---------- ratings: one per device, no account (votos/worker.js) ----------
 const MINV=3,VT={},mine=store.get('votes',{}); // below MINV votes an average says nothing
 const DEMO=!PATHS&&!EO.VOTOS,votesOn=()=>!!EO.VOTOS||DEMO;
 const avg=id=>VT[id]&&VT[id][0]>=MINV?VT[id][1]/VT[id][0]:null;
 const fair=h=>{const v=VT[h.id];if(!v||v[0]<MINV)return -1;return (v[1]+4*3.8)/(v[0]+4)}; // a route with two fives does not beat one with forty
 const stars=id=>{const a=avg(id);return a==null?'':`<span class="ra" role="img" aria-label="${L(`${num(a)} de 5, ${VT[id][0]} votos`,`${num(a)} / 5, ${VT[id][0]} boto`,`${num(a)} out of 5, ${VT[id][0]} votes`)}">${ic('star',18)}${num(a)} <i>(${VT[id][0]})</i></span>`};
 const paint=()=>document.querySelectorAll('[data-ra]').forEach(e=>{e.innerHTML=stars(e.dataset.ra)});
 if(EO.VOTOS)fetch(EO.VOTOS.url+'v1').then(r=>r.ok?r.json():{}).then(d=>{Object.assign(VT,d);paint();const e=$('rate');if(e)rate(H.find(h=>h.id===e.dataset.id))}).catch(()=>{});
 const LV=()=>[L('Mala','Txarra','Poor'),L('Regular','Erdipurdikoa','So-so'),L('Bien','Ondo','Good'),L('Muy bien','Oso ondo','Very good'),L('De las mejores','Onenetakoa','One of the best')];
 let pend=null;   // the vote on its way: its stars stay lit until the answer comes
 function rate(h,msg=''){const e=$('rate');if(!e||!h||e.dataset.id!==h.id)return;const pn=()=>pend?.id===h.id?pend.n:0,m=pn()||mine[h.id]||0,v=VT[h.id],a=avg(h.id),foc=e.querySelector('.vst')?.contains(document.activeElement);
  e.innerHTML=`<div><h2>${L('¿La has hecho? Valórala','Egin duzu? Baloratu','Walked it? Rate it')}</h2><div class="vst" role="radiogroup" aria-label="${L('De una a cinco estrellas','Izar batetik bostera','One to five stars')}">${LV().map((n,i)=>`<button role="radio" aria-checked="${m===i+1}" class="${i<m?'on':''}" aria-label="${i+1}, ${n}">${ic('star',34)}</button>`).join('')}</div><p id="rlv" aria-hidden="true">${m?LV()[m-1]:''}</p><p class="nt" id="rms" role="status">${msg||(wq[h.id]?WAIT():m?L('Puedes cambiarla cuando quieras.','Nahi duzunean alda dezakezu.','You can change it whenever you like.'):L('Sin registro. Un voto por dispositivo.','Izen-ematerik gabe. Boto bat gailuko.','No sign-up. One vote per device.'))}${DEMO?' '+L('Es la versión de prueba: el voto no se envía.','Probako bertsioa da: botoa ez da bidaltzen.','This is the test version: the vote is not sent.'):''}</p></div>
  <div class="rsum">${a!=null?`<b>${num(a)}</b><span>${L('de 5','/ 5','out of 5')}, ${L(`${v[0]} votos`,`${v[0]} boto`,`${v[0]} votes`)}</span>`:`<span>${v?.[0]?L(`${v[0]===1?'1 voto':v[0]+' votos'} por ahora. La nota sale a partir de ${MINV}.`,`Oraingoz ${v[0]} boto. Nota ${MINV} bototik aurrera agertzen da.`,`${v[0]===1?'1 vote':v[0]+' votes'} so far. The score shows from ${MINV}.`):L('Nadie la ha valorado todavía.','Inork ez du oraindik baloratu.','Nobody has rated it yet.')}</span>`}</div>`;
  // the whole row listens, so there are no gaps between stars; the word below has its own line, always there, so nothing moves
  const g=e.querySelector('.vst'),B=[...g.children];let sh=m;
  const show=n=>{if(n===sh)return;sh=n;B.forEach((b,i)=>b.classList.toggle('on',i<n));$('rlv').textContent=n?LV()[n-1]:''},rest=()=>show(pn()||mine[h.id]||0);
  const at=x=>{const q=g.getBoundingClientRect();return Math.max(1,Math.min(5,Math.ceil((x.clientX-q.left)/q.width*5)))};
  g.onpointermove=x=>{if(x.pointerType==='mouse'&&!pn())show(at(x))};g.onpointerleave=rest;
  B.forEach((b,i)=>{b.tabIndex=(m?i===m-1:i===0)?0:-1;b.onclick=()=>vote(h,i+1);b.onfocus=()=>{if(b.matches(':focus-visible')&&!pn())show(i+1)};b.onblur=rest;
   b.onkeydown=x=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[x.key];if(d){x.preventDefault();x.stopPropagation();B[Math.max(0,Math.min(4,i+d))].focus()}}});
  if(!e.seen){e.seen=1;RIO?.observe(e)}
  if(foc)B[Math.max(0,m-1)].focus({preventScroll:true})}
 // A vote needs a pass from our own server, asked for when the stars come near: by the time somebody votes it is ready,
 // and the vote is one short request. The stars answer at once; if the server says no, they go back and say why
 let PASS=null;const AGE=1700,pass=()=>PASS&&Date.now()-PASS.at<4*3600e3?PASS.p:(PASS={at:Date.now(),p:fetch(EO.VOTOS.url+'v1/pase',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{if(PASS)PASS.at=Date.now();return j.k}).catch(e=>{PASS=null;throw e})}).p;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function send(id,n){let d=store.get('dev','');if(!d){d=crypto.randomUUID();store.set('dev',d)}
  for(let go=0;;go++){const k=await pass(),left=AGE-(Date.now()-(PASS?.at||0));if(left>0)await wait(left);
   const r=await fetch(EO.VOTOS.url+'v1/'+id,{method:'POST',credentials:'include',signal:AbortSignal.timeout?.(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify({s:n,d,k})}),j=await r.json();
   if(r.ok)return j;if(j.e==='pase'&&!go){PASS=null;continue}throw Object.assign(new Error(j.e),{e:j.e})}}
 // a vote that cannot leave (no signal, or a network that cuts off the server while there is football on) waits here and goes by itself later
 let wq=store.get('vq',{}),fl=false;const wsave=()=>store.set('vq',wq);
 async function flush(){if(fl||busy||DEMO||!EO.VOTOS||!Object.keys(wq).length)return;fl=true;
  try{for(const [id,n] of Object.entries(wq)){let r=null;try{r=await send(id,n)}catch(e){if(!e.e||e.e==='many'||e.e==='fail'||e.e==='pase')break}
   if(wq[id]===n){delete wq[id];wsave()}if(r)VT[id]=[r.n,r.sum];else{delete mine[id];store.set('votes',mine)}
   const e=$('rate');if(e?.dataset.id===id)rate(H.find(h=>h.id===id),r?say(true):'')}paint()}finally{fl=false}}
 addEventListener('online',flush);document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});setTimeout(flush,4000);setInterval(flush,5*60e3);
 let busy=false,next=null;const WAIT=()=>L('Gracias. Tu voto está guardado y se enviará solo en cuanto haya conexión.','Eskerrik asko. Zure botoa gordeta dago eta bere kabuz bidaliko da konexioa dagoenean.','Thanks. Your vote is saved and will be sent by itself once there is a connection.');
 const say=first=>first?L('Gracias, ya cuenta.','Eskerrik asko, kontuan hartu da.','Thanks, it counts.'):L('Cambiada.','Aldatuta.','Changed.');
 async function vote(h,n){
  if(busy){if(pend?.id===h.id){pend.n=n;next=n;rate(h,L('Enviando…','Bidaltzen…','Sending…'))}return}
  const first=!mine[h.id],ok=r=>{delete wq[h.id];wsave();mine[h.id]=n;store.set('votes',mine);VT[h.id]=[r.n,r.sum];keep()};
  if(DEMO){const v=VT[h.id]||[0,0],b=mine[h.id]||0;ok({n:v[0]+(b&&v[0]?0:1),sum:v[1]-(v[0]?b:0)+n});rate(h,say(first));paint();return}
  busy=true;next=null;pend={id:h.id,n};rate(h,L('Gracias. Enviando…','Eskerrik asko. Bidaltzen…','Thanks. Sending…'));let msg;
  try{ok(await send(h.id,n));msg=say(first)}
  catch(e){next=null;msg=e.e==='many'?L('Hoy ya han llegado muchos votos desde esta conexión. Prueba mañana.','Gaur boto asko iritsi dira konexio honetatik. Saiatu bihar.','Too many votes from this connection today. Try again tomorrow.')
   :e.e==='robot'?L('Desde esta conexión no se puede votar. Si usas una VPN, desactívala un momento.','Konexio honetatik ezin da bozkatu. VPN bat erabiltzen baduzu, desaktibatu une batez.','This connection cannot vote. If you use a VPN, turn it off for a moment.')
   :(mine[h.id]=n,store.set('votes',mine),wq[h.id]=n,wsave(),keep(),WAIT())}
  busy=false;pend=null;const m=next;next=null;if(m&&m!==n)return vote(h,m);rate(h,msg);paint()}
 // asks for the pass shortly before the stars are on screen
 const RIO='IntersectionObserver'in window?new IntersectionObserver(l=>{if(l.some(x=>x.isIntersecting)&&EO.VOTOS)pass().catch(()=>{})},{rootMargin:'700px'}):null;

 // ---------- Euskalmet's official warnings for the area of a route (EO.AV), read every half hour by a job of our own ----------
 const AVC={1:['Aviso amarillo','Abisu horia','Yellow warning'],2:['Alerta naranja','Alerta laranja','Orange warning'],3:['Alarma roja','Alarma gorria','Red warning']},AVK=EO.AV?Object.keys(EO.AV.Z):[],AVW='https://www.euskalmet.euskadi.eus/';
 let AVP=null;const ymd=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(d),avs=()=>AVP=AVP||fetch(EO.AV.u,{cache:'no-cache',signal:AbortSignal.timeout?.(9000)}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{if(Date.now()/1e3-j.t>5*3600)throw new Error('old');return j}).catch(()=>{AVP=null;return null});
 async function alerts(h){const e=$('al');if(!EO.AV||!e)return;const zs=[...(EO.AV.R[h.id]||'')].map(i=>AVK[i]),nm=z=>L(...EO.AV.Z[z]),td=ymd(new Date()),tm=ymd(new Date(Date.now()+864e5)),link=t=>`<a href="${AVW}" target="_blank" rel="noopener">${t}</a>`;if(!zs.length)return;
  const ex=!EO.AV.u,j=ex?{t:Date.now()/1e3,z:{[zs[0]]:[[td,1,'','Ejemplo: viento fuerte en zonas expuestas, con rachas de 90 km/h.','Adibidea: haize bortitza leku irekietan, 90 km/h-ko boladekin.']]}}:await avs();if($('al')!==e)return;
  if(!j||zs.some(z=>!j.z[z])){e.innerHTML=`<p class="nt">${L('No se han podido leer los avisos oficiales de Euskalmet.','Ezin izan dira Euskalmeten abisu ofizialak irakurri.','Euskalmet’s official warnings could not be read.')} ${link(L('Míralos en su web','Ikusi haien webgunean','See them on its website'))}.</p>`;return}
  const G=new Map();for(const z of zs)for(const a of j.z[z])if(a[0]>=td){const k=a.slice(0,4).join('|');(G.get(k)||G.set(k,{a,z:[]}).get(k)).z.push(z)}
  const l=[...G.values()].sort((x,y)=>x.a[0].localeCompare(y.a[0])||y.a[1]-x.a[1]),day=d=>d===td?L('hoy','gaur','today'):d===tm?L('mañana','bihar','tomorrow'):lang()==='eu'?fmtDate(d):new Date(d+'T12:00').toLocaleDateString(lang()==='en'?'en-GB':'es-ES',{weekday:'long',day:'numeric',month:'long'}),lg=lang();
  const at=new Date(j.t*1e3).toLocaleTimeString(lg==='en'?'en-GB':'es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'}),src=`${ex?L('Ejemplo de la vista previa. ','Aurrebistako adibidea. ','Example for the preview. '):''}${L(`Avisos oficiales de ${link('Euskalmet')}, leídos a las ${at}.`,`${link('Euskalmet')}en abisu ofizialak, ${at}(e)an irakurriak.`,`Official warnings from ${link('Euskalmet')}, read at ${at}.`)}`;
  e.innerHTML=l.length?l.map(({a,z})=>{const t=lg==='eu'&&a[4]||a[3];return `<div class="av av${a[1]}">${ic('warn',26)}<div><b>${L(...AVC[a[1]])}, ${day(a[0])}</b>${t?`<p${lg==='eu'&&a[4]?'':' lang="es"'}>${esc(t)}</p>`:''}<span>${z.map(nm).join(', ')}</span></div></div>`}).join('')+`<p class="nt">${src}</p>`
   :`<p class="nt">${L(`Euskalmet no tiene avisos para esta zona (${zs.map(nm).join(', ')}).`,`Euskalmetek ez du abisurik eremu honetarako (${zs.map(nm).join(', ')}).`,`Euskalmet has no warnings for this area (${zs.map(nm).join(', ')}).`)} ${src}</p>`}

 // ---------- the five hills ----------
 const bocT=()=>L('Los montes bocineros','Deiadar-mendiak','The horn-blowing hills');
 function renderBoc(){const v=$('view'),l=BOC.map(id=>H.find(h=>h.id===id)).filter(Boolean),n=l.filter(h=>done()[h.id]).length;v.className='lst';
  v.innerHTML=`<div class="hd"><h1>${bocT()}</h1><p class="sub">${L('Cinco cimas de Bizkaia desde las que, según la tradición, se llamaba a las Juntas Generales con cuernos y hogueras. Cada una era de una merindad distinta.','Bizkaiko bost gailur: tradizioaren arabera, adarrak joz eta suak piztuz handik deitzen zen Batzar Nagusietara. Bakoitza merindade batekoa zen.','Five summits of Bizkaia from which, by tradition, horns and bonfires called people to the General Assemblies. Each one belonged to a different district.')}</p><p class="sub">${km(l.reduce((a,h)=>a+h.km,0))}, +${mt(l.reduce((a,h)=>a+h.gain,0))} ${L('entre las cinco','bosten artean','for the five of them')}. ${L(`Llevas ${n} de 5.`,`5etik ${n} egin dituzu.`,`You have done ${n} of 5.`)}</p></div><ul class="wall">${wall(l)}</ul><p class="nt">${L('Su historia, en','Haien historia:','Their history, at')} <a href="https://www.bizkaiatalent.eus/pais-vasco-te-espera/senas-de-identidad/montes-bocineros-llamada" target="_blank" rel="noopener">Bizkaia Talent</a>.</p>${foot()}`}

 const rated=()=>Object.values(VT).some(v=>v[0]>=MINV);
 return {alerts,matchQ,parking,eatSleep,rate,stars,fair,rated,votesOn,renderBoc,bocT,BOC}
}

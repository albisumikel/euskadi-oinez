// The stage: sky, the name of the hill, the hill itself in front of the letters, and the route drawn on it.
// The pictures in mt/ are portraits computed from the IGN relief and aerial photo; their sky is transparent, so the page's own sky,
// tinted by the forecast, shows through and the name can stand behind the ridge.
const W=[2240,1260],T=[1080,1920];
const SKY={clear:['#1a4a7c','#3a7db0','#8db6c6','#e8cfb0','#f3dfc6'],eve:['#173763','#46659a','#a78fa6','#efa87c','#f8d0a4'],part:['#2a597f','#5688a8','#a0bac4','#d9d2c6','#e8e0d4'],cloud:['#465b69','#697e8a','#93a2a9','#b9c1c2','#ccd0ce'],rain:['#2b3b46','#465863','#677882','#89969b','#a0a9ab'],fog:['#586b74','#7f9097','#abb6b9','#ccd2d2','#d8dcdb'],snow:['#556d81','#7b92a2','#abbac4','#d3dadf','#e5e9eb'],storm:['#202d38','#3a4a56','#5d6c75','#858e90','#a3a7a3']};
const GR={clear:'none',eve:'none',part:'saturate(.94) brightness(.97)',cloud:'saturate(.74) brightness(.84)',rain:'saturate(.62) brightness(.78)',fog:'saturate(.6) brightness(.95) contrast(.82)',snow:'saturate(.5) brightness(1.06)',storm:'saturate(.52) brightness(.7)'};
export const skyKey=(code,az)=>code==null||code<=1?(az>200?'eve':'clear'):code===2?'part':code===3?'cloud':code<=48?'fog':code<=67?'rain':code<=77?'snow':code<=82?'rain':code<=86?'snow':'storm';
const el=(c,p)=>{const e=document.createElement('div');e.className=c;p?.append(e);return e};
// a route that has no portrait yet still gets its sky and its name
const FLAT={r:Array(97).fill(560),h:.56,top:[.5,.5]},NONE={w:FLAT,t:FLAT};
const NS='http://www.w3.org/2000/svg';

export function createStage(root,MT,still){
 root.innerHTML='';const skies=[el('sky',root),el('sky',root)];let sk=0,skn='';
 const mz=el('mz',root);mz.textContent='';
 const pool=[0,1,2].map(()=>{const e=el('ly',root),n=el('nm',e),p=el('pic',e),im=new Image(),sv=document.createElementNS(NS,'svg');im.alt='';im.decoding='async';p.append(im);p.append(sv);return {e,n,p,im,sv,id:null,i:-9}});
 let vw=0,vh=0,items=[],pos=0,head=70,foot=0;const TR=new Map();
 const track=pid=>{if(!TR.has(pid))TR.set(pid,fetch(`mt/${pid}.json?v=__V__`).then(r=>r.ok?r.json():null).catch(()=>null));return TR.get(pid)};
 const tall=()=>vw/vh<.82;
 // ---------- the name: every line fills the width; the letters widen or narrow so the block fits over the ridge ----------
 function splits(nm){const w=nm.replace(/ · /g,' ').replace(/–/g,'– ').split(' '),o=[[w.join(' ').replace('– ','–')]];if(w.length>1){const J=a=>a.join(' ').replace('– ','–');for(let i=1;i<w.length;i++){if(/^(de|del|la|el|y|eta)$/i.test(w[i-1])&&w.length>2&&i===1)continue;o.push([J(w.slice(0,i)),J(w.slice(i))]);if(tall())for(let k=i+1;k<w.length;k++)o.push([J(w.slice(0,i)),J(w.slice(i,k)),J(w.slice(k))])}}return o}
 const mW=new Map();const width=(t,s)=>{const k=t+s;if(!mW.has(k)){mz.style.fontStretch=s+'%';mz.textContent=t;mW.set(k,mz.getBoundingClientRect().width/200)}return mW.get(k)};
 function geo(m){const tl=tall(),[iw,ih]=tl?T:W,g=m[tl?'t':'w'],s=Math.max(vw/iw,(vh+2)/ih),pw=iw*s,ph=ih*s;let x=vw/2-g.top[0]*pw;x=Math.min(0,Math.max(vw-pw,x));const y=(vh-ph)*(tl?.5:.42);return {tl,g,pw,ph,x,y,s}}
 const ridge=(G,px)=>{const u=(px-G.x)/G.pw*96,i=Math.max(0,Math.min(95,Math.floor(u))),f=Math.max(0,Math.min(1,u-i)),r=G.g.r;return G.y+(r[i]*(1-f)+r[i+1]*f)/1000*G.ph};
 const CAP=.695,GAP=.15,BL=.335; // capital height, space between lines, baseline below the middle of a zero-height line
 function place(l){const it=l.it,m=MT[it.pid]||NONE;l.e.hidden=false;l.p.hidden=m===NONE;const G=geo(m),mg=vw*(G.tl?.045:.03),bw=vw-mg*2;
  const col=[...Array(48)].map((_,i)=>ridge(G,mg+bw*(i+.5)/48)),lo=[...col].sort((a,b)=>a-b);
  // how far down the last line can go: about a fifth of the letters hidden by the hill, never more than half at any point
  const base=(cap,n)=>{let b=lo[0]+cap*.08;const mean=n>1?.10:.19,most=n>1?.34:.48;for(let y=b;y<vh*.8;y+=4){let c=0;for(const r of col)c+=Math.max(0,y-r);if(c/48/cap>mean||(y-lo[4])/cap>most)break;b=y}return b};
  const tot=z=>z.reduce((a,q,i)=>a+q*CAP+(i?q*GAP:q*.055),0),room=vh*(G.tl?.05:.05);let best=null;
  for(const ls of splits(it.name)){const block=st=>ls.map(t=>Math.min(vh*.62,bw/(width(t,62)+(width(t,125)-width(t,62))*(st-62)/63))),need=z=>head+tot(z)-base(z[z.length-1]*CAP,z.length);
   let st=62,z=block(62);if(need(z)>room){let a=62,b=125;for(let k=0;k<9;k++){const q=(a+b)/2;need(block(q))<=room?b=q:a=q}st=b;z=block(b);let k=1;const z0=z;while(need(z)>room&&k>.2){k-=.03;z=z0.map(q=>q*k)}}
   // the split whose letters cover most of the sky wins
   const area=z.reduce((a,q,i)=>a+q*CAP*Math.min(bw,q*(width(ls[i],62)+(width(ls[i],125)-width(ls[i],62))*(st-62)/63)),0)*(1-.07*(ls.length-1));if(!best||area>best.area)best={area,ls,z,st,dy:need(z)}}
  const {ls,z,st}=best,dy=Math.max(-vh*(G.tl?.13:.07),Math.min(room,best.dy+vh*(G.tl?.035:.02)));
  let y=base(z[z.length-1]*CAP,z.length)+dy-tot(z);
  l.n.innerHTML='';ls.forEach((t,i)=>{const q=z[i],d=el('',l.n);y+=q*(i?GAP:.055)+q*CAP;d.textContent=t;d.style.cssText=`font-size:${q.toFixed(1)}px;font-stretch:${st.toFixed(1)}%;top:${(y-q*BL).toFixed(1)}px`});
  l.p.style.cssText+=`;width:${G.pw}px;height:${G.ph}px;left:${G.x}px;top:${G.y+dy}px`;l.hy=(G.y+dy+G.g.h*G.ph);l.G=G;
  if(m===NONE)return;
  const src=`mt/${it.pid}${G.tl?'.t':''}.avif`;if(l.src!==src){l.src=src;l.im.style.opacity='';const f=new Image();if(!G.tl&&l.im.dataset.p!==it.pid)l.im.src=`mt/${it.pid}.s.avif`;l.im.dataset.p=it.pid;f.src=src;f.decode().then(()=>{if(l.src===src){l.im.src=src;l.e.classList.add('rd')}}).catch(()=>{if(l.src===src)l.e.classList.add('rd')})}
  line(l,G)}
 function line(l,G){const it=l.it,key=it.id+(G.tl?'t':'w');if(l.lk===key)return;l.lk=key;const sv=l.sv;sv.k=key;sv.innerHTML='';const [iw,ih]=G.tl?T:W;sv.setAttribute('viewBox',`0 0 1000 ${(ih/iw*1000).toFixed(1)}`);
  track(it.pid).then(j=>{if(sv.k!==key||!j)return;const s=j[G.tl?'t':'w'].tr[it.id];if(!s)return;const D=p=>{let d='';for(let i=0;i<p.length;i+=2)d+=(i?'L':'M')+p[i]+' '+p[i+1];return d};
   const vis=s.filter(x=>x[0]),hid=s.filter(x=>!x[0]),k=G.tl?1.9:1;sv.style.setProperty('--w',k);
   sv.innerHTML=hid.map(x=>`<path class="hd" d="${D(x[1])}"/>`).join('')+vis.map(x=>`<path class="sh" pathLength="1" d="${D(x[1])}"/>`).join('')+vis.map(x=>`<path class="yl" pathLength="1" d="${D(x[1])}"/>`).join('');
   const n=vis.length;let a=0;const tt=vis.reduce((q,x)=>q+x[1].length,0);sv.querySelectorAll('.yl').forEach((p,i)=>{const d=vis[i][1].length/tt*1.5;p.style.setProperty('--d',d+'s');p.style.setProperty('--a',(a+.35)+'s');sv.querySelectorAll('.sh')[i].style.cssText=`--d:${d}s;--a:${a+.35}s`;a+=d});if(Math.abs((pool.find(x=>x.sv===sv)?.i??-9)-pos)<.5)sv.classList.add('go')})}
 // ---------- sky ----------
 function sky(it,hy){const k=it?.sky||'clear',key=k+Math.round(hy/8);if(key===skn)return;skn=key;const s=SKY[k],o=skies[sk^=1],p=skies[sk^1];const y=q=>(q*hy).toFixed(0)+'px';o.style.background=`linear-gradient(${s[0]} 0,${s[1]} ${y(.42)},${s[2]} ${y(.72)},${s[3]} ${y(.94)},${s[4]} ${y(1.1)},${s[4]} 68%,#0c2630 94%)`;o.dataset.k=k;o.classList.add('on');p.classList.remove('on')}
 // ---------- scroll position -> layers ----------
 function paint(){const c=Math.round(pos);for(const i of [c-1,c,c+1]){const l=pool[((i%3)+3)%3];if(l.i!==i||l.it!==items[i]){l.i=i;l.it=items[i];l.lk='';l.e.classList.remove('rd');l.sv.classList.remove('go');l.sv.innerHTML='';l.sv.k='';if(l.it)place(l);else l.e.hidden=true}}
  for(const l of pool){if(!l.it||l.e.hidden)continue;const d=l.i-pos,a=Math.abs(d);l.e.style.zIndex=l.i-c+3;l.e.style.visibility=a>=1?'hidden':'';l.p.style.filter=GR[l.it.sky]||'none';
   if(still){l.e.style.opacity=a<.5?1:0;continue}
   if(d>=0){l.p.style.transform=`translate3d(0,${(d*vh).toFixed(1)}px,0)`;l.n.style.transform=`translate3d(0,${(d*vh*.42).toFixed(1)}px,0)`;l.n.style.opacity=Math.max(0,1-d*1.7);l.e.style.opacity=1}
   else{l.p.style.transform=`translate3d(0,${(d*vh*.16).toFixed(1)}px,0) scale(${(1-d*.06).toFixed(4)})`;l.n.style.transform=`translate3d(0,${(d*vh*.5).toFixed(1)}px,0)`;l.n.style.opacity=Math.max(0,1+d*2.2);l.e.style.opacity=Math.max(0,Math.min(1,1.25+d*1.5))}
   if(a<.5)l.sv.classList.add('go')}
  const l=pool[((c%3)+3)%3];if(l.it&&!l.e.hidden){sky(l.it,l.hy||vh*.5)}}
 function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;vw=w;vh=h;for(const l of pool)if(l.it){l.lk='';place(l)}skn='';paint()}
 root.classList.add('in0');setTimeout(()=>root.classList.remove('in0'),2600);
 if(!still&&matchMedia('(hover:hover) and (pointer:fine)').matches){let q=0,t=0,r=0;const st=()=>{q+=(t-q)*.07;root.style.setProperty('--px',q.toFixed(3));r=Math.abs(t-q)>.004?requestAnimationFrame(st):0};addEventListener('pointermove',e=>{if(root.classList.contains('off')||!root.clientWidth)return;t=e.clientX/innerWidth*2-1;if(!r)r=requestAnimationFrame(st)},{passive:true})}
 new ResizeObserver(()=>{if(root.clientWidth!==vw||Math.abs(root.clientHeight-vh)>90)resize()}).observe(root);
 document.fonts?.load('800 40px Archivo').then(()=>{mW.clear();resize()});
 return {set(a,p=0){const cur=pool.find(l=>l.it&&Math.abs(l.i-pos)<.5)?.it;items=a;pos=p;root.style.setProperty('--u',0);root.classList.remove('off');
   // keep the hill on screen in its layer when the list around it changes
   if(cur&&a[p]&&cur.id===a[p].id){const l=pool.find(x=>x.it===cur),t=pool[((p%3)+3)%3];if(l!==t){[l.e,t.e]=[t.e,l.e];for(const k of ['n','p','im','sv','src','lk','hy','G'])[l[k],t[k]]=[t[k],l[k]]}t.i=p;t.it=a[p]}
   if(!vw)resize();paint()},
  at(p){pos=p;paint()},head(h){if(h!==head){head=h;resize()}},resize,
  // page scrolled below the hill: it sinks a little and the name goes up
  lift(y){const u=Math.min(1,Math.max(0,y/vh));root.style.setProperty('--u',u.toFixed(3));root.classList.toggle('off',u>=1)}}}

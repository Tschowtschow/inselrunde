/* Bedienung der Menüs und Karten mit Tasten, Mausrad und Fingern. Was eine Taste im Menü tut, steht am Knopf selbst (data-taste), sie drückt nur diesen Knopf.
     self.kartenzoom(svg,o)  macht aus einem SVG eine Karte zum Zoomen und Ziehen: Mausrad, zwei Finger, Doppelklick, Knöpfe, Plus, Minus, 0 und Pfeiltasten
       o.grenze()      größter Ausschnitt {x,y,w,h} in Einheiten der Karte
       o.eng           kleinste Breite des Ausschnitts
       o.sicht(v)      nach jeder Änderung des Ausschnitts
       o.tippen(e)     Klick oder Tipp, der kein Ziehen war
       o.rollt         Karte steht auf einer Seite, die selbst scrollt: Ein Finger und das Rad nach unten scrollen dann weiter die Seite, solange nicht hineingezoomt ist
       o.knoepfe       weitere Knöpfe [Zeichen, Beschriftung, Funktion]
       liefert {zeige(box,weich), mal(faktor), passe(), ganz(), sicht}
     self.bedienung({oben,hilfe})  hört auf Tasten und Wischgesten. oben() ist das oberste offene Fenster, hilfe() zeigt die Liste der Tasten */
(()=>{
const klemm=(v,a,b)=>Math.min(b,Math.max(a,v)),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
let gerollt=-1e4;document.addEventListener('scroll',()=>{gerollt=performance.now()},{capture:true,passive:true});

/* ================= Karten ================= */
self.kartenzoom=(svg,{grenze,eng=1000,sicht,tippen,rollt=false,knoepfe=[]})=>{
 let v=null,z=null,grund=null,lauf=0,alt=0; // v: gerade zu sehen, z: dahin gleitet die Karte, grund: Ausschnitt von zeige()
 const mass=()=>{const b=svg.getBoundingClientRect();return b.width&&b.height?b:null};
 const rahmen=(q,b)=>{const a=b.width/b.height,w=Math.max(q.w,q.h*a),h=w/a;return{x:q.x+(q.w-w)/2,y:q.y+(q.h-h)/2,w,h}}; // ganz zu sehen, im Seitenverhältnis der Karte
 const breite=(w,b)=>klemm(w,eng,Math.max(eng,rahmen(grenze(),b).w));
 const halte=(q,b)=>{const g=grenze(),w=breite(q.w,b),h=w*b.height/b.width,an=(p,l,a,n)=>l>=n?a+(n-l)/2:klemm(p,a,a+n-l);return{x:an(q.x,w,g.x,g.w),y:an(q.y,h,g.y,g.h),w,h}};
 const amGrund=()=>!z||!grund||z.w>=grund.w*.99;
 const male=()=>{svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].map(n=>n.toFixed(1)).join(' '));svg.style.touchAction=rollt&&amGrund()?'pan-y':'none';sicht?.(v)};
 const schritt=t=>{lauf=0;const k=1-Math.exp(-Math.min(200,t-alt)/70);alt=t;const nah=['x','y','w'].every(n=>Math.abs(z[n]-v[n])<z.w*.001);
  if(nah)v={...z};else for(const n of['x','y','w','h'])v[n]+=(z[n]-v[n])*k;male();if(!nah&&svg.isConnected)lauf=requestAnimationFrame(schritt)};
 const setz=(q,weich)=>{const b=mass();if(!b)return;z=halte(q,b);if(weich&&v&&!ruhig.matches){if(!lauf){alt=performance.now();lauf=requestAnimationFrame(schritt)}return}
  cancelAnimationFrame(lauf);lauf=0;v={...z};male()};
 const um=(x,y,f,weich)=>{const b=mass();if(!b||!z)return;const w=breite(z.w/f,b),h=w*b.height/b.width;setz({x:z.x+(x-b.left)/b.width*(z.w-w),y:z.y+(y-b.top)/b.height*(z.h-h),w,h},weich)}; // der Punkt unter dem Zeiger bleibt, wo er ist
 const mal=f=>{const b=mass();if(b)um(b.left+b.width/2,b.top+b.height/2,f,true)};
 const zeige=(box,weich)=>{const b=mass();if(!b)return;grund=rahmen(box,b);setz(grund,weich)},ganz=()=>grund&&setz(grund,true);
 const passe=()=>{if(z)setz(z)};new ResizeObserver(passe).observe(svg);

 svg.addEventListener('wheel',e=>{if(!z)return;if(rollt&&!e.ctrlKey&&(e.deltaY>0&&amGrund()||performance.now()-gerollt<350))return;
  e.preventDefault();um(e.clientX,e.clientY,Math.exp(-klemm(e.deltaY*[1,33,400][e.deltaMode],-700,700)*(e.ctrlKey?.01:.0028)),true)},{passive:false}); // ctrlKey: zwei Finger auf dem Touchpad

 const F=new Map();let start=null,gezogen=false,tempo=null,tipp=null;
 svg.addEventListener('pointerdown',e=>{if(!z||e.pointerType==='mouse'&&e.button)return;if(!F.size){start=[e.clientX,e.clientY];gezogen=false;tempo=null;if(lauf)setz(v)}else gezogen=true;
  F.set(e.pointerId,[e.clientX,e.clientY]);try{svg.setPointerCapture(e.pointerId)}catch{}});
 svg.addEventListener('pointermove',e=>{const p=F.get(e.pointerId),b=p&&mass();if(!b)return;const n=[e.clientX,e.clientY];
  if(F.size===1){
   if(!gezogen){if(Math.hypot(n[0]-start[0],n[1]-start[1])<(e.pointerType==='mouse'?5:9)||rollt&&e.pointerType==='touch'&&amGrund())return;gezogen=true;svg.classList.add('zieht')}
   const u=z.w/b.width,t=performance.now();tempo={x:(n[0]-p[0])/Math.max(1,t-(tempo?.t||t-16)),y:(n[1]-p[1])/Math.max(1,t-(tempo?.t||t-16)),t};setz({...z,x:z.x-(n[0]-p[0])*u,y:z.y-(n[1]-p[1])*u})}
  else if(F.size===2){const o=[...F].find(([i])=>i!==e.pointerId)[1],weg=(a,c)=>Math.max(12,Math.hypot(a[0]-c[0],a[1]-c[1])),mitte=a=>[((a[0]+o[0])/2-b.left)/b.width,((a[1]+o[1])/2-b.top)/b.height];
   const w=breite(z.w*weg(p,o)/weg(n,o),b),h=w*b.height/b.width,[x0,y0]=mitte(p),[x1,y1]=mitte(n);tempo=null;setz({x:z.x+x0*z.w-x1*w,y:z.y+y0*z.h-y1*h,w,h})}
  F.set(e.pointerId,n)});
 const los=e=>{if(!F.delete(e.pointerId)||F.size)return;svg.classList.remove('zieht');if(e.type==='pointercancel')return;
  if(gezogen){const b=mass();if(b&&tempo&&performance.now()-tempo.t<50&&Math.hypot(tempo.x,tempo.y)>.25){const u=z.w/b.width*130;setz({...z,x:z.x-tempo.x*u,y:z.y-tempo.y*u},true)}return} // ausrollen
  const t=performance.now();if(tipp&&t-tipp.t<320&&Math.hypot(e.clientX-tipp.x,e.clientY-tipp.y)<30){tipp=null;return um(e.clientX,e.clientY,e.shiftKey?.45:2.2,true)}
  tipp={t,x:e.clientX,y:e.clientY};tippen?.(e)};
 svg.addEventListener('pointerup',los);svg.addEventListener('pointercancel',los);
 for(const n of['touchstart','touchmove'])svg.addEventListener(n,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false}); // zwei Finger gehören der Karte, nicht der Seite
 svg.addEventListener('gesturestart',e=>e.preventDefault());
 svg.tabIndex=0;svg.addEventListener('keydown',e=>{const x=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,y=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0,b=mass();if(!x&&!y||!z||!b||e.ctrlKey||e.metaKey||e.altKey)return;
  const n=halte({...z,x:z.x+x*z.w*.18,y:z.y+y*z.h*.18},b);if(Math.hypot(n.x-z.x,n.y-z.y)<z.w*.002)return;e.preventDefault();setz(n,true)}); // am Rand geht es mit den Pfeilen zum nächsten Knopf

 const huelle=document.createElement('div'),leiste=document.createElement('div');huelle.className='kz';leiste.className='kzb';
 for(const[t,name,f]of[['+','Karte vergrößern',()=>mal(1.8)],['−','Karte verkleinern',()=>mal(1/1.8)],...knoepfe]){const k=document.createElement('button');k.type='button';k.textContent=t;if(/[+−]/.test(t))k.className='lupe';k.title=name;k.setAttribute('aria-label',name);k.onclick=f;leiste.append(k)}
 svg.replaceWith(huelle);huelle.append(svg,leiste);
 return svg.karte={zeige,mal,passe,ganz,get sicht(){return z}}};

/* ================= Menüs ================= */
const TASTE={S:['bRoute','bRoute2'],T:['bPlan','bWork'],U:['bTempo','bTempo2'],W:['bSky','bSky2'],R:['bGear','bTrain'],F:['bProgress','bProgress2'],G:['bGarageStart','bGarage'],K:['bCareer','bJump'],H:['bShopStart'],M:['bFreunde'],A:['bAccount'],E:['bSetStart','bSet']};
const SUCHE='#rFind,#woFind',SCHREIBT='input:not([type=checkbox]):not([type=range]):not([type=color]):not([type=file]),textarea,select';
const da=e=>!!e&&!e.disabled&&e.getClientRects().length>0;
/* Diese Fenster schließen nicht nebenbei: Gespräch, Zusammenfassung, angefangener Fragebogen */
const fest=d=>d.id==='dStory'||d.id==='dSum'||!!d.querySelector('.pform');
const reiter=d=>{const l=[...d.querySelectorAll(d.id==='dCareer'?'.dh~div>.bar:first-child button[aria-pressed]':'.tabs button')].filter(da);return[l,l.findIndex(b=>['aria-current','aria-selected','aria-pressed'].some(a=>b.hasAttribute(a)&&b.getAttribute(a)!=='false'))]};
const wechsle=(d,n,rund)=>{const[l,i]=reiter(d);if(l.length<2||i<0)return false;const b=l[rund?(i+n+l.length)%l.length:i+n];if(!b)return false;b.click();return true};
const zurueck=d=>[...d.querySelectorAll('button')].find(b=>/^[‹←]\s/.test(b.textContent)&&da(b));

self.bedienung=({oben,hilfe})=>{
 const $=id=>document.getElementById(id),koerper=document.body.classList;
 for(const[t,ids]of Object.entries(TASTE))for(const id of ids){const b=$(id);if(b){b.dataset.taste=t;b.setAttribute('aria-keyshortcuts',t)}}

 addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||koerper.contains('laedt'))return;
  const t=e.target,d=oben(),start=koerper.contains('lobby'),k=e.key.length===1?e.key.toLowerCase():e.key,tue=f=>{e.preventDefault();if(!e.repeat)f?.()};
  if(k==='Escape'){ // offene Fenster schließt der Browser selbst
   if(t.matches?.(SUCHE)&&t.value)return tue(()=>{t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))});
   if(!d&&!start)tue(()=>$('emo').hidden?$('bPause').click():$('bEmo').click());return}
  if(t.matches?.(SCHREIBT)){if(k==='Enter'&&t.matches(SUCHE))tue(()=>[...d?.querySelectorAll('#tourList .route,#woList .wo1')||[]].find(da)?.click());return}
  if(k==='?')return tue(hilfe);
  if(d){
   const karte=[...d.querySelectorAll('.kz>svg')].find(da)?.karte;
   if(karte){if(k==='+'||k==='='){e.preventDefault();return karte.mal(1.5)}if(k==='-'){e.preventDefault();return karte.mal(1/1.5)}if(k==='0')return tue(karte.ganz)}
   if(d.id!=='dMenu'){
    if(k==='q'||k==='e'){if(reiter(d)[0].length>1)tue(()=>wechsle(d,k==='q'?-1:1,true));return}
    if(k==='Backspace')return tue(()=>{const b=zurueck(d);if(b)b.click();else if(!fest(d))d.close()});
    if(k==='f'||k==='/'){const s=[...d.querySelectorAll(SUCHE)].find(da);if(s)tue(()=>{s.focus();s.select()});return}
    return}}
  else if(!start)return;
  else if(k==='Enter'&&!$('start').contains(document.activeElement))return tue(()=>[...document.querySelectorAll('.foot .go')].find(da)?.click());
  if(k.length===1){const b=[...(d||$('start')).querySelectorAll('[data-taste]')].find(b=>b.dataset.taste.toLowerCase()===k&&da(b));if(b)tue(()=>b.click())}});

 /* Klick neben ein Fenster schließt es. Wer im Fenster anfängt und draußen loslässt, meint das nicht */
 const daneben=e=>{const d=e.target;if(!d.matches?.('dialog[open]')||d.id==='garage'||d.id==='dPhoto'||fest(d))return null;const b=d.getBoundingClientRect();return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom?d:null};
 let unten=null;document.addEventListener('pointerdown',e=>{unten=daneben(e)},true);
 document.addEventListener('click',e=>{const d=daneben(e);if(d&&d===unten)d.close();unten=null});
 /* Gespräche: irgendwo tippen führt weiter */
 $('dStory').addEventListener('click',e=>{if(e.detail===1&&!e.target.closest('button'))$('stNext').click()});

 /* Wischen: nach unten schließt das Fenster, seitlich wechselt den Reiter, nach rechts führt aus einer Einzelansicht zur Liste zurück */
 let w=null;const rollbar=(e,d,quer)=>{for(;e&&e!==d.parentElement;e=e.parentElement){const s=getComputedStyle(e);if(quer?e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(s.overflowX):e.scrollTop>0)return true}return false};
 const frei=(o,ziel='')=>{o.style.transition='transform .18s ease-out,opacity .18s';o.style.transform=ziel;o.style.opacity=ziel?'0':'';setTimeout(()=>{o.style.transition=o.style.transform=o.style.opacity=''},200)};
 document.addEventListener('touchstart',e=>{
  if(w?.o)frei(w.o);w=null;if(e.touches.length>1)return;const t=e.target,d=t.closest?.('dialog[open]');if(!d||d.id==='dStory'||t.closest('.kz,.graph,input[type=range],select'))return;
  const o=d.id==='garage'?t.closest('.gp'):d;if(!o)return;const p=e.touches[0];w={d,t,p:o,x:p.clientX,y:p.clientY,at:performance.now(),art:''}},{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!w)return;if(e.touches.length>1){if(w.o)frei(w.o);w=null;return}
  const p=e.touches[0],dx=p.clientX-w.x,dy=p.clientY-w.y;
  if(!w.art){if(Math.hypot(dx,dy)<6)return; // die erste Bewegung entscheidet
   if(dy>Math.abs(dx)*1.2&&!fest(w.d)&&!rollbar(w.t,w.d)&&!(w.d.id==='garage'&&innerWidth>innerHeight))w.art='zu';
   else if(Math.abs(dx)>Math.abs(dy)*1.5&&w.d.id!=='dPhoto'&&!rollbar(w.t,w.d,true)&&(reiter(w.d)[0].length>1||zurueck(w.d)))w.art='quer';
   if(!w.art||!e.cancelable){w=null;return}w.o=w.p;w.o.style.transition='none'}
  if(e.cancelable)e.preventDefault();w.dx=dx;w.dy=dy;w.o.style.transform=w.art==='zu'?`translateY(${Math.max(0,dy)}px)`:`translateX(${dx*.3}px)`},{passive:false});
 const ende=e=>{const q=w;w=null;if(!q?.o)return;const ms=performance.now()-q.at,weit=e.type==='touchend';
  if(q.art==='zu'){if(weit&&(q.dy>130||q.dy>40&&q.dy/ms>.6)){frei(q.o,`translateY(${innerHeight}px)`);return void setTimeout(()=>q.d.open&&q.d.close(),170)}return frei(q.o)}
  frei(q.o);if(!weit||Math.abs(q.dx)<60)return;const b=q.dx>0&&zurueck(q.d);if(b)b.click();else wechsle(q.d,q.dx<0?1:-1)};
 document.addEventListener('touchend',ende);document.addEventListener('touchcancel',ende)};
})();

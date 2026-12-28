/* Freies Rennen und Ausreißversuch, beide ohne Freischaltung im Fenster „Karriere“ unter „Rennen“.

   Rennen: Strecke, Runden, Fahrerzahl und Stärke sind frei wählbar. Gefahren wird es mit launch() aus rundfahrt.js.
   Ausreißversuch: Du fährst allein vorn, das Feld jagt dich und wird jede Minute stärker. Es zählt, wie weit du kommst.
     Das Feld ist eine einzige gerechnete Position (hunt.d) mit deinem Gewicht und deinem Luftwiderstand, es zählen also nur die Watt.
   karriere.js ruft auf: tick(dt) in jedem Schritt, reset() bei jedem Neustart, view() für das Fenster.
   state().rennen: {wahl, log, flucht:{best, log}}. log sind die letzten Ergebnisse, das neueste zuerst. */
self.rennen=api=>{
const{ride,live,konto,push,CAST,el,dec,coin,clock,say,sound,state,keep,tour,power,skill}=api;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),table=(...a)=>api.ui().table(...a),tourOf=id=>api.tours().find(q=>q.id===id);
const LEVELS=[['Locker',.7,.6],['Sportlich',.83,1],['Hart',.95,1.4],['Profi',1.03,1.8]]; // Name, Leistung der Gegner als Anteil ihrer Schwelle, Faktor für Münzen
const SIZES=[6,10,15,20],LAPS=[1,2,3,5],LAST=20;
const START=20,BASE=.6,RISE=.025,SHOW=6; // Ausreißversuch: Vorsprung am Start in Sekunden, Leistung des Felds als Anteil deiner FTP, Zuwachs je Minute, Sekunden Nachlauf, in denen das Feld vorbeizieht
const S=()=>{const k=state(),r=k.rennen??={};r.wahl={art:'rennen',on:'wein',laps:1,size:10,level:1,kraft:true,...r.wahl};if(!tourOf(r.wahl.on))r.wahl.on='wein';if(!Array.isArray(r.log))r.log=[];r.flucht??={};if(!Array.isArray(r.flucht.log))r.flucht.log=[];return r};
const set=(k,v)=>{S().wahl[k]=v;keep();api.paint()};
const real=(sum,time)=>sum>time*.98;

/* ================= Rennen ================= */
/* Freunde aus freunde.js, höchstens drei. Sie fahren immer mit ihrer echten Leistung, deshalb wird die gewählte Stärke f herausgerechnet */
const MOST=3,pals=w=>{const all=api.guests?.()||[];return(Array.isArray(w.mit)?all.filter(g=>w.mit.includes(g.uid)):all).slice(0,MOST)};
const invite=(w,f,names)=>pals(w).reduce((l,g)=>{let n=g.name;while(names.includes(n)||l.some(o=>o.n===n))n+=' *';return[...l,{n,guest:g.c,w:g.w/f,kg:g.kg,cda:g.cda}]},[]);
/* Gegner: je nach Größe zwei bis sechs Rivalen, der Rest sind Fahrer mit Namen, von gemütlich bis stark */
function field(size,seed,w){
 const extra=w?invite(w,LEVELS[w.level][1],['Du']):[],free=n=>!extra.some(o=>o.n===n); // Namen sind im Rennen eindeutig
 const rnd=tour.dice(seed),mix=l=>l.map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),stars=mix(CAST).filter(c=>free(c.name)).slice(0,clamp(Math.round(size/3),2,CAST.length)),names=mix(tour.NAMES).filter(free),n=size-1-stars.length-extra.length,ftp=api.ftp();
 return[...extra,...stars.map(c=>({n:c.name,id:c.id,w:Math.round(power(c.id)),kg:c.kg,cda:c.cda})),...Array.from({length:n},(_,i)=>{const kg=Math.round(57+rnd()*26);return{n:names[i],kg,cda:.3,w:Math.round(clamp(ftp*(kg/75)**.7*(.64+.38*(i+rnd())/n),kg*1.2,kg*5.4))}})]}
const seedOf=w=>'frei'+[w.on,w.laps,w.size,w.level,S().log.length&&S().log[0].at].join(); // bis zum nächsten Ergebnis bleibt das Feld dasselbe, dann stimmt auch die Vorhersage
let memo={};
function forecast(w){
 const q=tourOf(w.on),my=api.my(),key=[seedOf(w),api.ftp(),my.mass.toFixed(1),my.cda.toFixed(3),skill.key(),...pals(w).map(g=>g.uid+g.name+g.w+g.kg),...CAST.map(c=>Math.round(power(c.id)))].join();if(memo.key===key)return memo;
 const len=q.LEN*w.laps,seed=seedOf(w),list=field(w.size,seed,w),t=tour.stageTimes(q,list,LEVELS[w.level][1],seed,len).map(s=>s.end).sort((a,b)=>a-b),mid=Math.ceil(w.size/2);
 return memo={key,len,list,seed,mid,min:t[0]/60,win:tour.wattsFor(q,len,t[0]),half:tour.wattsFor(q,len,t[mid-1])}}
let armed=null,racing=null; // armed: gewählt, wartet auf den Start; racing: das laufende Rennen
const go=art=>{const w={...S().wahl};api.only();armed={art,w};out=null;const q=tourOf(w.on);api.go(q);say((art==='flucht'?'Ausreißversuch':'Rennen')+': '+q.name+'.'+(live.trainer?'':' Verbinde den Trainer, sonst zählt es nicht.'),9000);if(api.lobby()&&live.trainer)document.getElementById('sGo').click()};
function begin(){
 const{art,w}=armed,q=tourOf(w.on);if(art==='flucht')return hunt={q,d:0,v:ride.v,t:0,real:0,best:S().flucht.best?.d||0,over:0,near:false};
 const f=forecast(w);racing={w,near:false};const P=api.powerups?.(),bows=w.kraft&&P?.along(q)||[];P?.race(!!w.kraft);
 tour.launch({q,len:f.len,field:f.list,f:LEVELS[w.level][1],seed:f.seed,title:'Rennen',bows:Array.from({length:w.laps},(_,i)=>bows.map(d=>d+i*q.LEN)).flat(),end:arrive});api.line(f.len);sound.ping('los');say('Los geht’s! '+dec(f.len/1000)+' km, '+w.size+' Fahrer.',5000)}
let out=null; // Ergebnis, das im Fenster oben steht
function arrive(r){
 const{w}=racing,q=tourOf(w.on),counts=real(r.real,r.time),list=[{n:'Du',me:1,time:r.time},...r.order].sort((a,b)=>a.time-b.time);racing=armed=null;api.line(null);api.powerups?.()?.race(null);
 out={art:'rennen',place:r.place,size:w.size,list,counts,time:r.time,coins:0};
 if(counts){const s=S(),e={at:Date.now(),on:w.on,laps:w.laps,size:w.size,level:w.level,place:r.place,time:Math.round(r.time*10)/10};s.log=[e,...s.log].slice(0,LAST);keep(); // erst merken, dann auszahlen
  const n=(25+([80,50,30][r.place-1]||0)*Math.min(1,w.size/10))*LEVELS[w.level][2]*clamp(q.LEN*w.laps/12000,.5,2);out.coins=konto.earn(Math.round(n/5)*5,'Rennen '+q.name+', Platz '+r.place)}
 sound.ping(r.place===1?'sieg':r.place<4?'rekord':'zweiter');if(r.place===1)api.emote('jubeln');api.show()}

/* ================= Ausreißversuch ================= */
let hunt=null;
const watts=t=>api.ftp()*(BASE+RISE*t/60);
const lead=()=>hunt.d?Math.max(0,(ride.d-hunt.d)/Math.max(3,hunt.v)):START; // Sekunden, die das Feld bis zu dir braucht
function chase(dt){
 const h=hunt,my=api.my();h.t+=dt;if(live.trainer)h.real+=dt;
 if(h.t>START){h.v=Math.max(1.5,push(h.v,watts(h.t),my.mass,api.slope(Math.max(0,h.d)),my.cda,dt));h.d+=h.v*dt}
 const gap=ride.d-h.d;
 /* das Feld auf der Straße: zwei Reihen, die erst dicht hinter dir auftauchen */
 if(h.t>START&&gap<60)api.stage(Array.from({length:10},(_,i)=>({key:'feld'+i,n:tour.NAMES[i],d:h.d-(i>>1)*2.6-(i&1)*1.1,v:h.v,lane:i&1?.45:-.4})),false,true);else api.stage([],false,true);
 if(h.over){if((h.over-=dt)<=0)caught();return}
 if(gap<=0){h.over=SHOW;h.got={d:ride.d,t:h.t};sound.ping('zweiter');say('Eingeholt nach '+dec(ride.d/1000,2)+' km! Das Feld zieht vorbei.',SHOW*1000);return}
 if(h.best&&ride.d>h.best&&!h.rec){h.rec=true;sound.ping('rekord');say('Neuer Rekord! Ab jetzt zählt jeder Meter.',5000)}
 const close=lead()<8;if(close&&!h.near&&h.t>START+10){sound.ping('duell');say('Das Feld ist gleich da. Noch einmal alles!',4000)}h.near=close||h.near&&lead()<15}
function caught(){
 const h=hunt,{d,t}=h.got,counts=real(h.real,t),rec=counts&&d>h.best;hunt=armed=null;api.done();out={art:'flucht',d,t,rec,counts,best:h.best,w:watts(t),coins:0};
 if(counts){const f=S().flucht,e={at:Date.now(),on:h.q.id,d:Math.round(d),t:Math.round(t)};f.log=[e,...f.log].slice(0,LAST);if(rec)f.best=e;keep();out.coins=konto.earn(Math.min(150,Math.round(t/60*.8)*5)+(rec&&h.best?40:0),'Ausreißversuch, '+dec(d/1000)+' km')}
 if(rec)sound.ping('sieg');api.show()}

/* ================= Unterwegs ================= */
function tick(dt){
 if(armed&&!racing&&!hunt){if(api.way()!==armed.w.on){armed=null;return}if(ride.test||ride.d>40)return;begin()}
 if(racing&&!tour.now){racing=armed=null;api.line(null);api.powerups?.()?.race(null);return} // Rennen abgebrochen
 if(racing){const left=tour.now.len-ride.d;if(left<1000&&left>0&&!racing.near&&tour.now.len>2500){racing.near=true;sound.ping('duell');say('Letzter Kilometer, '+tour.status().replace('Rennen: ','')+'!',5000)}}
 if(hunt){if(ride.test||api.way()!==hunt.q.id){drop();return}chase(dt)}}
const drop=()=>{if(hunt||racing){if(racing)api.powerups?.()?.race(null);hunt=racing=null;api.line(null);api.done()}};
const reset=()=>drop(); // armed bleibt, dann beginnt es nach einem Neustart von vorn
const board=()=>{if(!hunt)return null;const h=hunt;return[['Ausreißversuch',''],['Vorsprung',h.over?'eingeholt':clock(lead()),1],['Feld fährt',Math.round(watts(h.t)/5)*5+' W'],...(h.best?[['Dein Rekord',dec(h.best/1000)+' km']]:[])]};
const status=()=>hunt?'Ausreißversuch · '+(h=>h?'Rekord '+dec(h/1000)+' km':'erster Versuch')(hunt.best):null;

/* ================= Fenster ================= */
const pick=(label,opts,now,f)=>{const b=el('div',{className:'bar',role:'group',style:'margin:0 0 4px'},...opts.map(([v,t])=>{const e=el('button',{textContent:t,onclick:()=>f(v)});e.setAttribute('aria-pressed',v===now);return e}));b.setAttribute('aria-label',label);return el('div',{},el('h4',{textContent:label}),b)};
const route=w=>{const s=el('select',{onchange:e=>set('on',e.target.value)},...api.groups().map(([land,l])=>el('optgroup',{label:land},...l.map(q=>el('option',{value:q.id,textContent:(api.been?.({...q,LEN:q.len})?'✓ ':'')+q.name+' · '+dec(q.len/1000)+' km · '+Math.round(q.up)+' Hm',selected:q.id===w.on})))));return el('label',{className:'wide'},'Strecke',s)};
const friends=w=>{const all=api.guests?.()||[];if(!all.length)return[];const on=pals(w).map(g=>g.uid),b=el('div',{className:'bar',role:'group',style:'margin:0 0 4px'},...all.map(g=>{const e=el('button',{textContent:g.name+' · '+g.w+' W',disabled:!on.includes(g.uid)&&on.length>=MOST,onclick:()=>set('mit',on.includes(g.uid)?on.filter(u=>u!==g.uid):[...on,g.uid])});e.setAttribute('aria-pressed',on.includes(g.uid));return e}));b.setAttribute('aria-label','Freunde im Rennen');
 return[el('h4',{textContent:'Freunde im Rennen'}),b,el('p',{className:'fine',textContent:'Simuliert mit ihrer echten Schwellenleistung, egal welche Stärke du wählst.'+(all.length>MOST?' Höchstens '+MOST+' zugleich.':'')})]};
const dayOf=t=>new Date(t).toLocaleDateString('de-DE',{day:'numeric',month:'numeric'});
function result(){
 if(!out)return[];const o=out,box=[];
 if(o.art==='rennen'){const i=o.list.findIndex(x=>x.me),rows=o.list.map((x,k)=>[x,k]).filter(([,k])=>k<5||Math.abs(k-i)<2),t=table(['Platz','Fahrer','Zeit'],rows.map(([x,k])=>[k+1+'',x.n,k?tour.gap(x.time-o.list[0].time):clock(x.time)]));t.className='liga';rows.forEach(([x],k)=>{if(x.me)t.tBodies[0].rows[k].className='me'});
  box.push(el('h3',{textContent:o.place===1?'Gewonnen!':'Platz '+o.place+' von '+o.size}),t)}
 else box.push(el('h3',{textContent:o.rec?'Neuer Rekord: '+dec(o.d/1000,2)+' km':dec(o.d/1000,2)+' km durchgehalten'}),el('p',{textContent:'Nach '+clock(o.t)+' hat dich das Feld geholt. Zum Schluss fuhr es '+Math.round(o.w)+' Watt.'+(o.best&&!o.rec?' Dein Rekord steht bei '+dec(o.best/1000,2)+' km.':'')}));
 box.push(el('p',{style:'margin-top:8px',textContent:o.counts?o.coins?'+'+coin(o.coins)+'.':'':'Das zählt nicht, weil der Trainer nicht die ganze Zeit verbunden war.'}));return[el('div',{className:'loot'},...box)]}
function view(){
 const s=S(),w=s.wahl,run=w.art==='flucht',q=tourOf(w.on),kind=pick('Was willst du fahren?',[['rennen','Rennen'],['flucht','Ausreißversuch']],w.art,v=>{out=null;set('art',v)});
 if(run){const b=s.flucht.best;return[...result(),kind,
  el('p',{style:'margin-top:12px',textContent:'Du fährst allein vorn, das Feld jagt dich. Es startet '+START+' Sekunden nach dir mit '+Math.round(watts(0))+' Watt und legt jede Minute '+Math.round(api.ftp()*RISE)+' Watt zu. Wie weit kommst du, bevor es dich holt?'}),
  route(w),el('p',{textContent:b?'Dein Rekord: '+dec(b.d/1000,2)+' km in '+clock(b.t)+', '+(tourOf(b.on)?.name||'')+'.':'Noch kein Rekord. Zwanzig Minuten sind ein guter Anfang.'}),
  el('div',{className:'bar'},el('button',{className:'go',textContent:'Ausreißen!',onclick:()=>go('flucht')})),
  ...(s.flucht.log.length?[el('h3',{textContent:'Deine Versuche'}),table(['Datum','Strecke','Weit','Zeit'],s.flucht.log.slice(0,8).map(o=>[dayOf(o.at),tourOf(o.on)?.name||'',dec(o.d/1000,2)+' km',clock(o.t)]))]:[]),
  el('p',{className:'fine',style:'margin-top:12px',textContent:'Das Feld hat dein Gewicht und deinen Luftwiderstand, es zählen also nur die Watt. Gewertet wird nur mit Trainer.'})]}
 const f=forecast(w);return[...result(),kind,el('div',{style:'height:10px'}),route(w),
  pick('Runden',LAPS.map(n=>[n,n+'']),w.laps,v=>set('laps',v)),pick('Fahrer am Start',SIZES.map(n=>[n,n+'']),w.size,v=>set('size',v)),pick('Stärke der Gegner',LEVELS.map(([n],i)=>[i,n]),w.level,v=>set('level',v)),
  ...(api.powerups?.()?[pick('Power-ups an Torbögen',[[true,'An'],[false,'Aus']],w.kraft,v=>set('kraft',v))]:[]),
  ...friends(w),
  el('p',{style:'margin-top:14px',textContent:dec(f.len/1000)+' km · '+Math.round(q.up*w.laps)+' Hm · etwa '+Math.round(f.min)+' Minuten. Allein im Wind brauchst du für den Sieg etwa '+f.win+' Watt, für Platz '+f.mid+' etwa '+f.half+'. Im Windschatten geht es leichter.'}),
  el('div',{className:'bar'},el('button',{className:'go',textContent:'Rennen starten',onclick:()=>go('rennen')})),
  ...(s.log.length?[el('h3',{textContent:'Deine Rennen'}),table(['Datum','Strecke','Gegner','Platz'],s.log.slice(0,8).map(o=>[dayOf(o.at),(tourOf(o.on)?.name||'')+(o.laps>1?', '+o.laps+' Runden':''),LEVELS[o.level]?.[0]||'',o.place+' von '+o.size]))]:[]),
  el('p',{className:'fine',style:'margin-top:12px',textContent:'Die Gegner sind simuliert und richten sich nicht nach dir. Einige Rivalen fahren immer mit. Gewertet wird nur mit Trainer.'})]}
return{tick,reset,view,board,status,forecast,field,go,get hunt(){return hunt},get racing(){return racing},get armed(){return armed},set armed(v){armed=v}}};

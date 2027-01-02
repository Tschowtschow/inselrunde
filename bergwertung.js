/* Bergwertungen: Jeder Anstieg hat eine Bestzeit und Medaillen in Bronze, Silber und Gold.
   Die Anstiege werden aus dem Höhenverlauf der Straßen und Strecken gesucht, neue Straßen und Strecken bekommen ihre Wertung also von selbst.
   Derselbe Anstieg hat auf allen Strecken und in der freien Fahrt dieselbe Bestzeit. Zeiten mit Wattregler werden getrennt geführt, Medaillen gibt es nur mit Trainer.

   still(): keine Anzeige und keine Meldung, Zeiten und Medaillen zählen trotzdem. trikot(r,c): Satz zur Bestenliste aus wertung.js. geist(o,r): Sätze zum Geist aus abschnittsgeist.js und zum Titel aus stammfahrer.js.

   Schnittstelle für andere Teile, in index.html heißt das Objekt berge:
     berge.on(tour)      Anstiege einer Strecke aus TOURS, nach Streckenmetern sortiert: [{id,name,from,to,len,up,grade,cat,points}]
     berge.profile(q)    dasselbe für eine eigene Strecke: q={id,len,y(d)}
     berge.all           alle Anstiege der Inseln
     berge.goals(c)      Zielzeiten in Sekunden, {bronze,silber,gold}, passend zu FTP und Gewicht
     berge.best(c)       {t,at} oder null, berge.medal(c) liefert null, 'bronze', 'silber' oder 'gold'
     berge.estimate(c,watt,masse,cda,crr)  Fahrzeit in Sekunden bei gleichmäßiger Leistung
     berge.watch(f)      f(r) nach jedem ganz gefahrenen Anstieg, r={id,name,cat,points,t,medal,rec,trainer,test}
     berge.tick(dt,was)  in jedem Schritt der Fahrt, nachdem ride.d weitergezählt wurde. was: Streckenmeter davor */
self.bergwertung=({cfg,fit,stats,ride,live,konto,push,clock,dec,say,sound,tours,roads,joints,roam,passes,towns,roadName,at,way,course,key,still=()=>false,trikot=()=>'',geist=()=>''})=>{
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;

/* ================= Anstiege suchen ================= */
const BASE=.02,DIP=12,MIN_UP=30,MIN_LEN=300,MIN_GRADE=.03; // Was steiler als BASE ist, zählt zum Anstieg. Ein Zwischenstück darf bis zu DIP Meter kosten
const CATS=[['HC',550,20],[1,300,10],[2,150,5],[3,80,2],[4,0,1]]; // Kategorie, ab so vielen Höhenmetern, Punkte für den Ersten
const scan=(y,step)=>{ // Höhen im Abstand step -> [Anfang, Ende] als Nummern
 const out=[];let a=0,b=0,s=0,top=0;const close=()=>{const up=y[b]-y[a],len=(b-a)*step;if(up>=MIN_UP&&len>=MIN_LEN&&up/len>=MIN_GRADE)out.push([a,b])};
 for(let i=1;i<y.length;i++){s+=y[i]-y[i-1]-BASE*step;if(s<=0||top-s>DIP){close();a=b=i;s=top=0}else if(s>top){top=s;b=i}}
 close();return out};
const climb=(y,step,a,b)=>{const len=(b-a)*step,up=y[b]-y[a],[cat,,points]=CATS.find(c=>up>=c[1]),h=[];
 for(let d=0;d<=len+.01;d+=20){const f=clamp(a+d/step,0,y.length-1.001),i=f|0;h.push(mix(y[i],y[i+1],f-i))}
 return{len,up,grade:up/len*100,cat,points,h}}; // h: Höhe alle 20 m
const flat2=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2;

/* Derselbe Anstieg taucht auf mehreren Strecken auf, oft mit ein paar Metern Unterschied an den Enden. Es gilt die kürzeste Fassung, denn die liegt auf allen Wegen */
const found=[],lists=new Map();
const walk=(P,step,from)=>{for(const[a,b]of scan(P.map(p=>p.y),step))found.push({...climb(P.map(p=>p.y),step,a,b),pts:P.slice(a,b+1),a,b,step,from})};
for(const r of roads)for(const dir of[1,-1]){const P=dir>0?r.P.slice():[...r.P].reverse();
 if(r.closed){let k=0;P.forEach((p,i)=>{if(p.y<P[k].y)k=i});P.push(...P.splice(0,k))} // am tiefsten Punkt aufschneiden
 walk(P,r.STEP,null)}
for(const q of tours)walk(q.P,q.STEP,q);
const along=(P,p,i,w)=>{let m=1/0,k=-1;for(let j=Math.max(0,i-w);j<=Math.min(P.length-1,i+w);j++){const d=flat2(P[j],p);if(d<m){m=d;k=j}}return m<144?k:-1}; // Punkt der Reihe neben p, höchstens 12 m entfernt
const list=[];
for(const f of found.sort((a,b)=>a.len-b.len)){
 const P=f.from?f.from.P:f.pts,off=f.from?0:-f.a;
 for(const c of list){if(c.len/f.len<.85)continue;const i=along(P,c.pts[0],f.a+off,Math.ceil((f.len-c.len+80)/f.step)),j=along(P,c.pts.at(-1),f.b+off,40);
  if(i>=0&&j>i&&Math.abs((j-i)*f.step-c.len)<40){f.c=c;f.i=i;f.j=j;break}}
 if(!f.c){f.c=f;f.i=f.a;f.j=f.b;list.push(f)}
 if(f.from){const l=lists.get(f.from.id)||[];lists.set(f.from.id,l);l.push({c:f.c,from:f.i*f.step,to:f.j*f.step})}}

/* Namen: nach dem Pass am Ende, sonst nach der Straße. Gibt es den Namen mehrmals, kommt der Ort oder die Straße am Fuß dazu, dann die Himmelsrichtung */
const box=roads.map(r=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const p of r.P){a=Math.min(a,p.x);b=Math.min(b,p.z);c=Math.max(c,p.x);d=Math.max(d,p.z)}return[a,b,c,d]});
const roadOf=p=>{let m=1/0,o=roads[0];for(const[n,r]of roads.entries()){const[a,b,e,f]=box[n];if(Math.max(a-p.x,p.x-e,0)**2+Math.max(b-p.z,p.z-f,0)**2>m)continue;let c=1/0;for(let i=0;i<r.N;i+=40)c=Math.min(c,flat2(r.P[i],p));if(Math.sqrt(c)-42*r.STEP>Math.sqrt(m))continue; // erst grob, ob die Straße überhaupt infrage kommt
 for(let i=0;i<r.N;i+=2){const d=flat2(r.P[i],p);if(d<m){m=d;o=r}}}return o};
const zum=n=>(/(weg|steig|pfad|tal|ring)$/.test(n)?'vom ':'von der ')+n.replace(/^Die /,'');
const wind=c=>{const p=c.pts[0],e=c.pts.at(-1),x=e.x-p.x,z=e.z-p.z;return' nach '+(Math.abs(x)>Math.abs(z)?x>0?'Osten':'Westen':z>0?'Süden':'Norden')};
for(const c of list){const p=c.pts[0],e=c.pts.at(-1),mid=c.pts[c.pts.length>>1],foot=towns.map(t=>[Math.hypot(t.x-p.x,t.z-p.z)-(t.r||0),t.name]).sort((a,b)=>a[0]-b[0])[0];
 const pass=passes.map(q=>[Math.min(...c.pts.slice(-Math.ceil(400/c.step)).map(o=>flat2(o,q.p))),q.name]).sort((a,b)=>a[0]-b[0])[0];
 const r=roadOf(mid),J=Object.values(joints).find(J=>flat2(J.p,p)<120**2),s=J?J.road===r?J.host:J.road:roadOf(p);
 c.name=pass&&pass[0]<200**2?pass[1]:roadName(r);c.foot=foot&&foot[0]<300?' von '+foot[1]:roadName(s)===roadName(r)?wind(c):' '+zum(roadName(s));
 c.at=[p.x,p.z,e.x,e.z].map(Math.round);c.id=c.at.map(v=>Math.round(v/10)).join('_')}
const twice=(k,f)=>{const m=new Map();for(const c of list)m.set(c[k],[...(m.get(c[k])||[]),c]);for(const l of m.values())if(l.length>1)f(l)};
twice('name',l=>l.forEach(c=>c.name+=c.foot));
twice('name',l=>{if(new Set(l.map(wind)).size>1)for(const c of l)c.name+=wind(c)});
twice('name',l=>l.sort((a,b)=>b.len-a.len).forEach((c,i)=>{if(i)c.name+=', '+(l.length>2?dec(c.len/1000)+' km':'kurz')}));
twice('name',l=>l.forEach((c,i)=>{if(i)c.name+=' '+(i+1)}));
for(const c of list)for(const k of['a','b','i','j','from','c'])delete c[k];
for(const l of lists.values())l.sort((a,b)=>a.from-b.from);
/* Strecken aus strecken.js (late) legen keine neuen Anstiege an, sonst könnten sich bestehende verschieben. Sie bekommen beim ersten Nachsehen die, die auf ihrem Weg liegen */
const listOf=w=>{let l=lists.get(w.id);if(l||!w.late)return l||[];const P=w.P,step=w.STEP;l=[];lists.set(w.id,l);
 for(const[a,b]of scan(P.map(p=>p.y),step)){const len=(b-a)*step;let best=null; // je Steigung der längste bekannte Anstieg, der ganz darin liegt
  for(const c of list){if(c.len>len*1.01||best&&c.len<=best.c.len)continue;const i=along(P,c.pts[0],a+b>>1,Math.ceil((b-a)/2+80/step)),j=i<0?-1:along(P,c.pts.at(-1),i+Math.round(c.len/step),10);
   if(j>i&&Math.abs((j-i)*step-c.len)<40&&along(P,c.pts[c.pts.length>>1],i+j>>1,10)>=0)best={c,from:i*step,to:j*step}}
  if(best)l.push(best)}
 return l};
const byId=new Map(list.map(c=>[c.id,c]));
const own=new Map(); // Anstiege eigener GPX-Strecken
const profile=q=>{if(!own.has(q.id)){const n=Math.floor(q.len/10),y=Array.from({length:n+1},(_,i)=>q.y(Math.min(q.len,i*10)));
  own.set(q.id,scan(y,10).map(([a,b])=>{const c={...climb(y,10,a,b),id:q.id+':'+a*10,name:'Anstieg bei km '+dec(a/100)};return{c,from:a*10,to:b*10}}))}return own.get(q.id)};
const flatList=l=>l.map(({c,from,to})=>({id:c.id,name:c.name,from,to,len:c.len,up:c.up,grade:c.grade,cat:c.cat,points:c.points,c}));

/* ================= Zielzeiten ================= */
/* Fahrzeit bei gleichmäßiger Leistung. In den Anstieg geht es mit dem Tempo, das sich bei dieser Leistung auf einem Prozent Steigung einstellt,
   denn je nach Strecke kommt man anders unten an. marks sammelt die Zwischenzeiten alle 20 m */
const ride_=(c,w,m,cda,crr,marks)=>{let v=7,d=0,t=0,k=0;const dt=.25;for(let i=0;i<60;i++)v=push(v,w,m,1,cda,1,crr);
 while(d<c.len&&t<36000){const f=clamp(d/20,0,c.h.length-1.001),i=f|0,g=(c.h[i+1]-c.h[i])/20*100;
  v=Math.max(.5,push(v,w,m,g,cda,dt,crr));d+=v*dt;t+=dt;
  if(marks)while(k*20<=d&&k*20<=c.len)marks[k]=t-(d-k++*20)/v}
 return t-(d-c.len)/v};
const estimate=(c,w,m,cda=.32,crr=.004)=>ride_(c.c||c,w,m,cda,crr);
/* Wer kürzer fährt, hält mehr Watt durch: FTP plus ein Vorrat von 200 Joule je Kilo Körpergewicht, verteilt auf die Fahrzeit.
   Gold verlangt davon 95 Prozent, an langen Anstiegen etwas weniger, weil man dort nicht ausgeruht ankommt. Gerechnet wird mit dem Rad vom Anfang, ein besseres hilft also */
const PART={bronze:.7,silber:.85,gold:1},ORDER=['bronze','silber','gold'],LABEL={bronze:'Bronze',silber:'Silber',gold:'Gold'};
let aims=new Map(),aimKey='';
const frisch=()=>{const k=[cfg.ftp,cfg.kg,fit.cm].join();if(k!==aimKey){aims=new Map();aimKey=k;arbeit=null}};let arbeit=null;
const rechne=function*(c){const s=stats(),o={};
 for(const m of ORDER){let t=c.up*4,w=0;for(let i=0;i<9;i++){w=Math.min(1.6*cfg.ftp,cfg.ftp+200*cfg.kg/t)*mix(.95,.87,clamp((t-600)/3000,0,1))*PART[m];t=mix(t,ride_(c,w,s.mass,s.cda,s.crr),.7);yield}
  const marks=[];o[m]={t:Math.round(ride_(c,w,s.mass,s.cda,s.crr,marks)),w:Math.round(w),marks}}
 aims.set(c,o)};
const targets=c=>{c=c.c||c;frisch();if(!aims.has(c)){const g=rechne(c);while(!g.next().done);}return aims.get(c)};
/* Dasselbe für die Anzeige beim Fahren: je Aufruf eine der 27 Rechnungen, sonst stockt am Fuß jedes langen Anstiegs ein Bild. true, wenn die Zielzeiten da sind */
const bald=c=>{c=c.c||c;frisch();if(aims.has(c))return true;if(arbeit?.c!==c)arbeit={c,g:rechne(c)};if(arbeit.g.next().done)arbeit=null;return aims.has(c)};
const goals=c=>{const o=targets(c);return{bronze:o.bronze.t,silber:o.silber.t,gold:o.gold.t}};
const worth=(c,t)=>{const g=goals(c);return[...ORDER].reverse().find(m=>t<=g[m])||null};

/* ================= Gespeichertes: je Anstieg {trainer:{t,at}, regler:{t,at}, medal, n, at} ================= */
let book={};
const read=()=>{try{const o=JSON.parse(localStorage.getItem(key)||'{}');book=o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){console.warn('Bergwertung:',e.message)}},
 write=()=>{try{localStorage.setItem(key,JSON.stringify(book))}catch(e){console.warn('Bergwertung:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===key)read()});
{let moved=false;for(const[id,o]of Object.entries(book))if(!byId.has(id))for(const[x,z]of self.WELT?.umzug.schritte||[]){ // ganze Länder sind umgezogen, die Kennung enthält Koordinaten in Zehnern
  const c=byId.get(id.split('_').map((q,i)=>+q+(i%2?z:x)/10).join('_'));if(!c||book[c.id])continue;if(o.at)o.at=c.at;book[c.id]=o;delete book[id];moved=true;break}
 for(const[id,o]of Object.entries(book))if(!byId.has(id)&&Array.isArray(o.at)){ // hat sich ein Ende durch neue Strecken leicht verschoben, zieht der Eintrag mit um
  const c=list.find(c=>!book[c.id]&&Math.abs(c.len-o.len)<c.len*.03&&Math.hypot(c.at[0]-o.at[0],c.at[1]-o.at[1])<80&&Math.hypot(c.at[2]-o.at[2],c.at[3]-o.at[3])<80);if(c){book[c.id]=o;delete book[id];moved=true}}
 if(moved)write()}
const best=(c,real=live.trainer)=>book[c.id]?.[real?'trainer':'regler']||null,medal=c=>book[c.id]?.medal||null;
const COINS={bronze:20,silber:30,gold:50},TIMES={4:1,3:1.5,2:2,1:3,HC:4}; // Münzen je neuer Medaille, mal Schwere

/* ================= Während der Fahrt ================= */
const subs=[],AHEAD=300; // so früh kündigt sich ein Anstieg an
let last=-1,where='',plan=[],open=[],scanT=0,endedAt=-1e9,note=null; // plan: [{c,d0,d1}] in Streckenmetern der Fahrt, open: angefangene Anstiege
const matches=(c,d0)=>{const end=(roam.P.length-1)*roam.STEP+roam.rest-roam.off;for(let s=0;s<=c.len;s+=60){if(d0+s>end-5)break;const p=at(d0+s),q=c.pts[Math.min(c.pts.length-1,Math.round(s/c.step))];if(flat2(p,q)>225)return false}return true}; // führt der Weg den Anstieg entlang, soweit er schon feststeht?
const lookFree=()=>{const out=[],L=[];for(let d=ride.d-20;d<ride.d+500;d+=4)L.push([d,at(d).clone()]);
 for(const c of list){let m=36,d0=null;for(const[d,p]of L){const e=flat2(p,c.pts[0]);if(e<m){m=e;d0=d}}if(d0!==null&&matches(c,d0))out.push({c,d0,d1:d0+c.len})}return out};
const look=()=>{const q=course(),w=way();if(!q&&w===roam){open=open.filter(o=>matches(o.c,o.d0));return lookFree()}
 const l=q?profile(q):listOf(w),L=q?1/0:w.LEN,n=q?0:Math.floor(ride.d/L);return(q?[0]:[n,n+1]).flatMap(k=>l.map(o=>({c:o.c,d0:(k?k*L:0)+o.from,d1:(k?k*L:0)+o.to})))};
const reset=()=>{open=[];plan=look();scanT=0};
const settle=(o,over)=>{const{c}=o,t=ride.t-over-o.t0,real=o.real>t*.98,test=ride.test,won=worth(c,t),old=best(c,real)?.t,rec=!old||t<old,had=medal(c);let coins=0;endedAt=ride.t;
 const r={id:c.id,name:c.name,cat:c.cat,points:c.points,len:c.len,up:c.up,t:+t.toFixed(1),medal:won,rec:rec&&!test,trainer:real,test};
 if(!test){read();const b=book[c.id]??={};b.n=(b.n||0)+1;b.name=c.name;b.len=Math.round(c.len);if(c.at)b.at=c.at;if(rec)b[real?'trainer':'regler']={t:r.t,at:Date.now()};
  const from=ORDER.indexOf(had),to=ORDER.indexOf(won);if(real&&to>from)b.medal=won;write();
  if(real&&to>from){r.fresh=true;for(let i=from+1;i<=to;i++)coins+=konto.earn(COINS[ORDER[i]]*TIMES[c.cat],LABEL[ORDER[i]]+' am Berg: '+c.name,{key:'berg:'+c.id+':'+ORDER[i]});
   konto.count('medaille');if(from<0)konto.count('berge');if(won==='gold')konto.count('gold')}
  (ride.climbs??=[]).push(r)}
 const g=goals(c),next=ORDER[ORDER.indexOf(won)+1];let s=c.name+' in '+clock(t)+'. ';
 s+=won?(real&&!test?(r.fresh?LABEL[won]+'medaille!':'Wieder '+LABEL[won]+'.'):'Das ist eine '+LABEL[won]+'zeit.'):'';
 if(coins)s+=' +'+coins+' Münzen.';
 if(test)s+=' Testfahrt, zählt nicht.';else if(rec&&old)s+=' Bestzeit, '+dec(old-t)+' s schneller!';else if(old)s+=' '+dec(t-old)+' s hinter der Bestzeit.';
 if(!real&&!test&&won)s+=' Medaillen gibt es nur mit Trainer.';const shirt=trikot(r,c);s+=shirt;if(next&&!shirt)s+=' Zu '+LABEL[next]+' fehlen '+clock(Math.max(1,Math.ceil(t-g[next])))+(t-g[next]<60?' min':'')+'.';
 s+=geist(o,r);if(!still()){say(s.replace(/ +/g,' '),9000);sound.ping(r.fresh||r.trikot||r.stamm===2?'sieg':rec&&!test?'rekord':'runde')}for(const f of subs)try{f(r)}catch(e){console.error('Bergwertung:',e)}};
const tick=(dt,was)=>{
 const k=course()?.id||way().id;if(k!==where||Math.abs(was-last)>1){where=k;reset()}last=ride.d;if(ride.skill||ride.zug||ride.kraft)for(const o of open)o.skill=true; // mit den Fähigkeiten aus der Karriere oder einem Power-up zählt ein Anstieg nicht
 if((scanT+=dt)>.5){scanT=0;plan=look()}
 for(const o of plan)if(o.d0>ride.d&&o.d0-ride.d<1500&&!bald(o.c))break;
 for(const o of open)if(live.trainer)o.real+=dt;
 const step=Math.max(1e-6,ride.d-was),started=o=>was<=o.d0&&ride.d>o.d0;
 for(const o of plan)if(started(o)&&!open.some(q=>q.c===o.c)){const over=dt*(ride.d-o.d0)/step;open.push({...o,skill:ride.skill||ride.zug||ride.kraft,t0:ride.t-over,real:live.trainer?over:0})}
 for(const o of[...open].sort((a,b)=>b.c.len-a.c.len)){if(ride.d<o.d1||!open.includes(o))continue;open=open.filter(q=>q!==o);
  if(way()===roam&&!course()&&!matches(o.c,o.d0))continue;
  if(open.some(q=>q.c.len>o.c.len&&q.d1-ride.d<150))continue; // gleich endet ein längerer Anstieg an derselben Stelle, dann zählt nur der
  open=open.filter(q=>q.d1-ride.d>=150);if(!o.skill)settle(o,dt*(ride.d-o.d1)/step)}};
/* Was die Anzeige gerade zeigen soll: der laufende Anstieg oder der nächste kurz davor */
const now=()=>{if(ride.skill||ride.zug||still())return null;const o=open.filter(o=>!o.skill).sort((a,b)=>b.c.len-a.c.len)[0];
 if(o){if(!bald(o.c))return null;const s=ride.d-o.d0,t=ride.t-o.t0,g=targets(o.c),mark=m=>{const l=g[m].marks,f=clamp(s/20,0,l.length-1.001),i=f|0;return mix(l[i],l[i+1]??g[m].t,f-i)},m=[...ORDER].reverse().find(m=>t<=mark(m)+.5)||'bronze';
  return{c:o.c,run:true,left:o.d1-ride.d,part:clamp(s/o.c.len,0,1),t,m,gap:mark(m)-t}}
 const n=plan.filter(o=>o.d0>ride.d&&o.d0-ride.d<AHEAD).sort((a,b)=>b.c.len-a.c.len)[0];return n&&bald(n.c)?{c:n.c,run:false,left:n.d0-ride.d,part:0}:null};
return{all:list,on:q=>flatList(listOf(q)),profile:q=>flatList(profile(q)),goals,best,medal,estimate,tick,now,get open(){return open},get plan(){return plan},find:id=>byId.get(id),ORDER,LABEL,targets,worth,
 watch(f){subs.push(f)},get busy(){return open.some(o=>o.d1-ride.d<400)||ride.t-endedAt<12&&ride.t>=endedAt},
 get medals(){const z={bronze:0,silber:0,gold:0};for(const o of Object.values(book))if(z[o.medal]!==undefined)z[o.medal]++;return z},
 forget(id){read();for(const k of Object.keys(book))if(k.startsWith(id+':'))delete book[k];own.delete(id);write()}}};

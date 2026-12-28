/* Geister auf Abschnitten: An jedem Sprint (wertung.js) und jedem Anstieg (bergwertung.js) fährt ein Geist mit, deine eigene Bestzeit oder die eines Freundes.
   Der Geist ganzer Runden liegt weiter in index.html und geist.js. Solange ein Abschnitt läuft, übernimmt der Abschnittsgeist dieselbe Figur, es wird also nie mehr als ein Geist gezeichnet.

   Aufzeichnung: Der Abschnitt ist in N gleich lange Stücke geteilt, p enthält je Stück die Dauer in Hundertstelsekunden. Das sind je Abschnitt höchstens ein paar hundert Zeichen.
   Gemerkt wird die schnellste aufgezeichnete Fahrt, getrennt nach Trainer und Wattregler. Bestzeiten von früher haben keine Aufzeichnung, dort entsteht der erste Geist bei der nächsten Fahrt.
   Freunde bekommen nur Zeiten mit Trainer, und nur, wenn „Meine Bestleistungen teilen“ an ist. Was von ihnen kommt, ist fremd und wird streng geprüft (vet).

   Schnittstelle, in index.html heißt das Objekt jagd:
     tick(dt,was)       in jedem Schritt der Fahrt, nach berge.tick und wertung.tick. was: Streckenmeter davor
     now()              der Geist, der gerade zu sehen ist: {d, v, name, tag, gap, run, fade} oder null. gap: Sekunden, die du hinter ihm liegst
     done(o,r)          ein Abschnitt o ist mit dem Ergebnis r zu Ende: merkt sich die Aufzeichnung, liefert den Satz für die Meldung
     list(s)            alle Geister eines Abschnitts, der schnellste zuerst: [{who, name, t}], who ist 'ich' oder die Kennung des Freundes
     chosen(s)          wer dort mitfährt, picked(s) die feste Wahl, pick(s,who) legt sie fest oder hebt sie auf
     mine()             eigene Geister für Freunde: [[id, {len,t,p}]], die neuesten zuerst
     learn(uid,id,g)    Geist eines Freundes annehmen, forget(uid) alle von ihm löschen */
self.abschnittsgeist=api=>{
const{cfg,ride,live,dec,clock}=api,KEY=accounts.key('inselrunde-abschnittsgeister'),PALS=accounts.key('inselrunde-freundesgeister');
const NEAR=70,FADE=1.4,MAX=100; // ab so vielen Metern vor dem Start rollt er neben dir; Sekunden zum Verblassen; Geister je Freund
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),parts=len=>len<=600?Math.round(len/10):clamp(Math.round(len/25),24,120);

/* ================= Gespeichertes ================= */
/* own: Abschnitt -> {trainer:{len,t,p,at}, regler:{…}}, pals: Kennung -> Abschnitt -> {len,t,p,at} */
let own={},pals={};
const load=k=>{try{const o=JSON.parse(localStorage.getItem(k)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){console.warn('Abschnittsgeist:',e.message);return{}}};
const keep=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){console.warn('Abschnittsgeist:',e.message)}};
own=load(KEY);pals=load(PALS);addEventListener('storage',e=>{if(e.key===KEY)own=load(KEY);else if(e.key===PALS)pals=load(PALS)});
const sound=(g,len)=>!!g&&Array.isArray(g.p)&&g.p.length===parts(g.len)&&Math.abs(g.len-len)<2;
const has=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;

/* ================= Wer fährt mit? ================= */
const real=()=>live.trainer?'trainer':'regler';
const list=s=>{const l=[],g=has(own,s.id)?.[real()];if(sound(g,s.len))l.push({who:'ich',name:'',t:g.t,g});
 for(const f of api.friends()){const g=has(has(pals,f.uid),s.id);if(sound(g,s.len))l.push({who:f.uid,name:f.name,t:g.t,g})}return l.sort((a,b)=>a.t-b.t)};
const picked=s=>has(cfg.geister,s.id)||null;
/* Automatisch: der Freund, der knapp schneller ist als du, sonst deine eigene Bestzeit. Hast du noch keine, der langsamste Freund */
const chosen=s=>{const l=list(s),me=l.find(o=>o.who==='ich'),f=l.filter(o=>o!==me),fix=l.find(o=>o.who===picked(s));if(fix)return fix;
 if(cfg.geistWahl==='ich')return me||null;if(cfg.geistWahl==='freund')return f[0]||me||null;
 return f.filter(o=>!me||o.t<me.t).at(-1)||me||null};
const pick=(s,who)=>{cfg.geister??={};if(!who||cfg.geister[s.id]===who)delete cfg.geister[s.id];else cfg.geister[s.id]=who;cur=null;api.save()};

/* ================= Weg und Zeit ================= */
/* Zwischen den Stützstellen läuft eine glatte Kurve, sonst würde er an jeder Stelle das Tempo springen lassen */
const track=g=>{const n=g.p.length,h=g.len/n,T=[0];for(const c of g.p)T.push(T.at(-1)+c/100);
 const w=g.p.map(c=>h/(c/100)),m=T.map((_,i)=>i?i<n?2*w[i-1]*w[i]/(w[i-1]+w[i]):w[n-1]:w[0]);
 const find=t=>{let a=0,b=n-1;while(a<b){const k=(a+b+1)>>1;T[k]<=t?a=k:b=k-1}return a};
 return{t:T[n],at(t){if(t<=0)return{d:0,v:m[0]};if(t>=T[n])return{d:g.len+(t-T[n])*m[n],v:m[n]};
   const i=find(t),z=T[i+1]-T[i],u=(t-T[i])/z,d=h*(i+u*u*(3-2*u))+z*(u*(1-u)**2*m[i]-u*u*(1-u)*m[i+1]);
   return{d,v:Math.max(0,6*u*(1-u)*h/z+(1-u)*(1-3*u)*m[i]+u*(3*u-2)*m[i+1])}},
  time(d){const f=clamp(d/h,0,n-1e-6),i=f|0;return T[i]+(T[i+1]-T[i])*(f-i)}}};

/* ================= Während der Fahrt ================= */
const recs=new WeakMap(); // laufender Abschnitt -> Zeiten an den Stützstellen in Sekunden
const on=()=>cfg.geist&&cfg.wettkampf!==false&&!ride.test&&!ride.skill&&!api.busy();
let cur=null; // {o, s, who, name, tr, off}: Abschnitt und sein Geist. off: seit wann er vorbei ist
const running=()=>[...(api.sprint()?.t0!==undefined&&!api.sprint().bad?[api.sprint()]:[]),...api.climbs().filter(o=>!o.skill).sort((a,b)=>b.d1-a.d1)];
const start=o=>{const s=o.s||o.c,q=chosen(s);return q&&{o,s,who:q.who,name:q.name,g:q.g,tr:track(q.g),off:0}};
function tick(dt,was){
 const run=running(),step=Math.max(1e-6,ride.d-was);
 for(const o of run){const s=o.s||o.c;let r=recs.get(o);if(!r)recs.set(o,r=[0]);const n=parts(s.len),h=s.len/n;
  while(r.length<=n&&ride.d>=o.d0+r.length*h)r.push(ride.t-dt*(ride.d-o.d0-r.length*h)/step-o.t0)}
 if(!on()){cur=null;return}
 if(cur?.off){if(ride.t-cur.off>FADE||ride.t<cur.off)cur=null}
 else if(cur&&cur.o.t0!==undefined&&!run.includes(cur.o))cur.off=ride.t;
 if(!cur||cur.o.t0===undefined||cur.off){ // sonst bleibt er, bis der Abschnitt vorbei ist
  const old=cur?.o;let q=null;for(const o of run)if(o===old||(q=start(o)))break;
  if(!q&&!cur?.off&&!run.includes(old)){const o=[api.sprint(),...api.ahead()].filter(o=>o&&o.t0===undefined&&o.d0>ride.d&&o.d0-ride.d<NEAR).sort((a,b)=>a.d0-b.d0||b.d1-a.d1)[0],s=o&&(o.s||o.c);
   if(!o)cur=null;else if(cur?.s!==s)cur=start(o)}
  if(q)cur=q}}
const now=()=>{const c=cur;if(!c||!on())return null;const{o,s}=c,tag=c.name||'Du';
 if(o.t0===undefined)return{d:ride.d,v:ride.v,name:c.name,tag,t:c.g.t,s,gap:0,run:false,fade:clamp(1-(o.d0-ride.d)/NEAR,0,1)};
 const t=ride.t-o.t0,p=c.tr.at(t);return{d:o.d0+p.d,v:p.v,name:c.name,tag,t:c.g.t,s,gap:t-c.tr.time(ride.d-o.d0),run:true,fade:c.off?clamp(1-(ride.t-c.off)/FADE,0,1):1}};

function done(o,r){
 const s=o.s||o.c,c=cur?.o===o&&on()?cur:null,rec=recs.get(o),n=parts(s.len);recs.delete(o);if(r.test)return'';
 if(rec){const a=rec.length-1,T=rec.slice(0,n+1);for(let i=T.length;i<=n;i++)T.push(rec[a]+(r.t-rec[a])*(i-a)/(n-a));T[n]=Math.max(T[n-1]+.01,r.t); // der letzte Schritt fehlt noch
  const k=r.trainer?'trainer':'regler',old=has(own,s.id)?.[k];
  if(!sound(old,s.len)||r.t<old.t){const cs=T.map(t=>Math.round(t*100)),p=cs.slice(1).map((v,i)=>Math.max(1,v-cs[i]));own=load(KEY);(own[s.id]??={})[k]={len:+s.len.toFixed(1),t:r.t,p,at:Date.now()};keep(KEY,own);if(r.trainer)api.news(s.id)}}
 if(!c?.name)return''; // zur eigenen Bestzeit steht der Abstand schon in der Meldung
 const by=c.g.t-r.t;return Math.abs(by)<.05?' Gleichauf mit dem Geist von '+c.name+'.':by>0?' Geist von '+c.name+' geschlagen, '+dec(by)+' s Vorsprung!':' Der Geist von '+c.name+' war '+dec(-by)+' s schneller.'}

/* ================= Freunde ================= */
const bare=g=>({len:g.len,t:g.t,p:g.p});
const mine=()=>Object.entries(own).filter(([id,o])=>o?.trainer&&sound(o.trainer,api.find(id)?.len)).sort((a,b)=>b[1].trainer.at-a[1].trainer.at).slice(0,MAX).map(([id,o])=>[id,bare(o.trainer)]);
const vet=(id,g)=>{const s=typeof id==='string'?api.find(id):null;if(!s||!g||typeof g!=='object'||!Number.isFinite(g.len)||!Number.isFinite(g.t)||!sound(g,s.len)||!api.known(id,g.t))return null;
 const h=g.len/g.p.length;let sum=0;for(const c of g.p){if(!Number.isInteger(c)||c<1||h/(c/100)>45)return null;sum+=c}return Math.abs(sum/100-g.t)<.2?{...bare(g),p:g.p.slice(),at:Date.now()}:null};
function learn(uid,id,g){const q=vet(id,g);if(!uid||!q)return false;pals=load(PALS);const l=Object.hasOwn(pals,uid)?pals[uid]:pals[uid]={},old=has(l,id);if(old&&old.t===q.t&&old.len===q.len)return true;
 l[id]=q;const ids=Object.keys(l);if(ids.length>MAX)delete l[ids.reduce((a,b)=>l[a].at<=l[b].at?a:b)];keep(PALS,pals);return true}
function forget(uid){pals=load(PALS);if(!Object.hasOwn(pals,uid))return;delete pals[uid];keep(PALS,pals);if(cur?.who===uid)cur=null}
const drop=id=>{own=load(KEY);for(const k of Object.keys(own))if(k.startsWith(id+':'))delete own[k];keep(KEY,own)}; // Anstiege einer gelöschten eigenen Strecke
return{tick,now,done,list,chosen,picked,pick,mine,learn,forget,drop,track,vet,get cur(){return cur}}};

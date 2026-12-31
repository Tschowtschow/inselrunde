/* Rundfahrt der Karriere: Etappenrennen über mehrere Tage mit Gesamtwertung, Gelbem Trikot und Bergtrikot.

   Eine Etappe ist eine Runde auf einer Strecke aus TOURS. Alle Gegner sind simuliert: Beim Start einer Etappe wird für jeden aus Leistung, Gewicht
   und Höhenprofil die ganze Fahrt ausgerechnet (split). Unterwegs wird nur noch abgelesen, wer wo ist. Niemand passt sich deinem Tempo an.
   Wer in deiner Nähe ist, ist auf der Straße zu sehen, siehe stage() in karriere.js. Die sechs Rivalen fahren mit.
   Ligarennen, Rennen der Kampagne und freie Rennen laufen über launch() mit derselben Technik.
   karriere.js ruft auf: tick(dt) bei jedem Schritt, reset() bei jedem Neustart, view() für das Fenster. */
self.rundfahrt=api=>{
const{ride,live,konto,push,CAST,el,dec,coin,clock,say,sound,state,keep,power,hold,skill}=api;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,table=(...a)=>api.ui().table(...a);
const ALLC=[...CAST,...api.GUEST]; // Gastfahrer der Kampagne
const RACES=[
 {id:'drei',name:'Drei-Tage-Rennen',info:'Kurze Etappen mit je einem Anstieg, gut zum Kennenlernen',on:['wald','vulkan','mauer']},
 {id:'insel',name:'Inselrundfahrt',info:'Fünf Tage über alle Pässe der Insel, zum Schluss die Königsetappe',on:['alm','quer','bruecke','ring','koenig']},
 {id:'gross',name:'Große Rundfahrt',info:'Sieben Etappen auf drei Inseln, für lange Tage',on:['ring','bruecke','koenig','feuer','zwei','suedsattel','marathon']}];
const LEVELS=[['Locker',.7,.7],['Sportlich',.83,1],['Hart',.95,1.4]]; // Name, Leistung der Gegner als Anteil ihrer Schwelle, Faktor für Münzen
const LANES=[2.5,-.4,.45,3.2]; // Meter rechts der Mitte, du fährst bei 1,5
const FIELD=15,GAP=100,BONUS=[10,6,4],SHARE=[1,.6,.4,.2]; // Fahrer mit dir; Meter zwischen zwei Zwischenzeiten; Bonussekunden im Ziel; Anteil der Bergpunkte für Platz 1 bis 4
const NAMES='Bastian,Clara,Dario,Esther,Falk,Gesa,Henning,Isa,Jasper,Kim,Leif,Maren,Noel,Paula,Ruben,Svea,Till,Ulla,Vito,Wanda'.split(',');
const dice=s=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const tourOf=id=>api.tours().find(q=>q.id===id);
const race=()=>RACES.find(r=>r.id===state().tour?.id);

/* ================= Gegner und ihre Zeiten ================= */
const grades=q=>q.grades_??=q.P.map((_,i)=>{const a=q.P[(i-3+q.N)%q.N],b=q.P[(i+3)%q.N];return(b.y-a.y)/(Math.hypot(b.x-a.x,b.z-a.z)||1)*100});
/* Zwischenzeiten alle GAP Meter, am Ende die Zeit im Ziel. even: immer gleiche Leistung, sonst bergauf mehr und bergab weniger. crr: Rollwiderstand, für dich immer my.crr. boost: Fähigkeiten deines Charakters */
function split(q,w,m,cda,even,len=q.LEN,crr=.004,boost=null){const G=grades(q),out=[0];let d=0,v=6,t=0;
 while(d<len&&t<9e4){const g=G[(d/q.STEP|0)%q.N],n=Math.max(1.2,push(v,w*(even?1:g>2?1.08:g<-3?.45:1)*(boost?boost(w,g):1),m,g,cda,1,crr)),e=d+n;
  while(out.length*GAP<=Math.min(e,len))out.push(t+(out.length*GAP-d)/n);if(e>=len){out.end=t+(len-d)/n;return out}d=e;v=n;t++}
 out.end=t;return out}
/* Deine eigene Fahrt mit gleichmäßig w echten Watt, mit den Fähigkeiten deines Charakters */
const mine=(q,w,len=q.LEN)=>{const my=api.my();return split(q,w,my.mass,my.cda,true,len,my.crr,skill.boost)};
const rise=()=>api.rise(); // so viel stärker sind die Gegner beim jetzigen Stand der Geschichte
const timeAt=(s,d,len)=>{const f=d/GAP,i=Math.floor(f);if(d>=len)return s.end;const a=s[i],b=s[i+1]??s.end,span=s[i+1]===undefined?len-i*GAP:GAP;return mix(a,b,clamp((d-i*GAP)/span,0,1))};
const where=(s,t,len)=>{if(t>=s.end)return len+(t-s.end)*6;let a=0,b=s.length-1;while(a<b){const m=(a+b+1)>>1;s[m]<=t?a=m:b=m-1}const e=s[a+1]??s.end,span=s[a+1]===undefined?len-a*GAP:GAP;return a*GAP+(t-s[a])/Math.max(.01,e-s[a])*span};
const field=(id,level)=>{const rnd=dice(id+level+(state().tours?.length||0)),names=[...NAMES].sort(()=>rnd()-.5),ftp=api.ftp();
 return[...CAST.map(c=>({n:c.name,id:c.id,w:Math.round(power(c.id)),kg:c.kg,cda:c.cda})),...Array.from({length:FIELD-1-CAST.length},(_,i)=>{const kg=Math.round(57+rnd()*26);return{n:names[i],kg,w:Math.round(clamp(ftp*(kg/75)**.7*(.62+.36*(i+rnd())/8),kg*1.2,kg*5.4)),cda:.3}})].map(o=>({...o,t:0,b:0}))};
const stageTimes=(q,list,f,seed,len=q.LEN)=>list.map(o=>{const rnd=dice(seed+o.n);return split(q,o.w*f*hold(len/8)*(.97+rnd()*.06),o.kg+8.5,o.cda,false,len)}); // Tagesform plus oder minus drei Prozent
/* Watt, die du im Schnitt für einen Platz brauchst */
const memo={};
function need(r,level){const my=api.my(),key=[r.id,level,my.mass.toFixed(1),my.cda.toFixed(3),my.crr,skill.key(),rise(),api.ftp(),state().tours?.length||0,...CAST.map(c=>Math.round(power(c.id)))].join();if(memo[key])return memo[key];
 const list=field(r.id,level),qs=r.on.map(tourOf),all=list.map(()=>0);qs.forEach(q=>stageTimes(q,list,LEVELS[level][1]*rise(),r.id).forEach((s,i)=>all[i]+=s.end));all.sort((a,b)=>a-b);
 const watt=goal=>{let a=50,b=500;for(let i=0;i<7;i++){const m=(a+b)/2;qs.reduce((t,q)=>t+mine(q,m).end,0)>goal?a=m:b=m}return Math.round((a+b)/10)*5};
 return memo[key]=[watt(all[0]),watt(all[7])]}
/* Watt, um auf einer einzelnen Strecke die Zeit goal zu fahren */
const wattsFor=(q,len,goal)=>{let a=50,b=600;for(let i=0;i<9;i++){const m=(a+b)/2;mine(q,m,len).end>goal?a=m:b=m}return Math.round((a+b)/10)*5};
const climbs=q=>(api.berge()?.on?.(q)||(q.marks||[]).map(([name,to])=>({name,to,points:5}))).filter(c=>c.to<q.LEN); // ohne Bergwertung zählen die Passhöhen

/* ================= Wertungen ================= */
const riders=t=>[{n:'Du',me:true,...t.me},...t.field];
const overall=t=>riders(t).sort((a,b)=>a.t-b.t||!!b.me-!!a.me);
const hills=t=>riders(t).filter(o=>o.b).sort((a,b)=>b.b-a.b||a.t-b.t);
const gap=s=>(s<0?'−':'+')+clock(Math.abs(s)+.5);

/* ================= Unterwegs ================= */
let armed=null,now=null; // armed: gewählte Etappe, wartet auf den Start; now: die laufende Etappe
/* Einzelnes Rennen. o: {q, len, field, f, seed, title, end}, f ist die Leistung der Gegner als Anteil ihrer Schwelle. end bekommt {place, time, real, order, got}.
   total: deine Gesamtzeit vor einer Etappe, dann zählen auch die Zeiten t im Feld und die Bergwertungen.
   bows: Meter der Torbögen, an denen auch die Gegner Power-ups bekommen. Jeder Einsatz macht einen Gegner ab dort ein paar Sekunden schneller */
const kicks=(s,g,bows,len,seed)=>{const rnd=dice(seed),out=[];for(const b of bows){const d=b+80+rnd()*900,win=1.5+rnd()*2;if(rnd()>.8||d+400>len)continue;const G=g[(d/g.step|0)%g.length];out.push({t:timeAt(s,d,len),d,kind:G>3?'feder':G<-3?'schwer':rnd()<.5?'turbo':'pfeil'});
  for(let i=Math.ceil(d/GAP);i<s.length;i++)s[i]-=win*clamp((i*GAP-d)/400,0,1);s.end-=win}return out};
const launch=o=>{const S=stageTimes(o.q,o.field,o.f,o.seed,o.len),G=Object.assign([...grades(o.q)],{step:o.q.STEP}),K=S.map((s,i)=>kicks(s,G,o.bows||[],o.len,o.seed+i));now={...o,opp:o.field.map((x,i)=>({...x,s:S[i],kicks:K[i],c:ALLC.findIndex(c=>c.id===x.id)})),mine:[0],real:0,told:-99,tops:o.total===undefined?[]:climbs(o.q).filter(c=>c.to<=o.len).map(c=>({...c})),got:0,b:o.field.map(()=>0)};shown=null};
function begin(){
 const t=state().tour,r=race(),q=tourOf(r.on[t.stage]),S=stageTimes(q,t.field,LEVELS[t.level][1]*rise(),t.seed+t.stage);
 now={q,len:q.LEN,stage:t.stage,opp:t.field.map((o,i)=>({...o,s:S[i],c:ALLC.findIndex(c=>c.id===o.id)})),mine:[0],real:0,tops:climbs(q).map(c=>({...c})),got:0,b:t.field.map(()=>0)};
 const lead=t.stage&&overall(t)[0].me,king=t.stage&&hills(t)[0]?.me;if(lead||king)api.wear(lead?'gelb':'kuppe');
 say('Etappe '+(t.stage+1)+', '+q.name+': Los geht’s!'+(lead?' Du trägst das Gelbe Trikot.':king?' Du trägst das Bergtrikot.':''),6000)}
/* Abstand zu einem Gegner in Sekunden, positiv, wenn er vor dir ist */
const ahead=o=>{const t=ride.t,p=where(o.s,t,now.len);if(p>=ride.d)return t-timeAt(o.s,ride.d,now.len);const f=p/GAP,i=Math.min(now.mine.length-1,Math.floor(f)),a=now.mine[i],b=now.mine[i+1]??t,span=now.mine[i+1]===undefined?ride.d-i*GAP:GAP;return-(t-mix(a,b,clamp((p-i*GAP)/Math.max(1,span),0,1)))};
function standing(){const t=now.end?{me:{t:now.total}}:state().tour,l=now.opp.map(o=>({n:o.n,g:ahead(o),t:o.t}));if(now.end&&now.total===undefined)return{l,place:1+l.filter(o=>o.g>0).length};return{l,place:1+l.filter(o=>o.g>0).length,all:1+l.filter(o=>o.t-t.me.t-o.g<0).length}}
let shown=null,shownAt=-9;
const fresh=()=>{if(!shown||Math.abs(ride.t-shownAt)>.9){shown=standing();shownAt=ride.t}return shown};
/* Liste rechts im Bild und Zeile unter dem Höhenprofil */
const board=()=>{if(!now)return null;const s=fresh();return[['Abstand in Minuten',''],...[...s.l,{n:'Du',g:0,me:1}].sort((a,b)=>b.g-a.g||(a.me?-1:1)).map((o,i)=>({...o,i:i+1})).sort((a,b)=>Math.abs(a.g)-Math.abs(b.g)).slice(0,7).sort((a,b)=>a.i-b.i).map(o=>[o.i+'. '+String(o.n).replace(/[<>&]/g,' '),o.me?'':gap(-o.g),o.me])]};
const status=()=>{if(!now)return null;const s=fresh();if(now.end)return now.title+': Platz '+s.place+(s.all?' · Gesamt: Platz '+s.all:' von '+(now.opp.length+1));return'Etappe '+(now.stage+1)+': Platz '+s.place+' · Gesamt: Platz '+s.all};
function tick(dt){
 if(!now){if(!armed)return;const id=api.way();if(id!==armed){armed=null;return}if(ride.test||ride.d>40)return;begin()}
 if(ride.test||api.way()!==now.q.id){drop();return}
 const t=ride.t;if(live.trainer)now.real+=dt;
 while(now.mine.length*GAP<=Math.min(ride.d,now.len))now.mine.push(t-(ride.d-now.mine.length*GAP)/Math.max(1,ride.v));
 for(const o of now.opp)while(o.kicks?.length&&o.kicks[0].t<=t){const k=o.kicks.shift();if(Math.abs(k.d-ride.d)<120&&t-now.told>15){now.told=t;const P=api.powerups?.();P?.auch(o.n,k.kind);say(o.n+' setzt ein Power-up ein: '+(P?.KINDS[k.kind].name||'')+'!',3000)}}
 for(const c of now.tops)if(!c.done&&ride.d>=c.to){c.done=true;const at=t-(ride.d-c.to)/Math.max(1,ride.v),l=[[at,-1],...now.opp.map((o,i)=>[timeAt(o.s,c.to,now.len),i])].sort((a,b)=>a[0]-b[0]);
  l.slice(0,4).forEach(([,i],k)=>{const p=Math.round(c.points*SHARE[k]);if(i<0)now.got+=p;else now.b[i]+=p});const k=l.findIndex(x=>x[1]<0),p=k<4?Math.round(c.points*SHARE[k]):0;
  say('Bergwertung '+c.name+': Platz '+(k+1)+(p?', '+p+(p===1?' Bergpunkt':' Bergpunkte'):'')+'.',6000);sound.ping(k?'runde':'sieg')}
 api.stage(now.opp.map((o,i)=>{const d=where(o.s,t,now.len),row=(i>>1)-now.opp.length/4; // am Start stehen alle auf einem Fleck, zu sehen ist eine Aufstellung in zwei Reihen, die sich auf den ersten 300 Metern auflöst
  return{c:ALLC[o.c]||o.guest,n:o.n,d:d-row*2.8*clamp(1-d/300,0,1),v:o.s.end<t?6:where(o.s,t+1,now.len)-d,lane:LANES[i%LANES.length]}}),t<3,true);
 if(ride.d>=now.len)arrive(t-(ride.d-now.len)/Math.max(1,ride.v))}
function arrive(time){
 if(now.end){const n=now;now=null;api.done();return n.end({place:1+n.opp.filter(o=>o.s.end<time).length,time,real:n.real,got:n.got,order:n.opp.map((o,i)=>({n:o.n,time:o.s.end,b:n.b[i]}))})}
 const t=state().tour,r=race(),{q,opp,b,got,stage}=now,counts=now.real>time*.98;now=null;armed=null;api.done();
 if(!counts)return say('Etappe zu Ende. In der Rundfahrt zählt sie nur, wenn du sie ganz mit Trainer fährst.',9000);
 const l=[{time,me:true},...opp.map((o,i)=>({time:o.s.end,i}))].sort((a,b)=>a.time-b.time),place=l.findIndex(x=>x.me)+1,before=t.stage?overall(t)[0].n:null;
 l.forEach((x,k)=>{const o=x.me?t.me:t.field[x.i];o.t+=x.time-(BONUS[k]||0);o.b+=x.me?got:b[x.i]});
 const f=LEVELS[t.level][2],pay=[],give=(n,text)=>{const c=konto.earn(Math.round(n*f/5)*5,text);if(c)pay.push(c)};
 t.stage++;const G=overall(t),all=G.findIndex(o=>o.me)+1,H=hills(t),first=l.find(x=>x.i!==undefined);
 t.log.push({name:q.name,time,place,all,got,win:place===1?'Du':t.field[l[0].i].n,by:place===1?first.time-time:time-l[0].time});t.at=Date.now();
 if(t.stage>=r.on.length){t.done=true;t.end={all,hill:H.findIndex(o=>o.me)+1};s_().tours=[{id:t.id,level:t.level,at:t.at,all,hill:t.end.hill},...(s_().tours||[])].slice(0,30)}
 keep(); // erst merken, dann auszahlen
 give(40+([60,40,20][place-1]||0),r.name+', Etappe '+t.stage);konto.count('etappe');t.got=[];
 if(t.done){const n=r.on.length;if(all<=3)give(n*[100,60,40][all-1],r.name+', Gesamtrang '+all);if(H[0]?.me)give(n*50,r.name+', Bergwertung');
  if(t.level){if(all===1&&konto.unlock('muster:gelb'))t.got.push('Gelbes Trikot');if(H[0]?.me&&konto.unlock('muster:kuppe'))t.got.push('Bergkönig')}}
 t.coins=pay.reduce((a,c)=>a+c,0);t.note=G[0].me&&before!=='Du'&&!t.done?'Du übernimmst das Gelbe Trikot!':before==='Du'&&!G[0].me&&!t.done?G[0].n+' nimmt dir das Gelbe Trikot ab.':'';keep();
 sound.ping(place===1||t.done&&all===1?'sieg':'rekord');api.show()}
const s_=()=>state();
const drop=()=>{if(now){now=null;api.done()}shown=null};
const reset=()=>drop(); // armed bleibt: Ein Neustart am Anfang der Strecke beginnt die Etappe von vorn

/* ================= Fenster ================= */
let level=1,sure=false;
const badge=(text,c)=>{const e=el('span',{className:'neu',textContent:text});e.style.cssText='background:'+c+';color:#10303a';return e};
const start=()=>{api.only('tour');const t=state().tour,r=race();armed=r.on[t.stage];sure=false;api.go(tourOf(armed));say('Etappe '+(t.stage+1)+': '+tourOf(armed).name+'.'+(live.trainer?'':' Verbinde den Trainer, sonst zählt sie nicht.'),9000);if(api.lobby()&&live.trainer)$('sGo').click()};
const ride_=q=>dec(q.LEN/1000)+' km · '+Math.round(q.up)+' Hm';
function choice(){
 const s=state(),bar=el('div',{className:'bar',role:'group',style:'margin:0 0 12px'},...LEVELS.map(([n],i)=>{const b=el('button',{textContent:n,onclick:()=>{level=i;api.paint()}});b.setAttribute('aria-pressed',i===level);return b}));bar.setAttribute('aria-label','Stärke der Gegner');
 return[el('h3',{textContent:'Neue Rundfahrt'}),el('p',{textContent:'Mehrere Etappen, eine Gesamtzeit. Wer insgesamt am schnellsten ist, trägt das Gelbe Trikot, wer die meisten Bergpunkte sammelt, das Bergtrikot. Gedacht ist eine Etappe am Tag, du kannst dir aber so viel Zeit lassen, wie du willst.'}),
  el('p',{textContent:'Wie stark sollen die Gegner fahren?'}),bar,
  ...RACES.map(r=>{const qs=r.on.map(tourOf),[a,b]=need(r,level);return el('div',{className:'item'},el('b',{textContent:r.name}),el('small',{textContent:r.on.length+' Etappen · '+dec(qs.reduce((x,q)=>x+q.LEN,0)/1000,0)+' km · '+Math.round(qs.reduce((x,q)=>x+q.up,0))+' Hm'}),
   el('p',{style:'margin:4px 0 0',textContent:r.info+'. Für den Sieg brauchst du etwa '+a+' Watt im Schnitt, für Platz 8 etwa '+b+'.'}),
   el('div',{className:'bar'},el('button',{className:'go',textContent:r.name+' beginnen',onclick:()=>{s_().tour={id:r.id,level,stage:0,seed:r.id+Date.now(),field:field(r.id,level),me:{t:0,b:0},log:[],at:Date.now()};keep();api.paint()}})))}),
  ...(s.tours?.length?[el('h3',{textContent:'Gefahrene Rundfahrten'}),table(['Rundfahrt','Gegner','Gesamt','Berg'],s.tours.map(h=>[RACES.find(r=>r.id===h.id)?.name||'',LEVELS[h.level][0],h.all+'.',h.hill?h.hill+'.':'–']))]:[]),
  el('p',{className:'fine',style:'margin-top:12px',textContent:'14 simulierte Gegner, darunter deine sechs Rivalen. Ihre Zeiten stehen beim Start fest und richten sich nicht nach dir. Etappen zählen nur mit Trainer. Das Gelbe Trikot und den „Bergkönig“ für deinen Fahrer gewinnst du ab der Stärke „Sportlich“.'})]}
function view(){
 const t=state().tour;if(!t||!race())return choice();
 const r=race(),n=t.stage,last=t.log.at(-1),G=overall(t),H=hills(t),me=G.findIndex(o=>o.me),rows=G.map((o,i)=>[o,i]).filter(([,i])=>i<5||Math.abs(i-me)<2),q=!t.done&&tourOf(r.on[n]);
 const stand=table(['Platz','Fahrer','Zeit'],rows.map(([o,i])=>[i+1+'',[o.n,...(i?[]:[badge('Gelb','#f7c62f')])],i?gap(o.t-G[0].t):clock(o.t)]));stand.className='liga';rows.forEach(([o],i)=>{if(o.me)stand.tBodies[0].rows[i].className='me'});
 const berg=H.length&&table(['Platz','Fahrer','Bergpunkte'],H.slice(0,5).map((o,i)=>[i+1+'',[o.n,...(i?[]:[badge('Bergtrikot','#bcd0f2')])],o.b+'']));if(berg){berg.className='liga';H.slice(0,5).forEach((o,i)=>{if(o.me)berg.tBodies[0].rows[i].className='me'})}
 const lines=[];if(last){lines.push(last.place===1?'Etappensieg mit '+(last.by<60?dec(last.by)+' s':clock(last.by))+' Vorsprung!':'Platz '+last.place+', '+clock(last.by+.5)+' hinter '+last.win+'.');if(last.got)lines.push(last.got+(last.got===1?' Bergpunkt.':' Bergpunkte.'));if(t.note)lines.push(t.note);
  if(t.done){lines.push('Gesamtrang '+t.end.all+(t.end.hill===1?' und Sieg in der Bergwertung':'')+'.');for(const g of t.got||[])lines.push('„'+g+'“ gehört jetzt dir, du findest es bei Fahrer und Rad.')}if(t.coins)lines.push('+'+coin(t.coins)+'.')}
 return[...(last?[el('div',{className:'loot'},el('h3',{textContent:t.done?(t.end.all===1?'Du gewinnst: '+r.name+'!':r.name+' geschafft!'):'Etappe '+n+': '+last.name}),el('p',{textContent:lines.join(' ')}))]:[]),
  el('h3',{textContent:r.name+', '+LEVELS[t.level][0].toLowerCase()}),
  ...(q?[el('p',{textContent:'Nächste Etappe: '+q.name+', '+ride_(q)+'. '+(climbs(q).length?'Bergwertungen: '+climbs(q).map(c=>c.name).join(', ')+'.':'Keine Bergwertung.')}),el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{className:'go',textContent:now&&now.stage===n?'Etappe '+(n+1)+' neu starten':'Etappe '+(n+1)+' fahren',onclick:start}))]
   :[el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{className:'go',textContent:'Neue Rundfahrt',onclick:()=>{s_().tour=null;keep();api.paint()}}))]),
  ...(n?[el('h3',{textContent:'Gesamtwertung'}),stand,...(berg?[el('h3',{textContent:'Bergwertung'}),berg]:[])]:[]),
  el('h3',{textContent:'Etappen'}),table(['Etappe','Länge','Zeit','Platz'],r.on.map((id,i)=>{const o=t.log[i],q=tourOf(id);return[(i+1)+'. '+q.name,dec(q.LEN/1000)+' km',o?clock(o.time):'–',o?o.place+'.':'–']})),
  ...(t.done?[]:[el('p',{className:'fine',style:'margin-top:12px',textContent:'Die ersten drei jeder Etappe bekommen 10, 6 und 4 Sekunden gutgeschrieben. Brichst du eine Etappe ab, kannst du sie noch einmal fahren.'}),
   el('div',{className:'bar'},el('button',{textContent:sure?'Wirklich aufgeben? Alle Etappen gehen verloren':'Rundfahrt aufgeben',onclick:()=>{if(!sure){sure=true;return api.paint()}sure=false;armed=null;drop();s_().tour=null;keep();api.paint()}}))])]}
/* Rückstand in der Gesamtwertung auf einen Gegner in Sekunden, negativ, wenn du vorn liegst */
const behind=n=>{const o=now&&fresh().l.find(o=>o.n===n);return o?o.g+now.total-o.t:0};
const brief=()=>{const t=state().tour;return t&&!t.done&&race()?race().name+', Etappe '+(t.stage+1)+' von '+race().on.length:''};
return{launch,mine,behind,stageTimes,where,climbs,gap,BONUS,wattsFor,dice,NAMES,tick,reset,view,board,status,brief,RACES,LEVELS,need,field,split,overall,hills,start,begin,get now(){return now},get armed(){return armed},set armed(v){armed=v}}};

/* Gemeinsam starten mit Freunden: Rennen, Training oder Ausfahrt. freunde.js ruft self.treffen(api) auf. Fehlt die Datei, sieht man sich nur unterwegs.

   Einer lädt ein (by), die anderen machen mit, dann stehen alle an der Startlinie (hold hält die Fahrt an) und der Einladende gibt den Start frei.
   Danach braucht es ihn nicht mehr: Jeder misst seine eigene Zeit und meldet sie, jeder rechnet sich die Rangliste selbst aus.
   Rennen: alle fahren, was sie können. Ausfahrt: alle bleiben zusammen (pace). Training: jeder fährt die Watt nach seiner eigenen FTP, auf Wunsch bleiben alle zusammen.

   Nachricht k:'t', einmal je Sekunde und bei jeder Änderung: e das Treffen, s eigener Stand, p Fortschritt 0 bis 1, z Sekunden im Ziel, w Watt im Schnitt, q Anteil im Zielbereich, r mit Trainer, n Uhr des Absenders.
   e.go ist der Start nach der Uhr dessen, der eingeladen hat, und gilt nur von ihm. x statt e: abgesagt. */
self.treffen=api=>{
const{el,ride,clamp,dec,clock,note,say,sound,mates,ME,TINTS}=api,$=i=>document.getElementById(i);
const INVITED=0,LINE=1,RIDING=2,DONE=3,OUT=4;
const COUNT=10,LAPS=[1,2,3,5],ROW=3.6,NEAR=60,IDLE=5000; // Sekunden bis zum Start; Meter zwischen zwei Reihen, so weit auseinander zählt noch als Gruppe; ms ohne Treten, bis man herausfällt
const KINDS={rennen:['Rennen','Jeder gegen jeden, der Windschatten zählt'],training:['Training','Alle fahren dieselbe Einheit, jeder mit seinen eigenen Watt'],ausfahrt:['Ausfahrt','Ihr bleibt zusammen, egal wie stark jeder ist']};
const plans=()=>self.workouts?.LIST||[],planOf=id=>plans().find(p=>p.id===id),tourOf=id=>api.tours().find(q=>q.id===id),minutes=p=>Math.round(p.steps.reduce((a,s)=>a+s[0],0)/60);
let ev=null,my=null,others=new Map(),last=0; // ev: das Treffen; my: eigener Stand; others: Kennung -> Stand der anderen; last: zuletzt gezählte Sekunde
const old=new Set(); // vergangene Treffen, falls noch jemand davon spricht
const now=()=>performance.now(),started=()=>!!ev?.go&&now()>=ev.go,joined=()=>my&&(my.s===LINE||my.s===RIDING);
const total=()=>ev.len*ev.laps,racing=()=>ev?.art==='rennen';
const active=()=>[...others.values()].filter(o=>(o.in||started())&&(o.s===LINE||o.s===RIDING)),over=()=>started()&&!joined()&&!active().length;

/* ================= Austausch ================= */
const tell=()=>{if(!ev)return;const{id,by,art,on,len,laps,plan,zug,pu}=ev;
 api.send({k:'t',n:Math.round(now()),e:{id,by,art,on,len,laps,plan,zug,pu,...(by===ME&&ev.go?{go:Math.round(ev.go)}:{})},s:my.s,p:+my.p.toFixed(4),z:+my.z.toFixed(2),w:Math.round(my.w),q:+my.q.toFixed(3),r:my.r})};
const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d;
const vet=e=>{if(!e||typeof e!=='object'||!/^[A-Z2-9]{8}$/.test(e.id)||!/^[A-Z2-9]{8}$/.test(e.by)||!Object.hasOwn(KINDS,e.art)||typeof e.on!=='string'||!LAPS.includes(e.laps))return null;
 const q=tourOf(e.on),p=e.art==='training'?planOf(e.plan):null;return{id:e.id,by:e.by,art:e.art,on:e.on,len:q?q.LEN:0,laps:e.laps,plan:p?.id||'',zug:e.art==='ausfahrt'||e.art==='training'&&e.zug===true,pu:e.art==='rennen'&&e.pu===true,go:0,
  strange:!q||Math.abs(q.LEN-e.len)>1.5||e.art==='training'&&!p}}; // Strecke oder Training fehlt in dieser Fassung
const fresh=s=>({s,p:0,z:0,w:0,q:0,r:false,sum:0,t:0,real:0});
function adopt(e){if(ev)old.add(ev.id);ev=e;my=fresh(INVITED);others=new Map();last=0}
function receive(f,m){
 if(typeof m.x==='string'){if(ev?.id===m.x&&ev.by===f.id&&!started())cancel(f.name+' hat abgesagt.');return}
 const e=vet(m.e),s=num(m.s,0,4)|0;if(!e)return;
 if(ev?.id!==e.id){ // ein anderes Treffen
  if(old.has(e.id)||s!==LINE&&s!==RIDING)return;
  if(ev&&!over()&&(joined()||!started())&&!(f.id===e.by&&!ev.go&&!m.e.go&&e.by<ev.by))return; // laden zwei gleichzeitig ein, gilt die kleinere Kennung
  const mine=ev?.by===ME&&!started()&&my.s===LINE;adopt(e);if(mine){api.free();say(f.name+' hat gleichzeitig eingeladen. Das gilt jetzt.',5000)}
  if(e.by===f.id&&!m.e.go)invited(f)}
 const o=others.get(f.id)||{},was=o.s;Object.assign(o,{name:f.name,tint:TINTS[f.lane],s,p:num(m.p,0,1),z:num(m.z,0,1e6),w:num(m.w,0,2500),q:num(m.q,0,1),r:m.r===true,f});if(s===RIDING||s===DONE||s===LINE&&started())o.in=true;others.set(f.id,o);
 if(f.id===ev.by&&Number.isFinite(m.e.go)){const lag=Math.min(f.lag??1/0,now()-num(m.n,0,1e12)),go=m.e.go+lag;if(!started()&&Math.abs(go-ev.go)>5){const first=!ev.go;ev.go=go;if(first)paint()}}
 if(s===DONE&&was===RIDING&&my.s!==INVITED&&my.s!==OUT)news(o);if(was!==s)paint();else refresh()}
const news=o=>{if(my.s===RIDING)say(o.name+' ist im Ziel'+(ev.art==='training'?'.':', '+clock(o.z)+'.'),5000);if(over())note({title:'Alle sind im Ziel',text:'Das Ergebnis steht unter „Mit Freunden“'})};
function gone(f){const o=others.get(f.id);if(o){if(o.s!==DONE)o.s=OUT;o.f=null}
 if(ev&&ev.by===f.id&&!started())cancel(f.name+' ist nicht mehr da, der Start fällt aus.');else paint()}
function cancel(text,left){const was=joined()&&!left;old.add(ev.id);ev=my=null;others=new Map();if(was)api.free();if(text){if(api.lobby)note({title:text});else say(text,7000)}paint()}

/* ================= Ablauf ================= */
const random=()=>api.random(8);
function invite(){const q=tourOf(pick.on),p=pick.art==='training'?planOf(pick.plan):null;if(!q||pick.art==='training'&&!p)return;
 adopt({id:random(),by:ME,art:pick.art,on:q.id,len:q.LEN,laps:pick.art==='training'?1:pick.laps,plan:p?.id||'',zug:pick.art==='ausfahrt'||pick.art==='training'&&pick.zug,pu:pick.art==='rennen'&&pick.pu,go:0});line()}
function line(){my=fresh(LINE);last=0;api.start(tourOf(ev.on));if(ev.art==='rennen')api.extras(ev.pu);else if(ev.zug)api.extras(false);tell();paint()} // an die Startlinie
function accept(){if(!ev||ev.strange||started()||joined())return;line()}
function decline(){if(!ev||started()||joined())return;my.s=OUT;tell();paint()}
function quit(){ // aussteigen oder absagen
 if(!ev||!joined())return;if(ev.by===ME&&!started()){api.send({k:'t',x:ev.id});return cancel('')}
 out('Du bist ausgestiegen.')}
function out(text){my.s=OUT;my.w=my.t?my.sum/my.t:0;if(text)api.free();else api.extras(null);tell();if(text)say(text,5000);paint()}
const waiting=()=>[...others.values()].filter(o=>o.f&&o.s===LINE);
function release(){if(ev?.by!==ME||ev.go||my.s!==LINE||!waiting().length)return;ev.go=now()+COUNT*1000;tell();paint()}
function begin(){
 my.s=RIDING;my.last=0;for(const o of others.values())if(o.s===LINE)o.in=true;
 sound.ping('los');if(ev.art!=='rennen')api.free(true); // im Rennen bleiben die anderen Fahrer weg
 if(ev.art==='training'){api.startWork(planOf(ev.plan));my.work=false}
 say(ev.art==='training'?'Los geht’s! '+planOf(ev.plan).name+'.':'Los! '+dec(total()/1000)+' km bis ins Ziel.',4000);tell();paint()}
function arrive(z){
 my.s=DONE;my.p=1;my.z=z;my.r=my.real>my.t*.98;if(ev.art!=='training')my.w=my.t?my.sum/my.t:0;tell();
 if(ev.art==='training'){note({title:over()?'Alle sind fertig':'Du bist fertig',text:'Das Ergebnis steht unter „Mit Freunden“'});return paint()}
 const place=1+rows().findIndex(o=>o.me);sound.ping(!racing()||place===1?'sieg':'rekord');if(racing()&&place===1)api.emote('jubeln');api.free();paint();api.show()}
function tick(dt){
 if(!ev)return;
 if(joined()&&(api.way!==ev.on||ride.test||ride.done||my.s===RIDING&&ride.t<my.last-.5)){if(my.s===LINE&&ev.by===ME&&!started()){api.send({k:'t',x:ev.id});return cancel('',true)}return out('')} // andere Strecke, Neustart oder Ende
 if(my.s===LINE){
  if(!ev.go)return;const left=Math.ceil((ev.go-now())/1000);if(left>0){if(left!==last){last=left;if(left<=5)sound.ping('schritt');hud()}return}begin()}
 if(my.s!==RIDING){if(started()&&my.s===INVITED&&!last){last=1;paint()}return}
 my.last=ride.t;if(!api.paused){my.t+=dt;my.sum+=api.watt*dt;if(api.trainer)my.real+=dt}
 if(ev.art==='training'){const w=api.work();if(w?.plan.id===ev.plan){my.work=true;const st=w.plan.steps;my.p=clamp((st.slice(0,w.i).reduce((a,s)=>a+s[0],0)+w.t)/st.reduce((a,s)=>a+s[0],0),0,1);return}
  const o=ride.trainings.at(-1);if(!my.work||o?.id!==ev.plan||!o.done)return out('Du hast das Training beendet. Die anderen fahren weiter.');
  const add=k=>o.parts.reduce((a,p)=>a+p[k],0);my.w=add('w')/Math.max(1,add('t'));my.q=add('on')?add('hit')/add('on'):0;return arrive((now()-ev.go)/1000)}
 my.p=clamp(ride.d/total(),0,1);if(ride.d>=total())arrive((now()-ev.go)/1000-(ride.d-total())/Math.max(1,ride.v))}

/* ================= Zusammenbleiben =================
   Jeder rechnet sein Tempo aus seinen eigenen Watt und zieht es dann zur Mitte der Gruppe hin. Weil das alle tun, fährt die Gruppe so schnell wie der Durchschnitt.
   Gefahren wird in Zweierreihen. Wer nicht tritt, rollt aus und wird wieder herangeholt, sobald er weitertritt */
const where=f=>f.d+f.v*clamp((now()-f.lag-f.at)/1000,0,1.2);
let lazy=0; // seit wann du nicht mehr trittst
const pack=()=>[{id:ME,d:ride.d,v:ride.v},...active().filter(o=>o.s===RIDING&&o.f?.state===1&&Number.isFinite(o.f.d)&&now()-o.f.heard<3000&&!(o.f.lazy&&now()-o.f.lazy>IDLE)).map(o=>({id:o.f.id,d:where(o.f),v:o.f.v}))].sort((a,b)=>a.id<b.id?-1:1);
const slot=(l,id)=>l.findIndex(o=>o.id===id);
function pace(v,dt){ // liefert das neue Tempo oder null, wenn gerade nichts zu ziehen ist
 if(!ev?.zug||my.s!==RIDING)return null;if(api.watt>15)lazy=0;else lazy||=now();if(lazy&&now()-lazy>IDLE)return null;
 const l=pack();if(l.length<2)return null;l.forEach((o,i)=>o.off=-(i>>1)*ROW);
 const close=o=>l.filter(q=>Math.abs(q.d-o.d)<NEAR),hub=l.reduce((a,b)=>{const x=close(a).length,y=close(b).length;return y>x||y===x&&b.d>a.d?b:a}),g=close(hub),mean=k=>g.reduce((a,o)=>a+k(o),0)/g.length; // die größte Gruppe zählt, bei Gleichstand die vordere
 const me=l.find(o=>o.id===ME),gap=mean(o=>o.d-o.off)+me.off-ride.d;return Math.max(0,v+(mean(o=>o.v)+clamp(gap*.4,-2.5,6)-v)*Math.min(1,dt*2))}
/* Seite eines Freundes in der Zweierreihe. Du selbst fährst immer bei 1,5 */
const lane=f=>{if(!ev?.zug||!joined()||!others.get(f.id)?.in)return null;const l=[ME,...active().map(o=>o.f?.id).filter(Boolean)].sort(),a=l.indexOf(ME)&1,b=l.indexOf(f.id)&1;return a===b?1.5:a?.55:2.45};

/* ================= Rangliste ================= */
const rows=()=>{const all=[...(my&&my.s!==INVITED&&(my.s!==OUT||my.t)?[{...my,name:'Du',me:true,d:ride.d}]:[]),...[...others.values()].filter(o=>o.in).map(o=>({...o,d:o.f&&Number.isFinite(o.f.d)?where(o.f):o.p*total()}))];
 const rank=o=>o.s===DONE?0:o.s===OUT?2:1;return all.sort((a,b)=>rank(a)-rank(b)||(a.s===DONE?a.z-b.z:b.d-a.d))};
const far=m=>Math.abs(m)<.5?'0 m':(m<0?'−':'+')+(Math.abs(m)<1000?Math.round(Math.abs(m))+' m':dec(Math.abs(m)/1000)+' km');
const board=()=>{if(ev&&my.s===LINE)return[['Am Start',''],['Du','',1],...waiting().map(o=>[o.name,''])];if(!racing()||my.s!==RIDING)return null;return[['Rennen',''],...rows().map((o,i)=>['<i class="pip" style="background:'+(o.me?'#ff5a3c':o.tint)+'"></i>'+(o.s===OUT?'':i+1+'. ')+o.name,o.me?'':o.s===DONE?clock(o.z):o.s===OUT?'raus':far(o.d-ride.d),o.me])]};
const status=()=>{if(!ev||my.s!==RIDING)return null;const left=ev.art==='training'?'':' · noch '+dec(Math.max(0,total()-ride.d)/1000)+' km',l=racing()?rows():[];return KINDS[ev.art][0]+' mit Freunden'+(racing()?' · Platz '+(1+l.findIndex(o=>o.me))+' von '+l.length:'')+left};
const placeOf=f=>{if(!racing()||my.s!==RIDING||!others.get(f.id)?.in)return'';const o=others.get(f.id);return o.s===DONE?'im Ziel, '+clock(o.z):o.s===OUT?'ausgestiegen':(1+rows().findIndex(q=>q.f===f))+'. · '+far(where(f)-ride.d)};
function table(){const l=rows(),done=o=>o.s===DONE,state=o=>o.s===OUT?'ausgestiegen':Math.round(o.p*100)+' %',top=l.find(done),watt=o=>o.w?Math.round(o.w)+' W':'–',who=o=>[o.name,...(done(o)&&!o.r?[el('small',{textContent:'ohne Trainer'})]:[])];
 const t=ev.art==='rennen'?api.table(['Platz','Fahrer','Zeit','Ø Watt'],l.map((o,i)=>[done(o)?i+1+'':'–',who(o),done(o)?o===top?clock(o.z):'+'+dec(o.z-top.z)+' s':state(o),done(o)?watt(o):'–'])):
  ev.art==='ausfahrt'?api.table(['Fahrer','Zeit','Ø Watt'],l.map(o=>[who(o),done(o)?clock(o.z):state(o),done(o)?watt(o):'–'])):
  api.table(['Fahrer','Ø Watt','Im Zielbereich'],l.map(o=>[who(o),done(o)?watt(o):state(o),done(o)?Math.round(o.q*100)+' %':'–']));
 t.className='liga wertung'+(racing()?' platz':'');l.forEach((o,i)=>{if(o.me)t.tBodies[0].rows[i].className='me'});return t}

/* ================= Fenster „Mit Freunden fahren“ ================= */
const pick={art:'rennen',on:'wein',laps:1,plan:'',zug:true,pu:false};
const title=()=>KINDS[ev.art][0]+(ev.art==='training'?' „'+(planOf(ev.plan)?.name||'')+'“':''),what=()=>{const q=tourOf(ev.on);if(!q)return'';return q.name+(ev.art==='training'?' · '+minutes(planOf(ev.plan)||{steps:[]})+' Minuten':(ev.laps>1?', '+ev.laps+' Runden':'')+' · '+dec(total()/1000)+' km · '+Math.round(q.up*ev.laps)+' Hm')+(ev.art==='training'&&ev.zug?' · ihr bleibt zusammen':'')+(ev.pu?' · mit Power-ups':'')};
const chips=(label,opts,on,f)=>{const b=el('div',{className:'bar',role:'group',style:'margin:0 0 4px'},...opts.map(([v,t])=>{const e=el('button',{textContent:t,onclick:()=>f(v)});e.setAttribute('aria-pressed',v===on);return e}));b.setAttribute('aria-label',label);return el('div',{},el('h4',{textContent:label}),b)};
const check=(name,text,key)=>{const i=el('input',{type:'checkbox',checked:pick[key],onchange:()=>pick[key]=i.checked});return el('label',{className:'set'},el('span',{},el('b',{textContent:name}),el('small',{textContent:text})),i)};
const set=(k,v)=>{pick[k]=v;api.draw()};
function form(){
 const all=api.groups(),q=tourOf(pick.on)||api.tours()[0],T=plans();pick.on=q.id;if(!planOf(pick.plan))pick.plan=T[0]?.id||'';
 const route=el('select',{onchange:e=>set('on',e.target.value)},...all.map(([land,l])=>el('optgroup',{label:land},...l.map(r=>el('option',{value:r.id,textContent:r.name+' · '+dec((r.len||r.LEN)/1000)+' km · '+Math.round(r.up)+' Hm',selected:r.id===pick.on})))));
 const plan=el('select',{onchange:e=>set('plan',e.target.value)},...(self.workouts?.GOALS||[]).map(([id,name])=>el('optgroup',{label:name},...T.filter(p=>p.goal===id).map(p=>el('option',{value:p.id,textContent:p.name+' · '+minutes(p)+' min',selected:p.id===pick.plan})))));
 const kinds=Object.entries(KINDS).filter(([k])=>k!=='training'||T.length),able=[...mates.values()].filter(f=>f.meets),late=[...mates.values()].filter(f=>!f.meets);
 return[el('h3',{textContent:'Zusammen starten'}),chips('Was wollt ihr fahren?',kinds.map(([k,[n]])=>[k,n]),pick.art,v=>set('art',v)),el('p',{textContent:KINDS[pick.art][1]+'.'}),
  ...(pick.art==='training'?[el('label',{className:'wide'},'Training',plan)]:[]),el('label',{className:'wide'},'Strecke',route),
  ...(pick.art==='training'?[check('Zusammenbleiben','Ihr fahrt nebeneinander, auch wenn eure Watt weit auseinanderliegen. Bestzeiten zählen dabei nicht.','zug')]:[chips('Runden',LAPS.map(n=>[n,n+'']),pick.laps,v=>set('laps',v))]),
  ...(pick.art==='rennen'&&api.hasExtras()?[check('Power-ups','Kurze Vorteile an den Torbögen','pu')]:[]),
  ...(late.length?[el('p',{className:'fine',textContent:late.map(f=>f.name).join(', ')+' muss die Seite erst neu laden, um mitmachen zu können.'})]:[]),
  el('div',{className:'bar'},el('button',{className:'go',textContent:able.length>1?'Alle einladen':'Einladen',disabled:!able.length,onclick:invite})),el('p',{className:'fine',textContent:'Du fährst sofort an die Startlinie und gibst den Start frei, sobald die anderen da sind. Eine laufende Fahrt wird vorher gespeichert.'})]}
let live=null; // Rangliste im offenen Fenster
const refresh=()=>{if(live?.isConnected)live.replaceChildren(table())};
const people=()=>{const l=[...others.values()].filter(o=>o.f),say_=o=>o.name+(o.s===LINE?' ist am Start':o.s===OUT?' ist nicht dabei':' überlegt noch');return(l.length?l.map(say_).join(', '):'Noch niemand hat geantwortet')+'.'};
function view(){
 if(!ev)return form();const host=mates.get(ev.by)?.name||'Jemand',b=(t,f,go)=>el('button',{textContent:t,className:go?'go':'',onclick:f}),head=el('h3',{textContent:title()}),info=el('p',{textContent:what()});live=null;
 if(!started()){
  if(ev.strange)return[el('div',{className:'loot'},head,el('p',{textContent:host+' lädt dich ein, aber deine Fassung der App kennt die Strecke oder das Training nicht. Lade die Seite neu, dann klappt es.'}))];
  if(my.s===LINE)return[el('div',{className:'loot'},head,info,el('p',{textContent:people()}),el('p',{textContent:ev.go?'Gleich geht es los!':ev.by===ME?'Den Start gibst du auf der Strecke frei.':'Den Start gibt '+host+' frei.'}),el('div',{className:'bar'},...(ev.by===ME&&!ev.go?[Object.assign(b('Start freigeben',()=>{api.close();release()},true),{disabled:!waiting().length})]:[]),b(ev.by===ME?'Absagen':'Aussteigen',quit)))];
  return[el('div',{className:'loot'},el('h3',{textContent:host+' lädt dich ein: '+title()}),info,el('p',{textContent:KINDS[ev.art][1]+'. Eine laufende Fahrt wird gespeichert und endet.'}),el('div',{className:'bar'},b(my.s===OUT?'Doch mitmachen':'Mitmachen',accept,true),...(my.s===OUT?[]:[b('Nicht jetzt',()=>{decline();api.close()})])))]}
 const end=over(),res=[head,info,live=el('div',{},table())];
 if(my.s===INVITED||my.s===OUT&&!my.t)return end?form():[el('div',{className:'loot'},...res,el('p',{className:'fine',textContent:'Die anderen fahren gerade. Beim nächsten Start kannst du wieder dabei sein.'}))];
 return[el('div',{className:'loot'},...res,...(joined()?[el('div',{className:'bar'},b('Aussteigen',quit))]:end?[]:[el('p',{className:'fine',textContent:'Die Liste läuft weiter, bis alle fertig sind.'})])),...(end?form():[])]}

/* ================= Unterwegs ================= */
document.head.append(el('style',{textContent:`
#treff{border:4px solid var(--ink);background:#bfe3ef}#treff .stats b{font-size:24px;line-height:1.15}#treff .stats span{font-size:16px}#treff .bar{margin-top:8px}#treff .bar button{font-size:18px;background:var(--paper)}#treff .bar .go{background:var(--ink);color:#fff}#treff button:disabled{opacity:.5}#treff small{margin-left:8px;font-size:13px;font-weight:500}
#rank .pip{display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid var(--ink);margin-right:6px}#dFreunde .loot td small{display:block;font-weight:500;font-size:13px}#dFreunde .wertung :is(th,td){white-space:nowrap}#dFreunde .platz :is(th,td):nth-child(2){text-align:left;white-space:normal}#dFreunde [aria-pressed=true]{background:var(--ink);color:#fff}
@media(hover:none){#treff small{display:none}}@media(max-height:760px){.low:has(#treff:not([hidden])) .prof{display:none}}
@media(min-width:561px) and (min-height:481px){body.wettfahrt #mates{display:none}}
`}));
const box=el('div',{id:'treff',className:'wo',hidden:true}),hT=el('b',{role:'status'}),hS=el('span'),yes=el('button',{className:'go'}),no=el('button');box.setAttribute('role','group');box.setAttribute('aria-label','Zusammen starten');
const key=k=>{const s=el('small',{textContent:k});s.setAttribute('aria-hidden','true');return s};
box.append(el('div',{className:'stats'},hT,hS),el('div',{className:'bar'},yes,no));$('duel').before(box);
yes.onclick=()=>{answer(true);yes.blur()};no.onclick=()=>{if(joined())quit();else answer(false);no.blur()};
const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
function hud(){
 document.body.classList.toggle('wettfahrt',!!ev&&(my.s===LINE||racing()&&my.s===RIDING));
 const ask=ev&&my.s===INVITED&&!ev.strange&&!started(),wait=ev&&my.s===LINE;box.hidden=!ask&&!wait;if(box.hidden)return;const host=mates.get(ev.by)?.name||'Jemand';
 if(ask){put(hT,host+' lädt dich ein: '+title());put(hS,what()+'. Deine Fahrt wird gespeichert und endet.');yes.hidden=no.hidden=yes.disabled=false;yes.replaceChildren('Mitmachen',key('J'));no.replaceChildren('Nicht jetzt',key('N'));return}
 const left=ev.go?Math.max(0,Math.ceil((ev.go-now())/1000)):0;put(hT,ev.go?'Start in '+left:title());put(hS,ev.go?what():people()+(ev.by===ME?'':' '+host+' gibt den Start frei.'));
 yes.hidden=ev.by!==ME||!!ev.go;yes.disabled=!waiting().length;yes.replaceChildren('Start freigeben',key('J'));no.hidden=!!ev.go;no.replaceChildren(ev.by===ME?'Absagen':'Aussteigen')}
const answer=y=>{if(!ev||started())return false;if(my.s===INVITED&&!ev.strange){y?accept():decline();return true}if(y&&my.s===LINE&&ev.by===ME&&!ev.go&&waiting().length){release();return true}return false};
function invited(f){sound.ping('duell');if(api.lobby&&!document.querySelector('dialog[open]'))api.show();else if(api.lobby)note({title:f.name+' lädt dich ein',text:'Öffne „Mit Freunden“, um mitzumachen'})}
const paint=()=>{hud();api.draw()};
const brief=()=>!ev||over()?'':my.s===INVITED&&!started()?(mates.get(ev.by)?.name||'Jemand')+' lädt dich ein!':my.s===LINE?'Du stehst am Start':'';
return{tick,receive,gone,tell,view,answer,pace,lane,board,status,brief,placeOf,quit,release,
 leave(){if(!ev)return;if(ev.by===ME&&!started())api.send({k:'t',x:ev.id});cancel('')},
 get ev(){return ev},get my(){return my},get others(){return others},get hold(){return!!ev&&my.s===LINE},get busy(){return!!ev&&joined()},get racing(){return racing()&&joined()},rows,pick,invite,accept}};

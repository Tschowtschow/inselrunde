/* Sprint- und Bergtrikots: Jede Ortsdurchfahrt hat eine Sprintwertung, jeder Anstieg eine Bergwertung, und wer in der Bestenliste vorn liegt, trägt das Trikot.

   Sprints: 300 m ab dem Ortsschild, in jede Richtung einer. Sie entstehen aus den Ortsschildern (borders), neue Orte bekommen ihre Wertung also von selbst.
   Anstiege: Strecke und Zeit kommen aus bergwertung.js, hier geht es nur um die Bestenliste.
   In den Listen stehen deine Bestzeit, die Bestzeiten deiner Freunde aus freunde.js und die sechs Rivalen aus karriere.js mit gerechneten Zeiten.
   Es zählen nur Zeiten mit Trainer. Das Trikot trägst du bis zum Ende der Fahrt, bis du an der nächsten Wertung derselben Art nicht vorn liegst oder bis ein Freund deine Zeit schlägt.
   Zwei Schalter in den Einstellungen: cfg.trikots nur hierfür, cfg.wettkampf für alle kleinen Wettkämpfe zusammen. Sind sie aus, werden Zeiten still weiter gemerkt.

   Schnittstelle, in index.html heißt das Objekt wertung:
     tick(dt,was)      in jedem Schritt der Fahrt, nachdem ride.d weitergezählt wurde. was: Streckenmeter davor
     climb(r,c)        nach jedem Anstieg aus bergwertung.js, liefert den Satz für die Meldung
     now()             laufender oder naher Sprint für die Anzeige, sonst null
     leader(k,s)       wer führt: {name,t,me} oder null. k ist 'sprint' oder 'berg', s der Sprint oder der Anstieg
     times(), known(id,t)  eigene Bestzeiten für Freunde, und ob eine fremde Zeit glaubhaft ist
     reset()           neue Fahrt: Trikot ausziehen
     live              der laufende oder nahe Sprint {s,d0,d1,t0,bad} für abschnittsgeist.js. Welcher Geist mitfährt, wählt man hier im Fenster */
self.wertung=api=>{
const{cfg,ride,live,konto,push,clock,dec,sound,borders,berge,at,dirAt,road,el}=api;
const LEN=300,STEP=10,AHEAD=250,KEY=accounts.key('inselrunde-wertung');
const NAME={sprint:'Sprinttrikot',berg:'Bergtrikot'},SHIRT={sprint:'gruen',berg:'berg'},COINS={sprint:20,berg:30};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),flat2=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2;
const show=(k,t)=>k==='sprint'?dec(t)+'\u00a0s':clock(t);

/* ================= Sprints ================= */
const sprints=[];
for(const b of borders){const{r,d,dir}=b,end=d+dir*LEN;if(!r.closed&&(end<0||end>r.LEN))continue; // die Querstraße endet vorher im Ort
 const pts=Array.from({length:LEN/STEP+1},(_,i)=>road(r,d+dir*i*STEP)),p=pts[0],e=pts.at(-1),grade=(e.y-p.y)/LEN*100;
 if(Math.abs(grade)>3||sprints.some(s=>flat2(s.pts[0],p)<900&&flat2(s.pts.at(-1),e)<900))continue; // bergab rollt man nur, steil bergauf ist es kein Sprint
 const x=e.x-p.x,z=e.z-p.z;sprints.push({id:'s'+[p.x,p.z,e.x,e.z].map(v=>Math.round(v/10)).join('_'),name:'Sprint '+b.town,road:api.roadName(r),wind:Math.abs(x)>Math.abs(z)?x>0?'Osten':'Westen':z>0?'Süden':'Norden',len:LEN,grade,pts,q:b.q})}
const twice=f=>{const m=new Map();for(const s of sprints)m.set(s.name,[...(m.get(s.name)||[]),s]);for(const l of m.values())if(l.length>1)f(l)};
twice(l=>{if(new Set(l.map(s=>s.road)).size>1)for(const s of l)s.name+=', '+s.road});
twice(l=>{if(new Set(l.map(s=>s.wind)).size>1)for(const s of l)s.name+=' nach '+s.wind});
twice(l=>l.forEach((s,i)=>{if(i)s.name+=' '+(i+1)}));
const byId=new Map([...sprints.map(s=>[s.id,['sprint',s]]),...berge.all.map(c=>[c.id,['berg',c]])]);

/* ================= Gespeichertes: je Sprint {trainer:{t,at}, regler:{t,at}, n, name} ================= */
let book={};
const read=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');book=o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){console.warn('Wertung:',e.message)}},
 write=()=>{try{localStorage.setItem(KEY,JSON.stringify(book))}catch(e){console.warn('Wertung:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY)read()});
const best=(k,s,real=true)=>k==='berg'?berge.best(s,real):book[s.id]?.[real?'trainer':'regler']||null;
const times=()=>{const o={};for(const[id,[k,s]]of byId){const b=best(k,s);if(b)o[id]=+b.t.toFixed(1)}return o};
const known=(id,t)=>{const q=byId.get(id);return!!q&&Number.isFinite(t)&&t>q[1].len/22&&t<q[1].len*2};

/* ================= Bestenlisten ================= */
/* Zeiten der Rivalen: gerechnet aus Schwelle, Gewicht und Luftwiderstand. Die Tagesform hängt nur am Abschnitt, deshalb führt nicht überall derselbe */
const form=s=>{let a=2166136261;for(const c of s)a=Math.imul(a^c.charCodeAt(0),16777619);a^=a>>>13;a=Math.imul(a,0x5bd1e995);return((a^a>>>15)>>>0)/4294967296};
const KICK={antritt:2.4,vorn:2.1,lauer:2.2},BIKE=8.5; // Sprintleistung als Vielfaches der Schwelle
const sprintTime=(s,c,w)=>{let v=7,d=0,t=0;const m=c.kg+BIKE,dt=.1;for(let i=0;i<60;i++)v=push(v,c.w*1.05,m,0,c.cda,1);while(d<s.len&&t<200){v=push(v,w,m,s.grade,c.cda,dt);d+=v*dt;t+=dt}return t-(d-s.len)/v};
const climbTime=(s,c,f)=>{let t=s.up*4;for(let i=0;i<3;i++)t=berge.estimate(s,c.w*f*api.hold(t),c.kg+BIKE,c.cda);return t};
const memo=new Map();
const rivalTime=(k,s,c)=>{const w=Math.round(c.w),id=s.id+c.id,o=memo.get(id);if(o?.w===w)return o.t;const f=form(id),t=k==='sprint'?sprintTime(s,c,c.w*(KICK[c.art]||2)*(.86+f*.18)):climbTime(s,c,.86+f*.14);memo.set(id,{w,t});return t};
/* Je Aufruf höchstens ein Rivale, true, wenn alle Zeiten da sind: Für die Anzeige beim Fahren, damit kein Bild stockt */
const bald=(k,s)=>{const c=api.rivals().find(c=>memo.get(s.id+c.id)?.w!==Math.round(c.w));if(c)rivalTime(k,s,c);return!c};
const friends=id=>api.friends().filter(o=>o.s.z?.[id]).map(o=>({name:o.name,t:o.s.z[id],uid:o.uid}));
const board=(k,s)=>{const b=best(k,s);return[...(b?[{name:'Du',t:b.t,me:true,at:b.at}]:[]),...friends(s.id),...api.rivals().map(c=>({name:c.name,t:rivalTime(k,s,c),sim:true}))].sort((a,b)=>a.t-b.t||!!b.me-!!a.me)};
const leader=(k,s)=>board(k,s)[0]||null;

/* ================= Trikot ================= */
const on=()=>cfg.wettkampf!==false&&cfg.trikots!==false&&!api.work&&!api.course&&!ride.skill&&!api.racing(); // auch Rennen, Etappen und Trainings haben die Straße für sich
let held={},worn=null; // held: Art -> Abschnitt, an dem du vorn liegst; worn: was du gerade trägst
const wear=k=>{if(worn===k)return;worn=k;api.wear(k?SHIRT[k]:null)};
const lose=k=>{delete held[k];if(worn===k)wear(Object.keys(held)[0]||null)};
/* Nach einer Wertung: Wer führt? r bekommt trikot, damit es in der Zusammenfassung steht */
const award=(k,s,r)=>{if(!on()||r.test)return'';
 if(!r.trainer)return k==='sprint'?' Trikots gibt es nur mit Trainer.':'';
 const l=board(k,s),i=l.findIndex(o=>o.me);if(i<0)return'';
 if(i){const had=held[k];lose(k);return had?' Das '+NAME[k]+' geht an '+l[0].name+' mit '+show(k,l[0].t)+'.':' Platz '+(i+1)+' von '+l.length+', vorn liegt '+l[0].name+' mit '+show(k,l[0].t)+'.'}
 const had=!!held[k];held[k]=s;wear(k);r.trikot=true;
 const c=konto.earn(COINS[k],NAME[k]+': '+s.name,{key:'trikot:'+s.id});if(c&&k==='sprint')konto.count('sprinttrikot');
 return(had?' Du behältst das '+NAME[k]+'!':' Du trägst jetzt das '+NAME[k]+'!')+(c?' +'+c+' Münzen.':'')};
const climb=(r,c)=>{const t=award('berg',c,r);api.news();return t};

/* ================= Während der Fahrt ================= */
const V=new api.T.Vector3(),D=new api.T.Vector3();
let next=null,last=-1,scanT=0,checkT=0,endedAt=-1e9; // next: {s,d0,d1,t0,real,bad}, läuft, sobald t0 gesetzt ist
const matches=(s,d0)=>{for(let i=0;i<s.pts.length;i+=2){const d=d0+i*STEP;if(d>api.end()-5)return i>8;if(flat2(at(d,V),s.pts[i])>225)return false}return true}; // führt der Weg den Sprint entlang, soweit er schon feststeht?
const look=()=>{for(let d=ride.d+2;d<ride.d+AHEAD+30;d+=6){at(d,V);for(const s of sprints){const p=s.pts[0];if(flat2(V,p)>64||Math.abs(V.y-p.y)>6)continue;
  if(dirAt(d,D).dot(s.q)<.6)continue;const d0=d+(p.x-V.x)*D.x+(p.z-V.z)*D.z;if(d0>ride.d&&matches(s,d0))return{s,d0,d1:d0+s.len,real:0}}}return null};
const settle=(o,t)=>{const{s}=o,real=o.real>t*.98,test=ride.test,old=best('sprint',s,real)?.t,rec=!old||t<old,r={id:s.id,name:s.name,t:+t.toFixed(1),rec:rec&&!test,trainer:real,test};endedAt=ride.t;
 if(!test){read();const b=book[s.id]??={};b.n=(b.n||0)+1;b.name=s.name;if(rec)b[real?'trainer':'regler']={t:r.t,at:Date.now()};write();(ride.sprints??=[]).push(r)}
 const geist=api.geist?.(o,r)||'',oft=api.stamm?.()?.ride(s,r)||'',text=award('sprint',s,r);if(rec&&!test)api.news();if(!on()){if(oft)api.say(s.name+'.'+oft,7000);return}
 let m=s.name+' in '+show('sprint',t)+'.';if(test)m+=' Testfahrt, zählt nicht.';else if(old)m+=rec?' Bestzeit, '+dec(old-t)+' s schneller!':' '+dec(t-old)+' s hinter deiner Bestzeit.';
 api.say(m+geist+text+oft,8000);sound.ping(r.trikot||r.stamm===2?'sieg':rec&&!test?'rekord':'runde')};
const reset=()=>{next=null;held={};wear(null);if(ride.t<1)ride.sprints=[]};
const tick=(dt,was)=>{
 if(Math.abs(was-last)>1)next=null;last=ride.d; // Sprung oder neue Fahrt
 if(worn&&!on()){held={};wear(null)}
 if((scanT+=dt)>.5){scanT=0;if(api.course)next=null;else if(!next)next=look();else if(!matches(next.s,next.d0))next=null}
 if((checkT+=dt)>2){checkT=0;for(const k in held){const s=held[k],me=best(k,s)?.t,f=friends(s.id).sort((a,b)=>a.t-b.t)[0];if(f&&!(me<=f.t)){lose(k);api.say(f.name+' war schneller, '+s.name+' in '+show(k,f.t)+'. Das '+NAME[k]+' ist weg.',7000);sound.ping('zweiter')}}}
 const o=next;if(!o)return;const step=Math.max(1e-6,ride.d-was);
 if(o.t0===undefined){if(on())api.line(o.d1);if(ride.d<=o.d0)return;const over=dt*(ride.d-o.d0)/step;o.t0=ride.t-over;o.real=live.trainer?over:0;o.bad=ride.skill||api.boosted();if(on())sound.ping('los')}
 else{if(live.trainer)o.real+=dt;if(ride.skill||api.boosted())o.bad=true;if(on())api.line(o.d1)}
 if(ride.d>=o.d1){next=null;if(!o.bad&&matches(o.s,o.d0))settle(o,ride.t-dt*(ride.d-o.d1)/step-o.t0)}};
const now=()=>{const o=next;if(!o||!on()||o.bad)return null;if(o.t0===undefined)return ride.d<o.d0?{s:o.s,run:false,left:o.d0-ride.d,part:0,lead:leader('sprint',o.s)}:null;
 const part=clamp((ride.d-o.d0)/o.s.len,0,1),t=ride.t-o.t0,lead=leader('sprint',o.s);return{s:o.s,run:true,left:o.d1-ride.d,part,t,lead,gap:lead.t*part-t}}; // gap: Sekunden vor dem Führenden, wenn er gleichmäßig fährt

/* ================= Fenster „Trikots“ unter Fortschritt ================= */
const box=el('dialog',{id:'dTrikot',className:'broad hub'}),body=el('div');box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Fortschritt'}),body);document.body.append(box);
document.head.append(el('style',{textContent:'#dTrikot td button{min-height:40px;padding:4px 12px;background:#f3dfbd;text-align:left}#dTrikot tr.me td{font-weight:700;background:#f3dfbd}#dTrikot small{font-weight:500}.trikot{display:inline-block;border-radius:6px;padding:0 8px;font-weight:700;white-space:nowrap}.trikot.sprint{background:#17803f;color:#fff}.trikot.berg{color:var(--ink);padding-left:30px;background:radial-gradient(circle,#d1302a 0 3.500px,#0000 4px) 6px 50%/11px 11px repeat-y,radial-gradient(circle,#d1302a 0 3.500px,#0000 4px) 16px calc(50% + 5px)/11px 11px repeat-y,#fff;box-shadow:inset 0 0 0 2px #d1302a}#dTrikot .rang :is(th,td):nth-child(2){text-align:left}#dTrikot .rang :is(th,td):first-child{width:4em}'}));
const tag=(k,text=NAME[k])=>el('span',{className:'trikot '+k,textContent:text});
let detail=null;
const who=o=>o.me?'Du':o.name+(o.sim?' (simuliert)':'');
/* Geister (abschnittsgeist.js): wer an einem Abschnitt mitfährt, und die Regel für alle, an denen nichts gewählt ist */
const RULE=[['auto','Wer knapp vor dir liegt'],['ich','Deine Bestzeit'],['freund','Schnellster Freund']];
const ghostRule=()=>!api.jagd?.()?[]:[el('h3',{textContent:'Geisterfahrer'}),el('p',{textContent:cfg.geist?'An jedem Sprint und Anstieg fährt ein Geist mit, sobald es dort eine Aufzeichnung gibt. Hier legst du die Regel fest. Für einen einzelnen Abschnitt wählst du ihn, wenn du oben in der Liste darauf tippst.':'Geisterfahrer sind in den Einstellungen ausgeschaltet.'}),
 ...(cfg.geist?[el('div',{className:'bar',style:'margin:0 0 14px'},...RULE.map(([k,t])=>{const b=el('button',{textContent:t,onclick:()=>{cfg.geistWahl=k;api.cfgSave();paint(true)}});b.setAttribute('aria-pressed',(cfg.geistWahl||'auto')===k);return b}))]:[])];
const ghostPick=s=>{const j=api.jagd?.();if(!j||!cfg.geist)return[];const l=j.list(s),now=j.chosen(s)?.who,fix=j.picked(s);
 if(!l.length)return[el('p',{className:'fine',style:'margin-top:12px',textContent:'Hier gibt es noch keinen Geist. Fahr den Abschnitt einmal ganz, beim nächsten Mal fährt deine Aufzeichnung mit.'})];
 return[el('h3',{textContent:'Dein Geisterfahrer hier'}),el('div',{className:'bar'},...l.map(o=>{const b=el('button',{textContent:(o.name||'Du')+', '+(o.t<60?dec(o.t)+'\u00a0s':clock(o.t)),onclick:()=>{j.pick(s,o.who);paint(true)}});b.setAttribute('aria-pressed',o.who===now);return b})),
  el('p',{className:'fine',style:'margin-top:8px',textContent:l.some(o=>o.who===fix)?'Fest gewählt. Noch einmal antippen, dann gilt wieder die allgemeine Regel.':'Gewählt nach der allgemeinen Regel. Tippe auf einen Namen, um ihn hier festzulegen.'})]};
function view(){
 if(detail){const[k,s]=byId.get(detail),l=board(k,s),reg=best(k,s,false),t=api.ui().table(['Platz','Fahrer','Zeit'],l.map((o,i)=>[i+1+'.',i?[who(o)]:[who(o)+' ',tag(k)],show(k,o.t)]));t.className='rang';l.forEach((o,i)=>{if(o.me)t.tBodies[0].rows[i].className='me'});
  return[el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{textContent:'← Zurück',onclick:()=>{detail=null;paint()}})),el('h3',{textContent:s.name}),el('p',{textContent:k==='sprint'?s.len+' m ab dem Ortsschild':dec(s.len/1000)+' km mit '+dec(s.grade)+' % Steigung'}),t,
   ...(l.some(o=>o.me)?[]:[el('p',{className:'fine',style:'margin-top:12px',textContent:'Hier hast du noch keine Zeit mit Trainer.'+(reg?' Mit dem Wattregler waren es '+show(k,reg.t)+'.':'')})]),...(api.stamm?.()?.detail(s)||[]),...ghostPick(s)]}
 const rows=(k,all)=>all.map(s=>({s,b:best(k,s),f:friends(s.id).length})).filter(o=>o.b||o.f).map(o=>({...o,l:board(k,o.s)})).sort((a,b)=>!!b.b-!!a.b||(b.b?.at||0)-(a.b?.at||0));
 const S=rows('sprint',sprints),B=rows('berg',berge.all),led=l=>l.filter(o=>o.l[0].me).length;
 const list=(k,l)=>l.length?el('div',{className:'wide_'},api.ui().table([k==='sprint'?'Sprint':'Anstieg','Deine Zeit','Platz','Vorn'],l.map(({s,b,l})=>[el('button',{textContent:s.name.replace(/^Sprint /,''),onclick:()=>{detail=s.id;paint()}}),b?show(k,b.t):'–',b?l.findIndex(o=>o.me)+1+'.':'–',l[0].me?tag(k,'Du'):l[0].name+', '+show(k,l[0].t)]))):
  el('p',{textContent:k==='sprint'?'Noch keine Zeit. Fahr mit Trainer durch einen Ort, der Sprint beginnt am Ortsschild.':'Noch keine Zeit. Fahr mit Trainer einen Anstieg ganz hinauf.'});
 const off=cfg.wettkampf===false||cfg.trikots===false;
 return[api.ui().tiles([['Sprints vorn',led(S)+'',' von '+sprints.length],['Anstiege vorn',led(B)+'',' von '+berge.all.length],...(api.stamm?.()?[['Stammfahrer',api.stamm().titles()+'','mal']]:[])]),
  ...(off?[el('p',{},el('b',{textContent:'Die Trikots sind gerade ausgeschaltet. '}),'Deine Zeiten werden trotzdem gemerkt. '),el('div',{className:'bar',style:'margin:0 0 14px'},el('button',{className:'go',textContent:'Trikots einschalten',onclick:()=>{api.enable();paint()}}))]:[]),
  el('p',{textContent:'Wer in der Bestenliste vorn liegt, trägt das Trikot. In der Liste stehen du, deine Freunde und sechs simulierte Rivalen. Es zählen nur Zeiten mit Trainer.'}),
  el('h3',{},tag('sprint')),list('sprint',S),el('h3',{},tag('berg')),list('berg',B),...(api.stamm?.()?.section(id=>{detail=id;paint()})||[]),...ghostRule(),
  el('p',{className:'fine',style:'margin-top:12px',textContent:'Zeiten deiner Freunde erscheinen, sobald ihr einmal verbunden wart und sie ihre Bestleistungen teilen.'})]}
function paint(stay){const y=box.scrollTop;body.replaceChildren(...view());box.scrollTop=stay===true?y:0}
function open(){detail=null;paint();if(!box.open)box.showModal()}
box.addEventListener('close',()=>api.closed());
return{tick,climb,now,get live(){return next},leader,bald,times,known,reset,open,board,sprints,tag,on,byId,get held(){return held},get worn(){return worn},get busy(){return!!next&&next.t0!==undefined||ride.t-endedAt<6&&ride.t>=endedAt}}};

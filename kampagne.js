/* Kampagne der Karriere: Missionen in Kapiteln, mit Dialogszenen davor und danach und Funk während der Fahrt.

   Eine Mission steht in kapitel.js als Datensatz. typ bestimmt den Ablauf:
     fahrt    ankommen, ohne Vorgabe
     zeit     das Ziel in einer Zeit erreichen. f: Anteil der FTP, aus dem die Zeit gerechnet wird
     mit gegen: gegen die Uhr dieses Rivalen, der vorsprung Sekunden vor dir gestartet ist
     training Vorgaben eines Workouts treffen. steps wie bei PLANS in index.html
     liga     das nächste Ligarennen, goal: mindestens dieser Platz
     duell    gegen einen Rivalen, von from über len Meter. f: Anteil seiner Leistung, sonst .95
     folgen   an der Seite von wen bleiben, der gleichmäßig mit f mal deiner FTP fährt. Mehr als 40 m Rückstand sind höchstens rest Sekunden erlaubt
     jagd     wen einholen, der mit f mal deiner FTP fährt und vorsprung Sekunden früher losgefahren ist, bevor die Strecke zu Ende ist
     locker   höchstens f mal deine FTP treten, darüber sind insgesamt rest Sekunden erlaubt
     flucht   mit vorsprung Sekunden starten und sich von wen (Fahrer oder Eintrag aus HINTEN) nicht einholen lassen
     sprints  n Sprints von 20 Sekunden gleichmäßig über den Weg verteilt, Schnitt mindestens f mal FTP, brauch davon müssen sitzen
     steigern laps Runden, brauch davon schneller als die Runde davor, alles in der Zeit, die sich aus f ergibt
     etappe   Etappe nr des Etappenrennens race. gegen: am Ende in der Gesamtwertung vor diesem Rivalen liegen, sonst reicht ankommen
   on: Strecke aus TOURS, laps: Runden, bis: Passhöhe oder km: Kilometer, bei denen die Mission endet. radio: [Anteil des Wegs, wer, Text].
   neben: Nebenmission, sie hält die Geschichte nicht auf. gabe: Belohnung beim ersten Mal. PLAUSCH: Gespräche in langen Pausen.
   Gewertet wird nur mit Trainer. Wie schwer alles ist, steht an einer Stelle: TUNE. */
/* Porträt als kleine Zeichnung. p: Eintrag aus WHO. Auch der Trainingsplan zeigt damit Jochen */
self.portraet=(p,size)=>{const dark='#2a211d',e=document.createElement('span');e.className='portrait';e.style.width=e.style.height=size+'px';
 const back={zopf:`<path d="M66 34q20 4 15 40q-4 8-9 1q3-22-9-30z" fill="${p.hair}"/>`,dutt:`<circle cx="50" cy="13" r="9" fill="${p.hair}"/>`,bob:`<path d="M27 40q0-26 23-26t23 26v20q-6 6-12 2H39q-6 4-12-2z" fill="${p.hair}"/>`}[p.cut]||'';
 e.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${p.back}"/><circle cx="78" cy="24" r="34" fill="#fff" opacity=".22"/>${back}<path d="M12 104q2-28 26-31h24q24 3 26 31z" fill="${p.top}"/><path d="M37 73q13 15 26 0l3 3q-16 19-32 0z" fill="${p.line}"/><path d="M42 58h16v17q-8 8-16 0z" fill="${p.skin}"/><path d="M42 64q8 7 16 0v5q-8 7-16 0z" fill="#000" opacity=".14"/><ellipse cx="30.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><ellipse cx="69.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><path d="M31 40q0-21 19-21t19 21q0 28-19 28t-19-28z" fill="${p.skin}"/>`
 +(p.bart?`<path d="M31 45q3 7 9 7q10-4 20 0q6 0 9-7q0 25-19 25t-19-25z" fill="${p.hair}"/>`:'')
 +(p.cut==='licht'?`<path d="M32 42q-1-26 18-26q19 0 18 26z" fill="${p.skin}"/><path d="M30.500 47q-4-13 1-23q3-4 5-4q-3 7-2.500 13q0 8-3.500 14zM69.500 47q4-13-1-23q-3-4-5-4q3 7 2.500 13q0 8 3.500 14z" fill="${p.hair}"/><path d="M33 27q2-13 17-13q15 0 17 13q-3-5-7-6q-3 .5-4 3q-5-3-11-.5q-2-2.500-5-2.500q-4 1-7 6z" fill="${p.hair}"/><path d="M41 18.500q4-2 9-2M53 17q4 .5 7 2" fill="none" stroke="#fff3" stroke-width="1"/>`
  :`<path d="M29 41q-2-26 21-26t21 26q-5-12-13-13q-12 5-22 1q-5 3-7 12z" fill="${p.hair}"/>`)+(p.kappe?`<path d="M29 33q0-19 21-19t21 19q-21-8-42 0z" fill="${p.kappe}"/><path d="M29 33q21-9 45 2q-22-3-45-2z" fill="${p.kappe}" stroke="#0003"/>`:'')
 +`<circle cx="42" cy="44" r="2.300" fill="${dark}"/><circle cx="58" cy="44" r="2.300" fill="${dark}"/><path d="M37.500 39q4-3 8-1M54.500 38q4-2 8 1" fill="none" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/><path d="M50 46l-2 6h4" fill="none" stroke="#0004" stroke-width="1.500"/><path d="M43 ${p.alter?'58.500q7-1.500 14-.5':'57q7 6 14 0'}" fill="${p.bart?'#fff6e6':'none'}" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/>`
 +(p.gestell?`<path d="M34 41q8-3 16 0q8-3 16 0q-1 8-7 8q-6 0-9-6q-3 6-9 6q-6 0-7-8z" fill="#fff3" stroke="${p.gestell}" stroke-width="1.200"/><path d="M33.500 40.500q8.500-3 16.500 0q8-3 16.500 0" fill="none" stroke="${p.gestell}" stroke-width="2.600" stroke-linecap="round"/>`:'')
 +(p.brille&&!p.gestell?`<g fill="#fff3" stroke="${dark}" stroke-width="1.700"><circle cx="42" cy="44.500" r="6"/><circle cx="58" cy="44.500" r="6"/><path d="M48 44h4"/></g>`:'')
 +(p.alter?`<g fill="none" stroke="#0002" stroke-width="1.100" stroke-linecap="round"><path d="M43 32q7-1.500 14 0M41 54q-1.500 2-1.300 4M59 54q1.500 2 1.300 4"/></g><path d="M37 38.500q4-3.500 8.500-.5M54.500 38q4.500-3 8.500.5" fill="none" stroke="${p.brauen||p.hair}" stroke-width="2.600" stroke-linecap="round"/>`:'')
 +(p.pfeife?'<path d="M38 74q3 13 12 15q9-2 12-15" fill="none" stroke="#23272b" stroke-width="1.800"/><g stroke="#6d5712" stroke-width=".8"><path d="M45 88h12v4.500h-4.500a5 5 0 1 1-7.500-4.500z" fill="#f0bf35"/><circle cx="48.500" cy="92.500" r="1.800" fill="#5a4a16"/></g>':'')+'</svg>';return e};
self.kampagne=api=>{
const{ride,live,konto,CAST:RIVALS,GUEST,el,dec,coin,clock,say,sound,state,keep,tour,liga,skill}=api;
/* ================= Schwierigkeit =================
   Jede Vorgabe und jeder Gegner der Kampagne wird mit ease(m) malgenommen. stufen: Auswahl im Fenster, typ: Feinabstimmung je Art der Mission,
   fehl: so viel leichter je Fehlversuch, höchstens max-mal */
const TUNE={stufen:[['Leichter',.92],['Normal',1],['Härter',1.06]],typ:{zeit:1,training:1,liga:1,duell:1,folgen:1,jagd:1,locker:1,flucht:1,sprints:1,steigern:1,etappe:1},fehl:.03,max:5};
const CAST=[...RIVALS,...GUEST]; // Gastfahrer kommen nur in der Kampagne vor
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ================= Figuren ================= */
const WHO={
 marga:{name:'Marga',rolle:'Teamchefin',skin:'#d9a27c',hair:'#b9b4ab',top:'#1c8c96',line:'#fff6e6',cut:'dutt',brille:1,back:'#f0c987'},
 piet:{name:'Piet',rolle:'Mechaniker',skin:'#e6b792',hair:'#a8522a',top:'#3b5a6b',line:'#f7c62f',cut:'kurz',bart:1,kappe:'#d8402b',back:'#bcd6c6'},
 viktor:{name:'Viktor Stahl',rolle:'Team Orkan',skin:'#e0b08e',hair:'#4a4d52',top:'#23272b',line:'#8fa3b5',cut:'kurz',bart:0,brille:1,back:'#b9c0c8'},
 du:{name:'',rolle:'',back:'#ffd24a'}};
if(self.jochen)WHO.jochen=self.jochen.who;
const CUT={nadia:'zopf',henrike:'bob',suki:'dutt',vega:'zopf'};
for(const c of CAST){if(WHO[c.id])continue;const h=n=>'#'+n.toString(16).padStart(6,'0');WHO[c.id]={name:c.name,rolle:c.typ,skin:c.look[2],hair:c.look[3],top:h(c.look[0]),line:h(c.look[1]),cut:CUT[c.id]||'kurz',bart:c.look[4].beard==='bart',back:{rocco:'#e9b0a0',alwin:'#d8c7a4',jonte:'#c9dfa8'}[c.id]||'#c4d3e6'}}
const me=()=>{const f=api.fit();return{...WHO.du,name:api.name(),skin:f.cSkin,hair:f.cHair,top:f.cJersey,line:f.cAccent,cut:f.figur==='frau'?({kurz:'kurz',bob:'bob',dutt:'dutt'}[f.hair]||'zopf'):'kurz',bart:f.beard==='bart'}};
const who=id=>id==='du'?me():WHO[id];
const face=(id,size)=>self.portraet(who(id),size);

/* ================= Kapitel ================= */
const{CHAPTERS,RACE,PLAUSCH,HINTEN}=self.kapitel();
const ALL=CHAPTERS.flatMap(c=>c.missions);
const st=()=>{const k=state();return k.story??={done:{},fails:{}}},stars=m=>st().done[m.id]?.stars||0;
const main=ALL.filter(m=>!m.neben),upNext=()=>main.find(m=>!stars(m)),free=m=>!!m.neben&&ALL.slice(0,ALL.indexOf(m)).every(x=>x.neben||stars(x)),soft=m=>Math.min(TUNE.max,st().fails[m.id]||0),grade=()=>TUNE.stufen[st().stufe??1]?st().stufe??1:1;
const ease=m=>TUNE.stufen[grade()][1]*(TUNE.typ[m.typ]||1)*(1-TUNE.fehl*soft(m)),floor=m=>m.goal+Math.round(soft(m)/2); // floor: Platz, der nach Fehlversuchen noch reicht
/* So viel stärker sind Gegner und Vorgaben an dieser Stelle der Geschichte. Ligarennen richten sich nach der nächsten offenen Mission */
skill.missions=ALL;
const rise=m=>{const i=ALL.indexOf(m?.typ==='liga'||!m?upNext():m);return skill.rise(i<0?ALL.length:i)},might=m=>ease(m)*rise(m);
const PURE=['training','locker','fahrt']; // hier zählt nur, was du wirklich trittst
const text=t=>t.replaceAll('{name}',/^Fahrer \d+$/.test(api.name())?'Neuzugang':api.name());

/* ================= Vorgaben ================= */
const tourOf=m=>api.tours().find(q=>q.id===(m.typ==='liga'?liga.next().tour:m.on));
const length=m=>{const q=tourOf(m);if(m.typ==='liga')return q.LEN*liga.next().laps;if(m.typ==='duell')return m.from+m.len;if(m.km)return m.km*1000;if(m.bis)return q.marks.find(x=>x[0]===m.bis)?.[1]||q.LEN;return q.LEN*(m.laps||1)};
const goalTime=m=>{if(!m.gegen)return paceTime(m);const c=CAST.find(c=>c.id===m.gegen);return tour.split(tourOf(m),state().r[c.id].w*(m.f||.95)*ease(m)*rise(m)*api.powerHold(length(m)/9),c.kg+8.5,c.cda,true,length(m))};
const paceTime=m=>tour.split(tourOf(m),api.ftp()*m.f*might(m),api.my().mass,api.my().cda,true,length(m),api.my().crr);
const fieldTimes=(n,e)=>n.field.map(o=>tour.split(api.tours().find(q=>q.id===n.tour),o.w*n.f*e*api.powerHold(length({typ:'liga'})/8),o.kg+8.5,o.cda,false,length({typ:'liga'})).end).sort((a,b)=>a-b);
const bossWatts=(m,q)=>{const c=CAST.find(c=>c.id===m.gegen),w=state().r[c.id].w*(m.f||.95)*ease(m)*rise(m)*api.powerHold(m.len/9);return tour.wattsFor(q,m.len,tour.split(q,w*(c.art==='antritt'?.99:1),c.kg+8.5,c.cda,true,m.len).end)};
/* Etappenrennen: story.races[race] hält Feld und Ergebnis je Etappe, res[id]={me:[Zeit, Bergpunkte], f:[[Zeit, Bergpunkte], …]}. Eine wiederholte Etappe ersetzt nur ihr eigenes Ergebnis */
const FIELD=14;
function raceOf(m){const s=st();if(s.race){(s.races??={})[s.race.id]??=s.race;delete s.race}if(s.races?.[m.race])return s.races[m.race]; // race: Ablage aus der ersten Fassung
 const seed=m.race+Date.now(),rnd=tour.dice(seed),names=[...tour.NAMES].sort(()=>rnd()-.5),who_=[...RIVALS,...GUEST.filter(c=>RACE[m.race].mit?.includes(c.id))],n=FIELD-who_.length;
 (s.races??={})[m.race]={id:m.race,seed,res:{},field:[...who_.map(c=>({n:c.name,id:c.id,kg:c.kg,cda:c.cda,w:Math.round(api.power(c.id)*(GUEST.includes(c)?.94:1))})),...Array.from({length:n},(_,i)=>{const kg=Math.round(57+rnd()*26);return{n:names[i],kg,cda:.3,w:Math.round(clamp(api.ftp()*(kg/75)**.7*(.62+.36*(i+rnd())/n),kg*1.2,kg*5.4))}})]};keep();return s.races[m.race]}
const hard=m=>{const w=api.ftp()*m.f*ease(m);return Math.round(w*rise(m)/skill.boost(w,0)/5)*5}; // echte Leistung, die ein Sprint im Schnitt braucht
const cap=m=>Math.round(api.ftp()*m.f/5)*5; // Obergrenze bei typ locker, bewusst ohne ease
const climb=(q,len)=>{if(len>=q.LEN)return q.up;let u=0;for(let i=1;i*q.STEP<=len;i++)u+=Math.max(0,q.P[i%q.N].y-q.P[i-1].y);return u};
const foe=(r,m)=>m.gegen?r.field.findIndex(o=>o.id===m.gegen):-1;
/* Nach einem Fehlversuch reicht es, den Gegner auf der Etappe selbst zu schlagen. Sonst wäre ein großer Rückstand aus den Tagen davor nicht mehr aufzuholen */
const easier=m=>!!m.gegen&&soft(m)>0;
const stageField=(m,r)=>tour.stageTimes(tourOf(m),r.field,m.f*might(m),r.seed+m.nr,length(m));
/* Gesamtzeit oder Bergpunkte (what 1) vor der Etappe m, ohne m für alle Etappen. i: Platz im Feld, sonst du */
const total=(r,m,i,what=0)=>ALL.filter(x=>x.race===r.id&&(!m||x.nr<m.nr)&&r.res[x.id]).reduce((a,x)=>a+(i===undefined?r.res[x.id].me:r.res[x.id].f[i])[what],0);
const ranking=(r,m,what=0)=>[{n:'Du',me:true},...r.field.map((o,i)=>({n:o.n,i}))].map(o=>({...o,t:total(r,m,o.i),b:total(r,m,o.i,1)})).sort((a,b)=>what?b.b-a.b||a.t-b.t:a.t-b.t||!!b.me-!!a.me);
/* Was die Mission verlangt, in einem Satz */
const helps=m=>{if(PURE.includes(m.typ))return['ohne Fähigkeiten'];const len=length(m);return['Hilft: '+(m.typ==='sprints'||m.gegen==='rocco'?'Sprint':climb(tourOf(m),len)/len>.016?'Klettern':'Tempo')]};
const memo={};
function demand(m){
 const q=tourOf(m),len=length(m),k=[m.id,m.typ,skill.key(),rise(m),len,m.gegen&&state().r[m.gegen].w,ease(m),api.ftp(),api.my().mass,api.my().cda,api.my().crr,m.typ==='liga'&&liga.next().seed,m.typ==='etappe'&&JSON.stringify([raceOf(m).res,raceOf(m).seed])].join();if(memo[k])return memo[k];
 const km=dec(len/1000)+' km',mins=w=>Math.max(1,Math.round((m.typ==='locker'||m.typ==='fahrt'?tour.split(q,w,api.my().mass,api.my().cda,true,len,api.my().crr):tour.mine(q,w,len)).end/60)),watt=t=>'etwa '+tour.wattsFor(q,len,t)+' W';let o;
 if(m.typ==='zeit'){const t=goalTime(m).end;o=[km,'Zeit '+clock(t),watt(t)]}
 else if(m.typ==='training')o=[Math.round(m.steps.reduce((a,s)=>a+s[0],0)/60)+' min','Spitze '+Math.round(Math.max(...m.steps.map(s=>s[2]))*api.ftp()*ease(m)/5)*5+' W'];
 else if(m.typ==='liga'){const t=fieldTimes(liga.next(),might(m)),g=m.goal?floor(m):3;o=[km,'etwa '+Math.round(t[g-1]/60)+' min','etwa '+tour.wattsFor(q,len,t[g-1])+' W für Platz '+g]}
 else if(m.typ==='jagd'){const w=api.ftp()*m.f*might(m);o=['höchstens '+km,m.vorsprung+' s Vorsprung','etwa '+tour.wattsFor(q,len,tour.split(q,w,api.my().mass,api.my().cda,false,len,api.my().crr).end-m.vorsprung)+' W']}
 else if(m.typ==='flucht'){const w=api.ftp()*m.f*might(m);o=[km,m.vorsprung+' s Vorsprung','etwa '+tour.wattsFor(q,len,tour.split(q,w,api.my().mass,api.my().cda,false,len,api.my().crr).end+m.vorsprung)+' W']}
 else if(m.typ==='sprints')o=[km,'etwa '+mins(api.ftp()*.75)+' min',m.brauch+' von '+m.n+' Sprints','mindestens '+hard(m)+' W'];
 else if(m.typ==='steigern')o=[km,m.laps+' Runden','höchstens '+clock(goalTime(m).end),watt(goalTime(m).end)];
 else if(m.typ==='locker')o=[km,'etwa '+mins(cap(m)*.95)+' min','höchstens '+cap(m)+' W'];
 else if(m.typ==='folgen'){const t=paceTime(m).end;o=[km,'etwa '+Math.round(t/60)+' min',watt(t)]}
 else if(m.typ==='etappe'){const r=raceOf(m),S=stageField(m,r).map(s=>s.end),i=foe(r,m),sum=i<0?0:total(r,m,i)-total(r,m),goal=i<0?[...S].sort((a,b)=>a-b)[4]:S[i]+(easier(m)?Math.max(0,sum):sum);o=[km,Math.round(climb(q,len))+' Hm','etwa '+tour.wattsFor(q,len,goal)+' W '+(i<0?'für Platz 5':'gegen '+who(m.gegen).name)]}
 else o=[km,'etwa '+mins(api.ftp()*.8)+' min',...(m.typ==='duell'?['etwa '+bossWatts(m,q)+' W']:['ohne Zeitvorgabe'])];
 return memo[k]=o}

/* ================= Szenen ================= */
let scene=null;
function show(lines,then){
 scene={lines,i:0,then};const d=$('dStory');draw();if(!d.open)d.showModal();$('stNext').focus()}
function draw(){const[id,t]=scene.lines[scene.i],p=who(id);$('stFace').replaceChildren(face(id,150));$('stFace').parentNode.classList.toggle('mine',id==='du');$('stName').textContent=p.name;$('stRole').textContent=p.rolle;$('stText').textContent=text(t);
 $('stNext').textContent=scene.i<scene.lines.length-1?'Weiter':scene.last||'Weiter';$('stSkip').hidden=scene.i>=scene.lines.length-1}
const end=()=>{const s=scene;scene=null;if($('dStory').open)$('dStory').close();s?.then()};
const step=()=>{if(!scene)return;if(++scene.i>=scene.lines.length)return end();draw()};
$('stNext').onclick=step;$('stSkip').onclick=end;$('dStory').addEventListener('close',()=>{if(scene)end()});
/* Funk während der Fahrt */
let funkT=0;
const funk=(id,t)=>{$('fuFace').replaceChildren(face(id,54));$('fuName').textContent=who(id).name;$('fuText').textContent=text(t);$('funk').hidden=false;funkT=Math.max(6,t.length/11);
 if(id==='jochen'){for(const q of self.jochen.pfiff)sound.tone(...q);api.BOTS.find(b=>b.rival===id)?.r.emote('pfeife')}else sound.ping('schritt')}; // fährt Jochen gerade mit, pfeift er auch zu sehen
const coach=self.jochen?.coach({cfg:api.cfg,ride,work:api.work,funk});
const quietRadio=()=>{funkT=0;$('funk').hidden=true;$('mission').hidden=true};

/* ================= Ablauf ================= */
let armed=null,run=null,result=null; // armed: gewählte Mission, wartet auf den Start; run: die laufende; result: das letzte Ergebnis für das Fenster
function start(m){
 const go=()=>{api.only('story');armed=m;result=null;const q=tourOf(m);api.go(q);say((m.name||'Ligarennen')+': '+(live.trainer?'Los geht’s!':'Verbinde den Trainer, sonst zählt die Mission nicht.'),9000);if(api.lobby()&&live.trainer)$('sGo').click()};
 if(!m.vor)return go();show(m.vor,go);scene.last='Aufs Rad!';draw()}
function begin(){
 const m=armed,q=tourOf(m),len=length(m);run={m,q,len,real:0,out:0,w:0,radio:[...(m.radio||[])],fails:st().fails[m.id]||0,still:0};
 if(m.typ==='zeit'||m.typ==='steigern')run.goal=goalTime(m);
 if(m.typ==='sprints')Object.assign(run,{no:0,got:0,s:null,note:'',noteT:0});
 if(m.typ==='steigern')Object.assign(run,{mine:[0],laps:[],got:0});
 if(m.typ==='liga'){const n=liga.next();run.race=n;tour.launch({q,len,field:n.field,f:n.f*might(m),seed:n.seed+run.fails,title:'Ligarennen '+n.nr,end:r=>finish({...r,ok:r.place<=place(m)})})}
 if(['folgen','jagd','flucht'].includes(m.typ))run.lead={s:tour.split(q,api.ftp()*m.f*might(m),api.my().mass,api.my().cda,false,len,api.my().crr),out:0};
 if(m.typ==='etappe'){const r=raceOf(m);if(m.nr){const y=ranking(r,m)[0].me,b=ranking(r,m,1)[0].me;if(y||b)api.wear(y?'gelb':'kuppe')}
  tour.launch({q,len,field:r.field.map((o,i)=>({...o,t:total(r,m,i)})),total:total(r,m),f:m.f*might(m),seed:r.seed+m.nr,title:'Etappe '+(m.nr+1),end:o=>stageEnd(m,r,o)})}
 if(m.typ==='training'){const f=ease(m);api.startWork({id:'kampagne',name:m.name,steps:m.steps.map(([s,a,b])=>[s,a*f,b*f])});run.total=m.steps.reduce((a,s)=>a+s[0],0)}
 $('miName').textContent=m.name||liga.name+', Rennen '+run.race.nr;$('mission').hidden=false;paint()}
const place=m=>m.goal?floor(m):10;
/* Zeiten mit Bonussekunden für die ersten drei eintragen */
function stageEnd(m,r,o){
 const l=[{time:o.time},...o.order.map((x,i)=>({time:x.time,i}))].sort((a,b)=>a.time-b.time),bonus=i=>tour.BONUS[l.findIndex(x=>x.i===i)]||0,
  res={me:[o.time-bonus(),o.got],f:o.order.map((x,i)=>[x.time-bonus(i),x.b])},old=r.res[m.id];
 const real=run.real>ride.t*.97&&!ride.test,sum=(x,i)=>total(r,m,i)+(i===undefined?x.me:x.f[i])[0],j=foe(r,m),whole=j<0?0:sum(res,j)-sum(res),day=j<0?0:res.f[j][0]-res.me[0],byDay=easier(m)&&day>whole,lead=byDay?day:whole,ok=j<0||lead>0;
 if(real&&ok&&(!old||res.me[0]<old.me[0]))r.res[m.id]=res; // gespeichert wird in finish()
 finish({...o,ok,lead,byDay,all:1+r.field.filter((_,i)=>sum(res,i)<sum(res)).length})}
const timeAt=(s,d,len)=>{const i=Math.floor(d/100),a=s[i]??s.end,b=s[i+1]??s.end,span=s[i+1]===undefined?Math.max(1,len-i*100):100;return a+(b-a)*clamp((d-i*100)/span,0,1)};
function paint(){
 const{m,len,goal}=run,left=Math.max(0,len-ride.d),km=left<1000?Math.round(left/10)*10+' m':dec(left/1000)+' km';
 if(m.typ==='training'){$('miGoal').textContent='Halte die Vorgabe';$('miLeft').textContent='noch '+clock(Math.max(0,run.total-ride.t));return}
 $('miLeft').textContent='noch '+km;
 if(m.typ==='steigern'){const L=run.q.LEN,i=run.laps.length,d=ride.d-i*L;let t='Runde 1 gibt das Tempo vor';
  if(i){const s=(mineAt((i-1)*L+d)-mineAt((i-1)*L))-(ride.t-mineAt(i*L));t='Runde '+(i+1)+': '+(Math.abs(s)<.5?'gleichauf':clock(Math.abs(s))+(s>0?' schneller':' langsamer'))+(m.laps>2?' · '+run.got+' von '+m.brauch:'');$('mission').dataset.on=s>=-.5?'ja':'nein'}
  $('miGoal').textContent=t;return}
 if(goal){const s=timeAt(goal,Math.min(ride.d,len),len)-ride.t;$('miGoal').textContent=Math.abs(s)<1?m.gegen?'Gleichauf mit '+who(m.gegen).name:'Genau im Zeitplan':clock(Math.abs(s))+(m.gegen?(s>0?' schneller als ':' langsamer als ')+who(m.gegen).name:s>0?' Vorsprung auf die Zeit':' hinter der Zeit');$('mission').dataset.on=s>=-1?'ja':'nein'}
 else if(m.typ==='locker'){const left=Math.max(0,Math.ceil(m.rest-run.out));$('miGoal').textContent=run.w>cap(m)?'Zu viel Druck! Noch '+left+' s':'Bleib unter '+cap(m)+' W';$('mission').dataset.on=run.w>cap(m)?'nein':'ja'}
 else if(m.typ==='flucht'){const d=ride.d-tour.where(run.lead.s,Math.max(0,ride.t-m.vorsprung),len);$('miGoal').textContent=(HINTEN[m.wen]||who(m.wen).name)+' ist '+(d<995?Math.max(0,Math.round(d/5)*5)+' m':dec(d/1000)+' km')+' hinter dir';$('mission').dataset.on=d<80?'nein':'ja'}
 else if(m.typ==='sprints'){const d=spot(run,run.no)-ride.d,q=' · '+run.got+' von '+m.brauch;$('miGoal').textContent=run.s?'Sprint! '+hard(m)+' W halten, noch '+Math.ceil(20-run.s.t)+' s · '+Math.round(run.s.sum/Math.max(.1,run.s.t))+' W':run.note&&ride.t<run.noteT?run.note+q:run.no>=m.n?'Alle Sprints gefahren'+q:(d<250?'Gleich Sprint! In '+Math.max(0,Math.round(d/10)*10)+' m':'Sprint '+(run.no+1)+' in '+dec(d/1000)+' km')+q;$('mission').dataset.on=run.s&&run.s.t>2&&run.s.sum/run.s.t<hard(m)?'nein':'ja'}
 else if(m.typ==='jagd'){const d=tour.where(run.lead.s,ride.t+m.vorsprung,len)-ride.d;$('miGoal').textContent=who(m.wen).name+' ist '+(d<995?Math.max(0,Math.round(d/5)*5)+' m':dec(d/1000)+' km')+' vor dir';$('mission').dataset.on='ja'}
 else if(m.typ==='folgen'){const g=tour.where(run.lead.s,ride.t,len)-ride.d,name=who(m.wen).name,left=Math.max(0,Math.ceil(m.rest-run.lead.out));$('miGoal').textContent=g>40?name+' ist '+Math.round(g)+' m weg! Noch '+left+' s Zeit':g>0?'Du bist dran, '+Math.round(g)+' m hinter '+name:'Du fährst vor '+name;$('mission').dataset.on=g>40?'nein':'ja'}
 else if(m.gegen&&m.typ==='etappe'){const n=who(m.gegen).name,g=tour.behind(n),e=g-total(raceOf(m),m)+total(raceOf(m),m,foe(raceOf(m),m)),day=easier(m)&&e<g,s=day?e:g;$('miGoal').textContent=(day?'Etappe ':'Gesamt ')+clock(Math.abs(s))+(s>0?' hinter ':' vor ')+who(m.gegen).name;$('mission').dataset.on=s>0?'nein':'ja'}
 else if(m.typ==='liga'||m.typ==='etappe')$('miGoal').textContent=tour.status()?.replace(/^.*?: /,'')||'';
 else $('miGoal').textContent=m.typ==='duell'?ride.d<m.from?'Einrollen, das Duell startet in '+Math.max(0,Math.round((m.from-ride.d)/10)*10)+' m':'Schlage '+who(m.gegen).name+'!':'Komm gut an'}
const spot=(run,i)=>(i+1)/(run.m.n+1)*run.len; // Beginn des Sprints i
const mineAt=d=>{const f=Math.max(0,d)/100,i=Math.min(run.mine.length-1,Math.floor(f)),a=run.mine[i],b=run.mine[i+1]??ride.t,span=run.mine[i+1]===undefined?Math.max(1,ride.d-i*100):100;return a+(b-a)*clamp((d-i*100)/span,0,1)}; // eigene Zeit an der Stelle d
let paintT=0;
function tick(dt){
 if(funkT>0&&(funkT-=dt)<=0)$('funk').hidden=true;
 if(!run){coach?.(dt);if(!armed)return;const id=api.way();if(id!==tourOf(armed).id){armed=null;return}if(ride.test||ride.d>40)return;begin()}
 if(ride.test||api.way()!==run.q.id){drop();armed=null;return}
 const{m,len}=run;if(live.trainer)run.real+=dt;
 const part=m.typ==='training'?ride.t/run.total:ride.d/len;if(run.radio.length&&part>=run.radio[0][0]){const[,id,t]=run.radio.shift();funk(id,t);run.still=0}
 else if((run.still+=dt)>270&&(run.radio[0]?.[0]??.95)-part>.05&&part<.93&&!run.s){run.still=0;const nr=CHAPTERS.findIndex(c=>c.missions.includes(m))+1,l=PLAUSCH.filter(x=>x[0]<=nr&&x[0]>=nr-2),i=st().plausch=((st().plausch||0)+1)%PLAUSCH.length;if(nr)funk(l[i%l.length][1],l[i%l.length][2])}
 if(m.typ==='duell'&&!run.duel&&ride.d>150)run.duel=api.boss(CAST.find(c=>c.id===m.gegen),m.from,len,(m.f||.95)*might(m),r=>r?finish({...r,ok:r.won,time:ride.t}):lost());
 const show=(id,s,t)=>api.stage([{c:CAST.find(c=>c.id===id),d:tour.where(s,t,len),v:tour.where(s,t+1,len)-tour.where(s,t,len),lane:.5}],ride.t<3);
 if(m.typ==='zeit'&&m.gegen)show(m.gegen,run.goal,ride.t+m.vorsprung);
 if(m.typ==='flucht'){const t=ride.t-m.vorsprung,d=t>0?tour.where(run.lead.s,t,len):0;if(t>0&&!HINTEN[m.wen])show(m.wen,run.lead.s,t);if(t>0&&d>=ride.d||ride.d>=len)return finish({time:ride.t,ok:ride.d>=len&&d<ride.d,gap:t>0?ride.t-timeAt(run.lead.s,len,len)-m.vorsprung:-m.vorsprung,d:ride.d})}
 if(m.typ==='sprints'){const S=run.s;if(S){S.t+=dt;S.sum+=(live.w||0)*dt;if(S.t>=20){const w=Math.round(S.sum/S.t),ok=w>=hard(m);run.s=null;run.no++;if(ok)run.got++;run.note=(ok?'Sitzt! ':'Zu wenig, ')+w+' W';run.noteT=ride.t+7;sound.ping(ok?'sieg':'zweiter')}}else if(run.no<m.n&&ride.d>=spot(run,run.no)){run.s={t:0,sum:0};sound.ping('schritt')}
  if(ride.d>=len)return finish({time:ride.t,ok:run.got>=m.brauch,got:run.got})}
 if(m.typ==='steigern'){const L=run.q.LEN;while(run.mine.length*100<=ride.d)run.mine.push(ride.t-(ride.d-run.mine.length*100)/Math.max(1,ride.v));
  if(ride.d>=(run.laps.length+1)*L){const i=run.laps.length,t=mineAt((i+1)*L)-mineAt(i*L),o=run.laps.at(-1);run.laps.push(t);if(i){const ok=t<o;if(ok)run.got++;sound.ping(ok?'sieg':'zweiter');if(i+1<m.laps)say('Runde '+(i+1)+': '+clock(t)+(ok?', schneller!':', langsamer als die davor.'),6000)}}
  if(run.laps.length>=m.laps){const time=run.laps.reduce((a,t)=>a+t,0);return finish({time,ok:run.got>=m.brauch&&time<=run.goal.end,got:run.got})}}
 if(m.typ==='jagd'){show(m.wen,run.lead.s,ride.t+m.vorsprung);const won=ride.d>=tour.where(run.lead.s,ride.t+m.vorsprung,len);if(won||ride.d>=len)return finish({time:ride.t,ok:won,part:ride.d/len,d:ride.d})}
 if(m.typ==='locker'){run.w+=((live.w||0)-run.w)*Math.min(1,dt/4);if(run.w>cap(m)&&(run.out+=dt)>m.rest)return finish({time:ride.t,ok:false,out:run.out});if(ride.d>=len)return finish({time:ride.t,ok:true,out:run.out})}
 if(m.typ==='folgen'){const L=run.lead,d=tour.where(L.s,ride.t,len);api.stage([{c:CAST.find(c=>c.id===m.wen),d,v:tour.where(L.s,ride.t+1,len)-d,lane:.5}],ride.t<3);
  if(ride.d>400&&d-ride.d>40&&(L.out+=dt)>m.rest)return finish({time:ride.t,ok:false});if(ride.d>=len)return finish({time:ride.t,ok:true,out:L.out})}
 if((paintT+=dt)>.25&&run){paintT=0;paint()}
 if(run&&(m.typ==='zeit'||m.typ==='fahrt')&&ride.d>=len){const time=ride.t-(ride.d-len)/Math.max(1,ride.v);finish({time,ok:m.typ==='fahrt'||time<=run.goal.end})}}
const lost=()=>{drop();armed=null;say('Das Duell ist abgebrochen. Starte die Mission unter „Karriere“ noch einmal.',8000)};
/* Ende eines Workouts, aus index.html. true, wenn es zur Mission gehörte */
function trained(o,hit){if(run?.m.typ!=='training')return false;finish({time:ride.t,hit:hit||0,ok:!!o?.done&&(hit||0)>=run.m.quote});return true}
const rate=(m,r,goal)=>m.typ==='zeit'&&m.gegen?goal-r.time>=40?3:goal-r.time>=12?2:1:m.typ==='flucht'?r.gap<=-m.vorsprung?3:r.gap<=-m.vorsprung*.5?2:1:m.typ==='sprints'?r.got>=m.n?3:r.got>m.brauch?2:1:m.typ==='steigern'?r.got>=m.laps-1?r.time<=goal*.96?3:2:1:m.typ==='jagd'?r.part<=.6?3:r.part<=.85?2:1:m.typ==='locker'?r.out<=5?3:r.out<=20?2:1:m.typ==='zeit'?r.time<=goal*.94?3:r.time<=goal*.97?2:1:m.typ==='training'?r.hit>=90?3:r.hit>=75?2:1:m.typ==='liga'?r.place===1?3:r.place<=3?2:1:m.typ==='duell'?r.lead>=8?3:r.lead>=2.5?2:1:m.typ==='folgen'?r.out<=5?3:r.out<=25?2:1:m.typ==='etappe'?m.gegen?r.lead>=30?3:r.lead>=8?2:1:r.place<=2?3:r.place<=6?2:1:3;
function finish(r){
 const{m,goal,race}=run,s=st(),counts=run.real>ride.t*.97&&!ride.test;run=null;armed=null;quietRadio();api.done();
 const score=r.ok?rate(m,r,goal?.end):0,o=result={m,ok:r.ok,stars:score,counts,facts:[],coins:0};
 if(m.typ==='zeit')o.facts.push('Deine Zeit: '+clock(r.time)+', '+(m.gegen?who(m.gegen).name:'Ziel')+': '+clock(goal.end)+'.');
 if(m.typ==='training')o.facts.push(r.hit+' Prozent im Ziel.');if(m.typ==='liga')o.facts.push('Platz '+r.place+' von 10.');
 if(m.typ==='duell')o.facts.push(r.ok?dec(r.lead)+' s Vorsprung.':'Rückstand: '+dec(-r.lead)+' s.');
 if(m.typ==='flucht')o.facts.push(r.ok?'Im Ziel hattest du noch '+clock(-r.gap)+' min Vorsprung.':'Eingeholt nach '+dec(r.d/1000)+' km.');
 if(m.typ==='sprints')o.facts.push(r.got+' von '+m.n+' Sprints saßen, '+m.brauch+' brauchst du.');
 if(m.typ==='steigern')o.facts.push(r.got+' mal schneller geworden, '+m.brauch+' mal brauchst du. Deine Zeit: '+clock(r.time)+', Höchstzeit: '+clock(goal.end)+'.');
 if(m.typ==='jagd')o.facts.push(r.ok?'Eingeholt nach '+dec(r.d/1000)+' km.':who(m.wen).name+' war im Ziel noch vor dir.');
 if(m.typ==='locker')o.facts.push(Math.round(r.out)+' s über der Grenze, '+m.rest+' s sind erlaubt.');
 if(m.typ==='folgen')o.facts.push(r.ok?Math.round(r.out)+' von '+m.rest+' s abgehängt.':'Du warst länger als '+m.rest+' s abgehängt.');
 if(m.typ==='etappe')o.facts.push('Platz '+r.place+' von '+(FIELD+1)+', Gesamtrang '+r.all+'.'+(r.got?' '+r.got+(r.got===1?' Bergpunkt.':' Bergpunkte.'):''),...(m.gegen?[(r.byDay?'Auf der Etappe ':'Gesamt ')+(r.ok?'':'fehlen dir ')+(Math.abs(r.lead)<60?dec(Math.abs(r.lead))+' s':clock(Math.abs(r.lead))+' min')+(r.ok?' vor ':' auf ')+who(m.gegen).name+'.']:[]));
 let last=false,fresh=false;
 if(counts){
  const old=stars(m),book=[],had=skill.total();fresh=!old;
  if(race){const e=liga.enter(r);o.facts.push(e.pts+(e.pts===1?' Ligapunkt.':' Ligapunkte.'));if(e.end)o.season=e.end}
  if(m.id){if(r.ok){if(!old)last=m===CHAPTERS.find(c=>c.missions.includes(m)).missions.at(-1);if(score>old)s.done[m.id]={stars:score,t:Date.now()};s.fails[m.id]=0;if(!old)book.push([m.boss?200:80,'Mission: '+m.name]);if(score>Math.max(1,old))book.push([20*(score-Math.max(1,old)),'Sterne: '+m.name])}
   else s.fails[m.id]=(s.fails[m.id]||0)+1}
  else book.push([Math.round(40+(liga.POINTS[r.place-1]||0)*3),'Ligarennen, Platz '+r.place]);
  keep();o.points=skill.total()-had; // erst merken, dann auszahlen
  for(const[n,t]of book)o.coins+=konto.earn(n,t);if(r.ok&&m.id)konto.count('mission');
  if(m.gabe&&r.ok&&fresh){if(konto.unlock(m.gabe.id))o.gabe=m.gabe.text;else o.coins+=konto.earn(100,'Belohnung: '+m.name)}
  if(last){const c=CHAPTERS.find(c=>c.missions.includes(m));o.chapter=c;if(konto.unlock(c.preis.id)){o.gift=c.preis.text;o.wo=c.preis.wo}else o.coins+=konto.earn(300,'Kapitel: '+c.name)}}
 sound.ping(r.ok?'sieg':'zweiter');
 const lines=!counts?[['marga','Schöne Probefahrt. Gewertet wird aber nur, was du ganz mit dem Trainer fährst.']]:r.ok?m.gut:m.schlecht;
 api.hold(()=>{api.open('',m.id?'Kampagne':'Liga');if(lines)show(lines,()=>{})})}
const drop=()=>{if(run){run=null;api.done()}quietRadio()};
const reset=()=>drop(); // armed bleibt: Ein Neustart am Anfang der Strecke beginnt die Mission von vorn

/* ================= Fenster ================= */
const star=n=>{const e=el('span',{className:'stars',textContent:'★'.repeat(n)+'☆'.repeat(3-n)});e.setAttribute('aria-label',n+' von 3 Sternen');return e};
const lead=m=>m.gegen||(HINTEN[m.wen]?0:m.wen)||m.vor?.[0][0]||'marga';
const chips=(...l)=>el('ul',{className:'chips'},...l.map(textContent=>el('li',{textContent})));
const outcome=()=>{if(!result)return[];const o=result;result=null;const b=[];
 if(o.season)b.push((o.season.move>0?'Aufgestiegen in die '+liga.name+'!':o.season.move<0?'Abgestiegen in die '+liga.name+'.':'Die Saison ist zu Ende: Platz '+o.season.place+'.')+(o.season.coins?' Dafür gibt es '+coin(o.season.coins)+'.':''));
 if(o.chapter)b.push('Kapitel „'+o.chapter.name+'“ geschafft!'+(o.gift?' Du bekommst '+o.gift+'. '+(o.wo||'Du findest das Teil in der Garage.'):''));
 if(o.gabe)b.push('Neu in deiner Garage: '+o.gabe+'.');
 if(o.counts&&!o.ok&&o.m.id)b.push(o.m.typ==='etappe'?'Beim nächsten Versuch reicht es, wenn du auf der Etappe vor '+who(o.m.gegen).name+' ins Ziel kommst.':o.m.typ==='locker'?'Bleib beim nächsten Versuch von Anfang an deutlich unter der Grenze.':'Beim nächsten Versuch ist das Ziel etwas leichter.');if(o.points)b.push('+'+o.points+' Fähigkeitspunkte.');if(o.coins)b.push('+'+coin(o.coins)+'.');
 return[el('div',{className:'loot'},el('h3',{},(o.m.name||'Ligarennen')+(o.counts?o.ok?' geschafft ':' noch nicht geschafft':', Probefahrt'),...(o.counts&&o.ok&&o.m.id?[star(o.stars)]:[])),el('p',{textContent:[...o.facts,...b].join(' ')}))]};
const path=(c,n)=>el('ol',{className:'path'},...c.missions.map((m,k)=>{const s=stars(m),now=m===n,b=el('button',{disabled:!s&&!free(m)||m.typ==='liga',onclick:()=>start(m)},face(lead(m),46),el('span',{},el('b',{textContent:s||now||free(m)?m.name:m.neben?'Nebenmission':'Mission '+(k+1)}),el('small',{textContent:s?m.typ==='liga'?'geschafft':'geschafft, noch einmal fahren':now?'als Nächstes':free(m)?'Nebenmission, jetzt spielbar: '+demand(m).join(', ')+(m.gabe?', Belohnung: '+m.gabe.text:''):'noch gesperrt'})),...(s?[star(s)]:[]));const li=el('li',{className:s?'done':now||free(m)?'now':'shut'},b);return li}));
/* Gesamtwertung des Etappenrennens, sobald eine Etappe gefahren ist */
function standings(c,n){
 const m=c.missions.find(m=>m.race),r=m&&(stars(m)||m===n)&&raceOf(m);if(!r||!Object.keys(r.res).length)return[];
 const G=ranking(r),H=ranking(r,null,1).filter(o=>o.b),me=G.findIndex(o=>o.me),rows=G.map((o,i)=>[o,i]).filter(([,i])=>i<5||Math.abs(i-me)<2),
  t=api.table(['Platz','Fahrer','Zeit'],rows.map(([o,i])=>[i+1+'',o.n,i?tour.gap(o.t-G[0].t):clock(o.t)]));
 t.className='liga';rows.forEach(([o],i)=>{if(o.me)t.tBodies[0].rows[i].className='me'});
 return[el('h3',{textContent:RACE[r.id].name+', Gesamtwertung'}),t,...(H[0]?[el('p',{className:'fine',textContent:'Bergwertung: '+H.slice(0,3).map(o=>o.n+' '+o.b).join(', ')+'.'})]:[])]}
/* Auswahl der Schwierigkeit, gilt für alle Missionen und Ligarennen */
const choose=()=>{const b=el('div',{className:'bar',role:'group',style:'margin:0 0 6px'},...TUNE.stufen.map(([n],i)=>{const e=el('button',{textContent:n,onclick:()=>{st().stufe=i;keep();api.paint()}});e.setAttribute('aria-pressed',i===grade());return e}));b.setAttribute('aria-label','Schwierigkeit');return b};
function view(){
 const n=upNext(),out=outcome(),c=CHAPTERS.find(c=>c.missions.includes(n))||CHAPTERS.at(-1),i=CHAPTERS.indexOf(c),got=c.missions.reduce((a,m)=>a+stars(m),0);
 return[...out,...(skill.open()?[el('div',{className:'bar',style:'margin:0 0 14px'},el('button',{textContent:'Fähigkeiten verbessern, '+skill.left()+(skill.left()===1?' Punkt frei':' Punkte frei'),onclick:()=>api.open('','Fähigkeiten')}))]:[]),el('div',{className:'chapter'},el('small',{textContent:'Kapitel '+(i+1)+' von '+CHAPTERS.length+' · '+ALL.filter(stars).length+' von '+ALL.length+' Missionen geschafft'}),el('b',{textContent:c.name}),el('span',{textContent:c.info}),el('span',{className:'stars',textContent:'★ '+got+' von '+c.missions.length*3})),
  ...(n?[el('div',{className:'brief'},face(lead(n),104),el('div',{},el('small',{textContent:'Mission '+(c.missions.indexOf(n)+1)+(n.boss?', Endgegner':'')}),el('b',{textContent:n.name}),el('p',{textContent:easier(n)?'Komm auf der Schlussetappe vor '+who(n.gegen).name+' ins Ziel oder hol den Rückstand in der Gesamtwertung auf.':n.ziel}),chips(...demand(n),...helps(n),...(n.gabe?['Belohnung: '+n.gabe.text]:[])))),
    el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{className:'go',textContent:st().fails[n.id]?'Noch einmal versuchen':'Mission starten',onclick:()=>start(n)}))]
   :[el('p',{textContent:'Du hast die ganze Kampagne geschafft! Du kannst weiter Sterne nachholen, in der Liga aufsteigen oder eine freie Rundfahrt gewinnen.'})]),
  path(c,n),...standings(c,n),
  ...CHAPTERS.slice(0,i).reverse().map((c,j)=>el('details',{className:'past'},el('summary',{textContent:'Kapitel '+(i-j)+': '+c.name+', ★ '+c.missions.reduce((a,m)=>a+stars(m),0)+' von '+c.missions.length*3}),path(c,n))),
  ...(i<CHAPTERS.length-1?[el('h3',{textContent:'Wie es weitergeht'}),...CHAPTERS.slice(i+1).map((c,k)=>el('p',{className:'soon'},el('b',{textContent:'Kapitel '+(i+k+2)+': '+c.name}),el('small',{textContent:c.info})))]:[]),
  el('h3',{textContent:'Schwierigkeit'}),choose(),
  el('p',{className:'fine',textContent:'Alle Ziele richten sich nach deiner FTP von '+api.ftp()+' Watt, du änderst sie in den Einstellungen. Die Wattangaben sind echte Watt, die Fähigkeiten deines Charakters sind schon eingerechnet. Gegner werden von Kapitel zu Kapitel stärker. Klappt eine Mission nicht, wird sie beim nächsten Mal etwas leichter. Gewertet wird nur mit Trainer.'})]}
const brief=()=>{const n=upNext();if(!n)return'';const i=CHAPTERS.findIndex(c=>c.missions.includes(n));return'Kapitel '+(i+1)+', Mission '+(CHAPTERS[i].missions.indexOf(n)+1)+': '+n.name};
const ligaOpen=()=>stars(ALL.find(m=>m.id==='startnummer'))>0;
return{rise,get skilled(){return!!run&&!PURE.includes(run.m.typ)},tick,reset,view,brief,start,trained,ligaOpen,outcome,face,demand,CHAPTERS,ALL,WHO,TUNE,standings,stars,show,step,get scene(){return scene},get run(){return run},get armed(){return armed},set armed(v){armed=v},funk,get leise(){return funkT<=0}}};

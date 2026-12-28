/* FTP-Tests mit Trainer Jochen: Rampentest und 20-Minuten-Test.

   Die Abläufe und Rechenregeln stehen in workouts.js (Ziel „Test“ und TESTS), Jochens Zurufe in jochen.js.
   index.html ruft self.ftptest(api) einmal auf und danach
     prepare(plan)  beim Start: liefert für Tests eine eigene Kopie des Ablaufs, weil die Rampe unterwegs länger werden kann
     tick(dt)       je Bild vor dem Wechsel der Abschnitte
     quit()         „Ich kann nicht mehr“: weiter zum Ausfahren
     result(work)   {top, ftp} oder null, sobald der Test vorbei ist
     status()       Zwischenstand für die Anzeige beim Fahren
     card(), open() Karte in der Trainingsauswahl und das Fenster mit beiden Tests
     loot(o,r)      Ergebnis in der Zusammenfassung

   So endet die Rampe: Wer 12 Sekunden lang unter 80 % der Vorgabe bleibt oder die Kurbel nicht mehr herumbekommt, ist fertig und fährt aus.
   Wer die letzte Stufe noch hält, bekommt eine weitere. work.res hält das Ergebnis fest, sobald das Ausfahren beginnt, damit es sich dabei nicht mehr ändert. */
self.ftptest=api=>{
const{$,el,cfg,ride,live,workouts,say,dec,topMean,frame,start,rides,setFtp}=api,TESTS=workouts.TESTS,WEAK=.8,GIVEUP=12,MOST=45,MIN=60,MAX=500;
const isRamp=w=>w.test.s===60,last=w=>w.plan.steps.length-1,climbing=w=>!!w?.test&&isRamp(w)&&w.i>0&&w.i<last(w);
const prepare=plan=>TESTS[plan.id]?{...plan,steps:plan.steps.map(s=>[...s])}:plan;

const calc=(w,to)=>{if(!live.trainer)return null;const l=ride.log.slice(w.from,to).map(x=>x[3]);if(l.length<w.test.least)return null;
 const top=Math.round(topMean(l,w.test.s));return top?{top,ftp:Math.min(MAX,Math.max(MIN,Math.round(top*w.test.k)))}:null};
const result=w=>w.res!==undefined?w.res:calc(w);

const quit=()=>{const w=api.work();if(climbing(w))api.jump(last(w))};
function tick(dt){
 const w=api.work();if(!w?.test)return;
 if(w.i===last(w)){if(w.res===undefined){w.res=calc(w);tellResult(w)}return}
 if(!climbing(w))return;
 if(live.trainer&&performance.now()-live.at<3000){ // ein Funkloch ist kein Aufgeben
  w.low=w.ease||w.even<api.goal()*WEAK?(w.low||0)+dt:Math.max(0,(w.low||0)-2*dt);if(w.low>GIVEUP)return quit()}
 const st=w.plan.steps,s=st[w.i];
 if(live.trainer&&w.i===last(w)-1&&w.t>=s[0]&&!(w.low>4)&&st.length<MOST){const v=s[1]+(s[1]-st[w.i-1][1]);st.splice(w.i+1,0,[s[0],v,v]);api.redraw()}}
const tellResult=w=>{if(cfg.jochen!==false&&self.jochen)return; // sonst sagt er es am Funk
 say(w.res?'Test vorbei. Deine FTP liegt bei etwa '+w.res.ftp+' Watt. Jetzt locker ausfahren.':'Für ein Ergebnis hat es nicht gereicht. Jetzt locker ausfahren.',9000)};

let seen=-1,best=0;
function status(){ // nur neu rechnen, wenn eine Sekunde dazugekommen ist
 const w=api.work();if(!w?.test||!live.trainer)return'';
 if(w.res!==undefined)return w.res?'FTP etwa '+w.res.ftp+' W':'';
 if(w.part.free)return w.part.t<10?'':'Schnitt '+Math.round(w.part.w/w.part.t)+' W, FTP etwa '+Math.round(w.part.w/w.part.t*w.test.k)+' W';
 if(!climbing(w)||w.i<2)return'';
 if(seen!==ride.log.length){seen=ride.log.length;best=topMean(ride.log.slice(Math.max(w.from,seen-150)).map(x=>x[3]),60)}
 return best?'FTP bisher etwa '+Math.round(best*w.test.k)+' W':''}

/* ================= Fenster ================= */
const face=n=>self.portraet&&self.jochen?self.portraet(self.jochen.who,n):el('span',{className:'face',textContent:'J'});
const speech=(t,...more)=>el('div',{className:'brief pjo'},face(92),el('div',{},el('small',{textContent:'Trainer Jochen'}),el('p',{className:'sagt',textContent:'„'+t+'“'}),...more));
const perKg=v=>dec(v/cfg.kg)+' W/kg',find=id=>workouts.LIST.find(p=>p.id===id),pic=p=>{const g=workouts.picture(p.steps);g.classList.add('ppic');return g};
const KINDS=[['ramp','Für die meisten der richtige','etwa 20 bis 25 min','Jede Minute kommen ein paar Watt dazu. Du trittst, bis nichts mehr geht, das Ende erkennt die App von selbst. Du musst dir nichts einteilen.','Deine FTP sind 75\u00a0% deiner besten Minute.'],
 ['x-zwanzig','Für Erfahrene','43 min','Nach dem Einfahren fährst du 20 Minuten so hart, wie du es gleichmäßig durchhältst. Die Leistung bestimmst du mit Beinen und Gängen, der Trainer bleibt dabei flach.','Deine FTP sind 95\u00a0% deines Schnitts.']];
const box=el('dialog',{id:'dFtp',className:'mid'}),body=el('div',{});box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'FTP-Test'}),body);document.body.append(box);box.addEventListener('close',()=>api.closed());
let turn=0;
async function open(){
 frame(box);const past=el('div',{}),go=id=>{box.close();start(find(id))};
 body.replaceChildren(speech('Du willst wissen, was du kannst? Ich auch. Such dir aus, wie es wehtun soll.',el('p',{textContent:'Deine FTP steht gerade bei '+cfg.ftp+' Watt, das sind '+perKg(cfg.ftp)+'.'})),
  ...(live.trainer?[]:[el('p',{role:'note',className:'fine',textContent:'Ein Ergebnis gibt es nur mit verbundenem Trainer oder Wattmesser.'})]),
  ...KINDS.map(([id,sub,time,text,rule],i)=>el('div',{className:'loot pday'},el('small',{textContent:sub+' · '+time}),el('b',{textContent:find(id).name}),pic(find(id)),el('p',{textContent:text+' '+rule}),
   el('div',{className:'bar'},el('button',{className:i?'':'go',textContent:find(id).name+' starten',onclick:()=>go(id)})))),
  past,el('p',{className:'fine',textContent:'Komm ausgeruht, stell dir einen Ventilator und Wasser hin und fahr nur, wenn du gesund bist. Nimm für den Vergleich immer denselben Test, die beiden können etwas voneinander abweichen.'}));
 if(!box.open)box.showModal();box.scrollTop=0;
 const now=++turn,l=(await rides()).flatMap(r=>(r.trainings||[]).filter(t=>t.ftp&&TESTS[t.id]).map(t=>({t,at:r.id}))).sort((a,b)=>b.at-a.at);if(now!==turn||!l.length)return;
 past.replaceChildren(el('h3',{textContent:'Deine Tests'}),api.table(['Tag','Test','FTP'],l.slice(0,8).map(({t,at})=>[new Date(at).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'}),t.name,t.ftp+' W'])))}
const card=()=>el('button',{className:'pcard',onclick:open},face(64),el('span',{},el('b',{textContent:'FTP-Test mit Jochen'}),el('small',{textContent:'Finde heraus, was du kannst. Gerade: '+cfg.ftp+' Watt'})));

/* ================= Ergebnis ================= */
function loot(o,r){
 if(!TESTS[o.id])return[];
 if(!o.ftp)return[el('div',{className:'loot'},el('p',{textContent:'Kein Ergebnis: Der Test war zu kurz oder lief ohne Trainer. Falls die Stufen von Anfang an zu schwer waren, stell deine FTP niedriger ein und versuch es noch einmal.'}))];
 const was=r.ftp||cfg.ftp,d=o.ftp-was,same=o.ftp===cfg.ftp,done='Alle Trainings und dein Trainingsplan rechnen jetzt damit.',p=el('p',{textContent:same?done:'Übernimm sie, dann passen Trainings und Trainingsplan wieder zu dir.'});
 const b=el('button',{className:'go',textContent:same?'Ist deine aktuelle FTP':'Als neue FTP übernehmen',disabled:same,onclick:()=>{setFtp(o.ftp);b.disabled=true;b.textContent='Übernommen: '+o.ftp+' Watt';p.textContent=done}});
 return[speech(self.jochen?.urteil?.(o.ftp,was)||'Geht doch.'),el('div',{className:'loot pday'},el('small',{textContent:TESTS[o.id].text+' '+o.top+' Watt'}),
  el('b',{textContent:'FTP etwa '+o.ftp+' Watt'}),el('p',{textContent:perKg(o.ftp)+(d?', '+Math.abs(d)+' Watt '+(d>0?'mehr':'weniger')+' als vorher':', genau wie vorher')+'.'}),p,el('div',{className:'bar'},b))]}
return{prepare,tick,quit,climbing:()=>climbing(api.work()),result,status,open,card,loot}};

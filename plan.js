/* Trainingsplan mit Trainer Jochen: mehrere Wochen, passend zum Ziel, gebaut aus den Einheiten in workouts.js.

   index.html ruft self.trainingsplan(api) einmal auf und danach
     book(r,share)  bei jedem Speichern einer Fahrt: hakt Einheiten ab. share(training) liefert den Anteil im Ziel in Prozent
     card()         Karte oben in der Trainingsauswahl
     brief()        Kurzfassung für den Startbildschirm, leer ohne Plan
     open()         das Fenster mit Plan oder Fragebogen

   Gespeichert werden nur die Angaben aus dem Fragebogen und je begonnener Woche die Einheiten mit Ergebnis (KEY). Wie schwer eine Woche wird,
   rechnet course() jedes Mal aus dem, was wirklich gefahren wurde. Deshalb nimmt loeschen.js eine gelöschte Fahrt auch aus dem Plan, ohne dass hier etwas zu tun ist.
   So reagiert der Plan: Eine verpasste harte oder lange Einheit rückt auf einen lockeren Tag derselben Woche, die lockere entfällt. Ein Test darf auch eine harte verdrängen.
   Geht das nicht, rückt sie in die nächste Aufbauwoche. Fällt fast die ganze Woche aus oder fehlt etwas direkt vor dem Abschluss, rückt die Woche nach und der Plan endet eine Woche später.
   Eine Woche steigt nur, wenn die letzte zu 80 % geschafft war. Erst ab der zweiten Woche am Stück ganz ohne Training wird neu gebaut, dann leichter. */
self.trainingsplan=api=>{
const{$,el,cfg,konto,workouts,note,coin,rides,start,frame}=api,KEY=accounts.key('inselrunde-plan');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sum=l=>l.reduce((a,b)=>a+b,0),many=(n,one,more)=>n+' '+(n===1?one:more);
const UNIT=new Map(workouts.LIST.map(p=>[p.id,p])),TESTLOAD=40; // ein Rampentest endet, wenn man nicht mehr kann: die Belastung des ganzen Ablaufs wäre viel zu hoch
const loadOf=id=>{const p=UNIT.get(id);return p?p.test?TESTLOAD:p.load:0};

/* ================= Tage: Zahl der Tage seit 1970 nach Ortszeit, Wochen beginnen am Montag ================= */
const dayNo=t=>{const d=new Date(+t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)},weekNo=n=>Math.floor((n+3)/7),monday=w=>w*7-3,wd=n=>(n+3)%7;
const today=()=>dayNo(Date.now()),show=(n,o)=>new Date(n*864e5).toLocaleDateString('de-DE',{timeZone:'UTC',...o}),dayName=n=>show(n,{weekday:'long'}),date=n=>show(n,{day:'numeric',month:'long'});
const SHORT=['Mo','Di','Mi','Do','Fr','Sa','So'];

/* ================= Ziele =================
   key: Ziele aus workouts.js für die erste und zweite harte Einheit, je Abschnitt des Plans (Anfang, Mitte, Schluss). long: Gewicht der langen Einheit
   ende: Abschluss des Plans, der schwerste, der in die Zeit und zur Form passt */
const AIMS={
 fit:{name:'Fitter werden',info:'Regelmäßig fahren und Stück für Stück mehr schaffen',long:1.3,key:[[['start','tempo'],['start','grundlage']],[['tempo'],['tempo','start']],[['sweet','tempo'],['tempo']]],ende:['e-halb','e-vierzig','e-stunde','g-schluss','g-neunzig']},
 lang:{name:'Länger durchhalten',info:'Ausdauer für lange Touren und Radmarathons',long:1.7,key:[[['tempo'],['grundlage']],[['tempo'],['sweet']],[['sweet'],['tempo']]],ende:['grund45','g-stunde','g-neunzig','g-zwei','g-zweieinhalb','g-drei']},
 ftp:{name:'Mehr Watt',info:'Deine Schwellenleistung anheben',long:1.3,key:[[['sweet'],['tempo']],[['schwelle'],['sweet']],[['schwelle'],['vo2']]],ende:['ramp']},
 berg:{name:'Berge fahren',info:'Lange Anstiege gleichmäßig und mit Reserve hochkommen',long:1.4,key:[[['tempo'],['sweet']],[['berg'],['sweet']],[['berg'],['schwelle','vo2']]],ende:['b-kurz','b-morgen','b-drei','b-finale','b-koenig']},
 rennen:{name:'Rennen fahren',info:'Tempowechsel, Antritte und ein starkes Finale',long:1.2,key:[[['sweet'],['sprint']],[['schwelle','vo2'],['rennen']],[['rennen'],['vo2','hart']]],ende:['n-prolog','n-verfolgung','n-runde','n-klassiker','n-gran']}};
const WEEKS=[4,6,8,12],TIME=[30,45,60,90],LONG=[45,60,90,120,180];
/* Einstieg: per ist die mittlere Belastung je Einheit am Anfang, plus der Zuwachs nach einer geschafften Woche, cap die höchste Härte harter Einheiten am Anfang und Schluss */
const ENTRY=[{name:'Sanft',per:28,plus:1.08,cap:[1,2]},{name:'Normal',per:43,plus:1.06,cap:[2,3]},{name:'Fordernd',per:58,plus:1.05,cap:[2,3]}];

/* ================= Stand =================
   goal, n Wochen, days Wochentage (0 Montag), time und long Minuten, lv Einstieg, test, from erster Tag, ftp0 am Anfang,
   weeks: {Nummer der Planwoche: {list:[{day,id,role,was,skip,done}]}}. role: key, long, easy, recover, test, ende. was: ursprünglicher Tag.
   skip: 'verpasst' oder 'ersetzt'. done: {ride,k,hit,as} mit k Anteil der Einheit, as andere Einheit oder freie Fahrt */
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const valid=q=>plain(q)&&AIMS[q.goal]&&Array.isArray(q.days)&&q.days.length>1&&Number.isInteger(q.from)&&q.n>0&&ENTRY[q.lv]&&plain(q.weeks)&&Object.values(q.weeks).every(w=>Array.isArray(w?.list));
let st=null;const read=()=>{try{const q=JSON.parse(localStorage.getItem(KEY)||'null');st=valid(q)?q:null}catch(e){st=null;console.warn('Trainingsplan:',e.message)}};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(st||{}))}catch(e){console.warn('Trainingsplan:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY){read();if(box.open&&!form)paint()}});

const ok=u=>u.done?.k>=.75,first=()=>weekNo(st.from),index=()=>weekNo(today())-first();
const counted=w=>(w?.list||[]).filter(u=>u.skip!=='ersetzt'||ok(u));
const ratio=w=>{const l=counted(w),all=sum(l.map(u=>loadOf(u.id)));return all?sum(l.map(u=>loadOf(u.id)*Math.min(1,u.done?.k||0)))/all:null};

const strong=u=>['key','long','test','ende'].includes(u.role),lost=u=>u.skip==='verpasst'&&!ok(u);
/* Wochen im Kalender und Schritte des Plans: Eine ausgefallene Woche zählt nicht als Schritt, der Plan wird entsprechend länger */
const kind=(n,k)=>k>=n-1?'ende':n>4&&k%4===3&&k<n-2?'ruhe':'aufbau'; // die Woche vor dem Abschluss ist nie eine Ruhewoche
const slips=(s,j,k,now)=>{const t=kind(s.n,k),w=s.weeks[j];if(!w||t==='ruhe')return false;return j<now&&ratio(w)!==null&&ratio(w)<.4||(t==='ende'||kind(s.n,k+1)==='ende')&&w.list.some(u=>strong(u)&&lost(u))};
const step=(s,i,now)=>{let k=0;for(let j=0;j<i;j++)if(!slips(s,j,k,now))k++;return k};
const total=(s,now)=>{let k=0,j=0;while(k<s.n)if(!slips(s,j++,k,now))k++;return j};

/* Form nach den bisherigen Wochen: per Belastung je Einheit, k Schritt und art der Woche i und warum sie so ist.
   Wochen, die noch kommen, gelten als geschafft, das ergibt die Vorschau */
function course(s,i,now){
 const base=ENTRY[s.lv].per;let per=base,why='start',k=0,out=0; // out: ausgefallene Wochen am Stück, 1 auch bei einer halb gefahrenen
 for(let j=0;j<i;j++){
  const w=s.weeks[j],r=j<now?ratio(w)??(w&&j===0?1:0):1;
  if(slips(s,j,k,now)){out=r<.1?out+1:1;if(out<2)why='rueckt';else{per=Math.max(per*.85,base*.6);why='weg'}continue}
  const art=kind(s.n,k++);out=0;if(art==='ruhe'){why='erholt';continue}
  const hits=(w?.list||[]).filter(u=>u.role==='key'&&u.done&&u.done.hit!=null).map(u=>u.done.hit),hard=j<now&&hits.length&&sum(hits)/hits.length<55;
  if(hard){per*=.94;why='hart'}else if(r>=.8){per*=ENTRY[s.lv].plus;why='steigt'}else why='haelt';
  per=clamp(per,base*.6,base*1.6)}
 const art=kind(s.n,k);return{per,k,art,out,why:why==='rueckt'||why==='weg'?why:art==='ruhe'?'ruhe':art==='ende'?'ende':why}}
/* Einheiten, die aus der letzten Woche in Woche i rücken. Vor einer Ruhewoche ausgefallene kommen danach dran */
function carry(s,i,c,now){
 if(c.art==='ruhe'||c.out>1)return[];let j=i-1,k=c.k-(c.out?0:1);if(!c.out&&k>=0&&kind(s.n,k)==='ruhe')j--;
 const here=s.weeks[i]?.list||[];return(s.weeks[j]?.list||[]).filter(u=>lost(u)&&u.role!=='test'&&(c.out||strong(u))&&!here.some(h=>h.id===u.id&&h.was===(u.was??u.day)))}

/* ================= Eine Woche bauen ================= */
const apart=(a,b)=>Math.min((a-b+7)%7,(b-a+7)%7);
function roles(days){ // Wochentag → Rolle: lange Einheit am Wochenende, harte Tage so weit auseinander wie möglich
 const D=[...days].sort((a,b)=>a-b),long=D.includes(5)?5:D.includes(6)?6:D.at(-1),rest=D.filter(d=>d!==long),R={[long]:'long'};
 let best=null;for(const a of rest)for(const b of rest)if(a<b){const m=Math.min(apart(a,b),apart(a,long),apart(b,long));if(!best||m>best.m)best={m,a,b}}
 const keys=best?.m>1?[best.a,best.b]:[[...rest].sort((a,b)=>apart(b,long)-apart(a,long)||a-b)[0]];
 for(const d of rest)R[d]=keys.includes(d)?'key':(d-long+7)%7===1?'recover':'easy';
 return R}
const WEIGHT={key:1.08,easy:.8,recover:.5,test:.9};
const fits=(p,min)=>p.time<=min*60+150; // zwei Minuten mehr stören niemanden
function choose(goals,want,min,cap,used){ // die Einheit, deren Belastung am besten passt, möglichst eine, die länger nicht dran war
 const from=g=>workouts.LIST.filter(p=>g.includes(p.goal)&&!p.test&&fits(p,min));let L=from(goals);if(!L.length)L=from(['sweet','tempo']); // manche Ziele haben nichts Kurzes
 const cost=p=>Math.abs(p.load-want)/want+(used.get(p.id)||0)+Math.max(0,p.hard-cap)*.8;
 return L.reduce((a,b)=>cost(b)<cost(a)?b:a)}
function build(s,i,now,from){ // from: frühere Tage bleiben leer
 const c=course(s,i,now),{per,art,k}=c,aim=AIMS[s.goal],R=roles(s.days),mon=monday(weekNo(s.from)+i),p=s.n>1?k/(s.n-1):0,phase=p<.4?0:p<.75?1:2;
 const used=new Map();for(const[ago,v]of[[2,.08],[1,.22],[0,.7]])for(const u of s.weeks[i-ago]?.list||[])used.set(u.id,v);
 const late=s.weeks[i-1]?.list.find(u=>u.role==='test'&&lost(u)); // ein verpasster Test kommt in der nächsten Woche zuerst
 const list=Object.keys(R).map(d=>({day:mon+ +d,role:R[d]})).sort((a,b)=>a.day-b.day).filter(u=>u.day>=Math.max(from,s.from));if(!list.length)return[];
 if(art==='ende'){list.forEach((u,k)=>u.role=k===list.length-1?'ende':k===list.length-2&&list.length>2?'recover':k===0&&list.length>2&&s.test&&s.goal!=='ftp'?'test':'easy')}
 else if(s.test&&(i===0&&!s.weeks[0]?.list.some(u=>u.role==='test')||art==='ruhe'||late))(i===0||late?list[0]:list.find(u=>u.role==='key')||list[0]).role='test';
 const W=u=>u.role==='long'?aim.long:WEIGHT[u.role]||1,mean=sum(Object.values(R).map(role=>W({role})))/s.days.length,f=art==='ruhe'?.62:art==='ende'?.7:1,cap=ENTRY[s.lv].cap[p<.5?0:1];const old=carry(s,i,c,now);let nth=0,rest=0; // rest: Belastung, die bisher in der Woche fehlt (oder zu viel ist), gleichen die nächsten Einheiten aus
 for(const u of list){const goal=per*W(u)/mean*f,want=goal+clamp(rest,-.25*goal,.25*goal),min=u.role==='long'||u.role==='ende'?s.long:s.time;let q;const o=old.find(o=>o.role===u.role);
  if(o){old.splice(old.indexOf(o),1);q=UNIT.get(o.id);u.was=o.was??o.day;if(u.role==='key')nth++}
  else if(u.role==='test'){q=UNIT.get(s.lv?'ramp':'x-sanft');if(late)u.was=late.was??late.day}
  else if(u.role==='ende'){const L=aim.ende.map(id=>UNIT.get(id)),fit=L.filter(q=>fits(q,min)&&(q.test||q.load<=per*1.75));q=fit.length?fit.reduce((a,b)=>b.load>a.load?b:a):L[0]}
  else q=choose(u.role==='key'?aim.key[phase][Math.min(1,nth++)]:u.role==='recover'?['erholung']:['grundlage'],want,min,u.role==='key'?art==='aufbau'?cap:1:u.role==='long'?3:1,used);
  u.id=q.id;used.set(q.id,.7);rest+=goal-loadOf(q.id)}
 return list}

/* ================= Nachziehen: begonnene Wochen anlegen, verpasste Einheiten verschieben ================= */
function shift(list,d){let moved=false;
 for(const u of[...list].sort((a,b)=>a.day-b.day)){if(u.day>=d||ok(u)||u.skip)continue;moved=true;
  const free=strong(u)&&list.filter(v=>v.day>=d&&!v.done&&!v.skip&&(!strong(v)||u.role==='test'&&v.role==='key')&&weekNo(v.day)===weekNo(u.day)
    &&(u.role!=='long'&&u.role!=='ende'||fits(UNIT.get(u.id),st.time)||wd(v.day)>4) // eine lange Einheit braucht einen Tag mit genug Zeit
    &&(u.role==='test'||!list.some(o=>o!==u&&o!==v&&!o.skip&&strong(o)&&Math.abs(o.day-v.day)<2))).sort((a,b)=>a.day-b.day)[0];
  if(free){u.was??=u.day;u.day=free.day;free.skip='ersetzt'}else u.skip='verpasst'}
 return moved}
function renew(){
 if(!st)return;const now=index();let q=false;
 for(let i=0;i<=Math.min(now,total(st,i)-1);i++){
  if(!st.weeks[i]){st.weeks[i]={list:build(st,i,i,0)};q=true} // auch Wochen, in denen die App nie offen war: Sie zählen als verpasst
  if(shift(st.weeks[i].list,today()))q=true}
 if(q)write()}
const all_=()=>total(st,index()),over=()=>{if(!st)return false;const n=all_(),i=index();return i>=n||i===n-1&&counted(st.weeks[i]).every(u=>ok(u)||u.skip)&&!st.weeks[i].list.some(u=>strong(u)&&lost(u))};
const week=()=>st?.weeks[clamp(index(),0,all_()-1)],units=()=>[...(week()?.list||[])].sort((a,b)=>a.day-b.day);
const todo=()=>over()?[]:units().filter(u=>!ok(u)&&!u.skip),due=()=>todo().find(u=>u.day===today()),next=()=>todo().find(u=>u.day>today());
const every=()=>sum(Object.values(st.weeks).map(w=>w.list.filter(ok).length));

/* ================= Abhaken ================= */
function book(r,share){
 if(!st||over())return;renew();const d=dayNo(r.id),i=weekNo(d)-first(),list=st.weeks[i]?.list;if(!list||d<st.from)return;let q=false;
 const mark=(u,done)=>{const before=ok(u),old=u.done;if(old&&old.k>=done.k)return;u.done=done;q=true;if(!before&&ok(u))reward(u,i)};
 const near=l=>l.sort((a,b)=>Math.abs(a.day-d)-Math.abs(b.day-d))[0],taken=new Set(list.filter(u=>u.done?.ride===r.id).map(u=>u.done.at)); // at: das wievielte Training der Fahrt
 for(const[at,t]of(r.trainings||[]).entries()){const p=UNIT.get(t.id),k=t.ftp?1:clamp(t.t/t.full||0,0,1);if(!p||taken.has(at))continue;
  const hit=share(t),done={ride:r.id,at,k:+k.toFixed(2),hit},same=near(list.filter(u=>u.id===t.id&&!ok(u)));
  if(same)mark(same,done);
  else{const u=list.find(u=>u.day===d&&!u.done&&!u.skip&&u.role!=='test'&&k>=.75&&loadOf(t.id)>=loadOf(u.id)*.7);if(u)mark(u,{...done,as:p.name})}}
 if(!r.trainings?.length){const u=list.find(u=>u.day===d&&!u.done&&!u.skip&&['easy','long','recover'].includes(u.role));if(u&&r.t>=UNIT.get(u.id).time*.8)mark(u,{ride:r.id,k:1,hit:null,as:'Freie Fahrt'})}
 if(q)write()}
function reward(u,i){
 const w=st.weeks[i],id='plan:'+st.at,l=counted(w),n=l.filter(ok).length,all=l.every(ok);
 let c=konto.earn(40,'Trainingsplan: '+UNIT.get(u.id).name,{key:id+':'+i+':'+w.list.indexOf(u),free:1});
 if(all)c+=konto.earn(100,'Trainingsplan: Woche '+(i+1)+' komplett',{key:id+':w'+i,free:1});
 if(u.role==='ende')c+=konto.earn(300,'Trainingsplan geschafft',{key:id+':ende',free:1});
 note({title:u.role==='ende'?'Trainingsplan geschafft':all?'Woche '+(i+1)+' komplett':'Trainingsplan: '+n+' von '+l.length+' diese Woche',text:'Jochen: „'+line(u.role==='ende'?'fertig':all?'woche':'gut')+'“'+(c?' +'+coin(c):'')})}

/* ================= Was Jochen sagt ================= */
const SAGT={
 frage:['So. Du willst also besser werden. Sag mir, wie viel Zeit du hast, und lüg mich nicht an.'],
 start:['Neuer Plan, alte Beine. Das kriegen wir hin.','Woche eins. Da ist noch jeder motiviert.'],
 steigt:['Letzte Woche war ordentlich. Zur Strafe wird diese schwerer.','Du hast geliefert. Also lege ich eine Schippe drauf.'],
 haelt:['Letzte Woche fehlte was. Geschenkt gibt es hier nichts, das holen wir jetzt nach.','Mehr gibt es erst, wenn du eine Woche komplett fährst.'],
 rueckt:['Ich habe gewartet. Mit Pfeife. Allein. Dann eben jetzt.','Weglaufen hilft nicht. Der Plan läuft hinterher.'],
 weg:['Ach, du lebst noch! Wir steigen leichter ein. Gewöhn dich nicht dran.'],
 hart:['Die harten Einheiten waren zu hart. Mein Fehler. Sag das keinem. Ich nehme etwas raus.'],
 erholt:['Ausgeruht? Gut. Jetzt gibt es keine Ausreden mehr.'],
 ruhe:['Ruhewoche. Ja, das steht wirklich im Plan. Nein, ich bin nicht krank.'],
 ende:['Letzte Woche. Beine frisch halten, und am Ende zeigst du mir, was du kannst.'],
 heute:['Heute steht was an. Das Rad wartet. Ich auch.','Quäl dich du faules Stück Fleisch!','Nicht überlegen. Aufsteigen.','Fünf Minuten, dann willst du nicht mehr runter. Zehn, dann doch.'],
 frei:['Heute ist frei. Beine hoch. Das ist ein Befehl.','Ruhetag. Stark wirst du in der Pause, nicht auf dem Rad.'],
 erledigt:['Für heute reicht es. Geh duschen.','Erledigt. Ich habe nichts zu meckern. Ungewohnt.'],
 verschoben:['Du warst nicht da, also habe ich umgebaut. Geschenkt wird dir nichts.'],
 gut:['Abgehakt. Weitermachen.','Hm. Das war ordentlich.','Einer weniger. Viele bleiben.'],
 woche:['Eine ganze Woche ohne Ausrede. Ich muss mich setzen.','Alles gefahren. Wer bist du, und wo ist der andere?'],
 fertig:['Durchgezogen. Ich bin fast stolz. Fast.'],
 platt:['Du siehst aus wie mein altes Handtuch. Heute locker oder gar nicht, morgen reden wir weiter.'],
 vorbei:['Der Plan ist vorbei. Ich habe schon den nächsten im Kopf.']};
const line=k=>{const l=SAGT[k];return l[today()%l.length]};
const WARUM={start:'',steigt:'Du hast letzte Woche fast alles geschafft, deshalb wird es diese Woche etwas schwerer.',haelt:'Letzte Woche ist etwas ausgefallen, deshalb wird es diese Woche nicht schwerer.',
 rueckt:'Was letzte Woche ausgefallen ist, rückt in diese Woche. Der Rest des Plans verschiebt sich um eine Woche nach hinten.',
 weg:'Du bist länger nicht gefahren. Der Plan geht dort weiter, wo du aufgehört hast, nur etwas leichter.',hart:'In den harten Einheiten lagst du oft unter den Vorgaben, deshalb ist diese Woche etwas leichter.',erholt:'Nach der Ruhewoche geht es mit dem Aufbau weiter.',
 ruhe:'Ruhewoche mit weniger Belastung, damit dein Körper aufholen kann.',ende:'Abschlusswoche: wenig Umfang, am Ende die Probe aufs Exempel.'};

/* ================= Anzeige ================= */
const face=n=>self.portraet&&self.jochen?self.portraet(self.jochen.who,n):el('span',{className:'face',textContent:'J'});
const speech=(t,...more)=>el('div',{className:'brief pjo'},face(92),el('div',{},el('small',{textContent:'Trainer Jochen'}),el('p',{className:'sagt',textContent:'„'+t+'“'}),...more.filter(Boolean)));
const mins=p=>Math.round(p.time/60)+' min',hours=m=>m<60?m+' min':(m/60|0)+' h'+(m%60?' '+m%60+' min':''),ROLE={key:'Harte Einheit',long:'Lange Einheit',easy:'Lockere Einheit',recover:'Erholung',test:'Test',ende:'Abschluss'};
const go=u=>{box.close();start(UNIT.get(u.id))};
const pic=p=>{const g=workouts.picture(p.steps);g.classList.add('ppic');return g};
const flow=p=>workouts.fold(p.steps).filter(q=>q.n>1).map(q=>q.n+' × '+q.steps.map(([s,a,b])=>(s<60?s+' s':s%60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min':s/60+' min')+(a===null?'':' bei '+Math.round((a+b)/2*cfg.ftp*workouts.scale(p.id))+' W')).join(', '))[0]||'';
const big=u=>{const p=UNIT.get(u.id),t=today(),f=flow(p);return el('div',{className:'loot pday'},el('small',{textContent:(u.day===t?'Heute':u.day===t+1?'Morgen':dayName(u.day))+' · '+ROLE[u.role]}),el('b',{textContent:p.name}),el('p',{textContent:p.info+(/[.!?]$/.test(p.info)?'':'.')}),pic(p),
  el('p',{textContent:mins(p)+' · '+workouts.LEVEL[p.hard]+(f?' · '+f:'')+(workouts.scale(p.id)!==1?' · von Jochen angepasst auf '+Math.round(workouts.scale(p.id)*100)+' %':'')}),el('div',{className:'bar'},el('button',{className:u.day===t?'go':'',textContent:u.day===t?'Einheit starten':'Schon heute fahren',onclick:()=>go(u)})))};
const brief_=n=>show(n,{weekday:'short',day:'numeric',month:'short'});
const from=u=>weekNo(u.was)===weekNo(u.day)?dayName(u.was):dayName(u.was)+', '+date(u.was);
const moves=u=>strong(u)&&course(st,index(),index()).art!=='ruhe'; // was in einer Ruhewoche ausfällt, holt niemand nach
const state=u=>{const o=u.done;return ok(u)?(o.as?'Geschafft mit: '+o.as:'Geschafft')+(o.hit!=null?', '+o.hit+' % im Ziel':''):u.skip==='ersetzt'?'Entfällt, macht Platz für eine verschobene Einheit':u.skip?(o?Math.round(o.k*100)+' % gefahren':'Verpasst')+(moves(u)?', rückt in eine der nächsten Wochen':''):o?Math.round(o.k*100)+' % gefahren, noch offen':u.was!==undefined?'Verschoben von '+from(u):''};
const row=(u,live)=>{const p=UNIT.get(u.id),s=live?state(u):'',b=el(live&&!ok(u)&&u.skip!=='ersetzt'?'button':'div',{className:'punit'+(ok(u)?' done':u.skip?' weg':'')},el('i',{ariaHidden:'true',textContent:ok(u)?'✓':SHORT[wd(u.day)]}),
  el('span',{},el('b',{textContent:p.name}),el('small',{textContent:(live?dayName(u.day)+' · ':'')+ROLE[u.role]+' · '+mins(p)}),...(s?[el('small',{className:'pst',textContent:s})]:[])),pic(p));
 if(b.tagName==='BUTTON'){b.onclick=()=>go(u);b.setAttribute('aria-label',p.name+' starten, '+dayName(u.day)+(s?', '+s:''))}
 return b};
const strip=()=>{const mon=monday(first()+clamp(index(),0,all_()-1)),L=units();return el('div',{className:'week'},...Array.from({length:7},(_,i)=>{const d=mon+i,l=L.filter(u=>u.day===d&&u.skip!=='ersetzt'),u=l.find(ok)||l[0],y=u&&ok(u),e=el('span',{className:(y?'ok':'')+(d===today()?' now':'')+(u?'':' frei')},el('i',{textContent:y?'✓':u?.skip?'–':u?'●':'',ariaHidden:'true'}),SHORT[i]);
  e.setAttribute('role','img');e.setAttribute('aria-label',dayName(d)+': '+(u?UNIT.get(u.id).name+(y?', geschafft':u.skip?', verpasst':', offen'):'frei'));return e}))};

/* Vorschau: alle Wochen des Plans, vergangene wie gefahren, künftige unter der Annahme, dass alles klappt */
function preview(s,now){const q={...s,weeks:{...s.weeks}},n0=Math.max(0,now);return Array.from({length:total(s,n0)},(_,i)=>{if(!q.weeks[i])q.weeks[i]={list:build(q,i,n0,0)};const l=counted(q.weeks[i]),c=course(q,i,n0);
  return{i,k:c.k,art:c.art,aus:slips(q,i,c.k,n0)&&i<n0,list:l,load:sum(l.map(u=>loadOf(u.id))),done:sum(l.map(u=>loadOf(u.id)*(u.done?.k||0))),time:sum(l.map(u=>UNIT.get(u.id).time))}})}
const NAMES={aufbau:'Aufbau',ruhe:'Ruhewoche',ende:'Abschluss'};
function chart(P,now){const top=Math.max(...P.map(w=>w.load))||1,box=el('div',{className:'pweeks'},...P.map(w=>{const a=el('i'),b=el('em'),e=el('div',{className:(w.aus?'aus':w.art)+(w.i===now?' now':'')},el('span',{},a),w.aus?'–':w.k+1+'');a.style.height=w.load/top*100+'%';b.style.height=Math.min(100,w.done/(w.load||1)*100)+'%';a.append(b);e.title=w.aus?'Ausgefallen, der Plan ist um eine Woche nach hinten gerückt':'Woche '+(w.k+1)+', '+NAMES[w.art]+': Belastung '+Math.round(w.load);return e}));
 box.style.gridTemplateColumns=`repeat(${P.length},1fr)`;box.setAttribute('role','img');box.setAttribute('aria-label','Geplante Belastung je Woche: '+P.map(w=>Math.round(w.load)).join(', '));return box}

const box=el('dialog',{id:'dPlan',className:'broad hub'}),body=el('div',{});box.append(el('h2',{tabIndex:-1,autofocus:true,textContent:'Trainingsplan'}),body);document.body.append(box);
box.addEventListener('close',()=>{form=null;api.closed?.()});
let form=null; // Angaben im Fragebogen, solange er offen ist

function plan(){
 const now=index(),P=preview(st,now),aim=AIMS[st.goal],end=monday(first()+P.length)-1,late=P.length-st.n;
 if(over()){const n=every(),df=cfg.ftp-st.ftp0;
  return[speech(line('vorbei')),el('h3',{textContent:aim.name+': '+many(st.n,'Woche','Wochen')+' sind um'}),el('p',{textContent:'Du hast '+many(n,'Einheit','Einheiten')+' geschafft.'+(df>0?' Deine FTP ist von '+st.ftp0+' auf '+cfg.ftp+' Watt gestiegen.':' Deine FTP liegt bei '+cfg.ftp+' Watt.')}),chart(P,-1),
   el('div',{className:'bar'},el('button',{className:'go',textContent:'Neuen Plan machen',onclick:()=>ask()}))]}
 const before=now<0,cur=before?null:course(st,now,now),u=due(),v=u?null:next(),did=units().some(q=>ok(q)&&(q.day===today()||dayNo(q.done.ride)===today())),moved=units().some(q=>q.was!==undefined&&!ok(q)&&!q.skip);
 const said=before?'start':moved&&!did?'verschoben':u?'heute':did?'erledigt':wd(today())===0||!units().some(ok)&&cur.why!=='start'?cur.why:'frei';
 const tired=u&&strong(u)&&self.__form?.at?.().state==='platt'; // Formkurve aus formkurve.js, falls es sie gibt: Der Plan bleibt, Jochen rät nur
 const why=tired?'Deine Formkurve zeigt, dass du gerade sehr müde bist. Verschieb die harte Einheit lieber um einen Tag.':before?'Los geht es am '+dayName(st.from)+', '+date(st.from)+'.':WARUM[cur.why],L=units(),rest=P.filter(w=>w.i>now),w=P[Math.max(0,now)];
 const news=before?[]:[...L.filter(q=>q.was!==undefined&&!q.skip&&!ok(q)).map(q=>UNIT.get(q.id).name+': '+brief_(q.was)+' auf '+brief_(q.day)),
  ...L.filter(q=>lost(q)&&moves(q)).map(q=>UNIT.get(q.id).name+': in eine der nächsten Wochen'),...(late?['Ende des Plans: '+brief_(monday(first()+st.n)-1)+' auf '+brief_(end)]:[])];
 return[speech(line(tired?'platt':said),why&&el('p',{textContent:why})),
  ...(news.length?[el('div',{className:'pnews'},el('b',{textContent:'Dein Plan hat sich angepasst. Verschoben:'}),el('ul',{},...news.map(textContent=>el('li',{textContent}))))]:[]),
  ...(u?[big(u)]:v?[big(v)]:[]),
  ...(before?[]:[el('h3',{textContent:'Woche '+(cur.k+1)+' von '+st.n+', '+NAMES[cur.art]}),strip(),...L.map(q=>row(q,true)),el('p',{className:'fine',textContent:'Tippe auf eine offene Einheit, um sie heute zu fahren. Der Tag spielt keine Rolle, solange es dieselbe Woche ist.'})]),
  el('h3',{textContent:aim.name+' bis '+date(end)}),chart(P,now),el('p',{className:'fine',textContent:'Geplante Belastung je Woche, dunkel ist gefahren. Künftige Wochen ändern sich mit dem, was du schaffst.'}),
  ...rest.map(w=>el('details',{},el('summary',{},'Woche '+(w.k+1)+', '+NAMES[w.art],el('small',{textContent:' ab '+date(monday(first()+w.i))+' · '+many(w.list.length,'Einheit','Einheiten')+' · '+hours(Math.round(w.time/300)*5)})),...w.list.map(q=>row(q)))),
  el('div',{className:'bar'},el('button',{textContent:'Plan ändern',onclick:()=>ask(st)}),el('button',{textContent:'Plan beenden',onclick:e=>{const b=e.currentTarget;if(b.textContent==='Plan beenden')return void(b.textContent='Wirklich beenden?');st=null;write();ask()}})),
  el('p',{className:'fine',textContent:'Einheiten zählen nur mit Trainer und ab drei Vierteln der Dauer. Lockere und lange Einheiten kannst du auch als freie Fahrt fahren, wenn sie ähnlich lang ist. Verpasste harte und lange Einheiten verschiebt der Plan, lockere nur, wenn fast die ganze Woche ausfällt. Wenn du krank bist, pausier einfach: Der Plan wartet.'})]}

/* Fragebogen. old: laufender Plan, der geändert wird */
async function ask(old=null){
 form=old?{...old,old}:{goal:'fit',n:8,days:[1,3,5],time:45,long:90,lv:0,test:true,when:null};if(!old)form.hint='';paint();if(!box.open)box.showModal();box.scrollTop=0;if(old)return;
 const f=form,since=Date.now()-28*864e5,L=(await rides()).filter(r=>r.id>since&&r.t>=600);if(form!==f)return; // der Einstieg richtet sich nach den letzten vier Wochen
 const per=L.length?sum(L.map(api.load))/L.length:0,weekly=L.length*per/4;if(!f.touched)f.lv=L.length<4?0:per<36?0:per<54||L.length<8?1:2;
 f.hint=L.length?'In den letzten vier Wochen bist du '+many(L.length,'Mal','Mal')+' gefahren, im Schnitt mit Belastung '+Math.round(weekly)+' pro Woche. Dazu passt „'+ENTRY[f.lv].name+'“.':'Aus den letzten vier Wochen gibt es noch keine Fahrten. „Sanft“ ist dann der sichere Anfang.';paint()}
function draft(){const f=form,t=today(),left=f.days.filter(d=>d>=wd(t)).length,when=f.when??(left*2>=f.days.length?'heute':'montag'),from=f.old?f.old.from:when==='heute'&&left?t:monday(weekNo(t)+1);
 return{goal:f.goal,n:f.n,days:[...f.days].sort((a,b)=>a-b),time:f.time,long:Math.max(f.long,f.time),lv:f.lv,test:f.test,from,ftp0:f.old?.ftp0??cfg.ftp,at:f.old?.at??Date.now(),weeks:f.old?.weeks||{}}}
/* Geänderter Plan: Was schon gefahren oder vorbei ist, bleibt, der Rest der Woche wird neu gebaut */
function apply(s){const i=weekNo(today())-weekNo(s.from);if(form.old&&i>=0&&s.weeks[i]){const keep=s.weeks[i].list.filter(u=>u.done||u.day<today()&&u.skip!=='ersetzt'),busy=new Set(keep.filter(ok).map(u=>u.day)),w={...s.weeks,[i]:{list:keep}};
  w[i]={list:[...keep,...build({...s,weeks:w},i,i,today()).filter(u=>!busy.has(u.day)&&!(u.day===today()&&keep.some(k=>ok(k)&&dayNo(k.done.ride)===today())))]};s={...s,weeks:w}}
 st=s;form=null;write();renew();paint();box.scrollTop=0;api.closed?.()}
function questions(){
 const f=form,s=draft(),set=o=>{Object.assign(f,o);paint()},chips=(name,list,on,pick,off=()=>false)=>{const g=el('div',{className:'pchips'},...list.map(([v,t])=>{const b=el('button',{textContent:t,disabled:off(v),onclick:()=>pick(v)});b.setAttribute('aria-pressed',on(v));return b}));g.setAttribute('role','group');g.setAttribute('aria-label',name);return g};
 const now=f.old?weekNo(today())-weekNo(s.from):-1,enough=f.days.length>1&&f.days.length<7,P=enough&&preview(s,now),full=P&&P.filter(w=>w.art==='aufbau'&&w.i>=Math.max(0,now)&&w.list.length===s.days.length),avg=full?.length?sum(full.map(w=>w.time))/full.length/60:0;
 const goals=el('div',{className:'goals'},...Object.entries(AIMS).map(([k,a])=>{const b=el('button',{onclick:()=>set({goal:k})},el('b',{textContent:a.name}),el('small',{textContent:a.info}));b.setAttribute('aria-pressed',f.goal===k);return b}));
 return[speech(line('frage')),el('h3',{textContent:'Was ist dein Ziel?'}),goals,
  el('h3',{textContent:'Wie lange?'}),chips('Dauer',WEEKS.map(n=>[n,n+' Wochen']),n=>f.n===n,n=>set({n}),n=>f.old&&n<=step(s,now,now)+1),
  el('h3',{textContent:'An welchen Tagen?'}),chips('Tage',SHORT.map((t,i)=>[i,t]),d=>f.days.includes(d),d=>set({days:f.days.includes(d)?f.days.filter(x=>x!==d):[...f.days,d]})),
  ...(enough?[]:[el('p',{role:'alert',textContent:f.days.length<2?'Wähle mindestens zwei Tage.':'Lass mindestens einen Tag frei, sonst fehlt die Erholung.'})]),
  el('h3',{textContent:'Wie viel Zeit hast du pro Einheit?'}),chips('Zeit pro Einheit',TIME.map(t=>[t,hours(t)]),t=>f.time===t,t=>set({time:t})),
  el('h3',{textContent:'Und für die lange Einheit in der Woche?'}),chips('Zeit für die lange Einheit',LONG.map(t=>[t,hours(t)]),t=>s.long===t,t=>set({long:t}),t=>t<f.time),
  el('h3',{textContent:'Wie willst du einsteigen?'}),chips('Einstieg',ENTRY.map((e,i)=>[i,e.name]),i=>f.lv===i,lv=>set({lv,touched:true})),...(f.hint?[el('p',{className:'fine',textContent:f.hint})]:[]),
  el('label',{className:'set'},el('span',{},el('b',{textContent:'FTP-Tests einplanen'}),el('small',{textContent:'Am Anfang und danach etwa alle vier Wochen. So stimmen die Wattzahlen wieder.'})),el('input',{type:'checkbox',checked:f.test,onchange:e=>set({test:e.target.checked})})),
  ...(f.old?[]:[el('h3',{textContent:'Wann geht es los?'}),chips('Beginn',[['heute','Diese Woche'],['montag','Nächsten Montag']],w=>(s.from===monday(weekNo(today())+1)?'montag':'heute')===w,when=>set({when}),w=>w==='heute'&&!f.days.some(d=>d>=wd(today())))]),
  ...(P?[el('div',{className:'loot pday'},el('b',{textContent:AIMS[f.goal].name+' in '+s.n+' Wochen'}),el('p',{textContent:s.days.length+' Einheiten pro Woche, zusammen etwa '+hours(Math.round(avg/5)*5)+'. Letzter Tag: '+date(monday(weekNo(s.from)+s.n)-1)+'.'}),chart(P,-1))]:[]),
  el('div',{className:'bar'},...(f.old?[el('button',{textContent:'Abbrechen',onclick:()=>{form=null;paint()}})]:[]),el('button',{className:'go',textContent:f.old?'Änderungen übernehmen':'Plan starten',disabled:!enough,onclick:()=>apply(draft())}))]}

/* Beim Tippen im Fragebogen bleibt der Fokus auf demselben Knopf */
function paint(){const list=()=>[...body.querySelectorAll('button,input')],at=list().indexOf(document.activeElement),n=list().length;if(!form)renew();body.className=form?'pform':'';body.replaceChildren(...(form?questions():plan()));if(at>=0&&form)(list().length===n?list()[at]:null)?.focus({preventScroll:true})}
function open(){read();frame(box);if(!st)return void ask();form=null;paint();if(!box.open)box.showModal();box.scrollTop=0}

/* Karte oben in der Trainingsauswahl */
function card(){renew();const u=st&&due(),v=st&&!u&&next(),p=(u||v)&&UNIT.get((u||v).id),b=el('button',{className:'pcard',onclick:open},face(64),el('span',{},el('b',{textContent:st?'Dein Trainingsplan':'Trainingsplan mit Jochen'}),
  el('small',{textContent:!st?'Mehrere Wochen, passend zu deinem Ziel und deiner Zeit':over()?'Geschafft. Zeit für den nächsten.':u?'Heute: '+p.name+', '+mins(p):v?'Heute frei. '+dayName(v.day)+': '+p.name:index()<0?'Los geht es am '+dayName(st.from):'Diese Woche ist nichts mehr offen'})));return b}
const brief=()=>{if(!st)return'';renew();if(over())return'';const u=due();return u?'Heute im Plan: '+UNIT.get(u.id).name:'Im Plan: heute frei'};
return{open,card,brief,book,renew,AIMS,build,preview,roles,course,ratio,over,get state(){return st},set state(v){st=v;write()}}};

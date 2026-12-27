/* Kampagne der Karriere: Missionen in Kapiteln, mit Dialogszenen davor und danach und Funk während der Fahrt.

   Eine Mission steht in CHAPTERS als Datensatz. typ bestimmt den Ablauf:
     fahrt    ankommen, ohne Vorgabe
     zeit     das Ziel in einer Zeit erreichen. f: Anteil der FTP, aus dem die Zeit gerechnet wird
     training Vorgaben eines Workouts treffen. steps wie bei PLANS in index.html
     liga     das nächste Ligarennen, goal: mindestens dieser Platz
     duell    gegen einen Rivalen, von from über len Meter
   on: Strecke aus TOURS, laps: Runden, bis: Passhöhe, an der die Mission endet. radio: [Anteil des Wegs, wer, Text].
   Nach jedem Fehlversuch wird das Ziel drei Prozent leichter, höchstens fünfmal. Gewertet wird nur mit Trainer. */
self.kampagne=api=>{
const{ride,live,konto,CAST,el,dec,coin,clock,say,sound,state,keep,tour,liga}=api;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ================= Figuren ================= */
const WHO={
 marga:{name:'Marga',rolle:'Teamchefin',skin:'#d9a27c',hair:'#b9b4ab',top:'#1c8c96',line:'#fff6e6',cut:'dutt',brille:1,back:'#f0c987'},
 piet:{name:'Piet',rolle:'Mechaniker',skin:'#e6b792',hair:'#a8522a',top:'#3b5a6b',line:'#f7c62f',cut:'kurz',bart:1,kappe:'#d8402b',back:'#bcd6c6'},
 du:{name:'',rolle:'',back:'#ffd24a'}};
const CUT={nadia:'zopf',henrike:'bob',suki:'dutt'};
for(const c of CAST){const h=n=>'#'+n.toString(16).padStart(6,'0');WHO[c.id]={name:c.name,rolle:c.typ,skin:c.look[2],hair:c.look[3],top:h(c.look[0]),line:h(c.look[1]),cut:CUT[c.id]||'kurz',bart:c.look[4].beard==='bart',back:{rocco:'#e9b0a0',alwin:'#d8c7a4',jonte:'#c9dfa8'}[c.id]||'#c4d3e6'}}
const me=()=>{const f=api.fit();return{...WHO.du,name:api.name(),skin:f.cSkin,hair:f.cHair,top:f.cJersey,line:f.cAccent,cut:f.figur==='frau'?({kurz:'kurz',bob:'bob',dutt:'dutt'}[f.hair]||'zopf'):'kurz',bart:f.beard==='bart'}};
const who=id=>id==='du'?me():WHO[id];
/* Porträt als kleine Zeichnung */
const face=(id,size)=>{const p=who(id),dark='#2a211d',e=el('span',{className:'portrait'});e.style.width=e.style.height=size+'px';
 const back={zopf:`<path d="M66 34q20 4 15 40q-4 8-9 1q3-22-9-30z" fill="${p.hair}"/>`,dutt:`<circle cx="50" cy="13" r="9" fill="${p.hair}"/>`,bob:`<path d="M27 40q0-26 23-26t23 26v20q-6 6-12 2H39q-6 4-12-2z" fill="${p.hair}"/>`}[p.cut]||'';
 e.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${p.back}"/><circle cx="78" cy="24" r="34" fill="#fff" opacity=".22"/>${back}<path d="M12 104q2-28 26-31h24q24 3 26 31z" fill="${p.top}"/><path d="M37 73q13 15 26 0l3 3q-16 19-32 0z" fill="${p.line}"/><path d="M42 58h16v17q-8 8-16 0z" fill="${p.skin}"/><path d="M42 64q8 7 16 0v5q-8 7-16 0z" fill="#000" opacity=".14"/><ellipse cx="30.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><ellipse cx="69.500" cy="46" rx="3.500" ry="5" fill="${p.skin}"/><path d="M31 40q0-21 19-21t19 21q0 28-19 28t-19-28z" fill="${p.skin}"/>`
 +(p.bart?`<path d="M31 45q3 7 9 7q10-4 20 0q6 0 9-7q0 25-19 25t-19-25z" fill="${p.hair}"/>`:'')
 +`<path d="M29 41q-2-26 21-26t21 26q-5-12-13-13q-12 5-22 1q-5 3-7 12z" fill="${p.hair}"/>`+(p.kappe?`<path d="M29 33q0-19 21-19t21 19q-21-8-42 0z" fill="${p.kappe}"/><path d="M29 33q21-9 45 2q-22-3-45-2z" fill="${p.kappe}" stroke="#0003"/>`:'')
 +`<circle cx="42" cy="44" r="2.300" fill="${dark}"/><circle cx="58" cy="44" r="2.300" fill="${dark}"/><path d="M37.500 39q4-3 8-1M54.500 38q4-2 8 1" fill="none" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/><path d="M50 46l-2 6h4" fill="none" stroke="#0004" stroke-width="1.500"/><path d="M43 57q7 6 14 0" fill="${p.bart?'#fff6e6':'none'}" stroke="${dark}" stroke-width="1.800" stroke-linecap="round"/>`
 +(p.brille?`<g fill="#fff3" stroke="${dark}" stroke-width="1.700"><circle cx="42" cy="44.500" r="6"/><circle cx="58" cy="44.500" r="6"/><path d="M48 44h4"/></g>`:'')+'</svg>';return e};

/* ================= Kapitel ================= */
const CHAPTERS=[{id:'hafen',name:'Der Neue in der Hafenstadt',info:'Ein geliehenes Rad, ein altes Café und ein Sprinter, der dich nicht ernst nimmt.',missions:[
 {id:'leihrad',name:'Das Leihrad',typ:'fahrt',on:'stadt',laps:2,ziel:'Fahre zwei Runden durch die Hafenstadt.',
  vor:[['marga','Du bist also {name}. Ich bin Marga. Mir gehören das Café Möwe und die kleinste Rennmannschaft der Insel.'],['du','Wie klein ist die denn?'],['marga','Seit eben hat sie ein Mitglied. Vorausgesetzt, du fällst mir nicht vom Rad.'],['piet','Piet, Werkstatt. Das Rad ist geliehen, also keine Kratzer. Fahr zwei Runden durch die Stadt, dann sehen wir weiter.']],
  radio:[[.04,'marga','Hörst du mich? Gut. Ich bin ab jetzt in deinem Ohr. Roll erst mal locker.'],[.25,'piet','Klingt sauber. Also das Rad. Bei dir höre ich es schnaufen.'],[.45,'marga','Fahr dicht hinter anderen her, dann sparst du fast ein Drittel Luftwiderstand.'],[.7,'jonte','Hey, neues Gesicht! Ich bin Jonte. Wir sehen uns bestimmt noch.'],[.9,'marga','Letzte Kurve. Komm rein, der Kaffee ist fertig.']],
  gut:[['piet','Kein Kratzer. Ich bin beeindruckt.'],['marga','Runder Tritt, ruhiger Kopf. Damit kann ich arbeiten. Willkommen im Team Möwe!']]},
 {id:'espresso',name:'Espresso-Express',typ:'zeit',f:.74,on:'altstadt',laps:1,ziel:'Bring die Bohnen durch die Altstadt und zurück, bevor die Zeit abläuft.',
  vor:[['marga','Notfall! Die Winzer oben in den Reben haben keinen Kaffee mehr.'],['du','Und das ist ein Notfall?'],['marga','Du kennst die Winzer nicht. Piet hat dir zwei Kilo Bohnen in die Tasche gepackt. Durch die Altstadt, hoch in die Reben und zurück.'],['piet','Zügig, aber ohne Hektik. Wer am Anfang rast, steht am Ende.']],
  radio:[[.05,'marga','Die Uhr läuft. Teil dir die Kraft ein.'],[.35,'piet','Kopfsteinpflaster! Bleib locker im Lenker.'],[.6,'marga','Die Winzer winken schon. Bohnen abgeworfen, weiter!'],[.85,'marga','Endspurt. Ich sehe dich gleich an der Ecke.']],
  gut:[['marga','Die Winzer haben eben angerufen. Sie haben geweint vor Glück.'],['piet','Und eine Kiste Trauben geschickt. Davon steht nichts im Mietvertrag fürs Rad, aber ich will nicht so sein.']],
  schlecht:[['marga','Die Winzer mussten Tee trinken. Tee! Das versuchen wir noch mal.']]},
 {id:'werkbank',name:'Piets Werkbank',typ:'training',on:'kap',steps:[[240,.5,.7],[60,1.05,1.05],[60,.55,.55],[60,1.05,1.05],[60,.55,.55],[60,1.05,1.05],[60,.55,.55],[60,1.1,1.1],[180,.55,.45]],quote:60,ziel:'Triff im Training mindestens 60 Prozent der Zeit die vorgegebene Leistung.',
  vor:[['piet','Rad einstellen kann jeder. Heute stelle ich dich ein.'],['du','Muss ich mir Sorgen machen?'],['piet','Viermal eine Minute hart, dazwischen locker. Der Trainer gibt dir die Wattzahl vor, du trittst einfach gleichmäßig weiter.'],['marga','Und trink was!']],
  radio:[[.03,'piet','Erst warm werden. Die Kraft kommt von allein.'],[.31,'piet','Erste Minute! Nicht reißen, drücken.'],[.45,'marga','Schön. Und jetzt atmen.'],[.72,'piet','Einer noch, dann hast du es.'],[.85,'piet','Fertig. Ausrollen, Beine lockern.']],
  gut:[['piet','Sitzt, passt und hat Luft. Das meine ich ernst: Du hast noch Luft.'],['marga','Gut so. Denn ab morgen läuft die Uhr. Alwin hat nach dir gefragt.']],
  schlecht:[['piet','Zu früh aufgehört oder zu weit daneben. Nicht schlimm, eine Schraube zieht man auch zweimal nach.']]},
 {id:'kapuhr',name:'Die Uhr am Kap',typ:'zeit',f:.88,on:'kap',laps:1,ziel:'Unterbiete die Bestzeit, die Alwin am Kap hält.',
  vor:[['alwin','Du bist Margas neuer Schützling? Ich halte die Bestzeit am Kap. Seit elf Jahren.'],['du','Dann wird es ja Zeit.'],['alwin','Hihi. Frech. Bitte, die Straße ist frei.'],['marga','Alleine gegen die Uhr, kein Hinterrad hilft. Such dir ein Tempo, das gerade noch geht, und halte es.']],
  radio:[[.05,'marga','Nicht überziehen! Die ersten zwei Minuten fühlen sich immer zu leicht an.'],[.35,'alwin','An dieser Stelle hatte ich damals Rückenwind. Sag das niemandem.'],[.6,'marga','Jetzt wird es ehrlich. Gleichmäßig weiter.'],[.85,'marga','Alles raus, was noch da ist!']],
  gut:[['alwin','Elf Jahre. Na gut. Dann muss ich wohl wieder trainieren.'],['marga','Er lächelt! Das habe ich seit elf Jahren nicht gesehen.'],['alwin','Ein Rat noch: Am Waldpass zeigt sich, wer wirklich fahren kann.']],
  schlecht:[['alwin','Knapp daneben ist auch vorbei. Komm ruhig wieder, ich bin jeden Tag hier.']]},
 {id:'waldpass',name:'Angriff am Waldpass',typ:'zeit',f:.86,on:'wald',bis:'Waldpass',ziel:'Erreiche die Höhe des Waldpasses, bevor die Zeit abläuft.',
  vor:[['marga','Dein erster richtiger Berg. Bis zum Schild oben zählt die Zeit, danach darfst du rollen.'],['suki','Oh, ein Neuer! Ich fahre auch hoch. Letzter zahlt das Eis!'],['du','Wer war das denn?'],['marga','Suki. Startet immer wie eine Rakete. Fahr dein eigenes Tempo, sonst bezahlst du mehr als nur das Eis.']],
  radio:[[.05,'marga','Bis zum Fuß des Bergs ruhig bleiben.'],[.4,'suki','Huhu! Von hier vorn sieht das alles ganz leicht aus!'],[.6,'marga','Jetzt geht es richtig hoch. Leichter Gang, runder Tritt.'],[.8,'marga','Suki wird langsamer. Ich habe es dir gesagt.'],[.93,'marga','Da oben ist das Schild. Aufstehen, durchziehen!']],
  gut:[['suki','Puh. Pfff. Du bist ja ... immer noch da. Welche Sorte willst du?'],['marga','Oben, in der Zeit und noch ein Lächeln übrig. Ich melde dich an.'],['du','Wofür?'],['marga','Für die Bronzeliga.']],
  schlecht:[['marga','Der Berg läuft nicht weg. Fang unten ruhiger an, dann reicht es oben.']]},
 {id:'startnummer',name:'Die erste Startnummer',typ:'liga',goal:6,ziel:'Fahre dein Ligarennen und werde mindestens Sechster von zehn.',
  vor:[['marga','Zehn Fahrer, ein Start, ein Ziel. In der Liga gibt es vier Rennen, danach steigen die ersten drei auf.'],['rocco','Marga! Sammelst du jetzt Touristen ein?'],['marga','Rocco. Schnellster Sprinter der Hafenstadt. Sagt Rocco.'],['rocco','Leihrad, was? Süß. Bleib hinter mir, da siehst du wenigstens was.']],
  radio:[[.03,'marga','Such dir gleich ein Hinterrad und spare Kraft.'],[.3,'piet','Rechts im Bild siehst du, wer vor dir ist und wie viel dir fehlt.'],[.55,'marga','Halbzeit. Wer jetzt noch redet, fährt nicht schnell genug.'],[.85,'marga','Letzter Kilometer in Sicht. Hol dir jeden Platz!']],
  gut:[['piet','Du bist angekommen und das Rad auch. Der Verleih ist damit beendet.'],['du','Muss ich es zurückgeben?'],['piet','Nein. Es ist deins.'],['rocco','Glück gehabt. Auf der Promenade, nur wir zwei. Dann reden wir weiter.']],
  schlecht:[['marga','Lehrgeld. Zahlt jeder. Das Rennen steht in der Tabelle, und das nächste kommt bestimmt.']]},
 {id:'rocco',name:'Rocco an der Promenade',typ:'duell',boss:1,gegen:'rocco',on:'wein',from:600,len:3000,ziel:'Schlage Rocco auf drei Kilometern.',
  vor:[['rocco','Drei Kilometer. Wer verliert, putzt dem anderen einen Monat lang die Kette.'],['marga','Hör zu: Auf den letzten 200 Metern ist er kaum zu schlagen. Also darf er dort nicht mehr neben dir sein.'],['piet','Mach das Rennen vorher schwer. Vorn fahren, Druck machen, nicht umdrehen.'],['du','Und wenn er trotzdem dranbleibt?'],['marga','Dann such sein Hinterrad und geh auf den letzten Metern vorbei. So macht er es auch.']],
  radio:[[.03,'rocco','Schönes Trikot. Das kannst du nachher zum Kettenputzen nehmen.'],[.5,'marga','Er atmet schwer. Jetzt Druck machen!'],[.72,'piet','Gleich kommt sein Sprint. Lass keine Lücke!']],
  gut:[['rocco','Das ... zählt nicht. Ich hatte ... Doch. Es zählt.'],['rocco','Hier, meine Rennreifen. Auf denen hat mich noch keiner geschlagen. Bis eben.'],['marga','Die halbe Stadt steht auf der Promenade, {name}. Vor ein paar Tagen kannte dich hier niemand.'],['nadia','Nicht schlecht für das Flachland. Wenn du Mut hast: Ich warte oben in den Bergen.'],['marga','Nadia. Die beste Bergfahrerin der Insel. Pack warme Sachen ein. Wir fahren hoch.']],
  schlecht:[['rocco','Tja. Die Bürste liegt in der Werkstatt.'],['marga','Du warst näher dran, als er zugibt. Mach es ihm früher schwer.']]}],
  preis:{id:'tyre:rennen',text:'Roccos Rennreifen'}}];
const SOON=[['Der Ruf der Berge','Nadia, die Serpentinen und das Drei-Tage-Rennen'],['Feuer und Asche','Über die Brücke zur Vulkaninsel, gegen Suki'],['Das Uhrwerk','Zeitfahren, Rückschläge und Henrike'],['Finale im Nordland','Die Große Rundfahrt und der Königspass']];
const ALL=CHAPTERS.flatMap(c=>c.missions);
const st=()=>{const k=state();return k.story??={done:{},fails:{}}},stars=m=>st().done[m.id]?.stars||0;
const upNext=()=>ALL.find(m=>!stars(m)),ease=m=>1-.03*Math.min(5,st().fails[m.id]||0);
const text=t=>t.replaceAll('{name}',/^Fahrer \d+$/.test(api.name())?'der Neue':api.name());

/* ================= Vorgaben ================= */
const tourOf=m=>api.tours().find(q=>q.id===(m.typ==='liga'?liga.next().tour:m.on));
const length=m=>{const q=tourOf(m);if(m.typ==='liga')return q.LEN*liga.next().laps;if(m.typ==='duell')return m.from+m.len;if(m.bis)return q.marks.find(x=>x[0]===m.bis)?.[1]||q.LEN;return q.LEN*(m.laps||1)};
const goalTime=m=>tour.split(tourOf(m),api.ftp()*m.f*ease(m),api.my().mass,api.my().cda,true,length(m));
const fieldTimes=n=>n.field.map(o=>tour.split(api.tours().find(q=>q.id===n.tour),o.w*n.f*api.powerHold(length({typ:'liga'})/8),o.kg+8.5,o.cda,false,length({typ:'liga'})).end).sort((a,b)=>a-b);
const bossWatts=(m,q)=>{const c=CAST.find(c=>c.id===m.gegen),w=state().r[c.id].w*.95*ease(m)*api.powerHold(m.len/9);return tour.wattsFor(q,m.len,tour.split(q,w*(c.art==='antritt'?.99:1),c.kg+8.5,c.cda,true,m.len).end)};
/* Was die Mission verlangt, in einem Satz */
const memo={};
function demand(m){
 const q=tourOf(m),len=length(m),k=[m.id,m.typ,len,m.gegen&&state().r[m.gegen].w,ease(m),api.ftp(),api.my().mass,api.my().cda,m.typ==='liga'&&liga.next().seed].join();if(memo[k])return memo[k];
 const km=dec(len/1000)+' km',mins=w=>Math.max(1,Math.round(tour.split(q,w,api.my().mass,api.my().cda,true,len).end/60));let o;
 if(m.typ==='zeit'){const t=goalTime(m).end;o=[km,'Zeit '+clock(t),'etwa '+Math.round(api.ftp()*m.f*ease(m)/5)*5+' W']}
 else if(m.typ==='training')o=[Math.round(m.steps.reduce((a,s)=>a+s[0],0)/60)+' min','Spitze '+Math.round(1.1*api.ftp()*ease(m)/5)*5+' W'];
 else if(m.typ==='liga'){const t=fieldTimes(liga.next()),g=m.goal?m.goal+Math.round((1-ease(m))/.06):3;o=[km,'etwa '+Math.round(t[g-1]/60)+' min','etwa '+tour.wattsFor(q,len,t[g-1])+' W für Platz '+g]}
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
const funk=(id,t)=>{$('fuFace').replaceChildren(face(id,54));$('fuName').textContent=who(id).name;$('fuText').textContent=text(t);$('funk').hidden=false;funkT=Math.max(6,t.length/11);sound.ping('schritt')};
const quietRadio=()=>{funkT=0;$('funk').hidden=true;$('mission').hidden=true};

/* ================= Ablauf ================= */
let armed=null,run=null,result=null; // armed: gewählte Mission, wartet auf den Start; run: die laufende; result: das letzte Ergebnis für das Fenster
function start(m){
 const go=()=>{api.only('story');armed=m;result=null;const q=tourOf(m);api.go(q);say((m.name||'Ligarennen')+': '+(live.trainer?'Los geht’s!':'Verbinde den Trainer, sonst zählt die Mission nicht.'),9000);if(api.lobby()&&live.trainer)$('sGo').click()};
 if(!m.vor)return go();show(m.vor,go);scene.last='Aufs Rad!';draw()}
function begin(){
 const m=armed,q=tourOf(m),len=length(m);run={m,q,len,real:0,radio:[...(m.radio||[])],fails:st().fails[m.id]||0};
 if(m.typ==='zeit')run.goal=goalTime(m);
 if(m.typ==='liga'){const n=liga.next();run.race=n;tour.launch({q,len,field:n.field,f:n.f*ease(m),seed:n.seed+run.fails,title:'Ligarennen '+n.nr,end:r=>finish({...r,ok:r.place<=place(m)})})}
 if(m.typ==='training'){const f=ease(m);api.startWork({id:'kampagne',name:m.name,steps:m.steps.map(([s,a,b])=>[s,a*f,b*f])});run.total=m.steps.reduce((a,s)=>a+s[0],0)}
 $('miName').textContent=m.name||liga.name+', Rennen '+run.race.nr;$('mission').hidden=false;paint()}
const place=m=>m.goal?m.goal+Math.round((1-ease(m))/.06):10;
const timeAt=(s,d,len)=>{const i=Math.floor(d/100),a=s[i]??s.end,b=s[i+1]??s.end,span=s[i+1]===undefined?Math.max(1,len-i*100):100;return a+(b-a)*clamp((d-i*100)/span,0,1)};
function paint(){
 const{m,len,goal}=run,left=Math.max(0,len-ride.d),km=left<1000?Math.round(left/10)*10+' m':dec(left/1000)+' km';
 if(m.typ==='training'){$('miGoal').textContent='Halte die Vorgabe';$('miLeft').textContent='noch '+clock(Math.max(0,run.total-ride.t));return}
 $('miLeft').textContent='noch '+km;
 if(goal){const s=timeAt(goal,Math.min(ride.d,len),len)-ride.t;$('miGoal').textContent=Math.abs(s)<1?'Genau im Zeitplan':clock(Math.abs(s))+(s>0?' Vorsprung auf die Zeit':' hinter der Zeit');$('mission').dataset.on=s>=-1?'ja':'nein'}
 else if(m.typ==='liga')$('miGoal').textContent=tour.status()?.replace(/^.*?: /,'')||'';
 else $('miGoal').textContent=m.typ==='duell'?ride.d<m.from?'Einrollen, das Duell startet in '+Math.max(0,Math.round((m.from-ride.d)/10)*10)+' m':'Schlage '+who(m.gegen).name+'!':'Komm gut an'}
let paintT=0;
function tick(dt){
 if(funkT>0&&(funkT-=dt)<=0)$('funk').hidden=true;
 if(!run){if(!armed)return;const id=api.way();if(id!==tourOf(armed).id){armed=null;return}if(ride.test||ride.d>40)return;begin()}
 if(ride.test||api.way()!==run.q.id){drop();armed=null;return}
 const{m,len}=run;if(live.trainer)run.real+=dt;
 const part=m.typ==='training'?ride.t/run.total:ride.d/len;if(run.radio.length&&part>=run.radio[0][0]){const[,id,t]=run.radio.shift();funk(id,t)}
 if(m.typ==='duell'&&!run.duel&&ride.d>150)run.duel=api.boss(CAST.find(c=>c.id===m.gegen),m.from,len,.95*ease(m),r=>r?finish({...r,ok:r.won,time:ride.t}):lost());
 if((paintT+=dt)>.25&&run){paintT=0;paint()}
 if(run&&(m.typ==='zeit'||m.typ==='fahrt')&&ride.d>=len){const time=ride.t-(ride.d-len)/Math.max(1,ride.v);finish({time,ok:m.typ==='fahrt'||time<=run.goal.end})}}
const lost=()=>{drop();armed=null;say('Das Duell ist abgebrochen. Starte die Mission unter „Karriere“ noch einmal.',8000)};
/* Ende eines Workouts, aus index.html. true, wenn es zur Mission gehörte */
function trained(o,hit){if(run?.m.typ!=='training')return false;finish({time:ride.t,hit:hit||0,ok:!!o?.done&&(hit||0)>=run.m.quote});return true}
const rate=(m,r,goal)=>m.typ==='zeit'?r.time<=goal*.94?3:r.time<=goal*.97?2:1:m.typ==='training'?r.hit>=90?3:r.hit>=75?2:1:m.typ==='liga'?r.place===1?3:r.place<=3?2:1:m.typ==='duell'?r.lead>=8?3:r.lead>=2.5?2:1:3;
function finish(r){
 const{m,goal,race}=run,s=st(),counts=run.real>ride.t*.97&&!ride.test;run=null;armed=null;quietRadio();api.done();
 const score=r.ok?rate(m,r,goal?.end):0,o=result={m,ok:r.ok,stars:score,counts,facts:[],coins:0};
 if(m.typ==='zeit')o.facts.push('Deine Zeit: '+clock(r.time)+', Ziel: '+clock(goal.end)+'.');
 if(m.typ==='training')o.facts.push(r.hit+' Prozent im Ziel.');if(m.typ==='liga')o.facts.push('Platz '+r.place+' von 10.');
 if(m.typ==='duell')o.facts.push(r.ok?dec(r.lead)+' s Vorsprung.':'Rückstand: '+dec(-r.lead)+' s.');
 let last=false;
 if(counts){
  const old=stars(m),book=[];
  if(race){const e=liga.enter(r);o.facts.push(e.pts+(e.pts===1?' Ligapunkt.':' Ligapunkte.'));if(e.end)o.season=e.end}
  if(m.id){if(r.ok){if(!old)last=m===CHAPTERS.find(c=>c.missions.includes(m)).missions.at(-1);if(score>old)s.done[m.id]={stars:score,t:Date.now()};s.fails[m.id]=0;if(!old)book.push([m.boss?200:80,'Mission: '+m.name]);if(score>Math.max(1,old))book.push([20*(score-Math.max(1,old)),'Sterne: '+m.name])}
   else s.fails[m.id]=(s.fails[m.id]||0)+1}
  else book.push([Math.round(40+(liga.POINTS[r.place-1]||0)*3),'Ligarennen, Platz '+r.place]);
  keep(); // erst merken, dann auszahlen
  for(const[n,t]of book)o.coins+=konto.earn(n,t);if(r.ok&&m.id)konto.count('mission');
  if(last){const c=CHAPTERS.find(c=>c.missions.includes(m));o.chapter=c;if(konto.unlock(c.preis.id))o.gift=c.preis.text;else o.coins+=konto.earn(300,'Kapitel: '+c.name)}}
 sound.ping(r.ok?'sieg':'zweiter');
 const lines=!counts?[['marga','Schöne Probefahrt. Gewertet wird aber nur, was du ganz mit dem Trainer fährst.']]:r.ok?m.gut:m.schlecht;
 api.hold(()=>{api.open('',m.id?'Kampagne':'Liga');if(lines)show(lines,()=>{})})}
const drop=()=>{if(run){run=null;api.done()}quietRadio()};
const reset=()=>drop(); // armed bleibt: Ein Neustart am Anfang der Strecke beginnt die Mission von vorn

/* ================= Fenster ================= */
const star=n=>{const e=el('span',{className:'stars',textContent:'★'.repeat(n)+'☆'.repeat(3-n)});e.setAttribute('aria-label',n+' von 3 Sternen');return e};
const lead=m=>m.typ==='duell'?m.gegen:m.vor?.[0][0]||'marga';
const chips=(...l)=>el('ul',{className:'chips'},...l.map(textContent=>el('li',{textContent})));
const outcome=()=>{if(!result)return[];const o=result;result=null;const b=[];
 if(o.season)b.push((o.season.move>0?'Aufgestiegen in die '+liga.name+'!':o.season.move<0?'Abgestiegen in die '+liga.name+'.':'Die Saison ist zu Ende: Platz '+o.season.place+'.')+(o.season.coins?' Dafür gibt es '+coin(o.season.coins)+'.':''));
 if(o.chapter)b.push('Kapitel „'+o.chapter.name+'“ geschafft!'+(o.gift?' Du bekommst '+o.gift+'. Zieh sie unter „Fahrer und Rad“ auf.':''));
 if(o.counts&&!o.ok&&o.m.id)b.push('Beim nächsten Versuch ist das Ziel etwas leichter.');if(o.coins)b.push('+'+coin(o.coins)+'.');
 return[el('div',{className:'loot'},el('h3',{},(o.m.name||'Ligarennen')+(o.counts?o.ok?' geschafft ':' noch nicht geschafft':', Probefahrt'),...(o.counts&&o.ok&&o.m.id?[star(o.stars)]:[])),el('p',{textContent:[...o.facts,...b].join(' ')}))]};
function view(){
 const n=upNext(),out=outcome(),c=CHAPTERS.find(c=>c.missions.includes(n))||CHAPTERS.at(-1),i=CHAPTERS.indexOf(c),got=c.missions.reduce((a,m)=>a+stars(m),0);
 return[...out,el('div',{className:'chapter'},el('small',{textContent:'Kapitel '+(i+1)+' von '+(CHAPTERS.length+SOON.length)}),el('b',{textContent:c.name}),el('span',{textContent:c.info}),el('span',{className:'stars',textContent:'★ '+got+' von '+c.missions.length*3})),
  ...(n?[el('div',{className:'brief'},face(lead(n),104),el('div',{},el('small',{textContent:'Mission '+(c.missions.indexOf(n)+1)+(n.boss?', Endgegner':'')}),el('b',{textContent:n.name}),el('p',{textContent:n.ziel}),chips(...demand(n)))),
    el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{className:'go',textContent:st().fails[n.id]?'Noch einmal versuchen':'Mission starten',onclick:()=>start(n)}))]
   :[el('p',{textContent:'Kapitel 1 ist geschafft. Kapitel 2 ist noch nicht fertig. Bis dahin kannst du Sterne nachholen, in der Liga aufsteigen oder eine Rundfahrt gewinnen.'})]),
  el('ol',{className:'path'},...c.missions.map((m,k)=>{const s=stars(m),now=m===n,b=el('button',{disabled:!s||m.typ==='liga',onclick:()=>start(m)},face(lead(m),46),el('span',{},el('b',{textContent:s||now?m.name:'Mission '+(k+1)}),el('small',{textContent:s?m.typ==='liga'?'geschafft':'geschafft, noch einmal fahren':now?'als Nächstes':'noch gesperrt'})),...(s?[star(s)]:[]));const li=el('li',{className:s?'done':now?'now':'shut'},b);return li})),
  el('h3',{textContent:'Wie es weitergeht'}),...SOON.map(([a,b],k)=>el('p',{className:'soon'},el('b',{textContent:'Kapitel '+(CHAPTERS.length+k+1)+': '+a}),el('small',{textContent:b+'. In Arbeit.'}))),
  el('p',{className:'fine',textContent:'Alle Ziele richten sich nach deiner FTP von '+api.ftp()+' Watt, du änderst sie in den Einstellungen. Klappt eine Mission nicht, wird sie beim nächsten Mal etwas leichter. Gewertet wird nur mit Trainer.'})]}
const brief=()=>{const n=upNext();return n?'Mission '+(ALL.indexOf(n)+1)+': '+n.name:''};
const ligaOpen=()=>stars(ALL.find(m=>m.id==='startnummer'))>0;
return{tick,reset,view,brief,start,trained,ligaOpen,outcome,face,demand,CHAPTERS,ALL,WHO,stars,show,step,get scene(){return scene},get run(){return run},get armed(){return armed},set armed(v){armed=v}}};

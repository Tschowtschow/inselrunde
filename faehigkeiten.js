/* Fähigkeiten des Charakters in der Karriere. Sie machen den Fahrer im Spiel stärker, deine echten Werte bleiben, wie sie sind.

   boost(watt,steigung) liefert den Faktor, mit dem deine Leistung im Rennen zählt. Die Schleife in index.html fragt ihn über career.boost ab.
   Aufzeichnung, Export, Strava und Statistik rechnen ohne ihn, siehe ride.echt in index.html.
   Punkte werden nirgends gezählt, sondern aus den geschafften Missionen abgeleitet. Wird eine Fahrt gelöscht, verschwinden sie also mit.
   rise(i) ist die Stärke der Gegner bei der Mission Nummer i der Kampagne. Sie hängt nur von der Geschichte ab, nie von deinen Fähigkeiten. */
self.faehigkeiten=({state,keep,ftp,el,paint})=>{
const MAX=10,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* je: Wirkung je Stufe. Die ersten drei füllt „Automatisch verteilen“ zuerst */
const SKILLS=[
 {id:'ausdauer',name:'Ausdauer',je:.02,info:'Mehr Kraft auf jedem Meter.',wirkt:'überall'},
 {id:'klettern',name:'Klettern',je:.022,info:'Mehr Kraft bergauf, voll ab 4 Prozent Steigung.',wirkt:'am Berg'},
 {id:'tempo',name:'Tempo',je:.022,info:'Mehr Kraft im Flachen und bergab.',wirkt:'im Flachen'},
 {id:'sprint',name:'Sprint',je:.015,info:'Mehr Kraft, sobald du über deine FTP gehst, voll ab 120 Prozent.',wirkt:'im Sprint'},
 {id:'schatten',name:'Windschatten',je:.02,info:'Hinter anderen Fahrern sparst du noch mehr Kraft.',wirkt:'weniger Luftwiderstand hinter anderen'}];
const cost=n=>n; // Punkte für den Schritt auf Stufe n
const spent=l=>SKILLS.reduce((a,s)=>a+l[s.id]*(l[s.id]+1)/2,0);
/* ALL bekommt der Reiter von kampagne.js: Jede geschaffte Mission gibt zwei Punkte, mit drei Sternen drei, ein Endgegner zwei zusätzlich */
let ALL=[];
const worth=(m,stars)=>stars?(stars>2?3:2)+(m.boss?2:0):0;
const total=()=>ALL.reduce((a,m)=>a+worth(m,state().story.done[m.id]?.stars||0),0);
/* Gespeicherte Stufen. Reichen die Punkte nach dem Löschen einer Fahrt nicht mehr, gibt die höchste Fähigkeit zuerst nach */
let seen='',now={},free=0;
const levels=()=>{const k=state().story,key=JSON.stringify([k.skills,k.done]);if(key===seen)return now;seen=key;const l={},P=total();
 for(const s of SKILLS)l[s.id]=clamp(Math.floor(+k.skills?.[s.id])||0,0,MAX);
 while(spent(l)>P)l[SKILLS.reduce((a,s)=>l[s.id]>l[a.id]?s:a).id]--;
 free=P-spent(l);return now=l};
const left=()=>{levels();return free};
const store=l=>{state().story.skills=l;keep()};
const can=(l,s)=>l[s.id]<MAX&&cost(l[s.id]+1)<=left();
const up=s=>{const l={...levels()};if(!can(l,s))return;l[s.id]++;store(l)};
const auto=()=>{for(;;){const l={...levels()},s=[SKILLS.slice(0,3),SKILLS.slice(3)].map(g=>g.filter(s=>can(l,s)).sort((a,b)=>l[a.id]-l[b.id])[0]).find(Boolean);if(!s)return;l[s.id]++;store(l)}};
const open=()=>SKILLS.some(s=>can(levels(),s));

const boost=(w,g)=>{const l=levels(),hill=clamp((g-1)/3,0,1);return 1+SKILLS[0].je*l.ausdauer+SKILLS[1].je*l.klettern*hill+SKILLS[2].je*l.tempo*(1-hill)+SKILLS[3].je*l.sprint*clamp((w/ftp()-1)/.2,0,1)};
const draft=()=>.72-SKILLS[4].je*levels().schatten; // Anteil des Luftwiderstands, der hinter anderen bleibt
const any=()=>SKILLS.some(s=>levels()[s.id]);
const key=()=>Object.values(levels()).join('-');
/* Erwartet wird, wer im Schnitt 2,4 Punkte je Mission holt und sieben Zehntel davon in die ersten drei Fähigkeiten steckt. Davon setzen die Gegner neun Zehntel um */
const rise=i=>{const P=2.4*i+2*ALL.slice(0,i).filter(m=>m.boss).length,L=Math.min(MAX,(Math.sqrt(1+8*.7*P/3)-1)/2);return 1+.9*(SKILLS[0].je+SKILLS[1].je)*L};

/* ================= Fenster ================= */
const pct=v=>(v*100).toLocaleString('de-DE',{maximumFractionDigits:1});
function view(){
 const l=levels(),n=left(),done=SKILLS.every(s=>l[s.id]===MAX);
 return[el('div',{className:'chapter'},el('small',{textContent:'Fähigkeiten deines Charakters'}),el('b',{textContent:n+(n===1?' Punkt frei':' Punkte frei')}),
   el('span',{textContent:done?'Alles auf der höchsten Stufe. Mehr geht nicht!':'Jede geschaffte Mission gibt 2 Punkte, mit drei Sternen 3. Endgegner geben 2 zusätzlich.'})),
  ...SKILLS.map(s=>{const v=l[s.id],full=v===MAX,ok=can(l,s),b=el('button',{className:ok?'go':'',disabled:!ok,textContent:full?'Höchste Stufe':'Stufe '+(v+1)+' für '+cost(v+1)+(v?' Punkte':' Punkt'),onclick:()=>{up(s);paint();document.querySelector('[data-skill="'+s.id+'"] button')?.focus()}});
   const bar=el('div',{className:'steps',role:'img'},...Array.from({length:MAX},(_,i)=>el('i',{className:i<v?'on':''})));bar.setAttribute('aria-label','Stufe '+v+' von '+MAX);
   const e=el('div',{className:'item skill'},el('div',{},el('b',{textContent:s.name}),el('p',{textContent:s.info}),bar,el('small',{textContent:v?(s.id==='schatten'?pct(s.je*v)+' Prozentpunkte ':'+'+pct(s.je*v)+' % ')+s.wirkt:'noch nicht gelernt'})),b);e.dataset.skill=s.id;return e}),
  el('div',{className:'bar',style:'margin:16px 0 14px'},el('button',{textContent:'Automatisch verteilen',disabled:!open(),onclick:()=>{auto();paint()}}),el('button',{textContent:'Alles neu verteilen',disabled:!any(),onclick:()=>{store({});paint()}})),
  el('p',{className:'fine',textContent:'Die Fähigkeiten gelten in Rennen und Missionen der Karriere, in der Liga und in der Rundfahrt. Training, lockere Fahrten und freie Duelle fährst du ohne sie. Deine Gegner werden im Lauf der Geschichte ebenfalls stärker.'}),
  el('p',{className:'fine',textContent:'Deine echten Werte bleiben unberührt: Watt, Puls, Trittfrequenz und Kalorien sowieso, aber auch Kilometer, Höhenmeter und Tempo in Auswertung, Export und Strava. Dort steht, wie weit du mit deinen Watt ohne Fähigkeiten gekommen wärst. Bestzeiten, Geist und Medaillen am Berg zählen nur ohne Fähigkeiten.'})]}
return{SKILLS,MAX,levels,left,total,open,auto,boost,draft,any,key,rise,view,worth,set missions(l){ALL=l;seen=''}}};

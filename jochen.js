/* Trainer Jochen: 65 Jahre alt, Trillerpfeife um den Hals, wenig Geduld. Er begleitet Workouts und die Trainings der Kampagne am Funk und ist im letzten Kapitel der Endgegner.

   self.jochen.cast        Fahrer für karriere.js (Gastfahrer wie Vega: keine Duelle in der freien Fahrt)
   self.jochen.who         Porträt für kampagne.js
   self.jochen.pfiff       Töne der Trillerpfeife für sound.tone()
   self.jochen.coach(api)  liefert tick(dt) für freie Workouts. Sein Spruch kommt höchstens zweimal je Workout, dazwischen liegen mindestens acht Minuten.
   self.jochen.begleiter(api)  In harten Phasen kommt er ab und zu selbst aufs Rad, fährt links neben dir und pfeift. karriere.js ruft tick(dt,w) auf und leiht ihm den Platz eines Mitfahrers.
   self.jochen.urteil(neu,alt)  sein Kommentar zum Ergebnis eines FTP-Tests
   In FTP-Tests (ftptest.js) redet er mehr: auf der Rampe jede Minute, im 20-Minuten-Test nach festem Fahrplan.
   Was er in der Kampagne sagt, steht in kapitel.js. Wie er aussieht, bauen trikots.js (crew_jochen), fahrer.js (klare Brille, alter, uhr, beine) und emotes.js (Emote pfeife). */
{
const SPRUCH='Quäl dich du faules Stück Fleisch!';
/* Trillern: zwei Töne im schnellen Wechsel, erst ein kurzer, dann ein langer Pfiff */
const trill=(at,len,vol)=>Array.from({length:Math.round(len/.034)},(_,i)=>['triangle',i%2?2350:2780,i%2?2420:2700,at+i*.034,.042,vol]);
const pfiff=[...trill(0,.17,.07),...trill(.28,.5,.08)];

const cast={id:'jochen',name:'Jochen',typ:'Trainer',info:'',kg:78,f:.96,cda:.31,berg:.5,art:'gleich',
 look:[0x168fd4,0xc8202e,'#b57a55','#85735e',{ph:2,hair:'kurz',helmet:'luft',helm:'#f4f3ee',helmAc:'#d9dcdc',brille:{halb:true},lens:'#2c2b33',rahmen:'#ffffff',alter:1,pfeife:1,uhr:1,k:1,wide:1,fit:.7,frame:'stahl',muster:'crew_jochen',
   beine:['#168fd4','#c8202e'],seite:'#4a5058',socken:'doppel',shoe:'#c8202e'}],gruss:'pfeife',
 hallo:SPRUCH,sieg:'Fünfundsechzig! Ich bin FÜNFUNDSECHZIG!',pleite:'Hm. Das war ... ordentlich.',rache:SPRUCH,top:SPRUCH};
const who={name:'Jochen',rolle:'Trainer, 65',skin:'#cf9a74',hair:'#806c56',brauen:'#6b5743',top:'#168fd4',line:'#f4f3ee',cut:'licht',alter:1,pfeife:1,brille:1,gestell:'#fbfaf5',back:'#c9d3c0'};

const START=['Jochen am Funk. Ich habe die Pfeife dabei. Und Zeit.','Aha, Training. Dann wollen wir mal sehen, was du unter Training verstehst.','Rauf aufs Rad, Rücken lang, Klappe zu. Es geht los.','Warmfahren heißt warm. Nicht lauwarm.'],
 HART=['Und jetzt drücken! Das Pedal hat dir nichts getan, aber das ist egal.','Das hier ist der Teil, für den du gekommen bist!','Nicht auf die Uhr schauen. Die Uhr kann dir nicht helfen.','Atmen! Durch die Nase, durch den Mund, durch die Ohren, mir egal!','Zu meiner Zeit war das der lockere Teil!','Ich bin fünfundsechzig und könnte das im Sitzen. Du SITZT!'],
 RUHE=['Ausruhen. Aber so, dass ich es nicht merke.','Locker weitertreten. Stehen bleiben kannst du auf dem Sofa.','Trinken! Wasser. Kein Kakao.','Du guckst, als wäre es schon vorbei. Ist es nicht.'],
 FAUL=['Ich sehe Watt. Ich sehe nur nicht genug davon!','Schläfst du? Meine Oma fuhr schneller, und die hatte einen Anhänger!','Da fehlt was! Und es ist nicht das Rad!'],
 SCHLUSS=['Ausrollen. Das war nicht schlecht. Sag keinem, dass ich das gesagt habe.','Fertig. Morgen wieder. Nein, das war keine Frage.','Na also. Geht doch. Jetzt Beine hoch.'];
/* FTP-Tests. Die Rampe wird von Stufe zu Stufe ernster, FREI ist der Fahrplan für einen freien Block: Anteil der Zeit und Text, {w} ist der Schnitt bisher */
const TSTART=['FTP-Test. Endlich mal eine ehrliche Zahl. Fahr dich warm.','Heute wird gemessen, nicht geredet. Also: Ich rede, du trittst.'],
 LOS=['Ab jetzt wird es jede Minute schwerer. Aufhören darfst du erst, wenn nichts mehr geht.'],
 LEICHT=['Das ist noch Kindergarten. Ruhig sitzen, rund treten.','Gähn. Weiter.','Wenn du hier schon schnaufst, sag es keinem.','Spar dir die Kraft. Du wirst sie vermissen.','Schultern locker! Das Rad fährt nicht mit den Ohren.'],
 MITTEL=['Aha. Jetzt fängt es an.','Tritt gleichmäßig weiter. Nicht langsamer werden!','Atmen! Tief! Bis in die Socken!','Noch eine Minute. Das sage ich jetzt jedes Mal.','Du hast noch Reserven. Ich sehe sie. Sie verstecken sich.'],
 ERNST=['Hier trennt sich die Spreu vom Kuchen. Weiter!','Das brennt? Gut! Dann ist es an!','Nur noch diese eine Minute! Und dann reden wir über die nächste!','Beine lügen! Die können noch!','Nicht denken! Treten!','Fünfundsechzig bin ich! FÜNFUNDSECHZIG!','Gleich darfst du umfallen. Gleich! Nicht jetzt!','Wer jammern kann, kann auch treten!','Das ist kein Schmerz, das ist Fortschritt mit Geräusch!'],
 FREI=[[.005,'Zwanzig Minuten. Fahr nicht los wie ein Irrer, sonst bist du in fünf Minuten ein Häufchen.','Los! Gleichmäßig anfangen, hart aufhören!'],[.15,'Schnitt {w} Watt. Wenn sich das leicht anfühlt, bleib so. Es bleibt nicht leicht.'],[.32,'Das erste Drittel ist weg. Rhythmus halten, nicht träumen!'],
  [.5,'Halbzeit! {w} Watt im Schnitt. Jetzt kommt der Teil, der zählt.'],[.65,'Hier geben die anderen auf. Du bist nicht die anderen. Hoffe ich.'],[.78,'Leg eine Schippe drauf, wenn du eine hast! Und wenn nicht, leih dir eine!'],[.88,SPRUCH],[.95,'Letzte Minute! Alles raus, was noch drin ist!']];
const pickOf=l=>l[Math.random()*l.length|0];
const urteil=(neu,alt)=>neu>alt*1.02?pickOf(['Mehr als vorher. Ich sage dazu nichts, sonst wird mir warm ums Herz.','Besser geworden. Das war dann wohl mein Verdienst.']):neu<alt*.98?pickOf(['Weniger als vorher. Zahlen sind ehrlich, im Gegensatz zu dir. Wir bauen das wieder auf.','Etwas weniger. Kommt vor. Morgen wird trainiert.']):pickOf(['Genau da, wo du warst. Beständig wie mein Rücken.','Stimmt fast aufs Watt. Du bist also genau so gut, wie du dachtest.']);
const HARD=.88,GAP=180,AGAIN=480; // ab diesem Anteil der FTP gilt ein Abschnitt als hart; Sekunden zwischen zwei Sprüchen und zwischen zwei Mal dem einen Spruch

const coach=({cfg,ride,work,funk})=>{
 let s=null;const last={};
 const any=l=>{let i;do i=Math.random()*l.length|0;while(l.length>1&&l[i]===last[l[0]]);last[l[0]]=l[i];return l[i]}; // nie zweimal hintereinander dasselbe
 const top=q=>Math.max(q[1]??0,q[2]??0),tell=t=>{s.said=s.t;funk('jochen',t)},ready=gap=>s.t-s.said>=gap;
 const shout=(again=AGAIN)=>{if(s.n>1||s.n&&s.t-s.loud<again)return false;s.n++;s.loud=s.t;tell(SPRUCH);return true};
 const fresh=l=>{const o=s.used??=new Set(),t=any(l.filter(x=>!o.has(x)).length?l.filter(x=>!o.has(x)):l);o.add(t);return t}; // auf der Rampe redet er jede Minute, da fiele jede Wiederholung auf
 const test=(w,q,steps)=>{
  const step=s.i!==w.i,last=w.i===steps.length-1;s.i=w.i;if(step)s.cue=0;
  if(last){if(step||!s.end){s.end=true;const r=w.res;if(r===undefined){s.end=false;return}tell(r?'Aus! '+r.top+' Watt '+(w.test.s===60?'in deiner besten Minute':'im Schnitt')+', macht eine FTP von etwa '+r.ftp+'. Jetzt locker ausfahren.':'Das war zu kurz für ein Ergebnis. Fahr aus. Und dann reden wir über deine Ausreden.')}return}
  if(q[1]===null){const c=FREI[s.cue];if(c&&w.t>=c[0]*q[0]){s.cue++;const t=q[0]<1200&&c[2]||c[1];if(t===SPRUCH){if(!shout(0))tell(any(ERNST))}else tell(t.replace('{w}',Math.round(w.part.w/Math.max(1,w.part.t))))}return}
  if(w.test.s===60&&w.i>0){
   if(w.low>3&&ready(6)&&shout(90))return; // gleich ist Schluss, einmal noch
   if(step)tell(fresh(w.i===1?LOS:q[1]<.8?LEICHT:q[1]<1.02?MITTEL:ERNST));return}
  if(step&&steps[w.i+1]?.[1]===null)tell('Noch einmal locker rollen. Gleich zählt es.')};
 return dt=>{const w=work();if(!w||cfg.jochen===false||ride.test){s=null;return}
  if(s?.w!==w)s={w,i:0,t:0,said:-1e3,loud:-1e3,n:0,low:0,hi:false};
  s.t+=dt;const steps=w.plan.steps,q=steps[w.i];if(!q)return;
  if(!s.hi){if(s.t>4){s.hi=true;tell(any(w.test?TSTART:START))}return}
  if(w.test)return test(w,q,steps);
  if(s.i!==w.i){s.i=w.i;s.low=0;const hard=top(q)>=HARD;
   if(w.i===steps.length-1&&!hard&&w.i>1)return ready(12)&&tell(any(SCHLUSS));
   if(hard&&!steps.slice(w.i+1).some(p=>top(p)>=HARD)&&ready(20)&&shout())return; // der letzte harte Abschnitt
   if(ready(GAP))tell(any(hard?HART:RUHE));return}
  /* Wer in einem fordernden Abschnitt länger nachlässt, bekommt es zu hören */
  const goal=q[1]===null?0:(q[1]+(q[2]-q[1])*w.t/q[0])*cfg.ftp*w.bias;
  if(goal>=cfg.ftp*.8&&w.t>15&&w.even<goal*.88){if((s.low+=dt)>8&&ready(45)){s.low=0;shout()||ready(GAP)&&tell(any(FAUL))}}else s.low=0}};

/* ================= Jochen auf dem Rad =================
   Phasen: kommt (schließt von hinten auf), neben (fährt links neben dir und pfeift), geht (zieht nach vorn davon, danach rollt er wie jeder andere Mitfahrer weiter).
   Workouts: Beim ersten Bild steht fest, in welchen harten Blöcken er kommt, mindestens einmal, aber nie in zwei Blöcken hintereinander. FTP-Tests: auf der Rampe ab der FTP, im 20-Minuten-Test im letzten Viertel.
   Freie Fahrt: wenn du länger nahe an deiner FTP fährst oder dich einen steilen Berg hochdrückst, danach hat er eine Weile Pause. In der Kampagne bleibt er beim Funk, dort fährt er erst in seinem eigenen Kapitel */
const KOMMT=['Rutsch rüber! Ich fahre jetzt mit.','Über Funk hörst du ja doch nicht. Also komme ich persönlich.','Da bin ich. Mit Rad, mit Pfeife, ohne Mitleid.','Überraschung! Und jetzt weitertreten!'],
 NEBEN=['Schau nach vorn, nicht zu mir! Ich weiß, wie ich aussehe.','Hörst du das? Das ist die Pfeife. Die meint dich!','Ich rede beim Fahren. Du schnaufst. Merkst du was?','Nicht nachlassen! Ich sitze direkt neben dir!','Im Takt der Pfeife! Links, rechts, links, rechts!','Fünfundsechzig Jahre, und ich fahre neben dir. Denk mal drüber nach!'],
 BERG=['Der Berg ist nicht steil. Du bist nur flach!','Hoch da! Oben gibt es Aussicht. Und mich.','Das Rad will hoch. Lass es!'],
 GEHT=['Reicht. Den Rest schaffst du allein. Ich habe noch andere Leute anzupfeifen.','Ordentlich. Ich fahre schon mal vor, Kaffee holen. Für mich.','Gut jetzt. Ich ziehe durch, sonst werden meine Beine kalt.'];
const STAY=240,NAH=2.2; // so lange bleibt er höchstens; Meter, die er vor dir fährt, damit man ihn von hinten gut sieht. Windschatten gibt er dabei nicht, siehe draft in index.html
/* Harte Blöcke eines Workouts als [von, bis] in Sekunden. Kurze Pausen dazwischen gehören dazu, sonst wären Intervalle von 30 Sekunden lauter einzelne Blöcke */
const bloecke=w=>{const l=[],test=w.test,min=test?1:HARD;let t=0;
 for(const[s,a,b]of w.plan.steps){const hard=a===null?null:Math.max(a,b??a)>=min;if(a===null)l.push([t+s*.75,t+s]);else if(hard){const o=l.at(-1);if(o&&t-o[1]<=60)o[1]=t+s;else l.push([t,t+s])}t+=s}
 return l.filter(([a,b])=>b-a>=40).map(([a,b])=>[test?a:Math.max(a,b-STAY),b])};
const auswahl=l=>{const o=[];let i=l.length-1;if(i>0&&Math.random()<.35)i--;while(i>=0){if(!o.length||o[0][0]-l[i][1]>=240)o.unshift(l[i]);i-=2+(Math.random()*2|0)}return o};

/* api: {cfg, ride, bots, work, slope, funk, leise, pfeifen, frei, stoert, leihen, loslassen}
   leihen()       liefert einen Mitfahrer außer Sicht, der jetzt Jochen ist, oder null
   loslassen(b,w) gibt ihn an die Mitfahrer ab, er fährt dort mit w Watt weiter. Ohne w verschwindet er sofort */
const begleiter=({cfg,ride,bots,work,slope,funk,leise,pfeifen,frei,stoert,leihen,loslassen})=>{
 let b=null,phase='',t=0,call=0,talk=0,gruss=false,laut=false,ende=0,plan=null,avg=0,hart=0,ruhe=0,pause=240,berg=false;const last={};
 const any=l=>{let i;do i=Math.random()*l.length|0;while(l.length>1&&l[i]===last[l[0]]);last[l[0]]=l[i];return l[i]};
 const clamp=(v,a,z)=>Math.min(z,Math.max(a,v));
 const weg=()=>{if(b&&b.rival==='jochen')loslassen(b);b=null;phase=''};
 let zwang=0; // jetzt(): so viele Sekunden fährt er mit, ohne dass es hart sein muss
 const reset=()=>{weg();plan=null;avg=hart=ruhe=zwang=0;pause=240};
 /* Soll er jetzt da sein? */
 const wanted=dt=>{const w=work(),o=cfg.ftp;
  if(zwang>0){if(b)zwang-=dt;return true}
  if(w){if(plan?.w!==w)plan={w,l:auswahl(bloecke(w))};let T=w.t;for(let i=0;i<w.i;i++)T+=w.plan.steps[i][0];
   return plan.l.some(([a,z])=>T>=a-6&&T<z-(b?0:25))}
  plan=null;const g=slope(ride.d);berg=g>=4;const hard=avg>=o*.95||g>=5&&avg>=o*.75;
  if(b)return(ruhe=hard?0:ruhe+dt)<12&&t<STAY*.75;
  pause-=dt;hart=clamp(hart+(hard?dt:-2*dt),0,40);if(hart<30||pause>0)return false;
  if(Math.random()<.4){hart=0;pause=150;return false}return true}; // ab und zu, nicht jedes Mal
 function tick(dt,w){
  avg+=(w-avg)*Math.min(1,dt/15);
  if(b&&b.rival!=='jochen'){b=null;phase=''} // abgebogen oder neu gestartet: Der Platz ist wieder vergeben
  if(cfg.jochen===false||ride.test&&!ride.probe||stoert())return weg();
  const da=wanted(dt);
  if(!b){if(!da||ride.v<3||!frei())return;b=leihen();if(!b)return;phase='kommt';t=ruhe=0;gruss=laut=false;b.d=ride.d-34;b.v=ride.v+1;b.x=.45;return}
  t+=dt;const gap=b.d+b.v*dt-ride.d;if(gap<-60)return weg(); // abgehängt. Du bist in diesem Schritt schon weitergerollt, er noch nicht
  if(!da&&phase!=='geht'){if(phase==='neben'&&leise())funk('jochen',any(GEHT));phase='geht';ende=0;hart=0;pause=480}
  if(phase==='kommt'&&gap>-2){phase='neben';call=0;talk=0;pfeifen()}
  if(phase==='neben'){call+=dt;talk+=dt;
   if(!gruss){if(leise()&&talk>2){gruss=true;talk=call=0;funk('jochen',any(KOMMT))}}
   else if(talk>(work()?70:45)&&leise()){talk=call=0;if(!work()&&!laut&&t>60){laut=true;funk('jochen',SPRUCH)}else funk('jochen',any(berg&&!work()&&Math.random()<.5?BERG:NEBEN))}
   else if(call>18&&leise()){call=Math.random()*5;pfeifen()}}
  const fort=phase==='geht';let v=clamp(ride.v+(fort?2.5:clamp((NAH-gap)*.4,-2,2.8)),b.v-3*dt,b.v+3*dt);
  let x=.45;for(const q of bots)if(q!==b){const g=q.d-b.d;if(g<-1||g>14||q.x>1.3)continue;
   if(q.v<ride.v+.5)x=Math.min(x,Math.max(-.3,q.x-.75)); // an Langsameren links vorbei, dabei höchstens knapp über die Mittellinie
   if(g>0&&g<5&&Math.abs(q.x-b.x)<.6)v=Math.min(v,Math.max(0,q.v+(g-2.6)*.5,b.v-3*dt))} // ist kein Platz, wartet er dahinter
  b.v=Math.max(0,v);b.d+=b.v*dt;b.x+=clamp(x-b.x,-.8*dt,.6*dt);
  if(fort&&((ende+=dt)>30||gap>9)){const q=b;b=null;phase='';loslassen(q,Math.max(avg*1.3,cfg.ftp*.9))}}
 return{tick,reset,jetzt(){zwang=90},get b(){return b},get phase(){return phase}}};
self.jochen={SPRUCH,cast,who,pfiff,coach,begleiter,bloecke,urteil};
}

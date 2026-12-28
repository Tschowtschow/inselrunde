/* Trainer Jochen: 65 Jahre alt, Trillerpfeife um den Hals, wenig Geduld. Er begleitet Workouts und die Trainings der Kampagne am Funk und ist im letzten Kapitel der Endgegner.

   self.jochen.cast        Fahrer für karriere.js (Gastfahrer wie Vega: keine Duelle in der freien Fahrt)
   self.jochen.who         Porträt für kampagne.js
   self.jochen.pfiff       Töne der Trillerpfeife für sound.tone()
   self.jochen.coach(api)  liefert tick(dt) für freie Workouts. Sein Spruch kommt höchstens zweimal je Workout, dazwischen liegen mindestens acht Minuten.
   self.jochen.urteil(neu,alt)  sein Kommentar zum Ergebnis eines FTP-Tests
   In FTP-Tests (ftptest.js) redet er mehr: auf der Rampe jede Minute, im 20-Minuten-Test nach festem Fahrplan.
   Was er in der Kampagne sagt, steht in kapitel.js. Wie er aussieht, bauen fahrer.js (hair 'licht', alter, pfeife) und emotes.js (Emote pfeife). */
{
const SPRUCH='Quäl dich du faules Stück Fleisch!';
/* Trillern: zwei Töne im schnellen Wechsel, erst ein kurzer, dann ein langer Pfiff */
const trill=(at,len,vol)=>Array.from({length:Math.round(len/.034)},(_,i)=>['triangle',i%2?2350:2780,i%2?2420:2700,at+i*.034,.042,vol]);
const pfiff=[...trill(0,.17,.07),...trill(.28,.5,.08)];

const cast={id:'jochen',name:'Jochen',typ:'Trainer',info:'',kg:78,f:.96,cda:.31,berg:.5,art:'gleich',
 look:[0x9c2430,0xf4ecd8,'#b57a55','#85735e',{hair:'licht',helmet:'ohne',lens:'ohne',alter:1,pfeife:1,k:1.03,wide:1.04,frame:'stahl',muster:'ring'}],gruss:'pfeife',
 hallo:SPRUCH,sieg:'Fünfundsechzig! Ich bin FÜNFUNDSECHZIG!',pleite:'Hm. Das war ... ordentlich.',rache:SPRUCH,top:SPRUCH};
const who={name:'Jochen',rolle:'Trainer, 65',skin:'#cf9a74',hair:'#806c56',brauen:'#6b5743',top:'#9c2430',line:'#f4ecd8',cut:'licht',alter:1,pfeife:1,back:'#c9d3c0'};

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
self.jochen={SPRUCH,cast,who,pfiff,coach,urteil};
}

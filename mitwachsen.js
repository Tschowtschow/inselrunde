/* Mitwachsende Workouts: Nach einem Training fragt Jochen, wie hart es war. Danach wird das nächste derselben Art etwas schwerer oder leichter.

   index.html ruft self.mitwachsen(api) einmal auf und danach
     of(id)         Faktor für die Wattzahlen einer Einheit, 1 heißt wie geplant. Er ist die Vorgabe für work.bias, die Tasten + und − gelten weiter
     ask(o,r,i)     Frage in der Zusammenfassung, o ist das i-te Training der Fahrt r. Leer, wenn es dazu nichts zu fragen gibt
     hint(p,redo)   Hinweis in der Trainingsauswahl, redo() läuft nach dem Zurücksetzen

   Gespeichert werden nur die Antworten (KEY, Liste log), der Faktor wird daraus jedes Mal neu gerechnet. Deshalb lässt sich eine Antwort ändern, und loeschen.js nimmt eine gelöschte Fahrt einfach heraus.
   So wird gerechnet: Ausgangspunkt ist, was wirklich eingestellt war. Verglichen wird die Antwort mit der Härte der Einheit aus workouts.js. Leichter als gedacht heißt mehr Watt, härter heißt weniger.
   Mehr gibt es nur, wenn die Einheit fast ganz und nahe an der Vorgabe gefahren wurde. Erholung, Tests, eigene Dateien und die Kampagne bleiben, wie sie sind. */
self.mitwachsen=api=>{
const{$,el,cfg,workouts}=api,KEY=accounts.key('inselrunde-gefuehl'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),round=v=>Math.round(v*100)/100;
/* Arten von Einheiten mit eigenem Faktor: Name, Ziele aus workouts.js, obere Grenze. Ausdauer soll ruhig bleiben, kurze Intervalle dürfen weit wachsen */
const KINDS=[['Ausdauer',['start','grundlage'],1.06],['Tempo und Sweet Spot',['tempo','sweet'],1.08],['Schwelle und Berge',['schwelle','berg'],1.08],['Harte Intervalle',['vo2','hart','rennen'],1.12],['Sprints',['sprint'],1.2]],LOW=.8;
const RATES=['Locker','Ging so','Hart','Sehr hart','Zu viel'];
const UNIT=new Map(workouts.LIST.map(p=>[p.id,p])),kindOf=id=>{const p=UNIT.get(id);return p&&!p.test?KINDS.findIndex(k=>k[1].includes(p.goal)):-1};

let log=[];const read=()=>{try{const q=JSON.parse(localStorage.getItem(KEY)||'{}');log=(Array.isArray(q?.log)?q.log:[]).filter(e=>e&&Number.isFinite(e.ride)&&RATES[e.rate]&&e.bias>0&&e.ftp>0&&kindOf(e.id)>=0)}catch(e){log=[];console.warn('Mitwachsen:',e.message)}};
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify({log}))}catch(e){console.warn('Mitwachsen:',e.message)}};
read();addEventListener('storage',e=>{if(e.key===KEY)read()});

/* Eine neue FTP verändert schon alle Wattzahlen. Was sie abdeckt, geht vom Faktor weg, damit nichts doppelt zählt */
const rebase=(f,old,now)=>f>1?clamp(f*old/now,1,f):clamp(f*old/now,f,1);
function step(f,e,top){
 const d=UNIT.get(e.id).hard-e.rate;let up=e.rate===4?Math.min(-.05,d*.02):d>1?.05:d>0?.03:d===0?e.rate===3?.01:.02:d===-1?0:-.04;
 if(!e.ok)up=d<0?Math.min(up,-.04):0;
 let v=e.bias+up;if(!e.ok||up<0)v=Math.min(v,f+Math.min(up,0));
 return round(clamp(clamp(v,f-.08,f+.06),LOW,top))}
/* Faktor einer Art nach allen Antworten, oder nur nach denen vor einer bestimmten */
function level(k,until){let f=1,ftp=0;
 for(const e of[...log].sort((a,b)=>a.ride-b.ride||a.at-b.at)){if(until&&(e.ride>until.ride||e.ride===until.ride&&e.at>=until.at))break;if(kindOf(e.id)!==k)continue;
  if(ftp)f=rebase(f,ftp,e.ftp);f=step(f,e,KINDS[k][2]);ftp=e.ftp}
 return ftp?round(rebase(f,ftp,until?.ftp||cfg.ftp)):1}
const of=id=>{const k=kindOf(id);return cfg.wachsen===false||k<0?1:level(k)};

/* ================= Was Jochen sagt ================= */
const SAGT={
 frage:['Und? Wie war es? Ehrlich. Ich sehe deine Watt.','Raus damit: Wie hart war das? Und nicht jammern, nur antworten.','Abgestiegen wird später. Erst sagst du mir, wie es war.'],
 mehr:['Aha. Dann habe ich ja noch Platz nach oben.','Schön. Das merke ich mir. Du wirst es auch merken.','Gut zu wissen. Nächstes Mal lege ich was drauf.'],
 gleich:['Dann war es genau richtig. Ich bin eben gut.','Passt. So bleibt es. Vorerst.'],
 weniger:['Na gut. Ich nehme etwas raus. Erzähl es keinem.','Ehrlich ist ehrlich. Nächstes Mal etwas weniger. ETWAS.'],
 rest:['Ganz gefahren hast du es aber nicht. Mehr gibt es erst, wenn du durchziehst.'],
 schwach:['Und warum lagst du dann unter der Vorgabe? Erst treffen, dann mehr.'],
 oben:['Mehr geht nicht über den Regler. Wird Zeit für einen neuen FTP-Test!'],
 unten:['Wenn das zu viel ist, stimmt deine FTP nicht. Mach einen Test, dann passt es wieder.']};
const line=(k,n)=>SAGT[k][Math.abs(n)%SAGT[k].length];
const face=n=>self.portraet&&self.jochen?self.portraet(self.jochen.who,n):el('span',{className:'face',textContent:'J'});
const pct=v=>Math.round(v*100)+'\u00a0%';
/* Der Abschnitt, um den es in der Einheit geht: viel Zeit bei hoher Leistung */
const core=p=>{const m=new Map();for(const[s,a,b]of p.steps)if(a!==null){const v=(a+b)/2;m.set(v,(m.get(v)||0)+s*v**4)}return[...m].reduce((a,b)=>b[1]>a[1]?b:a)[0]};

/* Wie nah an der Vorgabe waren die fordernden Abschnitte? 1 heißt genau getroffen, mehr ist auch gut */
const power=o=>{const top=Math.max(0,...o.parts.map(p=>p.free||!p.t?0:p.g/p.t)),l=o.parts.filter(p=>!p.free&&p.t&&p.g/p.t>=top*.85),g=l.reduce((a,p)=>a+p.g,0);return g?l.reduce((a,p)=>a+p.w,0)/g:1};
function ask(o,r,at){
 const p=UNIT.get(o.id),k=kindOf(o.id);
 if(cfg.wachsen===false||k<0||!(o.bias>0)||o.t<Math.min(600,Math.max(300,o.full*.5))||Date.now()-r.id>2*864e5)return[];
 const whole=o.t>=o.full*.9,near=power(o)>=.92,mine={ride:r.id,at},find=()=>log.find(e=>e.ride===mine.ride&&e.at===at),n=Math.floor(r.id/1000)+at;
 const text=el('p',{className:'sagt'}),more=el('p',{role:'status'}),set=el('div',{className:'pchips'},...RATES.map((t,rate)=>el('button',{textContent:t,onclick:()=>{
  log=log.filter(e=>e.ride!==mine.ride||e.at!==at);log.push({...mine,id:o.id,rate,bias:o.bias,ftp:r.ftp||cfg.ftp,ok:whole&&near});write();paint()}})));
 set.setAttribute('role','group');set.setAttribute('aria-label','Wie hart war das Training?');
 const paint=()=>{const e=find();[...set.children].forEach((b,i)=>b.setAttribute('aria-pressed',e?.rate===i));
  if(!e){text.textContent='„'+line('frage',n)+'“';more.textContent='Deine Antwort passt das nächste Training dieser Art an.';return}
  const was=level(k,e),now=step(was,e,KINDS[k][2]),easy=e.rate<=p.hard,kind=!easy&&now<=LOW?'unten':easy&&e.ok&&now>=KINDS[k][2]?'oben':now>was?'mehr':now<was?'weniger':easy&&!whole?'rest':easy&&!near?'schwach':'gleich';
  text.textContent='„'+line(kind,n)+'“';const v=core(p)*e.ftp,a=Math.round(v*was),b=Math.round(v*now);
  more.textContent=KINDS[k][0]+': '+(now===was?'weiter bei '+pct(now)+' der geplanten Leistung.':'nächstes Mal '+pct(now)+' statt '+pct(was)+' der geplanten Leistung.'+(a===b?'':' Bei „'+p.name+'“ sind das '+b+' statt '+a+' Watt.'))};
 paint();
 return[el('div',{className:'brief pjo gefuehl'},face(92),el('div',{},el('small',{textContent:'Trainer Jochen zu „'+p.name+'“'}),text,more,set))]}

function hint(p,redo){const f=of(p.id),k=kindOf(p.id);if(f===1)return[];
 return[el('span',{textContent:'Von Jochen angepasst auf '+pct(f)+'. '}),el('button',{textContent:'Zurücksetzen',onclick:()=>{log=log.filter(e=>kindOf(e.id)!==k);write();redo()}})]}
return{of,ask,hint,level,KINDS,get log(){return log}}};

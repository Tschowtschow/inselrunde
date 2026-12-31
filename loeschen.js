/* Fahrten löschen und dabei zurücknehmen, was sie verbucht haben.

   start(id)    vor dem ersten Eintrag einer Fahrt aufrufen: merkt sich Bestzeiten, Medaillen, Aufgaben, Album, Karriere und Konto
   changes(id)  was sich seitdem geändert hat. Das kommt als „booked“ in die gespeicherte Fahrt
   revert(r)    nimmt es zurück, liefert {lost,open,old} für die Meldung. Was danach dazukam, bleibt, auch Käufe
   state(), restore(s)  alles sichern und wiederherstellen, für „Rückgängig“
   Neue Teile der App, die je Fahrt etwas speichern, gehören in KEYS und müssen auf das Ereignis storage hin neu lesen. */
self.loeschen=({accounts,konto,local,flush,recheck})=>{
const KEYS=['inselrunde-berge','inselrunde-aufgaben','inselrunde-album','inselrunde-karriere','inselrunde-eier','inselrunde-insel','inselrunde-wertung','inselrunde-abschnittsgeister','inselrunde-stammfahrer','inselrunde-plan','inselrunde-gefuehl'];
const WHOLE={liga:'der Stand in der Liga',tour:'der Stand der Rundfahrt'}; // nur als Ganzes zurückzunehmen, sonst passt die Tabelle nicht mehr
const SUMS=['n','won','lost']; // Zähler: Späteres bleibt erhalten, nur der Anteil der Fahrt geht weg
const LISTS=['days','log','tours','zwerge']; // Sammlungen: Einträge der Fahrt gehen einzeln wieder heraus
const ID=['name','len','at']; // beschreibt einen Anstieg, bleibt, solange er noch einmal gefahren wurde
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=v=>v===undefined?v:JSON.parse(JSON.stringify(v));

/* Unterschied zweier Stände: {in:{…}} für Objekte, {b,a} für alles andere (vorher, nachher) */
const diff=(b,a,key)=>{
 if(same(b,a))return;
 if(key in WHOLE)return{b,a};
 const neu=b===undefined&&plain(a);if(neu)b={};
 const list=key==='list'&&Array.isArray(a)&&Array.isArray(b)&&a.length===b.length; // Aufgaben haben feste Plätze
 if(!list&&!(plain(a)&&plain(b))||plain(a)&&'no'in a&&a.no!==b.no)return{b,a};
 const o={};for(const k of new Set([...Object.keys(b),...Object.keys(a)])){const d=diff(b[k],a[k],k);if(d)o[k]=d}return{in:o,...(neu?{neu:1}:{}),...('no'in a?{no:a.no}:{})}};
/* Den Unterschied aus dem heutigen Stand herausrechnen */
const back=(now,d,key,open,sums)=>{
 if(d.in){if(!now||typeof now!=='object'||'no'in d&&now.no!==d.no)return now; // die Aufgaben sind schon von einem anderen Tag
  const again=d.neu&&now.n>(d.in.n?.a||0);
  for(const k in d.in){if(again&&ID.includes(k))continue;const v=back(now[k],d.in[k],k,open,sums||key==='towns'||key==='ev');if(v===undefined)delete now[k];else now[k]=v}return d.neu&&!Object.keys(now).length?undefined:now}
 if(same(now,d.a))return copy(d.b);
 if(key in WHOLE){open.push(WHOLE[key]);return now}
 if((sums||LISTS.includes(key))&&Array.isArray(now)&&Array.isArray(d.a)){const had=new Set((d.b||[]).map(v=>JSON.stringify(v))),mine=new Set(d.a.map(v=>JSON.stringify(v)).filter(v=>!had.has(v)));return now.filter(v=>!mine.has(JSON.stringify(v)))}
 if(typeof now==='number'&&typeof d.a==='number'&&(sums||SUMS.includes(key)))return Math.max(0,now-(d.a-(d.b||0)))||undefined;
 return now};

const parse=s=>{try{return JSON.parse(s||'{}')??{}}catch{return{}}},lese=k=>{try{return parse(localStorage.getItem(accounts.key(k)))}catch{return{}}}; // auch ohne Speicher muss die Fahrt weitergehen
const grab=()=>{flush();const o={own:copy(local.get()),konto:konto.stand()};for(const k of KEYS)o[k]=lese(k);return o};
const put=(k,v)=>{const key=accounts.key(k);localStorage.setItem(key,JSON.stringify(v));dispatchEvent(new StorageEvent('storage',{key}))}; // das Ereignis kommt sonst nur in anderen Tabs an
let base=null;
const changes=id=>{if(base?.id!==id)return;
 const a=grab(),b=base.data,parts={};for(const k of['own',...KEYS]){const d=diff(b[k],a[k],'');if(d)parts[k]=d}
 const fresh=k=>Object.keys(a.konto[k]).filter(q=>!Object.hasOwn(b.konto[k],q)),counts={};
 for(const k in a.konto.counts){const o=b.konto.counts[k]||0,n=a.konto.counts[k];if(n!==o)counts[k]=[o,n]}
 return{parts,konto:{from:base.at,to:Date.now(),earned:a.konto.earned-b.konto.earned,counts,paid:fresh('paid'),badges:fresh('badges'),own:fresh('own').filter(q=>!a.konto.bought.includes(q))}}};
return{
 start(id){base={id,at:Date.now(),data:grab()}},changes,
 revert(r){const c=changes(r.id)||r.booked,open=[];
  const now=c&&grab(),undo=k=>back(now[k],c.parts[k],'',open)??{};
  if(c?.parts.own)local.set(undo('own')); // zuerst Bestzeiten und Konto: Schon beim ersten put rechnen die Aufgaben neu
  const lost=konto.revoke(r,c?.konto);
  if(c)for(const k in c.parts)if(k!=='own')put(k,undo(k));
  {const k='inselrunde-gefuehl',q=lese(k);if(q.log?.some?.(e=>e?.ride===r.id))put(k,{...q,log:q.log.filter(e=>e?.ride!==r.id)})} // die Antwort kommt erst nach dem Speichern, sie steht deshalb nicht sicher in booked
  recheck();return{lost,open,old:!c}},
 state:()=>{const s=grab();s.konto=konto.raw();return s},
 restore(s){local.set(s.own);konto.restore(s.konto);for(const k of KEYS)put(k,s[k])}};
};

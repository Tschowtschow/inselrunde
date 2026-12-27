/* Accounts der Inselrunde: mehrere Fahrer auf einem Gerät, ohne Passwort. Wird vor allen anderen Skripten geladen.

   Jeder Account hat eigene Einträge im localStorage und eine eigene IndexedDB. Der erste Account hat die Kennung '' und
   benutzt die Namen aus der Zeit vor den Accounts (inselrunde, inselrunde-konto, …). Alte Spielstände gehören deshalb ohne Umzug ihm.
   Bei allen anderen steht die Kennung dahinter: inselrunde@k3x9, inselrunde@k3x9-konto, …
   Wer etwas je Account speichert, nimmt accounts.key('inselrunde-…') als Schlüssel. Nach einem Wechsel lädt die Seite neu. */
self.accounts=(()=>{
const BOOK='inselrunde@accounts',MAX=24;
const keyOf=(id,k)=>'inselrunde'+(id?'@'+id:'')+k.slice(10);
const json=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim().slice(0,MAX);
function read(){
  const b=json(BOOK,{}),list=(Array.isArray(b.list)?b.list:[]).filter(a=>typeof a?.id==='string'&&/^[a-z0-9]*$/.test(a.id)&&clean(a.name)).map(a=>({id:a.id,name:clean(a.name)}));
  if(!list.length)list.push({id:'',name:clean(json('inselrunde-strava',{}).name)||'Fahrer 1'});
  return{list,active:list.some(a=>a.id===b.active)?b.active:list[0].id,gone:(Array.isArray(b.gone)?b.gone:[]).filter(id=>typeof id==='string'&&!list.some(a=>a.id===id))}; // gone: gelöscht, aber noch nicht weggeräumt
}
const write=b=>localStorage.setItem(BOOK,JSON.stringify(b)); // darf werfen, die Oberfläche meldet es
const id=read().active; // gilt für die ganze Lebenszeit der Seite, auch wenn in einem anderen Tab gewechselt wird
/* Schlüssel eines Accounts, so benannt wie beim ersten Account */
const names=(who=id)=>{const p=keyOf(who,'inselrunde');return Object.keys(localStorage).filter(k=>k===p||k.startsWith(p+'-')).map(k=>'inselrunde'+k.slice(p.length))};
const check=(b,name,self_)=>{name=clean(name);if(!name)throw Error('Bitte gib einen Namen ein.');
  if(b.list.some(a=>a.id!==self_&&a.name.toLowerCase()===name.toLowerCase()))throw Error('Den Namen „'+name+'“ gibt es schon.');return name};
/* Gelöschtes wegräumen. Das passiert beim Laden, weil die Daten des eigenen Accounts bis zum Verlassen der Seite in Gebrauch sind */
try{for(const g of read().gone){
  const wipe=()=>{for(const k of names(g))localStorage.removeItem(keyOf(g,k))};wipe();
  indexedDB.deleteDatabase(keyOf(g,'inselrunde-fotos'));const q=indexedDB.deleteDatabase(keyOf(g,'inselrunde'));q.onsuccess=()=>{try{wipe();const b=read();b.gone=b.gone.filter(x=>x!==g);write(b)}catch(e){console.warn('Accounts:',e.message)}};
}}catch(e){console.warn('Accounts:',e.message)}
return{
  id,MAX,key:k=>keyOf(id,k),keyOf,names,peek:(who,k)=>json(keyOf(who,k),{}),
  get list(){return read().list},get name(){return read().list.find(a=>a.id===id)?.name||''},
  create(name){const b=read();name=check(b,name);let n;do n=Math.random().toString(36).slice(2,8);while(!n||b.list.some(a=>a.id===n)||b.gone.includes(n));b.list.push({id:n,name});write(b);return n},
  rename(who,name){const b=read(),a=b.list.find(x=>x.id===who);if(a){a.name=check(b,name,who);write(b)}},
  use(who){const b=read();if(b.list.some(a=>a.id===who)){b.active=who;write(b)}},
  remove(who){const b=read();if(b.list.length<2)throw Error('Der letzte Account bleibt.');b.list=b.list.filter(a=>a.id!==who);if(b.active===who)b.active=b.list[0].id;b.gone.push(who);write(b)}};
})();

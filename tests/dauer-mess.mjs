/* Gemeinsames für dauer*.mjs, selbst kein Test: zählt je Runde, was wachsen könnte, und rechnet die Steigung.
   Heap und ArrayBuffer (MB) nach vollem Aufräumen, DOM-Knoten und Event-Listener (CDP), renderer.info, Szenenobjekte,
   offene Timer (setTimeout/setInterval umhüllt), noch lebende AudioNodes und Canvas (WeakRef). */
import{starte}from'./hilfe.mjs';
const zaehler=()=>{const T=self.__timer={t:new Set,i:new Set},st=setTimeout,si=setInterval,ct=clearTimeout,ci=clearInterval;
 self.setTimeout=(f,ms,...a)=>{const id=st.call(self,typeof f==='function'?(...b)=>{T.t.delete(id);f(...b)}:f,ms,...a);T.t.add(id);return id};
 self.clearTimeout=id=>{T.t.delete(id);ct(id)};self.setInterval=(f,ms,...a)=>{const id=si.call(self,f,ms,...a);T.i.add(id);return id};self.clearInterval=id=>{T.i.delete(id);ci(id)};
 const A=self.__ton=[],C=self.__canvas=[],P=self.BaseAudioContext?.prototype;
 for(const n of P?Object.getOwnPropertyNames(P).filter(n=>/^create(?!Buffer$|PeriodicWave$)/.test(n)):[]){const o=P[n];P[n]=function(...a){const k=o.apply(this,a);A.push(new WeakRef(k));return k}}
 const ce=Document.prototype.createElement;Document.prototype.createElement=function(n,...a){const e=ce.call(this,n,...a);if(String(n).toLowerCase()==='canvas')C.push(new WeakRef(e));return e}};
export const start=async(o={})=>{const s=await starte({davor:zaehler,stufe:2,...o});const cdp=await s.p.context().newCDPSession(s.p);await cdp.send('Performance.enable');
 await s.p.evaluate(()=>{self.__hold=true;
  self.warte=(ms=0)=>new Promise(o=>setTimeout(o,ms));
  /* n Schritte fahren, am Ende die Gegend fertig bauen und zweimal zeichnen */
  self.fahre=async(n=60,dt=1/30)=>{const q=__sim;for(let i=0;i<n;i++){q.tick(dt);if(i%30===29){q.fill();await warte()}}q.fill();q.R.render(q.S,q.C)};
  self.springe=async(tour,d)=>{const q=__sim,t=q.TOURS.find(t=>t.name===tour);if(!t)throw Error('Strecke fehlt: '+tour);q.cfg.tour=t.id;q.isle.use(t.id);q.ride.d=d;q.ride.v=8;q.gather();q.shot();q.fill();await fahre(60);q.shot()};
  self.verborgen=v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'))}});
 s.messe=async()=>{await s.p.evaluate(()=>new Promise(o=>setTimeout(o,300)));for(let i=0;i<3;i++)await cdp.send('HeapProfiler.collectGarbage');
  const h=await cdp.send('Runtime.getHeapUsage'),m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  return{heap:+(h.usedSize/1e6).toFixed(1),puffer:+((h.backingStorageSize||0)/1e6).toFixed(1),knoten:m.Nodes,listener:m.JSEventListeners,...await s.p.evaluate(()=>{const q=__sim,I=q.R.info,lebt=l=>l.map(r=>r.deref()).filter(Boolean);const zaehl=o=>{let n=0;o.traverse(()=>n++);return n},n=zaehl(q.S),leute=[...q.BOTS,...q.COME||[]].map(b=>b.r?.g),da=leute.filter(g=>g?.parent===q.S).reduce((a,g)=>a+zaehl(g),0),fest=q.BOTS.map(b=>b.r?.g).filter(Boolean);
   const c=lebt(__canvas);return{objekte:n,umgebung:n-da,jeFahrer:+(fest.reduce((a,g)=>a+zaehl(g),0)/(fest.length||1)).toFixed(1),formen:I.memory.geometries,texturen:I.memory.textures,programme:I.programs.length,timeouts:__timer.t.size,intervalle:__timer.i.size,audio:lebt(__ton).length,canvas:c.length,canvasMB:+(c.reduce((a,e)=>a+e.width*e.height*4,0)/1e6).toFixed(1)}})}};
 return s};
/* Füllt die Vorräte, die das Spiel einmal anlegt und dann behält: Hände, Trinkflasche, Gel und Riegel je Körper im Fundus mit allen gröberen Formen,
   die Figuren der seltenen Begegnungen und die Vorlagen aller Profi-Teams. Von allein geschieht das zufällig über viele Runden verteilt und sieht dann wie ein Leck aus.
   Alles wird einmal gezeichnet, denn renderer.info zählt nur, was hochgeladen ist. Ein zweiter Aufruf darf nichts Neues anlegen.
   Gibt zurück: teile (Objekte an allen Körpern zusammen) und was dieser Aufruf neu angelegt hat, neuFormen (alles), neuObjekte und neuBilder (nur Begegnungen und Profis) */
export const fuelle=p=>p.evaluate(async()=>{const q=__sim,koerper=new Set(),wann=new Map();let uhr=1e9;const I=q.R.info.memory,zaehl=o=>{let n=0;o.traverse(()=>n++);return n},formen0=I.geometries; // wann: Der Fundus gibt zuerst Körper heraus, deren at am ältesten ist. So kommt jeder dran
 const zeige=async(l,mal=1)=>{for(let i=0;i<mal;i++){const alt=[];for(const g of l)g.traverse(o=>{if(o.isSkinnedMesh&&!o.skeleton)return;alt.push([o,o.visible,o.frustumCulled,o.count]);o.visible=true;o.frustumCulled=false;if(o.isInstancedMesh)o.count=Math.max(1,o.count)}); // Tiere ohne Gerippe holen ihre Form erst noch, höchstens eine je Bild
   q.S.updateMatrixWorld();q.R.render(q.S,q.C);for(const[o,v,f,n]of alt){if(!v)o.visible=false;o.frustumCulled=f;if(n!==undefined)o.count=n}await warte(15)}};
 for(let leer=0,k=0;leer<8&&k<80;k++){q.gather();for(const{body:k}of q.BOTS)if(k){if(!wann.has(k))wann.set(k,k.at);k.at=++uhr}const neu=q.BOTS.map(b=>b.r).filter(r=>r&&!koerper.has(r));if(!neu.length){leer++;continue}leer=0;
  for(const r of neu){koerper.add(r);r.g.updateMatrixWorld(true);for(const e of['trinken','essenGel','essenRiegel'])if(q.EMOTES[e]&&(e!=='trinken'||r.flasche)){r.hush();r.emote(e);for(let t=0;t<q.EMOTES[e].len;t+=.1)r.step(.1,0,0)}r.hush();if(self.leistung?.leuteVorab)for(const _ of leistung.leuteVorab(r.g));}
  const formen=[];for(const r of neu)r.g.traverse(o=>{const S=(o.userData.voll||o.geometry)?.userData.stufen;if(S)formen.push([o,o.geometry,S])});
  await zeige(neu.map(r=>r.g));for(let i=0;i<4;i++){for(const[o,,S]of formen)o.geometry=S[Math.min(i,S.length-1)].g;await zeige(neu.map(r=>r.g))}for(const[o,g]of formen)o.geometry=g}
 for(const[k,at]of wann)k.at=at;
 const objekte0=zaehl(q.S),bilder0=I.textures,T=q.eggs?.test,arten=T?.set?Object.keys(T.start):[];for(const k of arten){const vor=new Set(q.S.children.filter(o=>o.visible));T.set(k,k==='goat'?200:250);await zeige(q.S.children.filter(o=>o.visible&&!vor.has(o)),k==='flock'?30:3)}
 let vorlagen=0;for(const t of self.profis?.TEAMS||[]){if(!q.profis?.jetzt)break;q.profis.jetzt({team:t.id,n:8});const vor=new Set(q.S.children);for(let i=0;i<5000&&!q.profis.stand.fertig;i++){q.profis.bau(true);if(i%50===49)await warte()}
  if(q.profis.stand.fertig)vorlagen++;await zeige(q.S.children.filter(o=>!vor.has(o)))}
 return{koerper:koerper.size,begegnungen:arten.length,teams:vorlagen,teile:[...koerper].reduce((a,r)=>a+zaehl(r.g),0),neuFormen:I.geometries-formen0,neuObjekte:zaehl(q.S)-objekte0,neuBilder:I.textures-bilder0}});
export const zeile=(n,m)=>console.log(String(n).padEnd(22),Object.entries(m).map(([k,v])=>k+' '+v).join('  '));
/* Steigung je Runde (Ausgleichsgerade) über die Runden ab „ab“: Was nur einmal angelegt wird, fällt in die erste Runde */
export const steigung=(L,ab=1)=>{const l=L.slice(ab),n=l.length,mx=(n-1)/2;return Object.fromEntries(Object.keys(L[0]).map(k=>{const my=l.reduce((a,m)=>a+m[k],0)/n;return[k,+(l.reduce((a,m,i)=>a+(i-mx)*(m[k]-my),0)/l.reduce((a,_,i)=>a+(i-mx)**2,0)).toFixed(2)]}))};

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
  return{heap:+(h.usedSize/1e6).toFixed(1),puffer:+((h.backingStorageSize||0)/1e6).toFixed(1),knoten:m.Nodes,listener:m.JSEventListeners,...await s.p.evaluate(()=>{const q=__sim,I=q.R.info,lebt=l=>l.map(r=>r.deref()).filter(Boolean);let n=0;q.S.traverse(()=>n++);
   const c=lebt(__canvas);return{objekte:n,formen:I.memory.geometries,texturen:I.memory.textures,programme:I.programs.length,timeouts:__timer.t.size,intervalle:__timer.i.size,audio:lebt(__ton).length,canvas:c.length,canvasMB:+(c.reduce((a,e)=>a+e.width*e.height*4,0)/1e6).toFixed(1)}})}};
 return s};
export const zeile=(n,m)=>console.log(String(n).padEnd(22),Object.entries(m).map(([k,v])=>k+' '+v).join('  '));
/* Steigung je Runde (Ausgleichsgerade) über die Runden ab „ab“: Was nur einmal angelegt wird, fällt in die erste Runde */
export const steigung=(L,ab=1)=>{const l=L.slice(ab),n=l.length,mx=(n-1)/2;return Object.fromEntries(Object.keys(L[0]).map(k=>{const my=l.reduce((a,m)=>a+m[k],0)/n;return[k,+(l.reduce((a,m,i)=>a+(i-mx)*(m[k]-my),0)/l.reduce((a,_,i)=>a+(i-mx)**2,0)).toFixed(2)]}))};

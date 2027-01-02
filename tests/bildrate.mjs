/* Bildrate: 30, 60, 90, 120 und „Bildschirm“ auf verschiedenen Bildschirmen. Läuft durch die echte Bildschleife des Spiels, nur die Uhr der Bilder ist nachgestellt.
   Geprüft: Zahl der gezeichneten Bilder, gleiches Tempo, gleiche Strecke und Zeit bei jeder Rate, die Automatik misst an der gewählten Rate, alte Einstellungen behalten ihre Bedeutung.
   Nicht geprüft: ob ein Gerät die Rate wirklich schafft. */
import{starte,pruefe,ende}from'./hilfe.mjs';
const s=await starte({spiel:{tour:'stadt'},davor:()=>{let t=performance.now(),l=[],nr=0;const k=new MessageChannel();self.__hz=60;
 k.port1.onmessage=()=>{const a=l;l=[];t+=1000/self.__hz;self.__uhrB=t;for(const[,f]of a)try{f(t)}catch(e){console.error(e)}};
 self.requestAnimationFrame=f=>{l.push([++nr,f]);if(l.length===1)k.port2.postMessage(0);return nr};self.cancelAnimationFrame=n=>{l=l.filter(x=>x[0]!==n)};
 const G=WebGL2RenderingContext.prototype;for(const n of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])G[n]=()=>{}}}),{p}=s;
try{
 const teil=await p.evaluate(()=>[[60,30],[60,60],[60,120],[75,60],[120,90],[120,120],[144,60],[144,120],[180,60],[180,90],[180,120],[180,240],[360,240]].map(([h,n])=>Math.round(h/leistung.teiler(h,n))));
 pruefe('Bilder je Sekunde für Bildschirm und Wahl',JSON.stringify(teil)===JSON.stringify([30,60,60,75,120,120,72,144,60,90,90,180,360]),teil.join(' '));
 const namen=await p.evaluate(()=>leistung.TAKT.slice(0,4).map(t=>t[1]).join());pruefe('Gespeicherte Auswahl behält ihre Bedeutung',namen==='30,60,90,240',namen);
 await p.evaluate(async()=>{const q=__sim;Object.assign(q.live,{trainer:true,w:250,cad:88,at:performance.now()});document.getElementById('sGo').click();
  const w=requestAnimationFrame,jede=()=>{q.live.w=250;q.live.cad=88;q.live.at=performance.now();for(const b of q.BOTS)b.d=q.ride.d-600;w(jede)};jede()});
 const erg=[];for(const[hz,wahl,soll]of[[60,0,30],[60,1,60],[180,2,90],[120,4,120],[240,3,240]]){
  const e=await p.evaluate(async([hz,wahl])=>{const q=__sim,w=f=>new Promise(o=>{const g=()=>f()?o():requestAnimationFrame(g);g()});self.__hz=hz;leistung.waehle('takt',wahl);
   let n=0;await w(()=>++n>400); // so lange braucht die Messung des Bildschirmtakts höchstens
   Object.assign(q.ride,{d:100,v:5,t:0,up:0,real:0,done:false,anlauf:false,echt:null,test:true});q.gather();let bilder=0,t0=null,vor=q.ride.t;
   await w(()=>{if(q.ride.t!==vor){bilder++;vor=q.ride.t;t0??=__uhrB-1000*q.ride.t}return q.ride.t>=30});
   return{v:q.ride.v,d:q.ride.d-100,t:q.ride.t,uhr:(__uhrB-t0)/1000,bilder,hz:leistung.hz}},[hz,wahl]);
  e.rate=e.bilder/e.t;e.d30=e.d-e.v*(e.t-30);erg.push(e); // auf genau 30 s zurückgerechnet
  pruefe(`Bildschirm ${hz} Hz, Wahl ${soll}: so viele Bilder`,Math.abs(e.rate/soll-1)<.02,`${e.rate.toFixed(1)}, Takt erkannt ${e.hz.toFixed(0)}`);
  pruefe(`Bildschirm ${hz} Hz, Wahl ${soll}: Fahrzeit läuft mit der Uhr`,Math.abs(e.t-e.uhr)<.05,`${e.t.toFixed(3)} und ${e.uhr.toFixed(3)} s`)}
 const ab=k=>{const l=erg.map(e=>e[k]);return(Math.max(...l)-Math.min(...l))/Math.min(...l)};
 pruefe('Gleiche Strecke bei jeder Bildrate (unter 0,1 %)',ab('d30')<.001,erg.map(e=>e.d30.toFixed(2)).join(' ')+' m');
 pruefe('Gleiches Tempo bei jeder Bildrate (unter 0,1 %)',ab('v')<.001,erg.map(e=>(e.v*3.6).toFixed(3)).join(' ')+' km/h');
 /* Die Automatik: fünf Minuten lang dieselben Bildabstände, ohne dass wirklich gezeichnet wird */
 const auto=await p.evaluate(()=>{self.__hz=60;const L=leistung,o={};for(const k of['detail','weite','schaerfe'])L.waehle(k,'auto');
  for(const[name,takt,hz]of[['60 bei 60',1,60],['120 bei 120',4,120],['120 bei 80',4,80],['60 bei 80',1,80],['30 bei 30',0,30],['60 bei 40',1,40]]){L.waehle('takt',takt);L.pause(0);const a=L.stufe;let tief=a;for(let i=0;i<hz*40;i++){L.bild(1/hz,3,L.jetzt.fps,true);tief=Math.min(tief,L.stufe)}o[name]=[a,tief]}return o});
 const t=JSON.stringify(auto);
 pruefe('Automatik lässt die Grafik in Ruhe, wenn die gewählte Rate erreicht ist',['30 bei 30','60 bei 60','120 bei 120','60 bei 80'].every(k=>auto[k][1]>=auto[k][0]),t);
 pruefe('Automatik spart, wenn die gewählte Rate fehlt',['120 bei 80','60 bei 40'].every(k=>auto[k][1]<auto[k][0]),t);
 const knoepfe=await p.evaluate(()=>{for(const d of document.querySelectorAll('.opts.gfx'))if(d.getAttribute('aria-labelledby')==='gfx-takt')return[...d.children].map(b=>b.textContent).join('/')});
 pruefe('Auswahl in den Einstellungen',knoepfe==='Automatisch/30/60/90/120/Bildschirm',knoepfe);
 pruefe('keine Fehler',!s.fehler.length,s.fehler[0]||'');
}finally{await s.zu()}ende();

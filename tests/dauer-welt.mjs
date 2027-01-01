/* Langzeit, Welt: fünf gleiche Runden durch acht Landschaften und Strecken (auch unter Wasser, Stadt, große Gruppe, Tag/Nacht, Regen, Schnee),
   je Ort MINUTEN Fahrzeit vorgespult (Standard 1; MINUTEN=3 ergibt zwei Stunden Spielzeit, etwa 12 min Laufzeit).
   Vorher werden die Vorräte gefüllt, die das Spiel einmal anlegt und behält (fuelle in dauer-mess.mjs), sonst sieht ihr zufälliges Auffüllen wie ein Leck aus. Ein zweites Füllen darf nichts anlegen.
   Geprüft: keine Skriptfehler, die Fahrt kommt voran, Vorräte haben einen Deckel, ab der zweiten Runde wächst nichts stetig. Die erste Runde baut Städte und Straßen auf, die bleiben.
   umgebung: Objekte ohne Mitfahrer und Gegenverkehr, deren Zahl schwankt ständig. jeFahrer: Objekte je Mitfahrer. Hintergrund: DAUERTEST.md
   Nicht geprüft: echte Grafikkarte, Grafikspeicher in Byte, Safari. RUNDEN=…, ORDNER=… */
import{start,zeile,steigung,fuelle}from'./dauer-mess.mjs';import{pruefe,ende}from'./hilfe.mjs';
const RUNDEN=+(process.env.RUNDEN||5),MIN=+(process.env.MINUTEN||1),s=await start(),{p}=s,L=[];
const WEG=[['Inselrunde',0,'tag','heiter'],['Hirschrunde',3880,'abend','regen'],['Mammutallee',8500,'nacht','heiter'],['Riesenring',4000,'tag','nebel'],['Fjordring',14000,'tag','schnee'],['Stelvio',17000,'morgen','heiter'],['Riffrunde',100,'tag','heiter'],['Kegelring',5500,'nacht','regen']];
try{
 await p.evaluate(()=>{document.getElementById('sGo').click()});
 /* Zeichnet alles Sichtbare einmal, auch was hinter der Kamera steht. renderer.info zählt eine Form erst, wenn sie im Bild war: sonst gilt ein Haus, das zufällig erst in Runde 4 ins Bild kommt, als neu */
 await p.evaluate(()=>{self.alles=async()=>{const q=__sim,l=[];q.S.traverseVisible(o=>{if(o.geometry&&o.frustumCulled){l.push(o);o.frustumCulled=false}});for(let i=0;i<3;i++){q.R.render(q.S,q.C);await warte(15)}for(const o of l)o.frustumCulled=true}});
 await p.evaluate(()=>springe('Inselrunde',300));zeile('Start',await s.messe());const V=[];
 for(let i=1;i<=2;i++){const t=Date.now();V.push(await fuelle(p));zeile(`Vorräte ${i} (${Math.round((Date.now()-t)/1000)} s)`,V.at(-1));await p.evaluate(()=>springe('Inselrunde',300))}
 pruefe('Vorräte: Fundus erreicht',V[0].koerper>=12&&V[1].koerper===V[0].koerper,V.map(v=>v.koerper).join(' und ')+' Körper');
 pruefe('Vorräte: Körper behalten ihre Teile',V[1].teile===V[0].teile,V.map(v=>v.teile).join(' und '));
 for(const k of['neuFormen','neuObjekte','neuBilder'])pruefe(`Vorräte: zweites Füllen, ${k}`,V[1][k]<=0,`${V[0][k]}, dann ${V[1][k]}`);
 for(let i=1;i<=RUNDEN;i++){const t=Date.now();let m=0;
  for(const o of WEG)m+=await p.evaluate(async([[tour,d,zeit,wetter],MIN])=>{const q=__sim;q.cfg.zeit=zeit;q.cfg.wetter=wetter;self.skyChanged();await springe(tour,d);await alles();const a=q.ride.d;
    q.live.trainer=true;for(let k=0;k<MIN*600;k++){q.live.w=250;q.live.cad=88;q.live.at=performance.now();q.tick(.1);if(k%100===99){q.fill();q.R.render(q.S,q.C);await warte()}}q.live.trainer=false;return q.ride.d-a},[o,MIN]);
  await p.evaluate(async()=>{const q=__sim;q.cfg.zeit='tag';q.cfg.wetter='heiter';self.skyChanged();await springe('Inselrunde',300)});
  L.push(await s.messe());zeile(`Runde ${i} (${Math.round((Date.now()-t)/1000)} s, ${Math.round(m/1000)} km)`,L.at(-1));pruefe(`Runde ${i}: Fahrt kommt voran`,m>WEG.length*MIN*250,Math.round(m)+' m')}
 const g=steigung(L);zeile('Steigung ab Runde 2',g);
 for(const[k,max]of Object.entries({heap:4,puffer:4,knoten:40,listener:5,umgebung:15,jeFahrer:1,formen:10,texturen:2,programme:3,timeouts:2,intervalle:.5,canvas:3,canvasMB:1}))pruefe(`${k} wächst nicht stetig`,g[k]<=max,`${g[k]} je Runde, Grenze ${max}`);
}catch(e){pruefe('Lauf ohne Abbruch',false,e.message.split('\n')[0])}
pruefe('keine Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));await s.zu();ende();

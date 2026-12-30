/* Original (ORIG, Vorgabe ../orig neben dem Spielordner, sonst derselbe Ordner) und neuer Stand fahren miteinander; schlechtes Netz; Abriss; Gruppenausfahrt.
   Verbindung echt (WebRTC, lokales Relay). Latenz, Jitter, Verlust, Doppel und Vertauschen sind SIMULIERT: der Absender verzögert oder verwirft ganze Nachrichten
   vor der Leitung. In Wirklichkeit ist der Kanal zuverlässig und geordnet, Verlust zeigt sich dort als Stocken.
   Nicht geprüft: echte Netze, NAT, Relay-Ausfall unterwegs, Rennen und Training zu mehreren. */
import fs from'fs';import path from'path';
import{pruefe,hinweis,ende,ORDNER}from'./hilfe.mjs';
import{browser,spieler,siehtN,warte,namen,los,pause,abweichung}from'./mehrspieler-umgebung.mjs';
const nachbar=path.resolve(ORDNER,'../orig'),orig=path.resolve(process.env.ORIG||(fs.existsSync(nachbar+'/index.html')?nachbar:ORDNER));
const b=await browser();setTimeout(()=>{console.log('FEHLER  Zeitlimit');process.exit(1)},480000).unref();
const A=await spieler(b,'Alt',{ordner:orig,spiel:{watt:150}}),B=await spieler(b,'Neu',{spiel:{watt:260}});
pruefe('alter und neuer Stand verbinden sich',await siehtN(A,1,45000)&&await siehtN(B,1,15000),`${orig}: ${await namen(A)} / ${await namen(B)}`);
await los(A);await los(B);await pause(20000); // erst nach dem Einfädeln am Start: bis dahin steht die eigene Figur bis 10 m hinter der gemeldeten Strecke
const anders=await Promise.all([A,B].map(s=>s.p.evaluate(()=>[...__sim.friends.mates.values()].some(f=>f.old||!f.meets))));
pruefe('keiner gilt dem anderen als „andere Version“',!anders[0]&&!anders[1]);
for(const[von,bei]of[[A,B],[B,A]]){const d=await abweichung(von,bei,von.name,4000);pruefe(`${bei.name} sieht ${von.name} am richtigen Ort (95 % unter 2 m)`,d.n>15&&d.p95<2,JSON.stringify(d))}

/* Schlechtes Netz, simuliert: Alt -> Neu */
const netz=o=>A.p.evaluate(o=>{for(const l of __sim.friends.links.values()){l.echt??=l.send;l.send=!o?l.echt:m=>{for(let k=Math.random()<(o.doppel||0)?2:1;k--;){if(Math.random()<(o.verlust||0))continue;setTimeout(()=>l.echt(m),(o.ms||0)+Math.random()*(o.jitter||0))}}}},o);
for(const[name,o,grenze]of[['Latenz 100 ms',{ms:100},3],['Latenz 300 ms',{ms:300},5],['Latenz 1000 ms',{ms:1000},14],['Jitter 0 bis 500 ms',{ms:50,jitter:500},8],['Verlust 5 %',{verlust:.05},3],['Verlust 20 %',{verlust:.2},4],['Verlust 50 %',{verlust:.5},8],['jede doppelt, vertauscht',{doppel:1,jitter:600},9]]){
 await netz(o);const d=await abweichung(A,B,'Alt',3500),da=(await namen(B)).length===1;pruefe(`simuliert, ${name}: bleibt sichtbar, 95 % unter ${grenze} m`,da&&d.n>10&&d.p95<grenze,JSON.stringify(d))}
await netz(null);await pause(1500);

/* Gemeinsame Ausfahrt: der Neue lädt ein, der Alte macht mit */
await B.p.evaluate(()=>{const m=__sim.friends.meetup;m.pick.art='ausfahrt';m.pick.on='wein';m.invite()});
pruefe('Einladung kommt beim Original an',await warte(A,()=>!!__sim.friends.meetup.ev,null,8000));
await A.p.evaluate(()=>__sim.friends.meetup.accept());await warte(B,()=>[...__sim.friends.meetup.others.values()].some(o=>o.s===1),null,8000);
await B.p.evaluate(()=>__sim.friends.meetup.release());
pruefe('beide starten',await warte(A,()=>__sim.friends.meetup.my?.s===2,null,20000)&&await warte(B,()=>__sim.friends.meetup.my?.s===2,null,20000));
await pause(15000);
const stand=await Promise.all([A,B].map(s=>s.p.evaluate(()=>[Date.now(),__sim.ride.d,__sim.ride.v])));
const ab=(stand[1][1]-stand[0][1])-(stand[1][0]-stand[0][0])/1000*stand[1][2];
pruefe('150 W und 260 W bleiben in der Ausfahrt zusammen (unter 8 m nach 15 s)',Math.abs(ab)<8&&stand[0][1]>40,`Abstand ${ab.toFixed(1)} m, Strecke ${stand[0][1].toFixed(0)} m, ${(stand[0][2]*3.6).toFixed(1)} / ${(stand[1][2]*3.6).toFixed(1)} km/h`);
await A.p.evaluate(()=>__sim.friends.meetup.quit());
pruefe('Aussteigen kommt an',await warte(B,()=>[...__sim.friends.meetup.others.values()].some(o=>o.s===4),null,6000));

/* Verbindungsabbruch: alle Leitungen des Neuen reißen. trystero baut sofort neu auf, meist bevor jemand ausgeblendet wird */
const vorher=await B.p.evaluate(()=>{const n=__ice.length;__ice.forEach(p=>p.close());return n});await pause(15000); // länger als die 12 s Funkstille
const frisch=await Promise.all([A,B].map(s=>s.p.evaluate(()=>[...__sim.friends.mates.values()].map(f=>Math.round(performance.now()-f.heard))))),neu=await B.p.evaluate(()=>__ice.length);
pruefe('nach Abriss der Verbindung neue Leitung, Positionen kommen wieder',neu>vorher&&frisch.every(l=>l.length===1&&l[0]<3000),`Leitungen ${vorher} -> ${neu}, letzte Nachricht vor ${JSON.stringify(frisch)} ms`);
pruefe('danach jeder nur einmal',(await namen(A)).length===1&&(await namen(B)).length===1);

/* Seite verlassen */
let t=Date.now();await B.p.goto('about:blank');const raus=await siehtN(A,0,20000);pruefe('Seite verlassen: verschwindet',raus,((Date.now()-t)/1000).toFixed(1)+' s');
const f=[...A.fehler,...B.fehler].filter(x=>!/sessionStorage.*denied/.test(x)); // kommt vom Verlassen auf about:blank
pruefe('keine Seitenfehler',!f.length,f.join(' | ').slice(0,300));
await b.close();ende();process.exit(process.exitCode);

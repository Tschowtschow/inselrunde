/* Gegenstück zu browser-engines.mjs für Chromium (SwiftShader): Start, Fahrt, Bild nicht schwarz, Menüs, Speichern und Neuladen, Unterwasser und Stadt, alle Shader gelinkt,
   Grafikverlust und Rückkehr, keine Außenverbindung. Nicht geprüft: echte Grafikkarte, Bildrate, Aussehen.
   node tests/browser-chromium.mjs */
import{starte,pruefe,ende}from'./hilfe.mjs';import{helligkeit}from'./browser-wd.mjs';
const warte=ms=>new Promise(o=>setTimeout(o,ms));
const s=await starte(),p=s.p,draussen=[];p.on('request',r=>{const u=new URL(r.url());if(/^https?:/.test(u.protocol)&&u.hostname!=='localhost')draussen.push(u.origin)});
const js=(f,a)=>p.evaluate(f,a),vor=n=>js(n=>{for(let i=0;i<n;i++)__sim.tick(1/30)},n);
const bild=async e=>{const h=helligkeit(await p.screenshot({style:'#hud,#start,#msg,#note,#undo{visibility:hidden!important}'}));pruefe(e+': Bild nicht schwarz',h.hell>.5&&h.farben>40,`${(h.hell*100).toFixed(0)} % hell, ${h.farben} Farben`)};
await bild('Startseite');await p.click('#sGo');pruefe('Losfahren verlässt die Startseite',await js(()=>document.getElementById('start').hidden));
await vor(300);await warte(500);pruefe('der Fahrer rollt',await js(()=>__sim.ride.d>3));await bild('Fahrt');
await p.click('#bPause');await p.click('#bSet');pruefe('Pausenmenü und Einstellungen öffnen',await js(()=>document.getElementById('dSet').open));
await js(()=>{const i=document.getElementById('ftp2');i.value=231;i.dispatchEvent(new Event('change',{bubbles:true}))});
await p.click('#dSet button.x');await p.waitForFunction(()=>document.getElementById('dMenu').open);await p.click('#mGo');pruefe('Schließen und Weiterfahren',await js(()=>!document.querySelector('dialog[open]')&&document.getElementById('bPause').textContent==='Pause'));
/* Erfundene Fahrt als echt kennzeichnen, damit sie gespeichert wird */
await vor(1800);const d=await js(()=>{const r=__sim.ride;r.real=Math.max(61,r.t);dispatchEvent(new Event('pagehide'));return r.d});await warte(1500);
await p.reload();await s.bereit();pruefe('Einstellung bleibt nach dem Neuladen',await js(()=>__sim.cfg.ftp===231));
const db=await js(()=>new Promise((o,n)=>{const q=indexedDB.open('inselrunde');q.onsuccess=()=>{q.result.transaction('rides').objectStore('rides').getAll().onsuccess=e=>o(e.target.result.map(r=>r.d))};q.onerror=()=>n(q.error)}));
pruefe('Fahrt liegt nach dem Neuladen in der Datenbank',db.length===1&&Math.abs(db[0]-d)<50,`${db.map(x=>x.toFixed(0))} zu ${d.toFixed(0)} m`);
await p.click('#sGo');
for(const[ort,strasse,soll]of[['Unterwasser','tunnel',y=>y<-12],['Stadt','stadt',y=>y>-12]]){
 const y=await js(strasse=>{const S=__sim,q=S.TOURS.find(q=>q.legs?.some(l=>l[0]===strasse));S.isle.use(q.id);const n=S.isle.now,k=q.legs.findIndex(l=>l[0]===strasse);S.ride.d=q.LEN*(k+.5)/q.legs.length;for(let i=0;i<300;i++)S.tick(1/30);return n.P[Math.floor(S.ride.d/n.STEP)%n.N].y},strasse);
 await warte(2000);pruefe(ort+' erreicht',soll(y),'Höhe '+y.toFixed(1));await bild(ort)}
await js(()=>{self.__x=__sim.R.getContext().getExtension('WEBGL_lose_context');__x.loseContext()});
pruefe('Grafikverlust hält die Fahrt an',await p.waitForFunction(()=>document.getElementById('bPause').textContent==='Weiter',null,{timeout:10000}).then(()=>true,()=>false));
await js(()=>__x.restoreContext());pruefe('Grafik kommt wieder',await p.waitForFunction(()=>/wieder da/.test(document.getElementById('msg').textContent),null,{timeout:30000,polling:300}).then(()=>true,()=>false));
await warte(3000);await bild('nach Grafikverlust');
const prog=await js(()=>{const g=__sim.R.getContext(),l=__sim.R.info.programs;return{n:l.length,kaputt:l.filter(x=>!g.getProgramParameter(x.program,g.LINK_STATUS)).map(x=>x.name)}});
pruefe('alle Shader sind gelinkt',prog.n>0&&!prog.kaputt.length,`${prog.n} Programme ${prog.kaputt.join(' ')}`);
pruefe('keine Außenverbindung',!draussen.length,draussen.slice(0,3).join(' '));
pruefe('keine Fehler in der Konsole',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
await s.zu();ende();

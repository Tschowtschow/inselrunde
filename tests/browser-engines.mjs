/* Das Spiel in Firefox und WebKitGTK (kopflos, Software-Grafik): Start ohne Fehler, nichts geht nach außen, Bild nicht schwarz, Losfahren, Pausenmenü und Einstellungen,
   Speichern und Neuladen (Einstellung und eine erfundene Fahrt), Unterwasser und Stadt, keine Shaderfehler (Prüfung eingeschaltet), Grafikverlust und Rückkehr.
   Nicht geprüft: Safari und iOS selbst, Bluetooth, Ton, Bildrate, Aussehen im Einzelnen.
   node tests/browser-engines.mjs [firefox|webkit]   ohne Angabe beide nacheinander. Fehlt ein Browser, wird er mit Meldung übersprungen. BILDER=ordner legt Bildschirmfotos ab. */
import fs from'fs';import path from'path';
import{start,fehlt,helligkeit}from'./browser-wd.mjs';
let gut=0,schlecht=0;const pruefe=(n,ok,h='')=>{ok?gut++:schlecht++;console.log((ok?'OK      ':'FEHLER  ')+n+(h!==''?`  (${h})`:''))};
const foto=async(s,name)=>{const b=await s.bild();if(process.env.BILDER)fs.writeFileSync(path.join(process.env.BILDER,`${s.name}-${name}.png`),b);return b};
/* Nur die 3D-Ansicht beurteilen: Bedienung kurz ausblenden */
const ansicht=async(s,name)=>{await foto(s,name);await s.js(()=>{for(const i of['hud','start','msg','note','undo']){const e=document.getElementById(i);if(e)e.style.visibility='hidden'}});await s.warte(700);
 const h=helligkeit(await s.bild());await s.js(()=>{for(const i of['hud','start','msg','note','undo']){const e=document.getElementById(i);if(e)e.style.visibility=''}});return h};
const bilder=s=>s.js(()=>__sim.R.info.render.frame);
const bildOk=(e,h)=>pruefe(e+': Bild nicht schwarz',h.hell>.5&&h.farben>40,`${(h.hell*100).toFixed(0)} % hell, ${h.farben} Farben`);
const vor=(s,n)=>s.js(n=>{for(let i=0;i<n;i++)__sim.tick(1/30);return true},n);
for(const name of process.argv[2]?[process.argv[2]]:['firefox','webkit']){
 const weg=fehlt(name);if(weg.length){console.log(`ÜBERSPRUNGEN ${name}: nicht gefunden: ${weg.join(', ')} (Pfade siehe tests/browser-wd.mjs)`);continue}
 let s;const t0=Date.now(),zeit=w=>console.log(`         ${name} ${w} nach ${((Date.now()-t0)/1000).toFixed(0)} s`);
 try{
  s=await start(name);await s.oeffne();
  pruefe(name+': startet bis zur Startseite',!!await s.bereit());zeit('bereit');
  const gl=await s.js(()=>{const g=__sim.R.getContext();return{v:g.getParameter(g.VERSION),ua:navigator.userAgent,pruefung:__sim.R.debug.checkShaderErrors}});console.log('        ',gl.v,'|',gl.ua);
  pruefe(name+': Shaderprüfung ist an',gl.pruefung===true);
  await s.js(()=>{fetch('http://fremd.invalid/x').catch(()=>{});return 1});await s.warte(1000);
  pruefe(name+': fremde Adressen landen im Sperr-Proxy',s.gesperrt.some(u=>u.includes('fremd.invalid')),`${s.gesperrt.length} abgewiesen`);
  bildOk(name+' Startseite',await ansicht(s,'start'));
  await s.js(()=>{self.__klicks=[];for(const n of['pointerdown','click'])addEventListener(n,e=>__klicks.push(n+' '+(e.target.id||e.target.tagName)+' '+(e.clientX|0)+','+(e.clientY|0)),true);return 1});
  /* Langer Klick: Die Startseite setzt ihre Beschriftungen alle 500 ms neu, der Klick darf dabei nicht verloren gehen */
  await s.js(()=>{self.__n=0;self.__fang=e=>{if(e.target.closest?.('#sGo')){self.__n++;e.stopPropagation()}};addEventListener('click',__fang,true);return 1});
  await s.warte(2000);await s.druecke('#sGo',900);await s.warte(1500);
  pruefe(name+': gehaltener Klick auf Losfahren kommt an',await s.js(()=>{removeEventListener('click',__fang,true);return self.__n})===1);
  await s.klick('#sGo');await s.bis(()=>document.getElementById("start").hidden,10000);
  if(await s.js(()=>!document.getElementById("start").hidden))console.log('        ',JSON.stringify(await s.js(()=>({k:__klicks,r:document.getElementById('sGo').getBoundingClientRect().toJSON(),dis:sGo.disabled,h:innerHeight,f:__fehler}))));
  pruefe(name+': Losfahren verlässt die Startseite',await s.js(()=>document.getElementById('start').hidden&&document.getElementById("start").hidden));
  const d0=await s.js(()=>__sim.ride.d);pruefe(name+': Bildschleife läuft und der Fahrer rollt',!!await s.bis(d=>__sim.ride.d>d+3,30000,d0));
  await vor(s,450);await s.warte(2000); // __hold nicht benutzen: es beendet die Bildschleife endgültig
 
  bildOk(name+' Fahrt',await ansicht(s,'fahrt'));
  await s.klick('#bPause');pruefe(name+': Pausenmenü öffnet',await s.js(()=>document.getElementById('dMenu').open));await foto(s,'menu');
  await s.klick('#bSet');pruefe(name+': Einstellungen öffnen',await s.js(()=>document.getElementById('dSet').open));await foto(s,'einstellungen');
  await s.js(()=>{const i=document.getElementById('ftp2');i.value=231;i.dispatchEvent(new Event('change',{bubbles:true}));return 1});
  await s.klick('#dSet button.x');pruefe(name+': Schließen führt ins Pausenmenü zurück',!!await s.bis(()=>!document.getElementById('dSet').open&&document.getElementById('dMenu').open,5000));
  await s.klick('#mGo');pruefe(name+': Weiterfahren',await s.js(()=>!document.getElementById('dMenu').open&&document.getElementById('bPause').textContent==='Pause'));
  await s.taste(' ');pruefe(name+': Leertaste pausiert',!!await s.bis(()=>document.getElementById('bPause').textContent==='Weiter',5000));await s.taste(' ');
  pruefe(name+': Leertaste fährt weiter',!!await s.bis(()=>document.getElementById('bPause').textContent==='Pause',5000));
  /* Erfundene Fahrt als echt kennzeichnen, damit sie gespeichert wird */
  const gefahren=await s.js(()=>{for(let i=0;i<1800;i++)__sim.tick(1/30);const r=__sim.ride;r.real=Math.max(61,r.t);dispatchEvent(new Event('pagehide'));return{t:r.t,d:r.d,n:r.log.length}});
  await s.warte(1500);zeit('gefahren');
  await s.neu();pruefe(name+': lädt neu',!!await s.bereit());
  pruefe(name+': Einstellung bleibt nach dem Neuladen',await s.js(()=>__sim.cfg.ftp===231));
  await s.js(()=>{self.__db=null;const q=indexedDB.open('inselrunde');q.onsuccess=()=>{const db=q.result;if(!db.objectStoreNames.contains('rides'))return self.__db=[];db.transaction('rides').objectStore('rides').getAll().onsuccess=e=>self.__db=e.target.result.map(r=>({t:r.t,d:r.d}))};q.onerror=()=>self.__db=String(q.error);return 1});
  const db=await s.bis(()=>self.__db,10000);pruefe(name+': Fahrt liegt nach dem Neuladen in der Datenbank',Array.isArray(db)&&db.length===1&&Math.abs(db[0].d-gefahren.d)<50,`${JSON.stringify(db)} zu ${gefahren.d.toFixed(0)} m, ${gefahren.n} Einträge`);
  await s.js(()=>{document.getElementById('sGo').click();return 1});
  /* Unterwasser und Stadt: an die Stelle springen und einige Sekunden fahren, bis die Gegend gebaut ist */
  for(const[ort,strasse]of[['Unterwasser','tunnel'],['Stadt','stadt']]){
   const wo=await s.js(strasse=>{const S=__sim,q=S.TOURS.find(q=>q.legs?.some(l=>l[0]===strasse));if(!q)return null;S.isle.use(q.id);
     /* Stelle suchen: die Mitte der Straße */
     const r=S.roads?.find?.(r=>r.id===strasse)||S.world?.byId?.[strasse];let ziel=null;
     for(let d=0;d<q.LEN;d+=50){S.ride.d=d;const n=S.isle.now,i=Math.floor(d/n.STEP)%n.N,p=n.P[i];if(strasse==='tunnel'?p.y<-12:S.TOWNS_?false:p&&q.legs){if(strasse==='tunnel'){ziel=d;break}}}
     return{id:q.id,ziel,len:q.LEN}},strasse);
   if(!wo){pruefe(name+': '+ort+' erreichbar',false,'keine Strecke');continue}
   await s.js((strasse,ziel)=>{const S=__sim,n=S.isle.now;if(ziel==null){const q=S.TOURS.find(q=>q.id===n.id),k=q.legs.findIndex(l=>l[0]===strasse);ziel=q.LEN*(k+.5)/q.legs.length}S.ride.d=ziel;for(let i=0;i<300;i++)S.tick(1/30);return 1},strasse,wo.ziel);
   const f0=await bilder(s);await s.warte(3000);pruefe(name+': '+ort+' wird gezeichnet',!!await s.bis(f=>__sim.R.info.render.frame>f+2,20000,f0));const y=await s.js(()=>{const n=__sim.isle.now,p=n.P[Math.floor(__sim.ride.d/n.STEP)%n.N];return{y:p.y,d:__sim.ride.d,id:n.id}});
   bildOk(name+' '+ort,await ansicht(s,ort.toLowerCase()));console.log('         Strecke',y.id,'bei',y.d.toFixed(0),'m, Höhe',y.y.toFixed(1));zeit(ort);
  }
  await s.js(()=>{self.__x=__sim.R.getContext().getExtension('WEBGL_lose_context');self.__x?.loseContext();return 1});
  if(!await s.js(()=>!!self.__x))console.log(`ÜBERSPRUNGEN ${name}: Grafikverlust, WEBGL_lose_context fehlt`);
  else{pruefe(name+': Grafikverlust hält die Fahrt an',!!await s.bis(()=>document.getElementById('bPause').textContent==='Weiter'&&!document.getElementById('msg').hidden,10000));
   await s.js(()=>{self.__x.restoreContext();return 1});pruefe(name+': Grafik kommt wieder',!!await s.bis(()=>/wieder da/.test(document.getElementById('msg').textContent),30000));
   await s.warte(3000);bildOk(name+' nach Grafikverlust',await ansicht(s,'wieder'))}
  const prog=await s.js(()=>({n:__sim.R.info.programs.length,kaputt:__sim.R.info.programs.filter(p=>p.diagnostics&&p.diagnostics.runnable===false).map(p=>p.name)}));
  pruefe(name+': keine Shaderfehler',!prog.kaputt.length,`${prog.n} Programme ${prog.kaputt.join(' ')}`);
  const f=await s.js(()=>self.__fehler.filter(t=>!/KHR_parallel_shader_compile/.test(t))); // Firefox kennt die Erweiterung nicht, three.js sagt das nur an
 pruefe(name+': keine Fehler in der Konsole',!f.length,f.slice(0,6).join(' || '));
  if(f.length)console.log(f.slice(0,15));
  console.log('         gesperrt:',[...new Set(s.gesperrt.map(u=>u.split('/').slice(0,3).join('/')))].slice(0,8).join(' '));zeit('fertig');
 }catch(e){pruefe(name+': Lauf ohne Abbruch',false,e.message.slice(0,300))}finally{await s?.zu()}
}
console.log(`${gut} bestanden, ${schlecht} fehlgeschlagen`);process.exitCode=schlecht?1:0;

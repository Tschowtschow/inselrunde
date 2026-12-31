/* Spielstände zwischen alter und neuer Fassung: In der Fassung vor der Grafiküberarbeitung entsteht durch echtes Fahren ein Stand mit zwei Accounts (Fahrten, Bestzeiten, Geist, Münzen,
   Kauf, Album, Karriere, Trainingsplan, eigene Strecke, eigenes Training, Einstellungen). Dann öffnet ihn die neue Fassung, fährt weiter, und die alte öffnet ihn noch einmal.
   Geprüft wird feldweise, dass beim Öffnen nichts verloren geht oder sich still ändert, und nach dem Weiterfahren, dass alles Frühere noch da ist.
   Nicht geprüft: echte Trainer, andere Browser als Chromium, Strava. */
import{starte,ORDNER,oeffne,pruefe,hinweis,ende}from'./hilfe.mjs';import{uhr,fahre,lies,unterschied,wechselserver,original}from'./daten-hilfe.mjs';import fs from'fs';
const alt=original(),srv=await wechselserver(alt),b=await oeffne();
const s=await starte({b,srv,davor:uhr,arg:0,spiel:{tour:'stadt',events:true,sprints:true,powerups:false}}),{p}=s;
const auf=async ordner=>{srv.ordner=ordner;await p.goto(srv.url);await s.bereit()},kurz=l=>l.slice(0,12).map(([w,a,b])=>w+': '+JSON.stringify(a)?.slice(0,60)+' -> '+JSON.stringify(b)?.slice(0,60)).join('\n          ');
const klick=(wo,text)=>p.evaluate(([wo,t])=>{const e=[...document.querySelectorAll(wo)].find(e=>e.textContent.trim().startsWith(t));if(!e)throw Error('Knopf fehlt: '+t);e.click()},[wo,text]);
const pause=ms=>p.waitForTimeout(ms),ls=async k=>JSON.parse((await lies(p)).ls[k]||'null');
try{
 /* ---- Stand erzeugen ---- */
 await fahre(p,560,{watt:420});await pause(1200);
 await p.evaluate(()=>{document.getElementById('bEnd').click()});await pause(1500);
 await p.keyboard.press('Escape');await p.mouse.click(300,300);await pause(1500);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
 const punkte=Array.from({length:60},(_,i)=>`<trkpt lat="${50+i*.0004}" lon="${8+Math.sin(i/9)*.004}"><ele>${100+i*1.5}</ele></trkpt>`).join('');
 await p.setInputFiles('#gpx',{name:'probe.gpx',mimeType:'text/xml',buffer:Buffer.from(`<gpx><trk><name>Probe &amp; Runde</name><trkseg>${punkte}</trkseg></trk></gpx>`)});
 await p.setInputFiles('#zwo',{name:'probe.zwo',mimeType:'text/xml',buffer:Buffer.from('<workout_file><name>Probetraining</name><author>Test</author><workout><Warmup Duration="120" PowerLow="0.5" PowerHigh="0.7"/><SteadyState Duration="300" Power="0.9"/></workout></workout_file>')});await pause(800);
 await p.evaluate(()=>{const e=document.getElementById('kg')||document.getElementById('gKg');for(const[id,v]of[['ftp','231'],['real','65']]){const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('change'))}});
 await p.evaluate(()=>openGarage('Shop'));await pause(700);await klick('.wares button','Klassiker');await pause(400);
 await p.evaluate(()=>{const k=()=>[...document.querySelectorAll('dialog[open] button')].find(b=>/^(Kaufen|Für .* kaufen|Wirklich kaufen)/.test(b.textContent.trim()));k()?.click();k()?.click()});await pause(500);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});await pause(300);
 await p.evaluate(()=>document.getElementById('bCareer').click());await pause(300);await klick('#dCareer button','Rundfahrt');await pause(200);await klick('#dCareer button','Drei-Tage-Rennen');await pause(400);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
 await p.evaluate(()=>document.getElementById('bPlan').click());await pause(400);await klick('#dWork button','Trainingsplan mit Jochen');await pause(500);
 await p.evaluate(()=>{const g=[...document.querySelectorAll('dialog[open] button')].filter(b=>b.offsetParent&&/Plan (starten|beginnen|anlegen|machen|übernehmen)|Los geht|So machen/.test(b.textContent));g[0]?.click()});await pause(500);
 if(process.env.LAUT)hinweis(await p.evaluate(()=>[...document.querySelectorAll('dialog[open] button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim().slice(0,30)).join(' | ')));
 await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
 const bereitNeu=async()=>{await p.waitForLoadState('load');await pause(500);await s.bereit()};
 await p.evaluate(()=>{document.getElementById('accName').value='Zweite Person';document.getElementById('accNew').requestSubmit()});await pause(1500);await bereitNeu();
 const zwei=(await ls('inselrunde@accounts')).active;await fahre(p,130,{watt:200});await pause(800);
 await p.evaluate(()=>document.getElementById('bAccount').click());await pause(200);await klick('#accList button','Wechseln');await pause(1500);await bereitNeu();
 const A=await lies(p),konto=JSON.parse(A.ls['inselrunde-konto']),cfg=JSON.parse(A.ls.inselrunde);
 if(process.env.STAND)fs.writeFileSync(process.env.STAND,JSON.stringify(A));
 pruefe('Ausgangsstand ist reichhaltig',Object.keys(konto.rides).length===1&&Object.keys(konto.own).length>0&&Object.keys(cfg.bests).length>0&&Object.keys(JSON.parse(A.ls['inselrunde-geist'])).length>0&&JSON.parse(A.ls['inselrunde-karriere']).tour&&JSON.parse(A.ls['inselrunde-plan']||'{}').goal&&Object.keys(JSON.parse(A.ls['inselrunde-album']).found).length>1
   &&Object.keys(A.idb.inselrunde.rides).length===1&&Object.keys(A.idb.inselrunde.routes).length===1&&Object.keys(A.idb.inselrunde.plans).length===1&&Object.keys(A.idb['inselrunde@'+zwei].rides).length===1,
  Object.keys(A.ls).length+' Schlüssel, Käufe '+Object.keys(konto.own)+', Bestzeiten '+Object.keys(cfg.bests)+', Karriere '+!!JSON.parse(A.ls['inselrunde-karriere']||'{}').tour+', Plan '+(A.ls['inselrunde-plan']||'').slice(0,40));
 /* ---- Neue Fassung: öffnen, weiterfahren ---- */
 const GERAET=/^\/ls\/rennrad-/; // Geräteeinstellungen der Grafik, kein Spielstand
 /* Beim Öffnen darf sich nur ändern, was auch die alte Fassung beim Öffnen ändert */
 await auf(alt);const A2=await lies(p),immer=new Set(unterschied(A,A2).map(q=>q[0]));
 await auf(ORDNER);const B=await lies(p),d1=unterschied(A2,B).filter(q=>!GERAET.test(q[0])&&!immer.has(q[0]));
 pruefe('Neue Fassung öffnet den alten Stand unverändert',!d1.length,d1.length?'\n          '+kurz(d1):Object.keys(B.ls).length+' Schlüssel gleich');
 hinweis('Auch die alte Fassung ändert beim Öffnen: '+([...immer].join(', ')||'nichts'));
 /* Früheres nach dem Weiterfahren: Fahrten, Käufe, gezahlte Belohnungen, Abzeichen, Funde und Fotos sind noch genau so da, Zähler werden nicht kleiner, Bestzeiten nicht langsamer */
 const bleibt=(name,v,n)=>{const V=JSON.parse(v.ls['inselrunde-konto']),N=JSON.parse(n.ls['inselrunde-konto']),fehlt=[];
  for(const k in v.ls)if(!(k in n.ls))fehlt.push('Schlüssel '+k);else if(/foto-|@|strava|freunde$/.test(k)&&v.ls[k]!==n.ls[k])fehlt.push('geändert '+k);
  for(const k of['own','paid','badges','rides'])for(const q in V[k])if(JSON.stringify(V[k][q])!==JSON.stringify(N[k][q]))fehlt.push('konto.'+k+'.'+q);
  for(const k in V.counts)if(!(N.counts[k]>=V.counts[k]))fehlt.push('konto.counts.'+k);if(N.earned<V.earned)fehlt.push('konto.earned');if(N.earned-V.earned!==N.coins-V.coins)fehlt.push('konto.coins');
  for(const db in v.idb)for(const l in v.idb[db])for(const id in v.idb[db][l])if(JSON.stringify(v.idb[db][l][id])!==JSON.stringify(n.idb[db]?.[l]?.[id]))fehlt.push(db+'.'+l+'.'+id);
  const c=JSON.parse(v.ls.inselrunde),d=JSON.parse(n.ls.inselrunde);for(const q of unterschied(c,d))if(!/^\/(bests|sprint|tagJetzt|tagAlt|kraftzeiten|gear)/.test(q[0]))fehlt.push('Einstellung '+q);for(const q in c.bests)if(!(d.bests[q]?.[1]<=c.bests[q][1]))fehlt.push('Bestzeit '+q);
  const m=(o,p_)=>{for(const k in JSON.parse(v.ls['inselrunde-'+o]||'{}')[p_]||{})if(!(k in(JSON.parse(n.ls['inselrunde-'+o]||'{}')[p_]||{})))fehlt.push(o+'.'+p_+'.'+k)};m('album','found');m('insel','road');m('stammfahrer','seg');
  const g=JSON.parse(n.ls['inselrunde-geist']);for(const k in JSON.parse(v.ls['inselrunde-geist']))if(!g[k])fehlt.push('Geist '+k);
  const x=unterschied(JSON.parse(v.ls['inselrunde-karriere']).tour,JSON.parse(n.ls['inselrunde-karriere']).tour);if(x.length)fehlt.push('Rundfahrt '+x[0]);
  pruefe(name,!fehlt.length,fehlt.length?fehlt.slice(0,10).join('; '):Object.keys(N.rides).length+' Fahrten, '+Math.round(N.coins)+' Münzen')};
 await p.evaluate(()=>{__sim.ride.done=false});await fahre(p,200,{watt:300});await pause(1000);await auf(ORDNER);const C=await lies(p);
 pruefe('Zweite Fahrt in der neuen Fassung gespeichert',Object.keys(C.idb.inselrunde.rides).length===2);bleibt('Nach dem Weiterfahren in der neuen Fassung ist alles Frühere da',B,C);
 /* ---- Zurück in die alte Fassung ---- */
 await auf(alt);const D=await lies(p),d2=unterschied(C,D).filter(q=>!GERAET.test(q[0])&&!immer.has(q[0]));
 pruefe('Alte Fassung öffnet den Stand der neuen unverändert',!d2.length,d2.length?'\n          '+kurz(d2):Object.keys(D.ls).length+' Schlüssel gleich');
 await fahre(p,130,{watt:250});await pause(800);await auf(alt);bleibt('Alte Fassung fährt damit weiter, alles Frühere ist da',D,await lies(p));
 pruefe('Keine Fehler auf der Seite',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
}finally{await s.zu();await b.close();srv.zu();fs.rmSync(alt,{recursive:true,force:true})}
ende();

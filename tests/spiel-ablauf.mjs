/* Abläufe am laufenden Spiel, über die Knöpfe der Oberfläche: Fahrt mit Trainer beenden (Auswertung, Speichern, Münzen, TCX), ein Training bis zum Ende
   (Zielwatt je Abschnitt), Rampentest und 20-Minuten-Test (Ergebnis, FTP übernehmen), Kauf im Shop samt Anlegen und Neuladen, eigene GPX-Strecke bis ins Ziel.
   Erwartete Werte kommen aus dem Ablauf selbst (Plan × FTP, 75 % der besten Minute, 95 % von 20 Minuten, Preisliste).
   Nicht geprüft: echter Trainer, Strava, Garmin, Aussehen der Fenster.
   node tests/spiel-ablauf.mjs */
import fs from'fs';import os from'os';import path from'path';import{starte,pruefe,ende}from'./hilfe.mjs';
const konto=JSON.stringify({coins:100000,earned:100000});
const s=await starte({speicher:{'inselrunde-konto':konto}}),p=s.p;
/* Die Bildschleife steht, jede Sekunde Fahrt kommt aus tick(). watt: Zahl oder 'ziel' (die Vorgabe des Trainings) */
const vorbereite=()=>p.evaluate(()=>{self.__hold=true;self.__fahr=async(sek,watt,dt=.5)=>{const q=__sim;q.live.trainer=true;q.live.cad=88;
  for(let i=0,n=Math.round(sek/dt);i<n;i++){const z=/Ziel (\d+) W/.exec(document.getElementById('woNow').textContent);q.live.w=watt==='ziel'?(z?+z[1]:120):watt;q.live.at=performance.now();for(const b of q.BOTS)b.d=q.ride.d-600;q.tick(dt);if(i%100===99)await new Promise(o=>setTimeout(o,0))}}});
const klick=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)throw Error('Knopf fehlt: '+sel);e.click()},sel);
const knopf=(sel,text)=>p.evaluate(([sel,text])=>{const e=[...document.querySelectorAll(sel)].find(b=>b.textContent.includes(text));if(!e)throw Error('Knopf fehlt: '+text);e.click()},[sel,text]);
const offen=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id).join('+'));
const zu=()=>p.evaluate(()=>{for(const d of[...document.querySelectorAll('dialog[open]')].reverse())d.close()});
const fahrten=()=>p.evaluate(()=>new Promise((ok,no)=>{const r=indexedDB.open('inselrunde');r.onerror=no;r.onsuccess=()=>{const d=r.result;if(![...d.objectStoreNames].includes('rides'))return ok([]);const q=d.transaction('rides').objectStore('rides').getAll();q.onsuccess=()=>{d.close();ok(q.result)}}}));
/* Fahrt beenden: Menü, Knopf, Zieljubel wegtippen, Auswertung abwarten */
const beende=async()=>{await klick('#bPause');await klick('#bEnd');
 for(let i=0;i<60&&!(await p.evaluate(()=>__sim.ride.done&&document.getElementById('dSum').open));i++){await p.evaluate(async()=>{for(let i=0;i<5;i++)__sim.tick(.1)});await p.waitForTimeout(250);if(i>2)await p.keyboard.press('Space')}
 await p.waitForFunction(()=>!document.body.classList.contains('jubel'),null,{timeout:20000})};
const schritt=async(name,f)=>{try{await f()}catch(e){pruefe(name+': läuft durch',false,e.message.split('\n')[0])}};
await vorbereite();

await schritt('Fahrt',async()=>{
 const vorher=await p.evaluate(()=>JSON.parse(localStorage['inselrunde-konto']).coins);
 await klick('#sGo');await p.evaluate(()=>__fahr(180,230));const r=await p.evaluate(()=>({d:__sim.ride.d,t:__sim.ride.t,up:__sim.ride.up,real:__sim.ride.real,log:__sim.ride.log.length,w:__sim.ride.log.reduce((a,x)=>a+x[3],0)/__sim.ride.log.length}));
 pruefe('Fahrt: Zeit, Strecke, Aufzeichnung',r.t>170&&r.t<=180.5&&r.d>1000&&r.log>=170&&Math.abs(r.w-230)<1,JSON.stringify(r));
 await beende();const text=await p.evaluate(()=>document.getElementById('dSum').textContent);
 pruefe('Fahrt beenden: Auswertung offen mit Strecke und Watt',(await offen()).includes('dSum')&&text.includes('Deine Fahrt')&&text.includes('230'),(await offen()));
 const l=await fahrten(),f=l.at(-1);pruefe('Fahrt gespeichert',l.length===1&&Math.abs(f.d-r.d)<1&&f.log.length>=170,f?`${Math.round(f.d)} m, ${f.log.length} Einträge`:'keine');
 const nach=await p.evaluate(()=>JSON.parse(localStorage['inselrunde-konto']).coins),soll=Math.floor(f.d/100+f.up/4);pruefe('Münzen für die Fahrt mindestens 10 je km und 1 je 4 Hm',nach-vorher>=soll,`+${nach-vorher}, Fahrt allein ${soll}`);
 await zu();await klick('#bProgress');await p.waitForTimeout(500);await p.evaluate(()=>{const t=[...document.querySelectorAll('dialog[open] button')].find(b=>/^Fahrten$/.test(b.textContent.trim()));t?.click()});await p.waitForTimeout(500);
 const[dl]=await Promise.all([p.waitForEvent('download',{timeout:15000}),knopf('dialog[open] button','Als TCX speichern')]),x=fs.readFileSync(await dl.path(),'utf8');
 const tp=x.match(/<Trackpoint>/g)?.length||0,dist=+/<DistanceMeters>([\d.]+)/.exec(x)[1],xmlOk=await p.evaluate(x=>!new DOMParser().parseFromString(x,'application/xml').querySelector('parsererror'),x);
 pruefe('TCX: gültiges XML, ein Punkt je Sekunde, Strecke und Watt',xmlOk&&tp===f.log.length&&Math.abs(dist-f.d)<1&&x.includes('>230<'),`${tp} Punkte, ${dist} m, ${dl.suggestedFilename()}`);
 const[fit]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.evaluate(()=>{const a=[...document.querySelectorAll('dialog[open] a')].find(a=>a.textContent==='Zu Garmin');a.addEventListener('click',e=>e.preventDefault());a.click()})]),b=fs.readFileSync(await fit.path()); // ohne Garmin zu öffnen
 let n=0,i=14,sub=-1;const def={};while(i<b.length-2){const h=b[i++],l=h&15;if(h&64){const f=[];const nr=b.readUInt16LE(i+2);for(let k=0,z=b[i+4];k<z;k++)f.push([b[i+5+3*k],b[i+6+3*k]]);i+=5+3*f.length;def[l]={nr,f}}else{if(def[l].nr===20)n++;let j=i;for(const[q,z]of def[l].f){if(def[l].nr===18&&q===6)sub=b[j];j+=z}i=j}}
 pruefe('Zu Garmin: FIT-Datei, Indoor-Radfahren (Subsport 6), ein Punkt je Sekunde',fit.suggestedFilename().endsWith('.fit')&&b.toString('latin1',8,12)==='.FIT'&&sub===6&&n===f.log.length,`${n} Punkte, Subsport ${sub}, ${fit.suggestedFilename()}`);if(process.env.FITZIEL)fs.writeFileSync(process.env.FITZIEL,b);await zu()});

/* Training: die Vorgabe je Abschnitt muss Anteil × FTP sein, am Ende steht es in der Zusammenfassung */
await schritt('Training',async()=>{
 const plan=await p.evaluate(()=>{const l=self.workouts.LIST.filter(x=>!self.workouts.TESTS[x.id]&&x.steps.every(s=>s[1]!==null)),t=x=>x.steps.reduce((a,s)=>a+s[0],0);const x=l.sort((a,b)=>t(a)-t(b))[0];return{id:x.id,name:x.name,steps:x.steps,ftp:__sim.cfg.ftp}});
 await klick('#bPlan');await p.fill('#woFind',plan.name);await p.waitForTimeout(400);await knopf('#woList button',plan.name);await klick('#woGo');await p.waitForTimeout(200);
 if(await p.evaluate(()=>document.body.classList.contains('lobby')))await klick('#sGo');
 const r=await p.evaluate(async steps=>{const o=[];await __fahr(4,'ziel');/* anrollen */let weg=0;
   for(let i=0;i<steps.length;i++){const[n,a,b]=steps[i];if(a===b){await __fahr(2,'ziel');weg+=2;o.push([i,+(/Ziel (\d+)/.exec(document.getElementById('woNow').textContent)||[0,0])[1],a]);await __fahr(n-2,'ziel')}else await __fahr(n,'ziel')}
   await __fahr(6,'ziel');return{ziele:o,an:!document.getElementById('wo').hidden}},plan.steps);
 const falsch=r.ziele.filter(([,w,a])=>Math.abs(w-a*plan.ftp)>1);
 pruefe(`Training „${plan.name}“: Zielwatt je Abschnitt = Plan × FTP ${plan.ftp}`,r.ziele.length>0&&!falsch.length,`${r.ziele.length} Abschnitte geprüft`+(falsch.length?', falsch: '+JSON.stringify(falsch.slice(0,3)):''));
 await p.waitForFunction(()=>document.getElementById('dSum').open,null,{timeout:20000}).catch(()=>{});
 const t=await p.evaluate(()=>__sim.ride.trainings.at(-1));pruefe('Training endet und wird als geschafft vermerkt',!r.an&&t?.done===true&&Math.abs(t.t-t.full)<8&&(await offen()).includes('dSum'),JSON.stringify(t&&{done:t.done,t:t.t,full:t.full})+' '+await offen());
 await zu();await p.evaluate(()=>__fahr(2,150));await beende();await zu()});

for(const[id,name,soll]of[['ramp','Rampentest',null],['x-zwanzig','20-Minuten-Test',247]])await schritt(name,async()=>{
 await p.evaluate(()=>{const f=document.getElementById('ftp');f.value=200;f.dispatchEvent(new Event('change',{bubbles:true}))});
 await klick('#bFtp');await p.waitForFunction(()=>document.querySelector('#dFtp[open] button.go, #dFtp[open] .pday button'),null,{timeout:20000}).catch(async()=>{throw Error('FTP-Fenster leer: '+await p.evaluate(()=>document.getElementById('dFtp')?.outerHTML.slice(0,200)+' | '+[...document.querySelectorAll('dialog[open]')].map(d=>d.id)))});await knopf('#dFtp button',name+' starten');await p.waitForTimeout(200);if(await p.evaluate(()=>document.body.classList.contains('lobby')))await klick('#sGo');
 const r=await p.evaluate(async id=>{await __fahr(3,100);const q=__sim;
   if(id==='ramp'){await __fahr(5*60+9*60+30,'ziel');await __fahr(45,60)} // neun volle Stufen und eine halbe, dann geht nichts mehr
   else{for(let i=0;i<200&&!/frei/i.test(document.getElementById('woNow').textContent);i++)await __fahr(10,'ziel');await __fahr(20*60+1,260)}
   await __fahr(5,100);const w=q.ride.log.map(x=>x[3]);let beste=0,s=0;for(let i=0;i<w.length;i++){s+=w[i]-(i>=60?w[i-60]:0);if(i>=59)beste=Math.max(beste,s/60)}
   const status=document.getElementById('woPos').textContent;document.getElementById('woStop').click();await new Promise(o=>setTimeout(o,800));return{beste,status,t:q.ride.trainings.at(-1)}},id);
 const erwartet=soll??Math.round(Math.round(r.beste)*.75);
 pruefe(`${name}: Ergebnis ${erwartet} W FTP`,Math.abs((r.t?.ftp||0)-erwartet)<=1,`ftp=${r.t?.ftp}, beste Leistung ${r.t?.top} W, Anzeige „${r.status}“`);
 await p.waitForFunction(()=>[...document.querySelectorAll('#dSum button')].some(b=>b.textContent.includes('Als neue FTP')),null,{timeout:20000}).catch(async()=>{throw Error('Knopf fehlt nach 20 s: '+await p.evaluate(()=>__sim.cfg.ftp+' | '+document.getElementById('dSum').open+' | '+[...document.querySelectorAll('#dSum button')].map(b=>b.textContent)))});await knopf('#dSum button','Als neue FTP übernehmen');const f=await p.evaluate(()=>[__sim.cfg.ftp,JSON.parse(localStorage.inselrunde).ftp]);
 pruefe(name+': FTP übernehmen speichert',f[0]===r.t.ftp&&f[1]===r.t.ftp,String(f));await zu();await beende();await zu()});

await schritt('Shop',async()=>{
 await p.evaluate(()=>{if(!document.body.classList.contains('lobby')){document.getElementById('bPause').click();document.getElementById('bHome').click()}});await zu();
 const coins=()=>p.evaluate(()=>JSON.parse(localStorage['inselrunde-konto']).coins),a=await coins();
 await klick('#bShopStart');await p.waitForTimeout(500);
 const da=await p.evaluate(async()=>{for(const t of[null,...document.querySelectorAll('#gTabs button')]){t?.click();await new Promise(o=>setTimeout(o,200));const b=document.querySelector('#gBody [data-id="wheel:flach"]');if(b){b.click();return true}}return false});
 pruefe('Shop: Ware „wheel:flach“ angeboten',da);if(!da)return;
 await klick('#gBuyGo');await klick('#gBuyGo');const b=await coins(),mein=await p.evaluate(()=>!!JSON.parse(localStorage['inselrunde-konto']).own['wheel:flach']);
 pruefe('Kauf kostet 300 Münzen und gehört danach dir',a-b===300&&mein,`${a} → ${b}`);
 await klick('#gBuyGo');await zu();await p.reload();await s.bereit();await vorbereite();
 const n=await p.evaluate(()=>[!!JSON.parse(localStorage['inselrunde-konto']).own['wheel:flach'],localStorage.inselrunde+' '+Object.entries(localStorage).filter(([k])=>/garage|fit/.test(k)).join()]);
 pruefe('Nach Neuladen: gekauft und angelegt',n[0]&&/flach/.test(n[1]))});

await schritt('GPX',async()=>{
 const pts=Array.from({length:81},(_,i)=>`<trkpt lat="${(47+i*.0002).toFixed(5)}" lon="11.00000"><ele>${(500+(i<40?i:40)*1.1).toFixed(1)}</ele></trkpt>`).join('');
 const f=path.join(os.tmpdir(),'spiel-test.gpx');fs.writeFileSync(f,`<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Prüfhügel</name><trkseg>${pts}</trkseg></trk></gpx>`);
 await klick('#bRoute');await p.waitForTimeout(500);await p.setInputFiles('#gpx',f);await p.waitForTimeout(1500);
 await p.evaluate(()=>{if(!document.getElementById('dRoute').open)document.getElementById('bRoute').click()});await p.waitForTimeout(500);
 await p.evaluate(async()=>{const b=[...document.querySelectorAll('#dRoute button')].find(b=>b.textContent.includes('Prüfhügel'));b?.click();await new Promise(o=>setTimeout(o,300));document.getElementById('rGo').click();await new Promise(o=>setTimeout(o,300))});
 if(await p.evaluate(()=>document.body.classList.contains('lobby')))await klick('#sGo');
 const r=await p.evaluate(async()=>{const q=__sim;let steil=0;await __fahr(10,200);const l=document.getElementById('sD').textContent;
   for(let i=0;i<100&&!q.ride.done;i++){await __fahr(5,200);steil=Math.max(steil,+document.getElementById('nG').textContent.replace('−','-').replace(',','.')||0)}
   return{l,done:q.ride.done,d:q.ride.d,up:q.ride.up,steil,msg:document.getElementById('msg').textContent}});
 pruefe('GPX-Strecke: Länge, Steigung, Ziel und Höhenmeter',/von 1,8 km/.test(r.l)&&r.done&&r.d>1770&&r.d<1810&&r.up>38&&r.up<46&&r.steil>3&&r.steil<7,JSON.stringify(r))});

pruefe('ohne Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
await s.zu();ende();

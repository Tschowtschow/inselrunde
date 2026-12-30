/* Gemeinsames für tests/daten*.mjs: Uhr zum Vorstellen, echtes Fahren im Zeitraffer, alles Gespeicherte auslesen und feldweise vergleichen. Selbst kein Test. */
import http from'http';import fs from'fs';import os from'os';import path from'path';import{execSync}from'child_process';import{ORDNER}from'./hilfe.mjs';
/* Läuft vor allen Skripten der Seite. self.__uhr verschiebt die Uhr in Millisekunden und wächst beim Vorspulen mit */
export const uhr=(ab=0)=>{const D=Date;self.__uhr=ab;const now=()=>D.now()+self.__uhr;self.Date=class extends D{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}};
/* Fährt sek Sekunden mit Trainer (watt, cad) in Schritten von 1/20 s, ohne auf den Bildschirm zu warten */
export const fahre=(p,sek,{watt=260,cad=88,trainer=true}={})=>p.evaluate(async({sek,watt,cad,trainer})=>{
 self.__hold=true;const s=__sim,go=document.getElementById('sGo');if(!document.getElementById('start').hidden){Object.assign(s.live,{trainer,w:watt,cad});go.disabled=false;go.click();await new Promise(ok=>setTimeout(ok,300))}
 const los=performance.now();let n=0;
 for(let t=0;t<sek;t+=.05){Object.assign(s.live,{trainer,w:trainer?watt:0,cad:trainer?cad:0,hr:142});s.live.at=s.live.hrAt=performance.now();s.tick(.05);self.__uhr+=50;if(++n%200===0){await new Promise(ok=>setTimeout(ok));if(performance.now()-los>70000)break}}
 return{d:s.ride.d,t:s.ride.t,real:s.ride.real,log:s.ride.log.length,test:s.ride.test}},{sek,watt,cad,trainer});
/* Alles, was das Spiel gespeichert hat: {ls:{Schlüssel:Text}, idb:{Datenbank:{Lager:{Kennung:Inhalt}}}}. Das Gelände bleibt weg, es wird aus dem Spiel selbst berechnet */
export const lies=p=>p.evaluate(async()=>{
 const ls={...localStorage},idb={};
 for(const{name}of await indexedDB.databases()){if(name==='inselrunde-welt')continue;const d=await new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});idb[name]={};
  for(const n of d.objectStoreNames){const o=d.transaction(n).objectStore(n),[k,v]=await Promise.all([o.getAllKeys(),o.getAll()].map(q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})));idb[name][n]=Object.fromEntries(k.map((x,i)=>[x,v[i]instanceof Blob?{blob:v[i].size,typ:v[i].type}:v[i]]))}d.close()}
 return{ls,idb}});
/* Unterschiede zweier Stände als Liste [Weg, vorher, nachher] */
export const unterschied=(a,b,weg='')=>{const mach=v=>{if(typeof v==='string'&&/^[[{"]/.test(v))try{return JSON.parse(v)}catch{}return v};a=mach(a);b=mach(b);
 if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b))return[...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>unterschied(a[k],b[k],weg+'/'+k));
 return Object.is(a,b)?[]:[[weg,a,b]]};
/* Server, dessen Ordner sich zwischendurch wechseln lässt: alte und neue Fassung unter derselben Adresse, also mit demselben Speicher */
export const wechselserver=async ordner=>{const srv={ordner},s=http.createServer((q,r)=>{const f=path.resolve(srv.ordner,'.'+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(srv.ordner+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp'}[path.extname(f)]||'application/octet-stream','cache-control':'no-store','last-modified':fs.statSync(f).mtime.toUTCString()});q.method==='HEAD'?r.end():fs.createReadStream(f).pipe(r)}).listen(0);
 await new Promise(o=>s.on('listening',o));return Object.assign(srv,{url:`http://localhost:${s.address().port}/`,zu:()=>s.close()})};
/* Die Fassung vor der Grafiküberarbeitung aus der Historie, in einen Zwischenordner ausgepackt */
export const original=()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'inselrunde-original-'));execSync(`git -C "${ORDNER}" archive ${process.env.ORIGINAL||'98929da'} | tar x -C "${d}"`,{shell:'/bin/bash'});return d};
/* Setzt einen ausgelesenen Stand (siehe lies) ein und öffnet das Spiel damit. warte: false kehrt zurück, bevor es bereit ist */
export const setze=async(s,stand,url,warte=true)=>{const{p}=s;await p.goto(url+'leer');
 await p.evaluate(async({ls,idb})=>{localStorage.clear();for(const k in ls)localStorage.setItem(k,ls[k]);
  for(const{name}of await indexedDB.databases())if(name!=='inselrunde-welt')await new Promise(ok=>{const q=indexedDB.deleteDatabase(name);q.onsuccess=q.onerror=ok});
  for(const n in idb){const d=await new Promise((ok,no)=>{const q=indexedDB.open(n,1);q.onupgradeneeded=()=>{for(const l in idb[n])q.result.createObjectStore(l,l==='fotos'?{}:{keyPath:'id'})};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
   for(const l in idb[n]){const t=d.transaction(l,'readwrite');for(const k in idb[n][l])l==='fotos'?t.objectStore(l).put(new Blob(['x'.repeat(idb[n][l][k].blob)],{type:idb[n][l][k].typ}),k):t.objectStore(l).put(idb[n][l][k]);await new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=()=>no(t.error)})}d.close()}},stand);
 await p.goto(url);if(warte)await s.bereit()};
/* Öffnet nacheinander die Fenster der Startseite, liefert die Namen derer, die danach nicht offen waren */
export const fenster=p=>p.evaluate(async()=>{const zu=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()},w=ms=>new Promise(ok=>setTimeout(ok,ms)),fehlt=[];
 const probe=async(name,auf)=>{zu();try{await auf()}catch(e){fehlt.push(name+': '+e.message);return}await w(250);if(!document.querySelector('dialog[open]'))fehlt.push(name)};
 for(const id of['bCareer','bPlan','bRoute','bAccount','bSky','bProgress'])await probe(id,()=>document.getElementById(id).click());
 for(const n of[...document.querySelectorAll('#dZiele .tabs button')].map(b=>b.textContent))await probe('Fortschritt '+n,async()=>{document.getElementById('bProgress').click();await w(150);[...document.querySelectorAll('dialog[open] .tabs button')].find(b=>b.textContent===n).click()});
 for(const n of[...document.querySelectorAll('#dCareer .tabs button')].map(b=>b.textContent))await probe('Karriere '+n,async()=>{document.getElementById('bCareer').click();await w(100);[...document.querySelectorAll('#dCareer button')].find(b=>b.textContent===n).click()});
 await probe('Garage',()=>openGarage());await probe('Shop',()=>openGarage('Shop'));zu();return fehlt});

/* Malt die Bilder für den allerersten Start: start-quer.webp, start-hoch.webp (Standbild hinter dem Menü) und start-karte.webp (Karte der Inselrunde).
   Aufruf im Hauptordner: node werkzeug/start/bilder.mjs   Danach in startbild.js die Nummern hinter ?v= erhöhen und die ausgegebenen Werte bei VORGABE eintragen.
   Die App legt ihr Startbild selbst in der IndexedDB ab, es wird hier nur ausgelesen.
   Braucht Playwright mit Chromium. Liegt three@0.160.0 unter node_modules, kommt es von dort statt aus dem Netz. */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import{createRequire}from'node:module';
const{chromium}=createRequire(import.meta.url)('playwright'),ROOT=process.cwd(),TYP={'.js':'text/javascript','.html':'text/html; charset=utf-8','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':TYP[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);
await new Promise(ok=>srv.once('listening',ok));const url=`http://localhost:${srv.address().port}/`,lokal=path.join(ROOT,'node_modules/three/build/three.min.js');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const lauf=async(datei,width,height)=>{
 const c=await b.newContext({viewport:{width,height}});if(fs.existsSync(lokal))await c.route(/jsdelivr/,r=>r.fulfill({path:lokal,contentType:'text/javascript'}));
 const p=await c.newPage();await p.goto(url,{waitUntil:'commit'});
 const o=await p.evaluate(async()=>{
  const lies=()=>new Promise(ok=>{const q=indexedDB.open('inselrunde-start',1);q.onupgradeneeded=()=>q.result.createObjectStore('bild');q.onsuccess=()=>{const d=q.result,g=d.transaction('bild').objectStore('bild').get('');g.onsuccess=()=>{ok(g.result);d.close()}}});
  let r;while(!(r=await lies())?.foto)await new Promise(ok=>setTimeout(ok,500));
  const webp=async(q,w,h,k)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(q,0,0,w,h);return c.toDataURL('image/webp',k)};
  const f=await createImageBitmap(r.foto);return{foto:await webp(f,f.width,f.height,.7),karte:r.karte}});
 fs.writeFileSync(datei,Buffer.from(o.foto.split(',')[1],'base64'));
 if(datei==='start-quer.webp'){ // die Karte ohne Höhenprofil, das steht als Pfad in VORGABE
  await p.evaluate(k=>{document.body.innerHTML=`<svg id="k" width="640" height="352" viewBox="${k.view}" preserveAspectRatio="xMidYMid slice" style="position:fixed;left:0;top:0;z-index:9;background:#1c8c96">${k.map}</svg>`},o.karte);await p.waitForTimeout(1500);
  const png=(await p.locator('#k').screenshot()).toString('base64');
  const w=await p.evaluate(async s=>{const i=new Image;i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=640;c.height=352;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.8)},png);
  fs.writeFileSync('start-karte.webp',Buffer.from(w.split(',')[1],'base64'));console.log('VORGABE: len',o.karte.len,'\nprof',o.karte.prof.replace(/L[^L]+(?=L)/g,(m,i,s)=>(s.slice(0,i).match(/L/g)||[]).length%3?'':m))}
 await c.close()};
await Promise.all([lauf('start-quer.webp',1600,1000),lauf('start-hoch.webp',750,1500)]);
await b.close();srv.close();

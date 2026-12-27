/* Malt das Kartenbild der weiten Welt mit denselben Farben wie die App und schreibt welt-karte.webp.
   Aufruf im Hauptordner: node werkzeug/welt/karte.mjs   Danach in welt.js bei KARTE die Nummer hinter ?v= erhöhen.
   Braucht Playwright mit Chromium. Liegt three@0.160.0 unter node_modules, kommt es von dort statt aus dem Netz. */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import{createRequire}from'node:module';
const{chromium}=createRequire(import.meta.url)('playwright'),ROOT=process.cwd(),BREIT=2400,TEILE=4,TYP={'.js':'text/javascript','.html':'text/html; charset=utf-8'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TYP[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const seite=async()=>{const p=await b.newPage();await p.route(/three@/,r=>{const f=path.join(ROOT,'node_modules/three',r.request().url().split(/three@[^/]+\//)[1]);return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript'}):r.continue()});
 await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>self.__sim?.ride,{timeout:180000});await p.evaluate(()=>{self.__hold=1});return p};
// mehrere Seiten malen je einen Streifen, die erste setzt sie zusammen
const seiten=await Promise.all(Array.from({length:TEILE},seite));
const streifen=await Promise.all(seiten.map((p,i)=>p.evaluate(([w,i,n])=>{const k=WELT.KARTE,h=Math.round(w*(k.z1-k.z0)/(k.x1-k.x0)),a=Math.round(h*i/n),e=Math.round(h*(i+1)/n),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');__sim.malen(k,w,a,e,g);const o=document.createElement('canvas');o.width=w;o.height=e-a;o.getContext('2d').drawImage(c,0,-a);return[a,h,o.toDataURL()]},[BREIT,i,TEILE])));
const bild=await seiten[0].evaluate(async([w,l])=>{const c=document.createElement('canvas');c.width=w;c.height=l[0][1];const g=c.getContext('2d');for(const[a,,u]of l){const i=new Image();i.src=u;await i.decode();g.drawImage(i,0,a)}return c.toDataURL('image/webp',.82)},[BREIT,streifen]);
fs.writeFileSync('welt-karte.webp',Buffer.from(bild.split(',')[1],'base64'));console.log('welt-karte.webp',Math.round(fs.statSync('welt-karte.webp').size/1024)+' KB');await b.close();srv.close();

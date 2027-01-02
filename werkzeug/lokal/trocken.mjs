/* Trockenlauf des Fahrbenchmarks ohne Grafikkarte: node werkzeug/lokal/trocken.mjs <Spielordner> [Abschnitte] [Sekunden] [Stufe 0..4] [Ausgabe.json] [Zusatz der Adresse] [Handy: 1]
   Alles läuft echt, nur die Zeichenbefehle selbst führt niemand aus, und jedes Bild zählt als 1/60 s (HZ=120: als 1/120 s). So kommt dieselbe Fahrt heraus wie am PC.
   Brauchbar: was umspringt, was hochgeladen wird, Shader, Draw-Calls, Speicher, Rechenzeit im Verhältnis zweier Stände. Unbrauchbar: Bildrate, lange Bilder und GPU-Zeit in Millisekunden. */
import{createRequire}from'module';import http from'http';import fs from'fs';import path from'path';
const{chromium}=createRequire(import.meta.url)('playwright');
const[DIR,WAS='alle',SEK='45',STUFE='4',AUS='',MEHR='',HANDY='']=process.argv.slice(2),HIER=path.dirname(new URL(import.meta.url).pathname),HZ=+process.env.HZ||60,SKRIPT=process.env.MESSUNG||path.join(HIER,'messung.js');
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
let fertig;const ergebnis=new Promise(ok=>fertig=ok);
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
 if(u==='/__mess/ergebnis'){let t='';q.on('data',d=>t+=d).on('end',()=>{r.writeHead(204).end();fertig(t)});return}
 const f=u==='/__mess/messung.js'?SKRIPT:path.join(DIR,u.replace(/\/$/,'/index.html'));if(!fs.existsSync(f)){r.writeHead(404).end();return}
 let b=fs.readFileSync(f);if(f===path.join(DIR,'index.html'))b=Buffer.from(b.toString().replace('<head>','<head><script>self.MESS_STAND="Trockenlauf"</script><script src="/__mess/messung.js"></script>'));
 r.writeHead(200,{'content-type':TYP[path.extname(f)]||'application/octet-stream','last-modified':fs.statSync(f).mtime.toUTCString()}).end(b)}).listen(0);
await new Promise(ok=>srv.on('listening',ok));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--max-old-space-size=4096']}),c=await b.newContext(HANDY?{viewport:{width:390,height:743},deviceScaleFactor:1,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
await c.route(u=>u.hostname!=='localhost',r=>r.abort());const p=await c.newPage();
p.on('pageerror',e=>console.log('FEHLER',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/ERR_FAILED|404|GL Driver|swiftshader/i.test(m.text()))console.log('konsole:',m.text().slice(0,500))});
await p.addInitScript(hz=>{
 localStorage.inselrunde??=JSON.stringify({himmel:2,zeit:'tag',wetter:'heiter',watt:200,events:false,powerups:false,ton:false,sprints:false});
 /* Uhr der Bilder: gleichmäßig, egal wie lange ein Bild hier wirklich braucht */
 let t=performance.now(),l=[],nr=0;const k=new MessageChannel();k.port1.onmessage=()=>{const a=l;l=[];t+=1000/hz;self.__bilder=(self.__bilder||0)+1;for(const[,f]of a)try{f(t)}catch(e){console.error(e)}};
 self.requestAnimationFrame=f=>{l.push([++nr,f]);if(l.length===1)k.port2.postMessage(0);return nr};self.cancelAnimationFrame=n=>{l=l.filter(x=>x[0]!==n)};
 const G=WebGL2RenderingContext.prototype;self.__zeichnen=0;for(const n of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const alt=G[n];G[n]=function(...a){self.__zeichnen++;if(self.__echt)alt.apply(this,a)}}},HZ);
if(process.env.DIAG)await p.addInitScript({path:process.env.DIAGSKRIPT});
await p.goto(`http://localhost:${srv.address().port}/?fahrt=${WAS}&sek=${SEK}&stufe=${STUFE}${MEHR}`);
if(process.env.LAUT)setInterval(()=>p.evaluate(()=>[self.__fahrtStand?.(),self.__bilder,document.body.className,__sim?.jobs]).then(x=>console.log(Math.round((Date.now()-t0)/1000)+' s',JSON.stringify(x)),e=>console.log(e.message.slice(0,200))),10000).unref();
const t0=Date.now(),roh=await Promise.race([ergebnis,new Promise(ok=>setTimeout(ok,+process.env.FRIST||1500e3))]);
if(!roh){console.log('Zeit abgelaufen',await p.evaluate(()=>document.body.innerText.slice(0,500)));process.exitCode=1}
else{const[t,d]=roh.split('\n=====DATEN=====\n');console.log(t);if(AUS)fs.writeFileSync(AUS,d);console.log('Dauer',Math.round((Date.now()-t0)/1000),'s')}
if(process.env.DIAG)fs.writeFileSync(process.env.DIAG,JSON.stringify(await p.evaluate(()=>self.__diag?.())));
await b.close();srv.close();process.exit();

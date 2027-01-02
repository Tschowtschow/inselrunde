/* Ladezeit: was beim Start übertragen wird und wie lange es dauert, gegen das Original, wenn VERGLEICH=<Ordner> gesetzt ist.
   Der eigene Server liefert wie GitHub Pages gzip, max-age=600 und Last-Modified (aber HTTP/1.1 statt HTTP/2). Netz gedrosselt auf 10 Mbit/s und 100 ms.
   Geprüft: keine Skriptfehler, jede Datei beim ersten Start nur einmal, beim zweiten Start aus dem Zwischenspeicher, übertragene Menge bis zum Losfahren unter der Obergrenze,
   und nur three.min.js und die Spielskripte mit ?v= (bei einer neuen Version wird nichts Altes weiterbenutzt).
   Die Zeiten werden nur berichtet: Ohne Grafikkarte sagen Geländebau und Shader nichts über ein Gerät aus.
   NETZ=0 ohne Drosselung, DATEIEN=1 Tabelle je Datei. ORDNER=… */
import http from'http';import fs from'fs';import path from'path';import zlib from'zlib';
import{ORDNER,oeffne,pruefe,ende,hinweis}from'./hilfe.mjs';
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'},E=process.env;
const server=async ordner=>{const log=[],srv=http.createServer((q,r)=>{const u=q.url.split('?')[0].replace(/\/$/,'/index.html'),f=path.resolve(ordner,'.'+decodeURIComponent(u));
  if(!f.startsWith(ordner+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  const zeit=fs.statSync(f).mtime.toUTCString(),h={'content-type':TYP[path.extname(f)]||'text/plain','cache-control':'max-age=600','last-modified':zeit},roh=fs.readFileSync(f),gz=/\.(html|js)$/.test(f)?zlib.gzipSync(roh,{level:6}):null;
  if(q.headers['if-modified-since']===zeit){log.push({u:q.url,roh:0,gz:0,status:304});r.writeHead(304,h);return r.end()}
  const kopf=q.method==='HEAD';log.push({u:q.url,roh:kopf?0:roh.length,gz:kopf?0:(gz||roh).length,status:200,methode:q.method});if(gz)h['content-encoding']='gzip';h['content-length']=(gz||roh).length;r.writeHead(200,h);r.end(q.method==='HEAD'?undefined:gz||roh)}).listen(0);
 await new Promise(o=>srv.on('listening',o));return{url:`http://localhost:${srv.address().port}/`,log,zu:()=>srv.close()}};
const miss=async ordner=>{const srv=await server(ordner),b=await oeffne(),c=await b.newContext({viewport:{width:960,height:540}});
 const fehler=[],aus=[];
 try{for(const lauf of['erster','zweiter']){const p=await c.newPage();p.on('pageerror',e=>fehler.push(e.message));
   await p.addInitScript(()=>{localStorage.inselrunde??=JSON.stringify({himmel:2,zeit:'tag',wetter:'heiter',watt:214,events:false,powerups:false,ton:false,sprints:false});
    localStorage['rennrad-geraet']??=JSON.stringify({v:3,q:9,ruhig30:0,karte:'test',wahl:{detail:2,weite:3,schaerfe:3,takt:1,anzeige:false}});
    const t=self.__t={};new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')t.bild=e.startTime}).observe({type:'paint',buffered:true});
    document.addEventListener('DOMContentLoaded',()=>t.dom=performance.now());
    const i=setInterval(()=>{const g=document.getElementById('sGo');if(self.__sim&&g&&!g.disabled){t.bedienbar=performance.now();clearInterval(i)}},20)});
   /* Fremde Adressen sperrt der Browser selbst: c.route schaltete den Zwischenspeicher ab, um den es hier geht */
   const cdp=await c.newCDPSession(p);await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['https://*','wss://*','ws://*']});
   if(E.NETZ!=='0')await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:1250000,uploadThroughput:625000});
   const vor=srv.log.length;await p.goto(srv.url,{timeout:240000});await p.waitForFunction(()=>self.__t.bedienbar,null,{timeout:240000,polling:200});
   const klick=srv.log.length,t=await p.evaluate(async()=>{const t=self.__t,a=performance.now();document.getElementById('sGo').click();await new Promise(o=>requestAnimationFrame(()=>requestAnimationFrame(o)));
     const s=performance.getEntriesByType('script'),r=performance.getEntriesByType('resource');
     return{...t,fahrt:performance.now()-a,...leistung.teile,skripte:r.filter(e=>e.initiatorType==='script').reduce((m,e)=>Math.max(m,e.responseEnd),0),blockierend:[...document.querySelectorAll('script[src]')].filter(e=>!e.async&&!e.defer).length,lang:performance.getEntriesByType('longtask')?.length}});
   /* Wer sofort losfährt, holt in der Ladeansicht die zweite Welle der Stadt (v3-hafen.js). Abwarten, bis nichts mehr kommt, sonst fehlt sie dem zweiten Start im Zwischenspeicher */
   let n=-1;for(let i=0;i<30&&n!==srv.log.length;i++){n=srv.log.length;await new Promise(o=>setTimeout(o,4000))}
   aus.push({lauf,t,anfragen:srv.log.slice(vor,klick),danach:srv.log.slice(klick)});await p.close()}
 }finally{await b.close();srv.zu()}return{aus,fehler}};
const summe=l=>({anfragen:l.length,roh:l.reduce((a,x)=>a+x.roh,0),gz:l.reduce((a,x)=>a+x.gz,0)});
const zeige=(name,m)=>{for(const{lauf,t,anfragen,danach}of m.aus){const s=summe(anfragen),z=v=>v===undefined?'–':(v/1000).toFixed(1)+' s';
  console.log(`${name} ${lauf} Start: ${s.anfragen} Anfragen, ${(s.roh/1e6).toFixed(2)} MB roh, ${(s.gz/1e6).toFixed(2)} MB übertragen bis zum Losfahren, danach ${(summe(danach).gz/1e6).toFixed(2)} MB | Startbild ${z(t.bild)}, DOM ${z(t.dom)}, bedienbar ${z(t.bedienbar)}, Klick bis Bild ${z(t.fahrt)} | Laden ${z(t.laden)}, Bauen ${z(t.bauen)}, Grafik ${z(t.grafik)} | ${t.blockierend} blockierende Skripte`)}};
const neu=await miss(ORDNER);zeige('neu',neu);
if(E.VERGLEICH){const alt=await miss(path.resolve(E.VERGLEICH));zeige('Vergleich',alt)}
if(E.DATEIEN){const l=neu.aus[0].anfragen.slice().sort((a,b)=>b.gz-a.gz);for(const x of l)hinweis(x.u.padEnd(60),String(x.roh).padStart(8),String(x.gz).padStart(8))}
const eins=neu.aus[0].anfragen,zwei=[...neu.aus[1].anfragen,...neu.aus[1].danach],namen=eins.filter(x=>x.status===200&&x.methode!=='HEAD').map(x=>x.u),doppelt=namen.filter((n,i)=>namen.indexOf(n)!==i);
pruefe('keine Skriptfehler',!neu.fehler.length,neu.fehler.slice(0,3).join(' | '));
pruefe('jede Datei beim ersten Start nur einmal',!doppelt.length,doppelt.join(' '));
pruefe('erster Start überträgt bis zum Losfahren höchstens 4 MB',summe(eins).gz<4e6,(summe(eins).gz/1e6).toFixed(2)+' MB');
pruefe('zweiter Start kommt aus dem Zwischenspeicher',summe(zwei).gz<.1*summe(eins).gz,`${zwei.length} Anfragen, ${summe(zwei).gz} Byte: ${zwei.map(x=>x.u.split('?')[0]).join(' ')}`.slice(0,300));
const html=fs.readFileSync(path.join(ORDNER,'index.html'),'utf8'),ohneV=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(u=>!u.includes('?v='));
pruefe('jedes Skript hat ?v=',!ohneV.length,ohneV.join(' '));
ende();

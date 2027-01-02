/* Gemeinsames für alle Tests: Spielordner ausliefern, Spiel im Browser starten, prüfen und zählen.
     import{starte,pruefe,ende}from'./hilfe.mjs';
     const s=await starte();await s.p.evaluate(()=>__sim.ride.v);pruefe('Name','ist'==='soll','Hinweis');await s.zu();ende();
   ORDNER=… prüft einen anderen Spielordner. Fremde Adressen sind immer gesperrt: kein Test erreicht das veröffentlichte Spiel, Strava oder andere Spieler. */
import{createRequire}from'module';import http from'http';import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const{chromium}=createRequire(import.meta.url)('playwright');
export const ORDNER=path.resolve(process.env.ORDNER||fileURLToPath(new URL('..',import.meta.url)));
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.bin':'application/octet-stream','.woff2':'font/woff2'};
export const server=async(ordner=ORDNER)=>{const srv=http.createServer((q,r)=>{const f=path.resolve(ordner,'.'+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(ordner+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYP[path.extname(f)]||'text/plain','last-modified':fs.statSync(f).mtime.toUTCString()});q.method==='HEAD'?r.end():fs.createReadStream(f).pipe(r)}).listen(0);
 await new Promise(o=>srv.on('listening',o));return{url:`http://localhost:${srv.address().port}/`,zu:()=>srv.close()}};
export const oeffne=()=>chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--expose-gc','--enable-precise-memory-info','--disable-features=WebRtcHideLocalIpsWithMdns']});
/* stufe 0 bis 4: Grafikstufe. speicher: Inhalt von localStorage vor dem ersten Start. davor: Funktion, die vor allen Skripten der Seite läuft, arg ihr Argument.
   spiel: Einstellungen in localStorage.inselrunde. ansicht: Playwright-Kontext, z. B. {viewport:{width:390,height:844},isMobile:true,hasTouch:true}. reise: mit Ladeansicht nach einem Ortswechsel. b, srv: vorhandener Browser und Server für mehrere Sitzungen */
export const starte=async({ordner,stufe=0,spiel={},speicher={},davor,arg,ansicht={viewport:{width:960,height:540}},saat=12345,warte=true,reise=false,b,srv}={})=>{
 const eigenB=!b,eigenS=!srv;srv??=await server(ordner);b??=await oeffne();
 const c=await b.newContext(ansicht);await c.route(u=>u.hostname!=='localhost',r=>r.abort());
 const fehler=[],p=await c.newPage();p.on('pageerror',e=>fehler.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|404/.test(m.text()))fehler.push(m.text().slice(0,400))});
 if(!reise)await p.addInitScript(()=>{self.LADEANSICHT=false}); // die meisten Tests treiben das Spiel selbst an, die Ladeansicht prüft ortswechsel.mjs
 await p.addInitScript(({stufe,spiel,speicher,saat})=>{if(saat){let z=saat;Math.random=()=>{z=z*16807%2147483647;return z/2147483647}}
  if(sessionStorage.__da)return;sessionStorage.__da=1;for(const k in speicher)localStorage[k]=speicher[k];
  localStorage.inselrunde??=JSON.stringify({himmel:2,zeit:'tag',wetter:'heiter',watt:214,events:false,powerups:false,ton:false,sprints:false,...spiel});
  localStorage['rennrad-geraet']??=JSON.stringify({v:3,q:9,ruhig30:0,karte:'test',wahl:{detail:stufe,weite:[0,2,3,4,4][stufe],schaerfe:stufe?3:0,takt:1,anzeige:false}})},{stufe,spiel,speicher,saat});
 if(davor)await p.addInitScript(davor,arg);
 const zu=async()=>{await c.close();if(eigenB)await b.close();if(eigenS)srv.zu()},bereit=()=>p.waitForFunction(()=>self.__sim&&!document.getElementById('sGo').disabled&&!document.getElementById('lade')?.offsetParent,null,{timeout:240000,polling:300});
 try{await p.goto(srv.url);if(warte)await bereit()}catch(e){await zu();throw e}
 return{p,c,b,srv,fehler,bereit,zu}};
let gut=0,schlecht=0;
export const pruefe=(name,ok,hinweis='')=>{ok?gut++:schlecht++;console.log((ok?'OK      ':'FEHLER  ')+name+(hinweis!==''?`  (${hinweis})`:''));return!!ok};
export const hinweis=(...a)=>console.log('        ',...a);
export const ende=()=>{console.log(`${gut} bestanden, ${schlecht} fehlgeschlagen`);process.exitCode=schlecht?1:0};

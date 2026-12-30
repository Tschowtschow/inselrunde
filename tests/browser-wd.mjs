/* Kleiner WebDriver-Helfer für Firefox und WebKitGTK, nur mit Node-Bordmitteln. Selbst kein Test (Ende 0 ohne Ausgabe), siehe browser-engines.mjs.
   Pfade über Umgebungsvariablen: FIREFOX, GECKODRIVER, WEBKIT_DRIVER, WEBKIT_BROWSER, XVFB, ORDNER.
   Nichts geht nach außen: Aller Verkehr außer localhost läuft in einen eigenen Sperr-Proxy, der nur mitschreibt und abweist. */
import http from'http';import net from'net';import fs from'fs';import os from'os';import path from'path';import zlib from'zlib';import{spawn}from'child_process';import{fileURLToPath}from'url';
const E=process.env,ORDNER=path.resolve(E.ORDNER||fileURLToPath(new URL('..',import.meta.url)));
const im=p=>(E.PATH||'').split(':').map(d=>path.join(d,p)).find(f=>fs.existsSync(f));
const erst=(...l)=>l.find(f=>f&&fs.existsSync(f));
export const PFADE={
 firefox:{bin:erst(E.FIREFOX,'/home/user/browser/ff/bin/firefox',im('firefox')),driver:erst(E.GECKODRIVER,'/home/user/browser/ff/bin/geckodriver',im('geckodriver')),xvfb:erst(E.XVFB,im('Xvfb'))},
 webkit:{bin:erst(E.WEBKIT_BROWSER,'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'),driver:erst(E.WEBKIT_DRIVER,im('WebKitWebDriver')),xvfb:erst(E.XVFB,im('Xvfb'))}};
export const fehlt=n=>Object.entries(PFADE[n]).filter(([,v])=>!v).map(([k])=>k);
const lauscht=s=>new Promise(o=>s.listen(0,'127.0.0.1',()=>o(s.address().port)));
const freierPort=async()=>{const s=net.createServer(),p=await lauscht(s);await new Promise(o=>s.close(o));return p};
const warte=ms=>new Promise(o=>setTimeout(o,ms));
/* Läuft vor allen Skripten der Seite */
const vorab=(spiel,stufe)=>`<script>(()=>{const f=self.__fehler=[];addEventListener('error',e=>f.push('Fehler: '+(e.message||e.target?.src||e.target?.href)),true);addEventListener('unhandledrejection',e=>f.push('Versprechen: '+(e.reason?.message||e.reason)));
for(const n of['error','warn']){const a=console[n].bind(console);console[n]=(...x)=>{(n==='error'||/shader|webgl/i.test(String(x[0])))&&f.push(n+': '+x.map(q=>q?.message||String(q)).join(' ').slice(0,300));a(...x)}}
localStorage.inselrunde??=JSON.stringify(${JSON.stringify({himmel:2,zeit:'tag',wetter:'heiter',watt:214,events:false,powerups:false,ton:false,sprints:false,...spiel})});
localStorage['rennrad-geraet']??=JSON.stringify({v:3,q:9,ruhig30:0,karte:'test',wahl:{detail:${stufe},weite:${[0,2,3,4,4][stufe]},schaerfe:${stufe?3:0},takt:1,anzeige:false}})})()</script>`;
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2'};
export async function start(name,{spiel={},stufe=0,breite=960,hoehe=600}={}){
 const gesperrt=[],nein=(q,r)=>{gesperrt.push(q.url);r.writeHead(403);r.end()},sperre=http.createServer(nein);sperre.on('connect',(q,s)=>{gesperrt.push(q.url);s.on('error',()=>{});s.end('HTTP/1.1 403 Forbidden\r\n\r\n')});
 const sp=await lauscht(sperre),proxy=`127.0.0.1:${sp}`;
 const seite=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.resolve(ORDNER,'.'+u.replace(/\/$/,'/index.html'));
  if(!f.startsWith(ORDNER+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYP[path.extname(f)]||'text/plain','last-modified':fs.statSync(f).mtime.toUTCString()});if(q.method==='HEAD')return r.end();
  if(!f.endsWith('index.html'))return fs.createReadStream(f).pipe(r);
  r.end(fs.readFileSync(f,'utf8').replace('<meta charset="utf-8">',m=>m+vorab(spiel,stufe)).replace('R.debug.checkShaderErrors=false','R.debug.checkShaderErrors=true'))});
 await new Promise(o=>seite.listen(0,o));
 const kinder=[],tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ir-'+name+'-'));
 const env={...E,HOME:tmp,http_proxy:'http://'+proxy,https_proxy:'http://'+proxy,HTTP_PROXY:'http://'+proxy,HTTPS_PROXY:'http://'+proxy,no_proxy:'localhost,127.0.0.1',NO_PROXY:'localhost,127.0.0.1',LIBGL_ALWAYS_SOFTWARE:'1',XDG_RUNTIME_DIR:tmp,TMPDIR:tmp};delete env.ALL_PROXY;delete env.all_proxy;
 const ab=()=>{for(const k of kinder)try{process.kill(-k.pid,'SIGKILL')}catch{}};process.once('exit',ab);for(const n of['SIGINT','SIGTERM'])process.once(n,()=>process.exit(1));
 const los=(cmd,args,opt={})=>{const k=spawn(cmd,args,{env,stdio:'ignore',detached:true,...opt});kinder.push(k);return k};
 const port=await freierPort();let sid,dienst=`http://127.0.0.1:${port}`;
 const zu=async()=>{try{if(sid)await ruf('DELETE',`/session/${sid}`)}catch{}for(const k of kinder)try{process.kill(-k.pid,'SIGKILL')}catch{}seite.closeAllConnections();seite.close();sperre.closeAllConnections();sperre.close();await warte(300);try{fs.rmSync(tmp,{recursive:true,force:true})}catch{}};
 const ruf=(m,u,b)=>new Promise((o,n)=>{const d=b&&JSON.stringify(b),q=http.request(dienst+u,{method:m,headers:{'content-type':'application/json',...(d?{'content-length':Buffer.byteLength(d)}:{})},timeout:150000},r=>{let t='';r.setEncoding('utf8');r.on('data',c=>t+=c);r.on('end',()=>{try{const v=JSON.parse(t).value;v?.error?n(new Error(v.error+': '+v.message)):o(v)}catch(e){n(e)}})});q.on('error',n);q.on('timeout',()=>q.destroy(new Error('Zeitlimit WebDriver '+u)));q.end(d)});
 try{
  let caps;
  /* Beide brauchen eine Anzeige: Firefox bekommt kopflos ohne sie kein WebGL */
  if(PFADE[name].xvfb||PFADE.webkit.xvfb){const x=spawn(PFADE.webkit.xvfb,['-displayfd','3','-screen','0',`${breite+200}x${hoehe+200}x24`,'-nolisten','tcp'],{stdio:['ignore','ignore','ignore','pipe'],detached:true});kinder.push(x);
   env.DISPLAY=await new Promise((o,n)=>{x.stdio[3].once('data',d=>o(':'+String(d).trim()));setTimeout(()=>n(new Error('Xvfb startet nicht')),8000).unref()})}
  if(name==='firefox'){los(PFADE.firefox.driver,['--port',String(port)]);
   const host='127.0.0.1';caps={'moz:firefoxOptions':{binary:PFADE.firefox.bin,args:['-headless',`--width=${breite}`,`--height=${hoehe}`],prefs:{'webgl.force-enabled':true,'media.peerconnection.enabled':false,
    'network.proxy.type':1,'network.proxy.http':host,'network.proxy.http_port':sp,'network.proxy.ssl':host,'network.proxy.ssl_port':sp,'network.proxy.no_proxies_on':'localhost, 127.0.0.1','network.proxy.failover_direct':false,'network.dns.disablePrefetch':true,'network.prefetch-next':false}}}}
  else{
   los(PFADE.webkit.driver,[`--port=${port}`]);
   caps={'webkitgtk:browserOptions':{binary:PFADE.webkit.bin,args:['--automation']},proxy:{proxyType:'manual',httpProxy:proxy,sslProxy:proxy,noProxy:['localhost','127.0.0.1']}}}
  for(let i=0;;i++){try{await ruf('GET','/status');break}catch(e){if(i>60)throw e;await warte(200)}}
  sid=(await ruf('POST','/session',{capabilities:{alwaysMatch:caps}})).sessionId;
  const S=`/session/${sid}`;await ruf('POST',S+'/timeouts',{script:120000,pageLoad:120000});
  await ruf('POST',S+'/window/rect',{width:breite,height:hoehe}).catch(()=>{});
  const js=(f,...args)=>ruf('POST',S+'/execute/sync',{script:`return(${f}).apply(null,arguments)`,args});
  const bis=async(f,ms=90000,...a)=>{const t=Date.now();for(;;){const v=await js(f,...a).catch(()=>null);if(v)return v;if(Date.now()-t>ms)return null;await warte(300)}};
  const url=`http://localhost:${seite.address().port}/`;
  const bereit=()=>bis(()=>!!(self.__sim&&!document.getElementById('sGo').disabled&&!document.getElementById('lade')?.offsetParent),150000);
  const element=async css=>Object.values(await ruf('POST',S+'/element',{using:'css selector',value:css}))[0];
  return{name,url,js,bis,bereit,warte,gesperrt,ruf,S,zu,
   oeffne:()=>ruf('POST',S+'/url',{url}),neu:()=>ruf('POST',S+'/refresh',{}),
   klick:async css=>ruf('POST',`${S}/element/${await element(css)}/click`,{}),
   /* Maustaste ms lang auf der Mitte des Elements halten */
   druecke:async(css,ms)=>{const q=await js(z=>{const r=document.querySelector(z).getBoundingClientRect();return{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}},css);
    await ruf('POST',S+'/actions',{actions:[{type:'pointer',id:'m',parameters:{pointerType:'mouse'},actions:[{type:'pointerMove',origin:'viewport',x:q.x,y:q.y},{type:'pointerDown',button:0},{type:'pause',duration:ms},{type:'pointerUp',button:0}]}]})},
   taste:async k=>ruf('POST',S+'/actions',{actions:[{type:'key',id:'k',actions:[{type:'keyDown',value:k},{type:'keyUp',value:k}]}]}),
   bild:async()=>Buffer.from(await ruf('GET',S+'/screenshot'),'base64')}
 }catch(e){await zu();throw e}
}
/* Anteil nicht schwarzer Punkte und Zahl verschiedener Farben eines PNG (8 Bit, ohne Zeilensprung) */
export function helligkeit(png){let p=8,w,h,k;const d=[];while(p<png.length){const n=png.readUInt32BE(p),t=png.toString('latin1',p+4,p+8),b=png.subarray(p+8,p+8+n);if(t==='IHDR'){w=b.readUInt32BE(0);h=b.readUInt32BE(4);k=b[9]===6?4:3}if(t==='IDAT')d.push(b);p+=n+12}
 const r=zlib.inflateSync(Buffer.concat(d)),z=w*k,a=Buffer.alloc(z*h);for(let y=0;y<h;y++){const f=r[y*(z+1)];for(let x=0;x<z;x++){const l=x<k?0:a[y*z+x-k],o=y?a[(y-1)*z+x]:0,lo=x<k||!y?0:a[(y-1)*z+x-k];let v=r[y*(z+1)+1+x];
   if(f===1)v+=l;else if(f===2)v+=o;else if(f===3)v+=l+o>>1;else if(f===4){const q=l+o-lo,pa=Math.abs(q-l),pb=Math.abs(q-o),pc=Math.abs(q-lo);v+=pa<=pb&&pa<=pc?l:pb<=pc?o:lo}a[y*z+x]=v}}
 let hell=0,n=0;const farben=new Set();for(let i=0;i<a.length;i+=k*7){n++;if(a[i]+a[i+1]+a[i+2]>45)hell++;farben.add((a[i]>>4)<<8|(a[i+1]>>4)<<4|a[i+2]>>4)}return{hell:hell/n,farben:farben.size,w,h}}

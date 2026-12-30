/* Rein lokale Umgebung für die Mehrspielertests (selbst kein Test).
   - Alle WebSockets der Seite (die öffentlichen Nostr-Relays aus trystero.js) landen per Playwright-Umleitung in einem kleinen Relay in diesem Prozess. Nichts verlässt den Rechner.
   - RTCPeerConnection bekommt eine leere Liste von iceServers (kein STUN), Chromium kann außer localhost keinen Namen auflösen.
   Die Verbindung zwischen den Browserkontexten selbst ist echtes WebRTC über die lokalen Adressen. */
import{createRequire}from'module';
import{starte}from'./hilfe.mjs';
const{chromium}=createRequire(import.meta.url)('playwright');
export const relay={subs:new Set(),ereignisse:0,sockets:0,urls:new Set(),aus:false}; // aus: Relay nimmt nichts an
const passt=(f,e)=>(!f.kinds||f.kinds.includes(e.kind))&&(!f['#x']||e.tags.some(t=>t[0]==='x'&&f['#x'].includes(t[1])));
const vermittle=ws=>{relay.sockets++;relay.urls.add(ws.url());const meine=new Set();
 ws.onMessage(t=>{let m;try{m=JSON.parse(t)}catch{return}if(relay.aus)return;
  if(m[0]==='REQ'){const s={ws,id:m[1],filter:m.slice(2)};for(const o of meine)if(o.id===s.id){meine.delete(o);relay.subs.delete(o)}meine.add(s);relay.subs.add(s);ws.send(JSON.stringify(['EOSE',s.id]))}
  else if(m[0]==='CLOSE'){for(const o of meine)if(o.id===m[1]){meine.delete(o);relay.subs.delete(o)}}
  else if(m[0]==='EVENT'){const e=m[1];relay.ereignisse++;ws.send(JSON.stringify(['OK',e.id,true,'']));for(const s of relay.subs)if(s.filter.some(f=>passt(f,e)))try{s.ws.send(JSON.stringify(['EVENT',s.id,e]))}catch{relay.subs.delete(s)}}});
 ws.onClose(()=>{for(const s of meine)relay.subs.delete(s)})};
export const browser=async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--expose-gc','--enable-precise-memory-info','--disable-features=WebRtcHideLocalIpsWithMdns','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 return{b,newContext:async o=>{const c=await b.newContext(o);await c.routeWebSocket(/.*/,vermittle);return c},close:()=>b.close()}};
export const CODE='ABCDEFGHJKMN';
/* „__1e999“ in einer Nachricht kommt beim Empfänger als Unendlich an: so baut nur ein veränderter Client, JSON.stringify selbst macht daraus null */
const davor=({name,code})=>{const J=JSON.stringify;JSON.stringify=(...a)=>{const t=J(...a);return t?.includes('__1e999')?t.replace(/"__1e999"/g,'1e999'):t};const P=self.RTCPeerConnection;self.__ice=[];self.RTCPeerConnection=class extends P{constructor(c={},...r){super({...c,iceServers:[]},...r);self.__ice.push(this)}};
 try{if(!sessionStorage.__mp){sessionStorage.__mp=1;localStorage['inselrunde-freunde']??=JSON.stringify({name});if(code)sessionStorage['inselrunde-gruppe']=code}}catch{}};
/* Ein Mitspieler: eigener Kontext mit Namen. code null: tritt noch keiner Gruppe bei. zeichnen false: R.render ausgesetzt (die CPU ist knapp) */
export const spieler=async(b,name,{code=CODE,ordner,zeichnen=false,spiel={}}={})=>{
 const s=await starte({b,ordner,spiel,davor,arg:{name,code},ansicht:{viewport:{width:480,height:320}},saat:1000+name.length*77+name.charCodeAt(0)});s.name=name;
 if(!zeichnen)await s.p.evaluate(()=>{self.__zeichne=__sim.R.render.bind(__sim.R);__sim.R.render=()=>{}});
 await s.p.waitForFunction(()=>!!__sim.friends,null,{timeout:30000});return s};
export const warte=(s,f,arg,ms=30000)=>s.p.waitForFunction(f,arg,{timeout:ms,polling:100}).then(()=>true,()=>false);
export const namen=s=>s.p.evaluate(()=>[...__sim.friends.mates.values()].map(f=>f.name).sort());
export const siehtN=(s,n,ms)=>warte(s,n=>[...__sim.friends.mates.values()].filter(f=>f.name).length===n,n,ms);
export const los=s=>s.p.evaluate(()=>document.getElementById('sGo').click());
export const pause=ms=>new Promise(o=>setTimeout(o,ms));
/* Ort gegen die Wahrheit: Anna schreibt ihren Weg mit, Ben, wo er Anna zeichnet. Verglichen wird längs der Fahrtrichtung zur selben Uhrzeit */
export const abweichung=async(von,bei,name,ms=5000)=>{await pause(1500);
 const[w,g]=await Promise.all([von.p.evaluate(ms=>new Promise(ok=>{const l=[],end=Date.now()+ms+600,q=()=>{const g=__sim.me.g;l.push([Date.now(),g.position.x,g.position.z,Math.sin(g.rotation.y),Math.cos(g.rotation.y),__sim.ride.v]);Date.now()<end?setTimeout(q,40):ok(l)};q()}),ms),
  bei.p.evaluate(([name,ms])=>new Promise(ok=>{const l=[],end=Date.now()+ms,q=()=>{const f=[...__sim.friends.mates.values()].find(f=>f.name===name);if(f?.r?.g.visible){const p=f.r.g.position;l.push([Date.now(),p.x,p.z,f.v])}Date.now()<end?setTimeout(q,100):ok(l)};setTimeout(q,300)}),[name,ms])]);
 const e=[];for(const[t,x,z]of g){const i=w.findIndex(q=>q[0]>=t);if(i<1)continue;const a=w[i-1],c=w[i],u=(t-a[0])/(c[0]-a[0]||1),m=k=>a[k]+(c[k]-a[k])*u;e.push((x-m(1))*m(3)+(z-m(2))*m(4))}
 const abs=e.map(Math.abs).sort((a,b)=>a-b),mittel=e.reduce((s,v)=>s+v,0)/e.length;return{n:e.length,mittel:+mittel.toFixed(2),p95:+(abs[abs.length*.95|0]??NaN).toFixed(2),max:+(abs.at(-1)??NaN).toFixed(2),v:+(w.at(-1)[5]*3.6).toFixed(1)}};

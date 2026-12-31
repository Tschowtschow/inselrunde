/* Strava-Vermittler (strava-relay/worker.js) ohne Netz: Strava ist durch eine Attrappe ersetzt. Geprüft: nur die eigene Seite kommt durch (Herkunft, CORS), Unbekanntes führt nirgends hin
   (keine offene Weiterleitung), das Client Secret verlässt den Vermittler nur in Richtung Strava, kaputte Anfragen enden mit einer Antwort statt mit einem Absturz.
   Bekannt und offen: Der Inhalt null (nur von der eigenen Seite aus möglich) wirft im Worker, statt 400 zu liefern.
   Nicht geprüft: das echte Strava und die Einstellungen des veröffentlichten Workers. */
import{pruefe,ende,ORDNER}from'./hilfe.mjs';import fs from'fs';
const w=(await import('data:text/javascript;base64,'+fs.readFileSync(ORDNER+'/strava-relay/worker.js').toString('base64'))).default;
const GEHEIM='nur-ein-testwert',APP='https://spiel.test',env={STRAVA_CLIENT_ID:'1',STRAVA_CLIENT_SECRET:GEHEIM,APP_ORIGIN:APP};
let raus=[];globalThis.fetch=async(url,init)=>{raus.push([String(url),String(init?.body??'')]);return new Response('{"ok":1}',{status:200,headers:{'Content-Type':'application/json','Set-Cookie':'x=1'}})};
const frage=async(pfad,o={},herkunft=APP)=>{raus=[];try{const r=await w.fetch(new Request('https://relay.test'+pfad,{...o,headers:{...(herkunft?{Origin:herkunft}:{}),...o.headers}}),env);return{s:r.status,t:await r.text(),h:r.headers}}catch(e){return{s:'Absturz',t:e.message,h:new Headers}}};
const post=(body,h={})=>({method:'POST',body,headers:{'Content-Type':'application/json',...h}});
for(const[name,h]of[['fremde Seite','https://boese.test'],['ohne Herkunft',null],['ähnlicher Name',APP+'.boese.test'],['null','null']]){const r=await frage('/token',post('{"code":"a"}'),h);pruefe('Abgewiesen: '+name,r.s===403&&!raus.length&&r.h.get('access-control-allow-origin')===APP,r.s)}
{const r=await frage('/token',post('{"code":"a","client_secret":"b","grant_type":"x","redirect_uri":"https://boese.test"}')),q=new URLSearchParams(raus[0]?.[1]);
 pruefe('Anmeldung geht nur an Strava, fremde Felder fallen weg',raus.length===1&&raus[0][0]==='https://www.strava.com/oauth/token'&&q.get('client_secret')===GEHEIM&&q.get('grant_type')==='authorization_code'&&!q.has('redirect_uri'));pruefe('Secret und Cookies kommen nicht zurück',!r.t.includes(GEHEIM)&&!r.h.has('set-cookie'))}
{const r=await frage('/config');pruefe('/config nennt nur die Client-ID',r.t==='{"client_id":"1"}')}
for(const p of['/https://boese.test/','//boese.test/x','/uploads/../oauth/token','/uploads/1/../../x','/uploads/abc','/uploads/1?x=https://boese.test','/athlete','/%2e%2e/token2']){await frage(p,{headers:{Authorization:'Bearer x'}});pruefe('Keine Weiterleitung: '+p,raus.every(([u])=>/^https:\/\/www\.strava\.com\/api\/v3\/uploads\/\d+$/.test(u)),raus[0]?.[0]||'nichts gesendet')}
for(const b of['','{','5','"x"','[]','{}']){const r=await frage('/token',post(b));pruefe('Kaputter Inhalt '+JSON.stringify(b)+' wird beantwortet',r.s===400&&!raus.length,r.s+' '+r.t.slice(0,80))}
{const r=await frage('/uploads',post(new Uint8Array(20*1024*1024+1)));pruefe('Zu große Fahrt abgelehnt',r.s===413&&!raus.length,r.s)}
ende();

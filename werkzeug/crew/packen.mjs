/* Verschlüsselt eine Crew-Figur für crew.js.
     CREW_PASSWORT=… node werkzeug/crew/packen.mjs <quelle.js> <platz a bis e> [Zielordner, sonst crew/]
   Die Quelle bleibt außerhalb des Repos. Das Passwort kommt nur über die Umgebung, damit es weder in Dateien noch in der Prozessliste steht.
   Bei jedem neuen Passwort alle Figuren neu packen und SALZ in crew.js ändern, danach dort stand erhöhen. */
import fs from'fs';import path from'path';import zlib from'zlib';import{webcrypto as W}from'crypto';import{fileURLToPath}from'url';
const HIER=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.resolve(HIER,'../..'),[quelle,platz,ziel=path.join(ROOT,'crew')]=process.argv.slice(2),pass=process.env.CREW_PASSWORT;
if(!quelle||!/^[a-e]$/.test(platz||'')||!pass){console.error('Aufruf: CREW_PASSWORT=… node werkzeug/crew/packen.mjs <quelle.js> <a bis e> [Zielordner]');process.exit(1)}
if(path.resolve(quelle).startsWith(ROOT+path.sep)){console.error('Die Quelle liegt im Repo. Bitte an einen Ort außerhalb legen.');process.exit(1)}
const code=fs.readFileSync(quelle,'utf8');new Function('api',code); // wirft bei Schreibfehlern
const js=fs.readFileSync(path.join(ROOT,'crew.js'),'utf8'),salz=Buffer.from(/SALZ='([^']+)'/.exec(js)[1],'base64'),runden=+/RUNDEN=(\d+)/.exec(js)[1];
const roh=await W.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']),key=await W.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salz,iterations:runden},roh,{name:'AES-GCM',length:256},false,['encrypt']);
const iv=W.getRandomValues(new Uint8Array(12)),ct=await W.subtle.encrypt({name:'AES-GCM',iv},key,zlib.deflateRawSync(code,{level:9}));
fs.mkdirSync(ziel,{recursive:true});fs.writeFileSync(path.join(ziel,platz+'.bin'),Buffer.concat([iv,Buffer.from(ct)]));console.log(platz+'.bin',12+ct.byteLength,'Byte');

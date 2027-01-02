/* Startet die Tests nacheinander oder nebeneinander und fasst zusammen. Ende 0 = alle bestanden.
     node tests/alle.mjs            alles (etwa 30 bis 45 Minuten)
     node tests/alle.mjs schnell    die wichtigsten (etwa 10 Minuten)
     node tests/alle.mjs trainer    nur Dateien, die so beginnen
   ZUGLEICH=3 legt fest, wie viele nebeneinander laufen. PROTOKOLL=ordner hebt die ganzen Ausgaben auf. */
import{spawn}from'child_process';import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const HIER=path.dirname(fileURLToPath(import.meta.url)),KEIN=/^(alle|hilfe|browser-wd|daten-hilfe|dauer-mess|mehrspieler-umgebung|trainer-hilfe)\.mjs$/,wahl=process.argv[2]||'';
const SCHNELL=['trainer','trainer-steuerung','daten-hin-und-zurueck','daten-beschaedigt','daten-speicher','spiel-ablauf','spiel-fenster','mehrspieler','browser-chromium','sicherheit-relay','ortswechsel'];
const l=fs.readdirSync(HIER).filter(n=>n.endsWith('.mjs')&&!KEIN.test(n)&&(wahl==='schnell'?SCHNELL.includes(n.slice(0,-4)):n.startsWith(wahl))).map(n=>[n,{}]);
/* alle elf Fenstergrößen in einem Lauf dauern zu lange */
const i=l.findIndex(([n])=>n==='ansicht.mjs');if(i>=0&&!process.env.GROESSEN)l.splice(i,1,...['1280x720,1366x768,1440x900,1920x1080','2560x1080,768x1024,1024x768,820x1180','320x568,390x844,844x390'].map(g=>['ansicht.mjs',{GROESSEN:g}]));
let schlecht=0;const PROT=process.env.PROTOKOLL;if(PROT)fs.mkdirSync(PROT,{recursive:true});
const lauf=([n,env],k)=>new Promise(ok=>{const t=Date.now(),p=spawn(process.execPath,[path.join(HIER,n)],{env:{...process.env,...env}});let aus='';p.stdout.on('data',d=>aus+=d);p.stderr.on('data',d=>aus+=d);
 const uhr=setTimeout(()=>{aus+='\nFEHLER  Zeitgrenze von 20 Minuten';p.kill()},12e5);
 p.on('close',c=>{clearTimeout(uhr);if(c)schlecht++;if(PROT)fs.writeFileSync(path.join(PROT,n.slice(0,-4)+'-'+k+'.txt'),aus);
  console.log(`${c?'FEHLER':'OK    '}  ${n}${env.GROESSEN?' '+env.GROESSEN:''}  ${Math.round((Date.now()-t)/1000)} s  ${aus.trim().split('\n').pop()}`);if(c)console.log(aus.split('\n').filter(z=>/^FEHLER|Error/.test(z)).slice(0,12).map(z=>'          '+z.slice(0,300)).join('\n'));ok()})});
let k=0;await Promise.all(Array.from({length:+process.env.ZUGLEICH||3},async()=>{while(k<l.length){const j=k++;await lauf(l[j],j)}}));
console.log(schlecht?`${schlecht} von ${l.length} Läufen fehlgeschlagen`:`Alle ${l.length} Läufe bestanden`);process.exitCode=schlecht?1:0;

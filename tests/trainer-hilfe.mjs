/* Gemeinsames der Trainer-Tests: Spiel mit Bluetooth-Nachbildung starten und bedienen. Kein eigener Test. */
import{fileURLToPath}from'url';
import{starte}from'./hilfe.mjs';
export const NACHBAU={path:fileURLToPath(new URL('bluetooth-nachbau.js',import.meta.url))};
export const warte=ms=>new Promise(o=>setTimeout(o,ms));
// Die Geräte der Tests. Dienste und Merkmale nach den Bluetooth-SIG-Nummern
export const ROLLE={name:'Test Rolle',services:{0x1826:[0x2AD2,0x2AD9,0x2ADA,0x2ACC],0x1818:[0x2A63]}};
export const WATT={name:'Test Wattmesser',services:{0x1818:[0x2A63]}};
export const PULS={name:'Test Gurt',services:{0x180D:[0x2A37]}};
export const RIDE={name:'Zwift Ride',services:{0xFC82:['00000002-19ca-4651-86e5-fa29dcdd09d1','00000003-19ca-4651-86e5-fa29dcdd09d1','00000004-19ca-4651-86e5-fa29dcdd09d1']}};
export const CSC={name:'Test Kadenz',services:{0x1816:[0x2A5B]}};
const NR={trainer:0,meter:1,hr:2,keys:3,keys2:4}, SUCHEN={keys:'Schaltcontroller verbinden'};
export async function spiel(geraete,opt={}){
  const s=await starte({davor:NACHBAU,ansicht:{viewport:{width:480,height:320}},...opt});const p=s.p;
  for(const g of geraete)await p.evaluate(g=>__bt.add(g),g);
  s.zeile=k=>p.evaluate(i=>{const e=document.querySelectorAll('#gear .dev')[i];return{state:e.dataset.state,text:e.querySelector('small').textContent,wert:e.querySelector('output').textContent,knoepfe:[...e.querySelectorAll('button')].map(b=>b.textContent)}},NR[k]);
  const knopfDa=(k,knopf)=>p.waitForFunction(([i,t])=>[...document.querySelectorAll('#gear .dev')[i].querySelectorAll('button')].some(b=>b.textContent===t),[NR[k],knopf],{timeout:15000,polling:50});
  s.klick=async(k,knopf)=>{await knopfDa(k,knopf);return p.evaluate(([i,t])=>{const b=[...document.querySelectorAll('#gear .dev')[i].querySelectorAll('button')].find(b=>b.textContent===t);b.click()},[NR[k],knopf])};
  /* Wartet, bis die Zeile des Geräts zum Muster passt, und gibt sie zurück. Kommt der Text nicht, prüft der Test danach den falschen und fällt durch */
  s.warteText=async(k,m,ms=8000)=>{await p.waitForFunction(([i,m])=>new RegExp(m).test(document.querySelectorAll('#gear .dev')[i].querySelector('small').textContent),[NR[k],m.source],{timeout:ms,polling:50}).catch(()=>{});return s.zeile(k)};
  s.warteAuf=(k,state,ms=15000)=>p.waitForFunction(([i,z])=>document.querySelectorAll('#gear .dev')[i].dataset.state===z,[NR[k],state],{timeout:ms,polling:100});
  s.verbinde=async(k,name,soll='on')=>{await p.evaluate(n=>__bt.choose=n,name);await s.klick(k,SUCHEN[k]||'Suchen');await s.warteAuf(k,soll)};
  s.sende=(name,char,data)=>p.evaluate(([n,c,d])=>__bt.get(n).emit(c,d),[name,char,data]);
  s.live=()=>p.evaluate(()=>({...__sim.live}));
  s.hud=()=>p.evaluate(()=>{__sim.tick(.4);const z=i=>document.getElementById(i);return{w:z('nW').textContent,cad:z('nC').textContent,hr:z('nH').textContent}});
  s.bild=(n=1,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__sim.tick(dt)},[n,dt]);
  s.writes=(ab=0)=>p.evaluate(a=>__bt.writes.filter(w=>w.char==='2ad9').slice(a).map(w=>({b:w.b,t:w.t,dev:w.dev})),ab);
  s.nachricht=()=>p.evaluate(()=>document.getElementById('msg').textContent);
  // Bildschleife anhalten und losfahren: ab hier rechnet nur noch s.bild()
  s.fahre=async()=>{await p.evaluate(()=>{self.__hold=true;document.getElementById('sGo').click()});await warte(150)};
  return s;
}
export const hex=b=>b.map(x=>x.toString(16).padStart(2,'0')).join(' ');

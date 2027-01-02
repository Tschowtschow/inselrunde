/* Ladeansicht nach einem Ortswechsel (ortswechsel.js): erscheint, Balken läuft nur vorwärts, Trainer und Aufzeichnung laufen darunter weiter, danach ist sie weg und die Umgebung fertig.
   Gezeichnet wird nicht wirklich, sonst dauert es ohne Grafikkarte Minuten. Nicht geprüft: Aussehen, Ladezeit auf echten Geräten.
   node tests/ortswechsel.mjs */
import{starte,pruefe,ende}from'./hilfe.mjs';
const s=await starte({reise:true,stufe:2,davor:()=>{const G=WebGL2RenderingContext.prototype;for(const n of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])G[n]=()=>{}}}),p=s.p;
const bis=f=>p.waitForFunction(f,null,{timeout:90000,polling:50});
await p.evaluate(()=>{const L=__sim.live;L.trainer={name:'Test'};let w=180;self.__uhr=setInterval(()=>{L.w=++w;L.at=performance.now();L.cad=85},250);document.getElementById('sGo').click()});
await bis(()=>!__sim.wechsel.an&&__sim.ride.t>6);
const v=await p.evaluate(()=>{const q=__sim,t=q.TOURS.find(t=>t.name==='Hirschrunde'),v={t:q.ride.t,real:q.ride.real,n:q.ride.log.length,uhr:performance.now()};q.cfg.tour=t.id;q.isle.use(t.id);q.ride.d=3300;q.gather();
 self.__b=[];self.__da=0;const f=()=>{const b=document.querySelector('#lade #ladeB');if(b){__da++;__b.push(+b.getAttribute('aria-valuenow'))}if(!self.__zu)requestAnimationFrame(f)};f();return v});
await bis(()=>__sim.wechsel.an);pruefe('Sprung zeigt die Ladeansicht',await p.evaluate(()=>!!document.getElementById('ladeB')?.closest('#lade.reise')));
await bis(()=>!__sim.wechsel.an);const n=await p.evaluate(()=>{const q=__sim;return{t:q.ride.t,real:q.ride.real,n:q.ride.log.length,uhr:performance.now(),d:q.ride.d,jobs:q.jobs,w:q.ride.log.slice(-3).map(z=>z[3]),b:__b,l:q.wechsel.letzter}});
const s_=(n.uhr-v.uhr)/1000;pruefe('endet von selbst, alle Schritte durchlaufen',n.l.phasen.length===5,JSON.stringify(n.l));
pruefe('Balken läuft nur vorwärts',n.b.length>3&&n.b.every((x,i)=>!i||x>=n.b[i-1]),n.b.filter((x,i)=>x!==n.b[i-1]).join(' '));
pruefe('Fahrzeit läuft weiter',n.t-v.t>s_*.5,`${(n.t-v.t).toFixed(1)} von ${s_.toFixed(1)} s`);pruefe('Trainerzeit läuft gleich weiter',Math.abs((n.real-v.real)-(n.t-v.t))<.2);
pruefe('Aufzeichnung geht weiter',n.n>=v.n+Math.floor(n.t-v.t)-1&&n.w.every(w=>w>180),`${n.n-v.n} neue Zeilen, zuletzt ${n.w} W`);pruefe('Fahrer rollt weiter',n.d>3301);
await p.waitForTimeout(900);pruefe('Ansicht ist aus dem Dokument',await p.evaluate(()=>{self.__zu=1;clearInterval(__uhr);return!document.getElementById('lade')}));
pruefe('keine Fehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));await s.zu();ende();

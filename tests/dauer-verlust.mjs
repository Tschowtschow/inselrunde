/* Grafikverlust (WEBGL_lose_context) sechsmal nacheinander: in der Fahrt, im Pausenmenü, in der Garage, auf der Startseite und während eine Landschaft entsteht.
   Geprüft: Kontext geht verloren und kommt wieder, keine Skriptfehler, das Bild ist nicht schwarz, die Fahrt hält an und lässt sich fortsetzen,
   in der Fahrt erscheint danach das Pausenmenü, und Heap, ArrayBuffer, Listener und Canvas wachsen nicht mit jedem Verlust.
   Nicht geprüft: ob das Bild Punkt für Punkt gleich ist (Fernbilder), echte Grafikkarte, Safari. ORDNER=… */
import{start,zeile,steigung}from'./dauer-mess.mjs';import{pruefe,ende,hinweis}from'./hilfe.mjs';
const s=await start(),{p}=s,L=[];
const verlust=()=>p.evaluate(async()=>{const q=__sim,c=q.R.domElement,x=q.R.getContext().getExtension('WEBGL_lose_context'),auf=n=>new Promise((ok,no)=>{c.addEventListener(n,()=>setTimeout(ok,50),{once:true});setTimeout(()=>no(Error('kein '+n)),60000)});
 const a=auf('webglcontextlost');x.loseContext();await a;const tot=q.R.getContext().isContextLost(),pause=document.getElementById('bPause').textContent==='Weiter',b=auf('webglcontextrestored');setTimeout(()=>x.restoreContext(),300);await b;await warte(2500);return{tot,pause}});
const bild=()=>p.evaluate(()=>{const q=__sim,g=q.R.getContext();q.R.render(q.S,q.C);q.R.render(q.S,q.C);const w=g.drawingBufferWidth,px=new Uint8Array(4*w),f=new Set;
 for(const y of[.15,.35,.5,.65,.85]){g.readPixels(0,g.drawingBufferHeight*y|0,w,1,g.RGBA,g.UNSIGNED_BYTE,px);for(let i=0;i<px.length;i+=16)f.add((px[i]>>4)+','+(px[i+1]>>4)+','+(px[i+2]>>4))}g.getError();return{farben:f.size,verloren:g.isContextLost()}});
const zu=()=>p.evaluate(async()=>{for(const d of[...document.querySelectorAll('dialog[open]')].reverse()){d.close();await warte(150)}});
const offen=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id).join());
const weiter=async()=>{await zu();return p.evaluate(async()=>{const b=document.getElementById('bPause');if(b.textContent==='Weiter')b.click();await warte();const d=__sim.ride.d;await fahre(90);return __sim.ride.d-d})};
const fall=async(name,vorher,fahrt)=>{await vorher();const v=await verlust(),menue=await offen(),b=await bild();
 pruefe(`${name}: Kontext war weg, Fahrt hielt an`,v.tot&&(v.pause||!fahrt));pruefe(`${name}: Bild wieder da`,!b.verloren&&b.farben>8,b.farben+' Farben');
 if(fahrt==='menue')pruefe(`${name}: Pausenmenü ist offen`,menue==='dMenu',menue||'kein Fenster');else hinweis(name+': offene Fenster',menue||'keine');
 if(fahrt){const m=await weiter();pruefe(`${name}: danach geht die Fahrt weiter`,m>5,Math.round(m)+' m')}else await zu();
 L.push(await s.messe());zeile(name,L.at(-1))};
try{
 await p.evaluate(async()=>{document.getElementById('sGo').click();await springe('Inselrunde',300)});
 await fall('in der Fahrt',async()=>{},'menue');
 await fall('im Pausenmenü',()=>p.evaluate(()=>document.getElementById('bPause').click()),'menue');
 await fall('in der Garage',()=>p.evaluate(()=>self.openGarage()),true);
 await fall('im Landschaftsaufbau',()=>p.evaluate(()=>{const q=__sim,t=q.TOURS.find(t=>t.name==='Mammutallee');q.cfg.tour=t.id;q.isle.use(t.id);q.ride.d=8500;q.gather();q.tick(1/30);}).then(async()=>hinweis('im Aufbau offene Bauschritte:',await p.evaluate(()=>__sim.jobs))),'menue');
 await fall('in der Fahrt, zweites Mal',async()=>{},'menue');
 await fall('auf der Startseite',()=>p.evaluate(async()=>{document.getElementById('bPause').click();await warte();document.getElementById('bEnd').click();for(let k=0;k<40&&document.getElementById('start').hidden;k++){dispatchEvent(new KeyboardEvent('keydown',{key:'x'}));await warte(50)}for(const d of document.querySelectorAll('dialog[open]'))d.close()}),false);
 /* Was beim ersten Besuch von Garage und neuer Landschaft entsteht, bleibt einmal. Ob jeder Verlust etwas liegen lässt, zeigen vier gleiche Fälle hintereinander */
 await p.evaluate(async()=>{document.getElementById('sGo').click();await springe('Inselrunde',300)});L.length=0;
 for(let i=1;i<=5;i++)await fall('Wiederholung '+i,async()=>{},'menue');
 const g=steigung(L);zeile('Steigung ab Wiederholung 2',g);
 for(const[k,max]of Object.entries({heap:6,puffer:8,listener:5,canvas:4,canvasMB:3,timeouts:2}))pruefe(`${k} wächst nicht mit den Verlusten`,g[k]<=max,`${g[k]} je Verlust, Grenze ${max}`);
}catch(e){pruefe('Lauf ohne Abbruch',false,e.message.split('\n')[0])}
pruefe('keine Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));await s.zu();ende();

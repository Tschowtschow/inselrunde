/* Langzeit, Bedienung: fünf gleiche Runden mit je 10× Pausenmenü und jedem Fenster, 10× Garage, 4× Fahrt starten und beenden,
   6 Grafikstufenwechseln und 2× Hintergrund und zurück. Also 50× Menüs und Garage, 20 Fahrten, 30 Stufenwechsel.
   Geprüft: keine Skriptfehler, und ab der zweiten Runde wächst nichts stetig (Heap, ArrayBuffer, Knoten, Listener, Objekte, Formen, Texturen, Programme, Timer, AudioNodes, Canvas).
   Heap, ArrayBuffer und Objekte füllen in den ersten Runden noch Vorräte (im Original genauso), daher dort weite Grenzen: kleine Lecks dieser drei fallen nicht auf.
   Nicht geprüft: echte Grafikkarte, Grafikspeicher in Byte, Safari, Bluetooth, Mitspieler. RUNDEN=…, ORDNER=… */
import{start,zeile,steigung}from'./dauer-mess.mjs';import{pruefe,ende,hinweis}from'./hilfe.mjs';
const RUNDEN=+(process.env.RUNDEN||5),s=await start({spiel:{ton:true}}),{p}=s,L=[];
try{
 await p.mouse.click(5,5); // gibt den Ton frei
 const runde=()=>p.evaluate(async()=>{const q=__sim,$=id=>document.getElementById(id),zu=()=>{for(const d of[...document.querySelectorAll('dialog[open]')].reverse())d.close()},fehlt=new Set;
  const klick=async id=>{const b=$(id);if(!b||b.hidden){fehlt.add(id);return}b.click();await warte()};
  /* Vier Fahrten: losfahren, ein Stück fahren, beenden, das Jubeln wegtippen */
  for(let i=0;i<4;i++){$('sGo').click();await warte();await fahre(450,1/15);$('bPause').click();await warte();await klick('bEnd');
   for(let k=0;k<40&&$('start').hidden;k++){dispatchEvent(new KeyboardEvent('keydown',{key:'x'}));dispatchEvent(new PointerEvent('pointerdown'));zu();await warte(50)}zu();await warte();if($('start').hidden)fehlt.add('Fahrtende führt nicht zur Startseite')}
  /* Startseite und Fahrt: jedes Fenster zehnmal auf und zu */
  for(let i=0;i<10;i++)for(const id of['bRoute','bPlan','bSky','bSetStart','bProgress','bCareer','bAccount','bFreunde','bGear','bTempo']){await klick(id);zu();await warte()}
  $('sGo').click();await warte();await fahre(90);
  for(let i=0;i<10;i++)for(const id of['bTrain','bJump','bSet','bWork','bSky2','bProgress2','bRoute2','bGarage']){$('bPause').click();await klick(id);await fahre(1);zu();await warte();zu();await warte();if($('bPause').textContent==='Weiter')$('bPause').click();await warte()}
  for(const v of[0,4,1,3,0,2]){if(leistung.waehle)leistung.waehle('detail',v);else fehlt.add('Stufenwechsel');await fahre(60)}
  for(let i=0;i<2;i++){verborgen(true);await warte(100);verborgen(false);await fahre(30);if($('bPause').textContent==='Weiter')$('bPause').click()}
  /* zurück zum Ausgangsbild, damit die Runden vergleichbar sind */
  $('bPause').click();await warte();await klick('bEnd');for(let k=0;k<40&&$('start').hidden;k++){dispatchEvent(new KeyboardEvent('keydown',{key:'x'}));zu();await warte(50)}zu();
  await springe('Inselrunde',300);return[...fehlt]});
 L.push(await s.messe());zeile('Start',L[0]);L.length=0;
 for(let i=1;i<=RUNDEN;i++){const t=Date.now(),f=await runde();L.push(await s.messe());zeile(`Runde ${i} (${Math.round((Date.now()-t)/1000)} s)`,L.at(-1));if(f.length)hinweis('nicht gefunden:',f.join(', '))}
 const g=steigung(L);zeile('Steigung ab Runde 2',g);
 for(const[k,max]of Object.entries({heap:5,puffer:6,knoten:40,listener:5,objekte:400,formen:40,texturen:3,programme:3,timeouts:2,intervalle:.5,audio:10,canvas:3,canvasMB:1}))pruefe(`${k} wächst nicht stetig`,g[k]<=max,`${g[k]} je Runde, Grenze ${max}`);
}catch(e){pruefe('Lauf ohne Abbruch',false,e.message.split('\n')[0])}
pruefe('keine Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));await s.zu();ende();

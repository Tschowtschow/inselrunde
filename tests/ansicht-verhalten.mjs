/* Bedienung über den Verlauf (Chromium): Drehen in Fahrt und Menü, Fenstergröße ändern, Karte springen im flachen Querformat, Tastatur und Fokus, langer Hintergrund ohne Sprung in der Strecke,
   WakeLock nach Tabwechsel, reduzierte Bewegung, eingebettet in einen Rahmen.
   Simuliert: Der Hintergrund hält requestAnimationFrame an und meldet document.hidden; der WakeLock ist eine Attrappe. Nicht geprüft: echte Geräte, Safe Areas, echtes Vollbild (das Spiel hat keinen Knopf dafür).
   node tests/ansicht-verhalten.mjs */
import{starte,pruefe,ende}from'./hilfe.mjs';
const warte=ms=>new Promise(o=>setTimeout(o,ms));
/* Läuft vor dem Spiel: Hintergrund und WakeLock zum Schalten */
const davor=()=>{let halt=[];const raf=requestAnimationFrame.bind(window);self.requestAnimationFrame=f=>self.__weg?(halt.push(f),0):raf(f);
 Object.defineProperty(document,'hidden',{get:()=>!!self.__weg});
 self.__hintergrund=weg=>{self.__weg=weg;if(!weg){const l=halt;halt=[];l.forEach(raf)}document.dispatchEvent(new Event('visibilitychange'))};
 self.__lock=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{self.__lock++;return{release:async()=>{}}}}})};
const s=await starte({davor,ansicht:{viewport:{width:1024,height:768},hasTouch:true}}),p=s.p;
const js=(f,a)=>p.evaluate(f,a),offen=()=>js(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id).join());
/* Die Zeichenfläche füllt das Fenster, ihr Seitenverhältnis stimmt, nichts Bedienbares ragt hinaus */
const passt=()=>js(()=>{const c=__sim.R.domElement,r=c.getBoundingClientRect(),raus=[...document.querySelectorAll('#bar button,dialog[open] button.x')].filter(e=>e.checkVisibility({visibilityProperty:true})).filter(e=>{const q=e.getBoundingClientRect();return q.right>innerWidth+1||q.bottom>innerHeight+1||q.left<-1||q.top<-1}).length;
 return{ok:Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2&&Math.abs(c.width/c.height-innerWidth/innerHeight)<.02&&!raus&&document.documentElement.scrollWidth<=innerWidth+1,info:`${c.width}×${c.height} in ${innerWidth}×${innerHeight}, ${raus} draußen`}});
const groesse=async(w,h,name)=>{await p.setViewportSize({width:w,height:h});await warte(700);const r=await passt();pruefe(name,r.ok,r.info)};
/* Tastatur: Startseite ohne Maus. Der allererste Tastendruck direkt nach dem Laden setzt in kopflosem Chromium noch keinen Fokus (auch im Original), darum kurz warten */
await warte(3000);
await p.keyboard.press('ArrowDown');pruefe('Pfeiltaste setzt den Fokus auf der Startseite',await js(()=>document.getElementById('start').contains(document.activeElement)&&document.activeElement!==document.body),await js(()=>document.activeElement.tagName+'#'+document.activeElement.id+' '+(sGo.disabled?'sGo gesperrt':'')+document.querySelectorAll('dialog[open]').length));
await p.focus('#bSetStart');await p.keyboard.press('Enter');await warte(300);pruefe('Enter öffnet die Einstellungen',await offen()==='dSet');
await p.keyboard.press('Escape');await warte(300);pruefe('Escape schließt, der Fokus kehrt zurück',await offen()===''&&await js(()=>document.activeElement.id==='bSetStart'));
await p.focus('#sGo');await p.keyboard.press('Enter');await warte(800);pruefe('Enter auf Losfahren startet',await js(()=>document.getElementById('start').hidden));
await js(()=>{for(let i=0;i<150;i++)__sim.tick(1/30)});
/* Drehen und Größe in der Fahrt */
await groesse(768,1024,'Drehen in der Fahrt: hochkant');await groesse(1024,768,'Drehen in der Fahrt: quer');await groesse(1920,1080,'Fenster groß');await groesse(820,1180,'Fenster klein und hoch');
/* Drehen mit offenem Menü */
await p.click('#bPause');await warte(300);pruefe('Pause öffnet das Menü',await offen()==='dMenu');
await groesse(1180,820,'Drehen im Menü');pruefe('Menü bleibt offen, Fahrt steht',await offen()==='dMenu'&&await js(()=>document.getElementById('bPause').textContent==='Weiter'));
await p.keyboard.press('Escape');await warte(300);pruefe('Escape führt aus dem Menü in die Fahrt',await offen()===''&&await js(()=>document.getElementById('bPause').textContent==='Pause'));
/* Karte im flachen Querformat: Punkt wählen, „Springen“ bleibt im Bild */
await p.setViewportSize({width:844,height:390});await p.click('#bPause');await warte(300);await p.click('#bJump');await warte(600);
const k=await js(()=>{const d=document.getElementById('dJump').getBoundingClientRect(),m=document.getElementById('bigMap').getBoundingClientRect();return{d:d.width,x:m.x+m.width/2,y:m.y+m.height/2,h:m.height}});
pruefe('Karte bei 844×390 nutzt die Breite',k.d>700&&k.h>=140,`Fenster ${k.d|0} px, Karte ${k.h|0} px hoch`);
await p.mouse.click(k.x,k.y);await warte(400);
pruefe('„Springen“ ist im Bild und antippbar',await js(()=>{const e=document.getElementById('jumpGo'),q=e.getBoundingClientRect();return!e.disabled&&q.height>1&&q.bottom<=innerHeight+1&&document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)===e}));
for(let i=0;i<3&&await offen();i++){await p.keyboard.press('Escape');await warte(300)}
await p.setViewportSize({width:1024,height:768});await js(()=>{if(document.getElementById('bPause').textContent==='Weiter'){document.getElementById('dMenu').close()}});await warte(800);
/* Langer Hintergrund: die Strecke springt nicht */
await js(()=>{for(let i=0;i<90;i++)__sim.tick(1/30)});const vor=await js(()=>{const v={d:__sim.ride.d,v:__sim.ride.v,lock:__lock};__hintergrund(true);return v});
await warte(8000);const weg=await js(()=>__sim.ride.d);
const nach=await js(()=>new Promise(o=>{__hintergrund(false);requestAnimationFrame(()=>requestAnimationFrame(()=>o({d:__sim.ride.d,lock:__lock})))}));
pruefe('im Hintergrund steht die Strecke',Math.abs(weg-vor.d)<vor.v*.3+1,`${(weg-vor.d).toFixed(1)} m`);
pruefe('nach der Rückkehr kein Sprung in der Strecke',nach.d-weg<vor.v*.5+1,`${(nach.d-weg).toFixed(1)} m nach 8 s weg bei ${vor.v.toFixed(1)} m/s`);
pruefe('WakeLock wird nach dem Tabwechsel neu geholt',vor.lock>=1&&nach.lock===vor.lock+1,`${vor.lock} → ${nach.lock}`);
pruefe('keine Fehler in der Konsole',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
await s.c.close();
/* Reduzierte Bewegung und eingebettete Seite, gleicher Browser */
const r=await starte({b:s.b,srv:s.srv,ansicht:{viewport:{width:1280,height:720},reducedMotion:'reduce'}});
await r.p.click('#sGo');await warte(1500);await r.p.evaluate(()=>{for(let i=0;i<150;i++)__sim.tick(1/30)});pruefe('reduzierte Bewegung: Start und Fahrt ohne Fehler',await r.p.evaluate(()=>document.getElementById('start').hidden&&__sim.ride.d>0)&&!r.fehler.length,r.fehler.slice(0,2).join(' | '));await r.c.close();
const c=await s.b.newContext({viewport:{width:1280,height:720}});await c.route(u=>u.hostname!=='localhost',x=>x.abort());
await c.route(s.srv.url+'rahmen.html',x=>x.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><body style="margin:40px"><iframe src="/" style="width:900px;height:560px;border:0"></iframe>'}));
const q=await c.newPage(),qf=[];q.on('pageerror',e=>qf.push(e.message));await q.goto(s.srv.url+'rahmen.html');
const f=await(await q.waitForSelector('iframe')).contentFrame();
await f.waitForFunction(()=>self.__sim&&!document.getElementById('sGo').disabled&&!document.getElementById('lade')?.offsetParent,null,{timeout:240000,polling:300});
await f.click('#sGo');await warte(1500);await f.press('body',' ');await warte(300);
pruefe('eingebettet: Start, Maus und Leertaste wirken im Rahmen',await f.evaluate(()=>document.getElementById('start').hidden&&document.getElementById('bPause').textContent==='Weiter'&&innerWidth===900)&&!qf.length,qf.slice(0,2).join(' | '));
await c.close();await s.b.close();s.srv.zu();ende();

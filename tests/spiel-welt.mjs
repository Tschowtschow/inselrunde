/* Gruppen und Windschatten, Rundfahrt (eine Etappe bis ins Ziel), Entdeckerkarte, Einstellungen über das Neuladen, Tabletgröße mit Berührung.
   Nicht geprüft: Kampagne, Liga und freie Rennen bis ins Ziel, Freunde über das Netz, Aussehen, Bildrate, echtes Tablet.
   node tests/spiel-welt.mjs */
import{starte,pruefe,ende,hinweis}from'./hilfe.mjs';
const s=await starte({ansicht:{viewport:{width:1180,height:820},hasTouch:true,isMobile:true}}),p=s.p;
const vorbereite=()=>p.evaluate(()=>{self.__hold=true;self.__zu=()=>{for(const d of[...document.querySelectorAll('dialog[open]')].reverse())d.close()};
 self.__fahr=async(sek,watt,dt=.5,je)=>{const q=__sim;q.live.trainer=true;q.live.cad=88;for(let i=0,n=Math.round(sek/dt);i<n;i++){q.live.w=watt;q.live.at=performance.now();q.tick(dt);if(je?.()===false)return;if(i%100===99)await new Promise(o=>setTimeout(o,0))}}});
const schritt=async(name,f)=>{try{await f()}catch(e){pruefe(name+': läuft durch',false,e.message.split('\n')[0])}};
await vorbereite();

await schritt('Gruppe',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i);
  $('bTempo').click();await new Promise(o=>setTimeout(o,300));const b=[...document.querySelectorAll('#dTempo button.tg')].find(b=>b.textContent.includes('Feierabend'));b.click();await new Promise(o=>setTimeout(o,500));__zu();
  if(document.body.classList.contains('lobby'))$('sGo').click();
  /* dieselbe Leistung allein und im Feld: Tempo nach zwei Minuten */
  await __fahr(20,170,.25);if(!$('teGo').hidden&&$('teGo').offsetParent)$('teGo').click();await __fahr(150,170,.25);return{gruppe:localStorage.inselrunde.includes('"gruppe":"abend"'),v:q.ride.v,d:q.ride.d,text:document.body.textContent.includes('Feierabend')}});
 pruefe('Gruppe „Feierabend“ wählbar, gespeichert, Fahrt läuft',r.gruppe&&r.d>800&&r.v>5,JSON.stringify(r));
 await p.evaluate(async()=>{const $=i=>document.getElementById(i);$('bPause').click();$('bHome').click();__zu();$('bTempo').click();await new Promise(o=>setTimeout(o,300));[...document.querySelectorAll('#dTempo button.tg')][0].click();__zu()})});

await schritt('Windschatten',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i);if(document.body.classList.contains('lobby'))$('sGo').click();
  const lauf=vorn=>{Object.assign(q.ride,{d:100,v:8,test:true});q.gather();q.live.trainer=true;q.live.cad=88;for(let i=0;i<120;i++){q.live.w=200;q.live.at=performance.now();for(const b of q.BOTS)b.d=q.ride.d+vorn;q.tick(.25)}return q.ride.v};
  return{allein:lauf(-600),hinterrad:lauf(4)}});
 pruefe('Windschatten: am Hinterrad bei gleicher Leistung schneller',r.hinterrad>r.allein+.3,JSON.stringify(r))});

await schritt('Rundfahrt',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i),w=()=>new Promise(o=>setTimeout(o,500));
  $('bPause').click();$('bHome').click();__zu();await w();$('bCareer').click();await w();
  const knopf=re=>[...document.querySelectorAll('#dCareer button')].find(b=>re.test(b.textContent));knopf(/^Rundfahrt$/).click();await w();
  const karte=[...document.querySelectorAll('#dCareer button')].find(b=>b.textContent.includes('Drei-Tage-Rennen'))||knopf(/starten|Melden|Antreten/);karte?.click();await w();
  const go=knopf(/^Etappe 1 (neu starten|fahren)/);if(!go)return{knoepfe:[...document.querySelectorAll('#dCareer button')].map(b=>b.textContent)};go.click();await w();if(document.body.classList.contains('lobby'))$('sGo').click();
  await __fahr(3000,320,.5,()=>!$('dCareer').open);await w();return{offen:$('dCareer').open,text:$('careerBody').textContent.slice(0,200),d:q.ride.d,len:q.LEN}});
 pruefe('Rundfahrt: erste Etappe bis ins Ziel, Wertung erscheint',/Etappe 1:/.test(r.text||'')&&/Nächste Etappe|Etappensieg|Platz \d/.test(r.text||''),JSON.stringify(r))});

await schritt('Entdeckerkarte',async()=>{const r=await p.evaluate(async()=>{const q=__sim,w=()=>new Promise(o=>setTimeout(o,400));__zu();document.getElementById('bProgress').click();await w();
  const d=()=>document.querySelector('dialog[open]'),reiter=[...d().querySelectorAll('button')].find(b=>/Karte|Entdeck/i.test(b.textContent));reiter?.click();await w();
  const o={reiter:reiter?.textContent,text:/Entdeckt|entdeckt/.test(d().textContent),prozent:/\d+(,\d)? ?%/.exec(d().textContent)?.[0],bild:!!d().querySelector('canvas,svg,img'),gespeichert:Object.keys(localStorage).filter(k=>/insel|entdeck/i.test(k))};__zu();return o});
 pruefe('Entdeckerkarte: Fenster zeigt Gefahrenes',!!r.reiter&&r.text&&r.bild,JSON.stringify(r))});

await schritt('Einstellungen',async()=>{const vor=await p.evaluate(()=>{const $=i=>document.getElementById(i),f=(id,v)=>{const e=$(id);if(e.type==='checkbox'){e.checked=v;e.dispatchEvent(new Event('change',{bubbles:true}))}else{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}};
  f('ftp','231');f('jochen',false);const c=JSON.parse(localStorage.inselrunde);return{ftp:c.ftp,jochen:c.jochen}});
 await p.reload();await s.bereit();await vorbereite();const nach=await p.evaluate(()=>({ftp:__sim.cfg.ftp,jochen:__sim.cfg.jochen,feld:document.getElementById('ftp').value}));
 pruefe('Einstellungen bleiben nach dem Neuladen',vor.ftp===231&&nach.ftp===231&&nach.jochen===false&&nach.feld==='231',JSON.stringify([vor,nach]))});

await schritt('Tablet',async()=>{await p.locator('#sGo').tap();await p.waitForTimeout(500);await p.locator('#bEmo').tap();const emo=await p.evaluate(()=>!document.getElementById('emo').hidden);await p.locator('#bEmo').tap();/* Bremse hält nur, solange der Finger liegt */
 const cdp=await s.c.newCDPSession(p),kasten=await p.locator('#bBrake').boundingBox(),stand=()=>p.evaluate(()=>document.getElementById('bBrake').getAttribute('aria-pressed'));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:kasten.x+kasten.width/2,y:kasten.y+kasten.height/2}]});await p.waitForTimeout(150);const unten=await stand();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(150);const br=unten+' '+await stand();await p.locator('#bPause').tap();
 const r=await p.evaluate(()=>({breit:document.documentElement.scrollWidth<=innerWidth,knoepfe:['bEnd','bHome'].every(i=>{const b=document.getElementById(i).getBoundingClientRect();return b.width>0&&b.right<=innerWidth&&b.bottom<=innerHeight})}));
 pruefe('Tablet 1180×820: Start, Emotes, Bremse, Menü per Tippen',emo&&br==='true false'&&r.breit&&r.knoepfe,JSON.stringify({emo,br,...r}))});

pruefe('ohne Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
await s.zu();ende();

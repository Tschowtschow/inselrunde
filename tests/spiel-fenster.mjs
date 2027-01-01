/* Rauchtest der Spielfunktionen am laufenden Spiel: alle Fenster der Startseite mit jedem Reiter, Trainingsplan anlegen, eine ganze Runde mit Sprints,
   Bergwertungen, Rundenzeit und Geist, Power-up, Emotes, Kamera, Bremse, Abbiegen in die freie Fahrt, jedes Wetter und jede Tageszeit, jede Grafikstufe
   über die Einstellungen, eine Unterwasserstrecke. Geprüft wird das beobachtbare Ergebnis und dass nirgends ein Skriptfehler fällt.
   Nicht geprüft: Aussehen, Bildrate, Freunde über das Netz, Rennen der Karriere bis ins Ziel.
   node tests/spiel-fenster.mjs */
import{starte,pruefe,ende,hinweis}from'./hilfe.mjs';
const s=await starte(),p=s.p;
await p.evaluate(()=>{self.__hold=true;self.__w=()=>new Promise(o=>setTimeout(o,0));
 self.__zu=()=>{for(const d of[...document.querySelectorAll('dialog[open]')].reverse())d.close()};
 self.__fahr=async(sek,watt,dt=.5,je)=>{const q=__sim;q.live.trainer=true;q.live.cad=88;for(let i=0,n=Math.round(sek/dt);i<n;i++){q.live.w=watt;q.live.at=performance.now();for(const b of q.BOTS)b.d=q.ride.d-600;q.tick(dt);if(je?.()===false)return;if(i===n-1&&n>4&&!self.__halt){const t=q.ride.t;q.tick(dt);if(q.ride.t===t)self.__halt='Fahrt steht: '+[...document.querySelectorAll('dialog[open]')].map(d=>d.id+' '+d.textContent.slice(0,120))+' | lobby '+document.body.className+' | '+document.getElementById('msg').textContent}if(i%100===99)await __w()}}});
const schritt=async(name,f)=>{const vor=s.fehler.length;try{await f();const h=await p.evaluate(()=>{const h=self.__halt;self.__halt=null;return h});if(h)hinweis(name,h)}catch(e){pruefe(name+': läuft durch',false,e.message.split('\n')[0])}if(s.fehler.length>vor)pruefe(name+': ohne Skriptfehler',false,s.fehler.slice(vor,vor+2).join(' | '))};

await schritt('Fenster',async()=>{const r=await p.evaluate(async()=>{const o={},w=ms=>new Promise(o=>setTimeout(o,ms));
  for(const id of['bSetStart','bRoute','bProgress','bSky','bGear','bTempo','bShopStart','bGarageStart','bCareer','bAccount','bPlan']){const b=document.getElementById(id);b.click();await w(300);
   const d=()=>[...document.querySelectorAll('dialog[open]')].at(-1);if(!d()){o[id]='zu';continue}const erst=d().id;let tabs=0;
   const namen=[...d().querySelectorAll('[role=tab],.hubTabs button,nav button,.tabs button')].map(b=>b.textContent);
   for(const n of namen){const t=d()&&[...d().querySelectorAll('[role=tab],.hubTabs button,nav button,.tabs button')].find(b=>b.textContent===n);if(t){t.click();tabs++;await w(150)}}
   o[id]=erst+' '+tabs+' Reiter, '+(d()?.textContent.trim().length||0)+' Zeichen';__zu();await w(100)}
  return o});
 const leer=Object.entries(r).filter(([,v])=>v==='zu'||/, [0-9] Zeichen/.test(v));pruefe('Alle Fenster der Startseite öffnen mit Inhalt',!leer.length,leer.length?JSON.stringify(leer):Object.values(r).join('; '))});

await schritt('Trainingsplan',async()=>{const r=await p.evaluate(async()=>{const w=ms=>new Promise(o=>setTimeout(o,ms)),$=i=>document.getElementById(i);$('bPlan').click();await w(300);
  document.querySelector('#dWork .pcard:not([hidden])')&&[...document.querySelectorAll('#dWork .pcard')].find(b=>/Trainingsplan/.test(b.textContent)).click();await w(300);
  const d=$('dPlan');if(!d?.open)return{offen:false};d.querySelector('.goals button').click();await w(200);
  for(let i=0;i<7;i++){const g=[...d.querySelectorAll('.pchips')].find(g=>g.getAttribute('aria-label')==='Tage'),n=g.querySelectorAll('[aria-pressed=true]').length;if(n>=3)break;g.querySelector('[aria-pressed=false]:not(:disabled)').click();await w(100)}
  // Ab Freitag schlägt das Spiel den nächsten Montag vor, dann gäbe es noch keinen Wochenplan. Sonntag dazu und „Diese Woche“: so läuft der Test an jedem Wochentag gleich
  const tage=()=>[...d.querySelectorAll('.pchips')].find(g=>g.getAttribute('aria-label')==='Tage'),so=tage().lastElementChild;if(so.getAttribute('aria-pressed')!=='true'){if(so.disabled){tage().querySelector('[aria-pressed=true]').click();await w(100)}tage().lastElementChild.click();await w(100)}
  [...d.querySelectorAll('.pchips button')].find(b=>b.textContent==='Diese Woche')?.click();await w(100);
  const go=[...d.querySelectorAll('button')].find(b=>b.textContent==='Plan starten');if(!go||go.disabled)return{offen:true,start:false};go.click();await w(400);
  const t=d.textContent,o={offen:true,start:true,woche:/Woche 1 von \d+/.exec(t)?.[0],einheiten:d.querySelectorAll('button[aria-label*="starten"]').length,gespeichert:Object.keys(localStorage).some(k=>/plan/.test(k))};__zu();return o});
 pruefe('Trainingsplan: Fragebogen, Start, Wochenplan',r.start&&!!r.woche&&r.einheiten>0&&r.gespeichert,JSON.stringify(r))});

await schritt('Runde',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i);$('sGo').click();await __fahr(30,300);let geist='',n=0;
  await __fahr(3600,300,.5,()=>q.ride.laps.length<1);const runde=q.ride.laps[0],l={sprints:(q.ride.sprints||[]).map(x=>x.name+' '+x.t.toFixed(1)),berge:q.ride.climbs.map(c=>c.name+' '+Math.round(c.t)+' s'),km:q.ride.d/1000,up:q.ride.up,len:q.LEN};
  await __fahr(60,250);await __fahr(2,250);return{...l,runde,geist:!$('sG').hidden&&$('sG').textContent}});
 hinweis(JSON.stringify(r));
 pruefe('Runde: Rundenzeit gestoppt und als erste Bestzeit',r.runde?.t>600&&r.km*1000>=r.len-20&&!!r.runde.rec,JSON.stringify(r.runde));
 pruefe('Runde: Bergwertung gewertet',r.berge.length>0,r.berge.join(', '));pruefe('Runde: Sprint gewertet',r.sprints.length>0,r.sprints.join(', '));
 pruefe('Runde: Höhenmeter wie das Höhenprofil (±10 %)',Math.abs(r.up-342)<35,Math.round(r.up)+' m');
 pruefe('Zweite Runde: Geist der Bestzeit fährt mit',!!r.geist&&/Geist|Gleichauf|vor|hinter/.test(r.geist),String(r.geist))});

await schritt('Power-up',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i);const c=$('powerups');c.checked=true;c.dispatchEvent(new Event('change'));
  const art=Object.keys(q.powerups.KINDS).find(k=>q.powerups.KINDS[k].power>1);await __fahr(5,200);const vor={d:q.ride.d,v:q.ride.v};q.powerups.have=art;q.powerups.use();await __fahr(10,200,.25);
  const e=q.ride.echt,o={art,an:q.powerups.on,d:q.ride.d,echt:e&&e.d,kraft:q.ride.kraft};c.checked=false;c.dispatchEvent(new Event('change'));await __fahr(60,200);o.danach=q.powerups.on;return o});
 pruefe('Power-up: macht im Spiel schneller, aufgezeichnet wird ohne',r.kraft&&r.echt!=null&&r.d>r.echt+1&&!r.danach,JSON.stringify(r))});

await schritt('Emotes, Kamera, Bremse',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i),o={};$('bEmo').click();const liste=()=>[...$('emo').querySelectorAll('button:not(.more)')],n=liste().length;o.emotes=n;
  for(let i=0;i<n;i++){if($('emo').hidden)$('bEmo').click();liste()[i].click();await __fahr(1,200,.1);q.R.render(q.S,q.C)}
  for(let i=0;i<3;i++){$('bCam').click();await __fahr(1,200,.1);q.R.render(q.S,q.C)}
  await __fahr(5,250);const v=q.ride.v;q.setBrake(true);await __fahr(2,250,.1);o.gebremst=[v,q.ride.v];q.setBrake(false);return o});
 pruefe('Emotes und Kamera durchgeschaltet, Bremse bremst',r.emotes>0&&r.gebremst[1]<r.gebremst[0]-2,JSON.stringify(r))});

await schritt('Abbiegen',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i);let versucht=0;
  await __fahr(2400,320,.5,()=>{if(q.isle.now.id==='frei')return false;if(!$('turn').hidden){const n=$('turn').querySelectorAll('button').length;if(n>1){dispatchEvent(new KeyboardEvent('keydown',{key:versucht++%40<20?'ArrowRight':'ArrowLeft'}))}}});
  const wo=q.isle.now.id,d=q.ride.d;await __fahr(120,250);return{wo,weiter:q.ride.d-d,text:$('sL').textContent,fehler:0}});
 pruefe('Abbiegen an einer Einmündung führt in die freie Fahrt',r.wo==='frei'&&r.weiter>500&&/Freie Fahrt/.test(r.text),JSON.stringify(r))});

await schritt('Wetter und Tageszeit',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i),o=[];
  for(const box of['skyTime','skyAir']){const n=(()=>{$('bSky').click();const n=$(box).children.length;__zu();return n})();
   for(let i=0;i<n;i++){$('bSky').click();const b=$(box).children[i],name=b.textContent;b.click();__zu();await __fahr(3,200,.1);q.R.render(q.S,q.C);o.push(name+(JSON.parse(localStorage.inselrunde)[box==='skyTime'?'zeit':'wetter']?'':' nicht gespeichert'))}}
  return o});
 pruefe('Jede Tageszeit und jedes Wetter wählbar und zeichenbar',r.length>=13&&!r.some(x=>/nicht/.test(x)),r.join(', '))});

await schritt('Grafikstufen',async()=>{const r=await p.evaluate(async()=>{const q=__sim,$=i=>document.getElementById(i),o=[];$('bSetStart').click();
  const g=$('gfx-detail')&&document.querySelector('[aria-labelledby="gfx-detail"]');const n=g.children.length;__zu();
  for(let i=1;i<n;i++){$('bSetStart').click();g.children[i].click();__zu();await __fahr(4,200,.1);q.R.render(q.S,q.C);o.push(g.children[i].textContent+':'+q.R.info.render.triangles)}
  $('bSetStart').click();g.children[1].click();__zu();await __fahr(2,200,.1);q.R.render(q.S,q.C);return{o,gespeichert:JSON.parse(localStorage['rennrad-geraet']).wahl.detail,ctx:q.R.getContext().isContextLost()}});
 pruefe('Jede Grafikstufe einstellbar, Bild wird gezeichnet',r.o.length===5&&r.o.every(x=>+x.split(':')[1]>0)&&r.gespeichert===0&&!r.ctx,r.o.join(' ')+' gespeichert='+r.gespeichert)});

await schritt('Unterwasser',async()=>{const r=await p.evaluate(async()=>{const q=__sim;q.isle.use('w-riff-unten');Object.assign(q.ride,{d:200,v:6,test:true});q.gather();await __fahr(30,220,.25);q.R.render(q.S,q.C);
  return{wo:q.isle.now.id,d:q.ride.d,y:q.me.g.position.y,dreiecke:q.R.info.render.triangles}});
 pruefe('Unterwasserstrecke fährt unter dem Meeresspiegel',r.wo==='w-riff-unten'&&r.d>300&&r.y<0&&r.dreiecke>0,JSON.stringify(r))});

pruefe('ohne Skriptfehler',!s.fehler.length,s.fehler.slice(0,3).join(' | '));
await s.zu();ende();

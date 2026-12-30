/* Bedienung in vielen Fenstergrößen (Chromium): Startseite, Anzeige beim Fahren und alle Fenster.
   Geprüft: nichts Bedienbares außerhalb des Bildes oder unter anderen verdeckt, kein waagrechtes Scrollen, Fenster lassen sich schließen und bis zum letzten Knopf scrollen,
   Tippziele auf Touch (unter 40 px nur als Hinweis).
   Bekannte kleine Funde stehen in BEKANNT. In einem Lauf höchstens drei bis fünf Größen (GROESSEN=…), alle elf dauern über 5 Minuten. Nicht geprüft: Aussehen, echte Handys, Notch und Browserleisten, Bildschirmtastatur.
   node tests/ansicht.mjs     GROESSEN=390x844,844x390 schränkt ein, BILDER=ordner legt Bildschirmfotos ab, LISTE=1 zeigt alle Einzelfunde */
import fs from'fs';import path from'path';import{starte,oeffne,server,pruefe,ende,hinweis}from'./hilfe.mjs';
const GROESSEN=(process.env.GROESSEN||'1280x720,1366x768,1440x900,1920x1080,2560x1080,768x1024,1024x768,820x1180,320x568,390x844,844x390').split(',').map(g=>g.split('x').map(Number));
const touch=w=>w<1100;
const FENSTER=[['dSet','#bSetStart'],['dTrain','#bGear'],['dSky','#bSky'],['dWork','#bPlan'],['dRoute','#bRoute'],['dTempo','#bTempo'],['dAccounts','#bAccount'],['dCareer','#bCareer'],['*','#bProgress'],['garage','#bGarageStart'],['garage','#bShopStart']];
/* Läuft in der Seite: Funde im Bereich wurzel */
const pruefer=({wurzel,tippen})=>{const W=innerWidth,H=innerHeight,funde=[],root=document.querySelector(wurzel);
 const name=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+' „'+(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,24)+'“';
 const sichtbar=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&e.getBoundingClientRect().width>1&&e.getBoundingClientRect().height>1;
 const rollbar=(e,achse)=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(achse==='y'?s.overflowY:s.overflowX)&&(achse==='y'?p.scrollHeight>p.clientHeight+1:p.scrollWidth>p.clientWidth+1))return p}return null};
 if(document.documentElement.scrollWidth>W+1)funde.push('Seite scrollt waagrecht');
 for(const d of[root,...root.querySelectorAll('*')]){if(!sichtbar(d))continue;const s=getComputedStyle(d);
  if(/auto|scroll/.test(s.overflowX+s.overflowY)&&d.scrollWidth>d.clientWidth+2&&s.overflowX!=='hidden'&&!/mapBar|tourList|chip|tabs/.test(d.id+d.className))funde.push('waagrecht scrollbar: '+name(d)+` ${d.scrollWidth}>${d.clientWidth}`)}
 const ziele=[...root.querySelectorAll('button,input,select,a[href],summary')].filter(sichtbar);
 for(const e of ziele){let b=e.getBoundingClientRect();
  if(b.left<-1||b.right>W+1){if(!rollbar(e,'x'))funde.push('ragt seitlich hinaus: '+name(e)+` ${b.left|0}…${b.right|0} von ${W}`)}
  if(b.top<-1||b.bottom>H+1){const p=rollbar(e,'y');if(!p)funde.push('nicht erreichbar (oben/unten außerhalb): '+name(e)+` ${b.top|0}…${b.bottom|0} von ${H}`)}
  if((e.tagName==='BUTTON'||e.tagName==='SUMMARY')&&(e.scrollWidth>e.clientWidth+2)&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.textContent.trim())funde.push('Text abgeschnitten: '+name(e)+` ${e.scrollWidth}>${e.clientWidth}`);
  if(tippen&&!e.closest('svg,.cols12')){let ziel=e;if(e.type==='checkbox'||e.type==='radio'||e.type==='range')ziel=e.closest('label')||e;const q=ziel.getBoundingClientRect();if(Math.min(q.width,q.height)<39.5)funde.push('Tippziel klein: '+name(e)+` ${q.width|0}×${q.height|0}`)}
  /* verdeckt? Mitte des Knopfs, wenn sie im Bild liegt */
  b=e.getBoundingClientRect();const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
  if(x>0&&x<W&&y>0&&y<H&&!e.disabled){let k=true;for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(s.overflowY!=='visible'){const q=p.getBoundingClientRect();if(y<q.top||y>q.bottom||x<q.left||x>q.right)k=false}}
   const t=document.elementFromPoint(x,y);if(k&&t&&t!==e&&!e.contains(t)&&!t.contains(e)&&!t.closest('label')?.contains(e)&&!t.closest('.dh,.foot,.rview>.bar,#gBuy'))funde.push('verdeckt: '+name(e)+' von '+name(t))}}
 return funde};
/* Überschneidungen der Blöcke der Anzeige beim Fahren */
const bloecke=()=>{const l=[['Zahlen','.nums'],['Karte','#map'],['Rangliste','#rank'],['Meldung','#msg'],['Hinweis','#note'],['Profil','#hud .prof'],['Knopfleiste','#bar'],['Emotes','#emo'],['Abbiegen','#turn'],['Training','#wo']].map(([n,s])=>{const e=document.querySelector(s);if(!e||!e.checkVisibility({visibilityProperty:true}))return;const b=e.getBoundingClientRect();return b.width>1&&b.height>1?[n,b]:null}).filter(Boolean);
 const f=[];for(const[n,b]of l)if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)f.push(`${n} ragt aus dem Bild (${b.left|0},${b.top|0}–${b.right|0},${b.bottom|0})`);
 for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const[n,a]=l[i],[m,b]=l[j],x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>3&&y>3)f.push(`${n} überdeckt ${m} um ${x|0}×${y|0}`)}
 return f};
/* Bekannt und klein (P3), so auch im Original: wird genannt, lässt den Test aber nicht scheitern */
const BEKANNT=[/dRoute: waagrecht scrollbar: div\.wide/,/Tippziel/,/Emotes: (Zahlen|Rangliste) überdeckt Hinweis/,/320x568 .*(waagrecht scrollbar|Text abgeschnitten|Zahlen überdeckt)/,/390x844 (dWork: waagrecht|dTempo: Text abgeschnitten)/];
const bilder=process.env.BILDER;const srv=await server(process.env.ORDNER),b=await oeffne();
const warte=ms=>new Promise(o=>setTimeout(o,ms));
for(const art of[true,false]){const l=GROESSEN.filter(([w,h])=>touch(w)===art);if(!l.length)continue;
 const s=await starte({srv,b,ansicht:{viewport:{width:l[0][0],height:l[0][1]},...(art?{isMobile:true,hasTouch:true}:{})}});const p=s.p;
 const foto=async n=>{if(bilder)await p.screenshot({path:path.join(bilder,n+'.png')})};
 const zu=async()=>{for(let i=0;i<4;i++){if(!await p.evaluate(()=>{const l=document.querySelectorAll('dialog[open]');for(const d of l)d.close();return l.length}))break;await warte(150)}};
 const offen=()=>p.evaluate(()=>document.querySelector('dialog[open]')?.id||'');
 for(const[w,h]of l){const g=w+'x'+h,alle=[];const melde=(wo,f)=>{for(const x of new Set(f))alle.push(wo+': '+x)};
  await p.setViewportSize({width:w,height:h});await warte(500);
  melde('Start',await p.evaluate(pruefer,{wurzel:'#start',tippen:art}));await foto(g+'-start');
  for(let[id,knopf]of FENSTER){
   try{await p.click(knopf,{timeout:8000})}catch(e){melde(id,['Knopf '+knopf+' nicht anklickbar: '+e.message.split('\n').filter(x=>/intercept|outside|visible/.test(x))[0]]);continue}
   await warte(id==='garage'?900:400);
   const da=await offen();if(!da||id!=='*'&&da!==id){melde(id,['öffnet nicht über '+knopf+' ('+da+')']);await zu();continue}
   id=da;
   melde(id,await p.evaluate(pruefer,{wurzel:'#'+id,tippen:art}));await foto(g+'-'+id);
   /* Letzter Knopf erreichbar und Schließen-Knopf im Bild */
   const r=await p.evaluate(i=>{const d=document.getElementById(i),l=[...d.querySelectorAll('button,input,a[href]')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().height>1);const e=l.at(-1);e?.scrollIntoView({block:'end'});const q=e?.getBoundingClientRect(),x=d.querySelector('button.x,[data-close]'),c=x?.getBoundingClientRect();
    return{letzter:!q||q.top>=-1&&q.bottom<=innerHeight+1||q.height>innerHeight*.5&&q.bottom<=innerHeight+1,x:x?c.top>=-1&&c.bottom<=innerHeight+1&&c.right<=innerWidth+1&&c.left>=-1:null}},id);
   if(!r.letzter)melde(id,['letzter Knopf nicht ins Bild zu scrollen']);if(r.x===false)melde(id,['Schließen-Knopf nach dem Scrollen außerhalb']);
   if(r.x!==null)await p.click(`#${id} button.x, #${id} [data-close]`,{timeout:8000}).catch(()=>melde(id,['Schließen-Knopf nicht anklickbar']));else await p.keyboard.press('Escape');
   await warte(id==='garage'?600:100);if(await p.evaluate(i=>document.getElementById(i).open,id)){melde(id,['bleibt offen']);await zu()}
  }
  /* Fahren */
  await p.evaluate(()=>document.getElementById('sGo').click());await p.evaluate(()=>{for(let i=0;i<240;i++)__sim.tick(1/30)});await warte(300);
  melde('Fahrt',await p.evaluate(bloecke));melde('Fahrt',await p.evaluate(pruefer,{wurzel:'#hud',tippen:art}));await foto(g+'-fahrt');
  await p.click('#bEmo',{timeout:5000}).catch(()=>melde('Fahrt',['Emote-Knopf nicht anklickbar']));await warte(150);melde('Emotes',await p.evaluate(bloecke));await p.evaluate(()=>{const e=document.getElementById('emo');if(!e.hidden)document.getElementById('bEmo').click()});
  await p.click('#bPause',{timeout:5000}).catch(()=>melde('Fahrt',['Pause nicht anklickbar']));await warte(200);
  melde('Pausenmenü',await p.evaluate(pruefer,{wurzel:'#dMenu',tippen:art}));await foto(g+'-menu');
  await p.evaluate(()=>document.getElementById('bJump').click());await warte(400);
  if(await p.evaluate(()=>document.getElementById('dJump').open)){melde('dJump',await p.evaluate(pruefer,{wurzel:'#dJump',tippen:art}));await foto(g+'-dJump')}
  await zu();await warte(200);
  await zu();await p.evaluate(()=>document.getElementById('bHome').click());await warte(400);await zu();
  const neu=alle.filter(a=>!BEKANNT.some(r=>r.test(g+' '+a)));
  pruefe(g+(art?' (Touch)':''),!neu.length,`${neu.length} neue, ${alle.length-neu.length} bekannte Funde`);
  for(const a of(process.env.LISTE?alle:neu).slice(0,80))hinweis(g,a);
  if(!await p.evaluate(()=>!document.getElementById("start").hidden)){pruefe(g+': zurück zur Startseite',false);break}
 }
 pruefe('keine Fehler in der Konsole'+(art?' (Touch)':''),!s.fehler.length,s.fehler.slice(0,3).join(' | '));await s.zu()}
await b.close();srv.zu();ende();

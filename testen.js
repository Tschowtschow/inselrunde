/* Testmenü: löst auf Knopfdruck aus, was sonst nur zufällig passiert. Den Knopf „Test“ in der Fahrt sieht nur,
   wer bei der Crew als eine der Figuren angemeldet ist, die testen dürfen (TESTER). Für alle anderen ändert sich nichts.

   Was hier ausgelöst wird, gibt in dieser Fahrt keine Münzen und kommt nicht ins Album: ride.probe, bis zur nächsten Fahrt.
   Ein neues Zufallsereignis bekommt unten in REITER eine Zeile, dann ist es auch von Hand zu haben.

   In index.html heißt das Objekt tester: tester.tick() einmal je Bild. */
{
const TESTER=['b','d'];
self.testen=api=>{
const{ride,cfg,say,el}=api;
document.head.append(el('style',{textContent:`#bTest[hidden]{display:none}
@media(max-width:560px){#bar #acts #bTest{flex:0 0 auto;padding:0 6px}#bar:has(#bTest:not([hidden])) #acts button{padding:0 5px}#bar:has(#bTest:not([hidden])) #bPause{min-width:60px;padding:0 6px}}
#test{position:fixed;left:8px;bottom:72px;width:min(360px,calc(100vw - 16px));z-index:20;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;
 background:var(--paper);color:var(--ink);border:4px solid var(--ink);border-radius:14px}#test[hidden]{display:none}
#test button{width:auto;min-width:0;min-height:40px;padding:2px 6px;font-size:14px;line-height:1.15}
#test .gitter button,#test .wer button{background:#f3dfbd;overflow-wrap:anywhere;hyphens:auto}#test .gitter button:hover,#test .wer button:hover{background:#fff}
#test header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px 0}
#test nav{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px 10px;border-bottom:2px solid var(--ink)}#test nav button{font-size:13px;padding:0 1px}
#test nav button[aria-pressed=true]{background:var(--ink);color:#fff}
#test .inhalt{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:2px 10px 10px}
#test h4{margin:10px 0 6px;font-size:14px}#test p{margin:8px 0 0;font-size:13px}
#test .gitter{display:grid;grid-template-columns:repeat(var(--n,2),1fr);gap:6px}
#test .wer{display:grid;grid-template-columns:1fr 92px 92px;gap:6px;align-items:center;margin-top:6px;font-size:15px}#test .wer h4{margin:0;text-align:center}`}));
const knopf=el('button',{id:'bTest',textContent:'Test',hidden:true}),box=el('div',{id:'test',hidden:true});
knopf.setAttribute('aria-expanded','false');knopf.setAttribute('aria-controls','test');box.setAttribute('role','group');box.setAttribute('aria-label','Testmenü');
document.getElementById('bEmo').before(knopf);document.getElementById('hud').append(box);
const zeige=an=>{box.hidden=!an;knopf.setAttribute('aria-expanded',an);if(an)baue()};
knopf.onclick=()=>{zeige(box.hidden);knopf.blur()};

/* Warum gerade noch nichts zu sehen ist */
const warte=()=>api.paused()?'Kommt, sobald die Pause vorbei ist.':ride.v<2.5?'Kommt, sobald du fährst.':api.work()?'Im Training kommt manches erst danach.':!api.quiet()?'Kommt, sobald das Laufende vorbei ist.':'';
/* Ein Knopf im Menü. tun liefert false oder einen Satz, wenn es nicht geklappt hat */
const taste=(name,tun,spaeter,text=name)=>el('button',{textContent:text,title:name,ariaLabel:name,onclick(){ride.probe=true;let r;try{r=tun()}catch(e){console.error('Testen:',e);r='Das hat nicht geklappt.'}
 zeige(false);if(r===false||typeof r==='string')return say(r||'Geht gerade nicht.',7000);say('Ausgelöst: '+name+'. '+(typeof spaeter==='function'?spaeter():spaeter?warte():''),3000)}});

/* ================= Das Menü ================= */
const ei=(k,...a)=>()=>{const e=api.eggs();if(!e)return false;e.test.set(k,...a)};
const egg=f=>()=>{const e=api.eggs();if(!e)return false;f(e.test)};
const profi=(n,gegen)=>()=>{const p=api.profis();if(!p)return false;p.jetzt({n,gegen})};
const ereignis=k=>()=>{const e=api.events();if(!e)return false;if(!cfg.events)return'Schalte zuerst in den Einstellungen „Zufallsereignisse“ ein.';if(e.busy)return'Es läuft schon ein Ereignis.';
 let da=false;for(let i=0;i<20&&!da;i++)da=e.start(k); // ein Lieferauftrag würfelt das Ziel, nicht jedes passt
 if(!da)return{wetter:'Gerade läuft schon ein Wetterumschwung, oder du fährst unter einem Dach.',kurier:'Gerade ist kein Ziel passend nah: In den nächsten 6 km braucht es einen Ort oder ein Café. Fahr ein Stück weiter, ohne Training oder GPX-Strecke.',flucht:'Passt gerade nicht. Fahr in der Ebene oder leicht bergauf ein Stück weiter, ohne Training oder GPX-Strecke.'}[k]};
/* Bausteine: Überschrift, Knöpfe in n gleich breiten Spalten, Hinweis */
const teil=(titel,l,n=2)=>l.length?[el('h4',{textContent:titel}),el('div',{className:'gitter',style:'--n:'+n},...l)]:[];
const hinweis=t=>el('p',{textContent:t});

function crew(){const m=api.mannschaft(),c=self.crew;if(!m)return[hinweis('Die Crew ist gerade nicht da.')];
 const kopf=t=>el('h4',{textContent:t}),hier=()=>api.paused()||ride.v<2.5?warte():'Dauert ein paar Sekunden.',alle=c.figuren.filter(f=>f.platz!==c.wer).map(f=>f.platz);
 const ruf=(l,gegen,selbst)=>{const r=m.jetzt(l,{gegen,selbst});return r===true?undefined:r},zufall=n=>()=>ruf([...alle].sort(()=>Math.random()-.5).slice(0,n),false);
 const zeile=(n,l,selbst)=>{const los=(gegen,t)=>taste(n+', '+t.toLowerCase(),()=>ruf(l,gegen,selbst),hier,'Los');return el('div',{className:'wer'},el('span',{textContent:n}),los(false,'Mit dir'),los(true,'Entgegen'))};
 const zeilen=c.figuren.map(f=>{const selbst=f.platz===c.wer;return zeile(f.name+(selbst?' (du)':''),f.platz,selbst)});
 const emotes=({f,b})=>teil('Emote von '+f.name,f.emotes.concat(f.gruss).map(id=>{const t=api.emoName(id)||'Eigenes Emote'+(f.emotes.length>1?' '+(f.emotes.indexOf(id)+1):'');
  return taste(f.name+': '+t,()=>{const r=b.r;if(b.rival!=='crew:'+f.platz||r.busy)return'Gerade läuft schon ein Emote.';r.emote(id)},false,t)}));
 return[el('div',{className:'wer'},kopf(''),kopf('Mit dir'),kopf('Entgegen')),...zeilen,zeile('Alle zusammen',alle),
  ...teil('Gruppe',[taste('Zwei zufällige',zufall(2),hier,'Zwei'),taste('Drei zufällige',zufall(3),hier,'Drei'),taste('Alle wegschicken',()=>{m.leer()},false,'Alle weg')],3),
  ...(m.mit.length?m.mit.flatMap(emotes):[hinweis('Fährt jemand mit dir, stehen hier auch die Emotes dazu.')]),
  ...teil('Trainer Jochen',[taste('Trainer Jochen fährt mit',()=>{const j=api.career()?.jochen;if(!j)return false;if(cfg.jochen===false)return'Schalte zuerst in den Einstellungen „Trainer Jochen“ ein.';j.jetzt()},true,'Er fährt mit')])]}

/* Die Reiter: Name und was darunter steht */
const REITER=[
 ['Crew',crew],
 ['Rennen',()=>[...teil('Profis',[taste('Profi-Zug von hinten',profi(8,false),true,'Zug von hinten'),taste('Profi-Zug entgegen',profi(8,true),true,'Zug entgegen'),
    taste('Einzelner Profi von hinten',profi(1,false),true,'Einer von hinten'),taste('Einzelner Profi entgegen',profi(1,true),true,'Einer entgegen')]),
   ...teil('Ereignisse',[taste('Lieferauftrag',ereignis('kurier')),taste('Ausreißer',ereignis('flucht')),taste('Wetterumschwung',ereignis('wetter')),taste('Ortsschildsprint',()=>api.sprint())])]],
 ['Straße',()=>[...teil('Am Weg',[taste('Ziege',ei('goat',200)),taste('Oma',()=>{ei('granny',api.watt())()}),taste('Teufel',ei('devil')),taste('Schafherde',ei('flock')),taste('Huhn mit Küken',ei('hen'),false,'Huhn'),taste('Schnecke',ei('snail')),taste('Geist',ei('ghost'))],3),
   ...teil('Effekte',[taste('Feuerspur',egg(t=>t.hot())),taste('Feuerwerk',egg(t=>t.party())),taste('UFO',egg(t=>t.abduct())),taste('Vulkan',egg(t=>t.erupt())),taste('Seeungeheuer',egg(t=>t.nessie()),false,'Seemonster')],3),
   hinweis('Das UFO braucht Schafe oder Kühe in der Nähe. Vulkan und Seemonster (nachts) siehst du nur vor Ort.')]],
 ['Du',()=>{const p=api.powerups();return[...teil('Kostüm',[['Keins',''],['Tretauto','auto'],['Disco','party'],['Einrad','einrad'],['Delfin','delfin'],['Zipfelmütze','zwerg']].map(([n,id])=>taste(n,egg(t=>t.wear(id)))),3),
   ...teil('Trinken und Essen',[taste('Du trinkst',()=>{api.durst.rest=0}),taste('Du isst',()=>{api.durst.hunger=0}),taste('Mitfahrer trinkt',()=>{api.durst.andere=0}),taste('Mitfahrer isst',()=>{api.durst.snack=0})]),
   ...teil('Power-up',p?[...Object.entries(p.KINDS).map(([k,v])=>taste(v.name,()=>{if(!cfg.powerups||cfg.wettkampf===false)return'Schalte zuerst in den Einstellungen „Power-ups“ ein.';p.have=k})),taste('Münzregen (nur Optik)',()=>p.rain(),false,'Münzregen')]:[])]}],
 ['Emotes',()=>[hinweis('Alle deine Emotes, auch die noch nicht gekauften.'),el('div',{className:'gitter',style:'--n:3;margin-top:8px'},...self.emoteList.map(([id,n])=>taste(n,()=>api.emote(id))))]]];
let stand='',offen=0,inhalt=null;
const lage=()=>(self.crew.wer||'')+'|'+(api.mannschaft()?.mit||[]).map(q=>q.f.platz).join('');
function baue(neu){stand=lage();const oben=neu?0:inhalt?.scrollTop||0,unten=Math.max(72,innerHeight-document.getElementById('bar').getBoundingClientRect().top+8); // die Leiste ist je nach Gerät verschieden hoch
 box.style.bottom=unten+'px';box.style.maxHeight='calc(100% - '+(unten+8)+'px - env(safe-area-inset-top,0px))';
 const reiter=REITER.map(([n],i)=>{const b=el('button',{textContent:n,onclick(){offen=i;baue(true)}});b.setAttribute('aria-pressed',i===offen);return b});
 inhalt=el('div',{className:'inhalt'},...REITER[offen][1](),hinweis('Ausgelöstes gibt bis zur nächsten Fahrt keine Münzen und kommt nicht ins Album.'));
 box.replaceChildren(el('header',{},el('b',{textContent:'Testmenü'}),el('button',{textContent:'Schließen',onclick:()=>zeige(false)})),el('nav',{ariaLabel:'Bereiche'},...reiter),inhalt);inhalt.scrollTop=oben}

/* ================= Jedes Bild ================= */
/* Während der Losfahrszene gibt es den Knopf nicht, sonst kämen sich beide Abläufe in die Quere */
let zeit=0;
return{tick(){
 if(ride.t<zeit)ride.probe=false;zeit=ride.t; // neue Fahrt
 const darf=TESTER.includes(self.crew?.wer)&&!api.lobby()&&!api.anfahrt();if(knopf.hidden===darf)knopf.hidden=!darf;
 if(!box.hidden){if(!darf)zeige(false);else if(lage()!==stand)baue()}}}};
}

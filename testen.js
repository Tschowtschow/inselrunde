/* Testmenü: löst auf Knopfdruck aus, was sonst nur zufällig passiert. Den Knopf „Test“ in der Fahrt sieht nur,
   wer bei der Crew als eine der Figuren angemeldet ist, die testen dürfen (TESTER). Für alle anderen ändert sich nichts.

   Was hier ausgelöst wird, gibt in dieser Fahrt keine Münzen und kommt nicht ins Album: ride.probe, bis zur nächsten Fahrt.
   Ein neues Zufallsereignis bekommt unten in MENU eine Zeile, dann ist es auch von Hand zu haben.

   In index.html heißt das Objekt tester: tester.tick() einmal je Bild. */
{
const TESTER=['b','d'];
self.testen=api=>{
const{ride,cfg,say,el}=api;
document.head.append(el('style',{textContent:`#bTest[hidden]{display:none}
@media(max-width:560px){#bar #acts #bTest{flex:0 0 auto;padding:0 6px}#bar:has(#bTest:not([hidden])) #acts button{padding:0 5px}#bar:has(#bTest:not([hidden])) #bPause{min-width:60px;padding:0 6px}}
#test{position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 8px);bottom:calc(env(safe-area-inset-bottom,0px) + 72px);width:min(380px,calc(100vw - 16px));z-index:20;overflow-y:auto;overscroll-behavior:contain;pointer-events:auto;
 background:var(--paper);color:var(--ink);border:4px solid var(--ink);border-radius:14px;padding:10px 12px}#test[hidden]{display:none}
#test h3{margin:12px 0 6px;font-size:16px}#test p{margin:6px 0 0;font-size:14px}#test .reihe{display:flex;flex-wrap:wrap;gap:6px}#test button{width:auto;min-height:40px;padding:0 10px;font-size:15px}
#test header{display:flex;align-items:center;justify-content:space-between;gap:8px}`}));
const knopf=el('button',{id:'bTest',textContent:'Test',hidden:true}),box=el('div',{id:'test',hidden:true});
knopf.setAttribute('aria-expanded','false');knopf.setAttribute('aria-controls','test');box.setAttribute('role','group');box.setAttribute('aria-label','Testmenü');
document.getElementById('bEmo').before(knopf);document.getElementById('hud').append(box);
const zeige=an=>{box.hidden=!an;knopf.setAttribute('aria-expanded',an);if(an)baue()};
knopf.onclick=()=>{zeige(box.hidden);knopf.blur()};

/* Warum gerade noch nichts zu sehen ist */
const warte=()=>api.paused()?'Kommt, sobald die Pause vorbei ist.':ride.v<2.5?'Kommt, sobald du fährst.':api.work()?'Im Training kommt manches erst danach.':!api.quiet()?'Kommt, sobald das Laufende vorbei ist.':'';
/* Ein Knopf im Menü. tun liefert false oder einen Satz, wenn es nicht geklappt hat */
const taste=(name,tun,spaeter)=>el('button',{textContent:name,onclick(){ride.probe=true;let r;try{r=tun()}catch(e){console.error('Testen:',e);r='Das hat nicht geklappt.'}
 zeige(false);if(r===false||typeof r==='string')return say(r||'Geht gerade nicht.',7000);say('Ausgelöst: '+name+'. '+(typeof spaeter==='function'?spaeter():spaeter?warte():''),3000)}});

/* ================= Das Menü ================= */
const crew=()=>{const m=api.mannschaft(),c=self.crew;if(!m)return[];
 const ruf=(l,gegen,selbst)=>()=>{const r=m.jetzt(l,{gegen,selbst});return r===true?undefined:r},hier=()=>api.paused()?warte():ride.v<2.5?warte():'Dauert ein paar Sekunden.';
 const alle=c.figuren.filter(f=>f.platz!==c.wer).map(f=>f.platz),wuerfel=n=>()=>ruf([...alle].sort(()=>Math.random()-.5).slice(0,n),false)();
 return[['Crew begegnen',[taste('Alle zusammen: gleiche Richtung',ruf(alle,false),hier),taste('Alle zusammen: entgegen',ruf(alle,true),hier),taste('Zwei zufällige',wuerfel(2),hier),taste('Drei zufällige',wuerfel(3),hier),
   ...c.figuren.map(f=>{const selbst=f.platz===c.wer,n=f.name+(selbst?' (du selbst)':'');return[taste(n+': gleiche Richtung',ruf(f.platz,false,selbst),hier),taste(n+': entgegen',ruf(f.platz,true,selbst),hier)]}).flat(),taste('Alle wegschicken',()=>{m.leer()})]],
  ['Emote neben dir',m.mit.length?m.mit.flatMap(({f,b})=>f.emotes.concat(f.gruss).map(id=>taste(f.name+': '+(api.emoName(id)||'eigenes Emote'+(f.emotes.length>1?' '+(f.emotes.indexOf(id)+1):'')),()=>{const r=b.r;if(b.rival!=='crew:'+f.platz||r.busy)return'Gerade läuft schon ein Emote.';r.emote(id)}))):[el('p',{textContent:'Erst wenn jemand aus der Crew neben dir fährt.'})]]]};
const ei=(k,...a)=>()=>{const e=api.eggs();if(!e)return false;e.test.set(k,...a)};
const egg=f=>()=>{const e=api.eggs();if(!e)return false;f(e.test)};
const profi=(n,gegen)=>()=>{const p=api.profis();if(!p)return false;p.jetzt({n,gegen})};
const ereignis=k=>()=>{const e=api.events();if(!e)return false;if(!cfg.events)return'Schalte zuerst in den Einstellungen „Zufallsereignisse“ ein.';if(e.busy)return'Es läuft schon ein Ereignis.';
 let da=false;for(let i=0;i<20&&!da;i++)da=e.start(k); // ein Lieferauftrag würfelt das Ziel, nicht jedes passt
 if(!da)return{wetter:'Gerade läuft schon ein Wetterumschwung, oder du fährst unter einem Dach.',kurier:'Gerade ist kein Ziel passend nah: In den nächsten 6 km braucht es einen Ort oder ein Café. Fahr ein Stück weiter, ohne Training oder GPX-Strecke.',flucht:'Passt gerade nicht. Fahr in der Ebene oder leicht bergauf ein Stück weiter, ohne Training oder GPX-Strecke.'}[k]};
const MENU=()=>[...crew(),
 ['Trainer Jochen',[taste('Er fährt mit',()=>{const j=api.career()?.jochen;if(!j)return false;if(cfg.jochen===false)return'Schalte zuerst in den Einstellungen „Trainer Jochen“ ein.';j.jetzt()},true)]],
 ['Profis',[taste('Zug von hinten',profi(8,false),true),taste('Zug entgegen',profi(8,true),true),taste('Einzelner von hinten',profi(1,false),true),taste('Einzelner entgegen',profi(1,true),true)]],
 ['Ereignisse',[taste('Lieferauftrag',ereignis('kurier')),taste('Ausreißer',ereignis('flucht')),taste('Wetterumschwung',ereignis('wetter')),taste('Ortsschildsprint',()=>api.sprint())]],
 ['Unterwegs',[taste('Ziege',ei('goat',200)),taste('Oma',()=>{ei('granny',api.watt())()}),taste('Teufel',ei('devil')),taste('Schafherde',ei('flock')),taste('Huhn mit Küken',ei('hen')),taste('Schnecke',ei('snail')),taste('Geist',ei('ghost')),
  taste('Feuerspur',egg(t=>t.hot())),taste('Feuerwerk',egg(t=>t.party())),taste('UFO (nahe Schafen oder Kühen)',egg(t=>t.abduct())),taste('Vulkan (in seiner Nähe)',egg(t=>t.erupt())),taste('Seeungeheuer (nachts am See)',egg(t=>t.nessie()))]],
 ['Kostüm',[['Keins',''],['Tretauto','auto'],['Disco','party'],['Einrad','einrad'],['Delfin','delfin'],['Zipfelmütze','zwerg']].map(([n,id])=>taste(n,egg(t=>t.wear(id))))],
 ['Trinken und Essen',[taste('Du trinkst',()=>{api.durst.rest=0}),taste('Du isst',()=>{api.durst.hunger=0}),taste('Mitfahrer trinkt',()=>{api.durst.andere=0}),taste('Mitfahrer isst',()=>{api.durst.snack=0})]],
 ['Power-up',(()=>{const p=api.powerups();return p?[...Object.entries(p.KINDS).map(([k,v])=>taste(v.name,()=>{if(!cfg.powerups||cfg.wettkampf===false)return'Schalte zuerst in den Einstellungen „Power-ups“ ein.';p.have=k})),taste('Münzregen (nur Optik)',()=>p.rain())]:[]})()],
 ['Deine Emotes (auch nicht gekaufte)',self.emoteList.map(([id,n])=>taste(n,()=>api.emote(id)))]];
let stand='';
const lage=()=>(self.crew.wer||'')+'|'+(api.mannschaft()?.mit||[]).map(q=>q.f.platz).join('');
function baue(){stand=lage();const oben=box.scrollTop;box.style.bottom=Math.max(72,innerHeight-document.getElementById('bar').getBoundingClientRect().top+8)+'px'; // die Leiste ist je nach Gerät verschieden hoch

 box.replaceChildren(el('header',{},el('h3',{textContent:'Testmenü',style:'margin:0'}),el('button',{textContent:'Schließen',onclick:()=>zeige(false)})),
  el('p',{textContent:'Ausgelöste Ereignisse geben keine Münzen und kommen nicht ins Album. Das gilt bis zur nächsten Fahrt.'}),
  ...MENU().flatMap(([titel,l])=>l.length?[el('h3',{textContent:titel}),el('div',{className:'reihe'},...l)]:[]));box.scrollTop=oben}

/* ================= Jedes Bild ================= */
/* Während der Losfahrszene gibt es den Knopf nicht, sonst kämen sich beide Abläufe in die Quere */
let zeit=0;
return{tick(){
 if(ride.t<zeit)ride.probe=false;zeit=ride.t; // neue Fahrt
 const darf=TESTER.includes(self.crew?.wer)&&!api.lobby()&&!api.anfahrt();if(knopf.hidden===darf)knopf.hidden=!darf;
 if(!box.hidden){if(!darf)zeige(false);else if(lage()!==stand)baue()}}}};
}

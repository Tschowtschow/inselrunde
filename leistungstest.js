/* Leistungstest aus den Einstellungen. Die Kamera fährt an festen Orten ein Stück mit, die Fahrt selbst steht still, nichts davon wird gezählt.
   Kurz: vier Orte mit den Einstellungen, die gerade gelten. Gründlich: dreizehn Orte, und das auf fünf Grafikstufen von sparsam bis Ultra.

   Zwischenstände liegen in localStorage. Stürzt die App auf einer hohen Stufe ab, steht nach dem Neustart trotzdem da, was bis dahin gemessen wurde und wo es endete.
   Daneben liegt eine kleine Marke mit dem Ort, der gerade dran ist, und dem Abschnitt darin. Bleibt sie stehen, weist die Startseite darauf hin.
   Die eigenen Einstellungen bleiben unberührt: leistung.vorgabe gilt nur, solange der Test läuft.

   self.leistungstest(api) liefert {einstellungen(box)}. api, siehe index.html:
     el, dialog, bereit(ort) Ort anfahren, geladen() ob die Gegend fertig ist, zahlen() Dreiecke und Aufrufe, anfang(), schluss(), dunkel() ob die Grafik gerade fehlt */
{
const KEY='rennrad-test',MARKE='rennrad-test-ort',warte=ms=>new Promise(ok=>setTimeout(ok,ms));
/* id: Straße. d: Meter oder Anteil der Straße, 'osterhaven': am Ort. v: Tempo in m/s. gruppe: großes Feld davor. nacht, wetter: sonst ist es heiter und Mittag */
const KURZ=[{name:'Hafenstadt',id:'ring',d:0},{name:'Wald',id:'ring',d:.7},{name:'Osterhaven',id:'kueste',d:'osterhaven'},{name:'Nordland',id:'nord',d:.4}];
const ORTE=[{name:'Hafenstadt',id:'ring',d:0},{name:'Osterhaven',id:'kueste',d:'osterhaven'},{name:'Riesenwald',id:'wald',d:22900},{name:'Pilzwald',id:'wald',d:7600},{name:'Kegelberge',id:'kegel',d:20100},{name:'Fjordküste',id:'kueste',d:34350},
 {name:'Unterwasser',id:'riffbogen',d:.5},{name:'Frankfurt',id:'mainring',d:1950},{name:'Große Gruppe',id:'ring',d:15250,gruppe:true},{name:'Schnelle Abfahrt',id:'kegel',d:8300,v:22,dauer:6},{name:'Frankfurt, Nacht und Regen',id:'mainring',d:700,nacht:true,wetter:'regen'},
 {name:'Herbsthügel',id:'hirsch',d:200,neu:true},{name:'Hochpass',id:'stelvio',d:10800,neu:true}];
/* neu: Diese Orte kamen mit Phase 2 dazu und stehen deshalb am Schluss. Der Schnitt im Bericht rechnet ohne sie, so bleibt er mit älteren Ergebnissen vergleichbar */
const NEU=new Set(ORTE.filter(o=>o.neu).map(o=>o.name)),ALT=ORTE.length-NEU.size;
/* [Name, [Detailtiefe, Sichtweite, Auflösung]], Nummern wie in leistung.js. Von unten nach oben: Kommt das Gerät nicht mehr mit, sind die unteren Stufen schon gemessen */
const STUFEN=[['Gering',[0,0,0]],['Mittel',[1,2,2]],['Hoch',[2,3,3]],['Sehr hoch',[3,4,4]],['Ultra',[4,4,5]]];
const RUHE=1.5,LADEN=9,MESSEN=4,ZU_LANGSAM=8; // Sekunden: mindestens einschwingen, höchstens auf die Gegend warten, messen. Unter so vielen Bildern je Sekunde endet der Test
const SEKUNDEN=ORTE.reduce((s,o)=>s+(o.dauer||MESSEN)+RUHE+1,0),minuten=stufen=>Math.round(stufen*SEKUNDEN/60); // SEKUNDEN: je Stufe
/* Der gründliche Test läuft auf den gewählten Stufen, ohne Wahl auf allen. Vorwahl für Tests per Adresse, etwa ?stufen=hoch,sehr-hoch */
const schlicht=n=>n.toLowerCase().replace(/[^a-zäöü]/g,''),VORWAHL=(new URLSearchParams(location.search).get('stufen')||'').split(',').map(schlicht),
 gewaehlt=new Set(STUFEN.map(s=>s[0]).filter(n=>VORWAHL.includes(schlicht(n))));
if(!gewaehlt.size)for(const[n]of STUFEN)gewaehlt.add(n);

self.leistungstest=api=>{
const{el,dialog}=api,L=self.leistung,zahl=(v,n=0)=>v.toFixed(n).replace('.',','),mittel=l=>l.reduce((a,b)=>a+b,0)/l.length;
/* Speicherstand in wenigen Zahlen, für die Marke */
const stand=()=>{const z=api.zahlen(),h=performance.memory?.usedJSHeapSize;return{geo:z.geometrien,tex:z.texturen,prog:z.programme,...h?{heap:Math.round(h/1e6)}:{}}};
document.head.append(el('style',{textContent:`#gfxTab{overflow-x:auto;margin:12px 0}#gfxTab[hidden]{display:none}#gfxTab table{border-collapse:collapse;width:100%;font-size:15px;font-variant-numeric:tabular-nums}
#gfxTab th,#gfxTab td{padding:6px 5px;border-top:2px solid #f3dfbd;text-align:right;line-height:1.15}#gfxTab th:first-child{text-align:left;padding-left:0}#gfxTab thead th{border:0;font-size:13px}@media(max-width:480px){#gfxTab table{font-size:14px}#gfxTab th,#gfxTab td{padding:6px 3px}#gfxTab tr>:last-child{padding-right:0}#gfxTab thead th{font-size:12px}#gfxTab td{min-width:24px}}#gfxTest>p small{display:block;font-weight:500;font-size:15px;margin-top:4px}#gfxTest>p{margin:12px 0}
#gfxTab .gut{color:#17693f;font-weight:700}#gfxTab .geht{color:#8a5a00;font-weight:700}#gfxTab .lahm{color:#b52c10;font-weight:700}#gfxTab caption{text-align:left;font-size:14px;padding-bottom:4px}
#probe{width:max-content;max-width:calc(100vw - 24px)}#probe p span{display:block;font-size:14px;opacity:.85}
#testende{display:grid;gap:8px;width:100%;padding:10px 12px 12px;border-radius:14px;background:var(--ink);color:#fff;text-align:center}.foot #testende p{padding:0;background:none}#testende>div{display:flex;gap:8px}
.foot #testende button{flex:1;width:auto;min-height:44px;padding:0 8px;border-radius:10px;font-size:17px;box-shadow:none;background:var(--paper);color:var(--ink)}#gfxTest>[role=status]{scroll-margin-top:110px}`}));
const merke=s=>{try{s?localStorage.setItem(KEY,JSON.stringify(s)):localStorage.removeItem(KEY)}catch{}};
const marke=m=>{try{m?localStorage.setItem(MARKE,JSON.stringify(m)):localStorage.removeItem(MARKE)}catch{}};
const liesMarke=()=>{try{const m=JSON.parse(localStorage.getItem(MARKE));return Number.isInteger(m?.n)&&Number.isInteger(m.von)&&typeof m.ort==='string'?m:null}catch{return null}};
/* p: in welchem Abschnitt der Ort gerade ist */
const ABSCHNITT={bau:'während der Ort gebaut wurde',mess:'während gemessen wurde',fertig:'nach dem Messen'};
const lies=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));return Array.isArray(s?.stufen)&&s.stufen.every(q=>typeof q.name==='string'&&Array.isArray(q.orte)&&q.orte.every(m=>typeof m?.name==='string'&&['fps','p95','max','js','gpu','dreiecke','aufrufe'].every(k=>Number.isFinite(m[k]))))?s:null}catch{return null}};

/* ================= Messen ================= */
/* Misst einen Ort. Ging zwischendurch der Bildschirm aus, wird er wiederholt. null: abgebrochen oder die Grafik ist weg */
const miss=async(o,aus,gebaut)=>{for(;;){
 while(document.hidden&&!aus())await warte(200);
 if(aus()||!api.bereit(o))return null;let weg=false,bilder=0,ladezeit=null;const stop=()=>aus()||(weg||=document.hidden),t=performance.now();
 /* ladezeit: wann die Gegend fertig war. Erst nach ein paar Bildern gefragt, vorher steht noch gar nichts auf der Liste */
 const zaehl=()=>{if(++bilder<4)requestAnimationFrame(zaehl)},schau=()=>{if(ladezeit===null&&bilder>=4&&api.geladen())ladezeit=performance.now()-t};requestAnimationFrame(zaehl);
 while(!stop()&&(performance.now()-t<RUHE*1000||!api.geladen()&&performance.now()-t<LADEN*1000)){await warte(100);schau()}
 const fertig=api.geladen();gebaut?.();L.beginn();const a=performance.now();while(!stop()&&performance.now()-a<(o.dauer||MESSEN)*1000)await warte(100);
 const m=L.ende();if(aus())return null;if(weg)continue;const heap=performance.memory?.usedJSHeapSize;return m&&{name:o.name,...m,laden:Math.round(a-t),fertig,ladezeit:fertig?Math.round(ladezeit??a-t):null,...api.zahlen(),...heap?{heap:Math.round(heap/1e6)}:{},verluste:L.verluste}}};
let wach=null;const bleibWach=async()=>{try{wach=await navigator.wakeLock.request('screen')}catch{}},sichtbar=()=>{if(!document.hidden)bleibWach()};
const lauf=async(gross,zeigen,abbruch)=>{const aus=()=>abbruch()||api.dunkel(),s={gross,orte:gross?ORTE.length:KURZ.length,version:await L.kennung(),stufen:[],laeuft:'',...L.schalter?{schalter:L.schalter}:{}},orte=gross?ORTE:KURZ,liste=gross?STUFEN.filter(q=>gewaehlt.has(q[0])):[['',null]],n=orte.length*liste.length;let i=0;
 if(liste.length<STUFEN.length&&gross)s.wahl=liste.map(q=>q[0]);
 L.testet=true;api.anfang();await bleibWach();document.addEventListener('visibilitychange',sichtbar);
 try{for(const[name,werte]of liste){L.vorgabe=werte;const q={name,zeile:L.zeile(),bild:'',orte:[]};s.stufen.push(q);
   for(const o of orte){zeigen(++i,n,name,o.name);s.laeuft=[name,o.name].filter(Boolean).join(', ');
    const merk=p=>gross&&marke({n:i,von:n,stufe:name,ort:o.name,p,sp:stand()});if(gross){merke(s);merk('bau')}
    const m=await miss(o,aus,()=>merk('mess'));if(!m){s.ende=api.dunkel()?'grafik':'abbruch';return s}
    q.orte.push(m);const g=L.groesse();q.bild=g.breite+'×'+g.hoehe;if(gross){merke(s);merk('fertig')}
    if(gross&&m.fps<ZU_LANGSAM){s.ende='langsam';return s}}}
  s.laeuft='';return s}
 finally{document.removeEventListener('visibilitychange',sichtbar);wach?.release?.().catch(()=>{});wach=null;L.ende();L.vorgabe=null;L.testet=false;api.schluss();
  s.stufen=s.stufen.filter(q=>q.orte.length);if(gross){merke(s.stufen.length?s:null);marke(null)}}};

/* ================= Auswerten ================= */
const ENDE={langsam:'Beendet, weil es ab hier zu langsam wurde: ',grafik:'Das Gerät hat die Grafik abgeschaltet bei: ',abbruch:'Abgebrochen bei: '},
 schluss=s=>s.laeuft?(ENDE[s.ende]||'Die App wurde beendet bei: ')+s.laeuft+'.'+(s.ende?'':absturz(s.absturz)):'';
const absturz=a=>{if(!Number.isFinite(a?.n))return'';const p=a.sp||{},l=[Number.isFinite(p.heap)&&'JS '+p.heap+' MB',Number.isFinite(p.geo)&&'Geometrien '+p.geo,Number.isFinite(p.tex)&&'Texturen '+p.tex,Number.isFinite(p.prog)&&'Programme '+p.prog].filter(Boolean);
 return` Messung ${a.n} von ${a.von}${ABSCHNITT[a.p]?', '+ABSCHNITT[a.p]:''}.${l.length?' Zuletzt gemerkt: '+l.join(', ')+'.':''}`};
const flott=q=>q.orte.every(m=>m.fps>=50),schnitt=q=>{const l=q.orte.filter(m=>!NEU.has(m.name));return mittel((l.length?l:q.orte).map(m=>m.fps))},schwach=q=>q.orte.reduce((a,b)=>b.fps<a.fps?b:a);
const satz=s=>{if(!s.gross){const f=schnitt(s.stufen[0]),ziel=L.jetzt.fps===30?27:50;return(f>=ziel?'Läuft flüssig':f>=ziel*.6?'Läuft brauchbar, aber nicht ganz flüssig':'Läuft zu langsam')+`, im Schnitt ${zahl(f)} Bilder pro Sekunde.`+(f<ziel&&L.selbst()?' Stell alles auf „Automatisch“, dann wird die Grafik angepasst.':'')}
 const fertig=s.stufen.filter(q=>q.orte.length===(s.orte||ALT));let gut=null;for(const q of fertig){if(!flott(q))break;gut=q}
 return gut?gut.name==='Ultra'?'Läuft überall flüssig, auch auf Ultra.':'Läuft überall flüssig'+(gut.name==='Gering'?', aber nur auf der Stufe':' bis zur Stufe')+' „'+gut.name+'“.':fertig.length?'Schon auf der Stufe „'+fertig[0].name+'“ gibt es Orte unter 50 Bildern pro Sekunde. Am langsamsten: '+schwach(fertig[0]).name+'.':'Der Test kam nicht über die erste Stufe hinaus.'};
/* Die vorderen Angaben bleiben, wie sie immer waren, alles Neue steht dahinter. Ergebnisse von früher haben es nicht */
const zeile=m=>`${m.name}: ${zahl(m.fps)} Bilder/s, 95 % unter ${zahl(m.p95)} ms, längstes ${zahl(m.max)} ms, Rechnen ${zahl(m.js,1)} ms${m.gpu?', Zeichnen '+zahl(m.gpu,1)+' ms':''}, ${zahl(m.dreiecke/1000)} Tsd. Dreiecke, ${m.aufrufe} Aufrufe`
 +(Number.isFinite(m.p99)?`, Median ${zahl(m.p50,1)} ms, P95 ${zahl(m.p95,1)} ms, P99 ${zahl(m.p99,1)} ms, 1-%-Low ${zahl(m.low1)} Bilder/s`:'')
 +(Number.isFinite(m.laden)&&typeof m.fertig==='boolean'?m.fertig?`, fertig nach ${zahl((m.ladezeit??m.laden)/1000,1)} s`:`, noch im Aufbau nach ${zahl(m.laden/1000,1)} s`:'')
 +(Number.isFinite(m.programme)?`, Geometrien ${m.geometrien}, Texturen ${m.texturen}, Programme ${m.programme}`:'')+(Number.isFinite(m.heap)?`, JS-Speicher ${m.heap} MB`:'')+(m.verluste?`, Grafik bisher verloren ${m.verluste}×`:'');
const text=s=>{const[kopf,fuss]=L.rahmen(s.version||'älterer Stand, ohne Kennung gemessen');return[...kopf,...s.schalter?['Testschalter: '+s.schalter]:[],...Array.isArray(s.wahl)?['Geprüfte Stufen: '+s.wahl.join(', ')]:[],
 ...s.stufen.flatMap(q=>[...s.gross?['',`== ${q.name}: im Schnitt ${zahl(schnitt(q))} Bilder/s${q.orte.some(m=>NEU.has(m.name))?` (die ersten ${ALT} Orte, wie früher)`:''}, am wenigsten ${zahl(schwach(q).fps)} (${schwach(q).name})`,q.zeile+', gezeichnet '+q.bild]:['Gezeichnet: '+q.bild],...q.orte.map(zeile)]),...s.gross?['']:[],...schluss(s)?[schluss(s)]:[],...fuss].join('\n')};
const tabelle=s=>{const art=f=>f>=50?'gut':f>=30?'geht':'lahm',kopf=el('tr',{},el('th',{textContent:'Ort',scope:'col'}),...s.stufen.map(q=>el('th',{textContent:q.name,scope:'col'})));
 return el('table',{},el('caption',{textContent:'Bilder pro Sekunde, 60 ist das Höchste'}),el('thead',{},kopf),el('tbody',{},...ORTE.filter(o=>s.stufen.some(q=>q.orte.some(m=>m.name===o.name))).map(o=>el('tr',{},el('th',{textContent:o.name,scope:'row'}),
  ...s.stufen.map(q=>{const m=q.orte.find(m=>m.name===o.name);return el('td',m?{textContent:zahl(m.fps),className:art(m.fps)}:{textContent:'–'})})))))};

/* ================= Knöpfe und Ergebnis in den Einstellungen ================= */
return{einstellungen(box){
 const kurz=el('button',{type:'button',textContent:'Kurzer Test (30 s)'}),lang=el('button',{type:'button'}),copy=el('button',{type:'button',textContent:'Ergebnis kopieren',hidden:true}),
  msg=el('p',{}),tab=el('div',{id:'gfxTab',hidden:true}),out=el('div',{id:'gfxOut'}),mehr=el('details',{hidden:true},el('summary',{textContent:'Alle Messwerte'}),out);msg.setAttribute('role','status');tab.tabIndex=0;tab.setAttribute('aria-label','Ergebnis nach Ort und Grafikstufe');
 const zeige=(s,vorher='')=>{const leer=!s.stufen.length;msg.textContent=[vorher,leer?'':satz(s),schluss(s)].filter(Boolean).join(' ');out.textContent=text(s);mehr.hidden=copy.hidden=false;tab.hidden=leer||!s.gross;tab.replaceChildren(...s.gross&&!leer?[tabelle(s)]:[])};
 /* Mindestens eine Stufe bleibt gewählt */
 const wahl=el('div',{className:'opts gfx',role:'group'},...STUFEN.map(([n])=>{const b=el('button',{type:'button',textContent:n,onclick(){if(!gewaehlt.has(n))gewaehlt.add(n);else if(gewaehlt.size>1)gewaehlt.delete(n);neu()}});return b}));
 const neu=()=>{lang.textContent=`Gründlicher Test (${minuten(gewaehlt.size)} min)`;for(const b of wahl.children)b.setAttribute('aria-pressed',gewaehlt.has(b.textContent))};neu();wahl.setAttribute('aria-label','Grafikstufen im gründlichen Test');
 const start=async gross=>{if(gross)tafel?.remove();let stop=false;const t=el('p',{}),x=el('button',{type:'button',textContent:'Abbrechen',onclick(){stop=true}}),leiste=el('div',{id:'probe'},t,x);dialog.append(leiste);x.focus();const zu=e=>{e.preventDefault();stop=true};dialog.addEventListener('cancel',zu);let s=null;
  try{s=await lauf(gross,(i,n,stufe,ort)=>t.replaceChildren(stufe?`Stufe ${stufe}: ${ort}`:ort,el('span',{textContent:`${i} von ${n}${gross?', bitte die App offen lassen':''}`})),()=>stop)}catch(e){L.notiere('Test',e);console.error('Leistungstest:',e)}finally{leiste.remove();dialog.removeEventListener('cancel',zu)}
  if(s?.stufen.length)zeige(s);else msg.textContent='Der Test wurde abgebrochen.';(gross?lang:kurz).focus();msg.scrollIntoView({block:'nearest'})};
 kurz.onclick=()=>start(false);lang.onclick=()=>start(true);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Kopiert'}catch{mehr.open=true;getSelection().selectAllChildren(out);copy.textContent='Markiert, bitte selbst kopieren'}setTimeout(()=>copy.textContent='Ergebnis kopieren',2500)};
 box.append(el('p',{},el('b',{textContent:'Leistung testen'}),el('small',{textContent:'Der gründliche Test fährt dreizehn Orte auf den gewählten Grafikstufen ab. Danach gelten wieder deine Einstellungen.'})),wahl,el('div',{className:'bar'},kurz,lang),msg,tab,el('div',{className:'bar'},copy),mehr);
 /* Steht die Marke noch, wurde die App mitten im gründlichen Test beendet. Was sie weiß, kommt in den Bericht, denn sie selbst verschwindet mit dem Hinweis */
 const alt=lies(),m=liesMarke(),jaeh=m&&alt&&!alt.ende;if(jaeh&&!alt.absturz){alt.absturz={n:m.n,von:m.von,p:m.p,sp:m.sp};merke(alt)}
 if(alt&&(alt.absturz||alt.stufen.some(q=>q.orte.length))){alt.stufen=alt.stufen.filter(q=>q.orte.length);zeige(alt,'Dein letzter gründlicher Test:')}
 let tafel=null;const fuss=jaeh&&document.querySelector('#start .foot');
 if(fuss){const zu=el('button',{type:'button',textContent:'Schließen',onclick(){marke(null);tafel.remove()}}),
   zum=el('button',{type:'button',textContent:'Bericht ansehen',onclick(){document.getElementById('bSetStart').click();mehr.open=true;setTimeout(()=>msg.scrollIntoView({block:'start'}),100)}});
  tafel=el('div',{id:'testende'},el('p',{textContent:`Der Leistungstest endete bei: Messung ${m.n}, ${[m.stufe,m.ort].filter(Boolean).join(', ')}`}),el('div',{},zum,zu));tafel.setAttribute('role','status');fuss.prepend(tafel)}
}}};
}

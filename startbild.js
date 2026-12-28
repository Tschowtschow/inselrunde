/* Der Startbildschirm steht sofort da, die Insel entsteht dahinter. Wird gleich zu Beginn der Seite geladen, direkt nach accounts.js.

   Bis die Insel fertig ist, liegt ein Standbild über der leeren 3D-Ansicht: das zuletzt gesehene Startbild dieses Accounts, beim ersten Mal
   start-quer.webp oder start-hoch.webp. Auch die Karte der gewählten Strecke wird vom letzten Mal gezeigt. Beides liegt in einer eigenen IndexedDB.
   Die Vorgaben für den ersten Start malt werkzeug/start/bilder.mjs.

   zeigen()          Menü einblenden, sobald es vollständig ausgefüllt ist
   karte(id)         gemerkte Streckenkarte eintragen, liefert false, wenn es für diese Strecke keine gibt
   fertig()          die Insel steht: Standbild ausblenden und den vorgemerkten Knopf drücken
   fehler()          die Insel kommt nicht: die Meldung in #loadmsg sichtbar machen
   merken(o)         für den nächsten Start: {key, foto(), karte(), karriere}, einmal je Änderung von key */
self.startbild=(()=>{
const $=i=>document.getElementById(i),body=document.body,box=$('still');
const VORGABE={id:'ring',len:'16,5 km · 342 Höhenmeter',view:'0 0 960 352',map:'<image href="start-karte.webp?v=1" width="960" height="352"/>',prof:'<path d="M0,100L0,97.9L12,98.0L24,97.9L36,97.5L48,96.9L60,96.3L72,95.8L84,95.2L96,94.7L108,93.9L120,92.4L132,90.4L144,88.8L156,87.8L168,87.9L180,88.8L192,88.1L204,85.7L216,82.5L228,78.8L240,74.9L252,70.9L264,67.3L276,63.3L288,59.6L300,55.3L312,51.1L324,46.9L336,43.5L348,42.2L360,45.3L372,51.0L384,57.5L396,63.3L408,70.2L420,77.2L432,83.2L444,88.4L456,92.2L468,95.0L480,96.7L492,97.4L504,97.5L516,96.7L528,94.8L540,91.8L552,88.0L564,83.6L576,78.3L588,72.2L600,67.8L612,61.7L624,56.7L636,51.3L648,45.2L660,40.8L672,34.1L684,29.0L696,22.6L708,16.2L720,12.4L732,13.9L744,17.7L756,22.0L768,26.5L780,30.4L792,33.3L804,34.6L816,35.5L828,40.2L840,46.6L852,53.4L864,60.6L876,68.3L888,74.2L900,79.7L912,84.7L924,88.9L936,92.4L948,94.7L960,96.3L972,97.2L984,97.7L996,97.9L1000,100Z" fill="#fff6e6"/>'};
const who=self.accounts?.id||'';
const open=()=>new Promise((ok,no)=>{const q=indexedDB.open('inselrunde-start',1);q.onupgradeneeded=()=>q.result.createObjectStore('bild');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>no(q.error)});
const use=async(mode,f)=>{const d=await open();try{return await new Promise((ok,no)=>{const t=d.transaction('bild',mode),q=f(t.objectStore('bild'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})}finally{d.close()}};
const karriere=()=>last?.karriere||'Missionen und Rennen'; // Untertitel der Karriere, bis sie geladen ist
let last=null,url='',laden=true,wish=null,tour='',tot=false; // tot: die Insel kommt nicht mehr

/* Standbild */
const show=src=>{if(!laden&&!tot)return;const i=new Image;i.alt='';i.onload=()=>i.classList.add('da');i.src=src;box.append(i)};
const got=(async()=>{try{last=await Promise.race([use('readonly',b=>b.get(who)),new Promise(ok=>setTimeout(ok,400))])||null}catch(e){console.warn('Startbild:',e?.message)}
  show(last?.foto?url=URL.createObjectURL(last.foto):(innerWidth<innerHeight?'start-hoch':'start-quer')+'.webp?v=1');if(tour)karte(tour);$('oCareer').textContent=karriere()})();

/* Menü */
const zeigen=()=>got.then(()=>body.classList.remove('boot'));
addEventListener('load',()=>setTimeout(zeigen)); // falls ein Skript scheitert, bleibt das Menü trotzdem nicht unsichtbar
const karte=id=>{tour=id;const k=last?.karte?.id===id?last.karte:id===VORGABE.id?VORGABE:null;if(!k||!laden)return!!k;
  const m=$('oMap');if(m.dataset.vor!==id){m.dataset.vor=id;m.setAttribute('viewBox',k.view);m.setAttribute('preserveAspectRatio','xMidYMid '+(k===VORGABE&&m.clientWidth/m.clientHeight>960/352?'meet':'slice'));m.style.background=k.bg||'';m.innerHTML=k.map;$('oProf').innerHTML=k.prof}
  $('oLen').textContent=k.len;return true};

/* Knöpfe, die die Insel brauchen, merken sich den Druck, solange sie noch entsteht */
const LATER={sGo:'Es geht gleich los.',bRoute:'Die Strecken öffnen sich gleich.',bTempo:'Die Tempogruppen öffnen sich gleich.',bCareer:'Die Karriere öffnet sich gleich.',bGarageStart:'Die Garage öffnet sich gleich.',bShopStart:'Der Shop öffnet sich gleich.',bFreunde:'„Mit Freunden“ öffnet sich gleich.'};
const ask=b=>{wish?.removeAttribute('aria-busy');wish=b;b?.setAttribute('aria-busy',true);const g=$('sGo');if(b===g)g.textContent='Gleich geht es los …';else if(g.dataset.text)g.textContent=g.dataset.text;$('loadmsg').textContent=b?LATER[b.id]:'Die Insel lädt im Hintergrund.'};
$('start').addEventListener('click',e=>{const b=e.target.closest('button');if(!laden||!b)return;
  if(!LATER[b.id])return void(wish&&ask(null)); // etwas anderes gewählt: nichts mehr vormerken
  e.stopImmediatePropagation();e.preventDefault();if(wish!==b)ask(b)},true);
const ende=()=>{laden=false;body.classList.remove('laedt');wish?.removeAttribute('aria-busy');const b=wish;wish=null;return b};
const frames=n=>new Promise(ok=>{const f=()=>n--?requestAnimationFrame(f):ok();f()});
const weg=()=>{box.classList.add('weg');setTimeout(()=>{box.remove();if(url)URL.revokeObjectURL(url)},900)};

/* Für den nächsten Start */
let key='',timer=0;
const klein=c=>new Promise(ok=>{const k=Math.min(1,1600/Math.max(c.width,c.height)),q=document.createElement('canvas');q.width=c.width*k;q.height=c.height*k;q.getContext('2d').drawImage(c,0,0,q.width,q.height);q.toBlob(ok,'image/jpeg',.82)});
const merken=o=>{if(laden||o.key===key)return;key=o.key;clearTimeout(timer);timer=setTimeout(async()=>{try{
    const c=o.foto(),foto=c?await klein(c):last?.foto,k=o.karte()||last?.karte;last={foto,karte:k,karriere:o.karriere};
    const da=new Set(self.accounts?.list.map(a=>a.id)||['']);
    await use('readwrite',b=>{b.put(last,who);const q=b.getAllKeys();q.onsuccess=()=>{for(const a of q.result)if(!da.has(a))b.delete(a)}}); // gelöschte Accounts räumen mit auf
  }catch(e){console.warn('Startbild:',e?.message)}},2500)};
return{zeigen,karte,merken,get karriere(){return karriere()},
  text(t){const g=$('sGo');g.dataset.text=t;if(wish!==g)g.textContent=t},
  async fertig(){await frames(2);const b=ende();weg();if(b&&!b.hidden&&!b.disabled&&!document.querySelector('dialog[open]'))b.click()},
  get tot(){return tot},
  fehler(){tot=true;ende();for(const id in LATER)$(id).disabled=true;zeigen()}};
})();

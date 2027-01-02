/* Ladebildschirm: ein Rennrad, dessen Räder sich gleichmäßig drehen, darunter wechselnde Sprüche. Verdeckt alles, bis das Menü sofort reagiert.
   Wird gleich zu Beginn der Seite geladen.

   fertig()   die Insel steht: die ersten Bilder abwarten, dann das Menü zeigen
   fehler()   die Insel kommt nicht: Menü mit der Meldung in #loadmsg zeigen, Knöpfe für die Insel sperren

   reise(an)  dieselbe Ansicht beim Ortswechsel, mit Balken, siehe ortswechsel.js. stand(k): so viel ist geschafft, 0 bis 1

   Beim Bauen steht die Seite immer wieder bis zu einigen Sekunden still. Deshalb hängt hier nichts am Fortschritt, und es bewegen sich nur
   transform und opacity als CSS-Animation auf eigenen Elementen: Die zeichnet der Browser auch dann weiter. */
self.ladebild=(()=>{
const $=i=>document.getElementById(i),body=document.body,box=$('lade');
const SPRUECHE=['Das Rad wird aus dem Keller geholt','Berge werden aufgeschüttet','Straßen werden asphaltiert','Das Meer läuft ein','Bäume werden gepflanzt','Cafés stellen die Stühle raus','Mitfahrer pumpen ihre Reifen auf','Jochen sucht seine Trillerpfeife','Ortsschilder werden aufgestellt','Die Sonne wird angeknipst','Noch schnell die Kette ölen','Kühe werden auf die Weide gebracht'];
const JE=2.6; // Sekunden je Spruch, passend zu den Keyframes ladeS in index.html
for(let i=SPRUECHE.length;i>1;){const j=Math.random()*i--|0;[SPRUECHE[i],SPRUECHE[j]]=[SPRUECHE[j],SPRUECHE[i]]}
$('ladeT').append(...SPRUECHE.map((t,i)=>{const e=document.createElement('p');e.textContent=t;e.style.animationDelay=i*JE+'s';e.style.animationDuration=SPRUECHE.length*JE+'s';return e}));

let vorbei=false,reise_=false;
/* Die Ansicht hängt zwischen zwei Fahrten nicht im Dokument, sonst drehten sich die Räder unsichtbar weiter */
const balken=document.createElement('div');balken.id='ladeB';balken.setAttribute('role','progressbar');balken.setAttribute('aria-label','Fortschritt');balken.append(document.createElement('i'));
const stand=k=>{balken.firstChild.style.transform='scaleX('+k.toFixed(3)+')';balken.setAttribute('aria-valuenow',Math.round(k*100))};
const reise=an=>{if(an===reise_)return;reise_=an;if(an){stand(0);box.setAttribute('aria-label','Die Umgebung wird geladen');box.append(balken);box.classList.remove('weg');box.classList.add('reise');body.append(box)}else{stand(1);box.classList.add('weg');setTimeout(()=>{if(!reise_)box.remove()},450)}};
const weg=()=>{vorbei=true;body.classList.remove('laedt');$('start').inert=false;box.classList.add('weg');setTimeout(()=>{if(!reise_)box.remove()},600)};
const fehler=()=>{for(const b of document.querySelectorAll('#bRoute,#bTempo,#bCareer,#bGarageStart,#bShopStart,#bFreunde,#sGo'))b.disabled=true;if(!vorbei)weg()};
$('start').inert=true;
let lebt=false; // das Hauptskript ist bis zum Bauen gekommen
addEventListener('load',()=>setTimeout(()=>{if(lebt||vorbei)return;$('loadmsg').textContent='Die Inselrunde konnte nicht starten. Bitte neu laden.';fehler()},8000)); // ein Skript ist gescheitert
try{localStorage.removeItem('rennrad-ladezeit');indexedDB.deleteDatabase('inselrunde-start')}catch{} // Reste früherer Fassungen
return{fehler,reise,stand,baut(){lebt=true},
  async fertig(){for(let i=0;i<3;i++)await new Promise(ok=>requestAnimationFrame(ok));weg()}}; // die ersten Bilder dauern am längsten, erst danach reagiert das Menü sofort
})();

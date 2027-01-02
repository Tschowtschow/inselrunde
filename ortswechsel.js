/* Ortswechsel: Zwischen „woanders hingesetzt“ und „weiterfahren“ liegt die Ladeansicht (ladebild.js), bis die neue Umgebung wirklich fertig ist. Danach stockt nichts mehr.

   Die Fahrt läuft darunter weiter: tick() rechnet, zeichnet auf und hört auf den Trainer wie immer, nur gezeichnet wird solange nicht. Jeder Schritt gibt das Bild nach wenigen Millisekunden wieder frei.

   Ausgelöst wird er von selbst, wenn das Auge außerhalb der Startseite um mehr als WEIT Meter springt, oder wenn beim Losfahren in der Nähe noch gebaut, geladen oder übersetzt wird.
   Schritte, in dieser Reihenfolge:
   1 zeigen      zwei Bilder Geduld, damit die Ansicht steht, bevor gerechnet wird
   2 bauen       Gelände, Straßen, Wald und Stadt in der Nähe, in kleinen Stücken. Danach einmal der gewöhnliche Sprung: Gras, Bäume, Schatten
   3 laden       Formen und Bilder der Landschaft (ASSETS), danach noch einmal bauen und springen, denn das Geladene ersetzt Gebautes
   4 übersetzen  alle Shader, auch die Blendfassungen aus weich.js, und warten, bis der Treiber fertig ist
   5 hochladen   Bilder, dann ein Rundblick in vier Richtungen: Damit liegen alle Formen auf der Grafikkarte. Zuletzt zeichnet jedes Material einmal, auch in der Blendfassung, sonst stockt es später beim ersten Mal
   6 probieren   gewöhnliche Bilder, bis acht hintereinander gleichmäßig liefen (auf langsamen Geräten heißt das: keines fällt aus der Reihe)
   Der Balken zeigt erledigte von allen Schritten, nie zurück. Jeder Schritt hat eine Frist, spätestens nach GRENZE Sekunden geht es weiter */
self.ortswechsel=({T,S,C,R,bild,bau,sanft,offen,fps})=>{
const WEIT=250,GRENZE=30,FRIST=[1,12,14,10,4,3],GEWICHT=[0,.3,.2,.25,.15,.1];
let an=null,ort=null,wegVon=null;const mitte=l=>l.reduce((a,b)=>a+b,0);
const los=e=>{an={p:0,n:0,t:0,zeit:0,soll:0,zeigt:0,art:null,gesprungen:0,start:performance.now()};ASSETS&&(ASSETS.eile=true);bild.reise(true);sanft?.hart()};
const ASSETS=self.ASSETS;
const ende=()=>{if(!an)return;const a=an;an=null;if(ASSETS)ASSETS.eile=false;sanft?.hart();api.letzter={ms:Math.round(performance.now()-a.start),phasen:a.phasen};bild.reise(false)};
const weiter=()=>{(an.phasen??=[]).push(Math.round(performance.now()-an.start));an.p++;an.n=an.t=0;an.soll=an.ruhe=0};
const balken=k=>{const v=mitte(GEWICHT.slice(0,an.p))+(GEWICHT[an.p]||0)*Math.min(1,Math.max(0,k));if(v>an.zeigt){an.zeigt=v;bild.stand(v)}};
/* erledigt von insgesamt: Die Gesamtzahl wächst, wenn unterwegs Arbeit dazukommt */
const anteil=rest=>{an.soll=Math.max(an.soll,rest);return an.soll?1-rest/an.soll:1};
const bilder=function*(){const da=new Set();for(const o of S.children){if(!o.visible)continue;const l=[];o.traverse(q=>{if(q.material)l.push(...[q.material].flat())});for(const m of l)for(const k of['map','normalMap','roughnessMap','emissiveMap','alphaMap','aoMap'])if(m[k]?.image&&!da.has(m[k])){da.add(m[k]);yield m[k]}}};
/* Rundblick mit eigener Kamera: vorn bis zum Horizont, sonst 1500 m. Auch was sicht.js gerade hinter Hügeln versteckt, kommt so auf die Grafikkarte */
let rund=null;const rundblick=i=>{const K=rund??=new T.PerspectiveCamera(100,1,.1,1500);K.position.copy(C.position);const d=C.getWorldDirection(new T.Vector3()).setY(0).normalize().applyAxisAngle(new T.Vector3(0,1,0),i*Math.PI/2);K.far=i?1500:C.far;K.near=C.near;K.layers.enableAll();K.updateProjectionMatrix();K.lookAt(d.multiplyScalar(10).add(K.position));K.updateMatrixWorld();R.render(S,K)};
let zaun=null;const gl=R.getContext(),karteFertig=()=>{if(!zaun)return true;const s=gl.clientWaitSync(zaun,0,0);if(s===gl.TIMEOUT_EXPIRED)return false;gl.deleteSync(zaun);zaun=null;return true};
const api={get an(){return!!an},letzter:null,ende,
 /* Am Anfang jedes Bilds der Welt. e: Auge, sprung: Die Welt wollte gerade neu aufbauen. true: Sie soll damit noch warten */
 vor(e,sprung,{startseite,sonst}){
  if(startseite||sonst){if(an)ende();ort=ort||new T.Vector3();ort.copy(e);wegVon=startseite?true:null;return false}
  const weg=ort?ort.distanceTo(e):0;(ort??=new T.Vector3()).copy(e);
  if(!an){const lief=wegVon;wegVon=null;if(!(sprung&&weg>WEIT||lief&&(sprung||bau.rest(true)||offen()||ASSETS?.laedt())))return false;los(e)}
  return an.p<2&&!an.springt},
 /* Nach der Arbeit der Welt. springe(): der gewöhnliche Sprung im nächsten Bild */
 nach(springe){if(!an)return;const jetzt=performance.now(),dt=Math.min(.5,(jetzt-(an.vor||jetzt))/1000);an.vor=jetzt;an.zeit+=dt;an.t+=dt;an.n++;sanft?.hart();if(an.zeit>GRENZE)return ende();const zuLang=an.t>FRIST[an.p];
  switch(an.p){
   case 0:if(an.n>2){weiter();bau.sammle()}break;
   case 1:{if(an.springt){if(++an.springt>3){an.springt=0;weiter()}break}if(an.n%30===0)bau.sammle();const r=bau.rest(true);balken(anteil(r)*.9);if(!r||zuLang){an.springt=1;springe()}break}
   case 2:{if(an.springt){if(++an.springt>4){an.springt=0;weiter()}break}if(an.n%30===0)bau.sammle();const r=(ASSETS?.laedt()||0)*3+bau.rest(false);balken(anteil(r)*.9);an.ruhe=r?0:(an.ruhe||0)+1;if(an.ruhe>8||zuLang){an.springt=1;springe()}break}
   case 3:{if(!an.zw)an.zw=sanft?.vorrat()||[];const t=performance.now();while(an.zw.length&&performance.now()-t<14)an.zw.pop()();if(!an.zw.length)an.warte??=an.soll;const r=an.zw.length+offen()+(sanft?.offen()||0);balken(anteil(r));if(!r&&an.n>2||zuLang)weiter();break}
   case 4:{an.art??=bilder();const t=performance.now();while(an.art&&!an.leer&&performance.now()-t<14){const q=an.art.next();if(q.done)an.leer=1;else try{R.initTexture(q.value)}catch{}}
    if(an.leer){if(an.leer<=4)rundblick(4-an.leer);if(an.leer===4)an.mal=sanft?.vormalen()||[];if(an.leer>4&&an.mal.length){const n=an.malN??=an.mal.length,t0=performance.now();while(an.mal.length&&performance.now()-t0<14)an.mal.pop()();balken(.67+.3*(1-an.mal.length/n));if(zuLang)weiter();break}if(an.leer++===5)zaun=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0)||null,gl.flush()}balken(an.leer?Math.min(.97,an.leer/6):.1);if(an.leer>6&&karteFertig()||zuLang)weiter();break}
   case 5:{const l=an.l??=[];l.push(dt*1000);if(l.length>8)l.shift();const m=[...l].sort((a,b)=>a-b);balken(an.n/12);if(an.n>11&&m[7]<=Math.max(25,1400/fps(),m[4]*1.4)||zuLang)ende()}}},
 get malt(){return!an||an.p===5},
 /* Auf der Startseite, wenn nichts anderes zu tun ist: eine Blendfassung nach der anderen */
 nebenher(){if(!sanft||offen())return;if(!this.liste?.length){if((this.pause=(this.pause||0)+1)<240)return;this.pause=0;this.liste=sanft.vorrat()}this.liste.pop()?.()}};
return api};

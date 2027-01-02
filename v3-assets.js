/* Assets der V3: lädt Formen und Bilder je Gruppe (stelvio, hafen, herbst, gemeinsam) aus dem Ordner v3/, erst wenn sie gebraucht werden.
   Die Dateien macht werkzeug/assets/uebernehmen.py aus dem Asset-Studio, was drin ist, steht in werkzeug/assets/liste-<gruppe>.json. Ein Asset austauschen heißt: dort den Pfad ändern, hier und im Spiel ändert sich nichts.

   ASSETS.hole('hafen')            Promise der Gruppe, lädt Formen und Verzeichnis (v3/<gruppe>.json) einmal. null, wenn etwas fehlt: dann bleibt es beim alten Aussehen
   gruppe.bereit()                 Promise: true, wenn alle bisher verlangten Bilder da sind (je Datei höchstens 30 s)
   ASSETS.da('hafen')              die Gruppe, wenn sie schon da ist, sonst undefined
   gruppe.form('palme1', 0)        Liste der Netze [{g: BufferGeometry, m: Nummer des Materials im Modell, s: dessen Name}] einer LOD-Stufe. Gibt es die Stufe nicht, gilt die gröbste
   gruppe.netz('bank', 0)          dasselbe zusammengelegt, eine BufferGeometry. Immer eine neue Kopie, darf also verändert werden
   gruppe.anker.eiche1             [[x, y, z, Richtung x, y, z], …] Stellen für Zweigkarten
   gruppe.karten('laub')           [{name, uv: [links, oben, rechts, unten], fuss: [u, v] im Feld, m: [Breite, Höhe]}], Ursprung oben links
   gruppe.bild('ziegel')           Textur der Farbe, gruppe.bild('ziegel', 'n') Normale (RG) und Rauheit (B). Beide wiederholen sich
   gruppe.stoff('ziegel', {…})     MeshStandardMaterial aus beiden. Weitere Angaben wie bei three.js, dazu mass: Meter je Bild (skaliert uv nicht, nur für welt), welt: 1 = uv aus der Lage in der Welt
   ASSETS.verzeichnis('natur')     Promise nur des Verzeichnisses einer Gruppe, wirft, wenn es fehlt
   Zweite Welle: die Normalkarten der Hafenstadt beginnen flach (1×1) und kommen erst mit ASSETS.welle(), ebenso alles, was mit ASSETS.spaet(f) angemeldet ist
   ASSETS.spaeter()                Promise: die Normalkarten, die gerade nachkommen, sind da oder gescheitert (dann bleibt der Platzhalter)
   ASSETS.ruhig()                  Promise: löst die zweite Welle aus, danach lädt nichts mehr. Für Tests und Bilder
   ASSETS.laedt()                  so viele Dateien sind unterwegs. ASSETS.eile: Die Ladeansicht steht (ortswechsel.js), die zweite Welle darf sofort kommen
   Am Handy sind die Bilder halb so groß, und die Karte -n fehlt */
self.ASSETS=(()=>{
const T=self.THREE,ORT='v3/',klein=!!self.leistung?.geraet?.handy,G={},da={},V={};let offen=0,warten=[],welle2=[],nach=[];
/* Schräg gesehene Flächen brauchen viel anisotrope Filterung, und die kostet je Zugriff. Der Kalkfels liest seine Bilder bis zu zwanzigmal je Bildpunkt, Blatt- und Graskarten liegen vielfach übereinander: dort und an Rinde reicht wenig */
const wenig=/(kalk|zweige|gras|kraut|laub|wedel|kette|eiche|ahorn|birke|buche|moos)/;
const FRIST=30000; // ms, danach gilt eine Datei als nicht ladbar
const zaehle=p=>{offen++;const f=()=>{if(!--offen){const w=warten;warten=[];w.forEach(g=>g())}};p.then(f,f);return p};
const welle=()=>welle2.splice(0).forEach(f=>f());
const hole_=async(d,art)=>{const a=new AbortController(),u=setTimeout(()=>a.abort(),FRIST);try{const r=await fetch(ORT+d,{signal:a.signal});if(!r.ok)throw Error(d+': '+r.status);return await r[art]()}finally{clearTimeout(u)}};
/* Formen gepackt laden, das spart gut die Hälfte. Manche Server melden .gz als Inhaltskodierung, dann ist die Antwort schon entpackt: die ersten zwei Byte sagen es */
const formen_=async([n,v])=>{if(!self.DecompressionStream)return hole_(n+'?v='+v,'arrayBuffer');const b=await hole_(n+'.gz?v='+v,'arrayBuffer'),k=new Uint8Array(b,0,2);return k[0]===31&&k[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};
const lies=(B,t)=>{const n=t.v,D=new DataView(B,t.o,n*20),p=new Float32Array(n*3),r=new Float32Array(n*3),u=new Float32Array(n*2),c=new Float32Array(n*3);
 for(let i=0,o=0;i<n;i++,o+=20){for(let k=0;k<3;k++){p[i*3+k]=D.getInt16(o+k*2,true)*t.mp;r[i*3+k]=D.getInt8(o+8+k)/127;c[i*3+k]=D.getUint8(o+16+k)/255}u[i*2]=D.getInt16(o+12,true)*t.mu;u[i*2+1]=D.getInt16(o+14,true)*t.mu}
 const g=new T.BufferGeometry(),a=(k,x,z)=>g.setAttribute(k,new T.BufferAttribute(x,z));a('position',p,3);a('normal',r,3);a('uv',u,2);a('color',c,3);g.setIndex(new T.BufferAttribute(new Uint16Array(B.slice(t.i,t.i+t.d*6)),1));return g};
/* Bilder bleiben als gepackte Datei im Browser, die ausgepackten Bildpunkte darf er nach dem Hochladen wegwerfen. Nach einem Grafikverlust lädt three.js aus demselben Bild neu */
const bildladen=(t,b,k)=>zaehle(new Promise((ok,no)=>{const i=new Image(),u=setTimeout(()=>no(Error('Bild hängt: '+b[k])),FRIST);i.onload=()=>{clearTimeout(u);if(t.image)t.dispose(); /* Platzhalter: andere Größe, neu anlegen */
  if(klein&&b.g[0]>256){const c=document.createElement('canvas');c.width=b.g[0]>>1;c.height=b.g[1]>>1;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c}else t.image=i;t.needsUpdate=true;ok()};i.onerror=()=>{clearTimeout(u);no(Error('Bild fehlt: '+b[k]))};i.src=ORT+b[k]+'?v='+b.v}).then(()=>true,e=>{console.warn('Assets:',e.message);return false}));
/* spaet: flache Normale mit Rauheit .85 (dasselbe Shaderprogramm, nichts wird neu übersetzt), das Bild kommt mit der zweiten Welle und hält bereit() nicht auf */
const lade=(b,k,W,spaet)=>{const t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=klein?2:Math.min(wenig.test(b.f)?2:4,self.ASSETS.ani);if(k==='f')t.colorSpace=T.SRGBColorSpace;
 if(!spaet){W.push(bildladen(t,b,k));return t}
 const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle='rgb(128,128,217)';x.fillRect(0,0,1,1);t.image=c;t.needsUpdate=true;
 nach.push(new Promise(ok=>welle2.push(()=>bildladen(t,b,k).then(ok))));return t};
/* Normale aus RG, Rauheit aus B derselben Karte. Der Einbau hängt sich vor das, was schon an onBeforeCompile hängt */
const packe=(m,welt,mass)=>{const alt=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
 m.onBeforeCompile=(s,r)=>{alt.call(m,s,r);
  if(m.normalMap)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;').replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;/g,'vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,0.);mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));'));
  if(welt)s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
{vec4 wq=vec4(position,1.);vec3 wn=normal;
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
#endif
wq=modelMatrix*wq;wn=abs(mat3(modelMatrix)*wn);vec2 wu=(wn.y>max(wn.x,wn.z)?wq.xz:wn.x>wn.z?vec2(wq.z,-wq.y):vec2(wq.x,-wq.y))*${(1/mass).toFixed(5)};
#ifdef USE_MAP
vMapUv=wu;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv=wu;
#endif
}`)};
 m.customProgramCacheKey=()=>key()+'|v3'+(m.normalMap?'n':'')+(welt?'w'+mass:'');return m};
const gruppe=(id,E,B)=>{const F={},T_={},W=[],q={id,E,
 /* true, wenn alle bisher verlangten Bilder da sind. Sonst verfällt die Gruppe: der Aufrufer bleibt beim alten Aussehen, ein späteres hole() lädt neu */
 bereit:()=>Promise.all(W).then(l=>{const ok=l.every(Boolean);if(!ok&&da[id]===q){delete da[id];delete G[id]}return ok}),
 form(n,s=0){const e=E.formen[n];if(!e)throw Error('Form fehlt: '+n);s=Math.min(s,e.lod.length-1);return F[n+s]??=e.lod[s].map(t=>({g:lies(B,t),m:t.m,s:t.s}))},
 netz(n,s=0){const l=q.form(n,s);if(l.length===1)return l[0].g.clone();const g=new T.BufferGeometry(),N=l.reduce((a,t)=>a+t.g.attributes.position.count,0),I=[];let o=0;for(const k of['position','normal','uv','color']){const z=k==='uv'?2:3,x=new Float32Array(N*z);let p=0;for(const t of l){x.set(t.g.attributes[k].array,p);p+=t.g.attributes[k].array.length}g.setAttribute(k,new T.BufferAttribute(x,z))}for(const t of l){for(const i of t.g.index.array)I.push(i+o);o+=t.g.attributes.position.count}g.setIndex(I);return g},
 dreiecke:(n,s=0)=>E.formen[n].lod[Math.min(s,E.formen[n].lod.length-1)].reduce((a,t)=>a+t.d,0),
 anker:E.anker||{},karten:n=>E.bilder[n].karten,
 bild(n,k='f'){const b=E.bilder[n];if(!b)throw Error('Bild fehlt: '+n);return b[k]&&(k==='f'||!klein)?T_[n+k]??=lade(b,k,W,k==='n'&&id==='hafen'):null},
 stoff(n,{welt=0,mass=1,normal=1,...o}={}){const m=new T.MeshStandardMaterial({map:q.bild(n),normalMap:normal?q.bild(n,'n'):null,roughness:E.bilder[n].n&&!klein?1:.85,metalness:0,...o});if(m.normalMap&&normal)m.normalScale.setScalar(normal);return packe(m,welt,mass)},
 /* Grafikspeicher der Gruppe zurückgeben. Wer die Texturen noch zeichnet, lädt sie einfach wieder hoch */
 frei(){for(const k in T_)T_[k].dispose()}};return q};
const verzeichnis=id=>V[id]??=hole_(id+'.json?v='+hole.v[id],'json').catch(e=>{delete V[id];throw e});
const hole=id=>G[id]??=zaehle((async()=>{try{const E=await verzeichnis(id),B=E.bin?await formen_(E.bin):null;return da[id]=gruppe(id,E,B)}catch(e){console.warn('Assets:',e.message);delete G[id];return null}})());
hole.v={stelvio:'c008b78d',hafen:'99445744',herbst:'51f067e3',gemeinsam:'8416ce19',natur:'209c3bc4',hafen2:'58f8244f',herbst2:'6a8fe1a0',stelvio2:'e3582e2e'}; // Fassungen der Verzeichnisse, uebernehmen.py ändert sie
return{ani:8,eile:false,laedt:()=>offen,hole,verzeichnis,zaehle,da:id=>da[id],klein,welle,spaet:f=>welle2.push(f),spaeter:()=>Promise.all(nach),
 ruhig:async()=>{do{welle();if(offen)await new Promise(r=>warten.push(r))}while(offen||welle2.length)}}})();

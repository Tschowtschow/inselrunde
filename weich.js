/* Weiches Erscheinen: Was in der Welt dazukommt, verschwindet oder die Form wechselt, löst sich über ZEIT Sekunden in einem Punktmuster auf, statt umzuspringen. Keine Transparenz, kein zusätzlicher Durchgang.

   Niemand muss etwas anmelden. Vor jedem Bild vergleicht frame() alles, was direkt in der Szene hängt, mit dem Bild davor:
   - wird sichtbar: blendet ein. Wird unsichtbar: wird noch so lange gezeichnet, bis es ausgeblendet ist
   - andere Geometrie (gröbere oder feinere Stufe): Ein Doppel mit der alten Form blendet im Gegenmuster aus, jeder Bildpunkt gehört genau einer der beiden
   vor() tauscht die Materialien nur für das Zeichnen gegen Zwillinge mit Punktmuster, nach() macht es sofort rückgängig. Das übrige Spiel sieht davon nichts, und wer nicht blendet, zeichnet mit seinem alten Shader ohne discard.
   Der Zwilling ist ein eigenes Material derselben Klasse und übernimmt in jedem Bild, in dem er zeichnet, alle Werte des Originals: gleiche Farben, Bilder und Uniforms, nur ein eigenes Programm. Er entsteht erst beim ersten Blenden.
   Kein Object.create(Material) und kein Object.create(Mesh): Dient ein Objekt als Prototyp, bekommt es in V8 eine eigene innere Form. Nach der Ladeansicht hatten so alle Materialien und Dinge der Umgebung verschiedene Formen, und three.js brauchte für jedes Bild ein Drittel bis doppelt so lange, auch wenn nichts blendete. Aus demselben Grund löscht ruecke() keine Felder (delete macht ein Objekt dauerhaft langsam).
   Solange der Treiber ihn übersetzt, wartet das Ding: unsichtbar, wenn es kommt, unverändert, wenn es geht.
   Was nur wegen seiner Sichtweite endet (views in index.html, zum Beispiel Zäune und Bordsteine), blendet nicht nach der Uhr, sondern über die Entfernung: Jeder Bildpunkt löst sich zwischen VON und BIS der Sichtweite auf, siehe band(). Der Streifen wächst dem Fahrer entgegen, statt Stück für Stück aufzutauchen. Beides zusammen steht in einer Zahl: ganze Meter Sichtweite, dahinter der Anteil nach der Uhr.
   Der Anteil kommt als Vertexattribut ohne Puffer (gl.vertexAttrib1f auf Platz 15): So braucht kein Ding ein eigenes Material und kein Material eine neue Übertragung seiner Uniforms.

   Ausgenommen: Boden (blendet seine Stufen selbst, siehe tiles.cross), alles mit frustumCulled=false (wandert mit der Kamera), was sicht.js hinter Hügeln auf die andere Ebene legt, und was zu klein oder im Nebel ist.
   hart() nach einem Ortswechsel: das nächste Bild gilt als neuer Anfang, nichts blendet */
self.weich=({T,S,C,R,grain,tief})=>{
const VON=.7,BIS=.97,ZEIT=.4,ORT=15,gl=R.getContext(),FRIST=4; // FRIST: so viele Sekunden darf der Treiber brauchen, dann springt es eben doch
/* Das Attribut liegt in jedem Programm, das es hat, auf demselben Platz */
{const alt=gl.linkProgram;gl.linkProgram=p=>{gl.bindAttribLocation(p,ORT,'weichK');return alt.call(gl,p)}}

/* ================= Zwillinge ================= */
let runde=0;const ZW=new WeakMap(),TIEF=new WeakMap();
const muster=(m,s,r)=>{m.onBeforeCompile(s,r);
 s.vertexShader=s.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,'attribute float weichK;varying float vWeich;\nvoid weichHaupt(){')+`
void main(){weichHaupt();vWeich=weichK;
 if(weichK>2.){float w=floor(weichK);vWeich=max(1e-4,(weichK-w)*1.03); // im Schatten zählt nur die Uhr, dort ist die Kamera die Sonne
  if(projectionMatrix[2][3]<-.5)vWeich=max(1e-4,vWeich*(1.-smoothstep(w*${VON.toFixed(3)},w*${BIS.toFixed(3)},length(vec3(gl_Position.x/projectionMatrix[0][0],gl_Position.y/projectionMatrix[1][1],gl_Position.w)))));}}`;
 s.fragmentShader=s.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,`varying float vWeich;\nvoid main(){if(vWeich>0.?vWeich<=${grain}:-vWeich>${grain})discard;`)};
/* Werte des Originals übernehmen, höchstens einmal je Bild */
const gleich=z=>{if(z.stand!==runde){Object.assign(z,z.zwillingVon,z.eigen);z.stand=runde}return z};
const zwilling=m=>{let z=ZW.get(m);if(z)return z;z=new m.constructor();z.eigen={uuid:z.uuid,_listeners:{},onBeforeCompile:(s,r)=>muster(m,s,r),customProgramCacheKey:()=>m.customProgramCacheKey()+'|weich'};z.zwillingVon=m;z.arten=new Map();z.stand=-1;gleich(z);
 m.addEventListener('dispose',()=>{z.arten.clear();z.dispose()});ZW.set(m,z);return z};
/* Schattenfassung: die eigene des Dings, sonst eine mit Bild für ausgestanzte Blätter, sonst die gemeinsame */
const schlicht=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
const tiefe=(q,m)=>{if(q.customDepthMaterial)return zwilling(q.customDepthMaterial);if(!(m.map&&m.alphaTest>0))return zwilling(schlicht);let d=TIEF.get(m);if(!d){d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest});TIEF.set(m,d);m.addEventListener('dispose',()=>d.dispose())}return zwilling(d)};
let gebaut=0; // je Bild höchstens ein neues Programm, sonst stockt genau das, was hier weich werden soll
const art=q=>(q.isInstancedMesh?q.instanceColor?'ic':'i':q.isSkinnedMesh?'h':'')+(q.receiveShadow?'s':'');
/* true, wenn der Zwilling für dieses Ding fertig übersetzt ist */
const bereit=(q,z,schatten)=>{const a=art(q);let p=z.arten.get(a);if(p===undefined){if(gebaut>=1)return false;gebaut++;const m=q.material;gleich(z);q.material=z;try{schatten?tief(q,z,m):R.compile({traverse:f=>f(q),traverseVisible(){}},C,S)}finally{q.material=m}p=R.properties.get(z).currentProgram||null;z.arten.set(a,p)}
 return!p||p.isReady()};

/* ================= Merken, was da war ================= */
let anfang=true,sehen=[],davor=[],hoch=1;const AN=new Map(),_c=new T.Vector3(),stand={blendet:0,spaet:0,hart:0,ein:0,aus:0,stufe:0};
const mitte=o=>{const b=o.isMesh&&(o.boundingSphere||o.geometry.boundingSphere||(o.geometry.attributes.position&&(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)));if(b){_c.copy(b.center).applyMatrix4(o.matrixWorld);return b.radius*Math.max(1,o.matrixWorld.getMaxScaleOnAxis())}_c.setFromMatrixPosition(o.matrixWorld);return 10};
/* Entfernung des nächsten Punkts, oder -1, wenn niemand einen Sprung sähe */
const lohnt=o=>{const r=mitte(o),d=Math.max(0,_c.distanceTo(C.position)-r),f=S.fog;if(f?.far&&(d-f.near)/(f.far-f.near)>.96)return-1;const e=o.isInstancedMesh?Math.min(r,o.geometry.boundingSphere?.radius||r):r;return e/Math.max(1,d)*hoch<2?-1:d};
const passt=o=>!o.geist&&o.frustumCulled&&(o.isMesh?!Array.isArray(o.material)&&!o.material.userData.boden&&!o.isBatchedMesh:o.isGroup);
const los=(o,ziel,k)=>{let e=AN.get(o);if(e&&!e.geist){e.ziel=ziel;return}if(e)ende(e);const d=lohnt(o);if(d<0)return;AN.set(o,e={o,k,ziel,d,zeit:0});stand[ziel?'ein':'aus']++};
/* Doppel für den Wechsel der Form. Instanzen teilen sich die Lage mit dem Original */
const frei={m:[],i:[]};let doppel=0;
const geist=(o,g)=>{const e0=AN.get(o);if(e0){if(!e0.geist)return;ende(e0)}const d=lohnt(o);if(d<0||doppel>=48)return;const I=o.isInstancedMesh,l=I?frei.i:frei.m;let q=l.pop();
 if(!q){q=I?new T.InstancedMesh(g,o.material,1):new T.Mesh(g,o.material);q.geist=true;q.matrixAutoUpdate=q.matrixWorldAutoUpdate=false;q.visible=false;S.add(q);if(I)q.instanceMatrix=o.instanceMatrix}
 doppel++;q.geometry=g;q.receiveShadow=o.receiveShadow;q.renderOrder=o.renderOrder;AN.set(o,{o,k:0,ziel:1,d,zeit:0,geist:q});stand.stufe++};
const ende=e=>{AN.delete(e.o);const q=e.geist;if(q){q.visible=false;q.instanceColor=null;doppel--;(q.isInstancedMesh?frei.i:frei.m).push(q);e.geist=null}};
const frame=dt=>{runde++;gebaut=0;const neu=davor;davor=sehen;sehen=neu;let n=0;const A=S.children;hoch=R.domElement.height/(2*Math.tan(C.fov*Math.PI/360));
 for(let i=0,N=A.length;i<N;i++){const o=A[i];if(!o.visible)continue;const w=o.weichW??={r:-1,g:null,n:0,ja:passt(o),netz:!!o.isMesh,viele:!!o.isInstancedMesh};if(!w.ja)continue;
  if(w.netz){if(!o.material.visible)continue;const g=o.geometry;if(w.viele){const c=o.count;if(!c)continue;if(w.g!==g&&w.n!==c)w.g=null;w.n=c} // null: andere Aufteilung in nah und fern, das Doppel passte nicht
   if(w.r!==runde-1){if(!anfang)los(o,1,0)}else if(w.g!==g&&w.g&&!anfang&&!RAND.has(o))geist(o,w.g);w.g=g}
  else if(w.r!==runde-1&&!anfang)los(o,1,0);
  sehen[n++]=o;w.r=runde}
 sehen.length=n;
 if(anfang){for(const e of[...AN.values()])ende(e);anfang=false;stand.hart++}
 else for(const o of davor)if(o.weichW.r!==runde&&o.parent===S&&!(o.material&&o.material.visible===false))los(o,0,1); // unsichtbar geworden, aber noch in der Szene
 for(const e of[...AN.values()]){if(e.o.parent!==S){ende(e);continue}if(!e.da){if((e.zeit+=dt)>FRIST){stand.spaet++;ende(e)}continue} // der Treiber übersetzt noch
  e.k=Math.min(1,Math.max(0,e.k+(e.ziel?dt:-dt)/ZEIT));if(e.k===e.ziel)ende(e)}
 stand.blendet=AN.size};

/* Was gerade in der Nähe seiner Sichtweite liegt. V: die Liste views, alle halbe Sekunde neu. Instanzen wachsen dort schon im eigenen Shader (Attribut weit), und was der Nebel vorher verdeckt, braucht nichts */
const RAND=new Map(),band=(V,sicht)=>{RAND.clear();const e=C.position;for(const v of V){const o=v.o;if(!o.visible||o.isInstancedMesh||v.max<20||v.max>sicht*.93||!passt(o))continue;const d=Math.hypot(v.x-e.x,v.z-e.z)-v.r;if(d+2*v.r>v.max*VON-20)RAND.set(o,{W:Math.floor(v.max),d:Math.max(0,d),max:v.max})}};
const mitRand=(o,k)=>{const b=RAND.get(o);return b?b.W+k*.97:k};
/* ================= Nur für das Zeichnen ================= */
const M=T.Mesh.prototype,UM=[],SICHTBAR=[];
const setz=function(){gl.vertexAttrib1f(ORT,this.weichK)},vorSch=function(...a){gl.vertexAttrib1f(ORT,this.weichK);M.onBeforeShadow.apply(this,a)};
const male=(q,k,e)=>{const m=q.material;if(!m||Array.isArray(m)||!m.visible)return true;const z=gleich(zwilling(m)),schatten=q.castShadow&&e.d<220,t=schatten?gleich(tiefe(q,m)):null;if(!bereit(q,z)||t&&!bereit(q,t,true))return false;
 UM.push([q,m,t,q.customDepthMaterial,Object.hasOwn(q,'onBeforeRender')?q.onBeforeRender:null,Object.hasOwn(q,'onBeforeShadow')?q.onBeforeShadow:null]);q.weichK=k;q.material=z;if(t){q.customDepthMaterial=t;q.onBeforeShadow=vorSch}q.onBeforeRender=setz;return true};
const ruecke=n=>{while(UM.length>n){const[q,m,t,d,r,s]=UM.pop();q.material=m;if(t){q.customDepthMaterial=d;q.onBeforeShadow=s||M.onBeforeShadow}q.onBeforeRender=r||M.onBeforeRender}};
const teile=(o,f)=>{if(!o.visible)return true;if(o.isMesh&&!f(o))return false;for(const c of o.children)if(!teile(c,f))return false;return true};
const vor=()=>{for(const e of AN.values()){const o=e.o,war=o.visible,k=mitRand(o,Math.max(e.k,.004)),n=UM.length;if(!war){o.visible=true;SICHTBAR.push(o)}
  if(e.geist){const q=e.geist;q.material=o.material;q.matrixWorld.copy(o.matrixWorld);if(o.isInstancedMesh){q.instanceMatrix=o.instanceMatrix;q.instanceColor=o.instanceColor;q.count=o.count;q.boundingSphere=o.boundingSphere}
   const schatten=o.castShadow;o.castShadow=false;const da=teile(o,x=>male(x,k,e))&&male(q,-k,e);o.castShadow=schatten; // der Schatten springt bei einem Stufenwechsel nicht sichtbar
   if(da){e.da=true;q.visible=true}else{ruecke(n);q.visible=false}continue}
  if(teile(o,x=>male(x,k,e)))e.da=true;else{ruecke(n);if(e.ziel){o.visible=false;if(war)SICHTBAR.push([o])}}}
 for(const[o,b]of RAND){if(AN.has(o)||!o.visible||o.parent!==S)continue;const n=UM.length;if(!teile(o,x=>male(x,b.W+.97,b))){ruecke(n);if(b.d>b.max*.85){o.visible=false;SICHTBAR.push([o])}}}}; // noch nicht übersetzt: Neues wartet, Altes bleibt stehen
const nach=()=>{if(!AN.size&&!RAND.size)return;ruecke(0);if(doppel)for(const e of AN.values())if(e.geist)e.geist.visible=false;for(const o of SICHTBAR)if(Array.isArray(o))o[0].visible=true;else o.visible=false;SICHTBAR.length=0;gl.vertexAttrib1f(ORT,0)};
 /* Alles, was im Umkreis später blenden könnte und noch keinen Zwilling hat, als Liste kleiner Aufgaben. Für die Ladeansicht und die Startseite, siehe ortswechsel.js */
const vorrat=(weit=1600)=>{const l=[],da=new Set();for(const o of S.children){if(!passt(o))continue;o.traverse(q=>{const m=q.material;if(!q.isMesh||!m||Array.isArray(m)||!m.visible)return;if(!o.geist)mitte(q);if(_c.distanceTo(C.position)-(q.geometry.boundingSphere?.radius||0)>weit)return;
 for(const[z,s]of[[zwilling(m),false],...q.castShadow?[[tiefe(q,m),true]]:[]]){const k=z.zwillingVon.id+art(q)+s;if(z.arten.has(art(q))||da.has(k))continue;da.add(k);l.push(()=>{gebaut=0;bereit(q,z,s);if(z.arten.get(art(q)))unfertig.push(z.arten.get(art(q)))})}})}return l};
/* Übersetzt heißt noch nicht bereit: Beim ersten Zeichnen mit einem Programm stellt der Treiber es fertig, das stand auf Tims PC bis 100 ms. In der Ladeansicht zeichnet deshalb jedes Material der Umgebung einmal, mit dem eigenen Shader und mit der Blendfassung, samt Schatten.
    Je Aufgabe höchstens 24 Dinge, alles andere ist so lange aus. Zu sehen ist davon nichts, die Ladeansicht liegt darüber */
 const GEMALT=new WeakMap(),vormalen=(weit=2500)=>{const A=[];for(const o of S.children){if(o.geist)continue;o.traverse(q=>{const m=q.material;if(!q.isMesh||!m||Array.isArray(m)||!m.visible||!q.geometry.attributes.position)return;if(o.frustumCulled&&(mitte(q),_c.distanceTo(C.position)>weit+(q.geometry.boundingSphere?.radius||0)))return;
   const k=art(q)+(q.castShadow?'w':'')+(q.customDepthMaterial?.id||''),h=GEMALT.get(m)||GEMALT.set(m,new Set()).get(m);if(h.has(k))return;h.add(k);A.push([o,q])})}
  const l=[];for(let i=0;i<A.length;i+=24){const T_=A.slice(i,i+24);for(const blend of[false,true])l.push(()=>{const an=S.children.filter(o=>o.visible&&!o.isLight),war=[],n=UM.length;for(const o of an)o.visible=false;
   try{for(const[o,q]of T_){if(o.parent!==S||blend&&!passt(o))continue;war.push([q,q.frustumCulled,q.isInstancedMesh?q.count:-1]);q.frustumCulled=false;if(!q.isInstancedMesh||q.count);else q.count=1;gebaut=0;if(blend)male(q,.5,{d:0});for(let p=q;p&&p!==S;p=p.parent){war.push([p,p.visible]);p.visible=true}}
    R.render(S,C)}finally{ruecke(n);gl.vertexAttrib1f(ORT,0);for(const w of war.reverse())if(w.length===2)w[0].visible=w[1];else{w[0].frustumCulled=w[1];if(w[2]>=0)w[0].count=w[2]}for(const o of an)o.visible=true}})}return l.reverse()};
let unfertig=[];const offen=()=>(unfertig=unfertig.filter(p=>!p.isReady())).length;
return{frame,vor,nach,band,stand,vorrat,vormalen,offen,hart(){anfang=true},ruhig:()=>!AN.size,
 /* Anteil 0 bis 1, wenn das Ding gerade blendet, sonst undefined. Für den Fahrbenchmark */
 blende:o=>AN.get(o)?.k??(RAND.has(o)?1:undefined)}};

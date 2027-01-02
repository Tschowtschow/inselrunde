/* Weiches Erscheinen: Was in der Welt dazukommt, verschwindet oder die Form wechselt, löst sich über ZEIT Sekunden in einem Punktmuster auf, statt umzuspringen. Keine Transparenz, kein zusätzlicher Durchgang.

   Niemand muss etwas anmelden. Vor jedem Bild vergleicht frame() alles, was direkt in der Szene hängt, mit dem Bild davor:
   - wird sichtbar: blendet ein. Wird unsichtbar: wird noch so lange gezeichnet, bis es ausgeblendet ist
   - andere Geometrie (gröbere oder feinere Stufe): Ein Doppel mit der alten Form blendet im Gegenmuster aus, jeder Bildpunkt gehört genau einer der beiden
   vor() tauscht die Materialien nur für das Zeichnen gegen Zwillinge mit Punktmuster, nach() macht es sofort rückgängig. Das übrige Spiel sieht davon nichts, und wer nicht blendet, zeichnet mit seinem alten Shader ohne discard.
   Der Zwilling ist Object.create(Material): gleiche Farben, Bilder und Uniforms, auch wenn sie sich ändern, nur ein eigenes Programm. Er entsteht erst beim ersten Blenden. Solange der Treiber ihn übersetzt, wartet das Ding: unsichtbar, wenn es kommt, unverändert, wenn es geht.
   Der Anteil kommt als Vertexattribut ohne Puffer (gl.vertexAttrib1f auf Platz 15): So braucht kein Ding ein eigenes Material und kein Material eine neue Übertragung seiner Uniforms.

   Ausgenommen: Boden (blendet seine Stufen selbst, siehe tiles.cross), alles mit frustumCulled=false (wandert mit der Kamera), was sicht.js hinter Hügeln auf die andere Ebene legt, und was zu klein oder im Nebel ist.
   hart() nach einem Ortswechsel: das nächste Bild gilt als neuer Anfang, nichts blendet */
self.weich=({T,S,C,R,grain,tief})=>{
const ZEIT=.4,ORT=15,gl=R.getContext(),FRIST=4; // FRIST: so viele Sekunden darf der Treiber brauchen, dann springt es eben doch
/* Das Attribut liegt in jedem Programm, das es hat, auf demselben Platz */
{const alt=gl.linkProgram;gl.linkProgram=p=>{gl.bindAttribLocation(p,ORT,'weichK');return alt.call(gl,p)}}

/* ================= Zwillinge ================= */
const ZW=new WeakMap(),TIEF=new WeakMap();
const muster=(m,s,r)=>{m.onBeforeCompile(s,r);
 s.vertexShader=s.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,'attribute float weichK;varying float vWeich;\nvoid main(){vWeich=weichK;');
 s.fragmentShader=s.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,`varying float vWeich;\nvoid main(){if(vWeich>0.?vWeich<=${grain}:-vWeich>${grain})discard;`)};
const zwilling=m=>{let z=ZW.get(m);if(z)return z;z=Object.create(m,{_listeners:{value:{},writable:true},zwillingVon:{value:m}});z.onBeforeCompile=(s,r)=>muster(m,s,r);z.customProgramCacheKey=()=>m.customProgramCacheKey()+'|weich';z.arten=new Map();
 m.addEventListener('dispose',()=>{z.arten.clear();z.dispose()});ZW.set(m,z);return z};
/* Schattenfassung: die eigene des Dings, sonst eine mit Bild für ausgestanzte Blätter, sonst die gemeinsame */
const schlicht=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
const tiefe=(q,m)=>{if(q.customDepthMaterial)return zwilling(q.customDepthMaterial);if(!(m.map&&m.alphaTest>0))return zwilling(schlicht);let d=TIEF.get(m);if(!d){d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest});TIEF.set(m,d);m.addEventListener('dispose',()=>d.dispose())}return zwilling(d)};
let gebaut=0; // je Bild höchstens ein neues Programm, sonst stockt genau das, was hier weich werden soll
const art=q=>(q.isInstancedMesh?q.instanceColor?'ic':'i':q.isSkinnedMesh?'h':'')+(q.receiveShadow?'s':'');
/* true, wenn der Zwilling für dieses Ding fertig übersetzt ist */
const bereit=(q,z,schatten)=>{const a=art(q);let p=z.arten.get(a);if(p===undefined){if(gebaut>=1)return false;gebaut++;const o=Object.create(q,{material:{value:z}});schatten?tief(o,z,q):R.compile({traverse:f=>f(o),traverseVisible(){}},C,S);p=R.properties.get(z).currentProgram||null;z.arten.set(a,p)}
 return!p||p.isReady()};

/* ================= Merken, was da war ================= */
let runde=0,anfang=true,sehen=[],davor=[],hoch=1;const AN=new Map(),_c=new T.Vector3(),stand={blendet:0,spaet:0,hart:0,ein:0,aus:0,stufe:0};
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
   if(w.r!==runde-1){if(!anfang)los(o,1,0)}else if(w.g!==g&&w.g&&!anfang)geist(o,w.g);w.g=g}
  else if(w.r!==runde-1&&!anfang)los(o,1,0);
  sehen[n++]=o;w.r=runde}
 sehen.length=n;
 if(anfang){for(const e of[...AN.values()])ende(e);anfang=false;stand.hart++}
 else for(const o of davor)if(o.weichW.r!==runde&&o.parent===S&&!(o.material&&o.material.visible===false))los(o,0,1); // unsichtbar geworden, aber noch in der Szene
 for(const e of[...AN.values()]){if(e.o.parent!==S){ende(e);continue}if(!e.da){if((e.zeit+=dt)>FRIST){stand.spaet++;ende(e)}continue} // der Treiber übersetzt noch
  e.k=Math.min(1,Math.max(0,e.k+(e.ziel?dt:-dt)/ZEIT));if(e.k===e.ziel)ende(e)}
 stand.blendet=AN.size};

/* ================= Nur für das Zeichnen ================= */
const M=T.Mesh.prototype,UM=[],SICHTBAR=[];
const setz=function(){gl.vertexAttrib1f(ORT,this.weichK)},vorSch=function(...a){gl.vertexAttrib1f(ORT,this.weichK);M.onBeforeShadow.apply(this,a)};
const male=(q,k,e)=>{const m=q.material;if(!m||Array.isArray(m)||!m.visible)return true;const z=zwilling(m),schatten=q.castShadow&&e.d<220,t=schatten?tiefe(q,m):null;if(!bereit(q,z)||t&&!bereit(q,t,true))return false;
 UM.push([q,m,t,q.customDepthMaterial,Object.hasOwn(q,'onBeforeRender')?q.onBeforeRender:null,Object.hasOwn(q,'onBeforeShadow')?q.onBeforeShadow:null]);q.weichK=k;q.material=z;if(t){q.customDepthMaterial=t;q.onBeforeShadow=vorSch}q.onBeforeRender=setz;return true};
const ruecke=n=>{while(UM.length>n){const[q,m,t,d,r,s]=UM.pop();q.material=m;if(t){if(d)q.customDepthMaterial=d;else delete q.customDepthMaterial;if(s)q.onBeforeShadow=s;else delete q.onBeforeShadow}if(r)q.onBeforeRender=r;else delete q.onBeforeRender}};
const teile=(o,f)=>{if(!o.visible)return true;if(o.isMesh&&!f(o))return false;for(const c of o.children)if(!teile(c,f))return false;return true};
const vor=()=>{for(const e of AN.values()){const o=e.o,war=o.visible,k=Math.max(e.k,.004),n=UM.length;if(!war){o.visible=true;SICHTBAR.push(o)}
  if(e.geist){const q=e.geist;q.material=o.material;q.matrixWorld.copy(o.matrixWorld);if(o.isInstancedMesh){q.instanceMatrix=o.instanceMatrix;q.instanceColor=o.instanceColor;q.count=o.count;q.boundingSphere=o.boundingSphere}
   const schatten=o.castShadow;o.castShadow=false;const da=teile(o,x=>male(x,k,e))&&male(q,-k,e);o.castShadow=schatten; // der Schatten springt bei einem Stufenwechsel nicht sichtbar
   if(da){e.da=true;q.visible=true}else{ruecke(n);q.visible=false}continue}
  if(teile(o,x=>male(x,k,e)))e.da=true;else{ruecke(n);if(e.ziel){o.visible=false;if(war)SICHTBAR.push([o])}}}}; // noch nicht übersetzt: Neues wartet, Altes bleibt stehen
const nach=()=>{if(!AN.size)return;ruecke(0);if(doppel)for(const e of AN.values())if(e.geist)e.geist.visible=false;for(const o of SICHTBAR)if(Array.isArray(o))o[0].visible=true;else o.visible=false;SICHTBAR.length=0;gl.vertexAttrib1f(ORT,0)};
 /* Alles, was im Umkreis später blenden könnte und noch keinen Zwilling hat, als Liste kleiner Aufgaben. Für die Ladeansicht und die Startseite, siehe ortswechsel.js */
const vorrat=(weit=900)=>{const l=[],da=new Set();for(const o of S.children){if(!passt(o))continue;o.traverse(q=>{const m=q.material;if(!q.isMesh||!m||Array.isArray(m)||!m.visible)return;if(!o.geist)mitte(q);if(_c.distanceTo(C.position)-(q.geometry.boundingSphere?.radius||0)>weit)return;
 for(const[z,s]of[[zwilling(m),false],...q.castShadow?[[tiefe(q,m),true]]:[]]){const k=z.zwillingVon.id+art(q)+s;if(z.arten.has(art(q))||da.has(k))continue;da.add(k);l.push(()=>{gebaut=0;bereit(q,z,s);if(z.arten.get(art(q)))unfertig.push(z.arten.get(art(q)))})}})}return l};
let unfertig=[];const offen=()=>(unfertig=unfertig.filter(p=>!p.isReady())).length;
return{frame,vor,nach,stand,vorrat,offen,hart(){anfang=true},ruhig:()=>!AN.size,
 /* Anteil 0 bis 1, wenn das Ding gerade blendet, sonst undefined. Für den Fahrbenchmark */
 blende:o=>AN.get(o)?.k}};

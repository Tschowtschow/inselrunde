/* Tiere: ein Netz je Tier mit Gelenken. Die Formen backt werkzeug/tiere/backen.mjs vorab, je Art eine Datei tiere/<art>.js. Sie wird erst geladen, wenn ein Tier der Art in Reichweite kommt,
   bis dahin (und solange das Laden scheitert) bleiben die Tiere unsichtbar. zoo.laden(art) fordert sie schon vorher an.
   tiere({T,C}) liefert {ROLLEN, make(art,rolle)}. make gibt {g,hd,legs} zurück: hd ist der Hals, legs sind vorn links, vorn rechts, hinten links, hinten rechts (Vögel nur zwei).
   Wer hd und legs dreht, bewegt das Tier. Knie, Kopf und Schwanz folgen von selbst. Zusatz am Tier: m.bereit(d=>…) ruft auf, sobald die Form da ist, d siehe backen.mjs. */
self.tiere=({T,C})=>{
/* Varianten je Art in der Reihenfolge der Formen: m männlich, w weiblich oder Farbschlag, k Jungtier */
const ROLLEN={kuh:'wwmk',schaf:'wwmk',reh:'mwk',hund:'www',pferd:'wwk',ziege:'mwk',esel:'wwk',hase:'ww',schneehase:'ww',schnucke:'wmk',schwein:'mwk',hirsch:'mwk',fuchs:'ww',polarfuchs:'ww',steinbock:'mwk',murmel:'wk',capybara:'wk',leguan:'ww',elch:'mwk',rentier:'mwk',moschus:'mwk',kamel:'wwk',katze:'wwww',flamingo:'wk',storch:'ww',strauss:'mw'};
const NAH=38,PAAR=[[0,1],[1,2],[0,3],[0,4],[0,5],[0,6],[3,7],[4,8],[5,9],[6,10],[0,11]]; // Knochen: Rumpf, Hals, Kopf, vier Beine, vier Knie, Schwanz

/* Fell: zwei Farben und eine Maske je Punkt. Die Grenze wird je Bildpunkt gezogen und bleibt auch bei wenigen Dreiecken rund und scharf */
const mats=[[1,1,1],[.9,.88,.86],[1.07,1.04,1]].map(t=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,envMapIntensity:.3});m.color.setRGB(...t);m.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 fell;varying vec4 vFell;varying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFell=fell;vO=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vFell;varying vec3 vO;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
 .replace('#include <color_fragment>',`float px=length(fwidth(vO)),near=1.-smoothstep(.004,.02,px),hair=.5;if(near>0.)hair=nn(vO*vec3(150.,150.,38.))*.6+nn(vO*vec3(60.,60.,18.))*.4;
 float ma=vFell.a*2.-1.+(hair-.5)*.16*near,wd=max(fwidth(vFell.a)*1.6,.03);diffuseColor.rgb*=mix(vColor,vFell.rgb*vFell.rgb,smoothstep(-wd,wd,ma))*(1.+(hair-.5)*.34*near);`)
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse*=1.+rim*.9;`)};
 m.customProgramCacheKey=()=>'fell';return m});

/* Packformat: jedes Zeichen ist eine Zahl von 0 bis 90. p0,p1 Lage (12 Bit, Schritt zum Vorgänger), o Richtung der Fläche, c Farbe A, Farbe B, Maske, b Knochenpaar, w Gewicht, i Dreiecke nah, f Dreiecke fern */
const wert=(s,i)=>{const c=s.charCodeAt(i);return c>92?c-36:c-35},hin=z=>z&1?-(z+1)/2:z/2;
const lies=d=>{const n=d.n,p=new Float32Array(n*3),N=new Int8Array(n*4),A=new Float32Array(n*3),B=new Uint8Array(n*4),I=new Uint8Array(n*4),W=new Uint8Array(n*4),l=[0,0,0],c=[0,0,0,0,0,0,0];
 for(let i=0;i<n;i++){for(let a=0;a<3;a++){const j=i*3+a;l[a]=(l[a]+hin(wert(d.p0,j)*64+wert(d.p1,j))+8192)%4096;p[j]=d.lo[a]+l[a]*d.k}
  let x=wert(d.o,i*2)/45-1,y=wert(d.o,i*2+1)/45-1;const z=1-Math.abs(x)-Math.abs(y);if(z<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)];const q=127/Math.hypot(x,y,z);N[i*4]=x*q;N[i*4+1]=y*q;N[i*4+2]=z*q;
  for(let a=0;a<7;a++){const v=c[a]=(c[a]+hin(wert(d.c,i*7+a))+128)%64;if(a<3)A[i*3+a]=(v/63)**2;else B[i*4+a-3]=Math.round(v/63*255)}
  const[u,v]=PAAR[wert(d.b,i)],w=Math.round(wert(d.w,i)*17);I[i*4]=u;I[i*4+1]=v;W[i*4]=255-w;W[i*4+1]=w}
 const near=[],far=[];for(let i=0,h=0;i<d.i.length;){let v=wert(d.i,i++);if(v>=60)v=60+(v-60)*91+wert(d.i,i++);near.push(h-v);if(!v)h++}
 for(let i=0,h=0;i<d.f.length;){let v=wert(d.f,i++);if(v>=60){v=60+((v-60)*16+wert(d.f,i))*91+wert(d.f,i+1);i+=2}h+=hin(v);far.push(h)}
 const at={position:new T.BufferAttribute(p,3),normal:new T.BufferAttribute(N,4,true),color:new T.BufferAttribute(A,3),fell:new T.BufferAttribute(B,4,true),skinIndex:new T.BufferAttribute(I,4),skinWeight:new T.BufferAttribute(W,4,true)};
 const geo=ix=>{const g=new T.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(new T.BufferAttribute(new Uint16Array(ix),1));g.boundingSphere=ball;return g},ball=new T.Sphere();new T.Box3().setFromBufferAttribute(at.position).getBoundingSphere(ball);ball.radius*=1.25;
 const X=d.x,[ly,zf,zb]=d.bein,two=zb===undefined,H=d.hals,O=[[0,0,0],H,d.kopf,[-X,ly,zf],[X,ly,zf],[-X,ly,zb??zf],[X,ly,zb??zf]];for(let i=0;i<4;i++)O.push(d.seit?O[3+i]:[O[3+i][0],d.knie,O[3+i][2]]);O.push(d.schwanz||[0,0,0]);
 return{d,near:geo(near),far:geo(far),ball,O,two,inv:O.map(o=>new T.Matrix4().makeTranslation(-o[0],-o[1],-o[2]))}};
/* Fassung der Artdateien, backen.mjs ändert sie */
const FV='c0736947',WEIT=480,holt={};
/* Datei einer Art anfordern. Scheitert es, frühestens nach 5 s wieder, dann immer seltener. ASSETS.ruhig() wartet sie mit ab */
const laden=art=>{const q=holt[art]??={laeuft:0,ab:0,pause:5000};if(q.laeuft||self.TIERFORMEN?.[art]||performance.now()<q.ab)return;q.laeuft=1;
 const p=new Promise(ok=>{const s=document.createElement('script'),u=setTimeout(ok,30000),ende=()=>{clearTimeout(u);if(!self.TIERFORMEN?.[art]){s.remove();q.laeuft=0;q.ab=performance.now()+q.pause;q.pause=Math.min(q.pause*2,120000);console.warn('Tierform fehlt:',art)}ok()};
  s.onload=s.onerror=ende;s.async=true;s.src=`tiere/${art}.js?v=${FV}`;document.head.append(s)});self.ASSETS?.zaehle(p)};
const lager=new Map();let frei=0;
const hole=(art,i)=>{const k=art+i;let f=lager.get(k);if(f)return f;const d=self.TIERFORMEN?.[art]?.[i],t=performance.now();if(!d||t<frei)return null;f=lies(d);lager.set(k,f);d.i=d.f=d.c=d.p0=d.p1=d.o='';frei=performance.now()+12;return f}; // höchstens eine neue Form je Bild

const leer=new T.BufferGeometry();leer.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));leer.boundingSphere=new T.Sphere(new T.Vector3(),0);
const PARENT=[-1,0,1,0,0,0,0,3,4,5,6,0],_p=new T.Vector3(),_q=new T.Quaternion(),_e=new T.Euler();
class Tier extends T.SkinnedMesh{
 constructor(art,i,m){super(leer,m);this.art=art;this.nr=i;this.visible=false;this.castShadow=this.receiveShadow=true;const b=this.b=Array.from({length:12},()=>new T.Bone());PARENT.forEach((p,j)=>p<0?this.add(b[j]):b[p].add(b[j]));
  this.wait=[];this.a=[0,0,0,0];this.amp=0;this.rate=0;this.t=0;this.takt=Math.random()*9}
 fertig(f){this.f=f;const b=this.b;f.O.forEach((o,j)=>{const p=PARENT[j]<0?[0,0,0]:f.O[PARENT[j]];b[j].position.set(o[0]-p[0],o[1]-p[1],o[2]-p[2])});this.halsY=b[1].position.y;
  this.bind(new T.Skeleton(b,f.inv),new T.Matrix4());this.boundingSphere=f.ball;this.geometry=f.near;this.visible=true;for(const w of this.wait)w(f.d);this.wait.length=0}
 /* Formen erst laden und auspacken, wenn das Tier sichtbar geschaltet und näher als WEIT ist */
 nahGenug(){for(let o=this.parent;o;o=o.parent)if(!o.visible)return false;return _p.setFromMatrixPosition(this.parent.matrixWorld).distanceTo(C.position)<WEIT}
 updateMatrixWorld(force){let f=this.f;if(!f&&this.nahGenug()){laden(this.art);f=hole(this.art,this.nr);if(f)this.fertig(f)}if(!f)return super.updateMatrixWorld(force);
  const b=this.b,now=performance.now()/1000,dt=Math.min(.1,now-this.t)||.016,d=f.d;this.t=now;
  _p.setFromMatrixPosition(this.parent.matrixWorld);const w=_p.distanceTo(C.position)*(C.fov/50);this.geometry=w<(this.geometry===f.near?NAH+3:NAH)?f.near:f.far;
  // Knie: gebeugt, solange das Bein nach vorn schwingt
  let am=0,rt=0;for(let i=0;i<4;i++){const v=b[3+i].rotation.x,r=(v-this.a[i])/dt;this.a[i]=v;am=Math.max(am,Math.abs(v));rt=Math.max(rt,Math.abs(r));this.r=this.r||[0,0,0,0];this.r[i]=r}
  const k=Math.exp(-dt*2);this.amp=Math.max(am,this.amp*k);this.rate=Math.max(rt,this.rate*k);
  for(let i=0;i<4;i++){const n=b[7+i];if(d.seit){const v=b[3+i].rotation.x*(i%2?-1:1);n.quaternion.setFromEuler(_e.set(-b[3+i].rotation.x,0,0)).multiply(_q.setFromEuler(_e.set(0,v,0)));continue}
   const g=this.rate>.05?Math.max(0,-this.r[i]/this.rate)*this.amp*(f.two?1.3:i<2?1.5:1.1):0;n.rotation.x+=(g*(i<2||f.two?1:.7)-n.rotation.x)*Math.min(1,dt*18)}
  // Kopf und Schulter beim Fressen
  const[th,back,sink]=d.fress,x=b[1].rotation.x,u=Math.min(1,Math.max(0,x/th));b[2].rotation.x=-back*u;b[1].position.y=this.halsY-sink*u;
  b[11].rotation.z=Math.sin(now*1.7+this.takt)*Math.max(0,Math.sin(now*.31+this.takt*3))*.45;
  super.updateMatrixWorld(force)}}
Tier.prototype.raycast=()=>{};

const make=(art,rolle)=>{const R=[...ROLLEN[art]].map((r,i)=>[r,i]),l=[rolle,'w','m'].map(w=>R.filter(([r])=>r===w)).find(l=>l.length),i=(rolle?l:R)[Math.random()*(rolle?l:R).length|0][1],g=new T.Group(),t=new Tier(art,i,mats[Math.random()*3|0]),two=art==='flamingo'||art==='storch'||art==='strauss';
 t.scale.set(.94+Math.random()*.12,.97+Math.random()*.06,.96+Math.random()*.08);g.add(t);return{g,hd:t.b[1],legs:t.b.slice(3,two?5:7),bereit:w=>t.f?w(t.f.d):t.wait.push(w)}};
return{ROLLEN,make,laden,fress:(art,i=0)=>self.TIERFORMEN?.[art]?.[i]?.fress[0]}};

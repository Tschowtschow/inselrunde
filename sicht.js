/* Sicht: findet heraus, was hinter Hügeln liegt, damit es nicht gezeichnet wird.
   Von Haltepunkten auf der Straße aus wird rundum gemessen, wie hoch das Gelände den Blick verstellt (Horizont). Ein Ding ist verdeckt, wenn sein höchster Punkt überall darunter bleibt.
   Ausgeblendet wird nur, was von beiden Haltepunkten verdeckt ist, zwischen denen die Kamera gerade fährt. Gerechnet wird in kleinen Schritten voraus.
   Verdecktes liegt auf Ebene 1: Die Kamera der Fahrt sieht nur Ebene 0, andere Kameras (Albumfotos) nehmen beide.
   api: T, at(d) Punkt der Straße, hoehe(x,z,r) im Abstand r gezeichnetes Gelände oder -1e9, wo keins liegt, dinge(f) ruft f(o, rand) für alles Feste in Sichtweite auf */
self.verdeckung=api=>{
const{T}=api,N=384,HOCH=5,NAH=90,TAU=Math.PI*2; // HOCH: So weit über der Straße wird gemessen, die Kamera liegt tiefer. NAH: Darunter bleibt alles sichtbar, auch wegen der Schatten
const ringe=[50];while(ringe.at(-1)<4700)ringe.push(ringe.at(-1)*1.03+6);const M=ringe.length,FACH=8,fach=new Uint8Array(6400/FACH);for(let i=0,j=0;i<fach.length;i++){while(j<M-1&&ringe[j+1]<i*FACH-12)j++;fach[i]=j}
const kasten=new WeakMap(),m4=new T.Matrix4(),X=new T.Box3(),verdeckt=new Set(),p=new T.Vector3();
/* Umriss eines Dings in der Welt, einmal gerechnet. null: darf nie verschwinden */
const umriss=(o,rand)=>{let b=kasten.get(o);if(b!==undefined)return b;b=new T.Box3();let fest=true;
 o.updateWorldMatrix(true,true);o.traverse(q=>{const g=q.geometry;if(q.isLight||q.isSprite||!q.frustumCulled)fest=false;if(!g||!fest||q.parent?.isInstancedMesh)return;if(!g.boundingBox)g.computeBoundingBox();
  if(q.isInstancedMesh)for(let i=0,n=q.instanceMatrix.count;i<n;i++)b.union(X.copy(g.boundingBox).applyMatrix4(m4.fromArray(q.instanceMatrix.array,i*16).premultiply(q.matrixWorld)));else b.union(X.copy(g.boundingBox).applyMatrix4(q.matrixWorld))});
 b=fest&&!b.isEmpty()?b.expandByScalar(rand+.5):null;kasten.set(o,b);return b};
const ebene=(o,n)=>o.traverse(q=>{q.layers.mask=n});
const zeige=()=>{for(const o of verdeckt)ebene(o,1);verdeckt.clear()};
/* Ein Haltepunkt mit seinem Horizont: je Richtung die größte Steigung bis zu jedem Ring. Hügel näher als 50 m zählen nicht, denn an ihnen sieht man schon nach ein paar Metern vorbei.
   Abgezogen wird, was das gezeichnete Gelände in der Ferne gröber ist und was sich zwischen zwei Haltepunkten verschiebt */
const halt=function*(d,H=new Float32Array(N*M)){at(d);const s={d,x:p.x,y:p.y+HOCH,z:p.z,H,offen:false};if(api.hoehe(s.x,s.z)>s.y){s.offen=true;return s} // im Tunnel lässt sich nichts über das Gelände sagen
 for(let a=0;a<N;a++){const u=Math.cos(a/N*TAU),v=Math.sin(a/N*TAU);let m=-1e9;for(let j=0,k=a*M;j<M;j++){const r=ringe[j],q=(api.hoehe(s.x+u*r,s.z+v*r,r)-2-r*.004-200/r-s.y)/r;if(q>m)m=q;H[k++]=m}if(a%4===3)yield}return s};
const at=d=>p.copy(api.at(d));
const weg=(b,s)=>{if(s.offen)return false;const nx=Math.min(24,2+Math.ceil((b.max.x-b.min.x)/50)),nz=Math.min(24,2+Math.ceil((b.max.z-b.min.z)/50)),y=b.max.y-s.y,H=s.H;
 for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const x=b.min.x+(b.max.x-b.min.x)*i/(nx-1)-s.x,z=b.min.z+(b.max.z-b.min.z)*k/(nz-1)-s.z,r=Math.sqrt(x*x+z*z);if(r<NAH||r>=6390)return false;
  let a=Math.atan2(z,x)/TAU*N;if(a<0)a+=N;const j=fach[r/FACH|0],a0=(a|0)%N,q=y/r+.001;if(H[a0*M+j]<q||H[(a0+1)%N*M+j]<q)return false}return true};
const abstand=(b,s)=>Math.hypot(Math.max(0,b.min.x-s.x,s.x-b.max.x),Math.max(0,b.min.z-s.z,s.z-b.max.z));
let A=null,B=null,neu=null,arbeit=null,aus=false;const alt=[];
/* Rechnet die nächste Strecke von a nach d: erst den Horizont dort, dann alle Dinge */
const rechne=function*(a,d){a??=yield*halt(d[0],alt.pop());const b=yield*halt(d[1],alt.pop()),l=[],w=[];api.dinge((o,rand)=>l.push([o,rand]));
 for(const[o,rand]of l){yield;const k=umriss(o,rand||0);if(k&&abstand(k,a)>NAH&&abstand(k,b)>NAH&&weg(k,a)&&weg(k,b))w.push(o)}return{a,b,w}};
const setze=n=>{if(A&&A!==n.a&&A!==n.b)alt.push(A.H);if(B&&B!==n.a&&B!==n.b)alt.push(B.H);A=n.a;B=n.b;const s=new Set(n.w);for(const o of verdeckt)if(!s.has(o)){verdeckt.delete(o);ebene(o,1)}for(const o of s){verdeckt.add(o);ebene(o,2)}};
const vergiss=()=>{zeige();A=B=neu=arbeit=null;alt.length=0};
const weit=v=>Math.min(45,Math.max(18,v*1.8));
/* Lage der Kamera auf dem Stück zwischen A und B: Anteil des Wegs, oder null, wenn sie woanders ist */
const lage=(e,A_=A,B_=B)=>{const A=A_,B=B_,x=B.x-A.x,z=B.z-A.z,l=x*x+z*z||1,t=((e.x-A.x)*x+(e.z-A.z)*z)/l,q=Math.min(1,Math.max(0,t)),L=Math.sqrt(l);
 return Math.hypot(e.x-A.x-x*q,e.z-A.z-z*q)>14&&(t<=0||t<1)||t*L>L+14||e.y>A.y+(B.y-A.y)*q?null:t};
return{verdeckt,vergiss,get aktiv(){return!!A},
 /* e: Kamera, d: Meter auf der Straße, v: Tempo, ms: Zeit je Bild, sofort: nach einem Sprung alles auf einmal */
 frame(e,d,v,ms=.6,sofort=false){if(aus)return;
  if(sofort)vergiss();
  if(A){const t=lage(e);if(t===null)vergiss();else if(t>=1){if(neu){setze(neu);neu=null}else zeige()}}
  if(!arbeit&&!neu){if(A){if(lage(e)>=0)arbeit=rechne(B,[0,B.d+weit(v)])}
   else{const u=d-9,o=d+weit(v),a={...at(u)},b={...at(o)};a.y+=HOCH;b.y+=HOCH;if(lage(e,a,b)!==null)arbeit=rechne(null,[u,o])}} // auf der Startseite und bei freier Kamera wird nichts ausgeblendet
  if(!arbeit)return;const t0=performance.now();let r;do r=arbeit.next();while(!r.done&&(sofort||performance.now()-t0<ms));
  if(r.done){arbeit=null;if(A)neu=r.value;else setze(r.value)}},
 set aus(v){aus=v;if(v)vergiss()}}};

/* V3 Pilot C, Herbstwald: Kronen aus Astgerüst und Zweigkarten, dichter Wald mit Waldrand und Lichtungen, Laubboden, Unterwuchs.
   Alles gilt nur, wo PILOT.bei(x,z)[2] überwiegt. Fehlen die Assets oder ?v3=-herbst, bleibt alles beim Alten. Eigener Zufall (dice), nie rnd().
   Einbau: HERBST.lade() vor dem Pflanzen, die Haken in index.html heißen „herbst“. */
self.HERBST=(()=>{
const T=self.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),klemm=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const dice=s=>{let q=(s%2147483646+2147483646)%2147483646+1;return()=>(q=q*16807%2147483647)/2147483647};
/* Arten: Anker-Modell, Karten im Atlas laub, Länge der Karten, Hang nach unten, Stammradius für den Kontaktschatten */
const ARTEN={h_eiche1:{m:'eiche1',rinde:'eiche',k:[0],l:[1.6,2.5],hang:.12,stamm:.75},h_eiche2:{m:'eiche2',rinde:'eiche',k:[0],l:[1.6,2.5],hang:.12,stamm:.75},
 h_ahorn1:{m:'ahorn1',rinde:'ahorn',k:[1,2],l:[1.3,2.2],hang:.15,stamm:.42},h_ahorn2:{m:'ahorn2',rinde:'ahorn',k:[2,2,1],l:[1.3,2.2],hang:.15,stamm:.42},
 h_birke1:{m:'birke1',rinde:'birke',k:[3,4],l:[1.2,1.9],hang:.45,stamm:.26},h_birke2:{m:'birke2',rinde:'birke',k:[3,4],l:[1.2,1.9],hang:.45,stamm:.26},
 h_buche1:{m:'buche1',rinde:'buche',k:[5,6],l:[1.6,2.6],hang:.15,stamm:.5},h_buche2:{m:'buche2',rinde:'buche',k:[6,7,5],l:[1.6,2.6],hang:.15,stamm:.5},
 h_fichte:{rinde:'buche',nadel:true,stamm:.35}};

/* ================= Formen ================= */
const sammler=()=>({p:[],n:[],u:[],c:[],h:[],i:[],N:0});
const ecke=(S,p,n,u,v,c,holz,flatter)=>{S.p.push(p.x,p.y,p.z);S.n.push(n.x,n.y,n.z);S.u.push(u,v);S.c.push(c,c,c);S.h.push(holz,flatter);return S.N++};
const netz=S=>{const g=new T.BufferGeometry(),a=(k,d,n)=>g.setAttribute(k,new T.Float32BufferAttribute(d,n));a('position',S.p,3);a('normal',S.n,3);a('uv',S.u,2);a('color',S.c,3);a('holz',S.h,2);g.setIndex(S.i);g.computeBoundingSphere();return g};
const holz=(S,q,dunkel=1)=>{const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,C=q.attributes.color,o=S.N,p=V(),n=V();for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);ecke(S,p,n,U.getX(i),U.getY(i),(C?C.getX(i):1)*dunkel*klemm(.7+p.y*.06,.7,1.05),1,0)}for(const i of q.index.array)S.i.push(i+o)};
/* Eine Zweigkarte: Stiel bei b, wächst entlang a, Breite entlang s. reihen 2: flach, 3: in der Mitte gewölbt und vorn hängend. licht(p) gibt Richtung und Helligkeit aus der Lage in der Krone */
const karte=(S,k,b,a,s,L,hang,licht,reihen=3)=>{const[l,o,r,u]=k.uv,stiel=o+k.fuss[1]*(u-o),B=L*k.m[0]/k.m[1],woelb=V().crossVectors(a,s).normalize(),erste=S.N,p=V();
 for(let e=0;e<reihen;e++){const t=e/(reihen-1);for(let q=0;q<2;q++){p.copy(b).addScaledVector(a,L*t).addScaledVector(s,(q-.5)*B);p.y-=hang*L*t*t;if(reihen>2&&e===1)p.addScaledVector(woelb,L*.09);const[n,c]=licht(p);ecke(S,p,n,l+q*(r-l),stiel+t*(o-stiel),c,0,t)}}
 for(let e=0;e<reihen-1;e++){const j=erste+e*2;S.i.push(j,j+1,j+2,j+1,j+3,j+2)}};
const zufall=r=>V(r()*2-1,r()*2-1,r()*2-1).normalize(),hoch=V(0,1,0);
/* Licht in der Krone: Richtungen von der Mitte nach außen gerundet, innen und unten dunkler */
const kronenlicht=P=>{const m=V(),mi=V(1e9,1e9,1e9),ma=V(-1e9,-1e9,-1e9);for(const p of P){mi.min(p);ma.max(p)}m.addVectors(mi,ma).multiplyScalar(.5);const R=V().subVectors(ma,mi).multiplyScalar(.5).addScalar(.6);
 return{m,R,unten:mi.y,oben:ma.y,licht:p=>{const d=V((p.x-m.x)/R.x,(p.y-m.y)/R.y,(p.z-m.z)/R.z),l=d.length(),n=d.clone().addScaledVector(hoch,.45).normalize();
  return[n,klemm(.5+.5*l,.55,1.05)*mix(.72,1.18,klemm((p.y-mi.y)/(ma.y-mi.y+.1),0,1))]}}};
const laubbaum=(G,karten,art,stufe,seed)=>{const r=dice(seed),S=sammler(),A=G.anker[art.m].map(a=>({p:V(a[0],a[1],a[2]),d:V(a[3],a[4],a[5])})),K=kronenlicht(A.map(a=>a.p));
 holz(S,G.netz(art.m,stufe?2:1));const nHolz=S.i.length;
 const eine=(p,d,f,reihen,dreh)=>{const radial=p.clone().sub(K.m).normalize(),a=d.clone().multiplyScalar(.45).addScaledVector(radial,.55).addScaledVector(hoch,.28).addScaledVector(zufall(r),.55).normalize(),s=V().crossVectors(a,zufall(r)).normalize();if(dreh)s.applyAxisAngle(a,1.57);
  const L=mix(art.l[0],art.l[1],r())*f;karte(S,karten[art.k[r()*art.k.length|0]],p.clone().addScaledVector(a,-L*.38),a,s,L,art.hang*(.5+r()),K.licht,reihen)};
 if(stufe){A.forEach((q,i)=>{if(i%2===0)eine(q.p,q.d,1.65,2)});for(let i=0;i<14;i++){const q=A[i*7%A.length];eine(q.p.clone().lerp(K.m,.4),q.d,1.9,2)}}
 else{A.forEach(q=>eine(q.p,q.d,1.02,3)); // erst je Astpunkt eine Karte, so bleibt die Krone auch mit weniger Karten geschlossen
  A.forEach((q,i)=>{if(i%2===0){const n=A.reduce((b,o)=>{if(o===q)return b;const d=o.p.distanceToSquared(q.p);return d<b[0]?[d,o]:b},[1e9,q])[1];eine(q.p.clone().lerp(n.p,.5).lerp(K.m,.12),q.d,1.05,3)}});
  A.forEach((q,i)=>{if(i%3===0)eine(q.p.clone().lerp(K.m,.34),q.d,1.15,3);else if(i%3===1)eine(q.p.clone().addScaledVector(zufall(r),.8),q.d,.8,3,true)});
  /* Zwischenpunkte entlang der Äste: wo das Holz am weitesten von jeder Karte entfernt ist, kommt noch eine hin */
  const W=G.netz(art.m,1),H=W.attributes.position,I=W.index.array,unten=Math.max(4,Math.min(...A.map(q=>q.p.y))-2),C=[],da=A.map(q=>q.p),ec=[V(),V(),V()];
  /* Auch die Mitten langer Äste: die einfache Form hat nur an den Enden Punkte */
  for(let t=0;t<I.length;t+=3){for(let k=0;k<3;k++)ec[k].fromBufferAttribute(H,I[t+k]);for(let k=0;k<3;k++){const a=ec[k],b=ec[(k+1)%3],n=Math.ceil(a.distanceTo(b)/.9);for(let j=1;j<n;j++){const p=a.clone().lerp(b,j/n);if(p.y>unten&&Math.hypot(p.x,p.z)>1.1)C.push([p,0])}}}
  for(let i=0;i<H.count;i++){const p=V().fromBufferAttribute(H,i);if(p.y>unten&&Math.hypot(p.x,p.z)>1.1)C.push([p,0])}for(const c of C)c[1]=Math.min(...da.map(o=>o.distanceToSquared(c[0])));
  for(let n=0;n<(art.m.startsWith('eiche')?90:50)&&C.length;n++){let b=C[0];for(const c of C)if(c[1]>b[1])b=c;if(b[1]<.5)break;const p=b[0];eine(p.clone().addScaledVector(hoch,.25),p.clone().sub(K.m).normalize(),.95,3);for(const c of C)c[1]=Math.min(c[1],c[0].distanceToSquared(p))}}
 return{g:netz(S),nHolz,A}};
/* Fichte: gestufte Äste aus Nadelzweigen um einen geraden Stamm, 13 m */
const fichte=(karten,stufe,seed)=>{const r=dice(seed),S=sammler(),H=13,stamm=new T.CylinderGeometry(.04,.34,H*.93,stufe?5:8,4,true).translate(0,H*.465-.3,0);{const u=stamm.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*5)}holz(S,stamm,.6);const nHolz=S.i.length;
 const licht=p=>{const q=klemm((p.y-1.5)/H,0,1),w=Math.hypot(p.x,p.z)/(3.2*(1-q)+.5);return[V(p.x*.7,1.1,p.z*.7).normalize(),klemm(.45+.6*w,.5,1.05)*mix(.8,1.2,q)]};
 const n=stufe?26:74;for(let i=0;i<n;i++){const q=i/(n-1),y=mix(1.7,H-.9,q**.95)+r()*.3,w=i*2.39996+r()*.4,l=mix(3.3,.7,q**.85)*(.85+r()*.3)*(stufe?1.15:1),a=V(Math.cos(w),-.22+q*.3,Math.sin(w)).normalize(),s=V(-Math.sin(w),0,Math.cos(w)),b=V(0,y+.25,0);
  karte(S,karten[r()<.5?0:1],b,a,s.clone().applyAxisAngle(a,(r()-.5)*.6),l,.1,licht,stufe?2:3);if(!stufe)karte(S,karten[r()<.5?0:1],b.clone().setY(y),a,s.applyAxisAngle(a,1.2+r()*.5),l*.8,.16,licht,3)}
 for(let k=0;k<3;k++){const w=k*1.05,s=V(Math.cos(w),0,Math.sin(w));karte(S,karten[0],V(0,H-2.4,0),V(0,1,0),s,2.6,0,licht,2)}
 return{g:netz(S),nHolz}};

/* ================= Material der Bäume ================= */
let kit,G,GG;
const baumstoff=(blatt,rinde,tiefe)=>{const m=tiefe?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:blatt,alphaTest:.4}):new T.MeshLambertMaterial({map:blatt,alphaTest:.4,side:T.DoubleSide,vertexColors:true});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{rindeT:{value:rinde},t:kit.clock,wehen:kit.wehen,fein:kit.fein});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 holz;varying float vHolz;\n'+kit.GL.wind).replace('#include <color_vertex>',`#include <color_vertex>
  vHolz=holz.x;
  #if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)
  if(holz.x>.5)vColor=color;
  #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  {vec2 o=instanceMatrix[3].xz;float ph=dot(position,vec3(1.3,2.1,1.7))+o.x;transformed.xz+=wiegen(o,transformed.y)*.8;transformed+=holz.y*wehen*(.25+boe(o))*vec3(.05*sin(t*3.3+ph),.035*sin(t*2.9+ph*1.3),.05*cos(t*3.1+ph));}
  #endif`);
  /* Mipmaps verdünnen die Deckung: mit der Stufe wird Alpha angehoben */
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHolz;uniform sampler2D rindeT;uniform float fein;').replace('#include <map_fragment>',`{vec4 bl=texture2D(map,vMapUv),ri=texture2D(rindeT,vMapUv);vec2 px=vMapUv*vec2(textureSize(map,0));float stufe=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));bl.a*=1.+stufe*.3;
  diffuseColor*=vHolz>.5?vec4(ri.rgb,1.):bl;}`);
  if(!tiefe)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',kit.DURCH('.1','.5'))};
 m.customProgramCacheKey=()=>'herbstbaum'+(tiefe?' tief':'');return m};

/* ================= Nahe Bäume: in die Liste von index.html einhängen ================= */
const nah=(NAH,ZELLE,k_)=>{kit=Object.assign(kit||{},k_);const{S,CAP,nearT}=kit,laubK=G.karten('laub'),nadelK=GG.karten('zweige').filter(k=>k.name==='spruce'),weiss=new T.Color(1,1,1);
 const nimm=(f,blatt,rinde,cap)=>{const m=baumstoff(blatt,rinde);kit.frost(m,'leaf');kit.melt(m,nearT);const I=new T.InstancedMesh(f.g,m,cap);I.setColorAt(0,weiss);I.instanceColor.array.fill(1);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=true;I.receiveShadow=true;I.laub=true;
  I.customDepthMaterial=baumstoff(blatt,rinde,true);const n=f.g.index.count;I.eigen=k=>f.g.setDrawRange(0,k>=1?1e9:f.nHolz+Math.ceil((n-f.nHolz)*mix(k,1,.25)/12)*12);
  I.onBeforeShadow=()=>{I.alle=I.count;I.count=I.wirft.schatten};I.onAfterShadow=()=>{I.count=I.alle};S.add(kit.ruht(I));return I};
 let seed=11;for(const[k,art]of Object.entries(ARTEN)){const blatt=art.nadel?GG.bild('zweige'):G.bild('laub'),rinde=G.bild(art.rinde),f=[0,1].map(s=>art.nadel?fichte(nadelK,s,seed):laubbaum(G,laubK,art,s,seed));seed+=7;
  const N=NAH[k]={kind:k,q:{B:0},teile:[],n:0,schatten:0,erste:ZELLE.length},M=N.mittel={teile:[],n:0,schatten:0};N.teile.push(nimm(f[0],blatt,rinde,CAP));M.teile.push(nimm(f[1],blatt,rinde,CAP));N.teile[0].wirft=N;M.teile[0].wirft=M;
  let r=0,h=0;const p=f[0].g.attributes.position;for(let i=0;i<p.count;i++){r=Math.max(r,Math.abs(p.getX(i)),Math.abs(p.getZ(i)));h=Math.max(h,p.getY(i))}ZELLE.push({k,f:0,w:r*2.05,h:h*1.03})}};

/* ================= Wald pflanzen ================= */
const KASTEN=[-1600,-2600,1100,-550],STEIN=[],KLEIN={},RASTER_=6; // Kasten: x0, z0, x1, z1 um die vier Orte des Herbstwalds
let karteT,karteD,KW,KH,strassen;
const anteil=(x,z)=>self.PILOT.bei(x,z)[2];
const weg=(x,z)=>x>KASTEN[0]&&x<KASTEN[2]&&z>KASTEN[1]&&z<KASTEN[3]&&anteil(x,z)>.55;
/* Straßenpunkte in Kacheln: Abstand, Lage entlang und Seite für Lichtungen */
const wege=home=>{const m=new Map();home.forEach((R,n)=>R.P.forEach((p,i)=>{if(i%2)return;const k=Math.floor(p.x/64)*10000+Math.floor(p.z/64);m.has(k)||m.set(k,[]);m.get(k).push({x:p.x,y:p.y,z:p.z,rx:R.right[i].x,rz:R.right[i].z,s:i*R.STEP+n*977,n})}));
 return(x,z,w=2)=>{let b=null,d=1e9;const i=Math.floor(x/64),j=Math.floor(z/64);for(let a=i-w;a<=i+w;a++)for(let c=j-w;c<=j+w;c++)for(const q of m.get(a*10000+c)||[]){const e=(q.x-x)**2+(q.z-z)**2;if(e<d){d=e;b=q}}return b?{d:Math.sqrt(d),s:b.s,n:b.n,seite:(x-b.x)*b.rx+(z-b.z)*b.rz>0?1:-1,q:b}:{d:999,s:0,n:0,seite:1,q:null}}};
/* Lichtungen: abwechselnd links und rechts, je etwa 80 m lang. 1 offen */
const offen=(x,z,w)=>{if(w.d>110)return false;const p=((w.s+kit.noise(x/27,z/27)*40)/290+(w.seite>0?0:.5))%1;return p<.27&&w.d<40+70*Math.sin(p/.27*3.14159)};
const pflanze=({kinds,stones,shade,GX,EXT,CELL,home,k})=>{kit=Object.assign(kit||{},k);const{ground,away,free,wet,noise,snowy,village,tilled,plot}=kit,alt=[];strassen=wege(home);
 const zelle=(x,z)=>Math.round((z+EXT)/CELL)*(GX+1)+Math.round((x+EXT)/CELL);
 /* Was bisher im Herbstwald stand, weicht. Außerhalb bleibt jede Liste, wie sie war */
 for(const q in kinds){if(q.startsWith('h_'))continue;kinds[q]=kinds[q].filter(s=>{if(!(weg(s.x,s.z)||q==='bush'&&anteil(s.x,s.z)>.08)||village(s.x,s.z))return true;shade[zelle(s.x,s.z)]=0;alt.push(s);return false})}
 for(let i=stones.length;i--;)if(weg(stones[i].x,stones[i].z))stones.splice(i,1);
 const steht=kit.platz();for(const q in kinds)for(const s of kinds[q])steht.belege(s.x,s.z,1.5);
 KW=Math.ceil((KASTEN[2]-KASTEN[0])/RASTER_);KH=Math.ceil((KASTEN[3]-KASTEN[1])/RASTER_);karteD=new Uint8Array(KW*KH*4);
 const klecks=(x,z,rad,kan,wert)=>{const ci=(x-KASTEN[0])/RASTER_,cj=(z-KASTEN[1])/RASTER_,n=Math.ceil(rad/RASTER_);for(let j=Math.max(0,cj-n|0);j<=Math.min(KH-1,cj+n);j++)for(let i=Math.max(0,ci-n|0);i<=Math.min(KW-1,ci+n);i++){const d=Math.hypot(i+.5-ci,j+.5-cj)*RASTER_/rad;if(d<1){const o=(j*KW+i)*4+kan;karteD[o]=Math.max(karteD[o],255*wert*Math.min(1,(1-d)*2.2))}}};
 const eben=(x,z,y)=>y>4.2&&!wet(x,z,y)&&snowy(x,z,y)<.4&&!tilled.has(plot(x,z))&&Math.hypot(ground(x+4,z)-y,ground(x,z+4)-y)<3.4;
 const farbe=(r,art)=>{const c=new T.Color(1,1,1),q=r();if(art.startsWith('h_eiche'))q<.34?c.setRGB(.95,1.22,.9):q<.56?c.setRGB(.74,.76,.7):q<.68?c.setRGB(.62,1.12,.75):c.setRGB(.9,.92,.85);else if(art.startsWith('h_ahorn'))q<.4?c.setRGB(.95,1.5,1):q<.55?c.setRGB(.7,1.55,.85):c.setRGB(.86,.92,.9);else if(art.startsWith('h_birke'))q<.2?c.setRGB(.78,1.02,.85):c.setRGB(1,1,.9);else if(art.startsWith('h_buche'))q<.35?c.setRGB(.95,1.12,.85):c.setRGB(.8,.84,.8);else c.setRGB(.92,1,.95);return c.multiplyScalar(.88+r()*.24)};
 const setze=(art,x,z,k,r,a)=>{const y=ground(x,z),s={x,y:y-.3*k,z,r:r()*6,k,f:0,c:farbe(r,art),a:a??(r()*6.283)};kinds[art].push(s);if(k>.6){shade[zelle(x,z)]=1;klecks(x,z,7.5*k,1,1)}return s};
 /* Alte Eichen als Blickfang: nah an der Straße, der weiteste Ast über der Fahrbahn */
 const arm={};for(const n of['h_eiche1','h_eiche2']){let b=null,w=0;for(const a of G.anker[ARTEN[n].m]){const d=Math.hypot(a[0],a[2]);if(d>w&&a[1]<11){w=d;b=a}}arm[n]=Math.atan2(b[0],b[2])}
 const rh=dice(515);home.forEach((R,n)=>{let naechste=40;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z)){naechste=s+25;continue}
   const seite=rh()<.5?1:-1,d=9+rh()*1.6,x=p.x+v.x*d*seite,z=p.z+v.z*d*seite,y=ground(x,z);if(!eben(x,z,y)||Math.abs(y-p.y)>2.2||away(x,z)<8.4||!free(x,z,8)||village(x,z)||!steht.frei(x,z,5)){naechste=s+9;continue}
   const art=rh()<.5?'h_eiche1':'h_eiche2',a=Math.atan2(-v.x*seite,-v.z*seite)-arm[art];steht.belege(x,z,5.5);setze(art,x,z,1.12+rh()*.22,rh,a);naechste=s+75+rh()*70}});
 /* Birkengruppen mit einer dunklen Fichte dabei: helle Stämme nah genug, dass man sie sieht */
 const rb=dice(7117);home.forEach(R=>{let naechste=150;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;naechste=s+170+rb()*90;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;const seite=rb()<.5?1:-1,d=12+rb()*4,cx=p.x+v.x*d*seite,cz=p.z+v.z*d*seite,n=4+(rb()*3|0),fi=rb()<.6;
   for(let k=0;k<n+fi;k++){const x=cx+(rb()-.5)*11,z=cz+(rb()-.5)*11,y=ground(x,z);if(!eben(x,z,y)||away(x,z)<9.5||!free(x,z,8)||village(x,z)||!steht.frei(x,z,1.7))continue;const art=k===n?'h_fichte':'h_birke'+(1+(rb()<.5));steht.belege(x,z,k===n?2.4:1.7);setze(art,x,z,.8+rb()*.3,rb)}}});
 /* Waldrand in drei Höhen und Wald dahinter. Arten stehen in Gruppen beisammen */
 const r=dice(90210),a=6.6;for(let zz=KASTEN[1],reihe=0;zz<KASTEN[3];zz+=a*.87,reihe++)for(let xx=KASTEN[0]+(reihe&1)*a/2;xx<KASTEN[2];xx+=a){
  const x=xx+(r()-.5)*a*.75,z=zz+(r()-.5)*a*.75,q=r(),q2=r(),d0=away(x,z);if(d0<8.6||!weg(x,z))continue;const y=ground(x,z);if(!eben(x,z,y)||village(x,z)||!free(x,z,9)||y>250)continue;
  const w=strassen(x,z),d=Math.min(d0,w.d),licht=offen(x,z,w),wiese=noise(x/95+4,z/95)<.3&&d>35;
  let p=d<60?.86:d<140?.55:d<320?.3:.16;if(wiese)p*=.18;if(licht)p*=d<40?.025:.1;
  const g=noise(x/62+11,z/62)*.7+noise(x/26,z/26+5)*.3+(q2-.5)*.16; // Gruppen
  let art=g<.3?'h_birke':g<.46?'h_eiche':g<.62?'h_ahorn':g<.76?'h_buche':'h_eiche';if(noise(x/44+31,z/44+2)>.7&&r()<.75)art='h_fichte';if(art!=='h_fichte')art+=r()<.5?1:2;
  if(d<14){ // Saum: Jungbäume und halbhohe
   if(q>p*.55)continue;const k=art==='h_fichte'?.3+r()*.3:.3+r()*r()*.45;if(!steht.frei(x,z,2.2*k+1))continue;steht.belege(x,z,2.2*k+1);setze(art,x,z,k,r);continue}
  if(q>p)continue;const k=(d<24?.62+r()*.38:.82+r()*.42)*(art.startsWith('h_eiche')?1:1.05),b=art.startsWith('h_birke')?2.1:art==='h_fichte'?2.4:3;if(!steht.frei(x,z,b*k))continue;steht.belege(x,z,b*k);setze(art,x,z,k,r)}
 /* Gewicht des Herbstwalds für den Boden, und Nähe zur Straße für das Laub am Rand */
 for(let j=0;j<KH;j++)for(let i=0;i<KW;i++){const x=KASTEN[0]+(i+.5)*RASTER_,z=KASTEN[1]+(j+.5)*RASTER_,o=(j*KW+i)*4;karteD[o]=255*klemm((anteil(x,z)-.15)/.7,0,1);karteD[o+3]=255}
 karteT=new T.DataTexture(karteD,KW,KH);karteT.magFilter=karteT.minFilter=T.LinearFilter;karteT.needsUpdate=true;
 /* Moosige Steine, Stümpfe und liegende Stämme */
 const rs=dice(3117),dinge={stein1:[],stein2:[],stein3:[],stein4:[],stumpf:[],stamm:[]};
 home.forEach(R=>{for(let i=0;i<R.P.length;i+=3){const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;for(const seite of[-1,1]){if(rs()>.5)continue;const d=6.6+rs()**2*24,x=p.x+v.x*d*seite+(rs()-.5)*5,z=p.z+v.z*d*seite+(rs()-.5)*5,y=ground(x,z);if(!eben(x,z,y)||away(x,z)<6.5||!free(x,z,7)||!steht.frei(x,z,.4))continue;
   const q=rs();if(q<.78){const n='stein'+(1+(rs()*4|0)),k=.9+rs()*rs()*1.9;dinge[n].push({x,y:y-.12*k,z,r:rs()*6,k});if(rs()<.6)for(let e=0;e<2;e++){const X=x+(rs()-.5)*3.4,Z=z+(rs()-.5)*3.4;if(away(X,Z)>6)dinge['stein'+(1+(rs()*4|0))].push({x:X,y:ground(X,Z)-.08,z:Z,r:rs()*6,k:k*(.25+rs()*.3)})}}
   else if(d>10)dinge[q<.9?'stumpf':'stamm'].push({x,y:y-.08,z,r:rs()*6,k:.8+rs()*.5})}}});
 STEIN.push(dinge);return alt};
const lege=()=>{const moos=G.stoff('moos',{vertexColors:true,color:new T.Color(1.6,1.6,1.55),normal:0}),out=[];kit.frost(moos,'top');for(const[n,L]of Object.entries(STEIN[0]||{}))if(L.length)out.push([[[G.netz(n,0),moos,G.netz(n,1),.12]],L,true,n.startsWith('stein')?340:220,200]);return out};

/* ================= Boden: Laubdecke und Moosgrün ================= */
const boden=s=>{if(!karteT)return;Object.assign(s.uniforms,{hbK:{value:karteT},hbW:{value:GG.bild('waldboden')}});
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D hbK,hbW;').replace('#include <normal_fragment_maps>',`{vec2 hu=(vW.xz-vec2(${KASTEN[0]}.,${KASTEN[1]}.))/vec2(${KW*RASTER_}.,${KH*RASTER_}.);
  if(hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.){vec4 hk=texture2D(hbK,hu);if(hk.r>.004){vec2 q=vW.xz;
   vec3 wb=texture2D(hbW,q/3.4).rgb,wc=texture2D(hbW,mat2(.8,.6,-.6,.8)*q/11.).rgb;float n1=texture2D(nT,q/31.).r,n2=texture2D(nT,q/8.3+.3).g,n3=texture2D(nT,q/2.1).r,h=dot(wb,vec3(.33));
   vec3 moos=vec3(.125,.14,.038)*(.55+h*3.4)*mix(vec3(.82,.95,.8),vec3(1.3,1.12,.85),smoothstep(.3,.7,n1));
   vec3 laub=wb*vec3(1.65,1.02,.66)*(.7+1.6*wc.r);laub=mix(laub,vec3(.25,.08,.018)*(.5+h*4.),smoothstep(.55,.72,n3)*.55);laub=mix(laub,vec3(.3,.17,.03)*(.5+h*4.),smoothstep(.62,.8,1.-n3)*.45);
   float deck=smoothstep(.3,.8,hk.g*.78+(n2-.5)*1.15+(n3-.5)*.7);
   float da=smoothstep(.0,.5,hk.r)*(1.-rw)*(1.-sw)*(1.-sn);diffuseColor.rgb=mix(diffuseColor.rgb,mix(moos,laub,deck),da);kipp*=1.-.5*da;}}}
  #include <normal_fragment_maps>`)};

/* ================= Unterwuchs rund um den Fahrer: Grasbüschel, Farn und rote Sträucher, liegendes Laub ================= */
let flur=null;
const flurBau=()=>{const{S,clock,wehen,GL}=kit;
 const form=art=>{const p=[],n=[],u=[],ix=[],w=[];if(art==='laub'){for(const[x,z]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){p.push(x,0,z);n.push(0,1,0);u.push(x+.5,z+.5);w.push(0)}ix.push(0,2,1,1,2,3)}
   else for(let e=0;e<3;e++){const a=e*1.047+.3,c=Math.cos(a),s=Math.sin(a),o=p.length/3,kipp=art==='kraut'?.28:.12;for(const t of[0,1])for(const q of[-.5,.5]){p.push(c*q-s*t*kipp,t*(1-kipp*.5),s*q+c*t*kipp);n.push(-s*.25,1,c*.25);u.push(q+.5,1-t);w.push(t)}ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('wind',new T.Float32BufferAttribute(w,1));g.setIndex(ix);return g};
 const netz_=(art,map,cap)=>{const g=form(art),feld=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);g.setAttribute('feld',feld);const m=new T.MeshLambertMaterial({map,alphaTest:art==='laub'?.45:.36,side:T.DoubleSide});
  if(art==='laub'){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-8}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{t:clock,wehen});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 feld;attribute float wind;varying vec2 vLok;\n'+GL.wind).replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=feld.xy+uv*feld.zw;vLok=uv-.5;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec2 o=instanceMatrix[3].xz;transformed.xz+=wind*wehen*(.04+.1*boe(o))*vec2(sin(t*2.1+o.x*1.7),cos(t*1.8+o.y*1.3));}\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vLok;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>',art==='laub'?'if(length(vLok)>.36+.14*sin(atan(vLok.y,vLok.x)*5.+vMapUv.x*90.))discard;\n#include <alphatest_fragment>':'{vec2 px=vMapUv*vec2(textureSize(map,0));float st=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+st*.3;}\n#include <alphatest_fragment>')};m.customProgramCacheKey=()=>'herbstflur '+art;
  const I=new T.InstancedMesh(g,m,cap);I.setColorAt(0,new T.Color(1,1,1));I.frustumCulled=false;I.count=0;I.visible=false;I.receiveShadow=true;S.add(kit.ruht(I));I.feld=feld;return I};
 return{gras:netz_('gras',GG.bild('gras'),9000),kraut:netz_('kraut',GG.bild('kraut'),900),laub:netz_('laub',G.bild('laub'),4200),beete:new Map(),ort:null}};
const BEET=24;
const saeen=(i,j)=>{const{ground,away,free,wet,noise,snowy,tilled,plot,paved}=kit,r=dice(i*7349+j*9967+5),L={gras:[],kraut:[],laub:[]};if(!weg((i+.5)*BEET,(j+.5)*BEET)&&!weg(i*BEET,j*BEET)&&!weg((i+1)*BEET,(j+1)*BEET))return L;
 const GK=GG.karten('gras'),KK=GG.karten('kraut'),von=n=>GK.filter(k=>k.name.startsWith(n)),trocken=von('dry'),frisch=von('lush'),farn=KK.filter(k=>k.name==='fern'),rot=KK.filter(k=>/bilberry|autumn|red|shrub/.test(k.name)),kurz=KK.filter(k=>/grass/.test(k.name)),blatt=G.karten('laub');
 const nimm=(liste,x,y,z,k,h,w,c,teil)=>{let[l,o,re,u]=k.uv;if(teil){const a=re-l,b=u-o;l+=a*teil[0];re=l+a*.6;o+=b*teil[1];u=o+b*.3}liste.push({x,y,z,r:r()*6.283,w,h,uv:[l,o,re-l,u-o],c})};
 const d0=away((i+.5)*BEET,(j+.5)*BEET),stufe=d0<34?.66:1.4;
 for(let v=0;v<BEET;v+=stufe)for(let u=0;u<BEET;u+=stufe){const x=i*BEET+u+r()*stufe,z=j*BEET+v+r()*stufe,q=r(),e=r(),d=away(x,z);if(d<4.85||!weg(x,z))continue;const y=ground(x,z);if(y<3.6||paved(x,z)>.1||snowy(x,z,y)>.5||wet(x,z,y)||tilled.has(plot(x,z))||!free(x,z,6))continue;
  const fleck=noise(x/7+2,z/7)*.65+noise(x/2.7,z/2.7)*.35,rand=klemm((d-4.8)/3,0,1),schatten=karteD[(((z-KASTEN[1])/RASTER_|0)*KW+((x-KASTEN[0])/RASTER_|0))*4+1]/255||0;
  if(q<(.45+.9*fleck)*(1-.4*schatten)){const k=(e<.55?trocken:frisch)[r()*4|0]||trocken[0],h=mix(.17,.4+.28*smoothstep_(fleck,.45,.75),rand)*(.75+r()*.5),c=e<.55?[.86,.8,.6]:[.92,.72,.45];nimm(L.gras,x,y-.03,z,k,h,h*2.1*(stufe>1.2?1.6:1),c.map(q=>q*(.88+r()*.24)))}
  const f=noise(x/11+9,z/11)*.7+noise(x/4,z/4+3)*.3;
  if(d>5.4&&f>.54&&r()<.3){const h=.75+r()*.7;nimm(L.kraut,x+r()-.5,y-.1,z+r()-.5,farn[r()*farn.length|0],h*1.35,h*1.5,[1.25,1.05,.62])}
  else if(d>6.5&&f<.34&&r()<.09&&rot.length){const h=1+r()*.9;nimm(L.kraut,x,y-.08,z,rot[r()*rot.length|0],h,h*1.15,[.82,.85+r()*.45,.8])}
  else if(r()<.05&&kurz.length){const h=.5+r()*.3;nimm(L.kraut,x,y-.05,z,kurz[r()*kurz.length|0],h,h*1.2,[1.1,1,.7])}
  /* Laub: am Bankett dicht, unter Bäumen in Flecken */
  const lb=d<6.4?.8:schatten*.6*fleck+.05;for(let n=0;n<(d<6.4?4:2);n++){if(r()>lb)continue;const X=x+(r()-.5)*1.6,Z=z+(r()-.5)*1.6;if(away(X,Z)<4.85)continue;const gr=.28+r()*.34,hy=ground(X,Z)+.035+r()*.03,t=.5+r()*.45;nimm(L.laub,X,hy,Z,blatt[[0,0,1,3,5,6,7][r()*7|0]],1,gr,[t,t*1.05,t*.8],[.2,.15+r()*.4])}}
 return L};
const smoothstep_=(v,a,b)=>{const t=klemm((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const WEIT=[26,34,46,66,78];
const tick=(e,sprung)=>{if(!karteT)return;const W=WEIT[kit.stufe()]||0;if(!flur){if(!W)return;flur=flurBau()}
 const abst=(i,j)=>Math.hypot(Math.max(0,i*BEET-e.x,e.x-(i+1)*BEET),Math.max(0,j*BEET-e.z,e.z-(j+1)*BEET));
 let neu=sprung?999:3;if(W)for(let ring=0;ring<=Math.ceil(W/BEET)+1&&neu>0;ring++){const I=Math.floor(e.x/BEET),J=Math.floor(e.z/BEET);for(let i=I-ring;i<=I+ring;i++)for(let j=J-ring;j<=J+ring;j++)if(neu>0&&Math.max(Math.abs(i-I),Math.abs(j-J))===ring&&abst(i,j)<W+10&&!flur.beete.has(i+','+j)){const L=saeen(i,j);flur.beete.set(i+','+j,{i,j,L});if(L.gras.length)neu--}}
 for(const[k,b]of flur.beete)if(abst(b.i,b.j)>W+60)flur.beete.delete(k);
 const C=kit.C,v=C.getWorldDirection(V()),l=Math.hypot(v.x,v.z)||1,vx=v.x/l,vz=v.z/l,O=new T.Object3D(),c=new T.Color(),nahe=[...flur.beete.values()].map(b=>[abst(b.i,b.j),b]).filter(q=>q[0]<W).sort((a,b)=>a[0]-b[0]);
 for(const art of['gras','kraut','laub']){const I=flur[art],weit=art==='laub'?Math.min(W,42):W,cap=I.instanceMatrix.count;let n=0;
  for(const[,b]of nahe)for(const t of b.L[art]){const dx=t.x-e.x,dz=t.z-e.z,q=Math.hypot(dx,dz);if(n>=cap||q>weit||dx*vx+dz*vz<-8)continue;const aus=1-smoothstep_(q,weit*.78,weit);
   O.position.set(t.x,t.y,t.z);O.rotation.set(0,t.r,0);art==='laub'?O.scale.set(t.w*aus,1,t.w*.8*aus):O.scale.set(t.w,t.h*aus,t.w);O.updateMatrix();I.setMatrixAt(n,O.matrix);I.setColorAt(n,c.setRGB(...t.c));I.feld.array.set(t.uv,n*4);n++}
  I.count=n;I.visible=n>0;if(n)for(const b of[I.instanceMatrix,I.instanceColor,I.feld]){b.clearUpdateRanges();b.addUpdateRange(0,n*b.itemSize);b.needsUpdate=true}}};

/* ================= Laden ================= */
const lade=async()=>{if(!self.PILOT.mit('herbst')||!self.ASSETS)return null;const[h,g]=await Promise.all([ASSETS.hole('herbst'),ASSETS.hole('gemeinsam')]);if(!h||!g)return null;G=h;GG=g;
 try{h.bild('laub');for(const r of['eiche','ahorn','birke','buche','moos'])h.bild(r);for(const b of['zweige','gras','kraut','waldboden'])g.bild(b)}catch(e){console.warn(e);return null}await ASSETS.ruhig();
 return{sorten:()=>Object.fromEntries(Object.keys(ARTEN).map(k=>[k,[]])),STAMM:Object.fromEntries(Object.entries(ARTEN).map(([k,a])=>[k,a.stamm])),zellen:Object.keys(ARTEN).length,
  pflanze,lege,boden,nah,tick,weg,kit:k=>{kit=Object.assign(kit||{},k)},
  /* Was im Herbstwald am Weg nicht stehen soll */
  ohne:(n,x,z)=>/pilz|alpenrose|bienen|lupine|enzian/.test(n)&&weg(x,z)}};
return{lade,weg:(x,z)=>!!G&&weg(x,z)}})();

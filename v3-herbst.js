/* V3 Pilot C, Herbstwald: Kronen aus Astgerüst und Zweigkarten, dichter Wald mit Waldrand und Lichtungen, Laubboden, Unterwuchs.
   Alles gilt nur, wo PILOT.bei(x,z)[2] überwiegt. Fehlen die Assets oder ?v3=-herbst, bleibt alles beim Alten. Eigener Zufall (dice), nie rnd().
   Einbau: HERBST.lade() vor dem Pflanzen, die Haken in index.html heißen „herbst“. */
self.HERBST=(()=>{
const T=self.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),klemm=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const dice=s=>{let q=(s%2147483646+2147483646)%2147483646+1;return()=>(q=q*16807%2147483647)/2147483647};
/* Arten: Anker-Modell, Karten im Atlas laub, Länge der Karten, Hang nach unten, Stammradius für den Kontaktschatten */
const ARTEN={h_eiche1:{m:'eiche1',rinde:'eiche',k:[0,0,2],l:[1.15,1.75],hang:.14,stamm:.75,form:[1.18,.95]},h_eiche2:{m:'eiche2',rinde:'eiche',k:[0,0,2],l:[1.15,1.75],hang:.14,stamm:.75,form:[1.18,.95]},
 h_ahorn1:{m:'ahorn1',rinde:'ahorn',k:[1],l:[.95,1.5],hang:.15,stamm:.42,form:[.9,1.08]},h_ahorn2:{m:'ahorn2',rinde:'ahorn',k:[1,1,0],l:[.95,1.5],hang:.15,stamm:.42,form:[.9,1.08]},
 h_birke1:{m:'birke1',rinde:'birke',k:[3,4],l:[.8,1.3],hang:.55,stamm:.26,form:[.72,1.14],licht:true},
 h_buche1:{m:'buche1',rinde:'buche',k:[5,6],l:[1.1,1.75],hang:.15,stamm:.5,form:[.82,1.18]},
 h_jung:{m:'jung3',rinde:'ahorn',k:[1,3,0],l:[.9,1.3],hang:.2,stamm:.12,form:[1,1],jung:true},
 h_fichte:{m:'fichte14',rinde:'fichtenrinde',nadel:true,stamm:.35,form:[1,1]}};
/* Mittlere Helligkeit (linear) der Zweigkarten im Atlas HE-001 v3. Das Laub behält nur Zeichnung (hell, dunkel), die Farbe kommt ganz aus dem Baum */
const HELL=[.295,.207,.247,.527,.435,.202,.19,.403],GRUND=.8;

/* ================= Formen ================= */
const sammler=()=>({p:[],n:[],u:[],c:[],h:[],i:[],N:0});
const ecke=(S,p,n,u,v,c,holz,flatter)=>{S.p.push(p.x,p.y,p.z);S.n.push(n.x,n.y,n.z);S.u.push(u,v);Array.isArray(c)?S.c.push(...c):S.c.push(c,c,c);S.h.push(holz,flatter);return S.N++};
const netz=S=>{const g=new T.BufferGeometry(),a=(k,d,n)=>g.setAttribute(k,new T.Float32BufferAttribute(d,n));a('position',S.p,3);a('normal',S.n,3);a('uv',S.u,2);a('color',S.c,3);a('holz',S.h,2);g.setIndex(S.i);g.computeBoundingSphere();return g};
const holz=(S,q,dunkel=1)=>{const P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,C=q.attributes.color,o=S.N,p=V(),n=V();for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);ecke(S,p,n,U.getX(i),U.getY(i),(C?C.getX(i):1)*dunkel*klemm(.7+p.y*.06,.7,1.05),1,0)}for(const i of q.index.array)S.i.push(i+o)};
/* Eine Zweigkarte: Stiel bei b, wächst entlang a, Breite entlang s. reihen 2: flach, 3: in der Mitte gewölbt und vorn hängend. licht(p) gibt Richtung und Helligkeit aus der Lage in der Krone */
const karte=(S,k,b,a,s,L,hang,licht,reihen=3)=>{const[l,o,r,u]=k.uv,stiel=o+k.fuss[1]*(u-o),B=L*k.m[0]/k.m[1],woelb=V().crossVectors(a,s).normalize(),erste=S.N,p=V();
 for(let e=0;e<reihen;e++){const t=e/(reihen-1);for(let q=0;q<2;q++){p.copy(b).addScaledVector(a,L*t).addScaledVector(s,(q-.5)*B);p.y-=hang*L*t*t;if(reihen>2&&e===1)p.addScaledVector(woelb,L*.09);const[n,c]=licht(p);ecke(S,p,n,l+q*(r-l),stiel+t*(o-stiel),c,0,t)}}
 for(let e=0;e<reihen-1;e++){const j=erste+e*2;S.i.push(j,j+1,j+2,j+1,j+3,j+2)}};
const zufall=r=>V(r()*2-1,r()*2-1,r()*2-1).normalize(),hoch=V(0,1,0);
/* Stamm aufrichten (Neigung aus der Höhe um 3 m, Äste und Astpunkte gehen mit) und am Fuß zu Wurzelansätzen weiten */
const lot=g=>{const P=g.attributes.position;let x=0,z=0,n=0;for(let i=0;i<P.count;i++){const y=P.getY(i);if(y>2&&y<4&&Math.hypot(P.getX(i),P.getZ(i))<1.3){x+=P.getX(i);z+=P.getZ(i);n++}}return n?[x/n/3*.75,z/n/3*.75]:[0,0]};
const stammform=(g,l,fuss)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const h=Math.hypot(x,z);if(y<1.8&&h<1.6&&h>.01){const q=klemm(1-y/1.8,0,1.2),f=1+q*q*fuss*(.45+.75*Math.max(0,Math.sin(Math.atan2(z,x)*5+2)));x*=f;z*=f}const t=klemm(y,0,7);P.setXYZ(i,x-l[0]*t,y,z-l[1]*t)}return g};
/* Licht in der Krone: Richtungen von der Mitte nach außen gerundet, innen und unten dunkler */
const kronenlicht=P=>{const m=V(),mi=V(1e9,1e9,1e9),ma=V(-1e9,-1e9,-1e9);for(const p of P){mi.min(p);ma.max(p)}m.addVectors(mi,ma).multiplyScalar(.5);const R=V().subVectors(ma,mi).multiplyScalar(.5).addScalar(.6);
 return{m,R,unten:mi.y,oben:ma.y,licht:p=>{const d=V((p.x-m.x)/R.x,(p.y-m.y)/R.y,(p.z-m.z)/R.z),l=d.length(),n=d.clone().addScaledVector(hoch,.45).normalize();
  const q=klemm((p.y-mi.y)/(ma.y-mi.y+.1),0,1),h=klemm(.3+.8*l,.66,1.3)*mix(.8,1.24,q),w=klemm(q*.6+l*.75-.4,0,1);return[n,[h*mix(.92,1.05,w),h*mix(.8,1.14,w),h*mix(1,.85,w)]]}}};
const laubbaum=(G,karten,art,stufe,seed)=>{const r=dice(seed),S=sammler(),[sx,sy]=art.form,neig=lot(G.netz(art.m,0).scale(sx,sy,sx)),A=G.anker[art.m].map(a=>({p:V(a[0]*sx-neig[0]*klemm(a[1]*sy,0,7),a[1]*sy,a[2]*sx-neig[1]*klemm(a[1]*sy,0,7)),d:V(a[3]*sx,a[4]*sy,a[5]*sx).normalize()})),K=kronenlicht(A.map(a=>a.p));
 holz(S,stammform(G.netz(art.m,stufe?1:0).scale(sx,sy,sx),neig,art.jung?.4:.8));const nHolz=S.i.length,eiche=art.m.startsWith('eiche');
 const eine=(p,d,f,reihen,dreh)=>{const radial=p.clone().sub(K.m).normalize(),a=d.clone().multiplyScalar(.45).addScaledVector(radial,.55).addScaledVector(hoch,.28).addScaledVector(zufall(r),.55).normalize(),s=V().crossVectors(a,zufall(r)).normalize();if(dreh)s.applyAxisAngle(a,1.57);
  const L=mix(art.l[0],art.l[1],r())*f*.9,nr=art.k[r()*art.k.length|0],g=GRUND/HELL[nr],kk=karten[nr];karte(S,{uv:[kk.uv[0],kk.uv[1],kk.uv[2],kk.uv[1]+(kk.uv[3]-kk.uv[1])*.72],fuss:[.5,1],m:[kk.m[0],kk.m[1]*.72]},p.clone().addScaledVector(a,-L*.45),a,s,L,art.hang*(.5+r()),q=>{const[n,c]=K.licht(q);return[n,c.map(x=>x*g)]},reihen)};
 if(art.jung){A.forEach((q,i)=>(!stufe||i%2===0)&&eine(q.p,q.d,stufe?1.7:1,2));return{g:netz(S),nHolz,A}}
 if(stufe){A.forEach((q,i)=>{if(i%2===0)eine(q.p,q.d,2.15,2)});for(let i=0;i<18;i++){const q=A[i*7%A.length];eine(q.p.clone().lerp(K.m,.4),q.d,2.4,2)}}
 else{A.forEach(q=>eine(q.p,q.d,.9,2));A.forEach((q,i)=>i%4&&eine(q.p.clone().addScaledVector(zufall(r),.7),q.d,.8,2));if(!art.licht)A.forEach((q,i)=>(i%3||eiche)&&eine(q.p.clone().addScaledVector(zufall(r),1.1),q.d,.82,2)); // erst je Astpunkt eine Karte, so bleibt die Krone auch mit weniger Karten geschlossen
  A.forEach((q,i)=>{if(eiche&&i%2)eine(q.p.clone().addScaledVector(zufall(r),1.3).addScaledVector(hoch,.3),q.d,.9,2);if(i%2===0){const n=A.reduce((b,o)=>{if(o===q)return b;const d=o.p.distanceToSquared(q.p);return d<b[0]?[d,o]:b},[1e9,q])[1];eine(q.p.clone().lerp(n.p,.5).lerp(K.m,.12),q.d,.95,2)}});
  A.forEach((q,i)=>{if(i%3===0)eine(q.p.clone().lerp(K.m,.34),q.d,1,2);else if(i%3===1)eine(q.p.clone().addScaledVector(zufall(r),.8),q.d,.72,2,true)});
  /* Zwischenpunkte entlang der Äste: wo das Holz am weitesten von jeder Karte entfernt ist, kommt noch eine hin */
  const W=stammform(G.netz(art.m,0).scale(sx,sy,sx),neig,.8),H=W.attributes.position,I=W.index.array,unten=eiche?4.6:Math.max(4,Math.min(...A.map(q=>q.p.y))-2),C=[],da=A.map(q=>q.p),ec=[V(),V(),V()];
  /* Auch die Mitten langer Äste: die einfache Form hat nur an den Enden Punkte */
  for(let t=0;t<I.length;t+=3){for(let k=0;k<3;k++)ec[k].fromBufferAttribute(H,I[t+k]);for(let k=0;k<3;k++){const a=ec[k],b=ec[(k+1)%3],n=Math.ceil(a.distanceTo(b)/.9);for(let j=1;j<n;j++){const p=a.clone().lerp(b,j/n);if(p.y>unten&&Math.hypot(p.x,p.z)>1.1)C.push([p,0])}}}
  for(let i=0;i<H.count;i++){const p=V().fromBufferAttribute(H,i);if(p.y>unten&&Math.hypot(p.x,p.z)>1.1)C.push([p,0])}for(const c of C)c[1]=Math.min(...da.map(o=>o.distanceToSquared(c[0])));
  for(let n=0;n<(eiche?120:art.licht?24:36)&&C.length;n++){let b=C[0];for(const c of C)if(c[1]>b[1])b=c;if(b[1]<(eiche?.28:.5))break;const p=b[0];eine(p.clone().addScaledVector(hoch,.2).addScaledVector(zufall(r),eiche?.55:.2),p.clone().sub(K.m).normalize(),eiche?.9:.86,2);for(const c of C)c[1]=Math.min(c[1],c[0].distanceToSquared(p))}}
 return{g:netz(S),nHolz,A}};
/* Fichte: Stamm GE-010 (14 m) mit Astpunkten, darauf Nadelzweige */
const fichte=(karten,stufe,seed)=>{const r=dice(seed),S=sammler(),H=14;holz(S,GG_N.netz('fichte14',stufe?2:1),.75);const nHolz=S.i.length,A=GG_N.anker.fichte14,up=V(0,1,0);
 /* Zwei Lagen Zweige, gegeneinander verdreht: so ist von keiner Seite eine flache Platte zu sehen, auch aus der Ferne nicht */
 for(const[jede,gr,dreh,heb]of[[1,1,0,0],[2,.8,.55,.35]])for(let i=0;i<A.length;i+=jede){const a=A[i],k=karten[(i*7>>2)%karten.length],fuss=V(a[0],a[1],a[2]),d=V(a[3],a[4]-.22,a[5]).normalize(),h=a[1]/H,L=(1.35+1.5*(1-h))*(.85+r()*.3)*gr,[u0,o,u1,u]=k.uv;
  fuss.addScaledVector(d,-.3);const quer=V().crossVectors(d,up).normalize().applyAxisAngle(d,(r()-.5)*1.3+((i/jede&1)?.9:-.2)).multiplyScalar(L*k.m[0]/k.m[1]*.95),erste=S.N,hell=.8+.35*h+r()*.2;
  for(const[q,t]of[[-1,0],[1,0],[-1,1],[1,1]]){const p=fuss.clone().addScaledVector(quer,q).addScaledVector(d,t*L);p.y+=heb-t*.28*L*(1-h);if(dreh)p.applyAxisAngle(up,dreh);const n=V(d.x,d.y+.9,d.z).normalize();if(dreh)n.applyAxisAngle(up,dreh);
   ecke(S,p,n,q<0?u0:u1,t?o:u,t?[1.3*hell,1.3*hell,.85*hell]:[.55*hell,.62*hell,.6*hell],0,t)}
  S.i.push(erste,erste+1,erste+2,erste+1,erste+3,erste+2)}
 return{g:netz(S),nHolz}};

/* ================= Material der Bäume ================= */
let kit,G,GG,GG_N,G2,V3,ANK,an=false;
const baumstoff=(blatt,rinde,tiefe,grau,moos=1,jung=false)=>{const m=tiefe?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:blatt,alphaTest:.4}):new T.MeshLambertMaterial({map:blatt,alphaTest:.4,side:T.DoubleSide,vertexColors:true});
 /* Holz und Moos je Eckpunkt. Die Tiefenfassung von three.js hat keinen color_vertex, dort steht es nach begin_vertex */
 const moosig=`
  vHolz=holz.x;
  #if defined(USE_INSTANCING_COLOR)&&defined(USE_COLOR)
  if(holz.x>.5)vColor=color;
  #endif
  {vec3 mn=vec3(normal);
  #ifdef USE_INSTANCING
  mn=normalize(mat3(instanceMatrix)*mn);
  #endif
  float schatt=smoothstep(.1,.85,dot(mn.xz,vec2(.6,-.8)));vMoos=vec3(schatt*(1.-smoothstep(.2,2.6,position.y)),position.y,atan(position.z,position.x));}`;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{rindeT:{value:rinde},t:kit.clock,wehen:kit.wehen,fein:kit.fein});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 holz;varying float vHolz;varying vec3 vMoos;\n'+kit.GL.wind).replace('#include <color_vertex>','#include <color_vertex>'+(tiefe?'':moosig)).replace('#include <begin_vertex>','#include <begin_vertex>'+(tiefe?moosig:'')+`
  #ifdef USE_INSTANCING
  {vec2 o=instanceMatrix[3].xz;float ph=dot(position,vec3(1.3,2.1,1.7))+o.x;
  /* jeder Baum nach seinem Platz etwas höher, breiter oder (junge) schief: sonst stehen gleiche Formen in Reihe. Am Ursprung (fernes Bild) unverändert */
  float h1=fract(sin(dot(floor(o*8.),vec2(12.9898,78.233)))*437.585+.5),h2=fract(h1*37.);
  transformed*=vec3(1.+(.5-h2)*${jung?'.5':'.12'},1.+(h1-.5)*${jung?'.56':'.18'},1.+(.5-h2)*${jung?'.5':'.12'});${jung?'transformed.xz+=(vec2(h2,fract(h1*91.))-.5)*.2*transformed.y;':''}transformed.xz+=wiegen(o,transformed.y)*.8;transformed+=holz.y*wehen*(.25+boe(o))*vec3(.05*sin(t*3.3+ph),.035*sin(t*2.9+ph*1.3),.05*cos(t*3.1+ph));}
  #endif`);
  /* Mipmaps verdünnen die Deckung: mit der Stufe wird Alpha angehoben */
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHolz;uniform sampler2D rindeT;uniform float fein,wehen;varying vec3 vMoos;').replace('#include <map_fragment>',`{vec4 bl=texture2D(map,vMapUv),ri=texture2D(rindeT,vMapUv);vec2 px=vMapUv*vec2(textureSize(map,0));float stufe=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));bl.a*=1.+stufe*.3;
  ${grau?'bl.rgb=vec3(dot(bl.rgb,vec3(.2126,.7152,.0722)));':''}
  if(vHolz>.5){float fl=texture2D(rindeT,vec2(vMoos.z*.9,vMoos.y*.23)).g,fk=texture2D(rindeT,vec2(vMoos.z*2.7+.3,vMoos.y*.9)).g,m=smoothstep(.45,.8,vMoos.x*.7+(fl-.25)*1.8+(fk-.25)*1.2)*step(.02,vMoos.x)*${moos.toFixed(2)};ri.rgb=mix(ri.rgb,vec3(.07,.072,.028)*(.6+fk*2.5),m*.6);}
  ${moos?`ri.rgb=mix(ri.rgb,vec3(.085,.115,.028)*(.7+texture2D(rindeT,vec2(vMoos.z*1.7,vMoos.y*.7)).g*1.6),vHolz>.5?(1.-smoothstep(.45,1.5,vMoos.y+.35*sin(vMoos.z*3.+1.)))*.8:0.);`
  :`{float a=vMoos.z,y=vMoos.y,st=smoothstep(.62,.9,sin(y*11.+2.6*sin(a*2.+y*1.7)))*smoothstep(.1,.7,sin(a*3.+y*4.3)),ast=smoothstep(.55,.85,sin(y*2.9+a*2.)*sin(y*4.7-a*3.));
   ri.rgb=mix(ri.rgb*1.12,vec3(.035,.03,.024),max(max(st,ast),(1.-smoothstep(.3,1.6,y+.3*sin(a*4.)))*.75));}`}
  diffuseColor*=vHolz>.5?vec4(ri.rgb,1.):bl;
  if(wehen<.5)diffuseColor.rgb*=.62;}`);
  if(!tiefe)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',kit.DURCH('.22','1.1'))};
 m.customProgramCacheKey=()=>'herbstbaum'+(tiefe?' tief':'')+(grau?'g':'')+moos+(jung?'j':'');return m};

/* ================= Nahe Bäume: in die Liste von index.html einhängen ================= */
/* Maße für das ferne Bild aus den Astpunkten allein, damit sie vor dem Laden feststehen */
const mass=art=>{let r=0,h=0;const[sx,sy]=art.form;for(const a of ANK[art.m]){r=Math.max(r,Math.abs(a[0])*sx,Math.abs(a[2])*sx);h=Math.max(h,a[1]*sy)}return{w:2*(r+(art.jung?.8:1.5)),h:h+(art.jung?.8:1.3)}};
let NAH_,ZELLE_;const leer=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([],3));g.setIndex([]);return g};
const nah=(NAH,ZELLE,k_)=>{kit=Object.assign(kit||{},k_);NAH_=NAH;ZELLE_=ZELLE;const{S,CAP}=kit,weiss=new T.Color(1,1,1),blind=new T.MeshBasicMaterial();
 const nimm=()=>{const I=new T.InstancedMesh(leer(),blind,CAP);I.setColorAt(0,weiss);I.instanceColor.array.fill(1);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=true;I.receiveShadow=true;I.laub=true;I.eigen=()=>{};
  I.onBeforeShadow=()=>{I.alle=I.count;I.count=I.wirft.schatten};I.onAfterShadow=()=>{I.count=I.alle};S.add(kit.ruht(I));return I};
 for(const[k,art]of Object.entries(ARTEN)){const N=NAH[k]={kind:k,q:{B:0},teile:[nimm()],n:0,schatten:0,erste:ZELLE.length},M=N.mittel={teile:[nimm()],n:0,schatten:0};N.teile[0].wirft=N;M.teile[0].wirft=M;ZELLE.push({k,f:0,...mass(art)})}};
const atem=()=>new Promise(ok=>setTimeout(ok,0));
/* Formen und Zweigkarten bauen, je Art in einem Schritt */
const baeume=async()=>{const{nearT}=kit,laubK=G.karten('laub'),nadelK=GG.karten('zweige').filter(k=>k.name==='spruce');let seed=11;
 for(const[k,art]of Object.entries(ARTEN)){const blatt=art.nadel?GG.bild('zweige'):G.bild('laub'),rinde=art.nadel?GG_N.bild(art.rinde):G.bild(art.rinde),f=[0,1].map(s=>art.nadel?fichte(nadelK,s,seed):laubbaum(G,laubK,art,s,seed));seed+=7;
  const g=!art.nadel,mo=art.rinde==='birke'?0:1;[NAH_[k].teile[0],NAH_[k].mittel.teile[0]].forEach((I,e)=>{const m=baumstoff(blatt,rinde,false,g,mo,art.jung);if(art.nadel)m.color.setRGB(2.1,.72,.45); // Nadeln Richtung Oliv, am Material: gilt auch für die fernen Bilder
   kit.frost(m,'leaf');kit.melt(m,nearT);const b=f[e],n=b.g.index.count;
   I.geometry.dispose();I.geometry=b.g;I.material=m;I.customDepthMaterial=baumstoff(blatt,rinde,true,g,mo,art.jung);I.eigen=q=>b.g.setDrawRange(0,q>=1?1e9:b.nHolz+Math.ceil((n-b.nHolz)*mix(q,1,.04)/12)*12);(self.vorwaermen||(o=>kit.R.compile(o,kit.C,kit.S)))(I)});await atem()}};
/* Rückfall, wenn das Laden scheitert: die Kugelbäume der übrigen Insel, auf die Höhe der Herbstbäume gebracht. So bleibt kein Loch im Wald */
const ersatz=()=>{const{S,CAP}=kit;for(const[k,art]of Object.entries(ARTEN)){const von=NAH_[art.nadel?'fir':art.m.startsWith('birke')?'birch':'bunt'],N=NAH_[k],f=ZELLE_[N.erste].h/ZELLE_[von.erste].h,geo=von.teile.map(I=>I.geometry.clone().scale(f,f,f));
 for(const M of[N,N.mittel]){for(const I of M.teile)S.remove(I);M.teile=von.teile.map((v,i)=>{const I=new T.InstancedMesh(geo[i],v.material,CAP);I.setColorAt(0,new T.Color(1,1,1));I.instanceColor.array.fill(1);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=true;I.laub=v.laub;I.customDepthMaterial=v.customDepthMaterial;I.eigen=()=>{};S.add(kit.ruht(I));return I})}}};
const fern_=()=>kit.portray(k=>k.startsWith('h_'));

/* ================= Wald pflanzen ================= */
const KASTEN=[-1600,-2600,1100,-550],STEIN=[],STAND=new Map(),SAUM=new Map(),RAND=new Map(),BEIWERK={},RASTER_=6; // Kasten: x0, z0, x1, z1 um die vier Orte des Herbstwalds
let karteT,karteD,KW,KH,strassen;
const anteil=(x,z)=>self.PILOT.bei(x,z)[2];
const weg=(x,z)=>x>KASTEN[0]&&x<KASTEN[2]&&z>KASTEN[1]&&z<KASTEN[3]&&anteil(x,z)>.55;
/* Straßenpunkte in Kacheln: Abstand, Lage entlang und Seite für Lichtungen */
const wege=home=>{const m=new Map();home.forEach((R,n)=>R.P.forEach((p,i)=>{if(i%2)return;const k=Math.floor(p.x/64)*10000+Math.floor(p.z/64);m.has(k)||m.set(k,[]);m.get(k).push({x:p.x,y:p.y,z:p.z,rx:R.right[i].x,rz:R.right[i].z,s:i*R.STEP+n*977,n})}));
 return(x,z,w=2)=>{let b=null,d=1e9;const i=Math.floor(x/64),j=Math.floor(z/64);for(let a=i-w;a<=i+w;a++)for(let c=j-w;c<=j+w;c++)for(const q of m.get(a*10000+c)||[]){const e=(q.x-x)**2+(q.z-z)**2;if(e<d){d=e;b=q}}return b?{d:Math.sqrt(d),s:b.s,n:b.n,q:b,seite:(x-b.x)*b.rx+(z-b.z)*b.rz>0?1:-1,q:b}:{d:999,s:0,n:0,seite:1,q:null}}};
/* Lichtungen: abwechselnd links und rechts, je etwa 80 m lang. 1 offen */
const offen=(x,z,w)=>{if(w.d>110)return false;const p=((w.s+kit.noise(x/27,z/27)*40)/290+(w.seite>0?0:.5))%1;return p<.27&&w.d<40+70*Math.sin(p/.27*3.14159)};
const pflanze=({kinds,stones,shade,GX,EXT,CELL,home,k})=>{kit=Object.assign(kit||{},k);const{ground,away,free,wet,noise,snowy,village,tilled,plot}=kit,alt=[],kugel=[];SAUM.clear();strassen=wege(home);
 const zelle=(x,z)=>Math.round((z+EXT)/CELL)*(GX+1)+Math.round((x+EXT)/CELL);
 for(const s of kinds.bush||[])if(s.c)rosa(s.c,s.x,s.z);
 /* Was bisher im Herbstwald stand, weicht. Außerhalb bleibt jede Liste, wie sie war */
 for(const q in kinds){if(q.startsWith('h_'))continue;kinds[q]=kinds[q].filter(s=>{const fremd=/^(fir|cypress)$/.test(q)&&anteil(s.x,s.z)>.2,rund=/^(leaf|bunt|birch|pine)$/.test(q)&&anteil(s.x,s.z)>.15;if(!(weg(s.x,s.z)||q==='bush'&&anteil(s.x,s.z)>.01||fremd||rund))return true;
  /* Kugelbäume auch im Übergang und im Dorf: an ihre Stelle kommt ein kleiner Herbstbaum */
  if(village(s.x,s.z)&&!fremd){if(!rund)return true;kugel.push(s)}else if(rund&&!weg(s.x,s.z))kugel.push(s);
  shade[zelle(s.x,s.z)]=0;alt.push(s);return false})}
 for(let i=stones.length;i--;)if(weg(stones[i].x,stones[i].z))stones.splice(i,1);
 const steht=kit.platz();for(const q in kinds)for(const s of kinds[q])steht.belege(s.x,s.z,1.5);
 KW=Math.ceil((KASTEN[2]-KASTEN[0])/RASTER_);KH=Math.ceil((KASTEN[3]-KASTEN[1])/RASTER_);karteD=new Uint8Array(KW*KH*4);
 const klecks=(x,z,rad,kan,wert)=>{const ci=(x-KASTEN[0])/RASTER_,cj=(z-KASTEN[1])/RASTER_,n=Math.ceil(rad/RASTER_);for(let j=Math.max(0,cj-n|0);j<=Math.min(KH-1,cj+n);j++)for(let i=Math.max(0,ci-n|0);i<=Math.min(KW-1,ci+n);i++){const d=Math.hypot(i+.5-ci,j+.5-cj)*RASTER_/rad;if(d<1){const o=(j*KW+i)*4+kan;karteD[o]=Math.max(karteD[o],255*wert*Math.min(1,(1-d)*2.2))}}};
 const eben=(x,z,y)=>y>4.2&&!wet(x,z,y)&&snowy(x,z,y)<.4&&!tilled.has(plot(x,z))&&Math.hypot(ground(x+4,z)-y,ground(x,z+4)-y)<3.4;
 /* Farben in Gruppen: eine ruhige Lage im Gelände wählt den Ton, Rot nur hier und da. Laubbäume bekommen die Farbe ganz von hier */
 const TON={eiche:['#b07c26','#9c5722','#ac8a28'],ahorn:['#d29a1e','#c26a20','#b4521f','#a23a20'],birke:['#e0ae26','#d6ac2c','#c2a22c'],buche:['#a9602a','#b98226','#a48a2e']};
 const farbe=(r,art,x,z)=>{if(art==='h_fichte')return new T.Color(.9,.88,.8).multiplyScalar(.85+r()*.2); // gedämpftes Oliv, kein Grasgrün im Herbstton
  const n=noise(x/55+19,z/55+7)*.8+noise(x/19+3,z/19)*.2,L=TON[art==='h_jung'?'ahorn':art.slice(2,-1)];let h=n<.43?L[0]:n<.57?L[1]:n<.73||!L[3]?L[2]:L[3];if(r()<.035&&!art.startsWith('h_birke'))h='#a8402a';else if(r()<.12)h=L[r()*3|0];
  return new T.Color(h).multiplyScalar((.87+r()*.26)/GRUND)};
 /* tiefster Boden rund um den Fuß: am Hang sinkt das Ding ein, statt talseits zu schweben */
 const fuss=(x,z,y,w,max)=>Math.max(y-max,Math.min(y,ground(x+w,z),ground(x-w,z),ground(x,z+w),ground(x,z-w)));
 /* junge Bäume mischen die Töne aller Arten, nach dem Platz (ohne den Würfel zu verbrauchen) */
 const JUNG=['#d29a1e','#c26a20','#9c5722','#b98226','#a8472a','#bfa02a','#b4521f'],mischen=(c,x,z)=>{const h=((Math.sin(x*12.9898+z*78.233)*437.585)%1+1)%1;return c.set(JUNG[h*7|0]).multiplyScalar((.8+(h*91%1)*.36)/GRUND)};
 const setze=(art,x,z,k,r,a)=>{const y=ground(x,z),s={x,y:fuss(x,z,y,ARTEN[art].stamm*k,.6)-.3*k,z,r:r()*6,k,f:0,c:farbe(r,art,x,z),a:a??(r()*6.283)};if(art==='h_jung')mischen(s.c,x,z);kinds[art].push(s);if(k>.6){shade[zelle(x,z)]=1;klecks(x,z,9.5*k,1,1)}else klecks(x,z,4,1,.7);return s};
  /* Lichte Höhe: kein Astpunkt samt hängender Karte unter 4,5 m über der Fahrbahn */
 const lichtraum=(art,x,z,y,k,a,sy_)=>{const[sx,sy]=ARTEN[art].form,c=Math.cos(a),s=Math.sin(a);return ANK[ARTEN[art].m].every(q=>{const lx=q[0]*sx*k,lz=q[2]*sx*k;return away(x+lx*c+lz*s,z-lx*s+lz*c)>5.6||y-.3*k+q[1]*sy*k-1.4*k>sy_+4.5})};
 /* Alte Eichen als Blickfang: nah an der Straße, der weiteste Ast über der Fahrbahn */
 const arm={};for(const n of['h_eiche1','h_eiche2']){let b=null,w=0;for(const a of ANK[ARTEN[n].m]){const d=Math.hypot(a[0],a[2]);if(d>w&&a[1]<11){w=d;b=a}}arm[n]=Math.atan2(b[0],b[2])}
 const rh=dice(515);home.forEach((R,n)=>{let naechste=40,gegen=0;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z)){naechste=s+25;continue}
   const seite=gegen||(rh()<.5?1:-1),d=8.8+rh()*1.4,x=p.x+v.x*d*seite,z=p.z+v.z*d*seite,y=ground(x,z);if(!eben(x,z,y)||Math.abs(y-p.y)>2.2||away(x,z)<8.4||!free(x,z,8)||village(x,z)||!steht.frei(x,z,5)){naechste=s+9;continue}
   const art=rh()<.5?'h_eiche1':'h_eiche2',a=Math.atan2(-v.x*seite,-v.z*seite)-arm[art];steht.belege(x,z,5.5);setze(art,x,z,1.2+rh()*.26,rh,a);if(!gegen&&rh()<.65){gegen=-seite;naechste=s+13+rh()*8}else{gegen=0;naechste=s+55+rh()*60}}});
 /* Die große Eiche am Ausgang zum Dorf, wie sie vor dem Umbau dort stand */
 if(weg(307,-1862)&&away(307,-1862)>8.4){let a=0;const y=ground(307,-1862);while(a<6&&!lichtraum('h_eiche2',307,-1862,y,1.25,a,y))a+=1.05;steht.belege(307,-1862,5.5);setze('h_eiche2',307,-1862,1.3,dice(31),a)}
 /* Holzstapel und Hochsitz: wenige Plätze, vor den Bäumen belegt */
 const beiwerk={holzstapel:[],hochsitz:[]},rw2=dice(4711);let wechsel=0;home.forEach(R=>{let naechste=260;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;naechste=s+40;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;const seite=rw2()<.5?1:-1,hoch_=wechsel%2,d=hoch_?14+rw2()*6:10+rw2()*2,x=p.x+v.x*d*seite,z=p.z+v.z*d*seite,y=ground(x,z);
   if(!eben(x,z,y)||Math.abs(y-p.y)>2||away(x,z)<9||village(x,z)||!free(x,z,7)||!steht.frei(x,z,3))continue;steht.belege(x,z,4.5);wechsel++;naechste=s+900+rw2()*500;
   /* Stapel längs zur Straße, der Sitz schaut zu ihr */
   beiwerk[hoch_?'hochsitz':'holzstapel'].push({x,y:y-.08,z,r:Math.atan2(-v.x*seite,-v.z*seite),k:1})}});
 /* Schattenbäume auf der Sonnenseite (Sonne nach -x, +z): ihre Kronen werfen Flecken quer über die Straße */
 const rs_=dice(4242);home.forEach(R=>{let naechste=20;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z)){naechste=s+25;continue}
   const zur=v.x*-.77+v.z*.64,seite=Math.abs(zur)>.25?Math.sign(zur):rs_()<.5?1:-1,d=8.6+rs_()*1.8,x=p.x+v.x*d*seite,z=p.z+v.z*d*seite,y=ground(x,z),q=rs_(),art=q<.45?'h_eiche'+(rs_()<.5?1:2):q<.75?'h_buche1':'h_ahorn'+(rs_()<.5?1:2),k=(q<.45?1.05:1.2)+rs_()*.25;naechste=s+7;
   if(!eben(x,z,y)||Math.abs(y-p.y)>2.5||away(x,z)<8.4||!free(x,z,7)||village(x,z)||!steht.frei(x,z,4.2))continue;let a=rs_()*6.283,n=0;while(n<6&&!lichtraum(art,x,z,y,k,a,p.y)){a+=1.05;n++}if(n===6)continue;steht.belege(x,z,4.2);setze(art,x,z,k,rs_,a);naechste=s+17+rs_()*14}});
 /* Birkengruppen mit einer dunklen Fichte dabei: helle Stämme nah genug, dass man sie sieht */
 const rb=dice(7117);home.forEach(R=>{let naechste=150;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;naechste=s+170+rb()*90;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;const seite=rb()<.5?1:-1,d=12+rb()*4,cx=p.x+v.x*d*seite,cz=p.z+v.z*d*seite,n=4+(rb()*3|0),fi=rb()<.6;
   for(let k=0;k<n+fi;k++){const x=cx+(rb()-.5)*11,z=cz+(rb()-.5)*11,y=ground(x,z);if(!eben(x,z,y)||away(x,z)<9.5||!free(x,z,8)||village(x,z)||!steht.frei(x,z,1.7))continue;if(k<n)rb();const art=k===n?'h_fichte':'h_birke1';steht.belege(x,z,k===n?2.4:1.7);setze(art,x,z,.8+rb()*.3,rb)}}});
 /* Waldrand in drei Höhen und Wald dahinter. Arten stehen in Gruppen beisammen */
 const r=dice(90210),a=6.6;for(let zz=KASTEN[1],reihe=0;zz<KASTEN[3];zz+=a*.87,reihe++)for(let xx=KASTEN[0]+(reihe&1)*a/2;xx<KASTEN[2];xx+=a){
  const x=xx+(r()-.5)*a*.75,z=zz+(r()-.5)*a*.75,q=r(),q2=r(),d0=away(x,z);if(d0<8.6||!weg(x,z))continue;const y=ground(x,z);if(!eben(x,z,y)||village(x,z)||!free(x,z,9)||y>250)continue;
  const w=strassen(x,z),d=Math.min(d0,w.d),licht=offen(x,z,w),wiese=noise(x/95+4,z/95)<.3&&d>35;
  let p=d<60?.86:d<140?.55:d<320?.3:.16;if(wiese)p*=.18;if(licht)p*=d<40?.025:.1;
  const g=noise(x/62+11,z/62)*.7+noise(x/26,z/26+5)*.3+(q2-.5)*.16; // Gruppen
  let art=g<.3?'h_birke':g<.46?'h_eiche':g<.62?'h_ahorn':g<.76?'h_buche':'h_eiche';if(noise(x/44+31,z/44+2)>.7&&r()<.75)art='h_fichte';if(art!=='h_fichte'){const v=r()<.5?1:2;art+=art==='h_birke'||art==='h_buche'?1:v}
  if(d<14){ // Saum: Jungbäume und halbhohe
   if(q>p*.55)continue;const k=art==='h_fichte'?.3+r()*.3:.3+r()*r()*.45;if(!steht.frei(x,z,2.2*k+1))continue;steht.belege(x,z,2.2*k+1);if(art!=='h_fichte'&&k<.56)setze('h_jung',x,z,.55+k*1.3,r);else setze(art,x,z,k,r);continue}
  if(q>p)continue;const e=r(),k=(e<.09&&d>16?1.32+r()*.25:e<.25?.45+r()*.2:d<24?.66+r()*.36:.82+r()*.4)*(art.startsWith('h_eiche')?1:1.05),b=art.startsWith('h_birke')?2.1:art==='h_fichte'?2.4:3;if(d>80&&y>165||!steht.frei(x,z,b*k))continue;steht.belege(x,z,b*k);setze(art,x,z,d>80?k*mix(1,.45,klemm((y-120)/45,0,1)):k,r)}
 /* Unterstand: junge Bäume füllen die Höhe zwischen Kraut und Kronen */
 const ru=dice(1313);for(let zz=KASTEN[1];zz<KASTEN[3];zz+=10)for(let xx=KASTEN[0];xx<KASTEN[2];xx+=10){
  const x=xx+(ru()-.5)*9,z=zz+(ru()-.5)*9,q=ru(),d=away(x,z);if(q>.4||d<12||d>55||!weg(x,z))continue;const y=ground(x,z);if(!eben(x,z,y)||village(x,z)||!free(x,z,9)||offen(x,z,strassen(x,z))||!steht.frei(x,z,1.3))continue;
  steht.belege(x,z,1.3);setze('h_jung',x,z,.95+ru()*.55,ru)}
 const deckung=(x,z)=>x>KASTEN[0]&&x<KASTEN[2]&&z>KASTEN[1]&&z<KASTEN[3]?karteD[(((z-KASTEN[1])/RASTER_|0)*KW+((x-KASTEN[0])/RASTER_|0))*4+1]/255:0;
 /* Offene Strecken: Gruppen aus 5 bis 9 Bäumen, abwechselnd links und rechts, auch zwischen den Häusern */
 const rg=dice(6161);home.forEach(R=>{let naechste=30,seite=1;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;const p=R.P[i],v=R.right[i];naechste=s+12;if(!weg(p.x,p.z))continue;
   const d=16+rg()*7,cx=p.x+v.x*d*seite,cz=p.z+v.z*d*seite;if(deckung(cx,cz)>.25||deckung(p.x+v.x*30*seite,p.z+v.z*30*seite)>.6)continue;
   const haupt=['h_eiche1','h_eiche2','h_ahorn1','h_buche1','h_ahorn2','h_birke1'][rg()*6|0],soll=5+(rg()*5|0),L=[];
   for(let n=0;n<50&&L.length<soll;n++){const l=(rg()-.5)*28,q=(rg()-.5)*13,x=cx+v.z*l+v.x*q,z=cz-v.x*l+v.z*q,y=ground(x,z),art=L.length===soll-1?'h_fichte':rg()<.75?haupt:rg()<.5?'h_birke1':'h_ahorn1',k=(L.length<2?.9:.5)+rg()*.3;
    if(!eben(x,z,y)||away(x,z)<9.5||!free(x,z,5)||!steht.frei(x,z,1.6*k+1.2))continue;steht.belege(x,z,1.6*k+1.2);L.push(setze(art,x,z,k,rg))}
   if(L.length>2){naechste=s+40+rg()*30;seite=-seite}}});
 /* Statt Kugelbäumen in den Orten kleine Herbstbäume */
 const rk=dice(818);for(const t of kugel){const art=['h_ahorn1','h_buche1','h_ahorn2','h_eiche1'][rk()*4|0];if(away(t.x,t.z)>7)setze(art,t.x,t.z,Math.max(.4+rk()*.2,anteil(t.x,t.z)<.55?Math.min(1,(t.k||1)*.65):0),rk)}
 /* Gewicht des Herbstwalds für den Boden, und Nähe zur Straße für das Laub am Rand */
 for(let j=0;j<KH;j++)for(let i=0;i<KW;i++){const x=KASTEN[0]+(i+.5)*RASTER_,z=KASTEN[1]+(j+.5)*RASTER_,o=(j*KW+i)*4;karteD[o]=255*klemm((anteil(x,z)-.15)/.7,0,1);karteD[o+3]=255}
 karteT=new T.DataTexture(karteD,KW,KH);karteT.magFilter=karteT.minFilter=T.LinearFilter;karteT.needsUpdate=true;
 /* Moosige Steine, Stümpfe und liegende Stämme */
 const rs=dice(3117),dinge={stein2:[],stein4:[],stumpf:[],stamm:[]},pilze=[];
 home.forEach(R=>{for(let i=0;i<R.P.length;i+=3){const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;for(const seite of[-1,1]){if(rs()>.5)continue;const d=6.6+rs()**2*24,x=p.x+v.x*d*seite+(rs()-.5)*5,z=p.z+v.z*d*seite+(rs()-.5)*5,y=ground(x,z);if(!eben(x,z,y)||away(x,z)<6.5||!free(x,z,7)||!steht.frei(x,z,.4))continue;
   const q=rs();if(q<.78){const n=rs()<.5?'stein2':'stein4',k=.65+rs()*rs()*.8;dinge[n].push({x,y:y-.12*k,z,r:rs()*6,k});if(rs()<.6)for(let e=0;e<2;e++){const X=x+(rs()-.5)*3.4,Z=z+(rs()-.5)*3.4;if(away(X,Z)>6)dinge[rs()<.5?'stein2':'stein4'].push({x:X,y:ground(X,Z)-.08,z:Z,r:rs()*6,k:k*(.25+rs()*.3)})}}
   else if(d>10){const t=q<.9?'stumpf':'stamm',e={x,y:y-.08,z,r:rs()*6,k:.8+rs()*.5};dinge[t].push(e);if(t==='stumpf'&&rs()<.6)pilze.push({x:x+.8*e.k,y:ground(x+.8*e.k,z+.2)-.02,z:z+.2,r:rs()*6,k:1.6+rs()})}}}});
 /* Gruppen am Straßenrand: ein Moosfels, darum Farne, dahinter Sträucher. Dazwischen Ruhe */
 const rw_=dice(2929);home.forEach(R=>{for(const seite of[-1,1]){let naechste=rw_()*14;for(let i=0;i<R.P.length;i++){const s=i*R.STEP;if(s<naechste)continue;naechste=s+17+rw_()*14;const p=R.P[i],v=R.right[i];if(!weg(p.x,p.z))continue;
   const d=8.2+rw_()*3,x=p.x+v.x*d*seite,z=p.z+v.z*d*seite,y=ground(x,z),q=rw_();if(!eben(x,z,y)||away(x,z)<7.8||village(x,z)||!free(x,z,6))continue;
   const k=Math.floor(x/BEET)*9973+Math.floor(z/BEET);SAUM.has(k)||SAUM.set(k,[]);SAUM.get(k).push([x,z,q,Math.atan2(v.x*seite,v.z*seite)]);
   if(rw_()<.6){const g=.8+rw_()*.6;dinge[rw_()<.5?'stein2':'stein4'].push({x,y:y-.14*g,z,r:rw_()*6,k:g})}}}});
 for(const[n,L]of Object.entries(dinge))for(const t of L)t.y+=fuss(t.x,t.z,ground(t.x,t.z),(n==='stamm'?1.4:.7)*t.k,n==='stamm'?.3:.22)-ground(t.x,t.z);
 /* Am Holzstapel und Hochsitz bleibt Platz */
 const frei_=t=>!beiwerk.holzstapel.concat(beiwerk.hochsitz).some(b=>Math.hypot(b.x-t.x,b.z-t.z)<4.6);for(const n in dinge)dinge[n]=dinge[n].filter(frei_);for(let i=pilze.length;i--;)if(!frei_(pilze[i]))pilze.splice(i,1);
 for(const q in kinds)if(q.startsWith('h_'))for(const t of kinds[q]){const k=Math.floor(t.x/8)*9973+Math.floor(t.z/8);STAND.has(k)||STAND.set(k,[]);STAND.get(k).push([t.x,t.z,ARTEN[q].stamm*t.k])}
 STEIN.push(dinge);Object.assign(BEIWERK,beiwerk,{pilz:pilze});return alt};
/* Die Steine liegen im Atlas fast ganz im Moos, unten nur ein heller Felsstreifen. Um .15 tiefer gegriffen: grauer Fels, Moos in Flecken obenauf */
const felsig=g=>{const u=g.attributes.uv,p=g.attributes.position,c=g.attributes.color;for(let i=0;i<u.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=Math.sin(x*9.1+z*4.3)*.05+Math.sin(z*11.7-x*3.1+y*5.)*.04;u.setY(i,klemm(u.getY(i)+.11+w*1.8,.02,.485));const d=klemm(.55+y*1.1,.55,1)*.7;c.setXYZ(i,c.getX(i)*d*1.05,c.getY(i)*d*.99,c.getZ(i)*d*.82)}return g};
const lege=()=>{const wald=G.stoff('wald',{vertexColors:true,normal:0,color:new T.Color(.82,.8,.76)}),D=STEIN[0]||{};kit.frost(wald,'top');WALD=wald;
 for(const[n,L]of Object.entries(D)){if(!L.length)continue;const grob=G.E.formen[n].lod.length>1;const form_=s=>n.startsWith('stein')?felsig(G.netz(n,s)):G.netz(n,s);kit.place([[form_(0),wald,grob?form_(1):null,.12]],L,true,n.startsWith('stein')?340:220,200)}};
/* Beiwerk (zweite Gruppe): erst nach der Hauptgruppe, fehlt es, läuft alles ohne */
let WALD;const lege2=async()=>{const g=await ASSETS.hole('herbst2');if(!g)return;try{g.bild('pilz')}catch(e){return}if(!await g.bereit())return;
 for(const n of['holzstapel','hochsitz'])if(BEIWERK[n]?.length)kit.place([[g.netz(n,0),WALD,g.netz(n,1),.12]],BEIWERK[n],true,420,300,1);
 if(BEIWERK.pilz?.length)kit.place([[g.netz('pilz',0),new T.MeshLambertMaterial({map:g.bild('pilz'),vertexColors:true})]],BEIWERK.pilz,false,70,120,2)};

/* ================= Boden: Laubdecke und Moosgrün ================= */
const einfarbig=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return{value:t}};
/* Bis die Bilder da sind, steht ihre mittlere Farbe */
const BODEN={hbD:einfarbig(135,90,48),hbM:einfarbig(113,98,52),hbW:einfarbig(135,121,60)};
const AUFHELL=w=>`#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS>0
  reflectedLight.indirectDiffuse+=directionalLights[0].color*diffuseColor.rgb*${w};
  #endif`;
const boden=s=>{if(!karteT)return;Object.assign(s.uniforms,{hbK:{value:karteT},hbD:BODEN.hbD,hbM:BODEN.hbM,hbW:BODEN.hbW});
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D hbK,hbW,hbD,hbM;').replace('#include <lights_fragment_end>',AUFHELL('.085*hbDa')).replace('#include <normal_fragment_maps>',`float hbDa=0.;{vec2 hu=(vW.xz-vec2(${KASTEN[0]}.,${KASTEN[1]}.))/vec2(${KW*RASTER_}.,${KH*RASTER_}.);
  if(hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.){vec4 hk=texture2D(hbK,hu);if(hk.r>.004){vec2 q=vW.xz;
   /* drei Zugriffe wie bisher: dichtes Laub (HE-022), Laub mit Moos (HE-022), Herbstwiese (HE-023). Die großen Flecken kommen aus dem Rauschen */
   float n1=texture2D(nT,q/31.).r,n2=texture2D(nT,q/8.3+.3).g,n3=texture2D(nT,q/2.1).r;
   vec3 wd=texture2D(hbD,q/3.).rgb,wm=texture2D(hbM,mat2(.8,.6,-.6,.8)*q/4.6+vec2(n1,n2)*3.1+n3*.3).rgb,ww=texture2D(hbW,mat2(.6,-.8,.8,.6)*q/4.3+vec2(n2,n1)*2.3+n3*.22).rgb;
   vec3 moos=mix(ww,wm,.7*smoothstep(.02,.45,hk.g+(n2-.5)*1.1))*mix(vec3(.82,.88,.84),vec3(1.14,1.04,.9),smoothstep(.3,.7,n1))*(.95+.1*n3);
   vec3 laub=wd*mix(vec3(.8,.78,.72),vec3(1.05,1.05,1.),smoothstep(.3,.7,n2*.6+n1*.4));moos*=vec3(1.2,1.2,1.04);
   float deck=smoothstep(.02,1.12,hk.g*.82+(n2-.5)*.9+(n1-.5)*.35+(n3-.5)*.14);
   float da=smoothstep(.0,.5,hk.r)*(1.-rw)*(1.-sw)*(1.-sn);hbDa=da;diffuseColor.rgb=mix(diffuseColor.rgb,mix(moos,laub*vec3(1.14,1.08,1.),deck)*(1.-.04*hk.g),da);kipp*=1.-.5*da;}}}
  #include <normal_fragment_maps>`)};

/* ================= Unterwuchs rund um den Fahrer: Grasbüschel, Farn und rote Sträucher, liegendes Laub ================= */
let flur=null;
const flurBau=()=>{const{S,clock,wehen,GL}=kit;
 const form=art=>{const p=[],n=[],u=[],ix=[],w=[];if(art==='laub'||art==='rand'){for(const[x,z]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){p.push(x,0,z);n.push(0,1,0);u.push(x+.5,z+.5);w.push(0)}ix.push(0,2,1,1,2,3)}
   else for(let e=0;e<3;e++){const a=e*1.047+.3,c=Math.cos(a),s=Math.sin(a),o=p.length/3,kipp=art==='gras'?.12:.28;for(const t of[0,1])for(const q of[-.5,.5]){p.push(c*q-s*t*kipp,t*(1-kipp*.5),s*q+c*t*kipp);n.push(-s*.25,1,c*.25);u.push(q+.5,1-t);w.push(t)}ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('wind',new T.Float32BufferAttribute(w,1));g.setIndex(ix);return g};
 /* Fertige Form aus den Assets (Farn, Strauch): nur die Blätter, Wind wächst mit der Höhe */
 const fertig=(name,stoff)=>{const g=(G.form(name).find(t=>t.s===stoff)||G.form(name)[0]).g.clone();g.computeBoundingBox();const P=g.attributes.position,H=g.boundingBox.max.y||1;g.setAttribute('wind',new T.Float32BufferAttribute(Array.from({length:P.count},(_,i)=>klemm(P.getY(i)/H,0,1)*.6),1));return g};
 const netz_=(art,g,map,cap)=>{const feld=new T.InstancedBufferAttribute(new Float32Array(cap*4),4),ganz=art==='farn'||art==='strauch',flach=art==='laub'||art==='rand';g.setAttribute('feld',feld);
  const m=new T.MeshLambertMaterial({map,alphaTest:art==='laub'?.45:.36,side:ganz?T.FrontSide:T.DoubleSide,vertexColors:ganz});
  if(flach){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=art==='rand'?-12:-8}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{t:clock,wehen});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 feld;attribute float wind;varying vec2 vLok;\n'+GL.wind).replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=feld.xy+uv*feld.zw;vLok=uv-.5;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec2 o=instanceMatrix[3].xz;transformed.xz+=wind*wehen*(.04+.1*boe(o))*vec2(sin(t*2.1+o.x*1.7),cos(t*1.8+o.y*1.3));}\n#endif');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vLok;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>',AUFHELL('.07')).replace('#include <alphatest_fragment>',art==='laub'?'if(length(vLok)>.36+.14*sin(atan(vLok.y,vLok.x)*5.+vMapUv.x*90.))discard;\n#include <alphatest_fragment>':'{vec2 px=vMapUv*vec2(textureSize(map,0));float st=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+st*.3;}\n#include <alphatest_fragment>')};m.customProgramCacheKey=()=>'herbstflur '+(art==='laub'?art:ganz?'form':'karte');
  const I=new T.InstancedMesh(g,m,cap);I.setColorAt(0,new T.Color(1,1,1));I.frustumCulled=false;I.count=0;I.visible=false;I.receiveShadow=true;S.add(kit.ruht(I));I.feld=feld;return I};
 return{gras:netz_('gras',form('gras'),GG.bild('gras'),11000),kraut:netz_('kraut',form('kraut'),GG.bild('kraut'),1800),laub:netz_('laub',form('laub'),G.bild('laub'),3000),rand:netz_('rand',form('rand'),G.bild('rand'),360),heide:netz_('heide',form('kraut'),G.bild('heide'),500),
  farn:netz_('farn',fertig('farnG','he020_fronds'),G.bild('farn'),260),strauch:netz_('strauch',fertig('strauchR','he021_leaves'),G.bild('strauch'),90),beete:new Map(),ort:null}};
const BEET=24;
const saeen=function*(i,j){const STELLEN=(BEIWERK.holzstapel||[]).concat(BEIWERK.hochsitz||[]),{ground,away,free,wet,noise,snowy,tilled,plot,paved}=kit,r=dice(i*7349+j*9967+5),L={gras:[],kraut:[],laub:[],rand:[],heide:[],farn:[],strauch:[]};if(!weg((i+.5)*BEET,(j+.5)*BEET)&&!weg(i*BEET,j*BEET)&&!weg((i+1)*BEET,(j+1)*BEET))return L;
 const GK=GG.karten('gras'),KK=GG.karten('kraut'),von=n=>GK.filter(k=>k.name.startsWith(n)),trocken=von('dry'),frisch=von('lush'),heide=G.karten('heide').slice(2),kurz=KK.filter(k=>/grass/.test(k.name)),blatt=G.karten('laub');
 const nimm=(liste,x,y,z,k,h,w,c,teil)=>{let[l,o,re,u]=k.uv;if(teil){const a=re-l,b=u-o;l+=a*teil[0];re=l+a*.6;o+=b*teil[1];u=o+b*.3}liste.push({x,y,z,r:r()*6.283,w,h,uv:[l,o,re-l,u-o],c})},form=(liste,x,z,k,c,sink=.06)=>!STELLEN.some(b=>Math.hypot(b.x-x,b.z-z)<4)&&liste.push({x,y:ground(x,z)-sink,z,r:r()*6.283,w:k,h:k*(.6+r()*.6),uv:[0,0,1,1],c,kx:(r()-.5)*.34,kz:(r()-.5)*.34}),
 farne=(x,z,n,braun)=>{for(let e=0;e<n;e++){const X=x+(e?(r()-.5)*2.6:0),Z=z+(e?(r()-.5)*2.6:0),t=.8+r()*.35,g=r();if(away(X,Z)<6.4)continue;form(L.farn,X,Z,e?.28+r()*.35:.6+r()*.35,braun?[t*1.35,t*.85,t*.45]:g<.3?[t*1.35,t*1.15,t*.45]:[t*.92,t*.95,t*.52],.03)}};
 const d0=away((i+.5)*BEET,(j+.5)*BEET),stufe=d0<34?.66:1.4;
 for(let v=0;v<BEET;v+=stufe){yield;for(let u=0;u<BEET;u+=stufe){const x=i*BEET+u+r()*stufe,z=j*BEET+v+r()*stufe,q=r(),e=r(),d=away(x,z);if(d<4.85||!weg(x,z))continue;const y=ground(x,z);if(y<3.6||paved(x,z)>.1||snowy(x,z,y)>.5||wet(x,z,y)||tilled.has(plot(x,z))||!free(x,z,6))continue;
  const fleck=noise(x/7+2,z/7)*.65+noise(x/2.7,z/2.7)*.35,rand=klemm((d-4.8)/2.5,0,1),schatten=karteD[(((z-KASTEN[1])/RASTER_|0)*KW+((x-KASTEN[0])/RASTER_|0))*4+1]/255||0;
  const saum=d<8.2+fleck*2,wiese=smoothstep_(noise(x/13+4,z/13+8),.34,.72)*(1-.85*schatten),aus_=1-smoothstep_(d+fleck*8,13,31);
  /* Der Ton wechselt nur großflächig, nie von Büschel zu Büschel */
  const gelb=smoothstep_(noise(x/23+1,z/23+6),.35,.65),ton=[mix(.36,.56,gelb),mix(.5,.52,gelb),mix(.34,.34,gelb)],GL_=trocken;
  if(q<(saum?.85:wiese*(.3+.7*fleck)*aus_+.05)){const k=GL_[e*4|0]||trocken[0],h=(saum?mix(.11,.25,rand):(.12+.2*fleck)*(.6+.4*aus_))*(.7+r()*.6);const tt=[ton[0]*1.55,ton[1]*1.42,ton[2]*1.05].map(q=>q*(.95+r()*.1));nimm(L.gras,x,y-.04,z,k,h,h*(saum?3:2.4)*(stufe>1.2?1.5:1),tt);
   if(saum&&stufe<1){const X=x+(r()-.5)*.8,Z=z+(r()-.5)*.8;if(away(X,Z)>4.9)nimm(L.gras,X,ground(X,Z)-.05,Z,GL_[r()*4|0]||trocken[0],h*.75,h*2.6,tt)}}
  const f=noise(x/11+9,z/11)*.7+noise(x/4,z/4+3)*.3;
  /* Farn und rote Sträucher als räumliche Formen (HE-020, HE-021), Heidekraut als Karten (HE-025, ohne die violetten) */
  if(d>7&&f>.5&&schatten>.25&&r()<(.008+.03*schatten)*(noise(x/8+2,z/8)>.45?2:.2))farne(x,z,2+(r()*3|0),noise(x/17,z/17)>.55);
  else if(d>6&&f>.34&&f<.5&&schatten<.5&&r()<.03){const h=.32+r()*.25,t=.9+r()*.3;nimm(L.heide,x,y-.04,z,heide[r()*heide.length|0],h,h*1.4,[t,t,t*.85])}
  /* Laub: am Bankett dicht, unter Bäumen in Flecken */
  const lb=d<6.4?.1+.9*smoothstep_(noise(x/6,z/6),.4,.62):schatten*.85*smoothstep_(noise(x/3.5+5,z/3.5),.45,.66)+.01;for(let n=0;n<(d<6.4?2:2);n++){if(r()>lb)continue;const X=x+(r()-.5)*1.6,Z=z+(r()-.5)*1.6;if(away(X,Z)<4.85)continue;const gr=.28+r()*.34,hy=ground(X,Z)+.035+r()*.03,t=.5+r()*.45;nimm(L.laub,X,hy,Z,blatt[[0,0,3,5,6,6,7][r()*7|0]],1,gr,[t,t*1.02,t*.75],[.2,.15+r()*.4])}}}
for(const[x,z,q,w]of SAUM.get(i*9973+j)||[]){const herbstlich=q>.6,t=.95+r()*.2;
  /* w zeigt von der Straße weg: Sträucher hinten, Farne seitlich und davor */
  for(let n=0;n<5;n++){const a=w+1.1+n*1.25+r()*.6,l=1+r()*1.1,X=x+Math.sin(a)*l,Z=z+Math.cos(a)*l;if(away(X,Z)<6.5)continue;const g=r(),ton=herbstlich&&g<.6?[t*1.35,t*.85,t*.45]:g<.25?[t*1.35,t*1.22,t*.45]:[t*.98,t*.98,t*.52];form(L.farn,X,Z,.62+r()*.4,ton,.04)}
  if(q<.75)for(let n=0;n<3;n++){const a=w+(r()-.5)*1.3,l=1.3+r()*1.6,X=x+Math.sin(a)*l,Z=z+Math.cos(a)*l;if(away(X,Z)<6.8)continue;form(L.strauch,X,Z,.42+r()*.34,q<.35?[t*.95,t*.9,t*.9]:[t*1.12,t*1.12,t*.6],.08)}}
 /* Laubstreifen am Rand: dichte Seite zur Straße, der Neigung des Bodens angelegt */
 for(const[x,z,a,q,py]of RAND.get(i*9973+j)||[]){const c=Math.cos(a),s=Math.sin(a),h=Math.max(ground(x,z),Math.min(py,ground(x,z)+.25)),t=1.3+q*.4;L.rand.push({x,y:h+.065,z,r:a,w:3.1,h:1.2,uv:[0,(q*97|0)%4*.25+.004,1,.242],c:[t,t,t*.9],sx:(ground(x+c*1.5,z-s*1.5)-ground(x-c*1.5,z+s*1.5))/3,sz:(ground(x+s*.45,z+c*.45)-ground(x-s*.45,z-c*.45))/.9})}
 return L};
const smoothstep_=(v,a,b)=>{const t=klemm((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const WEIT=[26,34,46,66,78];
let fern=false;
const tick=(e,sprung)=>{if(!karteT)return;
 {const w=Math.hypot(Math.max(0,KASTEN[0]-e.x,e.x-KASTEN[2]),Math.max(0,KASTEN[1]-e.z,e.z-KASTEN[3]));if(!stand&&w<1500){stand='laedt';ASSETS.zaehle(laden())}if(stand!=='da')return;if(w>2500&&!fern){fern=true;G.frei();GG.frei();GG_N.frei();for(const k in BODEN)BODEN[k].value=MITTE[k]}else if(w<1500&&fern){fern=false;belege()}} // Rinde und Laub aus dem Grafikspeicher, beim Zurückkommen lädt three.js sie wieder hoch
const W=WEIT[kit.stufe()]||0;if(!flur){if(!W)return;flur=flurBau()}
 if(sprung)lauf=null;lauf??=verteile({x:e.x,y:e.y,z:e.z},sprung,W);if(sprung){while(!lauf.next().done);lauf=null}};
/* Säen und Verteilen dauern zusammen 7 bis 14 ms. Beim Fahren läuft es darum in Schritten: schritt() bekommt je Bild 1,5 ms, auf die Grafikkarte kommt jede Sorte erst, wenn sie fertig ist */
let lauf=null;const schritt=()=>{if(!lauf)return;const t=performance.now();do{if(lauf.next().done){lauf=null;return}}while(performance.now()-t<1.5)};
const verteile=function*(e,sprung,W){
 const abst=(i,j)=>Math.hypot(Math.max(0,i*BEET-e.x,e.x-(i+1)*BEET),Math.max(0,j*BEET-e.z,e.z-(j+1)*BEET));
 let neu=sprung?999:1,gesaet=false; /* ohne Sprung höchstens ein Beet je Durchlauf */ if(W)for(let ring=0;ring<=Math.ceil(W/BEET)+1&&neu>0;ring++){const I=Math.floor(e.x/BEET),J=Math.floor(e.z/BEET);for(let i=I-ring;i<=I+ring;i++)for(let j=J-ring;j<=J+ring;j++)if(neu>0&&Math.max(Math.abs(i-I),Math.abs(j-J))===ring&&abst(i,j)<W+10&&!flur.beete.has(i+','+j)){const L=yield*saeen(i,j);flur.beete.set(i+','+j,{i,j,L});gesaet=true;if(L.gras.length)neu--}}
 for(const[k,b]of flur.beete)if(abst(b.i,b.j)>W+60)flur.beete.delete(k);
 const C=kit.C,v=C.getWorldDirection(V()),l=Math.hypot(v.x,v.z)||1,vx=v.x/l,vz=v.z/l;
 /* Bis zu 11 000 Matrizen neu nur, wenn sich sichtbar etwas geändert hat: Beete, Stufe, 3,5 m Weg oder etwa 15 Grad Drehung */
 const z=flur.ort;if(!sprung&&!gesaet&&z&&z.W===W&&Math.hypot(e.x-z.x,e.z-z.z)<3.5&&vx*z.vx+vz*z.vz>.966)return;flur.ort={x:e.x,z:e.z,vx,vz,W};
 const O=new T.Object3D(),c=new T.Color(),nahe=[...flur.beete.values()].map(b=>[abst(b.i,b.j),b]).filter(q=>q[0]<W).sort((a,b)=>a[0]-b[0]);
 const sparsam=!kit.stufe(); /* Stufe 0 ohne die neuen Schichten: keine zusätzlichen Zeichenaufrufe */
 for(const art of['gras','kraut','laub','rand','heide','farn','strauch']){const I=flur[art],flach=art==='laub'||art==='rand';let weit=art==='gras'||art==='kraut'?W:art==='rand'?Math.min(W,44):flach?Math.min(W,42):Math.min(W,art==='strauch'||art==='farn'?58:44);const cap=I.instanceMatrix.count;let n=0,nr=0;
  /* Reichen die Plätze nicht, läuft die Sorte beim Abstand des letzten Platzes weich aus. Sonst fehlten irgendwelche Stücke mitten im Bild und sprängen beim nächsten Verteilen hinein */
  if(art!=='gras'&&art!=='kraut'){const A=[];for(const[,b]of nahe)for(const t of b.L[art]){const dx=t.x-e.x,dz=t.z-e.z,q=dx*dx+dz*dz;if(q<weit*weit&&dx*vx+dz*vz>=-8)A.push(q)}yield;let soll=weit;if(A.length>cap)soll=Math.sqrt(Float32Array.from(A).sort()[cap-1]);const alt=sprung?soll:I.kappe??soll;weit=I.kappe=Math.min(soll,alt*1.08+.5)}
  for(const[,b]of nahe)for(const t of b.L[art]){if((++nr&255)===0)yield;const dx=t.x-e.x,dz=t.z-e.z,q=Math.hypot(dx,dz);if(n>=cap||q>weit||dx*vx+dz*vz<-8||sparsam&&art!=='gras'&&art!=='kraut'&&art!=='laub')continue;const aus=1-smoothstep_(q,weit*.78,weit);
   O.position.set(t.x,t.y,t.z);O.rotation.set(0,t.r,0);if(art==='farn')O.rotation.set(t.kx,t.r,t.kz);art==='laub'?O.scale.set(t.w*aus,1,t.w*.8*aus):art==='rand'?O.scale.set(t.w*aus,1,t.h*aus):art==='farn'||art==='strauch'?O.scale.set(t.w*aus,t.h*aus,t.w*aus):O.scale.set(t.w,t.h*aus,t.w);O.updateMatrix();if(art==='rand'){O.matrix.elements[1]=t.sx*t.w*aus;O.matrix.elements[9]=t.sz*t.h*aus}I.setMatrixAt(n,O.matrix);I.setColorAt(n,c.setRGB(...t.c));I.feld.array.set(t.uv,n*4);n++}
  I.count=n;I.visible=n>0;if(n)for(const b of[I.instanceMatrix,I.instanceColor,I.feld]){b.clearUpdateRanges();b.addUpdateRange(0,n*b.itemSize);b.needsUpdate=true}}};

/* ================= Laden ================= */
const rosa=(c,x,z)=>{const h=c.getHSL({},T.SRGBColorSpace);if(!an||h.h<.78||h.h>.995||h.s<.2)return;
 for(const[a,b]of[[0,0],[150,0],[-150,0],[0,150],[0,-150],[110,110],[-110,110],[110,-110],[-110,-110]])if(anteil(x+a,z+b)>.5){c.set('#8f7a32').multiplyScalar(.8+h.l*.5);return}};
/* Formen und Bilder erst, wenn der Fahrer näher als 1500 m am Herbstwald ist. Scheitert es, stehen Ersatzbäume */
let stand='';const holen=async()=>{const[h,g,n]=await Promise.all([ASSETS.hole('herbst'),ASSETS.hole('gemeinsam'),ASSETS.hole('natur')]);if(!h||!g||!n)return false;
 try{for(const b of['laub','wald','farn','strauch','heide','bodendicht','bodenmoos','bodenwiese','rand'])h.bild(b);for(const r of['eiche','ahorn','birke','buche'])h.bild(r);for(const b of['zweige','gras','kraut'])g.bild(b);n.bild('fichtenrinde')}catch(e){console.warn(e);return false}
 if(!(await Promise.all([h.bereit(),g.bereit(),n.bereit()])).every(Boolean))return false;[G,GG,GG_N]=[h,g,n];return true};
const MITTE=Object.fromEntries(Object.entries(BODEN).map(([k,u])=>[k,u.value])),belege=()=>{BODEN.hbD.value=G.bild('bodendicht');BODEN.hbM.value=G.bild('bodenmoos');BODEN.hbW.value=G.bild('bodenwiese')}; // MITTE: einfarbig, solange der Wald weit weg ist. Der Geländeshader hielte die Bilder sonst überall fest
const laden=async()=>{try{if(!await holen())throw Error('Assets fehlen');await baeume();belege();fern_();lege();stand='da';await lege2()}
 catch(e){console.warn('Herbstwald:',e.message,'- es stehen Ersatzbäume');if(stand!=='da'){stand='aus';try{ersatz();fern_()}catch(f){console.warn(f)}}}};
/* Zum Pflanzen genügen Astpunkte und Maße aus dem Verzeichnis */
const FRIST=8000,lade=async()=>{if(!self.PILOT.mit('herbst')||!self.ASSETS)return null;
 let u;try{const[h,n]=await Promise.race([Promise.all(['herbst','natur'].map(ASSETS.verzeichnis)),new Promise((_,no)=>u=setTimeout(()=>no(Error('Zeit um')),FRIST))]);ANK={...h.anker,...n.anker};for(const q of Object.values(ARTEN))if(!ANK[q.m])throw Error('Astpunkte fehlen')}
 catch(e){console.warn('Herbstwald: Verzeichnis fehlt, es bleibt beim alten Wald',e.message);return null}finally{clearTimeout(u)}
 an=true;
 return{sorten:()=>Object.fromEntries(Object.keys(ARTEN).map(k=>[k,[]])),STAMM:Object.fromEntries(Object.entries(ARTEN).map(([k,a])=>[k,a.stamm])),zellen:Object.keys(ARTEN).length,
  /* Ein Platz für ein Tier neben den Stämmen: sucht rundum, ohne Zufall */
  frei:(x,z)=>{const nah_=(X,Z,m)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of STAND.get((Math.floor(X/8)+a)*9973+Math.floor(Z/8)+b)||[])if(Math.hypot(t[0]-X,t[1]-Z)<m+t[2])return true;return false};
   for(let i=0;i<90;i++){const w=i*2.39996,d=i?.6+i*.14:0,X=x+Math.sin(w)*d,Z=z+Math.cos(w)*d;if(nah_(X,Z,2.4)||kit.away(X,Z)<=6)continue;const q=strassen(X,Z)?.q;if(!q)return[X,Z];let ux=X-q.x,uz=Z-q.z;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;
    /* Vom Fahrer aus gesehen (von beiden Richtungen) kein Stamm dicht davor oder dahinter */
    let ok=true;for(const e of[-18,18]){const bx=X-(q.x-q.rz*e),bz=Z-(q.z+q.rx*e),n=Math.hypot(bx,bz);for(let t=-4;t<=10&&ok;t+=1)ok=!nah_(X+bx/n*t,Z+bz/n*t,.7)}
    if(ok||i>70)return[X,Z,Math.atan2(-ux,-uz)+.6]}return[x,z]},
  pflanze,boden,nah,tick,schritt,weg,spaet:k=>{kit=Object.assign(kit||{},k)},kit:k=>{kit=Object.assign(kit||{},k)},
  /* Was im Herbstwald am Weg nicht stehen soll */
  ohne:(n,x,z)=>/pilz|alpenrose|bienen|lupine|enzian/.test(n)&&weg(x,z)}};
return{lade,rosa,orte:()=>({...STEIN[0],...BEIWERK}),/* für Nahaufnahmen */weg:(x,z)=>an&&weg(x,z)}})();

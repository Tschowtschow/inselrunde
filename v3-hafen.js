/* V3, Pilot Hafenstadt: ersetzt die gemalte Stadt durch Häuser aus dem Baukasten, Pflaster, Kai mit Booten, Palmen, Möbel und Bäume aus Zweigkarten.
   Geladen wird erst, wenn die Stadt in Reichweite ist. Bis dahin und bei Fehlern bleibt die alte Stadt, danach wird sie freigegeben. index.html ruft nur:
     HAFEN.becken(…)  beim Plan: Hafenbecken vor der Kaimauer (Gelände erst ab 13,5 m neben der Straße)
     HAFEN.alt(art,…) merkt sich beim Bau, was später ersetzt wird
     HAFEN.start(kit) nach dem Bau, HAFEN.tick(Ort) in jedem Bild
     HAFEN.asphalt(s) nach PILOT.asphalt: in der Stadt keine Flicken in der Fahrbahn */
self.HAFEN=(()=>{
const an=self.PILOT?.an&&PILOT.mit('hafen'),ALT={haus:[],boden:[],mauer:[],moebel:[],baum:[]},baeume=ALT.baum;
let delta=null,K=null,stand=0,samp_=null,M_=null; // stand: 0 wartet, 1 lädt, 2 fertig, -1 Fehler

/* ================= Hafenbecken: Wasser statt breitem Sand, am Westende bleibt der Strand ================= */
const becken=({H,D,GX,G,EXT,CELL,pts})=>{if(!an)return;D_=D;delta=new Float32Array(H.length);const a=pts[0].d,b=pts.at(-1).d;
 for(let j=0;j<=G;j++)for(let i=0;i<=GX;i++){const n=j*(GX+1)+i,x=-EXT+i*CELL,z=-EXT+j*CELL;if(D[n]>=0||x<-640||x>740||z<1600||z>2200)continue;
  let m=1e9,q;for(const p of pts){const e=(p.x-x)**2+(p.z-z)**2;if(e<m){m=e;q=p}}m=Math.sqrt(m);if(m<13.5||m>110)continue;
  const k=Math.min(1,Math.max(0,(q.d-a-230)/50))*Math.min(1,Math.max(0,(b+30-q.d)/60))*Math.min(1,(110-m)/30);if(k<=0)continue;
  const neu=Math.min(H[n],H[n]+(-3.4-H[n])*k);delta[n]=H[n]-neu;H[n]=neu}};
/* Gelände ab 13,5 m wird abgesenkt. Die Eckpunkte liegen 9 m auseinander, dazwischen sänke ground() auch näher an der Straße: bis 10 m Abstand gilt deshalb die alte Höhe, bis 11,5 m weich.
   zurueck: was ground() aufschlägt. tiefer: was danach noch zur alten Höhe fehlt, ground()+tiefer() ist also überall wie ohne Becken */
const nahe=(samp,D,x,z)=>Math.min(1,Math.max(0,(11.5-Math.abs(samp(D,x,z)))/1.5));let D_=null;
const zurueck=(samp,D,x,z)=>{if(!delta)return 0;const t=samp(delta,x,z);return t&&t*nahe(samp,D,x,z)};
const tiefer=(samp,x,z)=>{if(!delta)return 0;const t=samp(delta,x,z);return t&&t*(1-nahe(samp,D_,x,z))};
const alt=(art,...o)=>{if(an)ALT[art].push(...o)};
const start=kit=>{if(an)K=kit};

/* ================= Zufall nur hier ================= */
const wuerfel=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ================= Scharen: je Ding und Stufe ein Zeichenaufruf, nur was nah ist wird eingefüllt ================= */
let scharen=null,letzt=null;
const Schar=(name,stufen)=>{const s={name,stufen,l:[]};scharen.push(s);return s}; // stufen: [{bis, teile:[[geo,mat]], schatten}]
const GRUEN=[.027,.098,.059];let O,Cf;const lege=(s,x,y,z,r=0,sx=1,sy=sx,sz=sx,c=s.bunt?GRUEN:null)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.set(sx,sy,sz);O.updateMatrix();s.l.push({x,z,m:O.matrix.elements.slice(),c})};
const baueScharen=()=>{for(const s of scharen){if(!s.l.length)continue;for(const st of s.stufen){st.netze=st.teile.map(([g,m])=>{const I=new K.T.InstancedMesh(g,m,s.l.length);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=!!st.schatten&&!m.userData.ohneSchatten;I.receiveShadow=true;
  if(s.l[0].c)I.setColorAt(0,new K.T.Color(1,1,1));I.matrixAutoUpdate=false;I.name="h:"+s.name;K.S.add(I);return I})}}};
const fuelle=(e,weit)=>{for(const s of scharen){if(!s.l.length)continue;for(const st of s.stufen)st.n=0;
  for(const q of s.l){const d=Math.hypot(q.x-e.x,q.z-e.z);let st=null;for(const t of s.stufen)if(d<t.bis*weit){st=t;break}if(!st)continue;const n=st.n++;for(const I of st.netze){I.instanceMatrix.array.set(q.m,n*16);if(I.instanceColor)I.instanceColor.array.set(q.c||GRUEN,n*3)}}
  for(const st of s.stufen)for(const I of st.netze){I.count=st.n;I.visible=st.n>0;for(const b of[I.instanceMatrix,I.instanceColor])if(b){b.needsUpdate=true}}}};

/* ================= Eigene kleine Geometrien ================= */
const netz=()=>({p:[],n:[],u:[],c:[]});
const geo=b=>{const T=K.T,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeBoundingSphere();return g};
let col,va,vb,vn;
const flaeche=(b,q,uv,c,nrm)=>{va.set(q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]);const l=q.at(-1);vb.set(l[0]-q[0][0],l[1]-q[0][1],l[2]-q[0][2]);vn.crossVectors(va,vb).normalize();
 for(const i of q.length>3?[0,1,2,0,2,3]:[0,1,2]){col.set(Array.isArray(c)?c[i]:c);b.p.push(...q[i]);const N=nrm?nrm(q[i]):[vn.x,vn.y,vn.z];b.n.push(...N);b.u.push(...uv[i]);b.c.push(col.r,col.g,col.b)}};
const rahmen=(F,x,y,z)=>[F.x+x*F.c+z*F.s,F.y+y,F.z-x*F.s+z*F.c];
const quad=(b,F,q,uv,c)=>flaeche(b,q.map(p=>rahmen(F,...p)),uv,c);
const kasten=(b,F,x,y,z,w,h,d,c)=>{const x0=x-w/2,X=x+w/2,Y=y+h,z0=z-d/2,Z=z+d/2,u=[[0,0],[w/2,0],[w/2,h/2],[0,h/2]];
 quad(b,F,[[x0,y,Z],[X,y,Z],[X,Y,Z],[x0,Y,Z]],u,c);quad(b,F,[[X,y,z0],[x0,y,z0],[x0,Y,z0],[X,Y,z0]],u,c);quad(b,F,[[X,y,Z],[X,y,z0],[X,Y,z0],[X,Y,Z]],u,c);quad(b,F,[[x0,y,z0],[x0,y,Z],[x0,Y,Z],[x0,Y,z0]],u,c);quad(b,F,[[x0,Y,Z],[X,Y,Z],[X,Y,z0],[x0,Y,z0]],u,c)};
/* Zweigkarte: Fuß in p, wächst in Richtung d, Breite quer zu d. Normalen von der Kronenmitte weg, so leuchtet die Krone rund */
/* dreh um π/2: die Karte liegt in der xy-Ebene */
const zweig=(b,k,p,d,len,dreh,mitte,ton='#fff')=>{const T=K.T,D=new T.Vector3(...d).normalize(),Q=new T.Vector3().crossVectors(D,new T.Vector3(Math.cos(dreh),.3,Math.sin(dreh))).normalize().multiplyScalar(len*k.m[0]/2),[u0,v0,u1,v1]=k.uv,
 A=[p[0]-Q.x,p[1]-Q.y,p[2]-Q.z],B=[p[0]+Q.x,p[1]+Q.y,p[2]+Q.z],E=B.map((v,i)=>v+D.getComponent(i)*len),F=A.map((v,i)=>v+D.getComponent(i)*len);
 flaeche(b,[A,B,E,F],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],ton,mitte&&(q=>{vn.set(q[0]-mitte[0],(q[1]-mitte[1])*.8+.9,q[2]-mitte[2]).normalize();return[vn.x,vn.y,vn.z]}))};
/* An Knicken teilen sich beide Abschnitte denselben Ring (Richtung gemittelt), sonst klafft dort ein Spalt */
const stamm=(b,pts,r0,r1,c,n=7)=>{const V=K.T.Vector3,P=pts.map(p=>new V(...p)),L=P.length-1,ringe=P.map((M,i)=>{const D=new V();if(i>0)D.add(M.clone().sub(P[i-1]).normalize());if(i<L)D.add(P[i+1].clone().sub(M).normalize());D.normalize();
  const Q=new V(1,0,0).cross(D).normalize(),R=D.clone().cross(Q),r=r0+(r1-r0)*i/L;return Array.from({length:n},(_,j)=>{const w=j/n*6.2832,s=Math.sin(w),o=Math.cos(w);return[M.x+(Q.x*o+R.x*s)*r,M.y+(Q.y*o+R.y*s)*r,M.z+(Q.z*o+R.z*s)*r]})});
 for(let i=0;i<L;i++)for(let j=0;j<n;j++){const k=(j+1)%n,P_=[ringe[i][j],ringe[i][k],ringe[i+1][k],ringe[i+1][j]];flaeche(b,P_,[[0,0],[1,0],[1,1],[0,1]],c,p=>{const M=P[P_.indexOf(p)<2?i:i+1],x=p[0]-M.x,y=p[1]-M.y,z=p[2]-M.z,l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]})}};

/* ================= Erdgeschoss: ein Raum hinter der Öffnung, im Shader verfolgt. uv: Lage in der Öffnung in Metern, color: Breite, Höhe, Zufall ================= */
const innenStoff=()=>{const T=K.T,m=new T.MeshBasicMaterial({side:T.DoubleSide}),nacht={value:0};m.emissiveIntensity=0;m.userData.nacht=nacht;
 m.onBeforeCompile=s=>{s.uniforms.nacht=nacht;
  s.vertexShader='attribute vec3 color;varying vec2 vO;varying vec3 vR,vB;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vO=uv;vR=color;{vec3 e=(modelMatrix*vec4(position,1.)).xyz-cameraPosition,N=normal;vB=vec3(dot(e,vec3(N.z,0.,-N.x)),e.y,max(-dot(e,N),.02*length(e)));}`);
  s.fragmentShader=`uniform float nacht;varying vec2 vO;varying vec3 vR,vB;
 float ih(float n){return fract(sin(n*91.7+vR.z*57.3)*43758.5);}
 vec3 raum(){float W=vR.x,H=vR.y,D=2.8;vec3 d=normalize(vB),o=vec3(vO,0.);
  float tz=D/d.z,tx=abs(d.x)<1e-4?1e4:(d.x>0.?W+.35-o.x:o.x+.35)/abs(d.x),ty=abs(d.y)<1e-4?1e4:(d.y>0.?H-o.y:o.y)/abs(d.y),t=min(tz,min(tx,ty));vec3 p=o+d*t,c;
  vec3 warm=mix(vec3(.34,.15,.055),vec3(.46,.27,.10),ih(1.));if(ih(2.)<.3)warm=vec3(.10,.17,.13);
  if(t==tz){c=warm*mix(.55,1.25,smoothstep(0.,H,p.y));
   float regal=step(.9,p.y)*step(p.y,2.3)*step(abs(p.x/W-.5),.36);float fach=fract(p.y*2.2);
   float fl=floor(p.x*9.),reihe=floor(p.y*2.2);vec3 fla=mix(vec3(.55,.3,.12),vec3(.12,.3,.2),step(.6,ih(fl+reihe*31.)));
   c=mix(c,c*.45,regal*step(fach,.12));c=mix(c,fla*(.5+ih(fl*3.+reihe)),regal*step(.12,fach)*step(fach,.62+.25*ih(fl+reihe*7.))*step(.35,fract(p.x*9.)));}
  else if(t==ty){c=d.y>0.?warm*.45:vec3(.11,.055,.028)*(1.+.5*step(.5,fract(p.x*1.6+floor(p.z*1.6)*.5)));}
  else c=warm*.62*mix(.6,1.1,p.y/H);
  c*=1.-.55*smoothstep(.5,0.,p.z)-.12*(p.z/D);
  /* Theke */
  float tc=1.5/d.z;vec3 q=o+d*tc;if(tc<t&&q.y<1.02&&abs(q.x/W-(.35+.3*ih(3.)))<.27){c=q.y>.95?vec3(.55,.33,.14):vec3(.16,.075,.032)*(.75+.35*step(.5,fract(q.x*4.)));}
  /* Pendelleuchten */
  float tl=1.2/d.z;vec3 l=o+d*tl;if(tl<t+.3){for(int i=0;i<2;i++){vec2 a=vec2(W*(i==0?.28:.72),H-.75);float r=length(l.xy-a);c+=vec3(1.,.62,.24)*(.9*smoothstep(.11,.07,r)+.16*exp(-r*2.4))*(1.+nacht*.4);c=mix(c,vec3(.03),step(abs(l.x-a.x),.012)*step(a.y+.08,l.y));}}
  /* Tageslicht am Eingang */
  c*=1.+.35*smoothstep(1.2,0.,p.y)*(1.-nacht);return c*(1.+nacht*.25);}
 `+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=raum();')};
 m.customProgramCacheKey=()=>'haf-innen';return m};
/* Hauswände: Schatten unter dem Dachüberstand, Spritzwasser am Fuß, fleckiger Putz. Nur die Hauskörper (höher als 6 m), Sockel und Gesimse bleiben */
const verwittere=m=>{const alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);
 s.vertexShader='varying vec3 vWd,vWo;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vWd=vec3(0.);vWo=vec3(0.);
 #ifdef USE_INSTANCING
 {float sy=length(instanceMatrix[1].xyz);vWd=vec3((1.-position.y)*sy,position.y*sy-4.,step(6.,sy));vWo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;}
 #endif`);
 s.fragmentShader=`varying vec3 vWd,vWo;
 float wr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+i.x+i.y*57.)*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
 `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(vWd.z>.5){float u=vWo.x+vWo.z,n=wr(vec2(u*.45,vWo.y*.55)),str=wr(vec2(u*3.2,vWo.y*.22));
  diffuseColor.rgb*=.90+.16*n;
  diffuseColor.rgb*=mix(vec3(.62,.60,.62),vec3(1.),smoothstep(.05,.75+.3*str,vWd.x));
  diffuseColor.rgb*=1.-.13*smoothstep(.55,.85,str)*smoothstep(2.6,.2,vWd.x);
  diffuseColor.rgb*=mix(vec3(.74,.70,.64),vec3(1.),smoothstep(.2,1.5+1.1*n,vWd.y));}`)};
 m.customProgramCacheKey=()=>key()+'|haus'};

/* Bordstein: heller Kalkstein mit dunkler Rinne und Schattenfuß, Kante oben und Querfugen. u: Querprofil (siehe Aufbau), v*2: Meter längs */
const kalkStoff=()=>{const m=new K.T.MeshStandardMaterial({side:K.T.DoubleSide,roughness:.85});
 m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vK;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=uv;');
  s.fragmentShader=`varying vec2 vK;
 float kh(float n){return fract(sin(n*91.7)*43758.5);}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float u=vK.x,y=vK.y*2./1.15,st=floor(y),px=fwidth(y)+.008,f=abs(fract(y)-.5),korn=kh(floor(vK.y*46.)+floor(u*90.)*57.);
  vec3 c=vec3(.66,.64,.58)*(.90+.18*kh(st))*(.95+.10*korn);
  if(u<0.)c=vec3(.075,.07,.062);
  else if(u<.195)c*=mix(.25,.62,smoothstep(.015,.085,u));
  else if(u<.215)c*=1.16;
  else if(u>.335)c*=.55;
  c*=1.-.55*smoothstep(.5-px-.008,.5-.008,f)*step(0.,u);
  diffuseColor.rgb=c;}`)};
 m.customProgramCacheKey=()=>'haf-kalk';return m};
/* Holzläden und Türen je Haus in eigenem Ton: die Instanzfarbe färbt nur die Holzfelder des Fassadenbilds, Rahmen, Glas und Stein bleiben */
const laden_=(m,fern)=>{const alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);
 s.vertexShader='varying vec3 vTon;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
 vTon=vec3(0.);
 #ifdef USE_INSTANCING_COLOR
 vTon=instanceColor;vColor.xyz=color.xyz;
 #endif`);
 s.fragmentShader='varying vec3 vTon;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(vTon.g>0.){`+(fern?'if(diffuseColor.g>diffuseColor.r&&diffuseColor.g>diffuseColor.b)diffuseColor.rgb=vTon;':'vec2 q=vMapUv;if(q.x>.25&&q.x<.75&&(q.y<.25||q.y>.75))diffuseColor.rgb=vTon*clamp(dot(diffuseColor.rgb,vec3(.3,.55,.15))/(q.x<.5?.07:.13),.35,1.7);')+`}`)};
 m.customProgramCacheKey=()=>key()+'|laden'+(fern?1:0)};

/* ================= Aufbau ================= */
const bau=function*(G,Gem){const{T,S,lots,quarter,square,off,on,at,dirAt,mouth,ground,walk,gh}=K,R=wuerfel(91177),mobil=ASSETS.klein,stufe=K.fein.detail;
 O=new T.Object3D();col=new T.Color();va=new T.Vector3();vb=new T.Vector3();vn=new T.Vector3();scharen=[];
 /* ---------- Stoffe ---------- */
 const vc={vertexColors:true},zwei={vertexColors:true,side:T.DoubleSide};
 const M={fas:G.stoff('fassade',{...vc,emissive:0x000000}),lit:G.stoff('fassade',{...vc,emissive:0xffffff,emissiveMap:G.bild('fassadeE'),emissiveIntensity:0}),
  tuch:G.stoff('fassade',zwei),putz:G.stoff('putz',{welt:1,mass:2.6}),giebel:G.stoff('putz',{welt:1,mass:2.6,...zwei}),ziegel:G.stoff('ziegel',{...zwei,roughness:.9,color:0xe2d6cc}),
  pflaster:G.stoff('pflaster',{welt:1,mass:3,color:0xe2d6c4,side:T.DoubleSide}),platz:G.stoff('pflaster',{welt:1,mass:3.6,color:0xcfc0a8}),bord:G.stoff('pflaster',{welt:1,mass:1.7,color:0xb9a98f,side:T.DoubleSide}),deck:G.stoff('pflaster',{welt:1,mass:2,color:0xf3e8d2,side:T.DoubleSide}),
  stein:G.stoff('bruchstein',{welt:1,mass:2.2,color:0xf0e2c8,side:T.DoubleSide}),rinde:G.stoff('palmrinde',vc),wedel:G.stoff('wedel',{...zwei,alphaTest:.4}),moebel:G.stoff('moebel',zwei),boot:G.stoff('boot',zwei),
  laub:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),kraut:new T.MeshLambertMaterial({map:Gem.bild('kraut'),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),
  bluete:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.34,side:T.DoubleSide,vertexColors:true,emissive:0xff30c0,emissiveIntensity:.42,emissiveMap:Gem.bild('zweige')}),
  holz:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
  innen:innenStoff(),
  kante:kalkStoff(),
  borke:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x2e2822}),kuebel:G.stoff('moebel',{...zwei,color:0xc4b193}),
  glas:K.std(0xf4e6c0,{roughness:.3,emissive:0xffcf80,emissiveIntensity:0}),boeschung:G.stoff('bruchstein',{welt:1,mass:2.6,color:0xa89a86,side:T.DoubleSide})};
 verwittere(M.putz);laden_(M.fas);laden_(M.lit);M_=M;
 M.laub.emissive.set(0xffffff);M.laub.emissiveMap=M.laub.map;M.laub.emissiveIntensity=.17; // Schattenseiten der Kronen nicht schwarz
 M.oliv=M.laub.clone();M.holz.userData.ohneSchatten=true;M.wedel.color.setScalar(stufe<2?1.75:1.15); // ohne Spiegelung laufen die Wedel sonst schwarz zu
 /* Karten sollen auch von hinten hell sein: die Normale nicht umdrehen */
 for(const m of[M.laub,M.kraut,M.bluete]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')};m.customProgramCacheKey=()=>'hafenlaub'}
 M.oliv.onBeforeCompile=s=>{M.laub.onBeforeCompile(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.22,1.34,1.22),.62);}')};M.oliv.customProgramCacheKey=()=>'hafenoliv'; // Oliven silbrig
 /* Boote schaukeln im Shader, jedes nach seinem Liegeplatz */
 {const alt_=M.boot.onBeforeCompile,key=M.boot.customProgramCacheKey.bind(M.boot);M.boot.onBeforeCompile=(s,r)=>{alt_.call(M.boot,s,r);s.uniforms.uhr=K.clock;s.vertexShader='uniform float uhr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21,w=sin(uhr*1.1+ph)*.045;transformed.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*transformed.xy;transformed.y+=sin(uhr*1.4+ph)*.07;}\n#endif')};M.boot.customProgramCacheKey=()=>key()+'|wiege'}
 {const alt_=M.lit.onBeforeCompile,key=M.lit.customProgramCacheKey.bind(M.lit);M.lit.onBeforeCompile=(s,r)=>{alt_.call(M.lit,s,r);s.vertexShader='varying float vAn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAn=1.;\n#ifdef USE_INSTANCING\nvAn=step(.5,fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*43758.5));\n#endif');s.fragmentShader='varying float vAn;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vAn;')};M.lit.customProgramCacheKey=()=>key()+'|an'}
 K.glowM.push(M.lit);
 const form=(n,s,m)=>{const l=G.form(n,s);return l.map(t=>[t.g,Array.isArray(m)?m[t.m]||m[0]:m])};
 const scharForm=(name,m,stufen)=>Schar(name,stufen.map(([lod,bis,schatten])=>({bis,schatten,teile:form(name.split('.')[0],lod,m)})));
 yield;
 /* ---------- Baukasten-Scharen: aus der Nähe reicht fast überall die zweite Stufe, die Feinheiten trägt das Bild ---------- */
 const nah=mobil||stufe<2?0:34,scharForm1=(n,m,bis,schatten)=>scharForm(n,m,[[1,bis,schatten]]);
 const fensterG=scharForm1('fensterG',M.lit,95),fensterB=scharForm1('fensterB',M.lit,95),zuG=scharForm1('fensterGzu',M.fas,95),zuB=zuG,
  balkon=scharForm1('balkon',M.fas,140),tuer=scharForm1('tuer',M.fas,120),bogen=scharForm('bogen',M.fas,[[0,nah,1],[1,170,0]]),laden=scharForm1('laden',M.lit,120),
  markise=scharForm1('markise',M.tuch,380,1),markiseS=scharForm1('markiseS',M.tuch,380,0),traufe=scharForm1('traufe',M.fas,150),kamin=scharForm1('schornstein',M.fas,240);
 /* Fern: Fenster als zwei Dreiecke Glas mit Läden davor */
 const fern=laeden=>{const b=netz(),F={x:0,y:0,z:0,s:0,c:1},q=(x0,x1,y0,y1,z,c)=>quad(b,F,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[[0,0],[1,0],[1,1],[0,1]],c);
  q(-.55,.55,0,1.6,.04,'#efe6d2');q(-.44,.44,.1,1.5,.05,'#34495a');if(laeden){q(-.92,-.55,.03,1.57,.05,laeden);q(.55,.92,.03,1.57,.05,laeden)}else{q(-.46,.46,.08,1.52,.06,'#4a6a68')}return geo(b)};
 const fm=K.std(0xffffff,{vertexColors:true,roughness:.8}),fernS=(n,l)=>Schar(n,[{bis:95,teile:[]},{bis:560,teile:[[fern(l),fm]]}]),
  fernZ=fernS('fern','#46604f');laden_(fm,true);for(const s of[fensterG,fensterB,zuG,bogen,laden,tuer,fernZ])s.bunt=true;
 /* Läden und Türen: Grün, Blaugrau, Braun, ausgeblichen */
 const TOENE=['#2e5844','#46705a','#86a08c','#5d7788','#8ea3ac','#7a5a42','#9a7c5c','#2f4a52'].map(c=>new T.Color(c).toArray());let ton_=TOENE[0];
 const fenster=(x,y,z,r,blau,zu,sx=1,sy=1)=>{lege(zu?(blau?zuB:zuG):blau?fensterB:fensterG,x,y,z,r,sx,sy,1,ton_);lege(fernZ,x,y,z,r,sx,sy,1,ton_)};
 const bank=scharForm('bank',M.moebel,[[1,200,0]]),poller=scharForm('poller',M.moebel,[[1,110,0]]),cafe=scharForm1('cafe',M.moebel,95),
  laterne=scharForm('laterne',[M.moebel,M.glas],[[1,190,0]]),schirm=scharForm('schirm',M.moebel,[[1,260,1]]),beet=scharForm('beet',M.kuebel,[[1,220,0]]),
  palme=scharForm('palme1',[M.rinde,M.wedel],[[1,stufe<2?35:42,1]]),palmeFern=Schar('palmeFern',[{bis:stufe<2?35:42,teile:[]},{bis:900,teile:form('palme1',2,[M.rinde,M.wedel])}]);
 const palmeSetzen=(p,k,hoch)=>{const a=R()*6;lege(palme,p.x,p.y+.1,p.z,a,k,k*hoch,k);lege(palmeFern,p.x,p.y+.1,p.z,a,k,k*hoch,k);lege(scheibe,p.x,p.y+.04,p.z,0,.85,.55,.85)};
 const pflanze=(()=>{const g=G.netz('oleander',1),P=g.attributes.position,I=g.index.array,n=[];for(let i=0;i<I.length;i+=3)if([0,1,2].every(k=>P.getY(I[i+k])<.47))n.push(I[i],I[i+1],I[i+2]);g.setIndex(n);
  const k=Gem.karten('zweige'),oliv=k.find(q=>q.name==='olive'),bl=k.find(q=>q.name==='bougainvillea'),r=wuerfel(271),h=netz(),[u0,v0,u1,v1]=bl.uv;
  for(let i=0;i<13;i++){const a=i*2.4,q=.1*Math.sqrt(i/13),y=.36+r()*.14;zweig(h,oliv,[Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(a)*(.35+r()*.5),.75+r()*.4,Math.sin(a)*(.35+r()*.5)],.42+r()*.22,r()*6,[0,.45,0],'#e8f0e0')}
  for(let i=0;i<9;i++){const a=i*2.4+1,q=.06+.2*Math.sqrt(i/9);zweig(h,{m:bl.m,uv:[u0,v0,u1,v0+(v1-v0)*.68]},[Math.cos(a)*q,.6+r()*.32-q*.5,Math.sin(a)*q],[Math.cos(a)*.5,.8,Math.sin(a)*.5],.22+r()*.12,r()*6,[0,.4,0])}
  return Schar('pflanze',[{bis:110,teile:[[g,M.moebel],[geo(h),M.laub]]}])})();
 const pflanztopf=(x,y,z,k=1)=>lege(pflanze,x,y,z,R()*6,k);
 const holzAll=netz();
 yield;
 /* ---------- Häuser: ein breites Grundstück wird zu zwei schmalen Häusern mit eigener Farbe, Höhe, Fensterteilung und Dach ---------- */
 const WAND=['#e8d9b4','#dfb28c','#d2a598','#e2cd9d','#d6c09a','#e5d7ba','#dbb796','#b87b63'], // Creme, Apricot, Altrosa; das letzte, ein Ziegelrot, nur vereinzelt
 koerper=[],zellen=new Map(),zelle=(x,z)=>{const k=0;let c=zellen.get(k);if(!c)zellen.set(k,c={dach:netz(),giebel:netz(),innen:netz(),deko:netz(),gruen:netz()});return c};
 const reihe={};for(const l of lots)(reihe[l.street]??=[]).push(l);
 const haeuser=[];
 for(const L of Object.values(reihe)){let a=-1,b=-1,fa=0,n=0;for(const l of L){const zwei_=l.w>9.4,q=zwei_?.4+R()*.2:1,sn=Math.sin(l.a),co=Math.cos(l.a);
   for(let j=0;j<(zwei_?2:1);j++,n++){const w=zwei_?l.w*(j?1-q:q):l.w,dx=zwei_?(j?l.w/2-w/2:-l.w/2+w/2):0;let c;do c=R()*(WAND.length-1)|0;while(c===a||c===b);if((n*7+Math.round(Math.abs(l.x)))%13===0)c=WAND.length-1;b=a;a=c;
    let fl=1+(R()*3|0);if(fl===fa)fl=fl%3+1;fa=fl;
    haeuser.push({...l,x:l.x+co*dx,z:l.z-sn*dx,w,fl,c,i:n,teil:j,lebt:(l.shop||l.cafe)&&n%2===0||l.cafe&&j===0,open:l.open&&[l.open[0]&&j===0,l.open[1]&&(j===1||!zwei_)]})}}}
 const stein=[],sims=[],innen=(Z,F,x0,x1,y1,top,z,seed)=>{const W=x1-x0,b=Z.innen,v=(x,y)=>{const p=rahmen(F,x,y,z);b.p.push(...p);b.n.push(F.s,0,F.c);b.u.push(x-x0,y);b.c.push(W,top,seed)},q=(a,c,d,e)=>{for(const p of[a,c,d,a,d,e])v(...p)};
   q([x0,0],[x1,0],[x1,y1],[x0,y1]);if(top>y1)q([x0,y1],[x1,y1],[x1-W*.24,top],[x0+W*.24,top])};
 for(const l of haeuser){const{w,t,c,i,fl}=l,sh=l.sh,wand=WAND[c],s=Math.sin(l.a),co=Math.cos(l.a),
   vor=[0,.34,0,-.45,.14,0,-.2][(i+c)%7], // Häuser treten vor und zurück
   F={x:l.x+s*vor,y:l.y,z:l.z+co*vor,s,c:co},h=gh+fl*sh+[.05,.6,-.15,.35][i%4]+R()*.25,Z=zelle(l.x,l.z),P=(x,y,z)=>rahmen(F,x,y,z),
   blau=R()<.34,ton0=ton_=TOENE[(i*3+c*5+(i>>2))%TOENE.length],walm=l.dach!=='sattel'&&R()<.55,rh=t*(.17+R()*.15),
   feld=1.75+R()*.95,breit=Math.max(2,Math.floor((w-.3)/feld)),bay=(w-.2)/breit,fw=.82+R()*.18,fh=.86+R()*.2,bruest=.6+R()*.28,rahmenFarbe=c===0||c===5?'#d9b98c':'#f2e6cc';
  koerper.push({p:P(0,-4,0),r:l.a,s:[w-.02,h+4,t],c:wand});
  stein.push({p:P(0,-4,.07),r:l.a,s:[w+.02,l.lebt?4.14:4.62+R()*.25,t+.14],c:['#b7a184','#a99478','#c4ab8a'][i%3]});
  sims.push({p:P(0,h-.24,.12),r:l.a,s:[w+.04,.22,.22],c:rahmenFarbe});
  if(R()<.65)sims.push({p:P(0,gh-.12,.11),r:l.a,s:[w,.18,.2],c:rahmenFarbe});
  if(R()<.3)for(const q of[-w/2+.13,w/2-.13])sims.push({p:P(q,.6,.09),r:l.a,s:[.24,h-.8,.1],c:rahmenFarbe}); // Ecklisenen
  if(R()<.55)sims.push({p:P(w/2-.12,.6,.13),r:l.a,s:[.09,h-.75,.09],c:'#8b8478'}); // Fallrohr
  /* Dach */
  {const e=.55,X=w/2+(walm?.3:.14),y0=h-.04,y1=h+rh,m=-t/2,k=walm?Math.min(t/2+e-.3,w*.36):0,len=Math.hypot(t/2+e,rh),ton=['#ffffff','#ead2bc','#d6b39c','#fff0dc','#c2a294','#f0dcc0'][(i*5+c)%6],u=v=>[v[0]/2,v[1]/2];
   const d=Z.dach;quad(d,F,[[-X,y0,e],[X,y0,e],[X-k,y1,m],[-X+k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);quad(d,F,[[X,y0,-t-e],[-X,y0,-t-e],[-X+k,y1,m],[X-k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);
   const nn=[[0,0],[0,0],[0,0],[0,0]];
   if(walm){const q=(t+2*e),uv=[[0,0],[q,0],[q/2,Math.hypot(k,rh)]].map(u);quad(d,F,[[X,y0,e],[X,y0,-t-e],[X-k,y1,m]],uv,ton);quad(d,F,[[-X,y0,-t-e],[-X,y0,e],[-X+k,y1,m]],uv,ton)}
   else for(const q of[-1,1]){const x=q*w/2;quad(Z.giebel,F,[[x,h,0],[x,h,-t],[x,y1-.1,m]],[[0,0],[1,0],[.5,1]],wand);quad(Z.deko,F,[[q*X,y0,e],[q*X,y0-.16,e],[q*X,y1-.16,m],[q*X,y1,m]],nn,'#9a4c2e');quad(Z.deko,F,[[q*X,y0,-t-e],[q*X,y0-.16,-t-e],[q*X,y1-.16,m],[q*X,y1,m]],nn,'#9a4c2e')}
   quad(Z.deko,F,[[-X,y0,e],[X,y0,e],[X,y0-.14,e],[-X,y0-.14,e]],nn,'#dccbb0'); // Stirnbrett
   quad(Z.deko,F,[[-X,y0-.13,e],[X,y0-.13,e],[X,y0-.13,0],[-X,y0-.13,0]],nn,'#6e5846'); // Untersicht: dunkel
   kasten(Z.deko,F,0,y1-.06,m,2*(X-k),.16,.24,'#a9542f'); // First
   const nt=Math.max(1,Math.round(w/1.5));for(let j=0;j<nt;j++){const p=P((j+.5)*w/nt-w/2,h-.3,.02);lege(traufe,p[0],p[1],p[2],l.a,w/nt/1.5,1,1)}
   {const x=(R()<.5?-1:1)*w*(.14+R()*.2),z=-t*(.2+R()*.4),y=h+rh*(1-Math.abs(z+t/2)/(t/2+e))-.35,p=P(x,y,z);lege(kamin,p[0],p[1],p[2],l.a,1,1+R()*.35,1)}}
  /* Obergeschosse */
  const balk=i%2===1,bf=1+(fl>1&&R()<.4?1:0),m0=(breit-1)/2,zuAn=.08+R()*.3,dach_=fl>1&&R()<.55,sims_=R()<.7,kaesten=R()<.3;
  for(let f=0;f<fl;f++){const klein=dach_&&f===fl-1;for(let j=0;j<breit;j++){const x=(j-m0)*bay,auf=balk&&f+1===bf&&(breit<4?Math.abs(j-m0)<.6:Math.abs(j-m0)<1.1),y=gh+f*sh+(auf?.12:klein?bruest+.35:bruest),p=P(x,y,0),sx=Math.min(1,(bay-.1)/1.86)*fw,sy=Math.min(auf?1.42:klein?.66:fh,(gh+(f+1)*sh-y-.3)/1.6,(h-y-.34)/1.6);
    const zu=!auf&&R()<zuAn;fenster(p[0],p[1],p[2],l.a,blau,zu,zu?sx*1.15:sx,sy);
    if(sims_&&!auf){sims.push({p:P(x,y-.11,.1),r:l.a,s:[1.25*sx,.09,.16],c:rahmenFarbe})}
    if(kaesten&&!auf&&!zu&&R()<.4)blumen(Z.gruen,F,x,y-.02,.18,sx)}}
  if(balk){const y=gh+(bf-1)*sh,bw=breit<3?w-.7:breit<4?2.6:Math.min(w-.7,bay*(breit%2?3:2)),x=breit%2||breit>=4?0:bay/2,p=P(breit<4&&!(breit%2)?0:x,y+.02,0);lege(balkon,p[0],p[1],p[2],l.a,Math.min(bw,w-.4)/2.4,1,1);
   for(let j=0,n=2+R()*3|0;j<n;j++){const q=P((R()-.5)*(bw-.5),y+.12,.62);zweigKarte(Z.gruen,q)}}
  /* Seitenwände, wo sie frei stehen, und die Rückseite */
  for(const[n,q]of[[0,-1],[1,1]])if(l.open?.[n])for(let f=0;f<fl;f++)for(const z of[-t*.28,-t*.72]){const p=P(q*w/2,gh+f*sh+.72,z);fenster(p[0],p[1],p[2],l.a+q*Math.PI/2,blau,R()<.3,.8,.95)}
  for(let f=0;f<fl;f++)for(let j=f%2;j<breit;j+=2){const p=P((j-m0)*bay,gh+f*sh+.72,-t);lege(fernZ,p[0],p[1],p[2],l.a+Math.PI)}
  /* Erdgeschoss: jedes zweite Haus offen mit Bögen, Raum und Markise, sonst Wand mit Tür und Fenstern */
  if(l.lebt){const n=Math.max(1,Math.round((w-.3)/2.9)),eb=(w-.3)/n,sx=Math.min(1.12,eb/3),laden_=n>1&&R()<.3?R()*n|0:-1,tuch=R()<.4?markiseS:markise,tuchAn=R()<.72,seed=R();
   for(let j=0;j<n;j++){const x=(j-(n-1)/2)*eb,arkade=j!==laden_,p=P(x,.04,arkade?.02:.04);
    lege(arkade?bogen:laden,p[0],p[1],p[2],l.a,arkade?sx:sx*.84,arkade?1.02:.96,1,ton_);
    if(arkade)innen(Z,F,x-1.22*sx,x+1.22*sx,3.05*.64,3.05,.035,(seed+j*.37)%1);
    if(tuchAn){const q=P(x,2.62,arkade?.42:.26);lege(tuch,q[0],q[1],q[2],l.a,Math.min(1.02,eb/3.02),1,l.cafe?1.15:.85)}}
   for(const q of[-1,1])if(R()<.45){const p=P(q*(w/2-.3),.1,.5);pflanztopf(p[0],p[1],p[2],.8+R()*.25)}
   if(!l.cafe&&R()<.45){const p=P((R()-.5)*(w-2.4),.02,1.25);lege(cafe,p[0],p[1],p[2],l.a+Math.PI/2+(R()-.5)*.5,.95)}}
  else{const n=Math.max(2,Math.floor((w-.3)/2.3)),eb=(w-.4)/n,tj=R()*n|0;for(let j=0;j<n;j++){const x=(j-(n-1)/2)*eb;
     if(j===tj){const p=P(x,.02,.09);lege(tuer,p[0],p[1],p[2],l.a,1.02,1.08,1,ton_);sims.push({p:P(x,0,.3),r:l.a,s:[1.7,.13,.3],c:'#cbb89c'});const q=P(x+(x>0?-1:1)*.95,.1,.45);if(R()<.6)pflanztopf(q[0],q[1],q[2],.75)}
     else if(R()<.8){const sx=Math.min(.82,(eb-.2)/1.86),p=P(x,1.12,.02);fenster(p[0],p[1],p[2],l.a,blau,R()<.55,sx,1);sims.push({p:P(x,1.0,.13),r:l.a,s:[1.25*sx,.1,.2],c:rahmenFarbe})}}}
 }
 function blumen(b,F,x,y,z,sx){const k=Gem.karten('zweige')[7],[u0,v0,u1,v1]=k.uv;for(let j=0;j<3;j++)zweig(b,{m:k.m,uv:[u0,v0,u1,v0+(v1-v0)*.68]},rahmen(F,x+(j-1)*.34*sx,y-.05,z),[(R()-.5)*F.c,.9,-(R()-.5)*F.s],.3+R()*.14,Math.atan2(-F.s,F.c),null,'#ffffff')}
 function zweigKarte(b,q){const k=Gem.karten('zweige')[7];zweig(b,{uv:k.uv,m:k.m},q,[R()-.5,.8+R()*.4,.25],.55+R()*.3,R()*6,null,'#ffffff')}
 yield;
 /* ---------- Körper, Sockel, Gesimse: je ein instanziertes Netz pro Viertel ---------- */
 const einheit=new T.BoxGeometry(1,1,1).translate(0,.5,-.5);
 const bloecke=(list,mat,wirft)=>{for(const c of K.cells(list.map(q=>({...q,x:q.p[0],z:q.p[2]})),4000)){const I=new T.InstancedMesh(einheit,mat,c.length),C=new T.Color();c.forEach((q,n)=>{O.position.set(...q.p);O.rotation.set(0,q.r,0);O.scale.set(...q.s);O.updateMatrix();I.setMatrixAt(n,O.matrix);I.setColorAt(n,C.set(q.c))});
   I.castShadow=wirft;I.receiveShadow=true;S.add(I);I.computeBoundingSphere();const q=I.boundingSphere;K.watch(I,q.center.x,q.center.z,q.radius,3000)}};
 const fest=(b,mat,wirft,max=3000)=>{if(!b.p.length)return;const g=geo(b),m=new T.Mesh(g,mat),q=g.boundingSphere;m.castShadow=wirft;m.receiveShadow=true;S.add(m);K.watch(m,q.center.x,q.center.z,q.radius,max);return m};

 yield;
 /* ================= Alte Teile: Böden und Mauer bekommen die neuen Stoffe ================= */
 // getauscht wird erst beim Umschalten, siehe raeume

 /* ================= Bordstein, Deckplatten, Poller ================= */
 const c0=quarter[0],imViertel=(r,c,i)=>{let d=i*r.STEP;if(r.closed&&d>r.LEN/2)d-=r.LEN;return d>=c.a&&d<=c.b?d:null};
 for(const c of quarter)for(const s of[-1,1]){const rows=[[3.975,.018,-.1],[4.08,.018,-.06],[4.085,-.02,0],[4.1,.17,.2],[4.13,.175,.22],[4.46,.175,.33],[4.485,.11,.36]].map(([a,y,u])=>[s*a,y,u]);K.strip(s>0?rows:rows.reverse(),M.kante,2,{keep:i=>{const d=imViertel(c.r,c,i);return d!==null&&!mouth(c.r,d,s,21.5)},max:700,sink:0},c.r)}
 {const rows=[[12.34,.82,0],[12.34,.99,.2],[13.14,.99,.6],[13.14,.82,.8]];K.strip(rows,M.deck,2,{keep:i=>imViertel(c0.r,c0,i)!==null,max:1200,sink:0,shadow:true},c0.r)}

 yield;
 /* ================= Möbel, Grün, Palmen ================= */
 K.strip([[6.9,7.5],[9.4,9.8],[11.9,12.3]].map(([a,b])=>[[a,.128,0],[b,.128,(b-a)/2]]),M.bord,2,{keep:i=>{const d=imViertel(c0.r,c0,i);return d!==null&&!mouth(c0.r,d,1,21.5)},max:1200,sink:0},c0.r);
 K.strip([[13,-1.1,0],[15,-1.9,2],[19.5,-5.2,7]],M.boeschung,2,{keep:i=>{const d=imViertel(c0.r,c0,i);return d!==null&&d>c0.a+250},max:1200,sink:0},c0.r);

 /* Lavendel: gekreuzte Karten, je Beet eine Form */
 const kr=Gem.karten('kraut'),krautBuschel=(n,breit,tief,y,hoch,namen)=>{const b=netz(),r=wuerfel(n+5),K_=kr.filter(k=>namen.includes(k.name));for(let i=0;i<n;i++){const k=K_[i%K_.length],x=(r()-.5)*breit,z=(r()-.5)*tief,a=i*1.1,h=hoch*(.8+r()*.4),w=h/2,[u0,v0,u1,v1]=k.uv,
    dx=Math.cos(a)*w,dz=Math.sin(a)*w;flaeche(b,[[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz]],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],'#fff',()=>[0,1,0])}return geo(b)};
 const lavendel=Schar('lavendel',[{bis:150,teile:[[krautBuschel(10,1.7,.5,.45,.68,['lavender']),M.kraut]]}]);
 /* Baumscheibe: niedriger Steinring mit Erde */
 const ring=(()=>{const b=netz(),F={x:0,y:0,z:0,s:0,c:1},n=14,p=(r,y,i)=>[Math.cos(i/n*6.2832)*r,y,-Math.sin(i/n*6.2832)*r];for(let i=0;i<n;i++){const q=(a,ya,c,yc,f)=>quad(b,F,[p(a,ya,i),p(a,ya,i+1),p(c,yc,i+1),p(c,yc,i)],[[0,0],[1,0],[1,1],[0,1]],f);q(1.2,-.05,1.17,.19,'#c9b996');q(1.17,.19,.98,.2,'#e8dcc0');q(.98,.2,.96,.14,'#9a8a70');q(.96,.16,.01,.19,'#5e4630')}return geo(b)})();
 const scheibe=Schar('scheibe',[{bis:110,teile:[[ring,M.holz]]}]);
 /* Olive und Zitrus: knorriger Stamm, Krone aus Zweigkarten */
 const karten=Gem.karten('zweige'),baum=(art,n,len,saat)=>{const r=wuerfel(saat),b=netz(),h=netz(),k=karten.find(q=>q.name===art),oliv=art==='olive',my=oliv?3:2.85,rx=oliv?1.75:1.25,ry=oliv?1.15:1.2,holz=oliv?'#8d8274':'#7d6e5e';
  stamm(h,[[0,0,0],[.06,.55,.03],[-.09,1.15,0],[.02,1.75,.05]],oliv?.24:.15,oliv?.14:.1,holz);
  for(let i=0;i<4;i++){const a=i*1.7+r();stamm(h,[[.02,1.55,.04],[Math.cos(a)*.45,2.25,Math.sin(a)*.45],[Math.cos(a)*rx*.7,my+r()*.4,Math.sin(a)*rx*.7]],.085,.03,holz,5)}
  for(let i=0;i<n;i++){const a=i*2.39963,v=1-2*(i+.5)/n,q=Math.sqrt(1-v*v),R_=.45+r()*.42,d=[Math.cos(a)*q,v,Math.sin(a)*q],p=[d[0]*rx*R_,my+d[1]*ry*R_,d[2]*rx*R_],hell=Math.round(200+55*(v*.5+.5)).toString(16);
   zweig(b,k,p,[d[0]+(r()-.5)*.8,d[1]*.7+(r()-.3)*.9,d[2]+(r()-.5)*.8],len*(.8+r()*.4),r()*6,[0,my,0],'#'+hell+hell+hell)}
  return[[geo(h),M.borke],[geo(b),oliv?M.oliv:M.laub]]};
 const arten={olive:Schar('olive',[{bis:stufe<2?30:55,schatten:1,teile:baum('olive',mobil?90:150,.95,3)},{bis:320,teile:[]}]),citrus:Schar('citrus',[{bis:stufe<2?30:55,schatten:1,teile:baum('citrus',mobil?80:130,.85,7)},{bis:320,teile:[]}]),
  fern:Schar('baumFern',[{bis:stufe<2?30:55,teile:[]},{bis:300,teile:baum('olive',36,1.62,8)}])};
 const hochbeet=(x,y,z,r,k=1)=>{lege(beet,x,y,z,r,k,1,k);lege(lavendel,x,y,z,r,k,1,k)};
 const baumInsel=(x,y,z,art,k=1)=>{lege(scheibe,x,y,z,0,k);{const a_=R()*6;lege(arten[art],x,y+.12,z,a_,k);lege(arten.fern,x,y+.12,z,a_,k)}lege(lavendel,x,y+.19*k-.47,z,R()*6,k*.68,.95,k*1.7)}; // Lavendel steht in der Erde des Rings
 /* Gehwege: Bordseite und Hausseite alle paar Meter etwas, die Mitte bleibt für die Fußgänger */
 const lampen=K.lampen;
 const beiLampe=(p,r)=>lampen.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
 for(const c of quarter)for(const s of[-1,1]){const r=c.r,sea=c.sea&&s>0;let n=0;
  for(let d=c.a+8;d<c.b-6;d+=8,n++){if(mouth(r,d,s,24))continue;const t=on(r,()=>dirAt(d,new T.Vector3())),a=Math.atan2(-t.x*s,-t.z*s),rl=a+Math.PI/2,platz=!sea&&c.sea&&Math.abs(d-square.d)<square.half+3;
   const P_=(dd,o)=>off(r,d+dd,s*o);
   if(sea)continue; // die Promenade wird unten in Gruppen gesetzt
   else if(!platz){const k=P_(0,5.15);if(!beiLampe(k,2.6))n%3===0?baumInsel(k.x,k.y+.12,k.z,n%6?'olive':'citrus',.66):n%3===1?hochbeet(k.x,k.y+.12,k.z,rl,.8):pflanztopf(k.x,k.y+.12,k.z);
    const q=P_(4,walk-.6);if(!(n%2))pflanztopf(q.x,q.y+.12,q.z,1.1)}}}
 /* Promenade: alle 9 m eine große Palme an der Mauer, dazwischen abwechselnd Sitzplatz, Beetgruppe und freie Sicht. Am Bordstein selten ein Beet, die Mitte bleibt frei */
 for(const c of quarter)if(c.sea){const r=c.r;let n=0;const P_=(d,o)=>off(r,d,o),
   laengs=d=>{const t=on(r,()=>dirAt(d,new T.Vector3()));return Math.atan2(-t.z,t.x)}; // Möbel stehen längs der Straße, die Bank schaut aufs Wasser
  /* Plätze: an jeder Laterne am Wasser eine kleine Gruppe, dazwischen nach jeder vierten Palme ein großer Sitzplatz, sonst freie Sicht */
  const sitz=(m,o,gross)=>{const q=P_(m,o);lege(bank,q.x,q.y+.12,q.z,laengs(m),1.15);
   for(const[dd,oo,k]of gross?[[1.6,11.75,1.25],[2.15,11.35,.85],[-1.65,11.7,1]]:[[1.55,11.8,1.1],[2.05,11.45,.75]]){const f=P_(m+dd,oo);pflanztopf(f.x,f.y+.12,f.z,k)}};
  const beetG=(dd,o,k)=>{const q=P_(dd,o),rl=laengs(dd);lege(beet,q.x,q.y+.12,q.z,rl,k,1,k);lege(lavendel,q.x,q.y+.12,q.z,rl,k,1,k);for(const v of[-.62,.62]){const f=P_(dd+v*k*1.6,o+.15);pflanztopf(f.x,f.y+.12,f.z,.9+R()*.3)}};
  for(let d=c.a+7;d<c.b-6;d+=9.2,n++){if(mouth(r,d,1,22))continue;
   const h=(n*137%101)/101,k=.84+h*.34,dd=d+((n*59%11)/11-.5)*1.8; // Größe, Höhe und Abstand wechseln
   palmeSetzen(P_(dd,10.8+(n*31%7)*.07),k,.88+((n*83%13)/13)*.26);
   const g=n%4,m=d+4.6;if(mouth(r,m,1,22))continue;
   if(g===0)sitz(m,11.55,true);else if(g===2){beetG(m,11.4,1.15);if(n%8===2){const q=P_(m,6.2);lege(cafe,q.x,q.y+.12,q.z,R()*6);lege(schirm,q.x+.2,q.y+.12,q.z+.1,R()*6,.82)}}}
  for(const q of lampen){let best=null,e=1e9;for(let d=c.a+10;d<c.b-10;d+=2){const p=P_(d,5.5),x=Math.hypot(p.x-q.x,p.z-q.z);if(x<e){e=x;best=d}}
   if(e>2.5||mouth(r,best,1,22))continue;const p=P_(best+.8,5.35);pflanztopf(p.x,p.y+.12,p.z,1.05);const p2=P_(best+1.4,5.55);pflanztopf(p2.x,p2.y+.12,p2.z,.75)}}
 /* Marktplatz: Bauminseln, Hochbeete und Bänke im Raster mit Versatz, frei bleiben Brunnen und Stände */
 {const Q=square,y=Q.y+.1;let n=0;for(let v=8;v<Q.deep-3;v+=8.6)for(let u=-Q.half+4+((n++)%2)*3.5;u<=Q.half-4;u+=8.4){const uu=u+(R()-.5)*1.6,vv=v+(R()-.5)*1.5;
   if(Math.hypot(uu,vv-34)<8||[[-15,19],[-15,51],[15,19],[15,51],[-15,26],[15,44]].some(([a,b])=>Math.hypot(uu-a,vv-b)<3.6))continue;const p=Q.at(uu,vv),k=R();
   if(k<.34)baumInsel(p.x,y,p.z,R()<.6?'olive':'citrus',.85+R()*.3);else if(k<.55)hochbeet(p.x,y,p.z,Q.a+(R()<.5?0:Math.PI/2),1.1);else if(k<.8){lege(cafe,p.x,y,p.z,R()*6);lege(cafe,p.x+1.9,y,p.z+1.1,R()*6);lege(schirm,p.x+.9,y,p.z+.5,R()*6,.9)}else if(k<.9)lege(bank,p.x,y,p.z,Q.a+(R()<.5?0:Math.PI),1.1);else{pflanztopf(p.x,y,p.z,1.2);pflanztopf(p.x+.9,y,p.z+.3,.9)}}}
 yield;
 /* Was die alte Stadt an diesen Stellen hatte */
 for(const q of lampen)lege(laterne,q.x,q.y,q.z,q.r||0);
 for(const q of K.tables)lege(cafe,q.x,q.y,q.z,q.r);
 let so=0;for(const q of K.shades){const g=ground(q.x,q.z);if(q.y-g>3.5&&q.y>7)continue;if(q.strand&&g<.5)continue;lege(schirm,q.x,q.y,q.z,q.r,q.strand?1:.78,q.strand?1:.95,q.strand?1:.62);so++}
 for(const q of K.bench)lege(bank,q.x,q.y,q.z,q.r,1.1);
 for(const q of K.pots)pflanztopf(q.x,q.y,q.z,.85);
 for(const q of K.baeume)if(q.art==='leaf'&&Math.hypot(q.x-square.at(0,30).x,q.z-square.at(0,30).z)>34)baumInsel(q.x,q.y+.12,q.z,R()<.5?'olive':'citrus',.72);
 /* Bougainvillea an einigen Fassaden: klettert neben dem Eingang hoch und über die Markise */
 {const k_=karten.find(q=>q.name==='bougainvillea'),[u0,v0,u1,v1]=k_.uv,ranke=saat=>{const r=wuerfel(saat),b=netz(),h=netz();stamm(h,[[0,0,.1],[.12,1.2,.14],[-.05,2.4,.16],[.2,3.6,.2]],.07,.03,'#6a5138',5);
    for(let i=0;i<(mobil?100:230);i++){const oben=i%5<3,t=r(),x=oben?t*2.6-.3+(r()-.5)*.5:(r()-.5)*.75,y=oben?3.55+Math.sin(t*3)*.35+(r()-.5)*.75-t*.5:.5+t*3.3,z=.12+r()*(oben?.55:.25);
     zweig(b,{m:k_.m,uv:[u0,v0,u1,v0+(v1-v0)*.68]},[x,y,z],[(r()-.5)*1.8,(r()-.4)*1.5,.1],.5+r()*.35,1.57+(r()-.5)*.8,[x*.6,y-.3,-1])}return[[geo(h),M.holz],[geo(b),M.bluete]]};
  const sch=[1].map(n=>Schar('bougain'+n,[{bis:240,teile:ranke(n*11)}]));let n=0,letzt_=-9;
  lots.forEach((l,i)=>{if(i-letzt_<5)return;letzt_=i;const s=Math.sin(l.a),co=Math.cos(l.a),m=n++%2?-1:1,x=-m*(l.w/2-.55),vor=.45;lege(sch[0],l.x+co*x+s*vor,l.y,l.z-s*x+co*vor,l.a,m,.9+R()*.25,1)})}

 yield;
 /* ================= Hafen: Poller und Boote am Kai ================= */
 {const r=c0.r,boote=['kutter','segler'].map(n=>scharForm(n,M.boot,[[1,120,0],[2,1600,0]]));let n=0;
  for(let d=c0.a+40;d<c0.b-10;d+=7.5){const p=off(r,d,12.75);lege(poller,p.x,p.y+.98,p.z,0,1.15)}
  for(let d=c0.a+252;d<c0.b+10;d+=8+R()*6,n++){const t=on(r,()=>dirAt(d,new T.Vector3())),laengs=Math.atan2(t.x,t.z),art=[1,0,0,1,0][n%5];
   for(const[o,p_]of[[16+R()*3,.9],[27+R()*14,.45],[50+R()*35,.3]]){if(R()>p_)continue;const p=off(r,d+R()*5,o);if(ground(p.x,p.z)>-1.4)continue;const m=o>25?(n*3+1)%5<3?1:0:0;lege(boote[m],p.x,-.25,p.z,laengs+(o>25?R()*6:(R()<.5?0:Math.PI)+(R()-.5)*.25),(m===1?.95:.9)+R()*.2)}}
  /* Gegenufer: kleine Häusergruppen am Wasser, Baumreihen und dahinter ein flacher Höhenzug. Nur wo Land ist und keine Straße */
  {const fr=(x,z)=>ground(x,z)>.3&&!K.roads.some(q=>q.P.some((v,i)=>!(i%4)&&(v.x-x)**2+(v.z-z)**2<900)),
    ufer=d=>{for(let o=75;o<420;o+=5){const p=off(r,d,o);if(ground(p.x,p.z)>.3)return o}return 0};
   const hain=(()=>{const b=netz(),k=Gem.karten('zweige').find(q=>q.name==='stone-pine'),q=wuerfel(57);for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*1.6*(i%3),z=Math.sin(a)*1.6*(i%3);zweig(b,k,[x,.3+q()*1.2,z],[(q()-.5)*.5,1,(q()-.5)*.5],3+q()*1.6,i*1.1,[0,1.5,0],'#d8e4d0')}return Schar('hain',[{bis:1400,teile:[[geo(b),M.laub]]}])})(),
    hainBlau=Schar('hainBlau',[{bis:1400,teile:hain.stufen[0].teile.map(([g])=>{const g2=g.clone(),c=g2.attributes.color;for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*.9,c.getY(i)*1.12,c.getZ(i)*1.75);return[g2,M.laub]})}]);
   const h=holzAll,reihe_=[];let n_=0;
   for(let d=c0.a+160;d<c0.b+120;d+=16){const o=ufer(Math.min(d,c0.b+40))||0;if(!o){reihe_.push(null);continue}const t=on(r,()=>dirAt(Math.min(d,c0.b+40),new T.Vector3()));
    for(let j=0;j<11;j++){const p=off(r,d+R()*16,o+4+(j%6)*13+R()*16);if(fr(p.x,p.z))lege(j%6>2?hainBlau:hain,p.x,ground(p.x,p.z)-.3,p.z,R()*6,1.2+R()*1.5)}
    if(n_++%3<2)for(let j=0;j<3;j++){const p=off(r,d+j*6+R()*3,o+5+R()*16);if(!fr(p.x,p.z))continue;const y=ground(p.x,p.z),w=5+R()*4,hh=3.2+R()*3.4,a=Math.atan2(t.z,-t.x)+(R()-.5)*.3,F={x:p.x,y,z:p.z,s:Math.sin(a),c:Math.cos(a)},Z=zelle(p.x,p.z),ton=['#ffffff','#e6b6a0','#cf9277'][j];
     koerper.push({p:[p.x,y-4,p.z],r:a,s:[w,hh+4,7],c:WAND[R()*(WAND.length-1)|0]});
     const x=w/2+.2,yf=hh,yt=hh+1.8;quad(Z.dach,F,[[-x,yf,.4],[x,yf,.4],[x,yt,-3.5],[-x,yt,-3.5]],[[0,0],[4,0],[4,2],[0,2]],ton);quad(Z.dach,F,[[x,yf,-7.4],[-x,yf,-7.4],[-x,yt,-3.5],[x,yt,-3.5]],[[0,0],[4,0],[4,2],[0,2]],ton);
     for(const q of[-1,1])quad(Z.giebel,F,[[q*w/2,hh,0],[q*w/2,hh,-7],[q*w/2,yt-.1,-3.5]],[[0,0],[1,0],[.5,1]],'#e2cfae');
     for(let f=0;f<(hh>4.6?2:1);f++)for(let u=-w/2+1.3;u<w/2-.8;u+=2.1){const q=rahmen(F,u,.9+f*2.6,.03);lege(fernZ,q[0],q[1],q[2],a,.9,.9,1)}}}
   /* Höhenzug */
   const hz=wuerfel(8),pts=[];for(let d=c0.a+60;d<=c0.b+400;d+=36){const e=Math.min(d,c0.b),t=on(r,()=>dirAt(e,new T.Vector3())),p=off(r,e,330),ex=d-e,q={x:p.x+t.x*ex,z:p.z+t.z*ex},nx=-t.z,nz=t.x,k=Math.min(1,(d-c0.a-60)/150,(c0.b+400-d)/150),H=(16+22*hz()+9*Math.sin(d*.011))*Math.max(0,k);
    pts.push([[-70,0],[-30,.45],[10,1],[75,.55],[150,0]].map(([o,f],i)=>{const x=q.x+nx*(o+(hz()-.5)*22),z=q.z+nz*(o+(hz()-.5)*22),g=ground(x,z);return{p:[x,Math.max(g,0)-1.5+H*f*(i===2?1:.85+hz()*.3),z],ok:fr(x,z),f}}))}
   const farbe=['#59767a','#678488','#78929a','#617d80'];
   for(let i=0;i<pts.length-1;i++)for(let j=0;j<4;j++){const A=pts[i][j],B=pts[i+1][j],C=pts[i+1][j+1],D=pts[i][j+1];if(!(A.ok&&B.ok&&C.ok&&D.ok))continue;flaeche(h,[A.p,B.p,C.p,D.p],[[0,0],[1,0],[1,1],[0,1]],farbe[(i*3+j)%4]);
     for(let k=0;k<6;k++){const u=hz(),v=hz(),p=[0,1,2].map(m=>(A.p[m]*(1-u)+B.p[m]*u)*(1-v)+(D.p[m]*(1-u)+C.p[m]*u)*v);lege(hainBlau,p[0],p[1]-1,p[2],hz()*6,1.3+hz()*1.3)}}
  }
  /* Stege vom Kai ins Wasser, mit Pollern */
  const steg=holzAll;for(let d=c0.a+300;d<c0.b-30;d+=74){const t=on(r,()=>dirAt(d,new T.Vector3())),p=off(r,d,13),q=off(r,d,34),F={x:(p.x+q.x)/2,y:0,z:(p.z+q.z)/2,s:Math.sin(Math.atan2(-t.z,t.x)),c:Math.cos(Math.atan2(-t.z,t.x))};kasten(steg,F,0,.45,0,3,.35,21,'#b08a62');
    for(let z=-9;z<=9;z+=6)for(const x of[-1.35,1.35]){kasten(steg,F,x,-2.5,z,.28,3.55,.28,'#7a5c40')}}}
 /* alles Holzfarbene (Dachkanten, Stege, Höhenzug) ist ein Netz */
 for(const z of zellen.values())for(const k of['p','n','u','c'])for(const v of z.deko[k])holzAll[k].push(v);
 fest(holzAll,M.holz,false,2600);
 bloecke([...koerper,...stein],M.putz,true);bloecke(sims,M.putz,false);
 for(const z of zellen.values()){fest(z.dach,M.ziegel,true);fest(z.giebel,M.giebel,false);{const m=fest(z.innen,M.innen,false,350);if(m){m.receiveShadow=false;m.onBeforeRender=()=>{M.innen.userData.nacht.value=Math.min(1,M.innen.emissiveIntensity)}}};fest(z.gruen,M.laub,false,200)}
 K.glowM.push(M.innen,M.glas);
 baueScharen()};

/* ================= Umschalten ================= */
const raeume=()=>{const{S,views,wald}=K,weg=new Set();
 for(const m of ALT.boden)m.material=m.userData.platz?M_.platz:M_.pflaster;
 for(const m of ALT.mauer)m.material=M_.stein;
 for(const o of[...ALT.haus,...ALT.moebel]){S.remove(o);weg.add(o);if(o.isInstancedMesh)o.dispose();else o.geometry.dispose()}
 let n=0;for(const v of views)if(!weg.has(v.o))views[n++]=v;views.length=n;ALT.haus.length=ALT.moebel.length=0;
 /* die gemalten Bäume und Palmen der Stadt aus den Waldstücken nehmen */
 const orte=new Set(K.baeume.map(q=>Math.round(q.x)+','+Math.round(q.z)));
 for(const p of wald.patches){let t=false;for(let i=0;i<p.n;i++){const o=i*16;if(orte.has(Math.round(p.mx[o+12])+','+Math.round(p.mx[o+14]))){for(const k of[0,1,2,4,5,6,8,9,10])p.mx[o+k]=0;t=true}}if(t)p.far.instanceMatrix.needsUpdate=true}
};
/* Erst alle Bilder, dann je Schritt ein Teil, noch unsichtbar, zuletzt auf einmal umschalten. Bis dahin und wenn etwas fehlt, bleibt die alte Stadt */
let G_=null,fern_=false,sperre=0;
const laden=async()=>{const[G,Gem]=await Promise.all([ASSETS.hole('hafen'),ASSETS.hole('gemeinsam')]);let ok=!!G&&!!Gem;
 if(ok){for(const n in G.E.bilder){G.bild(n);G.bild(n,'n')}Gem.bild('zweige');Gem.bild('kraut');ok=(await Promise.all([G.bereit(),Gem.bereit()])).every(Boolean)}
 if(!ok){console.warn('Hafenstadt: Assets fehlen, die alte Stadt bleibt');stand=0;sperre=performance.now()+60000;return} // später noch einmal
 const{S,views,glowM}=K,neu=[],lampen=glowM.length;
 try{const schritte=bau(G,Gem);for(;;){const n=S.children.length,r=schritte.next();for(const o of S.children.slice(n)){S.remove(o);neu.push(o)}if(r.done)break;await new Promise(o=>setTimeout(o))}
  for(const o of neu)S.add(o);G_=G;raeume();stand=2;letzt=null;K.licht()}
 catch(x){stand=-1;M_=null;glowM.length=lampen;const weg=new Set(neu);let i=0;for(const v of views)if(!weg.has(v.o))views[i++]=v;views.length=i;for(const o of neu){S.remove(o);o.geometry?.dispose()}
  console.error('Hafenstadt:',x);self.leistung?.notiere?.('Hafenstadt',x)}};
const tick=e=>{if(!K||stand<0)return;
 if(stand===2){const w=Math.hypot(e.x+60,e.z-2055);if(w>4200&&!fern_){fern_=true;G_.frei()}else if(w<3900)fern_=false} // Texturen der Stadt aus dem Grafikspeicher, beim Zurückkommen lädt three.js sie wieder hoch
 if(!stand){if(Math.hypot(e.x+60,e.z-2055)>1500||performance.now()<sperre)return;stand=1;ASSETS.zaehle(laden());return}
 if(stand<2)return;if(M_){const n=1-.85*Math.min(1,M_.innen.emissiveIntensity);M_.laub.emissiveIntensity=M_.oliv.emissiveIntensity=.17*n;M_.borke.emissive.setScalar(.022*n)}
 const d=K.fein.detail;if(letzt&&letzt.d===d&&Math.hypot(e.x-letzt.x,e.z-letzt.z)<6)return;letzt={x:e.x,z:e.z,d};fuelle(e,[.55,.7,.85,1,1.15][d])};
const asphalt=s=>{if(!an)return;const tausch=(a,b)=>{if(s.fragmentShader.includes(a))s.fragmentShader=s.fragmentShader.replace(a,b+a)};
 tausch('diffuseColor.rgb*=k;}','k=mix(k,1.,.72*(1.-smoothstep(500.,750.,length((vAs.xz-vec2(-60.,2055.))*vec2(.85,1.)))));');
 s.fragmentShader=s.fragmentShader.replace('if(h2(vec2(c,19.))<.34)','if(h2(vec2(c,19.))<.34*(1.-step(.3,vPi.y)))')}; // keine Flicken der neuen Fahrbahn in der Stadt
return{an,asphalt,baeume,becken,tiefer,zurueck,alt,start,tick,stand:()=>stand}})();

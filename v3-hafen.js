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
  if(s.l[0].c)I.setColorAt(0,new K.T.Color(1,1,1));I.matrixAutoUpdate=false;I.name="h:"+s.name;I.userData.alle=s.l.map(q=>q.m);K.S.add(I);return I})}}};
const fuelle=(e,weit)=>{for(const s of scharen){if(!s.l.length)continue;for(const st of s.stufen)st.n=st.summe=0;
  for(let i=0;i<s.l.length;i++){const q=s.l[i];const d=Math.hypot(q.x-e.x,q.z-e.z);let st=null;for(const t of s.stufen)if(d<t.bis*weit){st=t;break}if(!st)continue;const n=st.n++;st.summe=Math.imul(st.summe,31)+i+1|0;for(const I of st.netze){I.instanceMatrix.array.set(q.m,n*16);if(I.instanceColor)I.instanceColor.array.set(q.c||GRUEN,n*3)}}
  for(const st of s.stufen){const gleich=st.summe===st.davor;st.davor=st.summe;for(const I of st.netze){I.count=st.n;I.visible=st.n>0;if(!gleich)for(const b of[I.instanceMatrix,I.instanceColor])if(b)teilweise(b,st.n)}}} // stehen dieselben Dinge in derselben Reihenfolge, liegt schon alles auf der Karte
 const offen=!lager_||lager_.da();for(const q of stuecke){const d=Math.hypot(q.x-e.x,q.z-e.z);q.m.visible=offen&&d>=q.von*weit&&d<q.bis*weit*(q.m.visible?1.08:1);q.m.castShadow=q.wirft&&d<175;if(q.grob)q.m.geometry=Math.hypot(Math.max(0,Math.abs(q.x-e.x)-q.h),Math.max(0,Math.abs(q.z-e.z)-q.h))<28*weit*(q.m.geometry===q.g?1.15:1)&&weit>=.85?q.g:q.grob}};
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
  /* zarte Putzflecken, warm und kühl, dazu feines Korn: helle Wände wirken sonst wie Pappe */
  diffuseColor.rgb*=mix(vec3(.93,.915,.89),vec3(1.035,1.03,1.02),wr(vec2(u*.2,vWo.y*.31)+7.))*(.97+.06*wr(vec2(u*7.,vWo.y*7.)));
  diffuseColor.rgb*=mix(vec3(.55,.535,.57),vec3(1.),smoothstep(.05,.95+.35*str,vWd.x));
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
const laden_=(m,fern)=>{m.userData.ton=1;const alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);
 s.vertexShader='attribute vec3 ton;varying vec3 vTon;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
 vTon=ton;`);
 s.fragmentShader='varying vec3 vTon;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(vTon.g>0.){`+(fern?'if(diffuseColor.g>diffuseColor.r*1.15&&diffuseColor.g>diffuseColor.b)diffuseColor.rgb=vTon;':'vec2 q=vMapUv;if(q.x>.25&&q.x<.75&&(q.y<.25||q.y>.75))diffuseColor.rgb=vTon*clamp(dot(diffuseColor.rgb,vec3(.3,.55,.15))/(q.x<.5?.07:.13),.35,1.7);')+`}`)};
 m.customProgramCacheKey=()=>key()+'|laden'+(fern?1:0)};

/* ================= Backer: feste Dinge je Zelle und Stoff zu einem Netz. Ein Zeichenaufruf je Stoff statt je Form ================= */
let stuecke=[],neuT=null,lager_=null; // lager_: die Netze der Stadt, gepackt, solange der Fahrer weit weg ist
/* Jede Form bringt, wo es sie gibt, die gröbere Stufe als g2 mit: das Netz der Zelle tauscht in der Ferne nur die Geometrie */
const teile=(G,name)=>{const key=G.id+name;return neuT[key]??=(()=>{const zwei=G.E.formen[name].lod.length>1,fern=zwei?G.form(name,1):null;return G.form(name,0).map(t=>({g:t.g,g2:fern?fern.find(f=>f.s===t.s)?.g||null:t.g,s:t.s||''}))})()};
/* Fahrbahn freihalten: kein Punkt eines gebackenen Dings näher als die halbe Fahrbahn (4 m, alle Straßen) an einer Straßenmitte, zwischen Belag und 4,5 m Höhe */
const HALB=4;let strassen=null;
const strassenNetz=()=>{const H=new Map();for(const r of K.roads)for(let i=0;i<r.P.length;i++){const a=r.P[i],b=r.P[i+1]||(r.closed?r.P[0]:null);if(!b)continue;if(Math.min(a.x,b.x)>1500||Math.max(a.x,b.x)<-1500||Math.min(a.z,b.z)>3300||Math.max(a.z,b.z)<800)continue;const L=Math.hypot(b.x-a.x,b.z-a.z); // nur die Gegend der Stadt: alle Straßen der Insel kosteten über 100 MB
 for(let t=0;t<=1;t+=Math.min(1,.5/Math.max(L,.01))){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,k=Math.floor(x/12)+','+Math.floor(z/12);(H.get(k)||H.set(k,[]).get(k)).push(x,a.y+(b.y-a.y)*t,z)}}return H};
const abstand=(x,y,z)=>{let d=99;const i=Math.floor(x/12),j=Math.floor(z/12);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const l=strassen.get((i+u)+','+(j+v));if(l)for(let n=0;n<l.length;n+=3){const h=y-l[n+1];if(h<.06||h>4.5)continue;const e=(x-l[n])**2+(z-l[n+2])**2;if(e<d*d)d=Math.sqrt(e)}}return d};
const aufFahrbahn=(t,m)=>{const e=m.elements,gross=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));
 let nah=false,weit=0;for(const q of t){const g=q.g;if(!g.boundingSphere)g.computeBoundingSphere();weit=Math.max(weit,(g.boundingSphere.center.length()+g.boundingSphere.radius)*gross)}
 const i0=Math.floor((e[12]-weit-HALB)/12),i1=Math.floor((e[12]+weit+HALB)/12),j0=Math.floor((e[14]-weit-HALB)/12),j1=Math.floor((e[14]+weit+HALB)/12);
 for(let i=i0;i<=i1&&!nah;i++)for(let j=j0;j<=j1&&!nah;j++){const l=strassen.get(i+','+j);if(l)for(let n=0;n<l.length;n+=3)if((l[n]-e[12])**2+(l[n+2]-e[14])**2<(weit+HALB)**2){nah=true;break}}
 if(!nah)return false;
 for(const q of t)for(const g of[q.g,q.g2]){if(!g)continue;const p=g.attributes.position.array;for(let k=0;k<p.length;k+=3){const x=p[k],y=p[k+1],z=p[k+2];if(abstand(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])<HALB)return true}}
 return false};
/* Materialname des Modells -> Stoff. Doppelseitige Stoffe ohne eigene Rückseite bekommen sie hier mit gleicher Richtung, wie es die Blattkarten schon haben */
const beidseitig=s=>/double|canvas|_alpha/.test(s);
const Backer=(M,waehle,{zelle=100,von=0,bis=200,nah=false}={})=>{const Z=new Map();
 const rein=(stoff,x,z,rec)=>{const k=Math.floor(x/zelle)+','+Math.floor(z/zelle);let c=Z.get(k);if(!c)Z.set(k,c={x:(Math.floor(x/zelle)+.5)*zelle,z:(Math.floor(z/zelle)+.5)*zelle,s:new Map()});let l=c.s.get(stoff);if(!l)c.s.set(stoff,l=[]);l.push(rec)};
 return{
  add(t,m,ton){if(aufFahrbahn(t,m))return false;const x=m.elements[12],z=m.elements[14];for(const q of t){const st=q.stoff||waehle(q.s);if(st)rein(st,x,z,{g:q.g,g2:q.g2===undefined?q.g:q.g2,m:m.clone(),ton,dbl:beidseitig(q.s)})}return true},
  /* je Zelle und Stoff ein Netz, sichtbar zwischen von und bis (Meter zur Zellmitte) */
  fertig(){const T=K.T,v=new T.Vector3(),n=new T.Matrix3();
   const bau_=(L,stoff)=>{let V=0,I=0;for(const r of L){const N=r.g.attributes.position.count,F=r.g.index?r.g.index.count:N;V+=N;I+=F*(r.dbl?2:1)}
    const P=new Float32Array(V*3),Nn=new Int8Array(V*4),U=new Float32Array(V*2),hell=L.some(r=>{const f=r.g.attributes.color?.array;return f&&(r.g.userData.hell??=f.some(v=>v>1.002))}),C=hell?new Float32Array(V*4):new Uint8Array(V*4),W=hell?1:255,A=stoff.userData.ton?new Uint16Array(V*4):null,X=V>65535?new Uint32Array(I):new Uint16Array(I);let o=0,i=0;
    for(const r of L){const a=r.g.attributes,p=a.position.array,q=a.normal.array,u=a.uv?.array,f=a.color?.array,N=a.position.count,e=r.m.elements,spiegel=r.m.determinant()<0,t=r.ton||EINS;n.getNormalMatrix(r.m);
     for(let k=0;k<N;k++){const j=o+k;v.set(p[k*3],p[k*3+1],p[k*3+2]).applyMatrix4(r.m);P[j*3]=v.x;P[j*3+1]=v.y;P[j*3+2]=v.z;v.set(q[k*3],q[k*3+1],q[k*3+2]).applyMatrix3(n).normalize();Nn[j*4]=Math.round(v.x*127);Nn[j*4+1]=Math.round(v.y*127);Nn[j*4+2]=Math.round(v.z*127);if(u){U[j*2]=u[k*2];U[j*2+1]=u[k*2+1]}
      C[j*4]=f?f[k*3]*W+(hell?0:.5):W;C[j*4+1]=f?f[k*3+1]*W+(hell?0:.5):W;C[j*4+2]=f?f[k*3+2]*W+(hell?0:.5):W;if(A){A[j*4]=t[0]*65535;A[j*4+1]=t[1]*65535;A[j*4+2]=t[2]*65535}}
     const F=r.g.index?r.g.index.array:null,M_=F?F.length:N;for(let k=0;k<M_;k+=3){const d=F?F[k]:k,b=F?F[k+1]:k+1,h=F?F[k+2]:k+2;X[i++]=o+d;X[i++]=o+(spiegel?h:b);X[i++]=o+(spiegel?b:h);if(r.dbl){X[i++]=o+d;X[i++]=o+(spiegel?b:h);X[i++]=o+(spiegel?h:b)}}o+=N}
    const g=new T.BufferGeometry(),att=(k,x,z,norm)=>g.setAttribute(k,new T.BufferAttribute(x,z,norm));att('position',P,3);att('normal',Nn,4,true);att('uv',U,2);g.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(C,4),3,0,!hell));if(A)att('ton',A,4,true); // gepackt wie in den Dateien: dieselbe Genauigkeit, ein Drittel des Speichers
    g.setIndex(new T.BufferAttribute(X,1));g.computeBoundingSphere();return g};
   for(const c of Z.values())for(const[stoff,l]of c.s){const g=bau_(l,stoff),grob=l.some(r=>r.g2!==r.g)?bau_(l.filter(r=>r.g2).map(r=>({...r,g:r.g2})),stoff):null;
    const m=new T.Mesh(g,stoff),wirft=!!stoff.userData.wirft&&von===0;m.castShadow=wirft;m.receiveShadow=!stoff.userData.ohneEmpfang;m.matrixAutoUpdate=false;m.name='hb:'+(stoff.name||'');K.S.add(m);stuecke.push({m,x:c.x,z:c.z,h:zelle/2,von,bis:Math.min(bis,stoff.userData.bis||1e9),wirft,g,grob})}
   Z.clear()}}};
const EINS=[1,1,1];
let O_,matrix;
/* ================= Aufbau ================= */
let P_=null; // was der zweite Teil (hafen2) von der Stadt wissen muss
/* zuerst alles aus `hafen`: Fassaden, Böden, Kai, Palmen und Hauptmöbel */
const bau=function*(G,Gem){const{T,S,lots,quarter,square,off,on,at,dirAt,mouth,ground,walk,gh}=K,R=wuerfel(91177),stufe=K.fein.detail;
 O=new T.Object3D();strassen=strassenNetz();col=new T.Color();va=new T.Vector3();vb=new T.Vector3();vn=new T.Vector3();scharen=[];stuecke=[];neuT={};matrix=new T.Matrix4();
 /* ---------- Stoffe ---------- */
 const vc={vertexColors:true},zwei={vertexColors:true,side:T.DoubleSide};
 const M={lit:G.stoff('fassade',{...vc,emissive:0xffffff,emissiveMap:G.bild('fassadeE'),emissiveIntensity:0}),
  tuch:G.stoff('fassade',{...vc,alphaTest:.5}),putz:G.stoff('putz',{welt:1,mass:2.6}),giebel:G.stoff('putz',{welt:1,mass:2.6,...zwei}),ziegel:G.stoff('ziegel',{...zwei,roughness:.9,color:0xe2d6cc}),
  pflaster:G.stoff('pflaster',{welt:1,mass:3,color:0xe2d6c4,side:T.DoubleSide}),platz:G.stoff('pflaster',{welt:1,mass:3.6,color:0xcfc0a8}),bord:G.stoff('pflaster',{welt:1,mass:1.7,color:0xb9a98f,side:T.DoubleSide}),deck:G.stoff('pflaster',{welt:1,mass:2,color:0xd8ccb6,side:T.DoubleSide}),
  stein:G.stoff('bruchstein',{welt:1,mass:2.2,color:0xf0e2c8,side:T.DoubleSide}),rubble:G.stoff('bruchstein',{...vc,color:0xf0e2c8}),rinde:G.stoff('palmrinde',vc),wedel:G.stoff('wedel',{...zwei,alphaTest:.4}),
  moebel:G.stoff('moebel',{...vc,alphaTest:.45}),kai:G.stoff('kai',vc),kerb:G.stoff('pflaster',{...vc,color:0xc9bca4}),
  laden:new T.MeshBasicMaterial({map:G.bild('laden')}),
  laub:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),
  bluete:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.34,vertexColors:true,emissive:0xff30c0,emissiveIntensity:.42,emissiveMap:Gem.bild('zweige')}),
  holz:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
  kante:kalkStoff(),
  borke:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x2e2822}),
  glas:K.std(0xf4e6c0,{roughness:.3,emissive:0xffcf80,emissiveIntensity:0}),boeschung:G.stoff('bruchstein',{welt:1,mass:2.6,color:0xa89a86,side:T.DoubleSide})};
 verwittere(M.putz);laden_(M.lit);M_=M;
 {const m=M.laden,lampen=G.bild('ladenE');M.ladenNacht={value:0};m.onBeforeCompile=s=>{s.uniforms.abend=M.ladenNacht;s.uniforms.lampen={value:lampen};s.fragmentShader='uniform float abend;uniform sampler2D lampen;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb=min(vec3(1.),pow(diffuseColor.rgb,vec3(.56))*vec3(1.16,1.04,.86)+vec3(.035,.022,.008))*(1.-.12*abend)+texture2D(lampen,vMapUv).rgb*(.25+.9*abend);`)};m.customProgramCacheKey=()=>'haf-laden'}for(const k in M)if(M[k].isMaterial)M[k].name=k;
 M.laub.emissive.set(0xffffff);M.laub.emissiveMap=M.laub.map;M.laub.emissiveIntensity=.17; // Schattenseiten der Kronen nicht schwarz
 M.wedel.color.setScalar(stufe<2?1.75:1.15); // ohne Spiegelung laufen die Wedel sonst schwarz zu
 /* Karten sollen auch von hinten hell sein: die Normale nicht umdrehen */
 const hell=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')};m.customProgramCacheKey=()=>'haf-karte'};hell(M.laub);
 M.oliv=M.laub.clone();M.oliv.userData.ohneEmpfang=1;M.oliv.onBeforeCompile=s=>{M.laub.onBeforeCompile(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.22,1.34,1.22),.55);}')};M.oliv.customProgramCacheKey=()=>'haf-oliv';
 M.laubV=M.laub.clone();M.laubV.side=T.FrontSide;M.laubV.onBeforeCompile=M.laub.onBeforeCompile;M.laubV.customProgramCacheKey=M.laub.customProgramCacheKey;
 for(const n of stufe<2?['moebel','laubV']:['moebel','laubV','tuch'])M[n].userData.wirft=1; // Markisen werfen echten Schatten auf die Ladenfront
 /* rötliche Bildpunkte werden pink, Laub bleibt grün. Bei den Möbeln nur in der oberen Bildhälfte, dort liegen die Blüten, nicht die Tontöpfe */
 const pink=(m,wo,leuchtet)=>{const alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(${wo}diffuseColor.r>diffuseColor.g*1.08&&diffuseColor.r>diffuseColor.b*1.05){float l=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=vec3(.86,.045,.30)*clamp(l*5.+.45,.6,1.35);}`);
 if(leuchtet)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=diffuseColor.rgb*.22;')};m.customProgramCacheKey=()=>key()+'|pink'+wo};
 pink(M.moebel,'vMapUv.y<.5&&');pink(M.bluete,'',true);
 K.glowM.push(M.lit,M.glas);
 const waehle=s=>/canvas|_alpha/.test(s)?M.tuch:/ha012/.test(s)?M.lit:/ha007/.test(s)?M.laden:/ha013/.test(s)?M.ziegel:/ha015/.test(s)?M.kerb:/ha022/.test(s)?M.rubble:/ha023/.test(s)?M.kai:/glass/.test(s)?M.glas:/ha040/.test(s)?M.moebel:/ge001/.test(s)?M.laubV:null; // Stiele und Kerne (ohne Bild) bleiben weg, sie kosteten je einen eigenen Aufruf
 /* ---------- Fern: Fenster als zwei Dreiecke Glas mit Läden davor ---------- */
 const fernG=(()=>{const b=netz(),F={x:0,y:0,z:0,s:0,c:1},q=(x0,x1,y0,y1,z,c)=>quad(b,F,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[[0,0],[1,0],[1,1],[0,1]],c);
  q(-.55,.55,0,1.6,.04,'#efe6d2');q(-.44,.44,.1,1.5,.05,'#34495a');q(-.92,-.55,.03,1.57,.05,'#46604f');q(.55,.92,.03,1.57,.05,'#46604f');return geo(b)})();
 const fm=K.std(0xffffff,{vertexColors:true,roughness:.8});laden_(fm,true);
 const bkH=Backer(M,waehle,{zelle:190,bis:210}),bkF=Backer(M,waehle,{zelle:190,von:210,bis:650}),bkU=Backer(M,waehle,{zelle:1600,bis:2400}),bkM=bkH,bkB=bkH; // ein Backer für alles Nahe: je Stoff und Zelle ein Netz
 const lage=(x,y,z,r=0,sx=1,sy=sx,sz=sx)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.set(sx,sy,sz);O.updateMatrix();return O.matrix};
 const stell=(bk,name,x,y,z,r,sx,sy,sz,ton,lod=0)=>bk.add(teile(G,name,lod),lage(x,y,z,r,sx,sy,sz),ton);
 /* Läden und Türen je Haus in eigenem Ton: Grün, Blaugrau, Braun, ausgeblichen */
 const TOENE=['#2e5844','#46705a','#6f8c76','#4f6d82','#7c95a0','#3f6257','#566f7c','#2f4a52'].map(c=>new T.Color(c).toArray());let ton_=TOENE[0];
 const fernF=(x,y,z,r,sx,sy)=>bkF.add([{g:fernG,s:'',stoff:fm}],lage(x,y,z,r,sx,sy,1),ton_);
 const fenster=(x,y,z,r,zu,sx=1,sy=1)=>{stell(bkH,zu?'fensterZu':'fenster',x,y,z,r,sx*(zu?1.02:.93),sy*.9,1,ton_);fernF(x,y,z,r,sx,sy)};
 const topf=(x,y,z,k=1,art)=>stell(bkM,art||['topfG','topfO','topfL','topfG'][(Math.abs(x*7+z*3)|0)%4],x,y,z,R()*6,k*.95,k*.95,k*.95);
 /* Palmen bleiben Scharen: nah und fern, zwei Wuchsformen */
 const form=(n,s,m)=>G.form(n,s).map(t=>{t.g.attributes.color.array.fill(1);return[t.g,m[t.m]||m[0]]}),nahP=stufe<2?35:42;
 const palmen=['palme1','palme2'].map(n=>[Schar(n,[{bis:nahP,schatten:1,teile:form(n,0,[M.rinde,M.wedel])}]),Schar(n+'F',[{bis:nahP,teile:[]},{bis:900,teile:form(n,1,[M.rinde,M.wedel])}])]),palmOrte=[];
 /* eigener Zufall: Stamm leicht geneigt, Höhe und Krone verschieden, keine zwei gleich */
 const rp=wuerfel(4711),palmeSetzen=(p,k,hoch,nx=(rp()-.5)*.15,nz=(rp()-.5)*.15)=>{O.position.set(p.x,p.y+.06,p.z);O.rotation.set(nx,rp()*6.283,nz);O.scale.set(k,k*hoch,k*(.94+rp()*.12));O.updateMatrix();
  const q={x:p.x,z:p.z,m:O.matrix.elements.slice(),c:null};for(const s of palmen[rp()<.55?0:1])s.l.push(q);palmOrte.push({x:p.x,y:p.y,z:p.z,k})};
 const holzAll=netz();
 yield;
 /* ---------- Häuser: ein breites Grundstück wird zu zwei schmalen Häusern mit eigener Farbe, Höhe, Fensterteilung und Dach ---------- */
 const WAND=['#ecdcb2','#da9268','#d9969a','#e3bb68','#d8ba8c','#ebdcbc','#e2a577','#b96a50'], // Creme, Terrakotta, Rosé, Ocker; das letzte, ein Ziegelrot, nur vereinzelt
 schatten=netz(),koerper=[],zellen=new Map(),zelle=(x,z)=>{const k=0;let c=zellen.get(k);if(!c)zellen.set(k,c={dach:netz(),giebel:netz(),deko:netz()});return c};
 const reihe={};for(const l of lots)(reihe[l.street]??=[]).push(l);
 const haeuser=[];
 for(const L of Object.values(reihe)){let a=-1,b=-1,fa=0,n=0;for(const l of L){const zwei_=l.w>9.4,q=zwei_?.4+R()*.2:1,sn=Math.sin(l.a),co=Math.cos(l.a);
   for(let j=0;j<(zwei_?2:1);j++,n++){const w=zwei_?l.w*(j?1-q:q):l.w,dx=zwei_?(j?l.w/2-w/2:-l.w/2+w/2):0;let c;do c=R()*(WAND.length-1)|0;while(c===a||c===b);if((n*7+Math.round(Math.abs(l.x)))%13===0)c=WAND.length-1;b=a;a=c;
    let fl=1+(R()*3|0);if(fl===fa)fl=fl%3+1;fa=fl;
    haeuser.push({...l,x:l.x+co*dx,z:l.z-sn*dx,w,fl,c,i:n,teil:j,lebt:(l.shop||l.cafe)&&n%2===0||l.cafe&&j===0,open:l.open&&[l.open[0]&&j===0,l.open[1]&&(j===1||!zwei_)]})}}}
 const stein=[],sims=[];let ni=0;
 /* weicher Schlagschatten auf der Wand: Rechteck in der Hauswand, oben die zweite Farbe (Faktoren, das Netz wird multipliziert) */
 const wurf=(F,x,y,hw,hh,c,o=c)=>quad(schatten,F,[[x-hw,y,.012],[x+hw,y,.012],[x+hw,y+hh,.012],[x-hw,y+hh,.012]],[[0,0],[1,0],[1,1],[0,1]],[c,c,o,o]);
 for(const l of haeuser){const{w,t,c,i,fl}=l,sh=l.sh,wand=WAND[c],s=Math.sin(l.a),co=Math.cos(l.a),
   vor=[0,.34,0,-.45,.14,0,-.2][(i+c)%7], // Häuser treten vor und zurück
   F={x:l.x+s*vor,y:l.y,z:l.z+co*vor,s,c:co},h=gh+fl*sh+[.05,.6,-.15,.35][i%4]+R()*.25,Z=zelle(l.x,l.z),P=(x,y,z)=>rahmen(F,x,y,z),
   ton0=ton_=TOENE[(i*3+c*5+(i>>2))%TOENE.length],walm=l.dach!=='sattel'&&R()<.55,rh=t*(.17+R()*.15),
   feld=1.75+R()*.95,breit=Math.max(2,Math.floor((w-.3)/feld)),bay=(w-.2)/breit,fw=.82+R()*.18,fh=.86+R()*.2,bruest=.6+R()*.28,rahmenFarbe=c===0||c===5?'#d9b98c':'#f2e6cc';
  const S_=(name,x,y,z,sx=1,sy=sx,sz=sx,ton=ton0,dreh=0)=>{const p=P(x,y,z);stell(bkH,name,p[0],p[1],p[2],l.a+dreh,sx,sy,sz,ton)};
  Object.assign(l,{F,h,breit,bay,walm,rh,ton:ton0,balk:i%2===1});
  koerper.push({p:P(0,-4,0),r:l.a,s:[w-.02,h+4,t],c:wand});
  stein.push({p:P(0,-4,.07),r:l.a,s:[w+.02,l.lebt?4.14:4.62+R()*.25,t+.14],c:['#a58f74','#977f68','#b09878'][i%3]});
  sims.push({p:P(0,h-.24,.12),r:l.a,s:[w+.04,.22,.22],c:rahmenFarbe});
  if(R()<.65)sims.push({p:P(0,gh-.02,.11),r:l.a,s:[w,.16,.2],c:rahmenFarbe});
  if(R()<.3)for(const q of[-w/2+.13,w/2-.13])sims.push({p:P(q,.6,.09),r:l.a,s:[.24,h-.8,.1],c:rahmenFarbe}); // Ecklisenen
  if(R()<.55)sims.push({p:P(w/2-.12,.6,.13),r:l.a,s:[.09,h-.75,.09],c:'#8b8478'}); // Fallrohr
  /* Dach: Flächen wie gehabt, darauf die Ziegel an Traufe, Ortgang, First und Graten */
  {const e=.55,X=w/2+(walm?.3:.14),y0=h-.04,y1=h+rh,m=-t/2,k=walm?Math.min(t/2+e-.3,w*.36):0,len=Math.hypot(t/2+e,rh),ton=['#ffffff','#ead2bc','#d6b39c','#fff0dc','#c2a294','#f0dcc0'][(i*5+c)%6],u=v=>[v[0]/2,v[1]/2];
   const d=Z.dach;quad(d,F,[[-X,y0,e],[X,y0,e],[X-k,y1,m],[-X+k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);quad(d,F,[[X,y0,-t-e],[-X,y0,-t-e],[-X+k,y1,m],[X-k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);
   const nn=[[0,0],[0,0],[0,0],[0,0]];
   /* Ziegel entlang einer schrägen Kante: a unten, b oben, als First-Stücke */
   const grat=(a,b,name='first')=>{const A=new T.Vector3(...P(...a)),B=new T.Vector3(...P(...b)),D=B.clone().sub(A),L=D.length(),n=Math.max(1,Math.round(L/1.5));D.normalize();O.quaternion.setFromUnitVectors(va.set(1,0,0),D);O.scale.set(L/n/1.5,1,1);
    for(let j=0;j<n;j++){O.position.copy(A).addScaledVector(D,(j+.5)*L/n);O.position.y+=.02;O.updateMatrix();bkH.add(teile(G,name),O.matrix,null)}};
   if(walm){const q=(t+2*e),uv=[[0,0],[q,0],[q/2,Math.hypot(k,rh)]].map(u);quad(d,F,[[X,y0,e],[X,y0,-t-e],[X-k,y1,m]],uv,ton);quad(d,F,[[-X,y0,-t-e],[-X,y0,e],[-X+k,y1,m]],uv,ton);
    for(const q_ of[-1,1])grat([q_*X,y0,e],[q_*(X-k),y1,m])}
   else for(const q of[-1,1]){const x=q*w/2;quad(Z.giebel,F,[[x,h,0],[x,h,-t],[x,y1-.1,m]],[[0,0],[1,0],[.5,1]],wand);
     /* Ortgang: 1,5 m je Stück, steigt nach -z um 0,61 */
     const L=t/2+e,n=Math.max(1,Math.round(L/1.5)),sz=L/n/1.5,steig=(y1-y0)/n;for(let j=0;j<n;j++)for(const[z,dr]of[[e-(j+1)*L/n,0],[-t-e+(j+1)*L/n,Math.PI]])S_('ortgang',q*X,y0+j*steig-.14,z,q*(dr?-1:1),steig/.61,sz,ton0,dr)}
   quad(Z.deko,F,[[-X,y0,e],[X,y0,e],[X,y0-.14,e],[-X,y0-.14,e]],nn,'#dccbb0'); // Stirnbrett
   quad(Z.deko,F,[[-X,y0-.13,e],[X,y0-.13,e],[X,y0-.13,0],[-X,y0-.13,0]],nn,'#6e5846'); // Untersicht: dunkel
   grat([-X+k,y1-.04,m],[X-k,y1-.04,m]);
   const nt=Math.max(1,Math.round(w/1.5));for(let j=0;j<nt;j++)S_('traufe',(j+.5)*w/nt-w/2,h-.3,.02,w/nt/1.5,1,1);
   {const x=(R()<.5?-1:1)*w*(.14+R()*.2),z=-t*(.2+R()*.4),y=h+rh*(1-Math.abs(z+t/2)/(t/2+e))-.1;S_(['kaminA','kaminB','kaminC'][(i+c)%3],x,y,z,.95,.9+R()*.3,.95)}}
  /* Obergeschosse */
  const balk=l.balk,bf=1+(fl>1&&R()<.4?1:0),m0=(breit-1)/2,zuAn=.08+R()*.3,dach_=fl>1&&R()<.55,sims_=R()<.7;l.bf=bf;l.sims=[];
  for(let f=0;f<fl;f++){const klein=dach_&&f===fl-1;for(let j=0;j<breit;j++){const x=(j-m0)*bay,auf=balk&&f+1===bf&&(breit<4?Math.abs(j-m0)<.6:Math.abs(j-m0)<1.1),y=gh+f*sh+(auf?.06:klein?bruest+.35:bruest),sx=Math.min(1,(bay-.1)/1.86)*fw,sy=Math.min(klein?.66:fh,(gh+(f+1)*sh-y-.3)/1.6,(h-y-.34)/1.6),p=P(x,y,0);
    if(auf){const bs=Math.min(.95,(bay-.1)/2.4),hs=Math.min(1,(Math.min(gh+(f+1)*sh,h-.1)-y-.16)/2.41);stell(bkH,'balkontuer',p[0],p[1],p[2],l.a,bs,hs,1,ton0);fernF(p[0],p[1],p[2],l.a,sx,hs*1.4);continue}
    const zu=R()<zuAn;fenster(p[0],p[1],p[2],l.a,zu,zu?sx*1.15:sx,sy);
    wurf(F,x+.13,y-.24,(zu?.66:.95)*sx,1.6*sy+.12,'#c4bcbb');wurf(F,x+.06,y-.5,.68*sx,.46,'#ffffff','#b6adac');
    if(!zu)l.sims.push([x,y,sx]);
    if(sims_)sims.push({p:P(x,y-.11,.1),r:l.a,s:[1.25*sx,.09,.16],c:rahmenFarbe})}}
  if(balk){const y=gh+(bf-1)*sh,bw=breit<3?w-.7:breit<4?2.6:Math.min(w-.7,bay*(breit%2?3:2)),x=breit%2||breit>=4?0:bay/2,bx=breit<4&&!(breit%2)?0:x;S_((i>>1)%2?'balkonA':'balkonB',bx,y+.02,0,Math.min(bw,w-.4)/2.4,1,1);l.balkon=[bx,y,Math.min(bw,w-.4)];wurf(F,bx+.16,y-1.05,Math.min(bw,w-.5)/2,1.07,'#ffffff','#988e92')}
  /* Seitenwände, wo sie frei stehen, und die Rückseite */
  for(const[n,q]of[[0,-1],[1,1]])if(l.open?.[n])for(let f=0;f<fl;f++)for(const z of[-t*.28,-t*.72]){const p=P(q*w/2,gh+f*sh+.72,z);fenster(p[0],p[1],p[2],l.a+q*Math.PI/2,R()<.3,.8,.95)}
  for(let f=0;f<fl;f++)for(let j=f%2;j<breit;j+=2){const p=P((j-m0)*bay,gh+f*sh+.72,-t);fernF(p[0],p[1],p[2],l.a+Math.PI,1,1);bkH.add([{g:fernG,s:'',stoff:fm}],lage(p[0],p[1],p[2],l.a+Math.PI),ton0)}
  /* Erdgeschoss: belebte Häuser mit Glasbögen oder Ladenfronten und Markise, sonst Wand mit Tür und Fenstern */
  if(l.lebt){const n=Math.max(1,Math.round((w-.3)/2.9)),eb=(w-.3)/n,sx=Math.min(1.12,eb/3),bogig=(ni++)%5<3,laden=['ladenB','ladenC','ladenU'][(i+c)%3],
     farbe=['creme','blau','creme','creme','blau','rot','creme','gruen'][(ni*3+c)%8],tuchAn=l.cafe||R()<.6;l.bogig=bogig;l.tuch=tuchAn;l.nb=n;l.eb=eb;
   for(let j=0;j<n;j++){const x=(j-(n-1)/2)*eb;
    S_(bogig?'bogen':laden,x,.04,bogig?.02:.05,sx,bogig?1.04:tuchAn?.9:1.08,1); // unter der Markise niedriger, sonst ragt das Holz durchs Tuch
    if(tuchAn){const q=P(x,2.68,bogig?.6:.28),k=Math.min(1.02,eb/3.02),tz=l.cafe?.45:.85; /* vor den Lokalen stehen Schirme: kurz, damit sich die Tücher nicht durchdringen */stell(bkH,'markise_'+farbe,q[0],q[1],q[2],l.a,k,1,tz);}
    else if(j===0&&!bogig){const p=P(x-eb/2+.02,2.5,.02);stell(bkH,'wandlampe',p[0],p[1],p[2],l.a)}}
   for(const q of[-1,1])if(R()<.45){const p=P(q*(w/2-.3),.1,.9);topf(p[0],p[1],p[2],.8+R()*.25)}}
  else{const n=Math.max(2,Math.floor((w-.3)/2.3)),eb=(w-.4)/n,tj=R()*n|0;for(let j=0;j<n;j++){const x=(j-(n-1)/2)*eb;
     if(j===tj){const natur=(i+c)%3===0;S_(natur?'tuerN':'tuer',x,.02,.02,.9,1.06,.8);sims.push({p:P(x,0,.3),r:l.a,s:[1.7,.13,.3],c:'#cbb89c'});l.tuerX=x;const q=P(x+(x>0?-1:1)*1.05,.1,.45);if(R()<.6)topf(q[0],q[1],q[2],.8);
       if(R()<.45){const lp=P(x+(x>0?1:-1)*.98,2.0,.02);stell(bkH,'wandlampe',lp[0],lp[1],lp[2],l.a)}}
     else if(R()<.8){const sx=Math.min(.82,(eb-.2)/1.86),p=P(x,1.12,.02);fenster(p[0],p[1],p[2],l.a,R()<.55,sx,1);sims.push({p:P(x,1.0,.13),r:l.a,s:[1.25*sx,.1,.2],c:rahmenFarbe})}}}
 }
 yield;
 /* ---------- Körper, Sockel, Gesimse: je ein instanziertes Netz pro Viertel ---------- */
 const einheit=new T.BoxGeometry(1,1,1).translate(0,.5,-.5);
 const bloecke=(list,mat,wirft)=>{for(const c of K.cells(list.map(q=>({...q,x:q.p[0],z:q.p[2]})),4000)){const I=new T.InstancedMesh(einheit,mat,c.length),C=new T.Color();c.forEach((q,n)=>{O.position.set(...q.p);O.rotation.set(0,q.r,0);O.scale.set(...q.s);O.updateMatrix();I.setMatrixAt(n,O.matrix);I.setColorAt(n,C.set(q.c))});
   I.name='h:block';I.userData.alle=c.map((q,n)=>{const e=new T.Matrix4();I.getMatrixAt(n,e);return e.elements.slice()});I.castShadow=wirft;I.receiveShadow=true;S.add(I);I.computeBoundingSphere();const q=I.boundingSphere;K.watch(I,q.center.x,q.center.z,q.radius,3000)}};
 const fest=(b,mat,wirft,max=3000)=>{if(!b.p.length)return;const g=geo(b),m=new T.Mesh(g,mat),q=g.boundingSphere;m.name='h:fest';m.castShadow=wirft;m.receiveShadow=true;S.add(m);K.watch(m,q.center.x,q.center.z,q.radius,max);return m};
 yield;
 /* ================= Bordstein, Deckplatten, Poller ================= */
 const c0=quarter[0],imViertel=(r,c,i)=>{let d=i*r.STEP;if(r.closed&&d>r.LEN/2)d-=r.LEN;return d>=c.a&&d<=c.b?d:null};
 /* Rinne und heller Bordstein mit Fugen als ein Band */
 for(const c of quarter)for(const s of[-1,1]){const rows=[[3.975,.018,-.1],[4.08,.018,-.06],[4.085,-.02,0],[4.1,.17,.2],[4.13,.175,.22],[4.46,.175,.33],[4.485,.11,.36]].map(([a,y,u])=>[s*a,y,u]);K.strip(s>0?rows:rows.reverse(),M.kante,2,{keep:i=>{const d=imViertel(c.r,c,i);return d!==null&&!mouth(c.r,d,s,21.5)},max:700,sink:0},c.r);}
 {const rows=[[12.34,.82,0],[12.34,.99,.2],[13.14,.99,.6],[13.14,.82,.8]];K.strip(rows,M.deck,2,{keep:i=>imViertel(c0.r,c0,i)!==null,max:1200,sink:0,shadow:true},c0.r)}
 yield;
 /* ================= Kai: Absatz unter der Promenade, darunter die Mauer ins Wasser (HA-023) ================= */
 const kaiAb=c0.a+252,kaiO=17.4;
 K.strip([[13,-1.1,0],[kaiO,-1.1,2.2]],M.deck,2,{keep:i=>{const d=imViertel(c0.r,c0,i);return d!==null&&d>kaiAb},max:1200,sink:0},c0.r);
 {const r=c0.r;let n=0;for(let d=kaiAb;d<c0.b+6;d+=6,n++){const art=n%9===4?'kaiL':n%17===8?'kaiT':'kai',o=kaiO+(art==='kaiT'?1.15:0),p=off(r,d,o),q=off(r,d+6,o),dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz),oben=(p.y+q.y)/2-1.1,unten=-.9;
   const a=off(r,d+3,o),b=off(r,d+3,o+1),ry=Math.atan2(b.x-a.x,b.z-a.z);stell(bkM,art,(p.x+q.x)/2,unten,(p.z+q.z)/2,ry,L/6+.015,(oben-unten)/3,1)}
  n=0;for(let d=c0.a+40;d<c0.b-10;d+=7.5,n++){const p=off(r,d,12.74);stell(bkM,'poller',p.x,p.y+.98,p.z,0,1,1,1);
   if(d>kaiAb&&n%2){const q=off(r,d+3.7,kaiO-.45),a=off(r,d+3.7,kaiO+1);stell(bkM,'pollerS',q.x,q.y-1.1,q.z,Math.atan2(a.x-q.x,a.z-q.z),1.1,1.1,1.1)}}}
 yield;
 /* ================= Möbel, Beete, Palmen ================= */
 K.strip([[6.9,7.5],[9.4,9.8],[11.9,12.3]].map(([a,b])=>[[a,.128,0],[b,.128,(b-a)/2]]),M.bord,2,{keep:i=>{const d=imViertel(c0.r,c0,i);return d!==null&&!mouth(c0.r,d,1,21.5)},max:1200,sink:0},c0.r);
 const inseln=[],cafes=[];
 const hochbeet=(x,y,z,r,k=1)=>stell(bkM,'beetR',x,y,z,r,k,k,k);
 const insel=(x,y,z,k=1)=>{stell(bkM,'beetRund',x,y,z,R()*6,.6*k,.85,.6*k);inseln.push({x,y,z,k})};
 const sitzgruppe=(x,y,z,r,gelb)=>{const s=Math.sin(r),co=Math.cos(r);stell(bkM,['tisch2','tisch4','tischG'][(Math.abs(x+z)|0)%3],x,y,z,r);stell(bkM,gelb?'schirmG':'schirmC',x+.15*co,y,z-.15*s,r,.95,.95,.95);cafes.push({x,y,z,r})};
 /* Gehwege: Bordseite und Hausseite alle paar Meter etwas, die Mitte bleibt für die Fußgänger */
 const lampen=K.lampen,beiLampe=(p,r)=>lampen.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
 for(const c of quarter)for(const s of[-1,1]){const r=c.r,sea=c.sea&&s>0;let n=0;if(sea)continue; // die Promenade wird unten in Gruppen gesetzt
  for(let d=c.a+8;d<c.b-6;d+=8,n++){if(mouth(r,d,s,24))continue;const t=on(r,()=>dirAt(d,new T.Vector3())),a=Math.atan2(-t.x*s,-t.z*s),rl=a+Math.PI/2,platz=c.sea&&Math.abs(d-square.d)<square.half+3;if(platz)continue;
   const P2=(dd,o)=>off(r,d+dd,s*o),k=P2(0,6.1);if(!beiLampe(k,2.6))n%3===0?insel(k.x,k.y+.12,k.z,.95):n%3===1&&hochbeet(k.x,k.y+.12,k.z,rl,.72);
   const q=P2(4,walk-.6);if(!(n%2)){topf(q.x,q.y+.12,q.z,1.1);if(n%6===2){const f=P2(4.95,walk-.55);topf(f.x,f.y+.12,f.z,.7)}}}}
 /* Promenade: Palmen in lockerer Folge vor der Mauer, dazwischen Abschnitte mit eigener Nutzung und freie Stellen. Die Gehmitte bleibt frei.
    Was Formen aus hafen2 braucht (Fischer, Räder, Eisstand, Papierkörbe), stellt bau2 an die hier gemerkten Orte */
 const zonen=[],FOLGE=['sitz','fischer','cafe','frei','eis','blumen','rad','sitz','frei','cafe','fischer','frei'];
 for(const c of quarter)if(c.sea){const r=c.r;let n=0;const O2=(d,o)=>off(r,d,o),
   laengs=d=>{const t=on(r,()=>dirAt(d,new T.Vector3()));return Math.atan2(-t.z,t.x)}; // Möbel stehen längs der Straße, die Bank schaut aufs Wasser
  const gruppe=(m,liste)=>{for(const[dd,o,k]of liste){const f=O2(m+dd,o);topf(f.x,f.y+.12,f.z,k)}};
  for(let d=c.a+7;d<c.b-6;d+=9.2,n++){if(mouth(r,d,1,22))continue;
   const dd=d+(rp()-.5)*2.8,o=10.65+rp()*.55,k=.8+rp()*.4;R(); // R(): der Bauzufall läuft für den Marktplatz weiter wie zuvor
   if(n%11!==7)palmeSetzen(O2(dd,o),k,.76+rp()*.5);
   if(n%7===2&&stufe>=2){const q=O2(dd+1.7+rp()*.6,o+.55);palmeSetzen(q,k*.74,.68+rp()*.18,(rp()-.5)*.26,(rp()<.5?-1:1)*(.09+rp()*.06))}
   const m=d+4.6;if(mouth(r,m,1,22))continue;const art=FOLGE[(n+5)%FOLGE.length];zonen.push({r,m,art,a:laengs(m),n});
   if(art==='sitz'){const q=O2(m,11.5);stell(bkM,'bank',q.x,q.y+.12,q.z,laengs(m),1.15,1.15,1.15);gruppe(m,[[-1.75,12.1,1],[-2.35,11.8,.72]]);
    if(n%2){const p=O2(m+2.9,11.5);stell(bkM,'bank',p.x,p.y+.12,p.z,laengs(m+2.9),1.15,1.15,1.15)}}
   else if(art==='blumen'){const q=O2(m,11.6),rl=laengs(m);hochbeet(q.x,q.y+.12,q.z,rl,1.05);gruppe(m,[[-1.7,11.8,1.05],[-2.25,12.15,.7],[1.75,11.95,.85]])}
   else if(art==='cafe')for(const[v,oo,g]of[[-1.7,11.05,true],[1.6,11.35,n%2===0]]){const q=O2(m+v,oo);sitzgruppe(q.x,q.y+.12,q.z,laengs(m),g)}
   /* an der Bordseite nur ab und zu: Bank mit Blick zur Straße oder ein bepflanzter Kübel */
   if(n%5===1){const v=d+2.4,q=O2(v,6.2);if(!mouth(r,v,1,22)&&!beiLampe(q,2.4)){if(n%10===1)stell(bkM,'bank',q.x,q.y+.12,q.z,laengs(v)+Math.PI,1.1,1.1,1.1);else hochbeet(q.x,q.y+.12,q.z,laengs(v),.7)}}}}
 /* Marktplatz: Bauminseln, Beete, Bänke und Schirme im Raster mit Versatz, frei bleiben Brunnen und Stände */
 /* Das Dreirad braucht Platz: die erste Stelle am Rand ohne Schirm, Tisch oder Insel, das Raster lässt sie frei */
 const dreiradOrt=(()=>{const Q=square,belegt=[...K.shades,...K.tables,...inseln,...cafes];for(let v=8.5;v<Q.deep-6;v+=2.5)for(const u of[-Q.half+3,Q.half-3,-Q.half+7,Q.half-7]){const p=Q.at(u,v);if(Math.hypot(u,v-34)>10&&!(Math.abs(u)>Q.half-5&&v<12&&u>0)&&![[-15,19],[-15,51],[15,19],[15,51],[-15,26],[15,44],[-15,35],[-15,41],[15,31],[Q.half-7,30]].some(([a,b])=>Math.hypot(u-a,v-b)<4)&&!belegt.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<3.6))return[u,v]}return null})();
 {const Q=square,y=Q.y+.1;let n=0;for(let v=8;v<Q.deep-3;v+=8.6)for(let u=-Q.half+4+((n++)%2)*3.5;u<=Q.half-4;u+=8.4){const uu=u+(R()-.5)*1.6,vv=v+(R()-.5)*1.5;
   if(Math.hypot(uu,vv-34)<8||[[-15,19],[-15,51],[15,19],[15,51],[-15,26],[15,44],[-15,35],[-15,41],[15,31],[Q.half-7,30]].some(([a,b])=>Math.hypot(uu-a,vv-b)<3.6)||dreiradOrt&&Math.hypot(uu-dreiradOrt[0],vv-dreiradOrt[1])<3.8)continue;const p=Q.at(uu,vv),k=R();
   if(k<.36)insel(p.x,y,p.z,1.25+R()*.3);else if(k<.52)hochbeet(p.x,y,p.z,Q.a+(R()<.5?0:Math.PI/2),1.1);else if(k<.8){sitzgruppe(p.x,y,p.z,R()*6);stell(bkM,'tisch2',p.x+2.1,y,p.z+1.2,R()*6)}else if(k<.9)stell(bkM,'bank',p.x,y,p.z,Q.a+(R()<.5?0:Math.PI),1.1,1.1,1.1);else{topf(p.x,y,p.z,1.2);topf(p.x+.9,y,p.z+.3,.9)}}}
 yield;
 /* Was die alte Stadt an diesen Stellen hatte */
 const zurStrasse=q=>{let best=null,e=1e9;for(const c of quarter)for(let d=c.a;d<=c.b;d+=2){const p=off(c.r,d,0),x=(p.x-q.x)**2+(p.z-q.z)**2;if(x<e){e=x;best=p}}return Math.atan2(best.x-q.x,best.z-q.z)};
 for(const q of lampen)stell(bkM,'laterne',q.x,q.y,q.z,zurStrasse(q),.85,.95,.85);
 {let n=0;for(const q of K.tables){stell(bkM,['tisch2','tisch4','tischG','tisch2'][n++%4],q.x,q.y,q.z,q.r);cafes.push(q)}}
 {let n=0;for(const q of K.shades){const g=ground(q.x,q.z);if(q.y-g>3.5&&q.y>7)continue;if(q.strand&&g<.5)continue;const k=q.strand?.95:.82;stell(bkM,q.strand?(n%2?'schirmG':'schirmC'):(n%5===4?'schirmZu':'schirmC'),q.x,q.y,q.z,q.r,k,q.strand?.95:1,k);n++}}
 for(const q of K.bench)stell(bkM,'bank',q.x,q.y,q.z,q.r,1.1,1.1,1.1);
 for(const q of K.pots)topf(q.x,q.y,q.z,.85);
 for(const q of K.baeume)if(q.art==='leaf'&&Math.hypot(q.x-square.at(0,30).x,q.z-square.at(0,30).z)>34)insel(q.x,q.y+.12,q.z,1);
 yield;
 /* ================= Gegenufer: kleine Häusergruppen am Wasser, Baumreihen und dahinter ein flacher Höhenzug ================= */
 const ufer_=[];
 {const r=c0.r,fr=(x,z)=>ground(x,z)>.3&&!K.roads.some(q=>q.P.some((v,i)=>!(i%4)&&(v.x-x)**2+(v.z-z)**2<900)),
    ufer=d=>{for(let o=75;o<420;o+=5){const p=off(r,d,o);if(ground(p.x,p.z)>.3)return o}return 0};
  const karten=Gem.karten('zweige'),hain=(()=>{const b=netz(),k=karten.find(q=>q.name==='stone-pine'),q=wuerfel(57);for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*1.6*(i%3),z=Math.sin(a)*1.6*(i%3);zweig(b,k,[x,.3+q()*1.2,z],[(q()-.5)*.5,1,(q()-.5)*.5],3+q()*1.6,i*1.1,[0,1.4,0])}return Schar('hain',[{bis:1400,teile:[[geo(b),M.laub]]}])})(),
   hainBlau=Schar('hainBlau',[{bis:1400,teile:hain.stufen[0].teile.map(([g])=>{const g2=g.clone(),c=g2.attributes.color;for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*.9,c.getY(i)*1.12,c.getZ(i)*1.75);return[g2,M.laub]})}]);
  const h=holzAll;let n_=0;
  for(let d=c0.a+160;d<c0.b+120;d+=16){const o=ufer(Math.min(d,c0.b+40))||0;if(!o)continue;const t=on(r,()=>dirAt(Math.min(d,c0.b+40),new T.Vector3()));
   for(let j=0;j<11;j++){const p=off(r,d+R()*16,o+4+(j%6)*13+R()*16);if(fr(p.x,p.z))lege(j%6>2?hainBlau:hain,p.x,ground(p.x,p.z)-.3,p.z,R()*6,1.2+R()*1.5)}
   if(n_++%3<2)for(let j=0;j<3;j++){const p=off(r,d+j*6+R()*3,o+5+R()*16);if(!fr(p.x,p.z))continue;const y=ground(p.x,p.z),w=5+R()*4,hh=3.2+R()*3.4,a=Math.atan2(t.z,-t.x)+(R()-.5)*.3,F={x:p.x,y,z:p.z,s:Math.sin(a),c:Math.cos(a)},Z=zelle(p.x,p.z),ton=['#ffffff','#ead2bc','#d6b39c'][j];
    koerper.push({p:[p.x,y-4,p.z],r:a,s:[w,hh+4,7],c:WAND[R()*(WAND.length-1)|0]});ufer_.push({x:p.x,y,z:p.z});
    const x=w/2+.2,yf=hh,yt=hh+1.8;quad(Z.dach,F,[[-x,yf,.4],[x,yf,.4],[x,yt,-3.5],[-x,yt,-3.5]],[[0,0],[4,0],[4,2],[0,2]],ton);quad(Z.dach,F,[[x,yf,-7.4],[-x,yf,-7.4],[-x,yt,-3.5],[x,yt,-3.5]],[[0,0],[4,0],[4,2],[0,2]],ton);
    for(const q of[-1,1])quad(Z.giebel,F,[[q*w/2,hh,0],[q*w/2,hh,-7],[q*w/2,yt-.1,-3.5]],[[0,0],[1,0],[.5,1]],'#e2cfae');
    ton_=TOENE[j*2];for(let f=0;f<(hh>4.6?2:1);f++)for(let u=-w/2+1.3;u<w/2-.8;u+=2.1){const q=rahmen(F,u,.9+f*2.6,.03);bkU.add([{g:fernG,s:'',stoff:fm}],lage(q[0],q[1],q[2],a,.9,.9,1),ton_)}}}
  /* Höhenzug */
  const hz=wuerfel(8),pts=[];for(let d=c0.a+60;d<=c0.b+400;d+=36){const e=Math.min(d,c0.b),t=on(r,()=>dirAt(e,new T.Vector3())),p=off(r,e,330),ex=d-e,q={x:p.x+t.x*ex,z:p.z+t.z*ex},nx=-t.z,nz=t.x,k=Math.min(1,(d-c0.a-60)/150,(c0.b+400-d)/150),H=(16+22*hz()+9*Math.sin(d*.011))*k;
   pts.push([[-70,0],[-30,.45],[10,1],[75,.55],[150,0]].map(([o,f],i)=>{const x=q.x+nx*(o+(hz()-.5)*22),z=q.z+nz*(o+(hz()-.5)*22),g=ground(x,z);return{p:[x,Math.max(g,0)-1.5+H*f*(i===2?1:.85+hz()*.3),z],ok:fr(x,z),f}}))}
  const farbe=['#59767a','#678488','#78929a','#617d80'],zug=netz();
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<4;j++){const A=pts[i][j],B=pts[i+1][j],C=pts[i+1][j+1],D=pts[i][j+1];if(!(A.ok&&B.ok&&C.ok&&D.ok))continue;
    /* beide Seiten mit der Normalen nach oben: wo ein Stück des Hangs fehlt, stünde sonst die Rückseite als fast schwarzes Dreieck darin */
    const u_=[0,1,2].map(m=>C.p[m]-A.p[m]),v_=[0,1,2].map(m=>D.p[m]-B.p[m]),nx=u_[1]*v_[2]-u_[2]*v_[1],ny=u_[2]*v_[0]-u_[0]*v_[2],nz=u_[0]*v_[1]-u_[1]*v_[0],l_=Math.hypot(nx,ny,nz)*(ny<0?-1:1)||1,nrm=()=>[nx/l_,ny/l_,nz/l_],uv=[[0,0],[1,0],[1,1],[0,1]];
    flaeche(zug,[A.p,B.p,C.p,D.p],uv,farbe[(i*3+j)%4],nrm);flaeche(zug,[D.p,C.p,B.p,A.p],uv,farbe[(i*3+j)%4],nrm);
    for(let k=0;k<6;k++){const u=hz(),v=hz(),p=[0,1,2].map(m=>(A.p[m]*(1-u)+B.p[m]*u)*(1-v)+(D.p[m]*(1-u)+C.p[m]*u)*v);lege(hainBlau,p[0],p[1]-1,p[2],hz()*6,1.3+hz()*1.3)}}
  const zugStoff=M.holz.clone();zugStoff.side=T.FrontSide;zugStoff.name='zug';fest(zug,zugStoff,false,2600)}
 yield;
 /* alles Holzfarbene (Dachkanten, Höhenzug) ist ein Netz */
 for(const z of zellen.values())for(const k of['p','n','u','c'])for(const v of z.deko[k])holzAll[k].push(v);
 fest(holzAll,M.holz,false,2600);
 if(stufe>=2){const m=fest(schatten,new T.MeshBasicMaterial({name:'wurf',vertexColors:true,blending:T.MultiplyBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),false,170);if(m)m.receiveShadow=false}
 bloecke([...koerper,...stein],M.putz,true);bloecke(sims,M.putz,false);
 for(const z of zellen.values()){fest(z.dach,M.ziegel,true);fest(z.giebel,M.giebel,false)}
 yield;
 for(const b of[bkH,bkF,bkU]){b.fertig();yield}
 baueScharen();
 P_={haeuser,inseln,cafes,zonen,palmOrte,M,kaiAb,kaiO,waehle,dreiradOrt,ufer:ufer_}};
/* ================= Zweiter Teil (hafen2): Bäume, Blumen, Beiwerk, Boote, Mole. Lädt erst, wenn die Stadt steht ================= */
const bau2=function*(G2,G,Gem){const{T,off,on,dirAt,mouth,quarter,square,ground}=K,R=wuerfel(52911),{haeuser,inseln,cafes,zonen,palmOrte,M,kaiAb,kaiO,waehle,dreiradOrt}=P_;neuT={};
 const vc={vertexColors:true},st=(n,o={})=>Object.assign(G2.stoff(n,{...vc,...o}),{name:n});
 const N={oliv:st('olivrinde'),plat:st('platrinde'),platlaub:st('platlaub',{alphaTest:.45}),zyp:st('zypresse',{alphaTest:.4,color:0xc8d8c0}),agave:st('agave'),boot:st('boot'),zeug:st('hafenzeug',{alphaTest:.45}),markt:st('markt',{alphaTest:.45}),brunnen:st('brunnen'),
  auto:st('fahrzeug'),tier:st('tiere'),steg:st('steg'),fels:st('fels'),turm:st('turm'),kletter:st('kletter',{alphaTest:.45}),decal:st('decal',{alphaTest:.45,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})};
 for(const[n,b]of[['tier',80],['agave',120],['zeug',140],['markt',150],['auto',140],['steg',190]])N[n].userData.bis=b;
 
 /* Boote schaukeln im Shader, jedes nach seinem Liegeplatz (ton.x) */
 {const m=N.boot,alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.userData.ton=1;m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);s.uniforms.uhr=K.clock;s.vertexShader='uniform float uhr;attribute vec3 ton;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=sin(uhr*1.1+ton.x*6.283)*.07;')};m.customProgramCacheKey=()=>key()+'|boot'}
 const w2=s=>/ha030/.test(s)?N.oliv:/ha034_leaves/.test(s)?N.platlaub:/ha034_plane/.test(s)?N.oliv:/ha035_cypress/.test(s)?N.zyp:/ha037/.test(s)?N.agave:/ha060/.test(s)?N.boot:/ha061/.test(s)?N.zeug:/ha053/.test(s)?N.markt:/ha054/.test(s)?N.brunnen:/ha055/.test(s)?N.auto:/ha063/.test(s)?N.tier:/ha018/.test(s)?N.steg:/ha024/.test(s)?N.fels:/ha062_light/.test(s)?N.turm:waehle(s);
 const bkH=Backer(M,w2,{zelle:190,bis:195}),bkM=bkH,bkB=bkH,bkBaum=bkH,
  bkBoot=Backer(M,w2,{zelle:400,bis:330}),bkBootF=Backer(M,w2,{zelle:400,von:330,bis:1600}),bkFern=Backer(M,w2,{zelle:1600,bis:2400});
 const lage=(x,y,z,r=0,sx=1,sy=sx,sz=sx)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.set(sx,sy,sz);O.updateMatrix();return O.matrix};
 const stell=(bk,name,x,y,z,r=0,sx=1,sy=sx,sz=sx,ton=null,lod=0)=>bk.add(teile(G2,name,lod),lage(x,y,z,r,sx,sy,sz),ton);
 const karte=(b,q,uv,nrm)=>flaeche(b,q,uv,'#ffffff',nrm&&(()=>nrm));
 yield;
 /* ---------- Bäume ---------- */
 const olivKarte=Gem.karten('zweige').find(q=>q.name==='olive'),olive=[1,2].map(nr=>{const b=netz(),r=wuerfel(nr*7),a=G2.anker['olive'+nr]||[],[u0,v0,u1,v1]=olivKarte.uv;
   for(const[x,y,z,dx,dy,dz]of a){for(let j=0;j<2;j++){const d=[dx+(r()-.5)*.9,dy+.35+(r()-.5)*.8,dz+(r()-.5)*.9],h=Math.round(205+50*r()).toString(16);zweig(b,olivKarte,[x,y,z],d,.8+r()*.45,r()*6,[0,2.4,0],'#'+h+h+h)}}
   return[...teile(G2,'olive'+nr),...(b.p.length?[{g:geo(b),s:'',stoff:M.oliv}]:[])]});M.oliv.userData.wirft=1;
 let no=0;for(const q of inseln){const gross=q.k>1.2;
  if(gross&&no%2){stell(bkBaum,'platane'+(1+no%2),q.x,q.y+.3,q.z,R()*6,.72+R()*.14)}else{let k=(gross?.95:.6)*(.92+R()*.16),a_=R()*6;for(let v=0;v<14&&!bkBaum.add(olive[no%2],lage(q.x,q.y+.35,q.z,a_,k),null);v++){a_+=.79;if(v>=8&&v%2)k*=.88}} // passt die Krone nicht neben die Straße, drehen, dann kleiner
  no++}
 {const Q=square,y=Q.y+.1;for(const[u,v,k]of[[-Q.half+1.5,Q.deep-4,1],[-Q.half+3.4,Q.deep-3,.8],[Q.half-1.5,Q.deep-4,.9],[Q.half-3.6,Q.deep-2.6,1.05],[-Q.half+1.5,12,.7],[Q.half-1.5,12,.75]]){const p=Q.at(u,v);stell(bkBaum,'zypresse'+(k>.85?2:1),p.x,y,p.z,R()*6,k*.85)}
  for(const[u,v]of[[-24,30],[24,30],[-9,56],[9,56]]){if(Math.abs(u)>Q.half-2||v>Q.deep-2)continue;const p=Q.at(u,v);stell(bkBaum,'platane'+(u<0?1:2),p.x,y,p.z,R()*6,.95);stell(bkB,'gitter',p.x,y+.02,p.z,0,1)}}
 yield;
 /* ---------- Häuser: Blumen, Bougainvillea, Kletterpflanzen, Gauben, Kleinigkeiten ---------- */
 const bougi=n=>teile(G2,n).map(t=>({...t,stoff:/ge001/.test(t.s)?M.bluete:M.borke})),bkP=bkH,RB=wuerfel(3307);
 /* Blüten wolkig in Magenta, Violett und Korallrot, hellere und dunklere Ballen: sonst ein einfarbiger Lappen. Das Netz liegt in Weltkoordinaten */
 {const m=M.bluete,alt_=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=(s,r)=>{alt_.call(m,s,r);
  s.vertexShader='varying vec3 vBw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBw=position;');
  s.fragmentShader='varying vec3 vBw;\n'+s.fragmentShader.replace('totalEmissiveRadiance=diffuseColor.rgb*.22;',`if(diffuseColor.r>diffuseColor.g*2.){float a=sin(vBw.x*.9+vBw.y*1.7)*sin(vBw.z*1.1-vBw.y*.8),b=sin(vBw.x*2.9-vBw.y*2.3+vBw.z*2.6);
   diffuseColor.rgb*=mix(vec3(1.),a>0.?vec3(.66,.8,1.45):vec3(1.12,2.6,.6),min(1.,abs(a)*1.3))*(.9+.28*b);}
  totalEmissiveRadiance=diffuseColor.rgb*.2;`)};m.customProgramCacheKey=()=>key()+'|wolke'}
 const kk=G2.karten('kletter'),kletterB=new Map();
 let nl=0,nb=0,letzt_=-9;
 for(const l of haeuser){const{F,w,t,h,i,sh,fl}=l,P=(x,y,z)=>rahmen(F,x,y,z),at_=(bk,name,x,y,z,sx=1,sy=sx,sz=sx,dreh=0)=>{const p=P(x,y,z);stell(bk,name,p[0],p[1],p[2],l.a+dreh,sx,sy,sz)};
  /* Blumenkästen: auf dem Balkongeländer und unter Fenstern */
  const kasten_=['kastenR','kastenP','kastenW','kastenR'][(i*3+l.c)%4];
  if(l.balkon){const[x,y,bw]=l.balkon;for(const q of bw>2.1?[-1,1]:[1])at_(bkB,kasten_,x+q*bw*.24,y+.84,.9,.8)}
  if(i%3===0)for(const[x,y,sx]of l.sims)if(R()<.6)at_(bkB,kasten_,x,y-.2,.12,sx*.95,.9,.8);
  /* Bougainvillea: an manchen Häusern, vom Boden aufsteigend und oben breit über Tür oder Balkon auslaufend, jede etwas anders */
  const frei=x=>{const p=P(x,0,.3);return!inseln.some(q=>Math.hypot(q.x-p[0],q.z-p[2])<6.5)}; // auch im Blick getrennt von den Olivenkronen (Inseln stehen rund 4 m vor der Wand)
  const seite=nb%2?-1:1,m=frei(seite*(w/2-.55))?seite:frei(-seite*(w/2-.55))?-seite:0;
  if(i-letzt_>=(l.lebt?3:5)&&m){letzt_=i;nb++;
   const ranke=(name,x,y,z,sx,sy,sz)=>{if(K.fein.detail<2&&name==='bougiBusch')return;const p=P(x,y,z);bkP.add(bougi(name),lage(p[0],p[1],p[2],l.a,sx,sy,sz),null)};
   if(l.lebt&&l.bogig&&nb%3===0&&frei((0-(l.nb-1)/2)*l.eb))ranke('bougiBogen',(0-(l.nb-1)/2)*l.eb,.02,.62,.9,.82+RB()*.18,.8);
   else{const X=m*(w/2-.5),art=nb%3,oben=Math.min(h-.5,(l.balkon?l.balkon[1]+1.1:3.6+RB()*1.9)),br=.62+RB()*.28;
    ranke('bougiBusch',X-m*RB()*.25,0,.2,.34+RB()*.16,.38+RB()*.25,.3); // dichter Fuß
    if(art===0){ /* hoch und oben weit zur Hausmitte ausgreifend */
     ranke('bougiWand',X,.02,.1,m*(.52+RB()*.18),oben/5,.6);
     const s=Math.min(br,w/6.2),sy=.42+RB()*.2;ranke('bougiBogen',X-m*1.7*s,Math.max(0,oben-3.7*sy),.13,-m*s,sy,.65);
     ranke('bougiBusch',X-m*(.5+RB()*1.1),oben-.75,.12,.5+RB()*.2,.36+RB()*.15,.35)}
    else if(art===1){ /* schlanker Stamm, oben eine lockere Wolke */
     ranke('bougiWand',X,.02,.1,m*(.48+RB()*.14),oben*.82/5,.55);
     ranke('bougiBusch',X-m*(.45+RB()*.4),oben-1.15,.12,.72+RB()*.25,.6+RB()*.2,.45);ranke('bougiBusch',X-m*(1.25+RB()*.5),oben-.55,.1,.45,.34,.3)}
    else{ /* niedrig und buschig */ranke('bougiWand',X,.02,.1,m*(.7+RB()*.2),Math.min(oben,3.4)*(.8+RB()*.2)/5,.75);ranke('bougiBusch',X-m*(.6+RB()*.6),1.7+RB()*.6,.1,.42,.4,.35)}}}
  else if(!l.lebt&&i%7===2&&kk.length){const k=kk[(i>>1)%Math.min(3,kk.length)],[u0,v0,u1,v1]=k.uv,x=(i%2?1:-1)*(w/2-.55),hh=Math.min(h-.7,3.6+R()*2),bb=.95;let b=kletterB.get(0);if(!b)kletterB.set(0,b=netz());
   karte(b,[P(x-bb/2,.05,.1),P(x+bb/2,.05,.1),P(x+bb/2,hh,.1),P(x-bb/2,hh,.1)],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[F.s,0,F.c])}
  /* Gauben auf wenigen Dächern */
  if(i%9===4&&w>4.4&&fl>1){const e=.55,z=-1.15,y=h-.04+(l.rh+.04)*(e-z)/(t/2+e);at_(bkH,'gaube',(i%2?.18:-.18)*w,y-.15,z,.72)}
  /* Wäsche, Eckquader, Hausnummer, Lüfter */
  if(!l.balk&&i%11===3&&l.sims.length){const[x,y]=l.sims[0];at_(bkB,'leine',x,y-.95,.02)}
  if(!l.lebt&&i%4===1)for(const q of[-1,1])for(let f=0;f*3.18<h-3.3;f++)at_(bkH,'quader',q*(w/2),.55+f*3.18,.0,q,1,1);
  if(l.tuerX!==undefined&&i%2)at_(bkB,'hausnr',l.tuerX+.78,1.75,.02);
  if(l.open?.[1]&&i%2)at_(bkB,'luefter',w/2,1.2,-t*.5,1,1,1,Math.PI/2);
  /* Lichterkette flach an der Fassade über der Markise, nicht frei vor den Schirmen */
  if(l.cafe&&l.lebt){const name=w>7?'lichter10':'lichter6',voll=w>7?10:6;at_(bkH,name,0,3.86,.16,(w-.5)/voll,.3,1)}
  /* Zitrus und Töpfe am Eingang, Rad oder Roller an der Wand */
  if(l.lebt&&i%5===1)at_(bkM,i%2?'zitrone':'orange',-w/2+.5,.1,1.15,.82);
  if(!l.lebt&&i%5===3){const x=(l.tuerX||0)>0?-w*.27:w*.27;at_(bkM,i%2?'rad':'roller',x,.12,.62,1,1,1,Math.PI/2)}
  if(!l.lebt&&i%13===6)at_(bkB,i%2?'katzeS':'katzeL',(l.tuerX||0)+.5,.13,.42)
  if(++nl%40===0)yield}
 for(const b of kletterB.values()){const g=geo(b),m=new T.Mesh(g,N.kletter);m.name='h:kletter';m.receiveShadow=true;K.S.add(m);K.watch(m,g.boundingSphere.center.x,g.boundingSphere.center.z,g.boundingSphere.radius,160)}
 yield;
 /* ---------- Cafés: Tafel, Kübelhecke, Heizpilz, Servierwagen ---------- */
 {let n=0,z_=[];for(const q of cafes){if(z_.some(p=>Math.abs(p.x-q.x)+Math.abs(p.z-q.z)<6))continue;z_.push(q);const s=Math.sin(q.r),c=Math.cos(q.r),P=(x,z)=>[q.x+x*c+z*s,q.z-x*s+z*c],art=['tafel','hecke','tafel','heizer','wagen','tafel'][n++%6],p=art==='hecke'?P(2.1,0):P(1.45,.7);stell(bkB,art,p[0],q.y,p[1],q.r+(art==='hecke'?Math.PI/2:0),art==='hecke'?.9:1)}}
 /* ---------- Marktplatz: Brunnen, zwei Stände, Räder, Wasserzapfstelle; Poller zur Straße ---------- */
 {const Q=square,y=Q.y+.1,an_=(name,u,v,r,k=1,bk=bkM)=>{const p=Q.at(u,v);stell(bk,name,p.x,y,p.z,Q.a+r,k)};
  /* in der Mitte steht schon der Brunnen der Stadt: HA-054 als zweiter am Rand, Wasser dazu */
  an_('brunnen',Q.half-7,30,0,.8);{const p=Q.at(Q.half-7,30),w=new T.Mesh(new T.CircleGeometry(1.35,28).rotateX(-Math.PI/2),K.std(0x5fa9b8,{roughness:.1}));w.name='h:wasser';w.position.set(p.x,y+.36,p.z);K.S.add(w);K.watch(w,p.x,p.z,2,200)}
  an_('standB',-15,35,Math.PI/2,1);an_('standO',-15,41,Math.PI/2,1);an_('standO',15,31,-Math.PI/2,1);
  an_('radstand',Math.min(16,Q.half-3),9,0);an_('rad',Math.min(16,Q.half-3)-.45,9,0);an_('rad',Math.min(16,Q.half-3)+.45,9,.06);an_('zapf',-6,27,0);if(dreiradOrt)an_('dreirad',...dreiradOrt,Math.PI/2+.2);an_('roller',11,11,1.2);an_('eimer',5.5,29,0,1,bkB);an_('eimer',-5.5,40,0,1,bkB);an_('katzeS',Q.half-5.2,29.2,2.2,1,bkB);an_('moewe',Q.half-8.6,30.6,.5,1,bkB);
  const rg=quarter[0].r;for(let u=-Q.half+2;u<=Q.half-2;u+=6.5){if(mouth(rg,square.d+u,-1,22))continue;const p=off(rg,square.d+u,-5.4);stell(bkB,'pfosten',p.x,y,p.z)}}
 yield;
 /* ---------- Decals: Kranz unter den Palmen, Schachtdeckel ---------- */
 const dec=netz(),feld=(x,y,z,g,u0,v0,r=0)=>{const s=Math.sin(r)*g/2,c=Math.cos(r)*g/2;karte(dec,[[x-c+s,y,z+s+c],[x+c+s,y,z-s+c],[x+c-s,y,z-s-c],[x-c-s,y,z+s-c]],[[u0,v0+.5],[u0+.5,v0+.5],[u0+.5,v0],[u0,v0]],[0,1,0])};
 for(const p of palmOrte)feld(p.x,p.y+.135,p.z,2.1,0,0);
 {const c=quarter[0];let n=0;for(let d=c.a+17;d<c.b-8;d+=23,n++){const s=n%2?1:-1;if(mouth(c.r,d,s,22))continue;const p=off(c.r,d,s*(7.6+(n%3)*.5));feld(p.x,p.y+.14,p.z,.75,0,.5,R()*6)}}
 {const g=geo(dec),m=new T.Mesh(g,N.decal);m.name='h:decal';m.receiveShadow=true;K.S.add(m);K.watch(m,g.boundingSphere.center.x,g.boundingSphere.center.z,g.boundingSphere.radius,260)}
 yield;
 /* ---------- Promenade: Abfallkörbe, Agaven an der Mauer, Möwen auf den Pollern ---------- */
 const c0=quarter[0],r=c0.r;{const RZ=wuerfel(8123);for(const{r,m,art,a,n}of zonen){
   const setz=(name,dd,o,dreh=0,k=1,bk=bkM)=>{const p=off(r,m+dd,o);stell(bk,name,p.x,p.y+.12,p.z,a+dreh,k)};
   if(art==='sitz')setz('eimer',1.35,11.6,0,1,bkB);
   else if(art==='frei'){if(n%3===0)setz(n%2?'agave':'aloe',0,12.0,RZ()*6,.85)}
   /* Fischer: Netze zum Flicken, Kisten, Reusen und Tau an der Mauer */
   else if(art==='fischer'){setz('netze',-.5,11.45,.3,1.25);setz('kisten',.9,11.95,.1,1.1);setz('kisten',1.6,11.45,-.5,.9);setz('reuse',-1.8,11.95,.4,1.1);setz('reuse',-1.9,11.35,-.9,.95);setz('tau',.45,11.0,RZ()*6,1.2,bkB);setz('eimer',2.6,12.0,0,.6,bkB)}
   else if(art==='rad'){setz('radstand',0,11.7);for(const dd of[-.62,.02,.66])if(dd<0||RZ()<.7)setz('rad',dd,11.55,(RZ()-.5)*.1);setz('rad',1.9,11.9,.25)}
   /* Eisstand: Front zur Straße, daneben Wagen, Tafel und Papierkorb */
   else if(art==='eis'){const p=off(r,m,11.35),q=off(r,m,0);stell(bkM,n%24<12?'standO':'standB',p.x,p.y+.12,p.z,Math.atan2(q.x-p.x,q.z-p.z),.92);setz('wagen',1.9,10.9,.2);setz('tafel',-1.75,10.6,Math.PI/2+.3,1,bkB);setz('eimer',-2.3,11.8,0,1,bkB)}}
  for(let d=c0.a+40,i=0;d<c0.b-10;d+=7.5,i++)if(i%11===5){const p=off(r,d,12.74);stell(bkB,'moewe',p.x,p.y+1.48,p.z,R()*6)}}
 /* ---------- Kai und Wasser: Boote längs, Stege mit Booten, Felsen am Fuß, Hafenzeug auf dem Absatz ---------- */
 const tang=d=>on(r,()=>dirAt(d,new T.Vector3())),nach=(d,o)=>{const p=off(r,d,o),q=off(r,d,o+1);return Math.atan2(q.x-p.x,q.z-p.z)};
 const boot=(nr,x,z,r_,k=1)=>{const ph=[R(),0,0];stell(bkBoot,'boot'+nr,x,0,z,r_,k,k,k,ph);stell(bkBootF,'boot'+nr,x,0,z,r_,k,k,k,ph,1)};
 const stege=[];for(let d=c0.a+296;d<c0.b-30;d+=74)stege.push(d);
 {let n=0;for(let d=kaiAb+8;d<c0.b+10;d+=8+R()*6,n++){const t=tang(d),laengs=Math.atan2(t.x,t.z);
   for(const[o,p_]of[[19.5+R()*.8,.8],[33+R()*14,.4],[57+R()*35,.25]]){if(R()>p_)continue;const dd=d+R()*5,p=off(r,dd,o);if(ground(p.x,p.z)>-1.4||o<23&&stege.some(s=>Math.abs(s-dd)<7))continue;
    const nr=o>28?[4,5,3,5,4][n%5]:[0,2,1,3,0,2,4][n%7];boot(nr,p.x,p.z,laengs+(o>28?R()*6:(R()<.5?0:Math.PI)+(R()-.5)*.18),(nr>3?.82:.92)+R()*.12)}}}
 {const beiX=x=>{let best=c0.a,e=1e9;for(let d=kaiAb-60;d<c0.b;d+=3){const v=Math.abs(off(r,d,0).x-x);if(v<e){e=v;best=d}}return best};
  for(const[x,nr,k]of[[-22,5,.9],[14,4,.8],[152,5,.85],[190,4,.9]]){const d=beiX(x),p=off(r,d,20.3),t=tang(d);if(ground(p.x,p.z)<-1.4)boot(nr,p.x,p.z,Math.atan2(t.x,t.z),k)}}
 for(const[n,d]of stege.entries()){const ry=nach(d,kaiO);for(let j=0;j<5;j++){const p=off(r,d,kaiO+2+j*4);stell(bkM,j===4?'stegEnde':'steg',p.x,.55,p.z,ry)}
   for(const[o,v,nr]of[[24,3,0],[30,-3,2],[34,3.4,1]]){const p=off(r,d+v,o);if(ground(p.x,p.z)<-1.4)boot((nr+n)%4,p.x,p.z,ry+(o>28?Math.PI:0),.85)}}
 {let n=0;for(let d=kaiAb;d<c0.b+6;d+=4.6,n++){if(R()<.45)continue;const p=off(r,d+R()*3,kaiO+.5+R()*.9);stell(bkM,'fels'+(n*7%3),p.x,-.45,p.z,R()*6,.7+R()*.6,.6+R()*.5,.7+R()*.6)}
  /* wo der Kai beginnt, läuft das Ufer in Felsen aus */
  for(let i=0;i<16;i++){const p=off(r,kaiAb-1-R()*14,13.6+R()*6);stell(bkM,'fels'+(i%4),p.x,Math.max(ground(p.x,p.z),-.6)-.2,p.z,R()*6,.7+R()*.8)}
  n=0;for(let d=kaiAb+5;d<c0.b;d+=13,n++){const p=off(r,d,13.6+R()*2.6),y=p.y-1.1,art=['kisten','netze','tau','reuse','kisten','ring'][n%6];if(art==='ring'){const q=off(r,d,13.22);stell(bkB,art,q.x,q.y+.05,q.z,nach(d,13.22),.9)}else stell(bkB,art,p.x,y,p.z,R()*6,art==='netze'?.8:1)}
  for(let d=kaiAb+20,i=0;d<c0.b;d+=41,i++){const p=off(r,d,22+i%3*2);if(ground(p.x,p.z)<-1.4)stell(bkM,'boje',p.x,0,p.z,0,.9)}}
 yield;
 /* ---------- Mole mit Leuchtturm: Landmarke am Ende der Bucht ---------- */
 {const d=Math.min(c0.b-45,kaiAb+215),a=off(r,d,kaiO),b=off(r,d,64),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),ry=Math.atan2(dx,dz),F={x:a.x,y:0,z:a.z,s:Math.sin(ry),c:Math.cos(ry)},m=netz(),P=(x,y,z)=>rahmen(F,x,y,z);
  kasten(m,F,0,-3,L/2,5,4,L,'#ffffff');kasten(m,F,0,-3,L+1.6,8,4,6,'#ffffff');
  {const g=geo(m),o=new T.Mesh(g,M.stein);o.name='h:mole';o.castShadow=o.receiveShadow=true;K.S.add(o);K.watch(o,g.boundingSphere.center.x,g.boundingSphere.center.z,g.boundingSphere.radius,3000)}
  for(let z=1.5;z<L-2;z+=3){const q=P(-2.25,1,z);bkFern.add(teile(G,'mauer'),lage(q[0],q[1],q[2],ry+Math.PI/2),null)}
  for(let z=2;z<L+5;z+=2.6)for(const s of[-1,1]){const p=P(s*((z>L-1?4.3:2.8)+R()*.6),-.6,z+R());stell(bkH,'fels'+((z*3+s+4|0)%3),p[0],p[1],p[2],R()*6,.9+R()*.7)}
  const tp=P(0,1,L+1.8);bkFern.add(teile(G2,'turm'),lage(tp[0],tp[1],tp[2],ry+Math.PI,.95),null);
  for(const[x,z,nr]of[[1.2,9,'tau'],[1.5,16,'kisten'],[1.6,L-6,'moewe']]){const p=P(x,1,z);stell(bkM,nr,p[0],p[1],p[2],R()*6)}}
  yield;
 for(const b of[bkH,bkBoot,bkBootF,bkFern]){b.fertig();yield}
};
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
let G_=null,G2_=null,fern_=false,sperre=0,stand2=0,seit=0;
const bilderDa=async(G,Gem)=>{for(const n in G.E.bilder){G.bild(n);G.bild(n,'n')}Gem.bild('zweige');return(await Promise.all([G.bereit(),Gem.bereit()])).every(Boolean)};
/* je Schritt neu Dazugekommenes wieder aus der Szene nehmen, erst am Ende alles zeigen. Bei Fehlern alles zurück */
const schrittweise=async(gen,wenn)=>{const{S,views,glowM}=K,neu=[],lampen=glowM.length,st=stuecke.length;
 try{for(;;){const n=S.children.length,r=gen.next();for(const o of S.children.slice(n)){S.remove(o);neu.push(o)}if(r.done)break;await new Promise(o=>setTimeout(o))}
  for(const o of neu)S.add(o);wenn();letzt=null;K.licht();return true}
 catch(x){glowM.length=lampen;stuecke.length=Math.min(stuecke.length,st);const weg=new Set(neu);let i=0;for(const v of views)if(!weg.has(v.o))views[i++]=v;views.length=i;for(const o of neu){S.remove(o);o.geometry?.dispose()}
  console.error('Hafenstadt:',x);self.leistung?.notiere?.('Hafenstadt',x);return false}};
const laden=async()=>{const[G,Gem]=await Promise.all([ASSETS.hole('hafen'),ASSETS.hole('gemeinsam')]);
 if(!G||!Gem||!await bilderDa(G,Gem)){console.warn('Hafenstadt: Assets fehlen, die alte Stadt bleibt');stand=0;sperre=performance.now()+60000;return} // später noch einmal
 if(await schrittweise(bau(G,Gem),()=>{G_=G;raeume();stand=2})){self.HAFEN_GEM=Gem;ASSETS.spaet(()=>{stand2=1;ASSETS.zaehle(laden2())})}else{stand=-1;M_=null}};
/* Zweite Welle: erst die Normalkarten, dann das Beiwerk. Fehlt es, läuft alles ohne */
const laden2=async()=>{await ASSETS.spaeter();const G2=await ASSETS.hole('hafen2'),Gem=self.HAFEN_GEM;if(!G2||!await bilderDa(G2,Gem))return;if(await schrittweise(bau2(G2,G_,Gem),()=>{}))G2_=G2};
const tick=e=>{if(!K||stand<0)return;
 if(stand===2){const w=Math.hypot(e.x+60,e.z-2055);if(w>4200&&!fern_){fern_=true;G_.frei();G2_?.frei();self.HAFEN_GEM?.frei();if(stand2!==1||G2_){lager_??=self.ressourcen?.lager(()=>stuecke.flatMap(q=>q.grob?[q.g,q.grob]:[q.g]));lager_?.ein()}}else if(w<3900&&fern_){fern_=false;const p=lager_?.aus();if(p)ASSETS.zaehle(p.then(()=>{letzt=null}))} // Texturen der Stadt aus dem Grafikspeicher, beim Zurückkommen lädt three.js sie wieder hoch
  if(!stand2&&w<1200&&letzt){if(!seit){if(document.getElementById('sGo')?.disabled===false)seit=performance.now()}else if(ASSETS.eile||performance.now()-seit>4000)ASSETS.welle()}} // erst wenn das Spiel bedienbar ist und die Stadt 4 s steht
 if(!stand){if(Math.hypot(e.x+60,e.z-2055)>1500||performance.now()<sperre)return;stand=1;ASSETS.zaehle(laden());return}
 if(stand<2)return;if(M_){const n=1-.85*Math.min(1,M_.lit.emissiveIntensity);M_.laub.emissiveIntensity=M_.laubV.emissiveIntensity=.17*n;M_.oliv.emissiveIntensity=.5*n;M_.ladenNacht.value=1-n;M_.borke.emissive.setScalar(.022*n)}
 const d=K.fein.detail;if(letzt&&letzt.d===d&&Math.hypot(e.x-letzt.x,e.z-letzt.z)<6)return;letzt={x:e.x,z:e.z,d};fuelle(e,[.55,.7,.85,1,1.15][d])};
const asphalt=s=>{if(!an)return;const tausch=(a,b)=>{if(s.fragmentShader.includes(a))s.fragmentShader=s.fragmentShader.replace(a,b+a)};
 tausch('diffuseColor.rgb*=k;}','k=mix(k,1.,.72*(1.-smoothstep(500.,750.,length((vAs.xz-vec2(-60.,2055.))*vec2(.85,1.)))));');
 s.fragmentShader=s.fragmentShader.replace('if(h2(vec2(c,19.))<.34)','if(h2(vec2(c,19.))<.34*(1.-step(.3,vPi.y)))')}; // keine Flicken der neuen Fahrbahn in der Stadt
return{an,asphalt,baeume,becken,tiefer,zurueck,alt,start,tick,stand:()=>stand}})();

/* V3, Pilot Hafenstadt: ersetzt die gemalte Stadt durch Häuser aus dem Baukasten, Pflaster, Kai mit Booten, Palmen, Möbel und Bäume aus Zweigkarten.
   Geladen wird erst, wenn die Stadt in Reichweite ist. Bis dahin und bei Fehlern bleibt die alte Stadt, danach wird sie freigegeben. index.html ruft nur:
     HAFEN.becken(…)  beim Plan: Hafenbecken vor der Kaimauer (Gelände erst ab 13,5 m neben der Straße)
     HAFEN.alt(art,…) merkt sich beim Bau, was später ersetzt wird
     HAFEN.start(kit) nach dem Bau, HAFEN.tick(Ort) in jedem Bild */
self.HAFEN=(()=>{
const an=self.PILOT?.an&&PILOT.mit('hafen'),ALT={haus:[],boden:[],mauer:[],moebel:[],baum:[]},baeume=ALT.baum;
let delta=null,K=null,stand=0,samp_=null; // stand: 0 wartet, 1 lädt, 2 fertig, -1 Fehler

/* ================= Hafenbecken: Wasser statt breitem Sand, am Westende bleibt der Strand ================= */
const becken=({H,D,GX,G,EXT,CELL,pts})=>{if(!an)return;delta=new Float32Array(H.length);const a=pts[0].d,b=pts.at(-1).d;
 for(let j=0;j<=G;j++)for(let i=0;i<=GX;i++){const n=j*(GX+1)+i,x=-EXT+i*CELL,z=-EXT+j*CELL;if(D[n]>=0||x<-640||x>740||z<1600||z>2200)continue;
  let m=1e9,q;for(const p of pts){const e=(p.x-x)**2+(p.z-z)**2;if(e<m){m=e;q=p}}m=Math.sqrt(m);if(m<13.5||m>110)continue;
  const k=Math.min(1,Math.max(0,(q.d-a-230)/50))*Math.min(1,Math.max(0,(b+30-q.d)/60))*Math.min(1,(110-m)/30);if(k<=0)continue;
  const neu=Math.min(H[n],H[n]+(-3.4-H[n])*k);delta[n]=H[n]-neu;H[n]=neu}};
const tiefer=(samp,x,z)=>delta?samp(delta,x,z):0;
const alt=(art,...o)=>{if(an)ALT[art].push(...o)};
const start=kit=>{if(an)K=kit};

/* ================= Zufall nur hier ================= */
const wuerfel=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ================= Scharen: je Ding und Stufe ein Zeichenaufruf, nur was nah ist wird eingefüllt ================= */
let scharen=null,letzt=null;
const Schar=(name,stufen)=>{const s={name,stufen,l:[]};scharen.push(s);return s}; // stufen: [{bis, teile:[[geo,mat]], schatten}]
let O,Cf;const lege=(s,x,y,z,r=0,sx=1,sy=sx,sz=sx,c=null)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.set(sx,sy,sz);O.updateMatrix();s.l.push({x,z,m:O.matrix.elements.slice(),c})};
const baueScharen=()=>{for(const s of scharen){if(!s.l.length)continue;for(const st of s.stufen){st.netze=st.teile.map(([g,m])=>{const I=new K.T.InstancedMesh(g,m,s.l.length);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=!!st.schatten&&!m.userData.ohneSchatten;I.receiveShadow=true;
  if(s.l[0].c)I.setColorAt(0,new K.T.Color(1,1,1));I.matrixAutoUpdate=false;I.name="h:"+s.name;K.S.add(I);return I})}}};
const fuelle=(e,weit)=>{for(const s of scharen){if(!s.l.length)continue;for(const st of s.stufen)st.n=0;
  for(const q of s.l){const d=Math.hypot(q.x-e.x,q.z-e.z);let st=null;for(const t of s.stufen)if(d<t.bis*weit){st=t;break}if(!st)continue;const n=st.n++;for(const I of st.netze){I.instanceMatrix.array.set(q.m,n*16);if(q.c)I.instanceColor.array.set(q.c,n*3)}}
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
const stamm=(b,pts,r0,r1,c,n=7)=>{for(let i=0;i<pts.length-1;i++){const A=new K.T.Vector3(...pts[i]),B=new K.T.Vector3(...pts[i+1]),D=B.clone().sub(A).normalize(),Q=new K.T.Vector3(1,0,0).cross(D).normalize(),R=D.clone().cross(Q),a=r0+(r1-r0)*i/(pts.length-1),e=r0+(r1-r0)*(i+1)/(pts.length-1);
  for(let j=0;j<n;j++){const q=(M,r,w)=>{const s=Math.sin(w),o=Math.cos(w);return[M.x+(Q.x*o+R.x*s)*r,M.y+(Q.y*o+R.y*s)*r,M.z+(Q.z*o+R.z*s)*r]},w=j/n*6.2832,v=(j+1)/n*6.2832;flaeche(b,[q(A,a,w),q(A,a,v),q(B,e,v),q(B,e,w)],[[0,0],[1,0],[1,1],[0,1]],c)}}};

/* ================= Aufbau ================= */
const bau=(G,Gem)=>{const{T,S,lots,quarter,square,off,on,at,dirAt,mouth,ground,walk,gh}=K,R=wuerfel(91177),mobil=ASSETS.klein,stufe=K.fein.detail;
 O=new T.Object3D();col=new T.Color();va=new T.Vector3();vb=new T.Vector3();vn=new T.Vector3();scharen=[];
 /* ---------- Stoffe ---------- */
 const vc={vertexColors:true},zwei={vertexColors:true,side:T.DoubleSide};
 const M={fas:G.stoff('fassade',{...vc,emissive:0x000000}),lit:G.stoff('fassade',{...vc,emissive:0xffffff,emissiveMap:G.bild('fassadeE'),emissiveIntensity:0}),
  tuch:G.stoff('fassade',zwei),putz:G.stoff('putz',{welt:1,mass:2.6}),giebel:G.stoff('putz',{welt:1,mass:2.6,...zwei}),ziegel:G.stoff('ziegel',{...zwei,roughness:.9,color:0xf2e2da}),
  pflaster:G.stoff('pflaster',{welt:1,mass:3,color:0xe2d6c4,side:T.DoubleSide}),platz:G.stoff('pflaster',{welt:1,mass:3.6,color:0xcfc0a8}),bord:G.stoff('pflaster',{welt:1,mass:1.7,color:0xb9a98f,side:T.DoubleSide}),deck:G.stoff('pflaster',{welt:1,mass:2,color:0xf3e8d2,side:T.DoubleSide}),
  stein:G.stoff('bruchstein',{welt:1,mass:2.2,color:0xf0e2c8,side:T.DoubleSide}),rinde:G.stoff('palmrinde',vc),wedel:G.stoff('wedel',{...zwei,alphaTest:.4}),moebel:G.stoff('moebel',zwei),boot:G.stoff('boot',zwei),
  laub:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),kraut:new T.MeshLambertMaterial({map:Gem.bild('kraut'),alphaTest:.42,side:T.DoubleSide,vertexColors:true}),
  bluete:new T.MeshLambertMaterial({map:Gem.bild('zweige'),alphaTest:.34,side:T.DoubleSide,vertexColors:true,emissive:0xff30c0,emissiveIntensity:.42,emissiveMap:Gem.bild('zweige')}),
  holz:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
  innen:K.std(0xffffff,{vertexColors:true,roughness:.6,emissive:0xd08838,emissiveIntensity:0}),
  glas:K.std(0xf4e6c0,{roughness:.3,emissive:0xffcf80,emissiveIntensity:0}),boeschung:G.stoff('bruchstein',{welt:1,mass:2.6,color:0xa89a86,side:T.DoubleSide})};
 M.laub.emissive.set(0x10180a);M.holz.userData.ohneSchatten=true;M.wedel.color.setScalar(stufe<2?1.75:1.15); // ohne Spiegelung laufen die Wedel sonst schwarz zu
 /* Karten sollen auch von hinten hell sein: die Normale nicht umdrehen */
 for(const m of[M.laub,M.kraut,M.bluete]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')};m.customProgramCacheKey=()=>'hafenlaub'}
 /* Boote schaukeln im Shader, jedes nach seinem Liegeplatz */
 {const alt_=M.boot.onBeforeCompile,key=M.boot.customProgramCacheKey.bind(M.boot);M.boot.onBeforeCompile=(s,r)=>{alt_.call(M.boot,s,r);s.uniforms.uhr=K.clock;s.vertexShader='uniform float uhr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21,w=sin(uhr*1.1+ph)*.045;transformed.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*transformed.xy;transformed.y+=sin(uhr*1.4+ph)*.07;}\n#endif')};M.boot.customProgramCacheKey=()=>key()+'|wiege'}
 {const alt_=M.lit.onBeforeCompile,key=M.lit.customProgramCacheKey.bind(M.lit);M.lit.onBeforeCompile=(s,r)=>{alt_.call(M.lit,s,r);s.vertexShader='varying float vAn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAn=1.;\n#ifdef USE_INSTANCING\nvAn=step(.5,fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*43758.5));\n#endif');s.fragmentShader='varying float vAn;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vAn;')};M.lit.customProgramCacheKey=()=>key()+'|an'}
 K.glowM.push(M.lit);
 const form=(n,s,m)=>{const l=G.form(n,s);return l.map(t=>[t.g,Array.isArray(m)?m[t.m]||m[0]:m])};
 const scharForm=(name,m,stufen)=>Schar(name,stufen.map(([lod,bis,schatten])=>({bis,schatten,teile:form(name.split('.')[0],lod,m)})));
 /* ---------- Baukasten-Scharen: aus der Nähe reicht fast überall die zweite Stufe, die Feinheiten trägt das Bild ---------- */
 const nah=mobil||stufe<2?0:34,scharForm1=(n,m,bis,schatten)=>scharForm(n,m,[[1,bis,schatten]]);
 const fensterG=scharForm1('fensterG',M.lit,95),fensterB=scharForm1('fensterB',M.lit,95),zuG=scharForm1('fensterGzu',M.fas,95),zuB=scharForm1('fensterBzu',M.fas,95),
  balkon=scharForm('balkon',M.fas,[[0,nah,1],[1,140,0]]),tuer=scharForm1('tuer',M.fas,120),bogen=scharForm('bogen',M.fas,[[0,nah,1],[1,170,0]]),laden=scharForm1('laden',M.lit,120),
  markise=scharForm1('markise',M.tuch,380,1),markiseS=scharForm1('markiseS',M.tuch,380,1),traufe=scharForm1('traufe',M.fas,150),kamin=scharForm1('schornstein',M.fas,500);
 /* Fern: Fenster als zwei Dreiecke Glas mit Läden davor */
 const fern=laeden=>{const b=netz(),F={x:0,y:0,z:0,s:0,c:1},q=(x0,x1,y0,y1,z,c)=>quad(b,F,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[[0,0],[1,0],[1,1],[0,1]],c);
  q(-.55,.55,0,1.6,.04,'#efe6d2');q(-.44,.44,.1,1.5,.05,'#34495a');if(laeden){q(-.92,-.55,.03,1.57,.05,laeden);q(.55,.92,.03,1.57,.05,laeden)}else{q(-.46,.46,.08,1.52,.06,'#4a6a68')}return geo(b)};
 const fm=K.std(0xffffff,{vertexColors:true,roughness:.8}),fernS=(n,l)=>Schar(n,[{bis:95,teile:[]},{bis:900,teile:[[fern(l),fm]]}]),
  fernG=fernS('fG','#2f5e48'),fernB=fernS('fB','#4a6f86'),fernZ=fernS('fZ',null);
 const fenster=(x,y,z,r,blau,zu,sx=1,sy=1)=>{lege(zu?(blau?zuB:zuG):blau?fensterB:fensterG,x,y,z,r,sx,sy,1);lege(zu?fernZ:blau?fernB:fernG,x,y,z,r,sx,sy,1)};
 /* ---------- Häuser ---------- */
 const WAND=['#e8c988','#dc965f','#cf7d66','#efdcb0','#dfae60','#dca28e'],koerper=[],zellen=new Map(),zelle=(x,z)=>{const k=Math.floor(x/320)+','+Math.floor(z/320);let c=zellen.get(k);if(!c)zellen.set(k,c={dach:netz(),giebel:netz(),innen:netz(),deko:netz(),gruen:netz()});return c};
 const reihe={},rang=new Map();for(const l of lots)(reihe[l.street]??=[]).push(l);
 for(const L of Object.values(reihe)){let a=-1,b=-1;L.forEach((l,i)=>{let c;do c=R()*WAND.length|0;while(c===a||c===b);b=a;a=c;rang.set(l,{c,i})})}
 const stein=[],sims=[];
 for(const l of lots){const{w,t,sh}=l,fl=l.fl-1,{c,i}=rang.get(l),wand=WAND[c],s=Math.sin(l.a),co=Math.cos(l.a),
   vor=[0,.32,0,0,-.5,0][(i+(c&1))%6], // jedes dritte Haus tritt vor oder zurück
   F={x:l.x+s*vor,y:l.y,z:l.z+co*vor,s,c:co},h=gh+fl*sh+.1+[0,.55,-.1,.3][i%4],Z=zelle(l.x,l.z),P=(x,y,z)=>rahmen(F,x,y,z),
   blau=c===3||R()<.3,walm=l.dach!=='sattel'||R()<.2,rh=t*(.22+R()*.1),breit=Math.max(2,Math.floor((w-.3)/2.15)),bay=w/breit;
  koerper.push({p:P(0,-4,0),r:l.a,s:[w-.04,h+4,t],c:wand});
  stein.push({p:P(0,-4,.07),r:l.a,s:[w+.04,4.5,t+.14],c:'#c9b496'});
  sims.push({p:P(0,gh-.12,.11),r:l.a,s:[w,.2,.2],c:'#f4ead6'},{p:P(0,h-.24,.12),r:l.a,s:[w+.06,.24,.22],c:'#f4ead6'});
  if(i%3===1)for(const q of[-w/2+.14,w/2-.14])sims.push({p:P(q,.5,.09),r:l.a,s:[.26,h-.7,.1],c:'#f4ead6'}); // Lisenen
  /* Dach */
  {const e=.55,X=w/2+(walm?.45:.28),y0=h-.04,y1=h+rh,m=-t/2,k=walm?Math.min(t/2+e-.3,w*.36):0,len=Math.hypot(t/2+e,rh),ton=['#ffffff','#f2e4dc','#e8d4cc','#fff0e0'][i%4],u=v=>[v[0]/2,v[1]/2];
   const d=Z.dach,F1=F;quad(d,F1,[[-X,y0,e],[X,y0,e],[X-k,y1,m],[-X+k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);quad(d,F1,[[X,y0,-t-e],[-X,y0,-t-e],[-X+k,y1,m],[X-k,y1,m]],[[0,0],[w,0],[w-k,len],[k,len]].map(u),ton);
   if(walm){const q=(t+2*e),uv=[[0,0],[q,0],[q/2,Math.hypot(k,rh)]].map(u);quad(d,F1,[[X,y0,e],[X,y0,-t-e],[X-k,y1,m]],uv,ton);quad(d,F1,[[-X,y0,-t-e],[-X,y0,e],[-X+k,y1,m]],uv,ton)}
   else for(const q of[-1,1]){const x=q*w/2;quad(Z.giebel,F1,[[x,h,0],[x,h,-t],[x,y1-.1,m]],[[0,0],[1,0],[.5,1]],wand);quad(Z.deko,F1,[[q*X,y0,e],[q*X,y0-.16,e],[q*X,y1-.16,m],[q*X,y1,m]],[[0,0],[0,0],[0,0],[0,0]],'#a4532f');quad(Z.deko,F1,[[q*X,y0,-t-e],[q*X,y0-.16,-t-e],[q*X,y1-.16,m],[q*X,y1,m]],[[0,0],[0,0],[0,0],[0,0]],'#a4532f')}
   quad(Z.deko,F1,[[-X,y0,e],[X,y0,e],[X,y0-.14,e],[-X,y0-.14,e]],[[0,0],[0,0],[0,0],[0,0]],'#e9dcc4'); // Stirnbrett
   kasten(Z.deko,F1,0,y1-.06,m,2*(X-k),.16,.24,'#a9542f'); // First
   const nt=Math.max(1,Math.round((w+.2)/1.5));for(let j=0;j<nt;j++){const p=P((j+.5)*(w+.2)/nt-(w+.2)/2,h-.3,.02);lege(traufe,p[0],p[1],p[2],l.a,(w+.2)/nt/1.5,1,1)}
   for(let j=0,n=1+(R()<.55);j<n;j++){const x=(j?-1:1)*w*(.18+R()*.2),z=-t*(.25+R()*.45),y=h+rh*(1-Math.abs(z+t/2)/(t/2+e))-.35,p=P(x,y,z);lege(kamin,p[0],p[1],p[2],l.a,1.1,1.05+R()*.3,1.1)}}
  /* Obergeschosse */
  const balk=i%2===0,bf=1+(fl>1&&R()<.4?1:0),m0=(breit-1)/2,zuAn=.14+R()*.2;
  for(let f=0;f<fl;f++)for(let j=0;j<breit;j++){const x=(j-m0)*bay,y=gh+f*sh+.72,auf=balk&&f+1===bf&&(breit<4?Math.abs(j-m0)<.6:Math.abs(j-m0)<1.1),p=P(x,auf?gh+f*sh+.12:y,0),sx=Math.min(1,(bay-.14)/1.86);
   const zu=!auf&&R()<zuAn;fenster(p[0],p[1],p[2],l.a,blau,zu,zu?1:sx,auf?1.42:fl>1&&f===fl-1?.84:1)}
  if(balk){const y=gh+(bf-1)*sh,bw=breit<3?w-.8:breit<4?2.6:Math.min(w-.8,bay*(breit%2?3:2)),x=breit%2||breit>=4?0:bay/2,p=P(breit<4&&!(breit%2)?0:x,y+.02,0);lege(balkon,p[0],p[1],p[2],l.a,Math.min(bw,w-.5)/2.4,1,1);
   for(let j=0,n=2+R()*3|0;j<n;j++){const q=P((R()-.5)*(bw-.5),y+.12,.62);zweigKarte(Z.gruen,q)}}
  /* Seitenwände, wo sie frei stehen, und die Rückseite */
  for(const[n,q]of[[0,-1],[1,1]])if(l.open?.[n])for(let f=0;f<fl;f++)for(const z of[-t*.28,-t*.72]){const p=P(q*w/2,gh+f*sh+.72,z);fenster(p[0],p[1],p[2],l.a+q*Math.PI/2,blau,R()<.3,.8,1)}
  for(let f=0;f<fl;f++)for(let j=0;j<breit;j+=1){const p=P((j-m0)*bay,gh+f*sh+.72,-t);lege(fernZ,p[0],p[1],p[2],l.a+Math.PI)}
  /* Erdgeschoss: Bögen und Läden mit Innenraum dahinter, sonst Haustür und Fenster */
  if(l.shop||l.cafe){const n=Math.max(2,Math.floor((w-.3)/3)),eb=(w-.3)/n,sx=Math.min(1.12,eb/3),arkade=(i+c)%4!==1,tuch=R()<.3?markiseS:markise,tuchAn=l.cafe||R()<.75;
   for(let j=0;j<n;j++){const x=(j-(n-1)/2)*eb,p=P(x,.04,arkade?.02:.03),in_=arkade?1.2*sx:1.36*sx,top=arkade?3.05:2.85,z=arkade?.035:.02;
    lege(arkade?bogen:laden,p[0],p[1],p[2],l.a,arkade?sx:sx*.84,arkade?1.02:.96,1);
    if(arkade){const hell=R()<.5?'#b07a45':'#8c603e';quad(Z.innen,F,[[x-in_,0,z],[x+in_,0,z],[x+in_,top*.62,z],[x-in_,top*.62,z]],[[0,0],[1,0],[1,1],[0,1]],['#4a3224','#4a3224',hell,hell]);
     quad(Z.innen,F,[[x-in_,top*.62,z],[x+in_,top*.62,z],[x+in_*.5,top,z],[x-in_*.5,top,z]],[[0,0],[1,0],[1,1],[0,1]],[hell,hell,'#3a281e','#3a281e']);
     for(const[a,b,y,hh,cc]of[[-.9,-.25,0,1.05,'#1c130e'],[.15,.85,0,.9,'#2a1a10'],[-.55,.55,1.55,.08,'#d9a860'],[-.06,.06,2.2,.22,'#ffe2a6']])quad(Z.innen,F,[[x+a*sx,y,z+.01],[x+b*sx,y,z+.01],[x+b*sx,y+hh,z+.01],[x+a*sx,y+hh,z+.01]],[[0,0],[1,0],[1,1],[0,1]],cc)}
    if(tuchAn){const q=P(x,arkade?2.48:2.62,arkade?.42:.26);lege(tuch,q[0],q[1],q[2],l.a,Math.min(1.05,eb/3.02),1,l.cafe?1.15:.8)}}}
  else{const tj=R()*breit|0;for(let j=0;j<breit;j++){const x=(j-m0)*bay;if(j===tj){const p=P(x,.02,.02);lege(tuer,p[0],p[1],p[2],l.a,1.05,1.08,1)}else{const p=P(x,1.05,0);fenster(p[0],p[1],p[2],l.a,blau,R()<.5,Math.min(1,(bay-.14)/1.86),1.05)}}}
 }
 function zweigKarte(b,q){const k=Gem.karten('zweige')[7];zweig(b,{uv:k.uv,m:k.m},q,[R()-.5,.8+R()*.4,.25],.55+R()*.3,R()*6,null,'#ffffff')}
 /* ---------- Körper, Sockel, Gesimse: je ein instanziertes Netz pro Viertel ---------- */
 const einheit=new T.BoxGeometry(1,1,1).translate(0,.5,-.5);
 const bloecke=(list,mat,wirft)=>{for(const c of K.cells(list.map(q=>({...q,x:q.p[0],z:q.p[2]})),320)){const I=new T.InstancedMesh(einheit,mat,c.length),C=new T.Color();c.forEach((q,n)=>{O.position.set(...q.p);O.rotation.set(0,q.r,0);O.scale.set(...q.s);O.updateMatrix();I.setMatrixAt(n,O.matrix);I.setColorAt(n,C.set(q.c))});
   I.castShadow=wirft;I.receiveShadow=true;S.add(I);I.computeBoundingSphere();const q=I.boundingSphere;K.watch(I,q.center.x,q.center.z,q.radius,3000)}};
 bloecke([...koerper,...stein,...sims],M.putz,true);
 const fest=(b,mat,wirft,max=3000)=>{if(!b.p.length)return;const g=geo(b),m=new T.Mesh(g,mat),q=g.boundingSphere;m.castShadow=wirft;m.receiveShadow=true;S.add(m);K.watch(m,q.center.x,q.center.z,q.radius,max);return m};

 /* ================= Alte Teile: Böden und Mauer bekommen die neuen Stoffe ================= */
 for(const m of ALT.boden)m.material=m.userData.platz?M.platz:M.pflaster;
 for(const m of ALT.mauer)m.material=M.stein;

 /* ================= Bordstein, Deckplatten, Poller ================= */
 const c0=quarter[0],imViertel=(r,c,i)=>{let d=i*r.STEP;if(r.closed&&d>r.LEN/2)d-=r.LEN;return d>=c.a&&d<=c.b?d:null};
 for(const c of quarter)for(const s of[-1,1]){const rows=[[4.08,-.04,0],[4.1,.16,.2],[4.46,.165,.3],[4.48,.11,.35]].map(([a,y,u])=>[s*a,y,u]);K.strip(s>0?rows:rows.reverse(),M.bord,2,{keep:i=>{const d=imViertel(c.r,c,i);return d!==null&&!mouth(c.r,d,s,21.5)},max:700,sink:0},c.r)}
 {const rows=[[12.34,.82,0],[12.34,.99,.2],[13.14,.99,.6],[13.14,.82,.8]];K.strip(rows,M.deck,2,{keep:i=>imViertel(c0.r,c0,i)!==null,max:1200,sink:0,shadow:true},c0.r)}

 /* ================= Möbel, Grün, Palmen ================= */
 K.strip([[13,-1.1,0],[15,-1.9,2],[19.5,-5.2,7]],M.boeschung,2,{keep:i=>{const d=imViertel(c0.r,c0,i);return d!==null&&d>c0.a+250},max:1200,sink:0},c0.r);

 const bank=scharForm('bank',M.moebel,[[1,200,0]]),poller=scharForm('poller',M.moebel,[[1,110,0]]),cafe=scharForm('cafe',M.moebel,[[0,nah,1],[1,150,0]]),
  laterne=scharForm('laterne',[M.moebel,M.glas],[[1,260,0]]),oleander=scharForm('oleander',M.moebel,[[1,110,0]]),schirm=scharForm('schirm',M.moebel,[[1,260,1]]),beet=scharForm('beet',M.moebel,[[1,220,0]]),
  palme=scharForm('palme1',[M.rinde,M.wedel],[[1,stufe<2?60:120,1]]),palmeFern=Schar('palmeFern',[{bis:stufe<2?60:120,teile:[]},{bis:900,teile:form('palme1',2,[M.rinde,M.wedel])}]);
 /* Lavendel: gekreuzte Karten, je Beet eine Form */
 const kr=Gem.karten('kraut'),krautBuschel=(n,breit,tief,y,hoch,namen)=>{const b=netz(),r=wuerfel(n+5),K_=kr.filter(k=>namen.includes(k.name));for(let i=0;i<n;i++){const k=K_[i%K_.length],x=(r()-.5)*breit,z=(r()-.5)*tief,a=i*1.1,h=hoch*(.8+r()*.4),w=h/2,[u0,v0,u1,v1]=k.uv,
    dx=Math.cos(a)*w,dz=Math.sin(a)*w;flaeche(b,[[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz]],[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],'#fff',()=>[0,1,0])}return geo(b)};
 const lavendel=Schar('lavendel',[{bis:150,teile:[[krautBuschel(10,1.7,.5,.45,.68,['lavender']),M.kraut]]}]);
 const rabatte=Schar('rabatte',[{bis:140,teile:[[krautBuschel(11,1.5,1.5,.3,.57,['lavender','daisy','lavender']),M.kraut]]}]);
 /* Baumscheibe: niedriger Steinring mit Erde */
 const ring=(()=>{const b=netz(),F={x:0,y:0,z:0,s:0,c:1},n=14,p=(r,y,i)=>[Math.cos(i/n*6.2832)*r,y,-Math.sin(i/n*6.2832)*r];for(let i=0;i<n;i++){const q=(a,ya,c,yc,f)=>quad(b,F,[p(a,ya,i),p(a,ya,i+1),p(c,yc,i+1),p(c,yc,i)],[[0,0],[1,0],[1,1],[0,1]],f);q(1.2,0,1.17,.19,'#cbb895');q(1.17,.19,.98,.2,'#eadcbc');q(.98,.2,.96,.12,'#a8967a');q(.96,.14,.01,.17,'#6e5238')}return geo(b)})();
 const scheibe=Schar('scheibe',[{bis:260,teile:[[ring,M.holz]]}]);
 /* Olive und Zitrus: knorriger Stamm, Krone aus Zweigkarten */
 const karten=Gem.karten('zweige'),baum=(art,n,len,saat)=>{const r=wuerfel(saat),b=netz(),h=netz(),k=karten.find(q=>q.name===art),oliv=art==='olive',my=oliv?3:2.85,rx=oliv?1.75:1.25,ry=oliv?1.15:1.2,holz=oliv?'#7b6a55':'#5e4a34';
  stamm(h,[[0,0,0],[.06,.55,.03],[-.09,1.15,0],[.02,1.75,.05]],oliv?.24:.15,oliv?.14:.1,holz);
  for(let i=0;i<4;i++){const a=i*1.7+r();stamm(h,[[.02,1.55,.04],[Math.cos(a)*.45,2.25,Math.sin(a)*.45],[Math.cos(a)*rx*.7,my+r()*.4,Math.sin(a)*rx*.7]],.085,.03,holz,5)}
  for(let i=0;i<n;i++){const a=i*2.39963,v=1-2*(i+.5)/n,q=Math.sqrt(1-v*v),R_=.45+r()*.42,d=[Math.cos(a)*q,v,Math.sin(a)*q],p=[d[0]*rx*R_,my+d[1]*ry*R_,d[2]*rx*R_],hell=Math.round(200+55*(v*.5+.5)).toString(16);
   zweig(b,k,p,[d[0]+(r()-.5)*.8,d[1]*.7+(r()-.3)*.9,d[2]+(r()-.5)*.8],len*(.8+r()*.4),r()*6,[0,my,0],'#'+hell+hell+hell)}
  return[[geo(h),M.holz],[geo(b),M.laub]]};
 const arten={olive:Schar('olive',[{bis:stufe<2?30:55,schatten:1,teile:baum('olive',mobil?90:150,.95,3)},{bis:320,teile:baum('olive',44,1.5,4)}]),citrus:Schar('citrus',[{bis:stufe<2?30:55,schatten:1,teile:baum('citrus',mobil?80:130,.85,7)},{bis:320,teile:baum('citrus',40,1.35,8)}])};
 const pflanztopf=(x,y,z,k=1)=>lege(oleander,x,y,z,R()*6,k);
 const hochbeet=(x,y,z,r,k=1)=>{lege(beet,x,y,z,r,k,1,k);lege(lavendel,x,y,z,r,k,1,k)};
 const baumInsel=(x,y,z,art,k=1)=>{lege(scheibe,x,y,z,0,k);lege(arten[art],x,y+.12,z,R()*6,k);lege(rabatte,x,y-.1,z,R()*6,k*.95,1,k*.95)};
 /* Gehwege: Bordseite und Hausseite alle paar Meter etwas, die Mitte bleibt für die Fußgänger */
 const lampen=K.lampen;
 const beiLampe=(p,r)=>lampen.some(q=>Math.abs(q.x-p.x)<r&&Math.abs(q.z-p.z)<r);
 for(const c of quarter)for(const s of[-1,1]){const r=c.r,sea=c.sea&&s>0;let n=0;
  for(let d=c.a+8;d<c.b-6;d+=sea?13.5:8,n++){if(mouth(r,d,s,24))continue;const t=on(r,()=>dirAt(d,new T.Vector3())),a=Math.atan2(-t.x*s,-t.z*s),rl=a+Math.PI/2,platz=!sea&&c.sea&&Math.abs(d-square.d)<square.half+3;
   const P_=(dd,o)=>off(r,d+dd,s*o);
   if(sea){ // Promenade: Palmen an der Mauer, dazwischen Bank, Beet, Oleander
    const p=P_(0,11.1);{const a_=R()*6,k_=.82+R()*.2;lege(palme,p.x,p.y+.1,p.z,a_,k_);lege(palmeFern,p.x,p.y+.1,p.z,a_,k_)}lege(scheibe,p.x,p.y-.19,p.z,0,.72);
    const q=P_(6.7,11.65);if(n%2)lege(bank,q.x,q.y+.12,q.z,a,1.1);else{lege(beet,q.x,q.y+.12,q.z,rl+Math.PI/2,.9);lege(oleander,q.x,q.y+.45,q.z,R()*6,1.05);lege(rabatte,q.x,q.y+.38,q.z,0,.7,.7,.45)}
    const k=P_(3.4,4.95);if(!beiLampe(k,3))n%3===0?hochbeet(k.x,k.y+.12,k.z,rl,.9):pflanztopf(k.x,k.y+.12,k.z,.9)}
   else if(!platz){const k=P_(0,5.15);if(!beiLampe(k,2.6))n%3===0?baumInsel(k.x,k.y+.12,k.z,n%6?'olive':'citrus',.66):n%3===1?hochbeet(k.x,k.y+.12,k.z,rl,.8):pflanztopf(k.x,k.y+.12,k.z);
    const q=P_(4,walk-.6);if(!(n%2))pflanztopf(q.x,q.y+.12,q.z,1.1)}}}
 /* Marktplatz: Bauminseln, Hochbeete und Bänke im Raster mit Versatz, frei bleiben Brunnen und Stände */
 {const Q=square,y=Q.y+.1;let n=0;for(let v=8;v<Q.deep-3;v+=8.6)for(let u=-Q.half+4+((n++)%2)*3.5;u<=Q.half-4;u+=8.4){const uu=u+(R()-.5)*1.6,vv=v+(R()-.5)*1.5;
   if(Math.hypot(uu,vv-34)<8||[[-15,19],[-15,51],[15,19],[15,51],[-15,26],[15,44]].some(([a,b])=>Math.hypot(uu-a,vv-b)<3.6))continue;const p=Q.at(uu,vv),k=R();
   if(k<.34)baumInsel(p.x,y,p.z,R()<.6?'olive':'citrus',.85+R()*.3);else if(k<.55)hochbeet(p.x,y,p.z,Q.a+(R()<.5?0:Math.PI/2),1.1);else if(k<.8){lege(cafe,p.x,y,p.z,R()*6);lege(cafe,p.x+1.9,y,p.z+1.1,R()*6);lege(schirm,p.x+.9,y,p.z+.5,R()*6,.9)}else if(k<.9)lege(bank,p.x,y,p.z,Q.a+(R()<.5?0:Math.PI),1.1);else{pflanztopf(p.x,y,p.z,1.2);pflanztopf(p.x+.9,y,p.z+.3,.9)}}}
 /* Was die alte Stadt an diesen Stellen hatte */
 for(const q of lampen)lege(laterne,q.x,q.y,q.z,q.r||0);
 for(const q of K.tables)lege(cafe,q.x,q.y,q.z,q.r);
 let so=0;for(const q of K.shades){const g=ground(q.x,q.z);if(q.y-g>3.5&&q.y>7)continue;if(q.strand&&g<.5)continue;lege(schirm,q.x,q.y,q.z,q.r,q.strand?1:.78,q.strand?1:.95,q.strand?1:.62);so++}
 for(const q of K.bench)lege(bank,q.x,q.y,q.z,q.r,1.1);
 for(const q of K.pots)pflanztopf(q.x,q.y,q.z,.85);
 for(const q of K.baeume)if(q.art==='leaf'&&Math.hypot(q.x-square.at(0,30).x,q.z-square.at(0,30).z)>34)baumInsel(q.x,q.y,q.z,R()<.5?'olive':'citrus',.72);
 /* Bougainvillea an einigen Fassaden: klettert neben dem Eingang hoch und über die Markise */
 {const k_=karten.find(q=>q.name==='bougainvillea'),[u0,v0,u1,v1]=k_.uv,ranke=saat=>{const r=wuerfel(saat),b=netz(),h=netz();stamm(h,[[0,0,.1],[.12,1.2,.14],[-.05,2.4,.16],[.2,3.6,.2]],.07,.03,'#6a5138',5);
    for(let i=0;i<(mobil?100:230);i++){const oben=i%5<3,t=r(),x=oben?t*2.6-.3+(r()-.5)*.5:(r()-.5)*.75,y=oben?3.55+Math.sin(t*3)*.35+(r()-.5)*.75-t*.5:.5+t*3.3,z=.12+r()*(oben?.55:.25);
     zweig(b,{m:k_.m,uv:[u0,v0,u1,v0+(v1-v0)*.68]},[x,y,z],[(r()-.5)*1.8,(r()-.4)*1.5,.1],.5+r()*.35,1.57+(r()-.5)*.8,[x*.6,y-.3,-1])}return[[geo(h),M.holz],[geo(b),M.bluete]]};
  const sch=[1].map(n=>Schar('bougain'+n,[{bis:240,teile:ranke(n*11)}]));let n=0,letzt_=-9;
  lots.forEach((l,i)=>{if(i-letzt_<5)return;letzt_=i;const s=Math.sin(l.a),co=Math.cos(l.a),m=n++%2?-1:1,x=-m*(l.w/2-.55),vor=.45;lege(sch[0],l.x+co*x+s*vor,l.y,l.z-s*x+co*vor,l.a,m,.9+R()*.25,1)})}

 /* ================= Hafen: Poller und Boote am Kai ================= */
 {const r=c0.r,boote=['kutter','motorboot','segler'].map(n=>scharForm(n,M.boot,[[1,120,0],[2,1600,0]]));let n=0;
  for(let d=c0.a+40;d<c0.b-10;d+=7.5){const p=off(r,d,12.75);lege(poller,p.x,p.y+.98,p.z,0,1.15)}
  for(let d=c0.a+255;d<c0.b+10;d+=11+R()*9,n++){const t=on(r,()=>dirAt(d,new T.Vector3())),laengs=Math.atan2(t.x,t.z),art=[0,1,0,1,2,1][n%6];
   for(const[o,p_]of[[18+R()*4,1],[30+R()*16,.55],[55+R()*30,.3]]){if(R()>p_)continue;const p=off(r,d+R()*7,o);if(ground(p.x,p.z)>-1.6)continue;const a=(n*7+(o>25?1:0))%3;lege(boote[o>25?a:art],p.x,-.25,p.z,laengs+(o>25?R()*6:(R()<.5?0:Math.PI)+(R()-.5)*.25),((o>25?a:art)===2?.72:1)*(o>40?1.7:1.45))}}
  /* Stege vom Kai ins Wasser, mit Pollern */
  const steg=netz();for(let d=c0.a+300;d<c0.b-30;d+=74){const t=on(r,()=>dirAt(d,new T.Vector3())),p=off(r,d,13),q=off(r,d,34),F={x:(p.x+q.x)/2,y:0,z:(p.z+q.z)/2,s:Math.sin(Math.atan2(-t.z,t.x)),c:Math.cos(Math.atan2(-t.z,t.x))};kasten(steg,F,0,.45,0,3,.35,21,'#b08a62');
    for(let z=-9;z<=9;z+=6)for(const x of[-1.35,1.35]){kasten(steg,F,x,-2.5,z,.28,3.55,.28,'#7a5c40')}}
  fest(steg,M.holz,true,1600)}
 for(const z of zellen.values()){fest(z.dach,M.ziegel,true);fest(z.giebel,M.giebel,false);fest(z.innen,M.innen,false,350);fest(z.deko,M.holz,false,600);fest(z.gruen,M.laub,false,200)}
 K.glowM.push(M.innen,M.glas);
 baueScharen()};

/* ================= Umschalten ================= */
const raeume=()=>{const{S,views,wald}=K,weg=new Set();
 for(const o of[...ALT.haus,...ALT.moebel]){S.remove(o);weg.add(o);if(o.isInstancedMesh)o.dispose();else o.geometry.dispose()}
 let n=0;for(const v of views)if(!weg.has(v.o))views[n++]=v;views.length=n;ALT.haus.length=ALT.moebel.length=0;
 /* die gemalten Bäume und Palmen der Stadt aus den Waldstücken nehmen */
 const orte=new Set(K.baeume.map(q=>Math.round(q.x)+','+Math.round(q.z)));
 for(const p of wald.patches){let t=false;for(let i=0;i<p.n;i++){const o=i*16;if(orte.has(Math.round(p.mx[o+12])+','+Math.round(p.mx[o+14]))){for(const k of[0,1,2,4,5,6,8,9,10])p.mx[o+k]=0;t=true}}if(t)p.far.instanceMatrix.needsUpdate=true}
};
let G_=null;
const tick=e=>{if(!K||stand<0)return;
 if(!stand){if(Math.hypot(e.x+60,e.z-2055)>1500)return;stand=1;
  Promise.all([ASSETS.hole('hafen'),ASSETS.hole('gemeinsam')]).then(([G,Gem])=>{if(!G||!Gem){stand=-1;return}try{G_=G;bau(G,Gem);raeume();stand=2;letzt=null;K.licht()}catch(x){stand=-1;console.error('Hafenstadt:',x);self.leistung?.notiere?.('Hafenstadt',x)}});return}
 if(stand<2)return;const d=K.fein.detail;if(letzt&&letzt.d===d&&Math.hypot(e.x-letzt.x,e.z-letzt.z)<6)return;letzt={x:e.x,z:e.z,d};fuelle(e,[.55,.7,.85,1,1.15][d])};
return{an,baeume,becken,tiefer,alt,start,tick,stand:()=>stand}})();

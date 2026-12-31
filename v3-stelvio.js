/* V3, Pilot Stelvio: Kalkfels, Grate, Straßenrand und Almwiese. Alles gilt nur, wo PILOT.bei(x,z)[0] > 0 ist, anderswo ändert sich nichts. ?v3=-fels,-grat,-rand,-wiese schaltet Teile ab.
   STELVIO.form(x,z,y,d)   Gelände ab 55 m Abstand zur Straße: gezackte Grate, Rinnen, Stufen. Gelände und Straße näher dran bleiben unverändert
   STELVIO.boden(s)        Eingriff in den Boden-Shader: Kalk von drei Seiten, Schutt, Almwiese, Schnee mit durchbrechendem Fels
   STELVIO.start({…})      Felswände, Brocken, Latschen, Gras, Blumen, Leitplanken und Pfosten rund um den Fahrer, je Sorte ein Zeichenaufruf */
self.STELVIO=(()=>{
const T=self.THREE,an=s=>self.PILOT?.mit(s);
const glatt=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,k)=>a+(b-a)*k;
/* Eigener Zufall und eigenes Rauschen, die Welt würfelt nicht mit */
const h2=(i,j,s=0)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s,2246822519)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z,s=0)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u*=u*(3-2*u);v*=v*(3-2*v);return mix(mix(h2(i,j,s),h2(i+1,j,s),u),mix(h2(i,j+1,s),h2(i+1,j+1,s),u),v)};
/* Anteil Stelvio, auf einem Raster von 64 m gemerkt: PILOT.bei rechnet die Landschaften, das ist je Geländepunkt zu teuer */
const W=new Map(),ecke=(i,j)=>{const k=i*65536+j;let v=W.get(k);if(v===undefined){v=self.PILOT.bei(i*64,j*64)[0];if(v>0||W.size<20000)W.set(k,v)}return v};
let bereit=false; // erst wenn PILOT die Landschaften kennt
const anteil=(x,z)=>{if(!bereit||z<10000||z>26000||x<-8000||x>8000)return 0;const i=Math.floor(x/64),j=Math.floor(z/64),u=x/64-i,v=z/64-j;return mix(mix(ecke(i,j),ecke(i+1,j),u),mix(ecke(i,j+1),ecke(i+1,j+1),u),v)};
const ist=(x,z)=>anteil(x,z)>.5;

/* ================= Gelände ================= */
const grat=(x,z,s)=>{const v=1-Math.abs(vn(x,z,s)*2-1);return v*v};
const form=(x,z,y,d)=>{if(d<=55||!an('grat'))return y;const w=anteil(x,z);if(w<=0)return y;
 const X=x+(vn(x/130,z/130,3)-.5)*90,Z=z+(vn(x/130,z/130,4)-.5)*90,nah=glatt(d,55,150)*w,weit=glatt(d,170,520)*w;
 // Grate: Kämme mit Nebenkämmen. Rinnen: schmale, scharfe Furchen
 const a=grat(X/230,Z/230,11),b=grat(X/83,Z/83,12),c=grat(X/31,Z/31,13);
 let h=y+nah*((a-.45)*34+(b*a-.2)*22+(c*b-.12)*8-Math.pow(grat((X+Z*.4)/57,(Z-X*.4)/150,14),3)*13);
 h+=weit*Math.pow(grat(X/470,Z/470,15),2)*(60+45*b);
 // Gestufte Bänke in gemeinsamer Neigung: flaches Band, darunter eine Stufe
 const st=26,t=(h+x*.16+z*.07)/st,f=t-Math.floor(t),stufe=h+(glatt(f,.5,.92)-f)*st,m=nah*glatt(vn(x/170,z/170,16),.38,.62);
 return mix(h,stufe,m*.85)};

/* ================= Texturen: erst ein Platzhalter, die echten kommen, wenn jemand in die Nähe fährt ================= */
const leer=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return{value:t}};
const U={stK:leer(140,134,122),stKn:leer(128,128,230),stS:leer(130,120,100),stW:leer(100,110,50)};
let gruppe=null,gemein=null,laedt=null,fehlt=false;
const lade=()=>laedt??=Promise.all([ASSETS.hole('stelvio'),ASSETS.hole('gemeinsam')]).then(async([s,g])=>{if(!s||!g){fehlt=true;return}const b=[s.bild('kalk'),s.bild('kalk','n'),s.bild('schutt'),g.bild('wiese')];for(const n of['zink','pfosten'])s.bild(n);for(const n of['gras','kraut','zweige'])g.bild(n);
 await new Promise(ok=>setTimeout(ok,0));await ASSETS.ruhig();U.stK.value=b[0];if(b[1])U.stKn.value=b[1];U.stS.value=b[2];U.stW.value=b[3];gruppe=s;gemein=g});

/* ================= Kalkfels im Shader: von drei Seiten, eine gemeinsame Schichtneigung für Gelände und Blöcke ================= */
const KALK=`uniform sampler2D stK,stKn;
vec3 stBlend(vec3 n){vec3 b=abs(n);b*=b;b*=b;b*=b;return b/(b.x+b.y+b.z);}
vec3 stSchicht(vec3 p){return vec3(p.x,p.y+p.x*.16+p.z*.07,p.z);}
vec3 stTri(sampler2D t,vec3 p,vec3 dx,vec3 dy,vec3 b,float m){vec3 c=vec3(0.);
 if(b.x>.02)c+=b.x*textureGrad(t,p.zy/m,dx.zy/m,dy.zy/m).rgb;else c+=b.x*vec3(.55);
 if(b.z>.02)c+=b.z*textureGrad(t,p.xy/m+.37,dx.xy/m,dy.xy/m).rgb;else c+=b.z*vec3(.55);
 if(b.y>.02)c+=b.y*textureGrad(t,p.xz/(m*1.7)+.61,dx.xz/(m*1.7),dy.xz/(m*1.7)).rgb;else c+=b.y*vec3(.55);
 return c;}
/* Farbe und Störung der Normalen in Weltrichtungen. fein: unter .5 nur ein Maßstab */
vec3 stFels(vec3 w,vec3 n,vec3 dx,vec3 dy,float fein,float dist,out vec3 bump){vec3 p=stSchicht(w),a=stSchicht(dx),c=stSchicht(dy),b=stBlend(n);bump=vec3(0.);
 vec3 f=stTri(stK,p,a,c,b,27.);float l=dot(f,vec3(.33));
 vec3 g=stTri(stK,p.zyx+vec3(31.,7.,13.),a.zyx,c.zyx,b.zyx,109.);l*=.45+1.9*dot(g,vec3(.33));
 if(fein>.5){float nah=1.-smoothstep(40.,160.,dist);if(nah>0.){float d=dot(stTri(stK,p+vec3(5.,2.,9.),a,c,b,6.3),vec3(.33));l*=mix(1.,-.05+4.2*d,nah*.85);float e_=dot(stTri(stK,p.zyx+vec3(2.,11.,5.),a.zyx,c.zyx,b.zyx,2.3),vec3(.33));l*=mix(1.,.5+2.*e_,nah*nah);}
  vec3 nx=textureGrad(stKn,p.zy/27.,a.zy/27.,c.zy/27.).xyz*2.-1.,nz=textureGrad(stKn,p.xy/27.+.37,a.xy/27.,c.xy/27.).xyz*2.-1.;
  bump=b.x*vec3(0.,-nx.y,nx.x)+b.z*vec3(nz.x,-nz.y,0.);
  vec3 mx=textureGrad(stKn,p.zy/6.3,a.zy/6.3,c.zy/6.3).xyz*2.-1.,mz=textureGrad(stKn,p.xy/6.3+.2,a.xy/6.3,c.xy/6.3).xyz*2.-1.;
  bump=bump*1.5+(b.x*vec3(0.,-mx.y,mx.x)+b.z*vec3(mz.x,-mz.y,0.))*nah;}
 // Bänke und senkrechte Klüfte: erst sie machen aus der Fläche eine Wand
 {float wg=1.-smoothstep(250.,700.,dist),y_=p.y/6.2+g.r*5.,f=fract(y_),h=fract(sin(floor(y_)*91.7)*4375.5);
  l*=1.+wg*((h-.5)*.35+.22*smoothstep(.55,.82,f)*(1.-smoothstep(.82,.86,f))-.55*smoothstep(.84,.9,f)*(1.-smoothstep(.93,1.,f))*(.35+.65*h));
  float kl=(b.x*textureGrad(stK,p.yz/14.,a.yz/14.,c.yz/14.).g+b.z*textureGrad(stK,p.yx/14.+.53,a.yx/14.,c.yx/14.).g)/max(b.x+b.z,.01);l*=mix(1.,smoothstep(.05,.24,kl)*.6+.55,wg*(b.x+b.z));}
 // Kalk: helles Grau, in den Fugen kühl, stellenweise ockrig
 l=pow(clamp(l*2.7,0.,1.5),1.35);
 vec3 farbe=mix(vec3(.085,.095,.11),vec3(.46,.44,.39),clamp(l,0.,1.));farbe=mix(farbe,vec3(.60,.58,.53),clamp((l-1.)*2.5,0.,1.));
 return mix(farbe,farbe*vec3(1.12,1.,.82),smoothstep(.5,.75,dot(g,vec3(.33))));}
`;

const boden=s=>{if(!an('fels'))return;Object.assign(s.uniforms,U);const tausch=(a,b)=>{if(!s.fragmentShader.includes(a))console.warn('Stelvio: Stelle fehlt: '+a.slice(0,50));s.fragmentShader=s.fragmentShader.replace(a,()=>b)};
 s.vertexShader='attribute float st;varying float vSt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSt=st;');
 tausch('varying vec3 vW,vN;',`varying vec3 vW,vN;varying float vSt;uniform sampler2D stS,stW;
${KALK}`);
 tausch('diffuseColor.rgb*=mix(mix(bo,fe,rw),sd,sw);',`if(vSt>.004){vec3 bu;float nz=(n3.r-.5)*.2+(n1.g-.5)*.16+(n3.g-.5)*.1;
    // Fels ab etwa 40 Grad, dazwischen schräge Wiesenbänder
    float fr=smoothstep(.80,.72,an.y+nz-max(-hohl,0.)*.1);
    float band=smoothstep(.35,.8,sin((vW.y+vW.x*.16+vW.z*.07)*.27+n1.r*9.+n3.g*2.))*smoothstep(.45,.62,an.y+(g1-.5)*.25);fr*=1.-band*.92;
    vec3 fels=fr>.003?stFels(vW,no,dX,dY,fein,dist,bu):vec3(0.);
    // Schutt: unter den Wänden, in Zungen die Rinnen hinunter
    float zunge=smoothstep(.48,.62,n1.g*.45+n3.r*.3+n2.g*.25+hohl*.18+(g1-.5)*.25*nearK);
    float su=smoothstep(.93,.86,an.y+nz*.4)*zunge*(1.-fr);su=max(su,kw*.8*(1.-fr));
    vec3 s1=textureGrad(stS,q/4.3,dX.xz/4.3,dY.xz/4.3).rgb,s2=textureGrad(stS,q/17.+.3,dX.xz/17.,dY.xz/17.).rgb;
    float sl=dot(s1,vec3(.33))*.6+dot(s2,vec3(.33))*.4;vec3 schut=mix(vec3(.08,.085,.085),vec3(.56,.53,.47),smoothstep(.04,.42,sl));
    // Almwiese: Grün nach der Art Direction, Zeichnung aus der Wiesentextur in zwei Größen
    vec3 w1=textureGrad(stW,q/2.6,dX.xz/2.6,dY.xz/2.6).rgb,w2=textureGrad(stW,mat2(.8,.6,-.6,.8)*q/14.,mat2(.8,.6,-.6,.8)*dX.xz/14.,mat2(.8,.6,-.6,.8)*dY.xz/14.).rgb;
    float wl=mix(1.,.55+dot(w1,vec3(.33))*2.4,.7*(1.-smoothstep(50.,220.,dist)))*(.5+dot(w2,vec3(.33))*2.8);
    float trk=smoothstep(.5,.72,n1.g*.6+n3.g*.4+steil*.5);
    vec3 alm=mix(vec3(.160,.220,.052),vec3(.240,.245,.080),trk)*wl*(.82+.36*n2.r);
    alm=mix(alm,vec3(.075,.135,.035),smoothstep(.56,.72,n3.r*.6+n1.r*.4+hohl*.1));           // satte Flecken
    alm=mix(alm,schut*.75,smoothstep(.70,.80,n3.g*.5+n1.r*.5+(g1-.5)*.4)*.55*smoothstep(.97,.90,an.y)); // Steiniges
    vec3 bs=mix(alm,schut,su),kp=vec3(0.);
    if(fr>.003)kp=bu*.9;
    float k=smoothstep(.0,.6,vSt);bo=mix(bo,bs,k);fe=mix(fe,fels,k);rw=mix(rw,fr,k);kipp=mix(kipp*1.,mix(kipp*(1.-su*.5),kp,fr),k);}
   diffuseColor.rgb*=mix(mix(bo,fe,rw),sd,sw);`);
 tausch('if(sn>0.){vec3 we=vec3(.80,.85,.92)*(.95+.07*g2);',`vec3 stB=vec3(0.);float stN=0.;
   if(vSt>.004&&sn>0.){ // Fels und Schutt brechen durch die Decke, vor allem an Kanten und wo es steil ist
    float halt=an.y+(n3.g-.5)*.34+(n1.g-.5)*.22+(rinne-.5)*.35+hohl*.22+(g1-.5)*.16*nearK;
    sn=mix(sn,sn*smoothstep(.70,.80,halt),smoothstep(.0,.6,vSt));stN=smoothstep(.0,.6,vSt);
    if(fein>.5){vec3 n_=textureGrad(stKn,q/31.,dX.xz/31.,dY.xz/31.).xyz*2.-1.;stB=vec3(n_.x,0.,n_.y)*.22*stN;}}
   if(sn>0.){vec3 we=vec3(.80,.85,.92)*(.95+.07*g2)*mix(1.,.74+.3*smoothstep(.3,.7,n3.g*.6+n3.r*.4)+.1*(g1-.5),stN);`);
 tausch('diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);}','diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);kipp+=stB*sn;}')};

/* ================= Rund um den Fahrer ================= */
const start=o=>{const{S,ground,away,frei,snowy,snowU,GL,Fein,feinU}=o;bereit=true;if(!self.PILOT?.an)return nichts;
 const clock=o.clock,V=new T.Vector3(),Q=new T.Quaternion(),Q2=new T.Quaternion(),E=new T.Euler(),M=new T.Matrix4(),SK=new T.Vector3(),C=new T.Color(),hoch=new T.Vector3(0,1,0);
 /* Fels: derselbe Kalk wie im Boden, Schnee bleibt obenauf liegen */
 const felsM=new T.MeshLambertMaterial({vertexColors:false});felsM.onBeforeCompile=s=>{Object.assign(s.uniforms,U,snowU,{fein:feinU});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vN;').replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 f=vec4(transformed,1.);vec3 m=objectNormal;
  #ifdef USE_INSTANCING
  f=instanceMatrix*f;m=mat3(instanceMatrix)*m;
  #endif
  vW=(modelMatrix*f).xyz;vN=mat3(modelMatrix)*m;}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vN;uniform float fein;'+GL.snow+KALK).replace('#include <color_fragment>',`#include <color_fragment>
  vec3 stB,stn=normalize(vN);{vec3 dx=dFdx(vW),dy=dFdy(vW);float dist=length(vW-cameraPosition);
  diffuseColor.rgb*=stFels(vW,stn,dx,dy,fein,dist,stB)*1.04;
  float sn=snowOf(vW,0.)*smoothstep(.45,.75,stn.y+stB.y*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.91),sn);
  float moos=smoothstep(.72,.95,stn.y+stB.y*.4)*(1.-sn)*smoothstep(.35,.65,sin(vW.x*.19+vW.z*.11)*sin(vW.z*.23-vW.x*.07)*.5+.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.14,.035),moos*.85);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(stB*.9,0.)).xyz);')};felsM.customProgramCacheKey=()=>'stfels';
 /* Karten aus den Atlanten: Gras und Kraut als gekreuzte Rechtecke, je Instanz ein Feld des Atlas */
 const kreuz=()=>{const p=[],u=[],n=[],ix=[];for(let k=0;k<2;k++){const a=k*Math.PI/2,c=Math.cos(a)*.5,s=Math.sin(a)*.5,o=p.length/3;p.push(-c,0,-s,c,0,s,-c,1,-s,c,1,s);u.push(0,1,1,1,0,0,1,0);for(let i=0;i<4;i++)n.push(0,1,0);ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g};
 const windig=(m,feld)=>{m.onBeforeCompile=s=>{s.uniforms.stT=clock;if(feld){s.vertexShader='attribute vec4 feld;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=mix(feld.xy,feld.zw,uv);')}
   s.vertexShader='uniform float stT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   {float w=sin(stT*1.7+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23)*.05*max(position.y,0.);transformed.x+=w;transformed.z+=w*.6;}
   #endif`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))};m.customProgramCacheKey=()=>'stkarte'+(feld?1:0);return m};
 /* Latsche: ein flacher Dom aus Zweigkarten der Bergkiefer */
 const latsche=karten=>{const k=karten.filter(c=>c.name==='mugo'),p=[],u=[],n=[],col=[],ix=[],N=44;
  for(let i=0;i<N;i++){const c=k[i%k.length],t=(i+.5)/N,a=i*2.39996,r=Math.sqrt(t),aus=new T.Vector3(Math.cos(a),0,Math.sin(a));
   const fuss=new T.Vector3(aus.x*r*.55,.04+(1-r)*.22,aus.z*r*.55),dir=new T.Vector3(aus.x*(.25+r*.9),1.15-r*.75+h2(i,1)*.25,aus.z*(.25+r*.9)).normalize(),L=.55+h2(i,2)*.3;
   const q=new T.Vector3().crossVectors(dir,hoch).normalize().applyAxisAngle(dir,(h2(i,3)-.5)*2.2).multiplyScalar(L*c.m[0]*.62),o=p.length/3,[u0,v0,u1,v1]=c.uv,h=.55+(1-r)*.45+h2(i,4)*.2;
   for(const[s,e]of[[-1,0],[1,0],[-1,1],[1,1]]){const v=fuss.clone().addScaledVector(q,s).addScaledVector(dir,e*L);p.push(v.x,v.y,v.z);u.push(s<0?u0:u1,e?v0:v1);const m=new T.Vector3(v.x,v.y*.6+.55,v.z).normalize();n.push(m.x,m.y,m.z);const l=h*(e?1.15:.6);col.push(l,l,l)}
   ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();for(const[a,d,z]of[['position',p,3],['uv',u,2],['normal',n,3],['color',col,3]])g.setAttribute(a,new T.Float32BufferAttribute(d,z));g.setIndex(ix);return g};

 /* ---- Sorten: je eine InstancedMesh ---- */
 const sorten={},neu=(name,g,m,max,schatten,feld)=>{const I=new T.InstancedMesh(g,m,max);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=schatten;I.receiveShadow=true;I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.setColorAt(0,C.set(0xffffff));
  if(feld){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('feld',a)}I.matrixAutoUpdate=false;S.add(I);return sorten[name]={I,max,n:0,feld}};
 const WAENDE=['wand1','wand2','wand3'],BROCKEN=['brocken1','brocken2','brocken3'],KARTEN={};
 let gebaut=false,zink=null;const baue=()=>{gebaut=true;const s=gruppe,g=gemein;
  for(const f of WAENDE){neu(f+'n',s.netz(f,1),felsM,14,true);neu(f+'f',s.netz(f,2),felsM,100,false)}
  for(const f of BROCKEN){neu(f+'n',s.netz(f,1),felsM,34,true);neu(f+'f',s.netz(f,2),felsM,130,false)}
  const std=(n,o)=>{const m=new T.MeshStandardMaterial({map:n,...o});return m};
  zink=std(s.bild('zink'),{color:0xe4e2dc,metalness:.3,roughness:.45,envMapIntensity:.8,side:T.DoubleSide});neu('planken',s.netz('planke',0),zink,50,true);neu('plankef',s.netz('planke',1),zink,260,false);
  neu('pfosten',s.netz('pfosten',0),std(s.bild('pfosten'),{roughness:.7}),300,false);
  const gr=g.bild('gras'),kr=g.bild('kraut');KARTEN.gras=g.karten('gras');KARTEN.kraut=g.karten('kraut');
  for(const t of[gr,kr])t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  neu('gras',kreuz(),windig(new T.MeshLambertMaterial({map:gr,alphaTest:.3,side:T.DoubleSide}),true),8000,false,true);
  neu('kraut',kreuz(),windig(new T.MeshLambertMaterial({map:kr,alphaTest:.4,side:T.DoubleSide}),true),1200,false,true);
  neu('latsche',latsche(g.karten('zweige')),windig(new T.MeshLambertMaterial({map:g.bild('zweige'),vertexColors:true,alphaTest:.35,side:T.DoubleSide})),200,false)};

 /* ---- Zellen: feste Plätze, aus dem Ort allein gewürfelt ---- */
 const neigung=(x,z,e)=>{const gx=(ground(x+e,z)-ground(x-e,z))/(2*e),gz=(ground(x,z+e)-ground(x,z-e))/(2*e);return[gx,gz,Math.hypot(gx,gz)]};
 const satz=(f,x,y,z,drehung,sx,sy,sz,kipp=0,roll=0,farbe=1,extra)=>{Q.setFromEuler(E.set(kipp,drehung,roll,'YXZ'));M.compose(V.set(x,y,z),Q,SK.set(sx,sy,sz));return{f,x,z,gr:sx,m:M.toArray(new Float32Array(16)),c:farbe,...extra}};
 /* Fels: Zellen von 96 m, ein Versuch je 11 m. Die Wand steht längs zum Hang, mit der Vorderseite talwärts, und steckt tief drin */
 const felsZelle=function*(ci,cj){const L=[],G=96,a=15,n=Math.ceil(G/a);
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;if(anteil(x,z)<r(3)*.6+.3)continue;const w=away(x,z);if(w<8.5)continue;
    const[gx,gz,s]=neigung(x,z,7);if(s<.34)continue;const ux=gx/(s||1),uz=gz/(s||1),dreh=Math.atan2(-ux,-uz),y=ground(x,z);
    const wand=vn(x/74,z/74,21)*.65+vn(x/27,z/27,22)*.35; // Felsbänder und Wiese dazwischen
    if(s>.6&&wand>.3&&(ground(x+ux*22,z+uz*22)-ground(x-ux*14,z-uz*14))/36>.5){const oben=(ground(x+ux*16,z+uz*16)-y)/16,krone=oben<s*.55;if(oben<0&&s<.9)continue; // Kante: dort größer und höher, damit die Silhouette bricht
      const f=WAENDE[r(4)*3|0],halb=f==='wand2'?7.3:f==='wand1'?5.2:4.1;let k=1.25+r(5)*r(5)*1.5+(krone?.1:0)+(wand-.4)*.9;k=Math.min(k,(w-5.6)/2.7,2.5);if(k<.45)continue;
      const drin=Math.min(.6*k,w*.1),px=x+ux*drin,pz=z+uz*drin,tief=Math.min(y,ground(px-uz*halb*k*.6,pz+ux*halb*k*.6),ground(px+uz*halb*k*.6,pz-ux*halb*k*.6),ground(px-ux*2.4*k,pz-uz*2.4*k));if(!frei(x,z,k*3))continue;
      L.push(satz(f,px,tief-k*(krone?.3:.9),pz,dreh+(r(6)-.5)*.6,k,k*(.75+r(7)*.55),k*(.85+r(8)*.35),-(.12+r(9)*.24),(r(10)-.5)*.16-.1,.86+r(11)*.28));
      for(let q=0;q<3;q++){const d=(r(100+q)-.5)*15,h=(r(110+q)-.35)*13,bx=x-uz*d+ux*h/Math.max(s,.7),bz=z+ux*d+uz*h/Math.max(s,.7),bk=.8+r(120+q)*r(120+q)*2,bw=away(bx,bz);if(bw<6.8+bk*1.1||!frei(bx,bz,bk*1.5))continue;const[,,bs]=neigung(bx,bz,3);if(bs<.5)continue;const tf=Math.min(bs,2.2);
        L.push(satz(BROCKEN[r(130+q)*3|0],bx+ux*bk*.45,ground(bx,bz)-bk*(.45+.4*tf),bz+uz*bk*.45,dreh+(r(140+q)-.5)*.9,bk*1.25,bk*(.8+r(150+q)*.7),bk*.9,-.25-r(160+q)*.3,(r(170+q)-.5)*.5-.15,.88+r(180+q)*.25))}
      if(r(12)<.5){const d=(r(13)-.5)*14,bx=x-ux*(3+r(14)*8)-uz*d,bz=z-uz*(3+r(14)*8)+ux*d,bk=.6+r(15)*r(15)*2.4;if(away(bx,bz)>7.5+bk*1.4&&frei(bx,bz,bk*2))L.push(satz(BROCKEN[r(16)*3|0],bx,ground(bx,bz)-bk*.45,bz,r(17)*6.3,bk,bk*(.7+r(18)*.5),bk,(r(19)-.5)*.6,(r(20)-.5)*.6,.85+r(21)*.3))}}
    else{ // Schutt unter Wänden, sonst einzelne Blöcke in der Wiese
      const ueber=(ground(x+ux*26,z+uz*26)-y)/26,schutt=ueber>.62&&s<.85;if(!schutt&&!(r(4)<.11&&s>.36))continue;
      for(let q=0,m=schutt?3:1+(r(5)*3|0);q<m;q++){const d=q?2.5+r(30+q)*5:0,t=r(40+q)*6.3,bx=x+Math.cos(t)*d,bz=z+Math.sin(t)*d,bk=q?.28+r(50+q)*.5:schutt?.5+r(6)*.9:.7+r(6)*r(6)*2;if(away(bx,bz)<7+bk*1.4||!frei(bx,bz,bk*2))continue;
        L.push(satz(BROCKEN[(r(60+q)*3)|0],bx,ground(bx,bz)-bk*(schutt?.3:.4),bz,r(70+q)*6.3,bk,bk*(.6+r(80+q)*.45),bk,(r(90+q)-.5)*.7,(r(91+q)-.5)*.7,.9+r(92+q)*.25))}}
   }yield}
  return L};
 /* Latschen: Nester am Hang und hinter der Leitplanke. Zellen wie beim Fels */
 const buschZelle=function*(ci,cj){const L=[],G=96,n=22;
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+100),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;
    const nest=vn(x/38,z/38,23)*.7+vn(x/13,z/13,24)*.3;if(nest<.52||r(3)>(nest-.52)*7||anteil(x,z)<.5)continue;const w=away(x,z);if(w<7.2)continue;const[gx,gz,s]=neigung(x,z,3);if(s>1.15)continue;const y=ground(x,z);if(snowy(x,z,y)>.45)continue;
    const k=Math.min(.85+r(4)*1.3,(w-5.4)/1.3);if(!frei(x,z,k))continue;
    L.push(satz('latsche',x,y-.12-s*.2*k,z,r(5)*6.3,k*1.25,k*(.75+r(6)*.35),k*1.25,0,0,.75+r(7)*.4))}yield}
  return L};
 /* Gras und Blumen: Zellen von 24 m, nur nah */
 const grasZelle=function*(ci,cj){const L=[],G=24,a=Fein.detail>1?.78:1.3,n=Math.ceil(G/a),kg=KARTEN.gras,kk=KARTEN.kraut,art=(l,s)=>l.filter(c=>c.name.startsWith(s)),
   alpin=[...art(kg,'alpine'),...art(kg,'lush')],trocken=art(kg,'dry'),saat=art(kg,'seeding'),blumen=['daisy','arnica','gentian','alpine-rose'].map(s=>art(kk,s)),busch=[...art(kk,'grass'),...art(kk,'dry-grass')];
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+200),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n,w=away(x,z);if(w<4.55)continue;
    const fleck=vn(x/7,z/7,25)*.65+vn(x/2.4,z/2.4,26)*.35,rand=glatt(w,4.6,7.5);if(r(3)>.25+fleck*1.1&&rand>.5||anteil(x,z)<r(4))continue;
    const y=ground(x,z),[,,s]=neigung(x,z,1.2);if(s>.82||snowy(x,z,y)>.2+r(5)*.3)continue;
    const insel=vn(x/11,z/11,27),blume=insel>.63&&r(6)<(insel-.63)*2.6&&w>5.2;
    if(blume){const l=blumen[(vn(x/23,z/23,28)*7+r(7)*.7|0)%4],c=l[r(8)*l.length|0],h=(.3+r(9)*.3);L.push(satz('kraut',x,y-.03,z,r(10)*6.3,h*1.15,h,h*1.15,0,0,1,{feld:c}))}
    const l=fleck>.62&&r(11)<.3?saat:vn(x/17,z/17,29)>.74&&r(22)<.6?trocken:alpin,c=l[r(12)*l.length|0],h=mix(.12,.2+fleck*fleck*.34,rand)*(.8+r(13)*.5),b=h*c.m[0]/c.m[1]*1.15;
    L.push(satz('gras',x,y-.04,z,r(14)*6.3,Math.max(b,.3),h,Math.max(b,.3),0,0,.85+r(15)*.3,{feld:c.uv,duerr:l!==alpin}));
    if(r(16)<.012&&w>6){const c2=busch[r(17)*busch.length|0];L.push(satz('kraut',x+.3,y-.04,z+.2,r(18)*6.3,.8,.55,.8,0,0,1,{feld:c2}))}
   }yield}
  return L};

 /* ---- Verwalten ---- */
 const lagen=[{G:96,weit:()=>[260,380,600,850,950][Fein.detail],bau:felsZelle,Z:new Map()},{G:96,weit:()=>[90,130,230,340,380][Fein.detail],bau:buschZelle,Z:new Map()},{G:24,weit:()=>[26,34,55,75,88][Fein.detail],bau:grasZelle,Z:new Map()}];
 let arbeit=null,ox=1e9,oz=0,stufe=-1,frisch=true,aktiv=false;
 const abstand=(L,i,j,e)=>Math.hypot(Math.max(0,i*L.G-e.x,e.x-(i+1)*L.G),Math.max(0,j*L.G-e.z,e.z-(j+1)*L.G));
 const naechste=e=>{for(const L of lagen){const w=L.weit();let m=w,b=null;for(let i=Math.floor((e.x-w)/L.G);i<=(e.x+w)/L.G;i++)for(let j=Math.floor((e.z-w)/L.G);j<=(e.z+w)/L.G;j++){const d=abstand(L,i,j,e);if(d<m&&!L.Z.has(i+','+j)){m=d;b=[i,j]}}
   if(b)return{L,k:b[0]+','+b[1],i:b[0],j:b[1],d:m,g:L.bau(...b)}}return null};
 const schreibe=(s,t,farbe)=>{if(!s||s.n>=s.max)return;const o=s.n++;s.I.instanceMatrix.array.set(t.m,o*16);const F=s.I.instanceColor.array;F[o*3]=farbe[0];F[o*3+1]=farbe[1];F[o*3+2]=farbe[2];if(s.feld)s.I.geometry.attributes.feld.array.set(t.feld,o*4)};
 const fuelle=e=>{for(const n in sorten)sorten[n].n=0;const det=Fein.detail,[rocks,busch,gras]=lagen;
  for(const L of[rocks,busch,gras]){const w=L.weit();const nach=[];for(const[k,z]of L.Z){const d=abstand(L,z.i,z.j,e);if(d>w+120)L.Z.delete(k);else if(d<=w)nach.push([Math.hypot((z.i+.5)*L.G-e.x,(z.j+.5)*L.G-e.z),z])}
   nach.sort((a,b)=>a[0]-b[0]);for(const[,z]of nach){for(const t of z.l){const q=Math.hypot(t.x-e.x,t.z-e.z);
     if(L===rocks){if(q>w||q>150&&t.gr<.9||q>330&&t.gr<1.7)continue;const nah=q<[40,60,90,140,170][det];schreibe(sorten[t.f+(nah?'n':'f')],t,[t.c,t.c,t.c])}
     else if(q<w){const c=t.c,f=t.f==='gras'?(t.duerr?[c*.62,c*.78,c*.55]:[c*.9,c*.98,c*.72]):t.f==='latsche'?[c*.72,c*.92,c*.66]:[1,1,1];
      if(t.f!=='latsche'&&q>w*(.6+.4*h2(t.x*8|0,t.z*8|0,7)))continue;schreibe(sorten[t.f],t,f)}}}}
  for(const t of planken.values()){const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<[150,220,350,500,600][det])schreibe(sorten[q<45?'planken':'plankef'],t,[1,1,1])}
  for(const t of pfosten.values()){const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<400)schreibe(sorten.pfosten,t,[1,1,1])}
  aktiv=false;for(const n in sorten){const{I,n:c,feld}=sorten[n];I.count=c;I.visible=c>0;if(!c)continue;aktiv=true;for(const[a,z]of[[I.instanceMatrix,16],[I.instanceColor,3],...feld?[[I.geometry.attributes.feld,4]]:[]]){a.clearUpdateRanges();a.addUpdateRange(0,c*z);a.needsUpdate=true}}};
 let dreckig=false,uhr=0;
 api.dbg={sorten,lagen,ground,away,neigung};
 return{tick(e,sprung){const w=anteil(e.x,e.z),nah=w>0||anteil(e.x+400,e.z)>0||anteil(e.x-400,e.z)>0||anteil(e.x,e.z+400)>0||anteil(e.x,e.z-400)>0;
   if(!nah){if(aktiv){for(const n in sorten)sorten[n].I.visible=false;aktiv=false;ox=1e9}return}
   lade();if(!gruppe)return;if(!gebaut)baue();
   if(Fein.detail!==stufe){stufe=Fein.detail;zink.metalness=stufe?.3:0; // ohne Spiegelung wäre Metall dunkel
    for(const L of lagen)L.Z.clear();arbeit=null;frisch=true}
   if(sprung||Math.hypot(e.x-ox,e.z-oz)>60)frisch=true;
   const t0=performance.now(),zeit=frisch?250:1.5;
   while(performance.now()-t0<zeit){arbeit??=naechste(e);if(!arbeit){frisch=false;break}
    const r=arbeit.g.next();if(r.done){arbeit.L.Z.set(arbeit.k,{i:arbeit.i,j:arbeit.j,l:r.value});dreckig=true;if(frisch&&arbeit.d>(arbeit.L===lagen[2]?30:220))frisch=false;arbeit=null}}
   uhr++;if(Math.hypot(e.x-ox,e.z-oz)>8||dreckig&&uhr>12){ox=e.x;oz=e.z;dreckig=false;uhr=0;fuelle(e)}}}};

/* ================= Vom Straßenbau ================= */
var api;const planken=new Map(),pfosten=new Map(),nichts={tick(){}};
/* true: hier steht die neue Planke, das alte Band entfällt. Von Punkt i zum nächsten ein Stück, in der Länge angepasst */
const planke=(r,i,s)=>{if(fehlt||!an('rand'))return false;const p=r.P[i%r.N],q=r.P[(i+1)%r.N];if(!p||!q||!ist(p.x,p.z))return false;const n=r.right[i%r.N],m=r.right[(i+1)%r.N],
  a=new T.Vector3(p.x+n.x*s*4.85,p.y,p.z+n.z*s*4.85),b=new T.Vector3(q.x+m.x*s*4.85,q.y,q.z+m.z*s*4.85),d=b.clone().sub(a),l=d.length();if(l<.5||l>9)return true;
  // Die Vorderseite der Planke (lokal -z) zeigt zur Straße
  const x=d.clone().multiplyScalar(s<0?-1/l:1/l),z=new T.Vector3().crossVectors(x,new T.Vector3(0,1,0)).normalize(),y=new T.Vector3().crossVectors(z,x),M=new T.Matrix4().makeBasis(x,y,z);
  M.scale(new T.Vector3(l/4*1.01,1,1)).setPosition((a.x+b.x)/2,(a.y+b.y)/2-.04,(a.z+b.z)/2);planken.set((p.x*2|0)+','+(p.z*2|0)+s,{x:p.x,z:p.z,m:M.toArray(new Float32Array(16))});return true};
const pfahl=(p,n,o,y)=>{if(!an('rand')||!ist(p.x,p.z))return false;const x=p.x+n.x*o,z=p.z+n.z*o,M=new T.Matrix4().makeRotationY(Math.atan2(-n.z,n.x)+Math.PI/2).setPosition(x,y-.05,z);pfosten.set((x|0)+','+(z|0),{x,z,m:M.toArray(new Float32Array(16))});return true};
/* Die alten Halme, Farne und Kiesel weichen im Stelvio den Karten aus dem Atlas */
const ohne=(x,z)=>an('wiese')&&anteil(x,z)>h2(x*4|0,z*4|0,5)*.6+.2;
/* Schneewälle am Stelvio: Struktur statt Knete */
let schnee_=null;const schnee=basis=>{if(schnee_)return schnee_;const m=basis.clone();m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D stK,stKn,stS;').replace('#include <color_fragment>',`#include <color_fragment>
  {float a=texture2D(stS,vW.xz/13.).r,b=texture2D(stK,vec2(vW.x+vW.z,vW.y*3.)/17.).r,c=texture2D(stS,vW.xz/2.3).r;
  diffuseColor.rgb*=.66+.46*smoothstep(.14,.42,a*.6+b*.4)+.3*(c-.25);
  float dreck=smoothstep(.34,.52,a*.55+c*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.27),dreck*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175),smoothstep(.62,.8,b+c*.5)*.8);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 n_=texture2D(stKn,vW.xz/5.7).xyz*2.-1.;normal=normalize(normal+(viewMatrix*vec4(n_.x,0.,n_.y,0.)).xyz*.35);}')};m.customProgramCacheKey=()=>'stschnee';return schnee_=m};
return api={anteil,ist,form,boden,start,planke,pfahl,ohne,schnee}})();

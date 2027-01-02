/* V3, Pilot Stelvio: Kalkfels, Grate, Straßenrand und Almwiese. Alles gilt nur, wo PILOT.bei(x,z)[0] > 0 ist, anderswo ändert sich nichts. ?v3=-fels,-grat,-rand,-wiese schaltet Teile ab.
   STELVIO.form(x,z,y,d)   Gelände ab 55 m Abstand zur Straße: gezackte Grate, Rinnen, Stufen. Gelände und Straße näher dran bleiben unverändert
   STELVIO.boden(s)        Eingriff in den Boden-Shader: Kalk von drei Seiten, Schutt, Almwiese, Schnee mit durchbrechendem Fels
   STELVIO.start({…})      Felswände, Brocken, Latschen, Gras, Blumen, Leitplanken und Pfosten rund um den Fahrer, je Sorte ein Zeichenaufruf */
self.STELVIO=(()=>{
const T=self.THREE,an=s=>self.PILOT?.mit('stelvio')&&self.PILOT.mit(s);
const glatt=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,k)=>a+(b-a)*k;
/* Eigener Zufall und eigenes Rauschen, die Welt würfelt nicht mit */
const h2=(i,j,s=0)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s,2246822519)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z,s=0)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u*=u*(3-2*u);v*=v*(3-2*v);return mix(mix(h2(i,j,s),h2(i+1,j,s),u),mix(h2(i,j+1,s),h2(i+1,j+1,s),u),v)};
/* Anteil Stelvio, auf einem Raster von 64 m gemerkt: PILOT.bei rechnet die Landschaften, das ist je Geländepunkt zu teuer */
const W=new Float32Array(256*254).fill(-1),ecke=(i,j)=>{const k=(j-156)*256+i+126;let v=W[k];if(v<0){self.PILOT.bei(i*64,j*64,o_);v=W[k]=o_[0]}return v},o_=[0,0,0,0]; // ein Platz je Ecke im Kasten von anteil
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
const leer=(r,g,b,a=255)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,a]),1,1);t.needsUpdate=true;return{value:t}};
const U={stDa:{value:0},stHier:{value:0},stK:leer(140,134,122),stK2:leer(150,140,125),stKn:leer(128,128,230),stS:leer(130,120,100),stW:leer(100,110,50),stW2:leer(120,115,60)};
/* Bis alles da ist (und wenn etwas fehlt, auf Dauer) bleibt das alte Bild: stDa schaltet Fels, Ketten und Schneewälle erst dann ein, die alten Teile (vorlaeufig) verschwinden erst dann.
   Nach einem Fehlschlag ein neuer Versuch nach einer Minute */
let BILD=null,LEER=null,fort=false,takt=0; // Bilder in Uniforms, ihre einfarbigen Vertreter
let feinheit=0,natur=null,baumkit=null,gruppe=null,gemein=null,laedt=null,sperre=0,nachsaeen=null;const alt=[];
const weg=o=>{o.layers.disableAll();o.userData.fuss=null}; // Ebenen statt visible: das schalten andere bei jedem Bild um
const vorlaeufig=(S,setzen)=>{const n=S.children.length;setzen();for(const o of S.children.slice(n))gruppe?weg(o):alt.push(o)};
const teile=(S,spots,setzen,neu=t=>ist(t.x,t.z))=>{const a=[],n=[];for(const t of spots)(neu(t)?a:n).push(t);if(n.length)setzen(n);if(a.length&&!gruppe)vorlaeufig(S,()=>setzen(a))};
const lade=()=>{if(laedt||performance.now()<sperre)return;laedt=(async()=>{const[s,g]=await Promise.all([ASSETS.hole('stelvio'),ASSETS.hole('gemeinsam')]);if(!s||!g)throw Error('Gruppe fehlt');
 const b=[s.bild('kalk'),s.bild('kalk','n'),s.bild('schutt'),s.bild('lush'),s.bild('dry'),s.bild('kalk2')],k=[1,2,3].map(n=>s.bild('kette'+n));for(const n of['schiene','blumen'])s.bild(n);for(const n of['gras','zweige'])g.bild(n);
 if(!(await Promise.all([s.bereit(),g.bereit()])).every(Boolean))throw Error('Bilder fehlen');
 let nat=await ASSETS.hole('natur');if(nat){nat.bild('fichtenrinde');if(!await nat.bereit())nat=null}natur=nat; // ohne die Gruppe natur bleiben die gebauten Tannen
 k.forEach((t,i)=>{t.wrapT=T.ClampToEdgeWrapping;K['stP'+(i+1)].value=t});U.stK.value=b[0];if(b[1])U.stKn.value=b[1];U.stS.value=b[2];U.stW.value=b[3];U.stW2.value=b[4];U.stK2.value=b[5];U.stDa.value=1;BILD=[...Object.entries(U),...Object.entries(K)].filter(([k])=>k!=='stDa'&&k!=='stHier').map(([k,u])=>[u,u.value,LEER[k]]);gruppe=s;gemein=g;for(const o of alt)weg(o);alt.length=0;nachsaeen?.()})()
 .catch(e=>{console.warn('Stelvio:',e.message);laedt=null;sperre=performance.now()+60000})};

/* ================= Kalkfels im Shader: von drei Seiten, eine gemeinsame Schichtneigung für Gelände und Blöcke ================= */
const KALK=`uniform sampler2D stK,stK2,stKn;
vec3 stBlend(vec3 n){vec3 b=abs(n);b*=b;b*=b;return b/(b.x+b.y+b.z);}
vec3 stSchicht(vec3 p){return vec3(p.x,p.y+p.x*.16+p.z*.07,p.z);}
vec3 stTri(sampler2D t,vec3 p,vec3 dx,vec3 dy,vec3 b,float m){vec3 c=vec3(0.);
 if(b.x>.02)c+=b.x*textureGrad(t,p.zy/m,dx.zy/m,dy.zy/m).rgb;else c+=b.x*vec3(.55);
 if(b.z>.02)c+=b.z*textureGrad(t,p.xy/m+.37,dx.xy/m,dy.xy/m).rgb;else c+=b.z*vec3(.55);
 if(b.y>.02)c+=b.y*textureGrad(t,p.xz/(m*1.7)+.61,dx.xz/(m*1.7),dy.xz/(m*1.7)).rgb;else c+=b.y*vec3(.55);
 return c;}
/* Dasselbe ohne anisotrope Filterung, für die großen Flecken und das feine Korn: dort sieht man sie nicht, sie kostet aber das Doppelte. Schwache Richtungen fallen früher weg */
vec3 stTriL(sampler2D t,vec3 p,vec3 dx,vec3 dy,vec3 b,float m){float l=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-12))+log2(float(textureSize(t,0).x)/m);vec3 q=max(b-.07,0.);q/=q.x+q.y+q.z;vec3 c=vec3(0.);
 if(q.x>0.)c+=q.x*textureLod(t,p.zy/m,l).rgb;if(q.z>0.)c+=q.z*textureLod(t,p.xy/m+.37,l).rgb;if(q.y>0.)c+=q.y*textureLod(t,p.xz/(m*1.7)+.61,l-.77).rgb;return c;}
/* Wandbau: Lagen und Klötze. u längs der Wand, h über die Schichten, M = Klotz breit, hoch. Gibt [Helligkeit, seitliche Neigung, Neigung nach oben, Fuge] */
float stH(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 stBank(float u,float h,vec2 M,float fw){
 float x=u/M.x+sin(u/M.x*1.9)*.24+(h/M.y)*.12,j=floor(x),e=x-j,v=stH(vec2(j,13.)); // Säulen, je Säule gegeneinander versetzt: keine durchlaufenden Streifen
 float y=(h+(v-.5)*M.y*1.5)/(M.y*(.75+.5*stH(vec2(j,5.))))+(e-.5)*(v-.5)*.6,i=floor(y),f=y-i,r=stH(vec2(j,i)),r2=stH(vec2(i+31.,j));
 float we=max(fw/M.x,.085),wf=max(fw/M.y,.11);
 float kluft=(1.-smoothstep(0.,we*1.7,e))*(.45+.55*step(.3,r))+(1.-smoothstep(0.,we*1.3,1.-e))*.35;
 float fuge=(1.-smoothstep(wf*.6,wf*2.4,f+(r-.5)*.05))*smoothstep(.1,.5,r2),kante=smoothstep(.76-wf,.9,f)*(1.-smoothstep(1.-wf*.4,1.,f));
 float hell=mix(.97,(.86+.28*r)*(.92+.14*f)*(1.+.2*kante),smoothstep(0.,wf*1.6,min(f,1.-f)))*(1.-.40*fuge)*(1.-.34*min(kluft,1.));
 float seit=(r2-.5)*1.3+(1.-smoothstep(0.,.24,e))*-.6+smoothstep(.74,1.,e)*.6;
 float hoch=kante*.7-(1.-smoothstep(.04,.3,f))*.7*smoothstep(.1,.5,r2)+(r-.5)*.5;
 return vec4(hell,seit,hoch,max(fuge,min(kluft,1.)));}
/* Farbe und Störung der Normalen in Weltrichtungen. fein: unter .5 nur ein Maßstab */
vec3 stFels(vec3 w,vec3 n,vec3 dx,vec3 dy,float fein,float scharf,float dist,out vec3 bump){vec3 p=stSchicht(w),a=stSchicht(dx),c=stSchicht(dy),b=stBlend(n);bump=vec3(0.);
 vec3 f=stTri(stK,p,a,c,b,27.);float l=dot(f,vec3(.33));
 vec3 g=stTriL(stK,p.zyx+vec3(31.,7.,13.),a.zyx,c.zyx,b.zyx,109.);l*=.45+1.9*dot(g,vec3(.33));
 if(fein>.5){float nah=1.-smoothstep(40.,160.,dist);if(nah>0.){float d=dot(stTri(stK2,p+vec3(5.,2.,9.),a,c,b,9.),vec3(.33));l*=mix(1.,.42+1.8*d,nah*.8);}
  // Richtungen, die kaum zählen, und die kleine Körnung in der Ferne sieht man nicht: dort wird auch nichts gelesen
  if(b.x>.02){vec3 x=textureGrad(stKn,p.zy/27.,a.zy/27.,c.zy/27.).xyz*2.-1.;if(nah>0.)x=x*1.5+(textureGrad(stKn,p.zy/6.3,a.zy/6.3,c.zy/6.3).xyz*2.-1.)*nah;else x*=1.5;bump+=b.x*vec3(0.,-x.y,x.x);}
  if(b.z>.02){vec3 z=textureGrad(stKn,p.xy/27.+.37,a.xy/27.,c.xy/27.).xyz*2.-1.;if(nah>0.)z=z*1.5+(textureGrad(stKn,p.xy/6.3+.2,a.xy/6.3,c.xy/6.3).xyz*2.-1.)*nah;else z*=1.5;bump+=b.z*vec3(z.x,-z.y,0.);}}
 // Wand: Bänder, Klötze, Klüfte und Schattenfugen. Zwei Größen, in der Nähe kommt die kleine dazu
 float sims=0.,muster=1.,fest=(1.-smoothstep(.80,.93,abs(n.y)))*(1.-smoothstep(320.,750.,dist));
 if(fest>.004){float wx=smoothstep(.35,.65,b.x/max(b.x+b.z,.001)),fw=dist*.0017,h=p.y+sin(p.x*.13+p.z*.09)*1.1+sin(p.x*.033-p.z*.047)*2.6+(dot(g,vec3(.33))-.3)*.9,dw=sin(p.y*.23+p.x*.05)*2.6+sin(p.y*.71+p.z*.11)*.9+sin(p.y*.09-p.z*.06)*4.+(dot(g,vec3(.33))-.3)*.6;
  vec4 A=vec4(0.),B=vec4(1.,0.,0.,0.);
  if(wx>.001)A+=wx*stBank(p.z+dw,h,vec2(10.5,6.4),fw);if(wx<.999)A+=(1.-wx)*stBank(p.x+dw+131.,h,vec2(10.5,6.4),fw);
  float nb=fein>.5?1.-smoothstep(45.,110.,dist):0.;
  if(nb>0.){float h2=h+sin(p.x*.47+p.z*.39)*.45;B=vec4(0.);if(wx>.001)B+=wx*stBank(p.z+dw*1.3,h2,vec2(2.3,1.15),fw);if(wx<.999)B+=(1.-wx)*stBank(p.x+dw*1.3+57.,h2,vec2(2.3,1.15),fw);B=mix(vec4(1.,0.,0.,0.),B,nb);}
  l=mix(l,.30+(l-.30)*.6,fest*.55); // die gezogene Zeichnung tritt hinter die Formen zurück
  muster=mix(1.,A.x*mix(1.,B.x,.45)*1.02,fest*(1.-.78*smoothstep(70.,260.,dist)));
  vec3 tang=wx>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
  bump=bump*.7+fest*(1.-.75*smoothstep(70.,260.,dist))*(tang*(A.y*.4+B.y*.18)+vec3(0.,A.z*.55+B.z*.22,0.));
  sims=fest*(1.-.6*smoothstep(90.,350.,dist))*smoothstep(.68,.88,fract(h/6.4+dot(g,vec3(.33))*.9))*smoothstep(.27,.46,dot(g,vec3(.33))+(dot(f,vec3(.33))-.25)*.6);}
 // Kalk: helles Grau, in den Fugen kühl, stellenweise ockrig
 l=pow(clamp(l*2.7,0.,1.5),1.1);
 vec3 farbe=mix(vec3(.105,.116,.130),vec3(.375,.378,.366),clamp(l,0.,1.));farbe=mix(farbe,vec3(.48,.48,.465),clamp((l-1.)*2.5,0.,1.));
 float fl=dot(stTriL(stK,p.yzx*vec3(1.,1.,.6)+vec3(3.,41.,17.),a.yzx*vec3(1.,1.,.6),c.yzx*vec3(1.,1.,.6),b,61.),vec3(.33));
 farbe*=mix(vec3(.74,.77,.82),vec3(1.14,1.11,1.04),smoothstep(.12,.46,fl));
 farbe=mix(farbe,farbe*vec3(1.02,1.,.97),smoothstep(.50,.76,dot(g,vec3(.33))));
 farbe*=muster;
 if(scharf>.5){float n2=1.-smoothstep(30.,65.,dist);if(n2>0.){ // ganz nah: Korn, Bruchkanten und dunkle Risse in Kacheln von 2,6 m, sonst wirkt der Fels verwaschen
   float d=dot(stTri(stK,p+vec3(1.,3.,7.),a,c,b,2.6),vec3(.33)),d2=dot(stTriL(stK2,p.zyx+vec3(4.,1.,9.),a.zyx,c.zyx,b.zyx,6.7),vec3(.33));
   farbe*=mix(1.,clamp(.30+2.2*d,.45,1.6)*(.72+.8*d2),n2*.85);farbe*=1.-.5*n2*smoothstep(.17,.07,d);
   float schicht=fract(p.y/1.35+d2*1.7+sin(p.x*.19+p.z*.23)*.6);farbe*=1.-.34*n2*(1.-smoothstep(.02,.13,schicht))*(1.-abs(n.y));farbe*=1.+.16*n2*smoothstep(.82,.95,schicht)*(1.-abs(n.y));
   if(b.x>.02){vec3 x=textureGrad(stKn,p.zy/2.6,a.zy/2.6,c.zy/2.6).xyz*2.-1.;bump+=b.x*vec3(0.,-x.y,x.x)*n2*1.3;}
   if(b.z>.02){vec3 z=textureGrad(stKn,p.xy/2.6+.4,a.xy/2.6,c.xy/2.6).xyz*2.-1.;bump+=b.z*vec3(z.x,-z.y,0.)*n2*1.3;}}}
 float gr=smoothstep(.34,.42,sims*(.35+1.5*dot(g,vec3(.33))+.9*(dot(f,vec3(.33))-.25)));return mix(farbe,vec3(.105,.160,.040)*(.6+1.5*dot(f,vec3(.33))),gr*.55);} // Bewuchs auf den Simsen
`;

const ALM=`vec3 stAlm(vec2 q){float a=sin(q.x*.23+2.1*sin(q.y*.071))*sin(q.y*.19+1.7*sin(q.x*.089)),b=sin(dot(q,vec2(.61,.44))+1.9*sin(q.y*.23))*sin(dot(q,vec2(-.39,.67))+1.5*sin(q.x*.27)),c=sin(q.x*.047+q.y*.031+1.6*sin(q.y*.022));
 float t=smoothstep(-.45,.55,a*.6+b*.35+c*.45);vec3 f=mix(vec3(.150,.210,.047),vec3(.285,.262,.073),t);return mix(f,vec3(.112,.172,.040),smoothstep(.25,.75,b*.7-a*.4-c*.2));}
`;
const boden=s=>{if(!an('fels'))return;Object.assign(s.uniforms,U);const tausch=(a,b)=>{if(!s.fragmentShader.includes(a))console.warn('Stelvio: Stelle fehlt: '+a.slice(0,50));s.fragmentShader=s.fragmentShader.replace(a,()=>b)};
 s.vertexShader='attribute vec2 st;varying float vSt,vFu;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSt=st.x;vFu=st.y;');
 tausch('varying vec3 vW,vN;',`varying vec3 vW,vN;varying float vSt,vFu;uniform sampler2D stS,stW,stW2;uniform float stHier,stDa;
${KALK}${ALM}`);
 tausch('if(rw>.003){float fw=','if(rw>.003&&vSt*stDa<.6){float fw='); // ab .6 ersetzt der Kalk den alten Fels ganz
 tausch('diffuseColor.rgb*=mix(mix(bo,fe,rw),sd,sw);',`if(vSt*stDa>.004){vec3 bu;float nz=(n3.r-.5)*.2+(n1.g-.5)*.16+(n3.g-.5)*.1;
    // Fels ab etwa 40 Grad, dazwischen schräge Wiesenbänder
    float fr=smoothstep(.80,.72,an.y+nz-max(-hohl,0.)*.1);
    float band=smoothstep(.35,.8,sin((vW.y+vW.x*.16+vW.z*.07)*.27+n1.r*9.+n3.g*2.))*smoothstep(.62,.76,an.y+(g1-.5)*.25);fr*=1.-band*.92;
    // Nah zählt die wirkliche Flächenneigung: die gemittelten Normalen am Wandfuß zögen die Textur in Streifen
    vec3 fn=mix(abs(no),abs(normalize((vec4(cross(dFdx(vViewPosition),dFdy(vViewPosition)),0.)*viewMatrix).xyz)),1.-smoothstep(30.,90.,dist));
    fr=max(fr,1.-smoothstep(.60,.76,fn.y+nz*.25)); // Steilflächen an der Straße sind Fels, sonst zieht die Wiesentextur senkrechte, braungelbe Schlieren
    vec3 fels=fr>.003?stFels(vW,fn,dX,dY,fein,fein,dist,bu):vec3(0.);
    // Schutt: unter den Wänden, in Zungen die Rinnen hinunter
    float zunge=smoothstep(.48,.62,n1.g*.45+n3.r*.3+n2.g*.25+hohl*.18+(g1-.5)*.25*nearK);
    float su=smoothstep(.93,.86,an.y+nz*.4)*zunge*(1.-fr);su=max(su,kw*.8*(1.-fr));su*=smoothstep(.45,.68,fn.y); // am Steilhang kein Schutt, er sähe aus wie Pflaster
    vec3 bs=vec3(.2),kp=vec3(0.);
    if(fr<.999||vSt<.6){ // reiner Fels: Schutt und Wiese darunter sieht niemand
    vec3 s1=textureGrad(stS,q/1.7,dX.xz/1.7,dY.xz/1.7).rgb,s2=textureGrad(stS,q/19.+.3,dX.xz/19.,dY.xz/19.).rgb;
    vec3 schut=max(vec3(.34)+(s1-.35)*.7,vec3(.08))*(.45+1.6*dot(s2,vec3(.33)))*vec3(1.02,1.,.96);
    schut*=mix(vec3(.42,.40,.34),vec3(1.),smoothstep(.55,1.,vFu+(n3.g-.5)*.3+(n1.g-.5)*.2+(g1-.4)*.2*nearK)); // zur Straße hin dunkler, die helle Halde gäbe dort einen Saum
    // Almwiese: Grün nach der Art Direction, Zeichnung aus der Wiesentextur in zwei Größen
    vec3 w1=textureGrad(stW,q/4.,dX.xz/4.,dY.xz/4.).rgb,w2=textureGrad(stW2,mat2(.8,.6,-.6,.8)*q/4.7,mat2(.8,.6,-.6,.8)*dX.xz/4.7,mat2(.8,.6,-.6,.8)*dY.xz/4.7).rgb;
    float trk=smoothstep(.55,.85,n1.g*.6+n3.g*.4+steil*.5)*.6;
    vec3 alm=mix(stAlm(q),vec3(.265,.245,.078),trk*.6),tx=mix(w1,w2,smoothstep(.1,.5,trk+(n3.r-.5)*.5));
    alm=mix(alm*(.9+.2*n2.r),tx*(.7+1.6*dot(alm,vec3(.3,.6,.1))),.35*(1.-.75*smoothstep(40.,230.,dist)));
    alm*=mix(vec3(.74,.84,.86),vec3(1.34,1.19,.82),smoothstep(.36,.66,n3.g*.55+n1.r*.45))*(.86+.28*smoothstep(.3,.7,n1.g*.5+n3.r*.5)); // große Flecken: sattgrün bis trocken
    { float st_=1.-smoothstep(.62,.93,fn.y); alm=mix(alm,vec3(dot(alm,vec3(.3,.6,.1)))*vec3(.88,.92,.90),st_*.85)*(1.-.28*st_); } // am Steilhang gedämpft olivgrau, kein Gelbstich
    alm=mix(alm,schut*.75,smoothstep(.72,.82,n3.g*.5+n1.r*.5+(g1-.5)*.4)*.4*smoothstep(.97,.90,an.y)); // Steiniges
    bs=mix(alm,schut,su);}
    if(fr>.003)kp=bu*.9;
    // Wandfuß an der Straße: dunkle, unregelmäßige Kante aus Schutt und Grasbüscheln
    float fu=max(1.-smoothstep(.88,.97,fn.y),smoothstep(.1,.45,su+fr))*(1.-smoothstep(.02,.26,vFu+(n3.g-.5)*.22+(n1.g-.5)*.14+(g1-.4)*.16*nearK));
    if(fu>.003){float sf=dot(stTri(stK,vW,dX,dY,stBlend(fn),5.),vec3(.33));
     vec3 fc=mix(vec3(.028,.029,.030),vec3(.235,.240,.232),smoothstep(.07,.45,sf));
     fc=mix(fc,vec3(.075,.12,.022)*(.55+1.1*g1),smoothstep(.56,.70,n3.r*.55+g1*.4+(sf-.25)*.5)+.45*(1.-smoothstep(.0,.05,vFu)));
     fels=mix(fels,fc,fu);bs=mix(bs,fc,fu);kp*=1.-fu*.7;}
    float k=smoothstep(.0,.6,vSt);bo=mix(bo,bs,k);fe=mix(fe,fels,k);rw=mix(rw,fr,k);kipp=mix(kipp*1.,mix(kipp*(1.-su*.5),kp,fr),k);}
   diffuseColor.rgb*=mix(mix(bo,fe,rw),sd,sw);
   if(stDa>.5&&(vSt>.004||stHier>.004)){ // Talhang in der Ferne: dunkler Nadelwald in großen Flächen, dazwischen Matten
    float wa=smoothstep(110.,380.,dist)*max(smoothstep(0.,.6,vSt),stHier)*(1.-sw);
    if(wa>0.){float fl=n1.g*.42+n2.r*.34+n3.r*.24+hohl*.12;
     float wd=smoothstep(.40,.50,fl+(g1-.5)*.12*nearK)*smoothstep(.50,.68,an.y+(n3.g-.5)*.2)*(1.-smoothstep(360.,440.,vW.y+(n1.r-.5)*90.));
     float kr=texture2D(nT,q/29.).b,kr2=texture2D(nT,q.yx/11.+.4).g;
     vec3 wc=mix(vec3(.012,.036,.026),vec3(.040,.078,.035),smoothstep(.3,.75,n3.g*.5+n1.r*.5))*(.45+.9*kr+.3*(kr2-.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*vec3(.72,.80,.80),wc,wd),wa);kipp*=1.-wd*wa*.7;}}`);
 tausch('#include <fog_fragment>',T.ShaderChunk.fog_fragment.replace('if(fogFactor>.003)',`float stD=stDa*max(smoothstep(.0,.6,vSt),stHier)*smoothstep(.3,.55,luft[0].w); // Staffelung: Ferne Hänge bleiben dunkler und blauer als der Himmel
 fogFactor=mix(fogFactor,min(fogFactor*.64,.70),stD);
 if(fogFactor>.003)`).replace('mix(fogColor,gl_FragColor.rgb,luft[2].w)','mix(fogColor,gl_FragColor.rgb,luft[2].w)*mix(vec3(1.),vec3(.66,.80,.95),stD)'));
 tausch('if(sn>0.){vec3 we=vec3(.80,.85,.92)*(.95+.07*g2);',`vec3 stB=vec3(0.);float stN=0.;
   if(vSt*stDa>.004&&sn>0.){ // Fels und Schutt brechen durch die Decke, vor allem an Kanten und wo es steil ist
    float halt=an.y+(n3.g-.5)*.34+(n1.g-.5)*.22+(rinne-.5)*.35+hohl*.22+(g1-.5)*.16*nearK;
    sn=mix(sn,sn*smoothstep(.70,.80,halt),smoothstep(.0,.6,vSt));stN=smoothstep(.0,.6,vSt);
    if(fein>.5){vec3 n_=textureGrad(stKn,q/31.,dX.xz/31.,dY.xz/31.).xyz*2.-1.;stB=vec3(n_.x,0.,n_.y)*.22*stN;}}
   if(sn>0.){vec3 we=vec3(.80,.85,.92)*(.95+.07*g2)*mix(1.,.74+.3*smoothstep(.3,.7,n3.g*.6+n3.r*.4)+.1*(g1-.5),stN);`);
 tausch('diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);}',`if(stN>0.){ // Decke in Flecken auflösen: Fels und Gras brechen durch, in Mulden und Rinnen bleibt sie liegen
      float br1=texture2D(nT,q/13.).g,br2=texture2D(nT,q.yx/3.7+.3).b;
      float deck=sn*.80+hohl*.22+(.5-rinne)*.2,loch=.5+(n3.r-.5)*.7+(br1-.5)*.9+(br2-.5)*.14*nearK+(n1.g-.5)*.45;
      float m=smoothstep(-.05,.06,deck-loch),saum=(1.-m)*smoothstep(.16,.0,loch-deck);
      diffuseColor.rgb*=1.-.36*saum*stN; // nasser, dunkler Saum
      we*=mix(vec3(.76,.83,.97),vec3(.99,.99,1.),smoothstep(.0,.22,deck-loch))*(.90+.2*br1)*(1.+.12*(br2-.5)*nearK);
      sn=mix(sn,m*min(1.,sn*3.),stN);
      // Zwischen Bankett und Wall: Kies, nasse Erde und Schneereste statt eines gleichmäßigen Grasstreifens
      float ka=(1.-smoothstep(.25,1.,vFu+(br1-.5)*.5+(n3.g-.5)*.3))*stN*smoothstep(.02,.2,sn+deck*.3);
      if(ka>0.){float kg=texture2D(stS,q/1.6).r,kf=texture2D(nT,q/2.3+.6).g*.6+br2*.4;
        vec3 grit=mix(vec3(.075,.062,.048),vec3(.25,.235,.21),smoothstep(.2,.55,kg+(br1-.5)*.5))*(.7+.9*kg);
        diffuseColor.rgb=mix(diffuseColor.rgb,grit,ka*smoothstep(.18,.44,br1*.5+kf*.5+ka*.3));sn=mix(sn,smoothstep(.50,.62,kf)*.85,ka);}
      // Verwehungen: flache, schräg laufende Wellen
      float v1=cos(dot(q,vec2(.42,.19))+4.*n1.g+2.*br1),v2=cos(dot(q,vec2(-.17,.93))+5.*n3.r);
      stB+=vec3(.42,0.,.19)*v1*.30*stN+vec3(-.1,0.,.5)*v2*.11*stN*nearK;we*=1.+.05*v1;}
    diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);kipp+=stB*sn;}`)};

/* ================= Berge am Himmel: ersetzt für das Stelvio die Ketten aus v3.js (v3P.x ist der Anteil Stelvio). Die gemalten Ketten aus dem Asset-Studio, vier Staffeln in verschiedenen Größen, mit Dunst gestaffelt ================= */
const K={stDa:U.stDa,stP1:leer(0,0,0,0),stP2:leer(0,0,0,0),stP3:leer(0,0,0,0)};
LEER=Object.fromEntries([...Object.entries(U),...Object.entries(K)].map(([k,u])=>[k,u.value]));
const BERGE=`uniform sampler2D stP1,stP2,stP3;uniform float stDa;
 vec3 stKette(vec3 m,sampler2D t,float ph,float y,float wdh,float ver,float b0,float H,float fern,float top,vec3 dunst,float hell){
  H*=.8+.4*v3v(vec2(cos(ph),sin(ph))*2.3+ver*9.); float f=(y-b0)/H; if(f>1.)return m;
  vec4 c=textureLod(t,vec2(ph*.15915494*wdh+ver,clamp(1.-f,.004,.996)),.35); if(c.a<.01)return m;
  float l=dot(c.rgb,vec3(.3,.55,.15)); vec3 b=mix(vec3(l),c.rgb,.8)*vec3(.80,.93,1.14);
  b=mix(vec3(.17,.23,.30),b,.84)*hell*mix(vec3(1.),v3R*1.12,.45);
  b=mix(b,dunst,clamp(fern+(1.-fern)*.6*smoothstep(top*.72,top*.08,f),0.,.94));
  return mix(m,b,c.a);}
 vec3 v3Berge(vec3 c,vec3 n,float d){if(stDa<.5)return v3BergeAlt(c,n,d);float ph=atan(n.z,n.x),kl=(1.-v3M)*(1.-.6*v3G),hell=clamp(dot(v3F,vec3(.34))*2.7,.09,1.15);vec3 dunst=mix(luftFarbe(d),vec3(.34,.50,.74)*min(hell,1.),.3),m=c;
  m=stKette(m,stP1,ph,n.y,5.,.37,-.045,.125,.66,.86,dunst,hell);
  m=stKette(m,stP1,ph,n.y,2.,.02,-.082,.195,.42,.86,dunst,hell);
  m=stKette(m,stP2,ph,n.y,3.,.21,-.105,.19,.30,.64,dunst,hell);
  m=stKette(m,stP3,ph,n.y,4.,.63,-.128,.27,.20,.33,dunst,hell);
  return mix(c,m,kl);}
 `;
const himmel=sky=>{const m=sky.material,f=m.fragmentShader,a=f.indexOf('vec3 v3Berge('),b=f.indexOf('void main(){',a);if(a<0||b<0){if(self.PILOT?.an)console.warn('Stelvio: Bergketten nicht gefunden');return}
 if(an('grat')){Object.assign(m.uniforms,K);m.fragmentShader=f.slice(0,a)+f.slice(a,b).replace('vec3 v3Berge(','vec3 v3BergeAlt(')+BERGE+f.slice(b);m.needsUpdate=true}};

/* ================= Rund um den Fahrer ================= */
const start=o=>{const{S,ground,away,frei,snowy,snowU,GL,Fein,feinU}=o,stark=()=>!!o.stark?.(); // stark: am PC auf den oberen Stufen reicht alles weiter
 if(!self.PILOT?.mit('stelvio'))return nichts;bereit=true;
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
  diffuseColor.rgb*=stFels(vW,stn,dx,dy,0.,fein,dist,stB)*1.04;
  float sk=sin(vW.x*1.7+sin(vW.z*.9)*2.)*sin(vW.z*1.3+sin(vW.x*.7)*2.),sn=snowOf(vW,0.)*smoothstep(.86,1.02,stn.y+stB.y*.45+sk*.16)*.85;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.87),sn*.95);
  float moos=smoothstep(.72,.95,stn.y+stB.y*.4)*(1.-sn)*smoothstep(.35,.65,sin(vW.x*.19+vW.z*.11)*sin(vW.z*.23-vW.x*.07)*.5+.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.125,.045),moos*.5);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(stB*.9+vec3(0.,max(-stn.y,0.)*1.2,0.),0.)).xyz);')};felsM.customProgramCacheKey=()=>'stfels';
 /* Karten aus den Atlanten: Gras und Kraut als gekreuzte Rechtecke, je Instanz ein Feld des Atlas */
 const kreuz=()=>{const p=[],u=[],n=[],ix=[];for(let k=0;k<2;k++){const a=k*Math.PI/2,c=Math.cos(a)*.5,s=Math.sin(a)*.5,o=p.length/3;p.push(-c,0,-s,c,0,s,-c,1,-s,c,1,s);u.push(0,1,1,1,0,0,1,0);for(let i=0;i<4;i++)n.push(0,1,0);ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g};
 const windig=(m,feld,erdig)=>{m.onBeforeCompile=s=>{s.uniforms.stT=clock;
   if(erdig){s.vertexShader='varying vec3 stA;\n'+ALM+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   stA=stAlm(instanceMatrix[3].xz)*(1.85-1.25*uv.y);`);s.fragmentShader='varying vec3 stA;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb,stA*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/.13,.6,1.5),.8);`)}if(feld){s.vertexShader='attribute vec4 feld;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=mix(feld.xy,feld.zw,uv);')}
   s.vertexShader='uniform float stT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   {float w=sin(stT*1.7+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23)*.05*max(position.y,0.);transformed.x+=w;transformed.z+=w*.6;}
   #endif`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))};m.customProgramCacheKey=()=>'stkarte'+(feld?1:0)+(erdig?'e':'');return m};
 /* GE-010: kahle Fichte mit Astpunkten, Zweigkarten darauf. H ist die Höhe der gebauten Tanne, an deren Stelle sie tritt */
 const fichten=()=>{const G=natur;if(!G||!baumkit||baumkit.NAH.st_fir)return;const{NAH,nearT,frost,melt,ruht}=baumkit,A=G.anker.fichte14,k=gemein.karten('zweige').filter(c=>c.name.startsWith('spruce')),H=11,sk=H/14;
  const kronen=(jede,gr)=>{const p=[],u=[],n=[],col=[],ix=[],up=new T.Vector3(0,1,0);
   for(let i=0;i<A.length;i+=jede){const a=A[i],c=k[(i*7>>2)%k.length],fuss=new T.Vector3(a[0],a[1],a[2]),d=new T.Vector3(a[3],a[4]-.22,a[5]).normalize(),hoehe=a[1]/14,L=(1.35+1.5*(1-hoehe))*(.85+h2(i,31)*.3)*gr,[u0,v0,u1,v1]=c.uv;
    fuss.addScaledVector(d,-.3);const quer=new T.Vector3().crossVectors(d,up).normalize().applyAxisAngle(d,(h2(i,32)-.5)*1.3+((i/jede&1)?.9:-.2)).multiplyScalar(L*c.m[0]/c.m[1]*.95),o=p.length/3,hell=.8+.35*hoehe+h2(i,33)*.2;
    for(const[s,e]of[[-1,0],[1,0],[-1,1],[1,1]]){const v=fuss.clone().addScaledVector(quer,s).addScaledVector(d,e*L);v.y-=e*.28*L*(1-hoehe);p.push(v.x*sk,v.y*sk,v.z*sk);u.push(s<0?u0:u1,e?v0:v1);const m=new T.Vector3(d.x,d.y+.9,d.z).normalize();n.push(m.x,m.y,m.z);col.push(...(e?[1.35*hell,1.3*hell,.72*hell]:[.5*hell,.58*hell,.55*hell]))}
    ix.push(o,o+1,o+2,o+1,o+3,o+2)}
   const g=new T.BufferGeometry();for(const[q,d,z]of[['position',p,3],['uv',u,2],['normal',n,3],['color',col,3]])g.setAttribute(q,new T.Float32BufferAttribute(d,z));g.setIndex(ix);return g};
  const laubM=new T.MeshLambertMaterial({map:gemein.bild('zweige'),vertexColors:true,alphaTest:.3,side:T.DoubleSide,color:0xffffff});laubM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))};laubM.customProgramCacheKey=()=>'stfichte';
  const rinde=new T.MeshLambertMaterial({map:G.bild('fichtenrinde'),color:0xd0c4b8});
  const fertig=new Set(),teile=(N,g,m,laub,wirft)=>{if(!g.attributes.color)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));if(!fertig.has(m)){fertig.add(m);frost(m,m===laubM?'leaf':'wood');melt(m,nearT)}const I=new T.InstancedMesh(g,m,640);I.setColorAt(0,C.set(0xffffff));I.instanceColor.array.fill(1);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=wirft;I.receiveShadow=true;I.laub=laub;I.eigen=()=>{};
   if(wirft){if(m===laubM)I.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:.36,side:T.DoubleSide});I.onBeforeShadow=()=>{I.alle=I.count;I.count=N.schatten};I.onAfterShadow=()=>{I.count=I.alle}}S.add(ruht(I));N.teile.push(I)};
  const stamm=l=>{const g=G.netz('fichte14',l);g.scale(sk,sk,sk);return g};
  {const lj=laubM.clone(),rj=rinde.clone();lj.onBeforeCompile=laubM.onBeforeCompile;lj.customProgramCacheKey=()=>'stfichtej';frost(lj,'leaf');frost(rj,'wood');
   const st=stamm(2);if(!st.attributes.color)st.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(st.attributes.position.count*3).fill(1),3));neu('jfS',st,rj,110,false);neu('jfK',kronen(2,1.3),lj,110,false);neu('jfF',kronen(4,1.9),lj,stark()?520:240,false)}
  const N={kind:'st_fir',q:{B:0},teile:[],n:0,schatten:0}; // eine Stufe für alle Entfernungen: zwei Zeichenaufrufe und ein Schatten
  teile(N,stamm(1),rinde,false,false);const kr1=kronen(1,1),kr2=kronen(2,.8);{const g=new T.BufferGeometry(),n=kr1.attributes.position.count;kr2.rotateY(.55);kr2.translate(0,.35,0);for(const q of['position','uv','normal','color']){const a=kr1.attributes[q],b=kr2.attributes[q],x=new Float32Array(a.array.length+b.array.length);x.set(a.array);x.set(b.array,a.array.length);g.setAttribute(q,new T.BufferAttribute(x,a.itemSize))}g.setIndex([...kr1.index.array,...Array.from(kr2.index.array,i=>i+n)]);teile(N,g,laubM,false,true);N.teile[N.teile.length-1].receiveShadow=false}NAH.st_fir=N};

 /* ---- Sorten: je eine InstancedMesh ---- */
 const sorten={},neu=(name,g0,m,max,schatten,feld)=>{const g=new T.BufferGeometry();g.index=g0.index;Object.assign(g.attributes,g0.attributes);g.userData=g0.userData;g.setAttribute('weit',new T.InstancedBufferAttribute(new Float32Array(max),1)); // eigene Sichtweite je Stück, siehe fuelle und den Baustein project_vertex in index.html
  const I=new T.InstancedMesh(g,m,max);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=schatten;I.receiveShadow=true;I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.setColorAt(0,C.set(0xffffff));
  if(feld){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('feld',a)}I.matrixAutoUpdate=false;S.add(I);return sorten[name]={I,max,n:0,feld}};
 const SCHIENEN=['planke','plankeA','plankeE'],WAENDE=['wandA','wandB','wandC','fuss'],LATSCHEN=['latsche0','latsche2','latsche1'],BROCKEN=['brocken1','brocken2','brocken3'],KARTEN={};
 let gebaut=false,zink=null;const baue=()=>{gebaut=true;const s=gruppe,g=gemein;
  // Wandfelsen: Normalen je Ecke teilweise mitteln, sonst stehen sie facettiert vor der Wand
  const weich=g=>{const P=g.attributes.position,N_=g.attributes.normal,sum=new Map(),k=i=>Math.round(P.getX(i)*50)+','+Math.round(P.getY(i)*50)+','+Math.round(P.getZ(i)*50),v=new T.Vector3(),w=new T.Vector3();
   for(let i=0;i<P.count;i++){const s_=sum.get(k(i))||sum.set(k(i),new T.Vector3()).get(k(i));s_.add(v.fromBufferAttribute(N_,i))}
   for(let i=0;i<P.count;i++){w.copy(sum.get(k(i))).normalize();v.fromBufferAttribute(N_,i).lerp(w,.65).normalize();N_.setXYZ(i,v.x,v.y,v.z)}N_.needsUpdate=true;return g};
  /* Die Wandstücke sind hinten und an den Enden offen: die offenen Ränder nach hinten und unten in den Hang ziehen, dann sieht man nirgends hinein */
  const zu=(g,ziel)=>{if(g.userData.zu)return g;const P=g.attributes.position,ix=g.index.array,id=new Map(),w=[];for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)*20)+','+Math.round(P.getY(i)*20)+','+Math.round(P.getZ(i)*20);id.has(k)||id.set(k,i);w[i]=id.get(k)}
   const kanten=new Map();for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=w[ix[t+e]],b=w[ix[t+(e+1)%3]];if(kanten.has(b+'_'+a))kanten.delete(b+'_'+a);else kanten.set(a+'_'+b,[a,b])}
   const p=Array.from(P.array),nr=Array.from(g.attributes.normal.array),uv=Array.from(g.attributes.uv.array),col=Array.from(g.attributes.color.array),neu_=Array.from(ix),A=new T.Vector3(),B=new T.Vector3(),n=new T.Vector3(),hin=i=>ziel?ziel(P.getX(i),P.getY(i),P.getZ(i)):P.getY(i)<.6?[P.getX(i)*.9,P.getY(i)-4,-5]:[P.getX(i)*.82,Math.max(-.5,P.getY(i)-4.5),Math.min(P.getZ(i),0)-7];
   for(const[a,b]of kanten.values()){const q=[[P.getX(b),P.getY(b),P.getZ(b)],[P.getX(a),P.getY(a),P.getZ(a)],hin(a),hin(b)],o=p.length/3,ek=[b,a,a,b];
    q.forEach((v,j)=>{const N_=g.attributes.normal,i=ek[j];n.set(N_.getX(i),Math.min(.15,N_.getY(i)),N_.getZ(i)).normalize();p.push(...v);nr.push(n.x,n.y,n.z);uv.push(0,0);col.push(1,1,1)});neu_.push(o,o+1,o+2,o,o+2,o+3)}
   const h=new T.BufferGeometry();for(const[k,d,z]of[['position',p,3],['normal',nr,3],['uv',uv,2],['color',col,3]])h.setAttribute(k,new T.Float32BufferAttribute(d,z));h.setIndex(neu_);h.userData.zu=1;return h};
  for(const f of WAENDE)neu(f+'n',zu(weich(s.netz(f,0))),felsM,f==='fuss'?20:28,f==='wandA'||f==='wandB');
  for(const f of['wandA','wandC'])neu(f+'f',zu(weich(s.netz(f,1))),felsM,stark()?260:70,true);
  for(const f of['wandAn','wandBn','wandAf','wandCf']){const I=sorten[f].I;I.onBeforeShadow=()=>{I.alle=I.count;I.count=Math.min(I.count,I.schatten??0)};I.onAfterShadow=()=>{I.count=I.alle}} // Schatten nur von den nahen
  /* Böschungsverkleidung: dieselben Wandstücke, die Neigung der Vorderseite herausgerechnet, flach in den Steilhang gelegt. Ränder rundum in den Hang gezogen */
  const flach=g=>{const P=g.attributes.position,N_=g.attributes.normal,B_=[[],[],[],[],[],[]];g.computeBoundingBox();const H=g.boundingBox.max.y,band=y=>Math.min(5,Math.max(0,y/H*6|0));
   for(let i=0;i<P.count;i++)if(N_.getZ(i)>.4)B_[band(P.getY(i))].push(P.getZ(i));let alt_=2;const m=B_.map(l=>{l.sort((a,b)=>a-b);return alt_=l.length?l[l.length>>1]:alt_});
   for(let i=0;i<P.count;i++){const t=Math.min(5,Math.max(0,P.getY(i)/H*6-.5)),a=t|0;P.setZ(i,Math.max(-1.6,Math.min(1.5,P.getZ(i)-mix(m[a],m[Math.min(5,a+1)],t-a))));P.setY(i,P.getY(i)-H/2)}return g};
  const rand_=(x,y,z)=>[x*.9,y*.88,-3.2];
  neu('boschAn',zu(flach(weich(s.netz('wandA',0))),rand_),felsM,30,false);neu('boschBn',zu(flach(weich(s.netz('wandB',0))),rand_),felsM,30,false);neu('boschf',zu(flach(weich(s.netz('wandA',1))),rand_),felsM,stark()?220:110,false);
  for(const f of['grat','zahn'])neu(f,weich(s.netz(f,0)),felsM,stark()?100:40,false);
  for(const f of BROCKEN)neu(f+'n',s.netz(f,0),felsM,f===BROCKEN[0]?30:60,f===BROCKEN[0]); // nur eine Sorte wirft Schatten (Aufrufe)
  const std=(n,o)=>{const m=new T.MeshStandardMaterial({map:n,...o});return m};
  neu('brocken4n',s.netz('brocken1',1),felsM,stark()?2000:600,true);neu('kiesel',s.netz('brocken1',1),felsM,stark()?1000:300,false);sorten.kiesel.grob=true; // auch die fernen b und c: in der Ferne sieht man die Form nicht
  zink=std(s.bild('schiene'),{color:0xd8d8d4,metalness:.3,roughness:.45,envMapIntensity:.8});
  for(const f of SCHIENEN){neu(f,s.netz(f,0),zink,f==='planke'?220:50,true);if(f==='planke')neu(f+'F',s.netz(f,1),zink,stark()?4000:900,true)}
  for(const f of['brocken4n','plankeF']){const I=sorten[f].I;I.onBeforeShadow=()=>{I.alle=I.count;I.count=Math.min(I.count,I.schatten??0)};I.onAfterShadow=()=>{I.count=I.alle}}
  for(const f of['pfostenL','pfostenR'])neu(f,s.netz(f,0),std(s.bild('schiene'),{roughness:.6}),stark()?1600:400,false);
  const gr=g.bild('gras'),kr=s.bild('blumen');KARTEN.gras=g.karten('gras');KARTEN.blumen=s.karten('blumen');
  for(const t of[gr,kr])t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  neu('gras',kreuz(),windig(new T.MeshLambertMaterial({map:gr,alphaTest:.3,side:T.DoubleSide}),true,true),stark()?12000:8000,false,true);
  neu('kraut',kreuz(),windig(new T.MeshLambertMaterial({map:kr,alphaTest:.4,side:T.DoubleSide}),true),stark()?4000:2400,false,true);
  const lm=windig(new T.MeshLambertMaterial({map:g.bild('zweige'),vertexColors:true,alphaTest:.38}),false),nadeln=(f,l)=>s.form(f,l).find(t=>t.s==='ge001_leaves').g.clone();
  for(const f of LATSCHEN)neu(f+'n',nadeln(f,0),lm,f==='latsche1'?60:40,false);neu('latsche0f',nadeln('latsche0',1),lm,stark()?900:150,false);neu('latscheWf',nadeln('latsche0',1),lm,stark()?400:80,false); // W: die Latschen in den Felswänden, eigene Plätze, damit die auf den Wiesen ihre behalten
 
  fichten()};

 /* ---- Zellen: feste Plätze, aus dem Ort allein gewürfelt ---- */
 const neigung=(x,z,e)=>{const gx=(ground(x+e,z)-ground(x-e,z))/(2*e),gz=(ground(x,z+e)-ground(x,z-e))/(2*e);return[gx,gz,Math.hypot(gx,gz)]};
 const MASS={wandA:[10,4.9,10.3,2.5],wandB:[10,5.9,11,2.6],wandC:[7,4.7,7.8,2.3],fuss:[9,6.8,6.7,2.4],grat:[120,50,121,50],zahn:[42,35,71,35],brocken1:[.53,.5,.87],brocken2:[1.03,.84,1.3],brocken3:[1.37,1.3,1.9]},E_=new T.Vector3(),FAK={brocken1:1.3,brocken2:.8,brocken3:.62,brocken4:1.1,brocken1f:1.3};
 const satz=(f,x,y,z,drehung,sx,sy,sz,kipp=0,roll=0,farbe=1,extra)=>{const fk=FAK[f]||1;sx*=fk;sy*=fk;sz*=fk;Q.setFromEuler(E.set(kipp,drehung,roll,'YXZ'));M.compose(V.set(x,y,z),Q,SK.set(sx,sy,sz));
  const m_=MASS[f];let weg=false;if(m_&&!f.startsWith('brocken')){const tief=m_[3],fels=f==='grat'||f==='zahn';let hoch_=-1e9;const prob=(a,h,c,darf)=>{E_.set(a*m_[0],h*m_[2],c*(c<0?tief:m_[1])).applyMatrix4(M);if(away(E_.x,E_.z)<5.6)weg=true;hoch_=Math.max(hoch_,E_.y-flaeche(E_.x,E_.z)-darf)};
   for(const a of[-.95,-.5,0,.5,.95]){prob(a,0,-.9,fels?-.3:.6*sy);prob(a,0,fels?.6:.75,fels?-.25:.7*sy)} // Sockel und Rücken schließt die Schürze, sie reicht 8 m tief
   if(hoch_>0){if(hoch_>m_[2]*sy*.7)weg=true;y-=Math.min(hoch_,m_[2]*sy*.7);M.compose(V.set(x,y,z),Q,SK)}
   if(!fels&&!weg){let frei_=0;for(const a of[-.6,0,.6])for(const h of[.3,.6,.85]){E_.set(a*m_[0],h*m_[2],m_[1]*.5).applyMatrix4(M);if(E_.y>flaeche(E_.x,E_.z))frei_++}if(frei_<3)weg=true} // fast ganz verdeckt: weglassen
  }
  let m2;const um={brocken2:[MASS.brocken2,MASS.brocken1],brocken3:[MASS.brocken3,MASS.brocken1],latsche2:[[1.92,2.3,.9],[1.05,1.05,.56]],latsche1:[[1.6,1.7,.75],[1.05,1.05,.56]],wandB:[MASS.wandB,MASS.wandA],fuss:[MASS.fuss,MASS.wandC]}[f];if(um){const[a_,b_]=um;m2=M.clone().scale(new T.Vector3(a_[0]/b_[0],a_[2]/b_[2],a_[1]/b_[1])).toArray(new Float32Array(16))}
  if(f.startsWith('brocken')){const g_=MASS[f]||MASS.brocken1,rr=Math.max(.2,Math.max(g_[0],g_[1])*sx*.9),h=[ground(x,z),ground(x+rr,z),ground(x-rr,z),ground(x,z+rr),ground(x,z-rr)],lo=Math.min(...h);
   if(Math.max(Math.abs(h[1]-h[2]),Math.abs(h[3]-h[4]),Math.max(...h)-lo)/(2*rr)>.7)weg=true;else if(y>lo-.15*g_[2]*sy){y=lo-.15*g_[2]*sy;M.compose(V.set(x,y,z),Q,SK)}}
  return{m2,weg,f,x,z,gr:sx/fk,m:M.toArray(new Float32Array(16)),c:farbe,...extra}};
 /* Höhe der gezeichneten Fläche: 9-m-Raster, je Zelle zwei Dreiecke. ground() weicht am Steilhang bis 2 m davon ab, solange das Feld noch grob ist */
 const flaeche=(x,z)=>{const i=Math.floor(x/9),j=Math.floor(z/9),u=x/9-i,v=z/9-j,h=(a,b)=>ground((i+a)*9+.001,(j+b)*9+.001);if(u+v<=1){const a=h(0,0);return a+(h(1,0)-a)*u+(h(0,1)-a)*v}const d=h(1,1);return d+(h(0,1)-d)*(1-u)+(h(1,0)-d)*(1-v)};
 /* Felsrippe dicht an der Straße: geschlossener Brocken, mit der Unterseite in den Steilhang gelegt, breit längs der Höhenlinie. So schwebt nichts und nichts ist hohl */
 const rippe=(f,x,z,hx,hz,hs,k,a,b,c)=>{const n=new T.Vector3(-hx,1,-hz).normalize(),q=new T.Vector3(-hz,0,hx).normalize(),v=new T.Vector3().crossVectors(q,n),m=new T.Matrix4().makeBasis(q,n,v),g=MASS[f];
  m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler((a-.5)*.35,(b-.5)*.8,(c-.5)*.35)));const sk=1/Math.max(g[0],g[1]);m.scale(new T.Vector3(k*sk*(1.3+a*.8),k*(1.5+b*1.3)/g[2],k*sk*(.9+c*.5))).setPosition(new T.Vector3(x,ground(x,z),z).addScaledVector(n,-k*.35));
  const e=MASS.brocken1;const tip=new T.Vector3(0,g[2],0).applyMatrix4(m);
  return{weg:away(tip.x,tip.z)<5.6,f,x,z,gr:Math.max(k,1),m:m.toArray(new Float32Array(16)),m2:m.clone().scale(new T.Vector3(g[0]/e[0],g[2]/e[2],g[1]/e[1])).toArray(new Float32Array(16)),c:.78+c*.22}};
 /* Fels: Zellen von 96 m, ein Versuch je 11 m. Die Wand steht längs zum Hang, mit der Vorderseite talwärts, und steckt tief drin */
 const felsZelle=function*(ci,cj){const L=[],G=96,a=10.5,n=Math.ceil(G/a);
  /* Steile Böschungen ab 5,6 m: flach eingelassene Wandstücke, 0,5 bis 2 m Relief, überlappend, am Fuß Geröll */
  {const up=new T.Vector3(0,1,0),n_=new T.Vector3(),q_=new T.Vector3(),u_=new T.Vector3(),m4=new T.Matrix4(),roll=new T.Matrix4(),P_=new T.Vector3(),D=G/22,da_=[];
   for(let j=0;j<22;j++){for(let i=0;i<22;i++){const r=k=>h2(ci*22+i,cj*22+j,k+900),x=ci*G+(i+r(1))*D,z=cj*G+(j+r(2))*D,w=away(x,z);if(w<6.3||w>26||anteil(x,z)<.6)continue;
     const gx=(flaeche(x+2.5,z)-flaeche(x-2.5,z))/5,gz=(flaeche(x,z+2.5)-flaeche(x,z-2.5))/5,st=Math.hypot(gx,gz);if(st<.75||da_.some(b=>Math.abs(b[0]-x)<6.5&&Math.abs(b[1]-z)<6.5&&Math.hypot(b[0]-x,b[1]-z)<b[2]*8))continue;
     n_.set(-gx,1,-gz).normalize();let k=Math.min(.48+r(3)*.3,(w-5.4)/(5*n_.y+1.2));if(k<.25){continue}
     q_.crossVectors(up,n_).normalize();u_.crossVectors(n_,q_);m4.makeBasis(q_,u_,n_).multiply(roll.makeRotationZ((r(4)-.5)*.5));m4.scale(P_.set(k*1.1,k*(.9+r(5)*.3),k*1.3)).setPosition(x,flaeche(x,z),z);
     let aus=-9,tief=9,nah=false;for(const a of[-8,0,8])for(const b of[-4.5,0,4.5]){P_.set(a,b,1).applyMatrix4(m4);if(away(P_.x,P_.z)<5.6)nah=true;const e=(P_.y-flaeche(P_.x,P_.z))*n_.y;aus=Math.max(aus,e);tief=Math.min(tief,e)}
     if(nah||aus<.1||aus-tief>3.4*k)continue; // auch an Kanten und Knicken nicht: dort stünde der Rand frei
     if(aus>2.3){const t=aus-2.3;if(t>2.6*k){continue}m4.elements[12]-=n_.x*t;m4.elements[13]-=n_.y*t;m4.elements[14]-=n_.z*t}
     da_.push([x,z,k]);const ziel=.8+Math.min(.5,Math.max(0,w-7)*.3)*r(8);if(aus<ziel){const t=ziel-aus;m4.elements[12]+=n_.x*t;m4.elements[13]+=n_.y*t;m4.elements[14]+=n_.z*t}
     L.push({f:r(6)<.5?'boschA':'boschB',x,z,gr:1.2,m:m4.toArray(new Float32Array(16)),c:.8+r(7)*.22});
     for(let t=0;t<3;t++){const d=(r(10+t)-.5)*12*k,ab=4.5*k*n_.y+r(20+t)*1.2,bx=x-gx/st*ab-gz/st*d,bz=z-gz/st*ab+gx/st*d,bk=.18+r(30+t)*r(40+t)*.5;if(away(bx,bz)<5.5+bk)continue;
      L.push(satz('brocken4',bx,flaeche(bx,bz)-bk*.3,bz,r(50+t)*6.3,bk*1.2,bk*(.6+r(60+t)*.4),bk,(r(70+t)-.5)*.6,(r(80+t)-.5)*.6,.8+r(90+t)*.2))}}yield}}
  /* Einzelne Steine, die aus dem Schnee schauen */
  for(let q=0;q<70;q++){const r=k=>h2(ci*97+q,cj,k+950),x=(ci+r(1))*G,z=(cj+r(2))*G,w=away(x,z);if(w<7.5||w>24||anteil(x,z)<.6)continue;const y=flaeche(x,z);if(snowy(x,z,y)<.45)continue;const bk=.25+r(3)*r(4)*.9;if(w<6+bk*2)continue;
   L.push(satz('brocken4',x,y-bk*.25,z,r(5)*6.3,bk*1.3,bk*(.6+r(6)*.5),bk,(r(7)-.5)*.5,(r(8)-.5)*.5,.6+r(9)*.2))}
  /* Fichten in Gruppen: eine große alte, mittlere, am Rand Jungwuchs, 3 bis 9 Stück. Zur Baumgrenze kleiner und lockerer */
  for(let g=0;g<7;g++){const r=k=>h2(ci*31+g,cj,k+600),x=(ci+r(1))*G,z=(cj+r(2))*G;if(anteil(x,z)<.6||vn(x/110,z/110,46)<.44)continue;const y=ground(x,z);if(away(x,z)<13||snowy(x,z,y+70)>.15)continue;
   const hoch=snowy(x,z,y+170),m=Math.round((3+r(3)*6)*(1-hoch*.6));
   for(let q=0;q<m;q++){const t=r(10+q)*6.3,d=q?2.2+Math.sqrt(r(30+q))*9:0,bx=x+Math.cos(t)*d,bz=z+Math.sin(t)*d,k=(q===0?.95+r(4)*.45:q<3?.6+r(50+q)*.3:.24+r(50+q)*.28)*(1-hoch*.4),w=away(bx,bz);
    if(w<8+k*3||neigung(bx,bz,3)[2]>1.15||!frei(bx,bz,k*2))continue;L.push(satz('baum',bx,ground(bx,bz)-.35*k-.1,bz,r(70+q)*6.3,k,k*(.85+r(90+q)*.35),k,0,0,.72+r(110+q)*.4))}}
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;if(anteil(x,z)<r(3)*.6+.3)continue;const w=away(x,z);if(w<8.5||w>45&&(X+Z&1))continue; // fern reicht jeder zweite Platz
    const[gx,gz,s]=neigung(x,z,7);if(s<.34)continue;const ux=gx/(s||1),uz=gz/(s||1),dreh=Math.atan2(-ux,-uz),y=ground(x,z);
    const wand=vn(x/74,z/74,21)*.65+vn(x/27,z/27,22)*.35; // Felsbänder und Wiese dazwischen
      if(w<26)for(let q=0;q<3;q++){const px=x+(r(720+q)-.5)*13,pz=z+(r(730+q)-.5)*13,pw=away(px,pz);if(pw<6.6||pw>20)continue;const[hx,hz,hs]=neigung(px,pz,2.5);if(hs<.6||hs>1.25)continue;const k=Math.min(.55+r(740+q)*r(750+q)*1.3,(pw-5.7)/2.4);if(k<.4||!frei(px,pz,k))continue;
        L.push(rippe(BROCKEN[1+(r(760+q)*2|0)],px,pz,hx,hz,hs,k,r(770+q),r(780+q),r(800+q)))}
    if(s>.55&&(w>60||away(x-ux*6,z-uz*6)<w)&&wand>(w<40?.20:.3)&&(ground(x+ux*14,z+uz*14)-ground(x-ux*5,z-uz*5))/19>.45){const oben=(ground(x+ux*16,z+uz*16)-y)/16;if(oben<0&&s<.9)continue;
      /* Ein Felsband: 2 bis 5 überlappende Stücke längs der Höhenlinie, auf verschiedenen Höhen. Anker auf jedem zweiten Platz, an der Straße auf jedem */
      if(!((X+Z)&1)||w<34){const n=2+(r(4)*4|0),kb=(.55+r(5)*r(5)*.95+(wand-.4)*.5)*(oben<s*.55?1.15:1);
       for(let q=0;q<n;q++){const quer=(q-(n-1)/2)*kb*11.5+(r(520+q)-.5)*5,auf=(r(530+q)-.5)*kb*9+(q&1?kb*2.5:0),px=x-uz*quer+ux*auf/Math.max(s,.8),pz=z+ux*quer+uz*auf/Math.max(s,.8),pw=away(px,pz),[hx,hz,hs]=neigung(px,pz,6);if(hs<.45||pw<28&&hs>1.25||pw<60&&away(px+hx/hs*5,pz+hz/hs*5)<pw&&away(px-hx/hs*5,pz-hz/hs*5)>=pw)continue;
        const f=WAENDE[r(510+q)*4|0],k=Math.min(2.2,kb*(.65+r(500+q)*.7),(pw-5.8)/(f==='fuss'?7:5.4));if(k<.24||!frei(px,pz,k*1.5))continue;
        const lehne=(1.5708-Math.atan(hs))*(.25+r(550+q)*.3+glatt(hs,1,1.6)*.3);
        L.push(satz(f,px,ground(px,pz)-k*(.4+r(560+q)*1.2),pz,Math.atan2(-hx,-hz)+(r(570+q)-.5)*.5,k*(.95+r(580+q)*.2),k*(.8+r(590+q)*.5),k*(.48+r(600+q)*.3),-lehne,(r(610+q)-.5)*.2-.07,.8+r(620+q)*.24))
        /* Latschen auf den Absätzen und über der Kante */
        for(let t=0;t<2;t++){if(r(630+q*3+t)>.55)continue;const d=(r(650+q*3+t)-.5)*14*k,v=k*(t?7:2.5),lx=px-hx/hs*v-hz/hs*d,lz=pz-hz/hs*v+hx/hs*d,ly=ground(lx,lz);if(away(lx,lz)<8||snowy(lx,lz,ly)>.3)continue;const m=.9+r(670+q*3+t)*1.1;L.push(satz('latsche0',lx,ly-.15,lz,r(690+q*3+t)*6.3,m,m*.8,m,0,0,.75+r(710+q)*.3))}}
       if(r(14)<.3){const f=r(15)<.55?'zahn':'grat',k=(f==='zahn'?.11:.065)*(.7+r(16)*.8),bx=x+ux*(r(17)*10-2),bz=z+uz*(r(17)*10-2);if(away(bx,bz)>9+k*(f==='zahn'?45:125)&&frei(bx,bz,3))L.push(satz(f,bx,ground(bx,bz)-k*(f==='zahn'?30:52),bz,dreh+(r(18)-.5)*.6,k,k*(.8+r(19)*.5),k,-.1,(r(20)-.5)*.2,.9+r(21)*.2))}}
      for(let q=0;q<2;q++){const d=(r(100+q)-.5)*15,h=(r(110+q)-.35)*13,bx=x-uz*d+ux*h/Math.max(s,.7),bz=z+ux*d+uz*h/Math.max(s,.7),bk=.6+r(120+q)*r(120+q)*1.3,bw=away(bx,bz);if(bw<6.8+bk*1.1||!frei(bx,bz,bk*1.5))continue;const[,,bs]=neigung(bx,bz,3);if(bs<.5)continue;const tf=Math.min(bs,2.2);
        L.push(satz(BROCKEN[r(130+q)*3|0],bx+ux*bk*.45,ground(bx,bz)-bk*(.45+.4*tf),bz+uz*bk*.45,dreh+(r(140+q)-.5)*.9,bk*1.2,bk*(.7+r(150+q)*.6),bk*.9,-.25-r(160+q)*.3,(r(170+q)-.5)*.5-.15,.88+r(180+q)*.25))}
      if(w<34){let t=2,fx=x,fz=z;while(t<=24){fx=x-ux*t;fz=z-uz*t;if(away(fx,fz)<7.6||neigung(fx,fz,2)[2]<.5)break;t+=2.5} // Geröll, wo die Wand aufsetzt
        for(let q=0;q<5;q++){const d=(r(200+q)-.5)*11,v=(r(210+q)-.4)*3.2,bx=fx-uz*d+ux*v,bz=fz+ux*d+uz*v,bk=.22+r(220+q)*r(220+q)*(q?.7:1.5);if(away(bx,bz)<5.8+bk)continue;L.push(satz(BROCKEN[r(230+q)*3|0],bx,ground(bx,bz)-bk*.35,bz,r(240+q)*6.3,bk*1.2,bk*(.6+r(250+q)*.5),bk,(r(260+q)-.5)*.6,(r(261+q)-.5)*.6,.92+r(262+q)*.25))}}
      if(w<30){let t=2,fx=x,fz=z;while(t<=24){fx=x-ux*t;fz=z-uz*t;if(away(fx,fz)<7||neigung(fx,fz,2)[2]<.42)break;t+=2.5}
        for(let q=0;q<14;q++){const aus=r(300+q)*r(320+q),d=(r(340+q)-.5)*(9+aus*6),v=1.5-aus*9,bx=fx-uz*d+ux*v,bz=fz+ux*d+uz*v,bk=.12+r(360+q)*r(380+q)*.55*(1.2-aus);if(away(bx,bz)<5.5+bk)continue;
          L.push(satz('brocken4',bx,ground(bx,bz)-bk*.25,bz,r(400+q)*6.3,bk*1.2,bk*(.6+r(420+q)*.5),bk,(r(440+q)-.5)*.7,(r(460+q)-.5)*.7,.95+r(480+q)*.25))}}
      if(r(12)<.5){const d=(r(13)-.5)*14,bx=x-ux*(3+r(14)*8)-uz*d,bz=z-uz*(3+r(14)*8)+ux*d,bk=.5+r(15)*r(15)*1.3;if(away(bx,bz)>7.5+bk*1.4&&frei(bx,bz,bk*2))L.push(satz(BROCKEN[r(16)*3|0],bx,ground(bx,bz)-bk*.45,bz,r(17)*6.3,bk,bk*(.7+r(18)*.5),bk,(r(19)-.5)*.6,(r(20)-.5)*.6,.85+r(21)*.3))}}
    else{ // Schutt unter Wänden, sonst einzelne Blöcke in der Wiese
      const ueber=(ground(x+ux*26,z+uz*26)-y)/26,schutt=ueber>.62&&s<.85;if(!schutt&&!(r(4)<.11&&s>.36))continue;
      for(let q=0,m=schutt?3:1+(r(5)*3|0);q<m;q++){const d=q?2.5+r(30+q)*5:0,t=r(40+q)*6.3,bx=x+Math.cos(t)*d,bz=z+Math.sin(t)*d,bk=q?.28+r(50+q)*.5:schutt?.45+r(6)*.8:.6+r(6)*r(6)*1.2;if(away(bx,bz)<7+bk*1.4||!frei(bx,bz,bk*2))continue;
        L.push(satz(BROCKEN[(r(60+q)*3)|0],bx,ground(bx,bz)-bk*(schutt?.3:.4),bz,r(70+q)*6.3,bk,bk*(.6+r(80+q)*.45),bk,(r(90+q)-.5)*.7,(r(91+q)-.5)*.7,.9+r(92+q)*.25))}}
   }yield}
  return L.filter(t=>!t.weg)};
 /* Latschen: Nester am Hang und hinter der Leitplanke. Zellen wie beim Fels */
 const buschZelle=function*(ci,cj){const L=[],G=96,n=22;
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+100),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;
    const nest=vn(x/38,z/38,23)*.7+vn(x/13,z/13,24)*.3;if(nest<.30||anteil(x,z)<.5)continue;const w=away(x,z),[fx_,fz_,fs]=neigung(x,z,3),fuss=fs<.7&&neigung(x+fx_/(fs||1)*7,z+fz_/(fs||1)*7,3)[2]>.8,ab=fuss?.30:w<20?.39:.43;if(w<7.2||nest<ab||r(3)>(nest-ab)*10)continue;if(fs>.7)continue;const s=fs;let y=ground(x,z);if(snowy(x,z,y)>.45)continue;
    const k=Math.min(.85+r(4)*1.3,(w-5.4)/1.6);if(!frei(x,z,k))continue;const v=r(8)*3|0,m=k*[1.12,.66,.85][v]*(fuss?1.25:1),rr=m*[1,1.9,1.5][v],h_=[ground(x+rr,z),ground(x-rr,z),ground(x,z+rr),ground(x,z-rr),y];if(Math.max(...h_)-Math.min(...h_)>rr*1.3)continue;y=(y+Math.min(...h_))/2;
    L.push(satz(LATSCHEN[v],x,y-.08,z,r(5)*6.3,m,m*(.85+r(6)*.35),m,0,0,.8+r(7)*.35))}yield}
  return L};
 /* Gras und Blumen: Zellen von 24 m, nur nah */
 const grasZelle=function*(ci,cj){const L=[],G=24,a=Fein.detail>1?.7:1.25,n=Math.ceil(G/a),kg=KARTEN.gras,kk=KARTEN.blumen,art=(l,s)=>l.filter(c=>c.name.startsWith(s)),
   alpin=[...art(kg,'alpine'),...art(kg,'lush')],duerr=[...art(kg,'dry'),...art(kg,'alpine'),...art(kg,'seed').slice(0,1)],blumen=[['daisy','arnica'],['clover','daisy'],['gentian','bell','daisy'],['arnica','umbel'],['lupine','clover','daisy'],['rose','daisy']].map(l=>l.flatMap(s=>art(kk,s)));
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+200),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n,w=away(x,z);if(w<4.55)continue;
    const fleck=vn(x/7,z/7,25)*.65+vn(x/2.4,z/2.4,26)*.35,rand=glatt(w,4.6,7.5);if(r(3)>.25+fleck*1.1&&rand>.5||anteil(x,z)<r(4))continue;
    const y=ground(x,z),[,,s]=neigung(x,z,1.2);if(s>.82||snowy(x,z,y)>.2+r(5)*.3)continue;
    const insel=vn(x/9,z/9,27),blume=insel>.57&&r(6)<(insel-.55)*(w<13?11:6)&&w>4.9;
    if(blume){const l=blumen[(vn(x/29,z/29,28)*9|0)%6];for(let q=0;q<1;q++){const c=l[r(8+q)*l.length|0],h=c.m[1]*(.38+r(9+q)*.28),b=h*c.m[0]/c.m[1];L.push(satz('kraut',x+q*(r(31)-.5)*.9,y-.03,z+q*(r(32)-.5)*.9,r(10+q)*6.3,b,h,b,0,0,1,{feld:c.uv}))}}
    const l=vn(x/13,z/13,29)>.58?duerr:alpin,c=l[r(12)*l.length|0],h=mix(.14,.18+fleck*fleck*.4,rand)*(.8+r(13)*.45)*(w<10?1.12:1),b=Math.max(h*c.m[0]/c.m[1]*1.05,.36);
    L.push(satz('gras',x,y-.035,z,r(14)*6.3,b,h,b,0,0,.9+r(15)*.2,{feld:c.uv}));
    if(w<9.5){const h2_=h*(.65+r(26)*.45),b2=Math.max(h2_*c.m[0]/c.m[1]*1.2,.28);L.push(satz('gras',x+(r(27)-.5)*.7,y-.04,z+(r(28)-.5)*.7,r(29)*6.3,b2,h2_,b2,0,0,.9+r(30)*.2,{feld:c.uv}))}
    if(r(19)<(w<22?.05:.012)*(vn(x/17,z/17,45)>.45?2:.3)&&w>6){const bk=.2+r(20)*r(20)*.95;for(let q=0;q<(r(21)<.4?3:1);q++)L.push(satz('brocken4n',x+q*bk*.9,y-bk*.3,z+(q&1)*bk,r(23+q)*6.3,bk*(1.2-q*.3),bk*(.8-q*.15),bk,(r(24)-.5)*.3,0,.78))} // helle Steine
   }yield}
  return L};

 /* ---- Beiwerk (Gruppe stelvio2): wenige erzählende Orte entlang der Straße. Lädt erst nach der Hauptgruppe, die Plätze werden einmal aus der Straße bestimmt. Fehlt die Gruppe, bleibt es ohne ---- */
 const dinge=[],gesperrt=new Set(),feld5=(x,z)=>Math.round(x/4)+','+Math.round(z/4);let bei2=0;
 const beiwerk=async()=>{bei2=1;const B=await ASSETS.hole('stelvio2');if(!B)return;for(const n of['huette','zaun','vieh','kapelle','schild','mauer','schnee'])B.bild(n);if(!await B.bereit())return;
  const R=[...wegpunkte.values()],hoeh=(x,z)=>ground(x,z),nah=new Map();for(const p of R){const k=Math.floor(p.x/64)+','+Math.floor(p.z/64);nah.has(k)||nah.set(k,[]);nah.get(k).push(p)}
  const stoff=(n,o)=>new T.MeshLambertMaterial({map:B.bild(n),...o}),M_={huette:stoff('huette'),zaun:stoff('zaun'),vieh:stoff('vieh'),kapelle:stoff('kapelle'),schild:stoff('schild'),mauer:stoff('mauer'),
   schutt:B.stoff('geroell',{welt:1,mass:2.6,normal:0}),halde:B.stoff('geroell',{welt:1,mass:2,normal:0,color:0x9c9a90}),schnee:stoff('schnee',{alphaTest:.35,color:0xe8eef8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
  /* Sorte: Name -> [Form, Material (s), Nur-Netz, Anzahl, wirft Schatten, fern ab, weg ab] */
  const arten={},art=(n,f,m,filt,max,schatten,lodNah,lodFern,fern,weit)=>{const netz=l=>{if(!filt)return B.netz(f,l);return B.form(f,l).find(t=>t.s===filt).g.clone()};neu(n+'n',netz(lodNah),m,max,schatten);if(lodNah!==lodFern)neu(n+'f',netz(lodFern),m,max,false);arten[n]={fern,weit}};
  for(const n of['huette','scheune'])art(n,n,M_.huette,0,6,true,0,1,90,900);
  art('kapelle','kapelle',M_.kapelle,0,2,true,0,1,120,1200);
  for(const n of['zaun','tor','bruch'])art(n,n,M_.zaun,0,n==='zaun'?80:8,false,1,1,0,220);
  for(const n of['kuh','kuhliegt','schaf'])art(n,n,M_.vieh,0,14,false,1,1,0,260);
  for(const n of['tafel','passschild','wegweiser'])art(n,n,M_.schild,0,30,false,0,0,0,220);
  art('mauer','mauer',M_.mauer,0,100,false,1,1,0,300);
  art('cairn','cairn',M_.schutt,0,20,false,1,1,0,160);art('bankstein','bank',M_.schutt,'st002_limestone',10,false,0,0,0,120);art('bankholz','bank',M_.zaun,'st044_fence',10,false,0,0,0,120);art('marke','marke',M_.zaun,0,20,false,1,1,0,120);
  for(const n of['geroella','geroellb','geroellc'])art(n,n,M_.halde,0,40,false,1,1,0,260);
  for(const n of['turm','nadeln'])art(n,n,felsM,0,4,false,0,0,0,2200);
  for(const n of['schneea','schneeb'])art(n,n,M_.schnee,0,50,false,1,1,0,500);
  const oben=new T.Vector3(0,1,0),N_=new T.Vector3(),Qn=new T.Quaternion();
  const stell=(f,x,y,z,dreh,k=1,boden=false,farbe=1,lang=1)=>{Q.setFromAxisAngle(oben,dreh);if(boden){const e=Math.max(1,boden),gx=(hoeh(x+e,z)-hoeh(x-e,z))/(2*e),gz=(hoeh(x,z+e)-hoeh(x,z-e))/(2*e);Qn.setFromUnitVectors(oben,N_.set(-gx,1,-gz).normalize());Q.premultiply(Qn)}M.compose(V.set(x,y,z),Q,SK.set(k*lang,k,k));dinge.push({f,x,z,m:M.toArray(new Float32Array(16)),c:farbe})};
  const belegt=[],platzfrei=(x,z,r)=>away(x,z)>5.4+r*.6&&frei(x,z,r)&&!belegt.some(b=>Math.hypot(b[0]-x,b[1]-z)<b[2]+r),nimm=(x,z,r)=>belegt.push([x,z,r]);
  const eben=(x,z,r,mx)=>{const y=hoeh(x,z);let d=0;for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r]])d=Math.max(d,Math.abs(hoeh(x+a,z+b)-y));return d<r*mx};
  const sucht=(p,ds,r,mx,hoch=12)=>{for(const d of ds)for(const s of[1,-1]){const x=p.x+p.nx*d*s,z=p.z+p.nz*d*s,y=hoeh(x,z);if(Math.abs(y-p.y)<hoch&&platzfrei(x,z,r)&&eben(x,z,r,mx))return{x,y,z,s,dreh:Math.atan2(-p.nx*s,-p.nz*s)}}return null};
  const weit_=(l,x,z,a)=>l.every(q=>Math.hypot(q.x-x,q.z-z)>a);
  /* Passhöhe: Kapelle und Passschild */
  const pass=R.reduce((a,p)=>p.y>a.y?p:a,R[0]);
  {for(const p of R.filter(p=>p.y>pass.y-25).sort((a,b)=>b.y-a.y)){const o=sucht(p,[14,18,24,30],6,.3,9);if(!o)continue;nimm(o.x,o.z,8);stell('kapelle',o.x,o.y,o.z,o.dreh);break}
   stell('passschild',pass.x+pass.nx*6.4,hoeh(pass.x+pass.nx*6.4,pass.z+pass.nz*6.4),pass.z+pass.nz*6.4,Math.atan2(pass.nz,-pass.nx));}
  /* Passhütte: ersetzt die alte Schutzhütte am Königspass. Giebel mit Tür zur Straße, Sockel im Hang, drei Stufen bis 1800 m. Abends leuchten die Fenster */
  const hausM=B.stoff('huette',{emissiveMap:B.bild('huettee'),emissive:0xffffff,emissiveIntensity:.05});

  // Die Straße baut ihre Hütte bei jeder Rückkehr neu, unsere steht dann schon: nur die alte ausblenden
  const steht=new Set();
  const setze=([A,p,q,lampe])=>{if(!ist(p.x,p.z))return;const ort=Math.round(p.x)+','+Math.round(p.z);if(steht.has(ort)){A.forEach(o=>o.traverse(weg));return}steht.add(ort);
   const dreh=Math.atan2(q.x-p.x,q.z-p.z),c=Math.cos(dreh),sn=Math.sin(dreh),lage=(u,v)=>({x:p.x+c*u+sn*v,z:p.z-sn*u+c*v}); // v zeigt zur Straße
   const fuss=(o,hw,hl)=>{let lo=1e9,hi=-1e9;for(const a of[-1,0,1])for(const b of[-1,0,1]){const x=o.x+c*a*hw+sn*b*hl,z=o.z-sn*a*hw+c*b*hl,y=hoeh(x,z);lo=Math.min(lo,y);hi=Math.max(hi,y)}return Math.min(lo+.8,(lo+hi)/2+.3)};
   const bau=(o,y,dr,namen)=>{const L=new T.LOD();[[0,namen[0],0,hausM],[55,namen[1],0,M_.huette],[220,namen[1],1,M_.huette],[2000,null]].forEach(([d,n,l,m])=>{let e=new T.Object3D();if(n){e=new T.Mesh(B.netz(n,l),m);e.castShadow=d<220;e.receiveShadow=true}if(m===hausM)e.onBeforeRender=()=>{hausM.emissiveIntensity=.05+Math.max(0,lampe().emissiveIntensity-.7)*.3};L.addLevel(e,d)});
    L.position.set(o.x,y,o.z);L.rotation.y=dr;L.scale.setScalar(1.2);S.add(L);L.updateMatrixWorld();return L};
   const yh=fuss(p,4.5,5.6);bau(p,yh,dreh,['huette0','huette']);nimm(p.x,p.z,8);
   let sc=null,best=1e9;for(const u of[-11,11,-14,14])for(const v of[-4,1,6]){const o=lage(u,v),d=Math.abs(hoeh(o.x,o.z)-hoeh(p.x,p.z));if(away(o.x,o.z)>9&&d<best){best=d;sc=o}}
   if(sc){bau(sc,fuss(sc,2.5,3.1),dreh+(sc.x>p.x?-.35:.35),['scheune0','scheune']);nimm(sc.x,sc.z,5)}
   const ding=(n,u,v,d,k=1,mx=9,hang=false)=>{const o=lage(u,v),y=hoeh(o.x,o.z);if(away(o.x,o.z)<5.7||Math.abs(y-yh)>mx)return;stell(n,o.x,y-.04,o.z,dreh+d,k,hang)};
   ding('bankstein',2.9,6.6,0,1,2);ding('bankholz',2.9,6.6,0,1,2);ding('wegweiser',-3.6,8,1.6);ding('cairn',5.6,7.4,1,.9,4);
   for(const u of[-7.4,-3.6,3.8,7.6])ding('mauer',u+(u<0?-1.5:1.5),9,0,1,3.5);
   for(const[u,v,d,k]of[[-4.6,2,0,.9],[4.6,-1,2.1,.75],[.5,-6.4,4,1.1]])ding(u<0?'schneea':'schneeb',u,v,d,k,9,3);
   A.forEach(o=>o.traverse(weg));dreckig=true;(api.dbg.haus??=[]).push([p.x,yh,p.z].map(Math.round))};
  haus_=()=>{while(haus.length)setze(haus.shift())};haus_();
  /* Almen: Hütte, Scheune, Zaun mit Tor, Weidetiere */
  const almen=[];for(let i=0;i<R.length&&almen.length<4;i+=7){const p=R[i];if(!weit_(almen,p.x,p.z,900))continue;const o=sucht(p,[26,34,44,56],12,.3,14);if(!o||snowy(o.x,o.z,o.y)>.25)continue;almen.push(o);nimm(o.x,o.z,15);
   const c=Math.cos(o.dreh),s=Math.sin(o.dreh),lage=(u,v)=>{const x=o.x+c*u+s*v,z=o.z-s*u+c*v;return[x,hoeh(x,z),z]},r=k=>h2(almen.length,k,77);
   const h=lage(-4,-3);stell('huette',h[0],h[1],h[2],o.dreh+.15);const sc=lage(6,-5);stell('scheune',sc[0],sc[1],sc[2],o.dreh-1.3);
   const zaun=(u0,v0,u1,v1,tor)=>{const n=Math.round(Math.hypot(u1-u0,v1-v0)/3);for(let k=0;k<n;k++){const t=(k+.5)/n,a=lage(mix(u0,u1,t),mix(v0,v1,t)),b=lage(mix(u0,u1,t+.5/n),mix(v0,v1,t+.5/n)),e=lage(mix(u0,u1,t-.5/n),mix(v0,v1,t-.5/n));if(away(a[0],a[2])<6)continue;
      Q.setFromAxisAngle(oben,Math.atan2(-(b[2]-e[2]),b[0]-e[0]));Qn.setFromUnitVectors(N_.set(b[0]-e[0],0,b[2]-e[2]).normalize(),V.set(b[0]-e[0],b[1]-e[1],b[2]-e[2]).normalize());Q.premultiply(Qn);M.compose(V.set(a[0],(b[1]+e[1])/2,a[2]),Q,SK.set(Math.hypot(b[0]-e[0],b[1]-e[1],b[2]-e[2])/3,1,1));
      dinge.push({f:tor&&k===n>>1?'tor':r(k+n)<.1?'bruch':'zaun',x:a[0],z:a[2],m:M.toArray(new Float32Array(16)),c:1})}};
   zaun(-11,11,11,11,true);zaun(-11,2,-11,11);zaun(11,-1,11,11);
   for(let k=0;k<7;k++){const a=lage(-8+r(k)*16,3+r(k+10)*7),f=k<2?'kuh':k<3?'kuhliegt':'schaf';if(away(a[0],a[2])>7)stell(f,a[0],a[1]-.04,a[2],r(k+20)*6.3,.95+r(k+30)*.15,f==='kuhliegt'?1:false)}}
  /* Kehrentafeln außen an engen Kurven, Trockenmauern auf der Bergseite daneben */
  const tafeln=[];let mauern=0;
  for(const p of R){if(tafeln.length>=24||!weit_(tafeln,p.x,p.z,70))continue;const um=(nah.get(Math.floor(p.x/64)+','+Math.floor(p.z/64))||[]).find(q=>p.nx*q.nx+p.nz*q.nz<-.55&&Math.hypot(q.x-p.x,q.z-p.z)<55&&Math.abs(q.y-p.y)<9);if(!um)continue;
   const aus=Math.sign((p.x-um.x)*p.nx+(p.z-um.z)*p.nz)||1,x=p.x+p.nx*6.3*aus,z=p.z+p.nz*6.3*aus;if(away(x,z)<5.4||Math.abs(hoeh(x,z)-p.y)>2.5)continue;tafeln.push(p);stell('tafel',x,hoeh(x,z)-.03,z,Math.atan2(p.nz,-p.nx));}
  /* Nur durchgehende Stücke ab 16 m, einzelne Blöcke sehen wie verloren aus */
  for(const s of[1,-1]){let kette=[];const fertig=()=>{if(kette.length>=4&&mauern<90){mauern+=kette.length;kette.forEach((m,i)=>{const o=kette[i+1];if(o){let w=Math.atan2(m[2]-o[2],o[0]-m[0]);if(Math.sin(w)*Math.sin(m[3])+Math.cos(w)*Math.cos(m[3])<0)w+=Math.PI; // Stück genau bis zum nächsten Punkt, Vorderseite zur Straße
     stell('mauer',(m[0]+o[0])/2,Math.min(m[1],o[1])-.05,(m[2]+o[2])/2,w,1,false,1,Math.hypot(o[0]-m[0],o[2]-m[2])/4*1.03)}for(let a=-4;a<=4;a+=4)for(let b=-4;b<=4;b+=4)gesperrt.add(feld5(m[0]+a,m[2]+b))})}kette=[]};
   for(const p of R){const x=p.x+p.nx*6.2*s,z=p.z+p.nz*6.2*s,l=kette.at(-1),d=l?Math.hypot(x-l[0],z-l[2]):0;if(l&&d<3.8)continue;if(d>9)fertig();
    if(!tafeln.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<50)){fertig();continue}const y=hoeh(x,z),berg=hoeh(p.x+p.nx*13*s,p.z+p.nz*13*s)-p.y;if(berg<2.4||y<p.y-.4||y>p.y+2.2||away(x,z)<5.6){fertig();continue}
    kette.push([x,Math.min(y,p.y+.5),z,Math.atan2(-p.nx*s,-p.nz*s)])}fertig()}
  /* Am Wegrand: Steinmännchen, Bank mit Wegmarke, Wegweiser */
  const orte=[];for(let i=3;i<R.length&&orte.length<24;i+=11){const p=R[i];if(!weit_(orte,p.x,p.z,420))continue;const o=sucht(p,[7.5,9,11],1.3,.3,3);if(!o)continue;orte.push(o);nimm(o.x,o.z,2);const w=orte.length%3;
   if(w===0){stell('cairn',o.x,o.y-.05,o.z,i,1.25);stell('cairn',o.x+1.4,hoeh(o.x+1.4,o.z+.6)-.05,o.z+.6,i*2,.75)}else if(w===1){stell('bankstein',o.x,o.y,o.z,o.dreh);stell('bankholz',o.x,o.y,o.z,o.dreh);const x=o.x+Math.cos(o.dreh)*1.6,z=o.z-Math.sin(o.dreh)*1.6;stell('marke',x,hoeh(x,z),z,o.dreh)}else stell('wegweiser',o.x,o.y-.03,o.z,o.dreh+1.6)}
  /* Geröllfelder dort, wo der Hang von flach auf steil geht */
  const halden=[];for(let i=5;i<R.length&&halden.length<60;i+=5){const p=R[i];if(!weit_(halden,p.x,p.z,90))continue;
   for(const s of[1,-1]){let d=9,ok=0;for(;d<42;d+=3){const x=p.x+p.nx*d*s,z=p.z+p.nz*d*s;if((hoeh(x+p.nx*7*s,z+p.nz*7*s)-hoeh(x,z))/7>.75){ok=1;break}}if(!ok)continue;const x=p.x+p.nx*(d-4)*s,z=p.z+p.nz*(d-4)*s;if(!eben(x,z,3,.45))continue;if(away(x,z)<9||!frei(x,z,3)||snowy(x,z,hoeh(x,z))>.3)continue;halden.push({x,z});
    for(let q=0;q<2;q++){const a=x-p.nz*q*5*(i&1?1:-1),b=z+p.nx*q*5*(i&1?1:-1),k=1-q*.35;if(away(a,b)>5.6+k*3)stell(['geroella','geroellb','geroellc'][(halden.length+q)%3],a,hoeh(a,b)-.08,b,Math.atan2(-p.nx*s,-p.nz*s),k,3)}break}}
  /* Schneefelder in Mulden unterhalb der Schneegrenze, Gämsen auf steilen Hängen */
  const felder=[],gams=[];for(let i=2;i<R.length;i+=3){const p=R[i];if(p.y<pass.y*.55)continue;const r=k=>h2(i,k,91),d=(14+r(1)*70)*(r(2)<.5?-1:1),x=p.x+p.nx*d,z=p.z+p.nz*d,y=hoeh(x,z),w=away(x,z),sn=snowy(x,z,y);
   if(felder.length<70&&sn<.35&&(sn>.12||p.y>pass.y*.85)&&!belegt.some(b=>Math.hypot(b[0]-x,b[1]-z)<b[2]+9)&&w>12&&weit_(felder,x,z,45)&&(hoeh(x+7,z)+hoeh(x-7,z)+hoeh(x,z+7)+hoeh(x,z-7))/4-y>.25&&eben(x,z,6,.45)){const f=r(3)<.5?'schneea':'schneeb';if(w>11&&frei(x,z,4)){felder.push({x,z});stell(f,x,y+.06,z,r(4)*6.3,1,5)}}}
  /* Felstürme als Landmarken: auf Kuppen abseits der Straße */
  const tuerme=[];for(let i=20;i<R.length&&tuerme.length<5;i+=29){const p=R[i];if(!weit_(tuerme,p.x,p.z,900))continue;let best=null,b=8;for(let d=170;d<=330;d+=40)for(const s of[1,-1]){const x=p.x+p.nx*d*s,z=p.z+p.nz*d*s;if(anteil(x,z)<.8||away(x,z)<130)continue;const y=hoeh(x,z),v=y-(hoeh(x+60,z)+hoeh(x-60,z)+hoeh(x,z+60)+hoeh(x,z-60))/4;if(v>b&&y>p.y+10){b=v;best={x,y,z}}}
   if(best){tuerme.push(best);const k=.32+h2(i,1,5)*.18;stell(tuerme.length&1?'turm':'nadeln',best.x,best.y-22*k-6,best.z,h2(i,2,5)*6.3,k)}}
  bei2={arten,dbg:{dinge,almen,tafeln,halden,felder,gams,tuerme,mauern,pass,orte}};api.dbg.beiwerk=bei2.dbg;dreckig=true};

 /* ---- Verwalten ---- */
 const lagen=[{G:96,weit:()=>[260,380,600,850,950][Fein.detail],bau:felsZelle,Z:new Map()},{G:96,weit:()=>[90,130,230,340,380][Fein.detail],bau:buschZelle,Z:new Map()},{G:24,weit:()=>[26,34,55,75,88][Fein.detail],bau:grasZelle,Z:new Map()}];
 let arbeit=null,ox=1e9,oz=0,stufe=-1,frisch=false,sprang=false,aktiv=false;
 const abstand=(L,i,j,e)=>Math.hypot(Math.max(0,i*L.G-e.x,e.x-(i+1)*L.G),Math.max(0,j*L.G-e.z,e.z-(j+1)*L.G));
 /* Gesät wird etwas über die Sichtweite hinaus, damit eine Zelle fertig ist, bevor ihr Rand ins Bild wächst. */
 /* Das Gras zu Füßen zuerst, dann über alle Lagen das Nächste. Nach einem Sprung (frisch) wartet das fernere Gras */
 const naechste=e=>{let b=null,m=1e9;const such=(L,weit)=>{const w=Math.min(weit,L.weit()+L.G*.6);for(let i=Math.floor((e.x-w)/L.G);i<=(e.x+w)/L.G;i++)for(let j=Math.floor((e.z-w)/L.G);j<=(e.z+w)/L.G;j++){const d=abstand(L,i,j,e);if(d<w&&d<m&&!L.Z.has(i+','+j)){m=d;b={L,k:i+','+j,i,j,d}}}};
   such(lagen[2],40);if(!b)for(const L of lagen)if(!frisch||L!==lagen[2])such(L,1e9);
   if(b)b.g=b.L.bau(b.i,b.j);return b};
 /* q: Abstand, ende: bis dort ist das Stück zu sehen. Davor wächst es heran, bei eben ist es schon fast null, geschrieben wird es deshalb einige Meter früher: Neu verteilt wird nur alle 8 m.
    Reichen die Plätze nicht, endet die Sorte dort, wo der letzte Platz lag (kappe), und läuft auf dieselbe Art aus. Wird wieder Platz, wandert die Grenze nur langsam hinaus, sonst stünden alle Stücke dazwischen auf einmal da. Das gilt nur für Sorten, die nach Abstand kommen, also nicht für Gras, Blumen und Kiesel */
 const schreibe=(s,t,farbe,m=t.m,q=0,ende=0,duenn=false)=>{if(!s)return;if(ende){if(!s.feld&&!s.grob){ende=Math.min(ende,s.kappe);if(s.soll>=s.max)s.weg_=Math.min(s.weg_,q);s.soll++}if(q>ende+9)return}if(s.n>=s.max)return;const o=s.n++;s.I.geometry.attributes.weit.array[o]=ende?duenn?-ende-12:ende+12:0;s.I.instanceMatrix.array.set(m,o*16);const F=s.I.instanceColor.array;F[o*3]=farbe[0];F[o*3+1]=farbe[1];F[o*3+2]=farbe[2];if(s.feld)s.I.geometry.attributes.feld.array.set(t.feld,o*4)};
 const knapp={wand:[8,45],bosch:[10,30],grat:[6,12],zahn:[6,12],brocken:[20,60],latsche:[14,40]};
 const vergraben=t=>t.weg??=ground(t.ex,t.ez)>t.ey+1.6; // eine Straße, die im Hang steckt, lässt ihre Planken nicht herausragen
 /* Verteilt alles neu auf die Instanzen, nach dem Abstand zu e. Das dauert je nach Gegend 30 bis 100 ms, deshalb läuft es in Schritten über mehrere Bilder: Geschrieben wird gleich in die Felder,
    gezeichnet und hochgeladen wird erst am Ende auf einmal. Bis dahin bleibt auf der Karte, was dort liegt. Fels kommt in Fächern von 1 m Breite, sortiert wird erst jedes Fach für sich: dieselbe Reihenfolge wie vorher, nur teilbar */
 const fuelle=function*(e,neu_){let nr=0;const teil=[.12,.22,.3,.7,1][Fein.detail],karten=[.2,.35,.45,.8,1][Fein.detail],eng=glatt(snowy(e.x,e.z,ground(e.x,e.z)),.15,.65),mal=stark()?1.5:1;for(const n in sorten){const o=sorten[n],k=knapp[/^(wand|fuss)/.test(n)?'wand':/^bosch/.test(n)?'bosch':/^(grat|zahn)/.test(n)?n:/^brocken/.test(n)?'brocken':/^latsche/.test(n)?'latsche':n];o.n=o.soll=0;o.weg_=1e9;if(neu_||!o.kappe)o.kappe=1e9;o.wurf=/^(wand[AB]n|wand[AC]f|brocken4n|plankeF)$/.test(n)?0:undefined;o.voll??=o.max;const w=Math.ceil(o.voll*(k?teil:n==='gras'||n==='kraut'?karten:1));o.max=eng&&k?Math.round(mix(w,Math.min(w,k[n.endsWith('f')?1:0]),eng)):w} /* kleine Stufen: die nächsten Plätze genügen */
  const det=Fein.detail,[rocks,busch,gras]=lagen;
  for(const L of[rocks,busch,gras]){const w=L.weit();const nach=[];for(const[k,z]of L.Z){const d=abstand(L,z.i,z.j,e);if(d>w+120)L.Z.delete(k);else if(d<=w)nach.push([Math.hypot((z.i+.5)*L.G-e.x,(z.j+.5)*L.G-e.z),z])}
   nach.sort((a,b)=>a[0]-b[0]);
   yield;let reihen=nach.map(q=>q[1].l);
   if(L!==gras){const F=[];for(const l of reihen){for(const t of l){const q=t.q=Math.hypot(t.x-e.x,t.z-e.z);(F[q|0]??=[]).push(t)}yield}reihen=F} // Fels nach Abstand: bei vollen Sorten fallen die fernsten weg, nicht zufällige
   for(const reihe of reihen){if(!reihe)continue;if(L===rocks)reihe.sort((a,b)=>a.q-b.q);for(const t of reihe){if((++nr&127)===0)yield;const q=L!==gras?t.q:Math.hypot(t.x-e.x,t.z-e.z);if(L===rocks&&gesperrt.has(t.f5??=feld5(t.x,t.z)))continue;
     if(L===rocks&&t.f==='baum'){const bis=[0,0,200,300,360][det]*mal;if(q<bis+9){const c=[t.c,t.c,t.c];if(q<110){schreibe(sorten.jfS,t,c);schreibe(sorten.jfK,t,c)}else schreibe(sorten.jfF,t,c,t.m,q,bis)}continue}
     if(L===rocks){const wd=t.f[0]!=='b';const bis=t.f[1]==='o'?300*mal:Math.min(w,wd?t.gr<.8?420*mal:1e9:t.gr<.75?90:t.gr<.9?150:t.gr<1.7?330*mal:1e9);if(t.f!=='grat'&&t.f!=='zahn'&&q>bis+9)continue;const schat=q<(det>3?125:80);const nah=q<(t.f[0]==='l'?[0,0,25,32,38]:[0,25,40,65,75])[det];if(t.f[0]==='b'&&!nah||t.f==='brocken4'){schreibe(sorten.brocken4n,t,[t.c,t.c,t.c],t.m2,q,bis);if(schat)sorten.brocken4n.wurf=sorten.brocken4n.n}else if(t.f==='grat'||t.f==='zahn')schreibe(sorten[t.f],t,[t.c,t.c,t.c],t.m,q,w);else if(t.f[0]==='b'&&t.f[1]==='o'){const n_=q<[0,0,0,35,45][det]?t.f+'n':'boschf';schreibe(sorten[n_],t,[t.c,t.c,t.c],t.m,q,n_==='boschf'?bis:0)}else{const fern={wandB:'wandA',fuss:'wandC',latsche0:'latsche0',latsche1:'latsche0',latsche2:'latsche0'}[t.f];const s_=sorten[nah?t.f+'n':t.f[0]==='l'?'latscheWf':(fern||t.f)+'f'];schreibe(s_,t,[t.c,t.c,t.c],!nah&&fern?t.m2:t.m,q,nah?0:bis);if(s_&&s_.wurf!==undefined&&schat)s_.wurf=s_.n}}
     else if(q<w*1.1+9){const c=t.c,lt=t.f[0]==='l',f=t.f==='gras'?[c,c,c]:t.f[0]==='l'?[c*.8,c*.95,c*.72]:t.f==='kraut'?[1,1,1]:[c,c,c];
      const bis=lt?w:w*(.6+.4*h2(t.x*8|0,t.z*8|0,7));if(q>bis*(lt?1:1.1)+9)continue;if(lt&&q>=[0,0,25,32,38][det])schreibe(sorten.latsche0f,t,f,t.m2,q,bis);else schreibe(sorten[lt?t.f+'n':t.f==='brocken4n'?'kiesel':t.f],t,f,t.m,q,lt?0:bis*1.1)}}}}
  yield;const von=new Set(),bis=new Set();for(const t of planken.values()){von.add(t.von);bis.add(t.bis)} // wo die Kette beginnt oder endet, taucht die Planke ab (lokal -x beim Anfangsstück)
  const PW=[120,180,260,mal>1?1000:500,mal>1?1200:600][det],PF=[];for(const t of planken.values()){if((++nr&127)===0)yield;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<PW+9&&!vergraben(t))(PF[q|0]??=[]).push(t)} // die nächsten zuerst: Reichen die Plätze nicht, fehlen die fernsten statt irgendwelcher
  for(let q=0;q<PF.length;q++)if(PF[q])for(const t of PF[q]){if((++nr&127)===0)yield;const f=det<2?'planke':!bis.has(t.von)?(t.s>0?'plankeA':'plankeE'):!von.has(t.bis)?(t.s>0?'plankeE':'plankeA'):'planke',nah=q<[0,0,25,45,45][det],s_=sorten[nah?f:'plankeF'];schreibe(s_,t,[1,1,1],t.m,q,nah?0:PW,true);if(!nah&&q<(det>3?125:80))s_.wurf=s_.n}
  for(const t of pfosten.values()){if((++nr&127)===0)yield;if(vergraben(t))continue;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<400*mal+9)schreibe(sorten[det<2?'pfostenR':t.f],t,[1,1,1],t.m,q,400*mal)}
  if(bei2.arten&&det>1)for(const t of dinge){if((++nr&127)===0)yield;const a=bei2.arten[t.f],q=Math.hypot(t.x-e.x,t.z-e.z);const bis=a.weit*[.4,.5,.7,1,1][det]*mal;if(q<bis+9)schreibe(q<a.fern&&det>1?sorten[t.f+'n']:sorten[t.f+'f']||sorten[t.f+'n'],t,[t.c,t.c,t.c],t.m,q,bis)}
  yield;aktiv=false;for(const n in sorten){const{I,n:c,feld,wurf,weg_,kappe}=sorten[n];sorten[n].kappe=weg_<kappe?weg_*.97:Math.min(1e9,weg_*.97,kappe*1.08);if(wurf!==undefined)I.schatten=wurf;I.count=c;I.visible=c>0;if(!c)continue;aktiv=true;for(const[a,z]of[[I.instanceMatrix,16],[I.instanceColor,3],[I.geometry.attributes.weit,1],...feld?[[I.geometry.attributes.feld,4]]:[]]){a.clearUpdateRanges();a.addUpdateRange(0,c*z);a.needsUpdate=true}}};
 let dreckig=false,uhr=0,lauf=null; // lauf: das Verteilen, das gerade in Schritten läuft
 api.dbg={planken,sorten,lagen,ground,away,neigung};
 /* So viele Zellen fehlen im Umkreis noch. Die Ladeansicht wartet darauf, sonst wachsen Fels und Büsche erst in den ersten 20 Sekunden der Fahrt nach */
 const rest=e=>{if(!gruppe||!gebaut||!aktiv&&!lauf&&!arbeit)return 0;let n=lauf||dreckig?1:0;for(const L of lagen){const w=L.weit();for(let i=Math.floor((e.x-w)/L.G);i<=(e.x+w)/L.G;i++)for(let j=Math.floor((e.z-w)/L.G);j<=(e.z+w)/L.G;j++)if(abstand(L,i,j,e)<w&&!L.Z.has(i+','+j))n++}return n};
 return{rest,tick(e,sprung,eilig=false){const w=anteil(e.x,e.z);U.stHier.value=w;const nah=w>0||anteil(e.x+400,e.z)>0||anteil(e.x-400,e.z)>0||anteil(e.x,e.z+400)>0||anteil(e.x,e.z-400)>0;
   /* Ganz weit weg (kein Stelvio im Umkreis von 5 km) gehen die Bilder aus dem Grafikspeicher. Gelände und Himmel lesen sie überall, darum bekommen sie so lange einfarbige */
   if(gruppe&&(sprung||++takt%90===0)){let f=!nah;if(f)for(let r=1500;f&&r<=5000;r+=1100)for(let i=0;f&&i<12;i++)if(anteil(e.x+Math.cos(i*.5236)*r,e.z+Math.sin(i*.5236)*r)>0)f=false;
    if(f!==fort){fort=f;for(const[u,bild,leer_]of BILD)u.value=f?leer_:bild;if(f){gruppe.frei();gemein.frei();natur?.frei();ASSETS.da('stelvio2')?.frei()}}}
   if(!nah){if(aktiv){for(const n in sorten)sorten[n].I.visible=false;aktiv=false;ox=1e9}lauf=null;sprang=false;return}
   sprang||=sprung;feinheit=Fein.detail;lade();if(!gruppe)return;if(!gebaut)baue();if(!bei2&&w>0&&Fein.detail>1)beiwerk().catch(x=>console.warn('Stelvio Beiwerk:',x.message));
   if(Fein.detail!==stufe){stufe=Fein.detail;zink.metalness=stufe?.3:0; // ohne Spiegelung wäre Metall dunkel
    lagen[2].Z.clear();arbeit=null} // nur das Gras hängt an der Stufe, Fels und Büsche bleiben stehen
   if(sprang){frisch=true;sprang=false;arbeit=null} // viel Zeit je Bild nur nach einem Sprung, sonst stockt das Fahren
   const t0=performance.now(),zeit=frisch?250:eilig?18:3.5;
   while(performance.now()-t0<zeit){arbeit??=naechste(e);if(!arbeit){if(!frisch)break;frisch=false;continue}
    const r=arbeit.g.next();if(r.done){arbeit.L.Z.set(arbeit.k,{i:arbeit.i,j:arbeit.j,l:r.value});dreckig=true;if(frisch&&arbeit.d>220)frisch=false;arbeit=null}}
   uhr++;const weg=Math.hypot(e.x-ox,e.z-oz),sofort=frisch||weg>60; // nach einem Sprung in einem Zug, beim Fahren höchstens 2 ms je Bild
   if(sofort&&weg>8)lauf=null;if(!lauf&&(weg>8||dreckig&&uhr>12)){ox=e.x;oz=e.z;dreckig=false;uhr=0;lauf=fuelle({x:e.x,y:e.y,z:e.z},sofort||eilig)}
   if(lauf){const t1=performance.now();do{if(lauf.next().done){lauf=null;uhr=0;break}}while(sofort||performance.now()-t1<(eilig?10:2))}}}};

/* Farben der Landschaft: Fichten dunkel und abwechslungsreich, Sträucher grün statt rot, Blüten weiß, gelb, blau. Nur Farben, die Plätze bleiben */
const lande=l=>{if(!self.PILOT?.mit('stelvio'))return;for(const q of l)if(q.id==='b-stelvio'){q.trees=(q.trees||[]).map(t=>t[0]==='fir'?[t[0],t[1],['#86a888','#678d72','#a3bd8c','#57795f']]:t[0]==='bush'?[t[0],t[1],['#5f7848','#6f8450','#7c8456']]:t);q.flowers=['#ffffff','#ffd23e','#7a86e0']}};
/* Schnee auf der Straße: körnige, klare Ränder statt weicher Schmierflecken. Eigene Kopie je Material, anderswo bleibt die Straße */
const bahnen=new Map(),strasse=m=>{if(!an('rand'))return m;let n=bahnen.get(m);if(n)return n;n=m.clone();const was=m.onBeforeCompile,key=m.customProgramCacheKey();
 n.onBeforeCompile=(s,r)=>{was.call(n,s,r);const a='smoothstep(.62,.8,vn(vF.xz*.23)*.75+vn(vF.xz*1.7)*.25)*.38',b='smoothstep(.40,.485,abs(vMapUv.x-.5)+(vn(vF.xz*.9)-.5)*.09)';if(!s.fragmentShader.includes(a)){console.warn('Stelvio: Schneekante nicht gefunden');return}
  s.fragmentShader=s.fragmentShader.replace(a,'smoothstep(.81,.84,vn(mod(vF.xz,256.)*.23)*.55+vn(mod(vF.xz,256.)*1.9)*.25+vn(mod(vF.xz,64.)*7.)*.2)*.25').replace(b,'smoothstep(.470,.492,abs(vMapUv.x-.5)+(vn(mod(vF.xz,256.)*.9)-.5)*.09+(vn(mod(vF.xz,64.)*5.)-.5)*.045)')};
 n.customProgramCacheKey=()=>'stbahn '+key;bahnen.set(m,n);return n};

/* Bankett im Schnee: statt des gemalten grünen Streifens Kies, Erde und Schneereste */
const kanten=new Map(),kante=m=>{if(!an('rand'))return m;let n=kanten.get(m);if(n)return n;n=m.clone();const was=m.onBeforeCompile,key=m.customProgramCacheKey();
 n.onBeforeCompile=(s,r)=>{was.call(n,s,r);const a='mix(kies,g,gras*smoothstep(.02,.1,q)),da),vPi.w);';if(!s.fragmentShader.includes(a)||!s.fragmentShader.includes('snowOf'))return;
  s.fragmentShader=s.fragmentShader.replace(a,'mix(kies,g,gras*smoothstep(.02,.1,q)*(1.-smoothstep(.02,.2,snowOf(vF,0.)))),da),vPi.w);{float sk=smoothstep(.05,.3,snowOf(vF,0.))*smoothstep(.56,.66,texture2D(v3D,m/1.9+.27).a*.5+texture2D(v3D,m/.6+.4).b*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.77,.86),sk*.9);}')};
 n.customProgramCacheKey=()=>'stkante '+key;kanten.set(m,n);return n};
/* ================= Vom Straßenbau ================= */
var api,haus_=null;const haus=[];const wegpunkte=new Map(),merke=(p,n)=>wegpunkte.set((p.x*2|0)+','+(p.z*2|0),{x:p.x,y:p.y,z:p.z,nx:n.x,nz:n.z}),planken=new Map(),pfosten=new Map(),nichts={tick(){},rest:()=>0};
/* true: hier steht die neue Planke, das alte Band entfällt. L: Punkt i und der nächste, in engen Kurven mit den Zwischenpunkten der Fahrbahn (bogen_ in index.html). Je Abschnitt ein Stück, in der Länge angepasst */
const planke=(r,i,s,L,innen=o=>o)=>{if(!an('rand'))return false;if(L.length<2||!ist(L[0][2].x,L[0][2].z))return false;merke(L[0][2],L[0][3]);
 if(L.length>2){let z=L[0];const e=L.at(-1),w=(a,b)=>Math.hypot(a[2].x-b[2].x,a[2].z-b[2].z);L=L.filter((l,k)=>!k||l===e||w(l,z)>2&&w(l,e)>1.2&&(z=l,true))} // jedes Stück bringt seine Pfosten mit: kürzere Stücke ergäben in Kehren einen Lattenzaun
 for(let k=0;k<L.length-1;k++){const[,,p,n,kp]=L[k],[,,q,m,kq]=L[k+1],oa=innen(s*4.85,kp),ob=innen(s*4.85,kq),a=new T.Vector3(p.x+n.x*oa,p.y,p.z+n.z*oa),b=new T.Vector3(q.x+m.x*ob,q.y,q.z+m.z*ob),d=b.clone().sub(a),l=d.length();if(l<(k||L.length>2?.12:.5)||l>9)continue;
  // Die Vorderseite der Planke (lokal -z) zeigt zur Straße
  const x=d.clone().multiplyScalar(s<0?-1/l:1/l),z=new T.Vector3().crossVectors(x,new T.Vector3(0,1,0)).normalize(),y=new T.Vector3().crossVectors(z,x),M=new T.Matrix4().makeBasis(x,y,z);
  M.scale(new T.Vector3(l/4*1.01,1,1)).setPosition((a.x+b.x)/2,(a.y+b.y)/2-.04,(a.z+b.z)/2);planken.set((p.x*2|0)+','+(p.z*2|0)+s,{s,von:(a.x*8|0)+','+(a.z*8|0)+s,bis:(b.x*8|0)+','+(b.z*8|0)+s,x:p.x,z:p.z,ex:a.x,ez:a.z,ey:a.y,m:M.toArray(new Float32Array(16))})}
 return true};
const pfahl=(p,n,o,y)=>{if(!an('rand')||!ist(p.x,p.z))return false;merke(p,n);const x=p.x+n.x*o,z=p.z+n.z*o,M=new T.Matrix4().makeRotationY(Math.atan2(-n.z,n.x)+Math.PI/2).setPosition(x,y-.05,z);pfosten.set((x|0)+','+(z|0),{f:o>0?'pfostenR':'pfostenL',x,z,ex:x,ez:z,ey:y,m:M.toArray(new Float32Array(16))});return true};
/* Die alten Halme, Farne und Kiesel weichen im Stelvio den Karten aus dem Atlas */
const ohne=(x,z)=>!!gruppe&&an('wiese')&&anteil(x,z)>h2(x*4|0,z*4|0,5)*.6+.2;
/* Höhe und Breite des Schneewalls: unregelmäßig, mit Lücken */
const wall=(x,z,o)=>{if(!an('rand')||!ist(x,z))return[1,o];const h=glatt(vn(x/23,z/23,41)*.7+vn(x/7,z/7,42)*.3,.30,.55)*(.45+1.0*vn(x/5.5,z/5.5,43));return[h,o>5.6?5.6+(o-5.6)*(.55+.8*vn(x/9,z/9,44)):o]};
/* Schneewälle am Stelvio: Struktur statt Knete */
let schnee_=null;const schnee=basis=>{if(schnee_)return schnee_;const m=basis.clone();m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;attribute float stf;varying float vStf;').replace('#include <project_vertex>','#include <project_vertex>\nvStf=stf;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying float vStf;uniform sampler2D stK,stKn,stS;uniform float stDa;').replace('#include <color_fragment>',`#include <color_fragment>
  if(stDa>.5){float a=texture2D(stS,vW.xz/13.).r,b=texture2D(stK,vec2(vW.x+vW.z,vW.y*3.)/17.).r,c=texture2D(stS,vW.xz/2.3).r;
  diffuseColor.rgb*=.66+.46*smoothstep(.2,.52,a*.6+b*.4)+.25*(c-.35);
  float dreck=smoothstep(.42,.62,a*.55+c*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.27),dreck*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175),smoothstep(.7,.92,b+c*.5)*.8);
  diffuseColor.rgb*=vec3(.93,.96,1.02);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.165,.15)*(.6+1.6*c),smoothstep(.35,.95,vStf+(a-.3)*.9+(c-.3)*.7)*.85);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(stDa>.5){vec3 n_=texture2D(stKn,vW.xz/5.7).xyz*2.-1.;normal=normalize(normal+(viewMatrix*vec4(n_.x,0.,n_.y,0.)).xyz*.35);}')};m.customProgramCacheKey=()=>'stschnee';return schnee_=m};
return api={kante,wall,huette:(...a)=>{haus.push(a);haus_?.()},nah:(NAH,k)=>{if(self.PILOT?.mit('stelvio'))baumkit={NAH,...k}},tanne:(x,z)=>feinheit>1&&ist(x,z),da:()=>!!gruppe,vorlaeufig,teile,rand:(x,z)=>an('rand')&&ist(x,z),set nachsaeen(f){nachsaeen=f},lande,strasse,himmel,anteil,ist,form,boden,start,planke,pfahl,ohne,schnee}})();

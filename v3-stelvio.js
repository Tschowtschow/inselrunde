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
let feinheit=0,natur=null,baumkit=null,gruppe=null,gemein=null,laedt=null,sperre=0,nachsaeen=null;const alt=[];
const weg=o=>{o.layers.disableAll();o.userData.fuss=null}; // Ebenen statt visible: das schalten andere bei jedem Bild um
const vorlaeufig=(S,setzen)=>{const n=S.children.length;setzen();for(const o of S.children.slice(n))gruppe?weg(o):alt.push(o)};
const teile=(S,spots,setzen,neu=t=>ist(t.x,t.z))=>{const a=[],n=[];for(const t of spots)(neu(t)?a:n).push(t);if(n.length)setzen(n);if(a.length&&!gruppe)vorlaeufig(S,()=>setzen(a))};
const lade=()=>{if(laedt||performance.now()<sperre)return;laedt=(async()=>{const[s,g]=await Promise.all([ASSETS.hole('stelvio'),ASSETS.hole('gemeinsam')]);if(!s||!g)throw Error('Gruppe fehlt');
 const b=[s.bild('kalk'),s.bild('kalk','n'),s.bild('schutt'),s.bild('lush'),s.bild('dry'),s.bild('kalk2')],k=[1,2,3].map(n=>s.bild('kette'+n));for(const n of['schiene','blumen'])s.bild(n);for(const n of['gras','zweige'])g.bild(n);
 if(!(await Promise.all([s.bereit(),g.bereit()])).every(Boolean))throw Error('Bilder fehlen');
 let nat=await ASSETS.hole('natur');if(nat){nat.bild('fichtenrinde');if(!await nat.bereit())nat=null}natur=nat; // ohne die Gruppe natur bleiben die gebauten Tannen
 k.forEach((t,i)=>{t.wrapT=T.ClampToEdgeWrapping;K['stP'+(i+1)].value=t});U.stK.value=b[0];if(b[1])U.stKn.value=b[1];U.stS.value=b[2];U.stW.value=b[3];U.stW2.value=b[4];U.stK2.value=b[5];U.stDa.value=1;gruppe=s;gemein=g;for(const o of alt)weg(o);alt.length=0;nachsaeen?.()})()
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
vec3 stFels(vec3 w,vec3 n,vec3 dx,vec3 dy,float fein,float dist,out vec3 bump){vec3 p=stSchicht(w),a=stSchicht(dx),c=stSchicht(dy),b=stBlend(n);bump=vec3(0.);
 vec3 f=stTri(stK,p,a,c,b,27.);float l=dot(f,vec3(.33));
 vec3 g=stTriL(stK,p.zyx+vec3(31.,7.,13.),a.zyx,c.zyx,b.zyx,109.);l*=.45+1.9*dot(g,vec3(.33));
 if(fein>.5){float nah=1.-smoothstep(40.,160.,dist);if(nah>0.){float d=dot(stTri(stK2,p+vec3(5.,2.,9.),a,c,b,9.),vec3(.33));l*=mix(1.,.42+1.8*d,nah*.8);}
  vec3 nx=textureGrad(stKn,p.zy/27.,a.zy/27.,c.zy/27.).xyz*2.-1.,nz=textureGrad(stKn,p.xy/27.+.37,a.xy/27.,c.xy/27.).xyz*2.-1.;
  bump=b.x*vec3(0.,-nx.y,nx.x)+b.z*vec3(nz.x,-nz.y,0.);
  vec3 mx=textureGrad(stKn,p.zy/6.3,a.zy/6.3,c.zy/6.3).xyz*2.-1.,mz=textureGrad(stKn,p.xy/6.3+.2,a.xy/6.3,c.xy/6.3).xyz*2.-1.;
  bump=bump*1.5+(b.x*vec3(0.,-mx.y,mx.x)+b.z*vec3(mz.x,-mz.y,0.))*nah;}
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
 vec3 farbe=mix(vec3(.155,.162,.170),vec3(.43,.41,.36),clamp(l,0.,1.));farbe=mix(farbe,vec3(.52,.50,.45),clamp((l-1.)*2.5,0.,1.));
 float fl=dot(stTriL(stK,p.yzx*vec3(1.,1.,.6)+vec3(3.,41.,17.),a.yzx*vec3(1.,1.,.6),c.yzx*vec3(1.,1.,.6),b,61.),vec3(.33));
 farbe*=mix(vec3(.74,.77,.82),vec3(1.14,1.11,1.04),smoothstep(.12,.46,fl));
 farbe=mix(farbe,farbe*vec3(1.14,1.,.80),smoothstep(.44,.72,dot(g,vec3(.33))));
 farbe*=muster;
 if(fein>.5){float n2=1.-smoothstep(12.,45.,dist);if(n2>0.){float d=dot(stTriL(stK,p+vec3(1.,3.,7.),a,c,b,1.9),vec3(.33));farbe*=mix(1.,.62+1.25*d,n2*.8);}} // ganz nah: Korn und Risse, sonst wirkt die Wand verwaschen
 return mix(farbe,vec3(.115,.165,.045)*(.6+1.5*dot(f,vec3(.33))),sims*.9);} // Bewuchs auf den Simsen
`;

const ALM=`vec3 stAlm(vec2 q){float a=sin(q.x*.23+2.1*sin(q.y*.071))*sin(q.y*.19+1.7*sin(q.x*.089)),b=sin(dot(q,vec2(.61,.44))+1.9*sin(q.y*.23))*sin(dot(q,vec2(-.39,.67))+1.5*sin(q.x*.27)),c=sin(q.x*.047+q.y*.031+1.6*sin(q.y*.022));
 float t=smoothstep(-.45,.55,a*.6+b*.35+c*.45);vec3 f=mix(vec3(.150,.210,.047),vec3(.285,.262,.073),t);return mix(f,vec3(.112,.172,.040),smoothstep(.25,.75,b*.7-a*.4-c*.2));}
`;
const boden=s=>{if(!an('fels'))return;Object.assign(s.uniforms,U);const tausch=(a,b)=>{if(!s.fragmentShader.includes(a))console.warn('Stelvio: Stelle fehlt: '+a.slice(0,50));s.fragmentShader=s.fragmentShader.replace(a,()=>b)};
 s.vertexShader='attribute vec2 st;varying float vSt,vFu;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSt=st.x;vFu=st.y;');
 tausch('varying vec3 vW,vN;',`varying vec3 vW,vN;varying float vSt,vFu;uniform sampler2D stS,stW,stW2;uniform float stHier,stDa;
${KALK}${ALM}`);
 tausch('diffuseColor.rgb*=mix(mix(bo,fe,rw),sd,sw);',`if(vSt*stDa>.004){vec3 bu;float nz=(n3.r-.5)*.2+(n1.g-.5)*.16+(n3.g-.5)*.1;
    // Fels ab etwa 40 Grad, dazwischen schräge Wiesenbänder
    float fr=smoothstep(.80,.72,an.y+nz-max(-hohl,0.)*.1);
    float band=smoothstep(.35,.8,sin((vW.y+vW.x*.16+vW.z*.07)*.27+n1.r*9.+n3.g*2.))*smoothstep(.62,.76,an.y+(g1-.5)*.25);fr*=1.-band*.92;
    // Nah zählt die wirkliche Flächenneigung: die gemittelten Normalen am Wandfuß zögen die Textur in Streifen
    vec3 fn=mix(abs(no),abs(normalize((vec4(cross(dFdx(vViewPosition),dFdy(vViewPosition)),0.)*viewMatrix).xyz)),1.-smoothstep(30.,90.,dist));
    vec3 fels=fr>.003?stFels(vW,fn,dX,dY,fein,dist,bu):vec3(0.);
    // Schutt: unter den Wänden, in Zungen die Rinnen hinunter
    float zunge=smoothstep(.48,.62,n1.g*.45+n3.r*.3+n2.g*.25+hohl*.18+(g1-.5)*.25*nearK);
    float su=smoothstep(.93,.86,an.y+nz*.4)*zunge*(1.-fr);su=max(su,kw*.8*(1.-fr));su*=smoothstep(.45,.68,fn.y); // am Steilhang kein Schutt, er sähe aus wie Pflaster
    vec3 s1=textureGrad(stS,q/1.7,dX.xz/1.7,dY.xz/1.7).rgb,s2=textureGrad(stS,q/19.+.3,dX.xz/19.,dY.xz/19.).rgb;
    vec3 schut=max(vec3(.34)+(s1-.35)*.7,vec3(.08))*(.45+1.6*dot(s2,vec3(.33)))*vec3(1.02,1.,.96);
    schut*=mix(vec3(.42,.40,.34),vec3(1.),smoothstep(.55,1.,vFu+(n3.g-.5)*.3+(n1.g-.5)*.2+(g1-.4)*.2*nearK)); // zur Straße hin dunkler, die helle Halde gäbe dort einen Saum
    // Almwiese: Grün nach der Art Direction, Zeichnung aus der Wiesentextur in zwei Größen
    vec3 w1=textureGrad(stW,q/4.,dX.xz/4.,dY.xz/4.).rgb,w2=textureGrad(stW2,mat2(.8,.6,-.6,.8)*q/4.7,mat2(.8,.6,-.6,.8)*dX.xz/4.7,mat2(.8,.6,-.6,.8)*dY.xz/4.7).rgb;
    float trk=smoothstep(.55,.85,n1.g*.6+n3.g*.4+steil*.5)*.6;
    vec3 alm=mix(stAlm(q),vec3(.265,.245,.078),trk*.6),tx=mix(w1,w2,smoothstep(.1,.5,trk+(n3.r-.5)*.5));
    alm=mix(alm*(.9+.2*n2.r),tx*(.7+1.6*dot(alm,vec3(.3,.6,.1))),.35*(1.-.75*smoothstep(40.,230.,dist)));
    alm*=mix(vec3(.74,.84,.86),vec3(1.34,1.19,.82),smoothstep(.36,.66,n3.g*.55+n1.r*.45))*(.86+.28*smoothstep(.3,.7,n1.g*.5+n3.r*.5)); // große Flecken: sattgrün bis trocken
    { float st_=1.-smoothstep(.62,.93,fn.y); alm=mix(alm,vec3(dot(alm,vec3(.3,.6,.1)))*vec3(.98,.93,.8),st_*.7)*(1.-.28*st_); } // am Steilhang gedämpft olivgrau, kein Gelbstich
    alm=mix(alm,schut*.75,smoothstep(.72,.82,n3.g*.5+n1.r*.5+(g1-.5)*.4)*.4*smoothstep(.97,.90,an.y)); // Steiniges
    vec3 bs=mix(alm,schut,su),kp=vec3(0.);
    if(fr>.003)kp=bu*.9;
    // Wandfuß an der Straße: dunkle, unregelmäßige Kante aus Schutt und Grasbüscheln
    float fu=max(1.-smoothstep(.88,.97,fn.y),smoothstep(.1,.45,su+fr))*(1.-smoothstep(.02,.26,vFu+(n3.g-.5)*.22+(n1.g-.5)*.14+(g1-.4)*.16*nearK));
    if(fu>.003){float sf=dot(stTri(stK,vW,dX,dY,stBlend(fn),5.),vec3(.33));
     vec3 fc=mix(vec3(.028,.027,.022),vec3(.27,.245,.19),smoothstep(.07,.45,sf));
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
 tausch('diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);}','diffuseColor.rgb=mix(diffuseColor.rgb,we,sn);kipp+=stB*sn;}')};

/* ================= Berge am Himmel: ersetzt für das Stelvio die Ketten aus v3.js (v3P.x ist der Anteil Stelvio). Die gemalten Ketten aus dem Asset-Studio, vier Staffeln in verschiedenen Größen, mit Dunst gestaffelt ================= */
const K={stDa:U.stDa,stP1:leer(0,0,0,0),stP2:leer(0,0,0,0),stP3:leer(0,0,0,0)};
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
const start=o=>{const{S,ground,away,frei,snowy,snowU,GL,Fein,feinU}=o;if(!self.PILOT?.mit('stelvio'))return nichts;bereit=true;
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
  diffuseColor.rgb*=stFels(vW,stn,dx,dy,0.,dist,stB)*1.04;
  float sn=snowOf(vW,0.)*smoothstep(.45,.75,stn.y+stB.y*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.91),sn);
  float moos=smoothstep(.72,.95,stn.y+stB.y*.4)*(1.-sn)*smoothstep(.35,.65,sin(vW.x*.19+vW.z*.11)*sin(vW.z*.23-vW.x*.07)*.5+.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.14,.035),moos*.85);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(stB*.9,0.)).xyz);')};felsM.customProgramCacheKey=()=>'stfels';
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
  const N={kind:'st_fir',q:{B:0},teile:[],n:0,schatten:0}; // eine Stufe für alle Entfernungen: zwei Zeichenaufrufe und ein Schatten
  teile(N,stamm(1),rinde,false,false);const kr1=kronen(1,1),kr2=kronen(2,.8);{const g=new T.BufferGeometry(),n=kr1.attributes.position.count;kr2.rotateY(.55);kr2.translate(0,.35,0);for(const q of['position','uv','normal','color']){const a=kr1.attributes[q],b=kr2.attributes[q],x=new Float32Array(a.array.length+b.array.length);x.set(a.array);x.set(b.array,a.array.length);g.setAttribute(q,new T.BufferAttribute(x,a.itemSize))}g.setIndex([...kr1.index.array,...Array.from(kr2.index.array,i=>i+n)]);teile(N,g,laubM,false,true);N.teile[N.teile.length-1].receiveShadow=false}NAH.st_fir=N};

 /* ---- Sorten: je eine InstancedMesh ---- */
 const sorten={},neu=(name,g,m,max,schatten,feld)=>{const I=new T.InstancedMesh(g,m,max);I.frustumCulled=false;I.count=0;I.visible=false;I.castShadow=schatten;I.receiveShadow=true;I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.setColorAt(0,C.set(0xffffff));
  if(feld){const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('feld',a)}I.matrixAutoUpdate=false;S.add(I);return sorten[name]={I,max,n:0,feld}};
 const SCHIENEN=['planke','plankeA','plankeE'],WAENDE=['wand1','wand2'],LATSCHEN=['latsche0','latsche2'],BROCKEN=['brocken1','brocken2','brocken3'],KARTEN={};
 let gebaut=false,zink=null;const baue=()=>{gebaut=true;const s=gruppe,g=gemein;
  // Wandfelsen: Normalen je Ecke teilweise mitteln, sonst stehen sie facettiert vor der Wand
  const weich=g=>{const P=g.attributes.position,N_=g.attributes.normal,sum=new Map(),k=i=>Math.round(P.getX(i)*50)+','+Math.round(P.getY(i)*50)+','+Math.round(P.getZ(i)*50),v=new T.Vector3(),w=new T.Vector3();
   for(let i=0;i<P.count;i++){const s_=sum.get(k(i))||sum.set(k(i),new T.Vector3()).get(k(i));s_.add(v.fromBufferAttribute(N_,i))}
   for(let i=0;i<P.count;i++){w.copy(sum.get(k(i))).normalize();v.fromBufferAttribute(N_,i).lerp(w,.65).normalize();N_.setXYZ(i,v.x,v.y,v.z)}N_.needsUpdate=true;return g};
  for(const f of WAENDE){neu(f+'n',weich(s.netz(f,0)),felsM,30,true);neu(f+'f',weich(s.netz(f,1)),felsM,130,false)}
  for(const f of BROCKEN)neu(f+'n',s.netz(f,0),felsM,30,f===BROCKEN[0]); // nur eine Sorte wirft Schatten (Aufrufe)
  const std=(n,o)=>{const m=new T.MeshStandardMaterial({map:n,...o});return m};
  neu('brocken4n',s.netz('brocken1',1),felsM,600,false); // auch die fernen b und c: in der Ferne sieht man die Form nicht
  zink=std(s.bild('schiene'),{color:0xd8d8d4,metalness:.3,roughness:.45,envMapIntensity:.8});
  for(const f of SCHIENEN){neu(f,s.netz(f,0),zink,50,true);if(f==='planke')neu(f+'F',s.netz(f,1),zink,260,false)}
  for(const f of['pfostenL','pfostenR'])neu(f,s.netz(f,0),std(s.bild('schiene'),{roughness:.6}),160,false);
  const gr=g.bild('gras'),kr=s.bild('blumen');KARTEN.gras=g.karten('gras');KARTEN.blumen=s.karten('blumen');
  for(const t of[gr,kr])t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  neu('gras',kreuz(),windig(new T.MeshLambertMaterial({map:gr,alphaTest:.3,side:T.DoubleSide}),true,true),8000,false,true);
  neu('kraut',kreuz(),windig(new T.MeshLambertMaterial({map:kr,alphaTest:.4,side:T.DoubleSide}),true),2400,false,true);
  const lm=windig(new T.MeshLambertMaterial({map:g.bild('zweige'),vertexColors:true,alphaTest:.38}),false),nadeln=(f,l)=>s.form(f,l).find(t=>t.s==='ge001_leaves').g.clone();
  for(const f of LATSCHEN)neu(f+'n',nadeln(f,0),lm,40,false);neu('latsche0f',nadeln('latsche0',1),lm,150,false);
  fichten()};

 /* ---- Zellen: feste Plätze, aus dem Ort allein gewürfelt ---- */
 const neigung=(x,z,e)=>{const gx=(ground(x+e,z)-ground(x-e,z))/(2*e),gz=(ground(x,z+e)-ground(x,z-e))/(2*e);return[gx,gz,Math.hypot(gx,gz)]};
 const MASS={wand1:[5.2,2.2,6.8],wand2:[7.3,2.6,8.8],brocken1:[.53,.5,.87],brocken2:[1.03,.84,1.3],brocken3:[1.37,1.3,1.9]},E_=new T.Vector3(),FAK={brocken1:1.3,brocken2:.8,brocken3:.62,brocken4:1.1,brocken1f:1.3};
 const satz=(f,x,y,z,drehung,sx,sy,sz,kipp=0,roll=0,farbe=1,extra)=>{const fk=FAK[f]||1;sx*=fk;sy*=fk;sz*=fk;Q.setFromEuler(E.set(kipp,drehung,roll,'YXZ'));M.compose(V.set(x,y,z),Q,SK.set(sx,sy,sz));
  const m_=MASS[f];let weg=false;if(m_){let hoch_=-1e9;const prob=(a,h,c,darf)=>{E_.set(a*m_[0],h*m_[2],c*m_[1]).applyMatrix4(M);if(away(E_.x,E_.z)<5.5)weg=true;hoch_=Math.max(hoch_,E_.y-ground(E_.x,E_.z)-darf)},wand=f[0]==='w';
   for(const a of[-.85,0,.85]){prob(a,0,-.8,-.2*sy);prob(a,0,.8,wand?.25*sy:-.2*sy);if(wand){prob(a,.55,0,.9*sy);prob(a,.95,-.5,1.3*sy)}}
   if(hoch_>0){y-=Math.min(hoch_,m_[2]*sy*.75);M.compose(V.set(x,y,z),Q,SK)}}
  let m2;const um={brocken2:[MASS.brocken2,MASS.brocken1],brocken3:[MASS.brocken3,MASS.brocken1],latsche2:[[1.92,2.3,.9],[1.05,1.05,.56]]}[f];if(um){const[a_,b_]=um;m2=M.clone().scale(new T.Vector3(a_[0]/b_[0],a_[2]/b_[2],a_[1]/b_[1])).toArray(new Float32Array(16))}
  if(f.startsWith('brocken')){const g_=MASS[f]||MASS.brocken1,rr=Math.max(.2,Math.max(g_[0],g_[1])*sx*.9),h=[ground(x,z),ground(x+rr,z),ground(x-rr,z),ground(x,z+rr),ground(x,z-rr)],lo=Math.min(...h);
   if(Math.max(Math.abs(h[1]-h[2]),Math.abs(h[3]-h[4]),Math.max(...h)-lo)/(2*rr)>.7)weg=true;else if(y>lo-.15*g_[2]*sy){y=lo-.15*g_[2]*sy;M.compose(V.set(x,y,z),Q,SK)}}
  return{m2,weg,f,x,z,gr:sx/fk,m:M.toArray(new Float32Array(16)),c:farbe,...extra}};
 /* Fels: Zellen von 96 m, ein Versuch je 11 m. Die Wand steht längs zum Hang, mit der Vorderseite talwärts, und steckt tief drin */
 const felsZelle=function*(ci,cj){const L=[],G=96,a=10.5,n=Math.ceil(G/a);
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;if(anteil(x,z)<r(3)*.6+.3)continue;const w=away(x,z);if(w<8.5||w>45&&(X+Z&1))continue; // fern reicht jeder zweite Platz
    const[gx,gz,s]=neigung(x,z,7);if(s<.34)continue;const ux=gx/(s||1),uz=gz/(s||1),dreh=Math.atan2(-ux,-uz),y=ground(x,z);
    const wand=vn(x/74,z/74,21)*.65+vn(x/27,z/27,22)*.35; // Felsbänder und Wiese dazwischen
    if(s>.6&&wand>(w<40?.22:.3)&&(ground(x+ux*14,z+uz*14)-ground(x-ux*5,z-uz*5))/19>.5){const oben=(ground(x+ux*16,z+uz*16)-y)/16,krone=oben<s*.55;if(oben<0&&s<.9)continue; // Kante: dort größer und höher, damit die Silhouette bricht
      const f=WAENDE[(r(4)*3|0)%2],halb=f==='wand2'?7.3:f==='wand1'?5.2:4.1;let k=1.25+r(5)*r(5)*1.5+(krone?.1:0)+(wand-.4)*.9;k=Math.min(k,(w-5.6)/2.7,2.5);if(k<.45)continue;
      const lehne=(1.5708-Math.atan(s))*.72;if(!frei(x,z,k*1.5))continue;
      L.push(satz(f,x,y-k*(krone?.6:1.6),z,dreh+(r(6)-.5)*.45,k*1.1,k*(.8+r(7)*.55),k*(.85+r(8)*.35),-lehne*(.8+r(9)*.4),(r(10)-.5)*.16-.1,.86+r(11)*.28));
      for(let q=0;q<3;q++){const d=(r(100+q)-.5)*15,h=(r(110+q)-.35)*13,bx=x-uz*d+ux*h/Math.max(s,.7),bz=z+ux*d+uz*h/Math.max(s,.7),bk=.8+r(120+q)*r(120+q)*2,bw=away(bx,bz);if(bw<6.8+bk*1.1||!frei(bx,bz,bk*1.5))continue;const[,,bs]=neigung(bx,bz,3);if(bs<.5)continue;const tf=Math.min(bs,2.2);
        L.push(satz(BROCKEN[r(130+q)*3|0],bx+ux*bk*.45,ground(bx,bz)-bk*(.45+.4*tf),bz+uz*bk*.45,dreh+(r(140+q)-.5)*.9,bk*1.25,bk*(.8+r(150+q)*.7),bk*.9,-.25-r(160+q)*.3,(r(170+q)-.5)*.5-.15,.88+r(180+q)*.25))}
      if(w<34){let t=2,fx=x,fz=z;while(t<=24){fx=x-ux*t;fz=z-uz*t;if(away(fx,fz)<7.6||neigung(fx,fz,2)[2]<.5)break;t+=2.5} // Geröll, wo die Wand aufsetzt
        for(let q=0;q<5;q++){const d=(r(200+q)-.5)*11,v=(r(210+q)-.4)*3.2,bx=fx-uz*d+ux*v,bz=fz+ux*d+uz*v,bk=.22+r(220+q)*r(220+q)*(q?.7:1.5);if(away(bx,bz)<5.8+bk)continue;L.push(satz(BROCKEN[r(230+q)*3|0],bx,ground(bx,bz)-bk*.35,bz,r(240+q)*6.3,bk*1.2,bk*(.6+r(250+q)*.5),bk,(r(260+q)-.5)*.6,(r(261+q)-.5)*.6,.92+r(262+q)*.25))}}
      if(w<30){let t=2,fx=x,fz=z;while(t<=24){fx=x-ux*t;fz=z-uz*t;if(away(fx,fz)<7||neigung(fx,fz,2)[2]<.42)break;t+=2.5}
        for(let q=0;q<14;q++){const aus=r(300+q)*r(320+q),d=(r(340+q)-.5)*(9+aus*6),v=1.5-aus*9,bx=fx-uz*d+ux*v,bz=fz+ux*d+uz*v,bk=.12+r(360+q)*r(380+q)*.55*(1.2-aus);if(away(bx,bz)<5.5+bk)continue;
          L.push(satz('brocken4',bx,ground(bx,bz)-bk*.25,bz,r(400+q)*6.3,bk*1.2,bk*(.6+r(420+q)*.5),bk,(r(440+q)-.5)*.7,(r(460+q)-.5)*.7,.95+r(480+q)*.25))}}
      if(r(12)<.5){const d=(r(13)-.5)*14,bx=x-ux*(3+r(14)*8)-uz*d,bz=z-uz*(3+r(14)*8)+ux*d,bk=.6+r(15)*r(15)*2.4;if(away(bx,bz)>7.5+bk*1.4&&frei(bx,bz,bk*2))L.push(satz(BROCKEN[r(16)*3|0],bx,ground(bx,bz)-bk*.45,bz,r(17)*6.3,bk,bk*(.7+r(18)*.5),bk,(r(19)-.5)*.6,(r(20)-.5)*.6,.85+r(21)*.3))}}
    else{ // Schutt unter Wänden, sonst einzelne Blöcke in der Wiese
      const ueber=(ground(x+ux*26,z+uz*26)-y)/26,schutt=ueber>.62&&s<.85;if(!schutt&&!(r(4)<.11&&s>.36))continue;
      for(let q=0,m=schutt?3:1+(r(5)*3|0);q<m;q++){const d=q?2.5+r(30+q)*5:0,t=r(40+q)*6.3,bx=x+Math.cos(t)*d,bz=z+Math.sin(t)*d,bk=q?.28+r(50+q)*.5:schutt?.5+r(6)*.9:.7+r(6)*r(6)*2;if(away(bx,bz)<7+bk*1.4||!frei(bx,bz,bk*2))continue;
        L.push(satz(BROCKEN[(r(60+q)*3)|0],bx,ground(bx,bz)-bk*(schutt?.3:.4),bz,r(70+q)*6.3,bk,bk*(.6+r(80+q)*.45),bk,(r(90+q)-.5)*.7,(r(91+q)-.5)*.7,.9+r(92+q)*.25))}}
   }yield}
  return L.filter(t=>!t.weg)};
 /* Latschen: Nester am Hang und hinter der Leitplanke. Zellen wie beim Fels */
 const buschZelle=function*(ci,cj){const L=[],G=96,n=22;
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+100),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;
    const nest=vn(x/38,z/38,23)*.7+vn(x/13,z/13,24)*.3;if(nest<.30||anteil(x,z)<.5)continue;const w=away(x,z),[fx_,fz_,fs]=neigung(x,z,3),fuss=fs<.7&&neigung(x+fx_/(fs||1)*7,z+fz_/(fs||1)*7,3)[2]>.8,ab=fuss?.30:w<20?.39:.43;if(w<7.2||nest<ab||r(3)>(nest-ab)*10)continue;if(fs>.7)continue;const s=fs;let y=ground(x,z);if(snowy(x,z,y)>.45)continue;
    const k=Math.min(.85+r(4)*1.3,(w-5.4)/1.6);if(!frei(x,z,k))continue;const v=r(8)*2|0,m=k*[1.12,.66][v]*(fuss?1.25:1),rr=m*[1,1.9][v],h_=[ground(x+rr,z),ground(x-rr,z),ground(x,z+rr),ground(x,z-rr),y];if(Math.max(...h_)-Math.min(...h_)>rr*1.3)continue;y=(y+Math.min(...h_))/2;
    L.push(satz(LATSCHEN[v],x,y-.08,z,r(5)*6.3,m,m*(.85+r(6)*.35),m,0,0,.8+r(7)*.35))}yield}
  return L};
 /* Gras und Blumen: Zellen von 24 m, nur nah */
 const grasZelle=function*(ci,cj){const L=[],G=24,a=Fein.detail>1?.7:1.25,n=Math.ceil(G/a),kg=KARTEN.gras,kk=KARTEN.blumen,art=(l,s)=>l.filter(c=>c.name.startsWith(s)),
   alpin=[...art(kg,'alpine'),...art(kg,'lush')],duerr=[...art(kg,'dry'),...art(kg,'alpine'),...art(kg,'seed').slice(0,1)],blumen=[['daisy','arnica'],['clover','daisy'],['gentian','bell','daisy'],['arnica','umbel'],['lupine','clover','daisy'],['rose','daisy']].map(l=>l.flatMap(s=>art(kk,s)));
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+200),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n,w=away(x,z);if(w<4.55)continue;
    const fleck=vn(x/7,z/7,25)*.65+vn(x/2.4,z/2.4,26)*.35,rand=glatt(w,4.6,7.5);if(r(3)>.25+fleck*1.1&&rand>.5||anteil(x,z)<r(4))continue;
    const y=ground(x,z),[,,s]=neigung(x,z,1.2);if(s>.82||snowy(x,z,y)>.2+r(5)*.3)continue;
    const insel=vn(x/9,z/9,27),blume=insel>.48&&r(6)<(insel-.48)*(w<13?5:2.6)&&w>4.9;
    if(blume){const l=blumen[(vn(x/29,z/29,28)*9|0)%6];for(let q=0;q<1;q++){const c=l[r(8+q)*l.length|0],h=c.m[1]*(.38+r(9+q)*.28),b=h*c.m[0]/c.m[1];L.push(satz('kraut',x+q*(r(31)-.5)*.9,y-.03,z+q*(r(32)-.5)*.9,r(10+q)*6.3,b,h,b,0,0,1,{feld:c.uv}))}}
    const l=vn(x/13,z/13,29)>.58?duerr:alpin,c=l[r(12)*l.length|0],h=mix(.14,.18+fleck*fleck*.4,rand)*(.8+r(13)*.45)*(w<10?1.12:1),b=Math.max(h*c.m[0]/c.m[1]*1.05,.36);
    L.push(satz('gras',x,y-.035,z,r(14)*6.3,b,h,b,0,0,.9+r(15)*.2,{feld:c.uv}));
    if(w<9.5){const h2_=h*(.65+r(26)*.45),b2=Math.max(h2_*c.m[0]/c.m[1]*1.2,.28);L.push(satz('gras',x+(r(27)-.5)*.7,y-.04,z+(r(28)-.5)*.7,r(29)*6.3,b2,h2_,b2,0,0,.9+r(30)*.2,{feld:c.uv}))}
    if(r(19)<(w<14?.035:.009)&&w>6){const bk=.22+r(20)*r(20)*.8;for(let q=0;q<(r(21)<.4?3:1);q++)L.push(satz('brocken4n',x+q*bk*.9,y-bk*.3,z+(q&1)*bk,r(23+q)*6.3,bk*(1.2-q*.3),bk*(.8-q*.15),bk,(r(24)-.5)*.3,0,.78))} // helle Steine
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
  for(const n of['geroella'])art(n,n,M_.halde,0,40,false,1,1,0,260);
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
    for(let q=0;q<2;q++){const a=x-p.nz*q*5*(i&1?1:-1),b=z+p.nx*q*5*(i&1?1:-1),k=1-q*.35;if(away(a,b)>5.6+k*3)stell('geroella',a,hoeh(a,b)-.08,b,Math.atan2(-p.nx*s,-p.nz*s),k,3)}break}}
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
 /* Das Gras zu Füßen zuerst, dann über alle Lagen das Nächste. Nach einem Sprung (frisch) wartet das fernere Gras */
 const naechste=e=>{let b=null,m=1e9;const such=(L,weit)=>{const w=Math.min(weit,L.weit());for(let i=Math.floor((e.x-w)/L.G);i<=(e.x+w)/L.G;i++)for(let j=Math.floor((e.z-w)/L.G);j<=(e.z+w)/L.G;j++){const d=abstand(L,i,j,e);if(d<w&&d<m&&!L.Z.has(i+','+j)){m=d;b={L,k:i+','+j,i,j,d}}}};
   such(lagen[2],40);if(!b)for(const L of lagen)if(!frisch||L!==lagen[2])such(L,1e9);
   if(b)b.g=b.L.bau(b.i,b.j);return b};
 const schreibe=(s,t,farbe,m=t.m)=>{if(!s||s.n>=s.max)return;const o=s.n++;s.I.instanceMatrix.array.set(m,o*16);const F=s.I.instanceColor.array;F[o*3]=farbe[0];F[o*3+1]=farbe[1];F[o*3+2]=farbe[2];if(s.feld)s.I.geometry.attributes.feld.array.set(t.feld,o*4)};
 const knapp={wand:[8,45],brocken:[20,60],latsche:[14,40]};
 const vergraben=t=>t.weg??=ground(t.ex,t.ez)>t.ey+1.6; // eine Straße, die im Hang steckt, lässt ihre Planken nicht herausragen
 const fuelle=e=>{const teil=[.12,.22,.3,.7,1][Fein.detail],karten=[.2,.35,.45,.8,1][Fein.detail],eng=snowy(e.x,e.z,ground(e.x,e.z))>.4;for(const n in sorten){const o=sorten[n],k=knapp[/^(wand|fuss)/.test(n)?'wand':/^brocken/.test(n)?'brocken':/^latsche/.test(n)?'latsche':n];o.n=0;o.voll??=o.max;const w=Math.ceil(o.voll*(k?teil:n==='gras'||n==='kraut'?karten:1));o.max=eng&&k?Math.min(w,k[n.endsWith('f')?1:0]):w} /* kleine Stufen: die nächsten Plätze genügen */
  const det=Fein.detail,[rocks,busch,gras]=lagen;
  for(const L of[rocks,busch,gras]){const w=L.weit();const nach=[];for(const[k,z]of L.Z){const d=abstand(L,z.i,z.j,e);if(d>w+120)L.Z.delete(k);else if(d<=w)nach.push([Math.hypot((z.i+.5)*L.G-e.x,(z.j+.5)*L.G-e.z),z])}
   nach.sort((a,b)=>a[0]-b[0]);for(const[,z]of nach){for(const t of z.l){const q=Math.hypot(t.x-e.x,t.z-e.z);if(L===rocks&&gesperrt.has(feld5(t.x,t.z)))continue;
     if(L===rocks){if(q>w||q>90&&t.gr<.75||q>150&&t.gr<.9||q>330&&t.gr<1.7)continue;const nah=q<[0,25,40,140,170][det];if(t.f[0]==='b'&&!nah||t.f==='brocken4')schreibe(sorten.brocken4n,t,[t.c,t.c,t.c],t.m2);else schreibe(sorten[t.f+(nah?'n':'f')],t,[t.c,t.c,t.c])}
     else if(q<w){const c=t.c,lt=t.f[0]==='l',f=t.f==='gras'?[c,c,c]:t.f[0]==='l'?[c*.8,c*.95,c*.72]:t.f==='kraut'?[1,1,1]:[c,c,c];
      if(t.f[0]!=='l'&&q>w*(.6+.4*h2(t.x*8|0,t.z*8|0,7)))continue;if(lt&&q>=[0,0,30,45,55][det])schreibe(sorten.latsche0f,t,f,t.m2);else schreibe(sorten[lt?t.f+'n':t.f],t,f)}}}}
  const von=new Set(),bis=new Set();for(const t of planken.values()){von.add(t.von);bis.add(t.bis)} // wo die Kette beginnt oder endet, taucht die Planke ab (lokal -x beim Anfangsstück)
  for(const t of planken.values()){if(vergraben(t))continue;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<[120,180,260,500,600][det]){const f=det<2?'planke':!bis.has(t.von)?(t.s>0?'plankeA':'plankeE'):!von.has(t.bis)?(t.s>0?'plankeE':'plankeA'):'planke';schreibe(sorten[q<[0,0,25,45,45][det]?f:'plankeF'],t,[1,1,1])}}
  for(const t of pfosten.values()){if(vergraben(t))continue;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<400)schreibe(sorten[det<2?'pfostenR':t.f],t,[1,1,1])}
  if(bei2.arten&&det>1)for(const t of dinge){const a=bei2.arten[t.f],q=Math.hypot(t.x-e.x,t.z-e.z);if(q<a.weit*[.4,.5,.7,1,1][det])schreibe(q<a.fern&&det>1?sorten[t.f+'n']:sorten[t.f+'f']||sorten[t.f+'n'],t,[t.c,t.c,t.c])}
  aktiv=false;for(const n in sorten){const{I,n:c,feld}=sorten[n];I.count=c;I.visible=c>0;if(!c)continue;aktiv=true;for(const[a,z]of[[I.instanceMatrix,16],[I.instanceColor,3],...feld?[[I.geometry.attributes.feld,4]]:[]]){a.clearUpdateRanges();a.addUpdateRange(0,c*z);a.needsUpdate=true}}};
 let dreckig=false,uhr=0;
 api.dbg={planken,sorten,lagen,ground,away,neigung};
 return{tick(e,sprung){const w=anteil(e.x,e.z);U.stHier.value=w;const nah=w>0||anteil(e.x+400,e.z)>0||anteil(e.x-400,e.z)>0||anteil(e.x,e.z+400)>0||anteil(e.x,e.z-400)>0;
   if(!nah){if(aktiv){for(const n in sorten)sorten[n].I.visible=false;aktiv=false;ox=1e9}sprang=false;return}
   sprang||=sprung;feinheit=Fein.detail;lade();if(!gruppe)return;if(!gebaut)baue();if(!bei2&&w>0&&Fein.detail>1)beiwerk().catch(x=>console.warn('Stelvio Beiwerk:',x.message));
   if(Fein.detail!==stufe){stufe=Fein.detail;zink.metalness=stufe?.3:0; // ohne Spiegelung wäre Metall dunkel
    lagen[2].Z.clear();arbeit=null} // nur das Gras hängt an der Stufe, Fels und Büsche bleiben stehen
   if(sprang){frisch=true;sprang=false;arbeit=null} // viel Zeit je Bild nur nach einem Sprung, sonst stockt das Fahren
   const t0=performance.now(),zeit=frisch?250:3.5;
   while(performance.now()-t0<zeit){arbeit??=naechste(e);if(!arbeit){if(!frisch)break;frisch=false;continue}
    const r=arbeit.g.next();if(r.done){arbeit.L.Z.set(arbeit.k,{i:arbeit.i,j:arbeit.j,l:r.value});dreckig=true;if(frisch&&arbeit.d>220)frisch=false;arbeit=null}}
   uhr++;if(Math.hypot(e.x-ox,e.z-oz)>8||dreckig&&uhr>12){ox=e.x;oz=e.z;dreckig=false;uhr=0;fuelle(e)}}}};

/* Farben der Landschaft: Fichten dunkel und abwechslungsreich, Sträucher grün statt rot, Blüten weiß, gelb, blau. Nur Farben, die Plätze bleiben */
const lande=l=>{if(!self.PILOT?.mit('stelvio'))return;for(const q of l)if(q.id==='b-stelvio'){q.trees=(q.trees||[]).map(t=>t[0]==='fir'?[t[0],t[1],['#86a888','#678d72','#a3bd8c','#57795f']]:t[0]==='bush'?[t[0],t[1],['#5f7848','#6f8450','#7c8456']]:t);q.flowers=['#ffffff','#ffd23e','#7a86e0']}};
/* Schnee auf der Straße: körnige, klare Ränder statt weicher Schmierflecken. Eigene Kopie je Material, anderswo bleibt die Straße */
const bahnen=new Map(),strasse=m=>{if(!an('rand'))return m;let n=bahnen.get(m);if(n)return n;n=m.clone();const was=m.onBeforeCompile,key=m.customProgramCacheKey();
 n.onBeforeCompile=(s,r)=>{was.call(n,s,r);const a='smoothstep(.62,.8,vn(vF.xz*.23)*.75+vn(vF.xz*1.7)*.25)*.38',b='smoothstep(.40,.485,abs(vMapUv.x-.5)+(vn(vF.xz*.9)-.5)*.09)';if(!s.fragmentShader.includes(a)){console.warn('Stelvio: Schneekante nicht gefunden');return}
  s.fragmentShader=s.fragmentShader.replace(a,'smoothstep(.645,.675,vn(mod(vF.xz,256.)*.23)*.55+vn(mod(vF.xz,256.)*1.9)*.25+vn(mod(vF.xz,64.)*7.)*.2)*.62').replace(b,'smoothstep(.43,.456,abs(vMapUv.x-.5)+(vn(mod(vF.xz,256.)*.9)-.5)*.09+(vn(mod(vF.xz,64.)*5.)-.5)*.045)')};
 n.customProgramCacheKey=()=>'stbahn '+key;bahnen.set(m,n);return n};

/* ================= Vom Straßenbau ================= */
var api;const wegpunkte=new Map(),merke=(p,n)=>wegpunkte.set((p.x*2|0)+','+(p.z*2|0),{x:p.x,y:p.y,z:p.z,nx:n.x,nz:n.z}),planken=new Map(),pfosten=new Map(),nichts={tick(){}};
/* true: hier steht die neue Planke, das alte Band entfällt. Von Punkt i zum nächsten ein Stück, in der Länge angepasst */
const planke=(r,i,s)=>{if(!an('rand'))return false;const p=r.P[i%r.N],q=r.P[(i+1)%r.N];if(!p||!q||!ist(p.x,p.z))return false;const n=r.right[i%r.N],m=r.right[(i+1)%r.N];merke(p,n);const 
  a=new T.Vector3(p.x+n.x*s*4.85,p.y,p.z+n.z*s*4.85),b=new T.Vector3(q.x+m.x*s*4.85,q.y,q.z+m.z*s*4.85),d=b.clone().sub(a),l=d.length();if(l<.5||l>9)return true;
  // Die Vorderseite der Planke (lokal -z) zeigt zur Straße
  const x=d.clone().multiplyScalar(s<0?-1/l:1/l),z=new T.Vector3().crossVectors(x,new T.Vector3(0,1,0)).normalize(),y=new T.Vector3().crossVectors(z,x),M=new T.Matrix4().makeBasis(x,y,z);
  M.scale(new T.Vector3(l/4*1.01,1,1)).setPosition((a.x+b.x)/2,(a.y+b.y)/2-.04,(a.z+b.z)/2);planken.set((p.x*2|0)+','+(p.z*2|0)+s,{s,von:(a.x*2|0)+','+(a.z*2|0)+s,bis:(b.x*2|0)+','+(b.z*2|0)+s,x:p.x,z:p.z,ex:a.x,ez:a.z,ey:a.y,m:M.toArray(new Float32Array(16))});return true};
const pfahl=(p,n,o,y)=>{if(!an('rand')||!ist(p.x,p.z))return false;merke(p,n);const x=p.x+n.x*o,z=p.z+n.z*o,M=new T.Matrix4().makeRotationY(Math.atan2(-n.z,n.x)+Math.PI/2).setPosition(x,y-.05,z);pfosten.set((x|0)+','+(z|0),{f:o>0?'pfostenR':'pfostenL',x,z,ex:x,ez:z,ey:y,m:M.toArray(new Float32Array(16))});return true};
/* Die alten Halme, Farne und Kiesel weichen im Stelvio den Karten aus dem Atlas */
const ohne=(x,z)=>!!gruppe&&an('wiese')&&anteil(x,z)>h2(x*4|0,z*4|0,5)*.6+.2;
/* Schneewälle am Stelvio: Struktur statt Knete */
let schnee_=null;const schnee=basis=>{if(schnee_)return schnee_;const m=basis.clone();m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D stK,stKn,stS;uniform float stDa;').replace('#include <color_fragment>',`#include <color_fragment>
  if(stDa>.5){float a=texture2D(stS,vW.xz/13.).r,b=texture2D(stK,vec2(vW.x+vW.z,vW.y*3.)/17.).r,c=texture2D(stS,vW.xz/2.3).r;
  diffuseColor.rgb*=.66+.46*smoothstep(.2,.52,a*.6+b*.4)+.25*(c-.35);
  float dreck=smoothstep(.42,.62,a*.55+c*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.27),dreck*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175),smoothstep(.7,.92,b+c*.5)*.8);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(stDa>.5){vec3 n_=texture2D(stKn,vW.xz/5.7).xyz*2.-1.;normal=normalize(normal+(viewMatrix*vec4(n_.x,0.,n_.y,0.)).xyz*.35);}')};m.customProgramCacheKey=()=>'stschnee';return schnee_=m};
return api={nah:(NAH,k)=>{if(self.PILOT?.mit('stelvio'))baumkit={NAH,...k}},tanne:(x,z)=>feinheit>1&&ist(x,z),da:()=>!!gruppe,vorlaeufig,teile,rand:(x,z)=>an('rand')&&ist(x,z),set nachsaeen(f){nachsaeen=f},lande,strasse,himmel,anteil,ist,form,boden,start,planke,pfahl,ohne,schnee}})();

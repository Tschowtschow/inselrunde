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
const U={stDa:{value:0},stHier:{value:0},stK:leer(140,134,122),stKn:leer(128,128,230),stS:leer(130,120,100),stW:leer(100,110,50)};
/* Bis alles da ist (und wenn etwas fehlt, auf Dauer) bleibt das alte Bild: stDa schaltet Fels, Ketten und Schneewälle erst dann ein, die alten Teile (vorlaeufig) verschwinden erst dann.
   Nach einem Fehlschlag ein neuer Versuch nach einer Minute */
let gruppe=null,gemein=null,laedt=null,sperre=0,nachsaeen=null;const alt=[];
const weg=o=>{o.layers.disableAll();o.userData.fuss=null}; // Ebenen statt visible: das schalten andere bei jedem Bild um
const vorlaeufig=(S,setzen)=>{const n=S.children.length;setzen();for(const o of S.children.slice(n))gruppe?weg(o):alt.push(o)};
const teile=(S,spots,setzen,neu=t=>ist(t.x,t.z))=>{const a=[],n=[];for(const t of spots)(neu(t)?a:n).push(t);if(n.length)setzen(n);if(a.length&&!gruppe)vorlaeufig(S,()=>setzen(a))};
const lade=()=>{if(laedt||performance.now()<sperre)return;laedt=(async()=>{const[s,g]=await Promise.all([ASSETS.hole('stelvio'),ASSETS.hole('gemeinsam')]);if(!s||!g)throw Error('Gruppe fehlt');
 const b=[s.bild('kalk'),s.bild('kalk','n'),s.bild('schutt'),g.bild('wiese')],k=[1,2,3].map(n=>s.bild('kette'+n));for(const n of['zink','pfosten'])s.bild(n);for(const n of['gras','kraut','zweige'])g.bild(n);
 if(!(await Promise.all([s.bereit(),g.bereit()])).every(Boolean))throw Error('Bilder fehlen');
 k.forEach((t,i)=>{t.wrapT=T.ClampToEdgeWrapping;K['stP'+(i+1)].value=t});U.stK.value=b[0];if(b[1])U.stKn.value=b[1];U.stS.value=b[2];U.stW.value=b[3];U.stDa.value=1;gruppe=s;gemein=g;for(const o of alt)weg(o);alt.length=0;nachsaeen?.()})()
 .catch(e=>{console.warn('Stelvio:',e.message);laedt=null;sperre=performance.now()+60000})};

/* ================= Kalkfels im Shader: von drei Seiten, eine gemeinsame Schichtneigung für Gelände und Blöcke ================= */
const KALK=`uniform sampler2D stK,stKn;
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
 if(fein>.5){float nah=1.-smoothstep(40.,160.,dist);if(nah>0.){float d=dot(stTri(stK,p+vec3(5.,2.,9.),a,c,b,6.3),vec3(.33));l*=mix(1.,-.05+4.2*d,nah*.85);float e_=dot(stTriL(stK,p.zyx+vec3(2.,11.,5.),a.zyx,c.zyx,b.zyx,2.3),vec3(.33));l*=mix(1.,.5+2.*e_,nah*nah);}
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
 tausch('varying vec3 vW,vN;',`varying vec3 vW,vN;varying float vSt,vFu;uniform sampler2D stS,stW;uniform float stHier,stDa;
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
    float su=smoothstep(.93,.86,an.y+nz*.4)*zunge*(1.-fr);su=max(su,kw*.8*(1.-fr));
    vec3 s1=textureGrad(stS,q/4.3,dX.xz/4.3,dY.xz/4.3).rgb,s2=textureGrad(stS,q/17.+.3,dX.xz/17.,dY.xz/17.).rgb;
    float sl=dot(s1,vec3(.33))*.6+dot(s2,vec3(.33))*.4;vec3 schut=mix(vec3(.08,.085,.085),vec3(.56,.53,.47),smoothstep(.04,.42,sl));
    schut*=mix(vec3(.42,.40,.34),vec3(1.),smoothstep(.55,1.,vFu+(n3.g-.5)*.3+(n1.g-.5)*.2+(g1-.4)*.2*nearK)); // zur Straße hin dunkler, die helle Halde gäbe dort einen Saum
    // Almwiese: Grün nach der Art Direction, Zeichnung aus der Wiesentextur in zwei Größen
    vec3 w1=textureGrad(stW,q/2.6,dX.xz/2.6,dY.xz/2.6).rgb,w2=textureGrad(stW,mat2(.8,.6,-.6,.8)*q/14.,mat2(.8,.6,-.6,.8)*dX.xz/14.,mat2(.8,.6,-.6,.8)*dY.xz/14.).rgb;
    float wl=mix(1.,.55+dot(w1,vec3(.33))*2.4,.7*(1.-smoothstep(50.,220.,dist)))*(.5+dot(w2,vec3(.33))*2.8);
    float trk=smoothstep(.55,.85,n1.g*.6+n3.g*.4+steil*.5)*.6;
    vec3 alm=mix(stAlm(q),vec3(.265,.245,.078),trk*.6)*mix(1.,wl,.5)*(.9+.2*n2.r);
    alm=mix(alm,schut*.75,smoothstep(.72,.82,n3.g*.5+n1.r*.5+(g1-.5)*.4)*.4*smoothstep(.97,.90,an.y)); // Steiniges
    vec3 bs=mix(alm,schut,su),kp=vec3(0.);
    if(fr>.003)kp=bu*.9;
    // Wandfuß an der Straße: dunkle, unregelmäßige Kante aus Schutt und Grasbüscheln
    float fu=max(1.-smoothstep(.88,.97,fn.y),smoothstep(.1,.45,su+fr))*(1.-smoothstep(.02,.26,vFu+(n3.g-.5)*.22+(n1.g-.5)*.14+(g1-.4)*.16*nearK));
    if(fu>.003){float sf=dot(stTri(stS,vW,dX,dY,stBlend(fn),2.6),vec3(.33));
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
  diffuseColor.rgb*=stFels(vW,stn,dx,dy,fein,dist,stB)*1.04;
  float sn=snowOf(vW,0.)*smoothstep(.45,.75,stn.y+stB.y*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.91),sn);
  float moos=smoothstep(.72,.95,stn.y+stB.y*.4)*(1.-sn)*smoothstep(.35,.65,sin(vW.x*.19+vW.z*.11)*sin(vW.z*.23-vW.x*.07)*.5+.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.14,.035),moos*.85);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(stB*.9,0.)).xyz);')};felsM.customProgramCacheKey=()=>'stfels';
 /* Karten aus den Atlanten: Gras und Kraut als gekreuzte Rechtecke, je Instanz ein Feld des Atlas */
 const kreuz=()=>{const p=[],u=[],n=[],ix=[];for(let k=0;k<2;k++){const a=k*Math.PI/2,c=Math.cos(a)*.5,s=Math.sin(a)*.5,o=p.length/3;p.push(-c,0,-s,c,0,s,-c,1,-s,c,1,s);u.push(0,1,1,1,0,0,1,0);for(let i=0;i<4;i++)n.push(0,1,0);ix.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g};
 const windig=(m,feld,erdig)=>{m.onBeforeCompile=s=>{s.uniforms.stT=clock;
   if(erdig){s.vertexShader='varying vec3 stA;\n'+ALM+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   stA=stAlm(instanceMatrix[3].xz)*(.8+.45*uv.y);`);s.fragmentShader='varying vec3 stA;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb,stA*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/.13,.6,1.5),.8);`)}if(feld){s.vertexShader='attribute vec4 feld;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=mix(feld.xy,feld.zw,uv);')}
   s.vertexShader='uniform float stT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   {float w=sin(stT*1.7+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23)*.05*max(position.y,0.);transformed.x+=w;transformed.z+=w*.6;}
   #endif`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))};m.customProgramCacheKey=()=>'stkarte'+(feld?1:0)+(erdig?'e':'');return m};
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
  for(const f of WAENDE){neu(f+'n',s.netz(f,1),felsM,26,true);neu(f+'f',s.netz(f,2),felsM,110,false)}
  for(const f of BROCKEN){neu(f+'n',s.netz(f,1),felsM,34,true);neu(f+'f',s.netz(f,2),felsM,130,false)}
  const std=(n,o)=>{const m=new T.MeshStandardMaterial({map:n,...o});return m};
  neu('brocken4n',s.netz('brocken3',2),felsM,260,false);neu('brocken4f',s.netz('brocken3',2),felsM,200,false);
  zink=std(s.bild('zink'),{color:0xe4e2dc,metalness:.3,roughness:.45,envMapIntensity:.8,side:T.DoubleSide});neu('planken',s.netz('planke',0),zink,50,true);neu('plankef',s.netz('planke',1),zink,260,false);
  neu('pfosten',s.netz('pfosten',0),std(s.bild('pfosten'),{roughness:.7}),300,false);
  const gr=g.bild('gras'),kr=g.bild('kraut');KARTEN.gras=g.karten('gras');KARTEN.kraut=g.karten('kraut');
  for(const t of[gr,kr])t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  neu('gras',kreuz(),windig(new T.MeshLambertMaterial({map:gr,alphaTest:.3,side:T.DoubleSide}),true,true),8000,false,true);
  neu('kraut',kreuz(),windig(new T.MeshLambertMaterial({map:kr,alphaTest:.4,side:T.DoubleSide}),true),1200,false,true);
  neu('latsche',latsche(g.karten('zweige')),windig(new T.MeshLambertMaterial({map:g.bild('zweige'),vertexColors:true,alphaTest:.35,side:T.DoubleSide})),200,false)};

 /* ---- Zellen: feste Plätze, aus dem Ort allein gewürfelt ---- */
 const neigung=(x,z,e)=>{const gx=(ground(x+e,z)-ground(x-e,z))/(2*e),gz=(ground(x,z+e)-ground(x,z-e))/(2*e);return[gx,gz,Math.hypot(gx,gz)]};
 const MASS={wand1:[5.2,2.2,6.8],wand2:[7.3,2.6,8.8],wand3:[4.1,1.9,5.9],brocken1:[.6,.5,.9],brocken2:[1.4,.9,1.5],brocken3:[.9,.7,1.7]},E_=new T.Vector3();
 const satz=(f,x,y,z,drehung,sx,sy,sz,kipp=0,roll=0,farbe=1,extra)=>{Q.setFromEuler(E.set(kipp,drehung,roll,'YXZ'));M.compose(V.set(x,y,z),Q,SK.set(sx,sy,sz));
  const m_=MASS[f];let weg=false;if(m_){let hoch_=-1e9;const prob=(a,h,c,darf)=>{E_.set(a*m_[0],h*m_[2],c*m_[1]).applyMatrix4(M);if(away(E_.x,E_.z)<5.5)weg=true;hoch_=Math.max(hoch_,E_.y-ground(E_.x,E_.z)-darf)},wand=f[0]==='w';
   for(const a of[-.85,0,.85]){prob(a,0,-.8,-.2*sy);prob(a,0,.8,wand?.25*sy:-.2*sy);if(wand){prob(a,.55,0,.9*sy);prob(a,.95,-.5,1.3*sy)}}
   if(hoch_>0){y-=Math.min(hoch_,m_[2]*sy*.75);M.compose(V.set(x,y,z),Q,SK)}}
  return{weg,f,x,z,gr:sx,m:M.toArray(new Float32Array(16)),c:farbe,...extra}};
 /* Fels: Zellen von 96 m, ein Versuch je 11 m. Die Wand steht längs zum Hang, mit der Vorderseite talwärts, und steckt tief drin */
 const felsZelle=function*(ci,cj){const L=[],G=96,a=10.5,n=Math.ceil(G/a);
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n;if(anteil(x,z)<r(3)*.6+.3)continue;const w=away(x,z);if(w<8.5||w>45&&(X+Z&1))continue; // fern reicht jeder zweite Platz
    const[gx,gz,s]=neigung(x,z,7);if(s<.34)continue;const ux=gx/(s||1),uz=gz/(s||1),dreh=Math.atan2(-ux,-uz),y=ground(x,z);
    const wand=vn(x/74,z/74,21)*.65+vn(x/27,z/27,22)*.35; // Felsbänder und Wiese dazwischen
    if(s>.6&&wand>(w<40?.22:.3)&&(ground(x+ux*14,z+uz*14)-ground(x-ux*5,z-uz*5))/19>.5){const oben=(ground(x+ux*16,z+uz*16)-y)/16,krone=oben<s*.55;if(oben<0&&s<.9)continue; // Kante: dort größer und höher, damit die Silhouette bricht
      const f=WAENDE[r(4)*3|0],halb=f==='wand2'?7.3:f==='wand1'?5.2:4.1;let k=1.25+r(5)*r(5)*1.5+(krone?.1:0)+(wand-.4)*.9;k=Math.min(k,(w-5.6)/2.7,2.5);if(k<.45)continue;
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
    const nest=vn(x/38,z/38,23)*.7+vn(x/13,z/13,24)*.3;if(nest<.50||r(3)>(nest-.50)*8||anteil(x,z)<.5)continue;const w=away(x,z);if(w<7.2)continue;const[gx,gz,s]=neigung(x,z,3);if(s>1.15)continue;const y=ground(x,z);if(snowy(x,z,y)>.45)continue;
    const k=Math.min(.85+r(4)*1.3,(w-5.4)/1.3);if(!frei(x,z,k))continue;
    L.push(satz('latsche',x,y-.12-s*.2*k,z,r(5)*6.3,k*1.25,k*(.75+r(6)*.35),k*1.25,0,0,.75+r(7)*.4))}yield}
  return L};
 /* Gras und Blumen: Zellen von 24 m, nur nah */
 const grasZelle=function*(ci,cj){const L=[],G=24,a=Fein.detail>1?.78:1.3,n=Math.ceil(G/a),kg=KARTEN.gras,kk=KARTEN.kraut,art=(l,s)=>l.filter(c=>c.name.startsWith(s)),
   alpin=[...art(kg,'alpine'),...art(kg,'lush')],blumen=['daisy','arnica','gentian','daisy'].map(s=>art(kk,s));
  for(let j=0;j<n;j++){for(let i=0;i<n;i++){const X=ci*n+i,Z=cj*n+j,r=k=>h2(X,Z,k+200),x=ci*G+(i+r(1))*G/n,z=cj*G+(j+r(2))*G/n,w=away(x,z);if(w<4.55)continue;
    const fleck=vn(x/7,z/7,25)*.65+vn(x/2.4,z/2.4,26)*.35,rand=glatt(w,4.6,7.5);if(r(3)>.25+fleck*1.1&&rand>.5||anteil(x,z)<r(4))continue;
    const y=ground(x,z),[,,s]=neigung(x,z,1.2);if(s>.82||snowy(x,z,y)>.2+r(5)*.3)continue;
    const insel=vn(x/11,z/11,27),blume=insel>.46&&r(6)<(insel-.46)*2.2&&w>5.2;
    if(blume){const l=blumen[(vn(x/23,z/23,28)*3+r(7)*4|0)%4],c=l[r(8)*l.length|0],h=(.19+r(9)*.15);L.push(satz('kraut',x,y-.03,z,r(10)*6.3,h*1.15,h,h*1.15,0,0,1,{feld:c.uv}))}
    const l=alpin,c=l[r(12)*l.length|0],h=mix(.12,.2+fleck*fleck*.34,rand)*(.8+r(13)*.5),b=h*c.m[0]/c.m[1]*1.15;
    L.push(satz('gras',x,y-.04,z,r(14)*6.3,Math.max(b,.3),h,Math.max(b,.3),0,0,.85+r(15)*.3,{feld:c.uv}));
    if(w<8){const h2_=h*(.55+r(26)*.35),b2=Math.max(h2_*c.m[0]/c.m[1]*1.2,.28);L.push(satz('gras',x+(r(27)-.5)*.7,y-.04,z+(r(28)-.5)*.7,r(29)*6.3,b2,h2_,b2,0,0,.9+r(30)*.2,{feld:c.uv}))}
    if(r(19)<.011&&w>6.4){const bk=.3+r(20)*r(20);for(let q=0;q<(r(21)<.4?3:1);q++)L.push(satz('brocken1f',x+q*bk*.9,y-bk*.3,z+(q&1)*bk,r(23+q)*6.3,bk*(1.2-q*.3),bk*(.8-q*.15),bk,(r(24)-.5)*.3,0,1.2))} // helle Steine
   }yield}
  return L};

 /* ---- Verwalten ---- */
 const lagen=[{G:96,weit:()=>[260,380,600,850,950][Fein.detail],bau:felsZelle,Z:new Map()},{G:96,weit:()=>[90,130,230,340,380][Fein.detail],bau:buschZelle,Z:new Map()},{G:24,weit:()=>[26,34,55,75,88][Fein.detail],bau:grasZelle,Z:new Map()}];
 let arbeit=null,ox=1e9,oz=0,stufe=-1,frisch=false,sprang=false,aktiv=false;
 const abstand=(L,i,j,e)=>Math.hypot(Math.max(0,i*L.G-e.x,e.x-(i+1)*L.G),Math.max(0,j*L.G-e.z,e.z-(j+1)*L.G));
 /* Das Gras zu Füßen zuerst, dann über alle Lagen das Nächste. Nach einem Sprung (frisch) wartet das fernere Gras */
 const naechste=e=>{let b=null,m=1e9;const such=(L,weit)=>{const w=Math.min(weit,L.weit());for(let i=Math.floor((e.x-w)/L.G);i<=(e.x+w)/L.G;i++)for(let j=Math.floor((e.z-w)/L.G);j<=(e.z+w)/L.G;j++){const d=abstand(L,i,j,e);if(d<w&&d<m&&!L.Z.has(i+','+j)){m=d;b={L,k:i+','+j,i,j,d}}}};
   such(lagen[2],40);if(!b)for(const L of lagen)if(!frisch||L!==lagen[2])such(L,1e9);
   if(b)b.g=b.L.bau(b.i,b.j);return b};
 const schreibe=(s,t,farbe)=>{if(!s||s.n>=s.max)return;const o=s.n++;s.I.instanceMatrix.array.set(t.m,o*16);const F=s.I.instanceColor.array;F[o*3]=farbe[0];F[o*3+1]=farbe[1];F[o*3+2]=farbe[2];if(s.feld)s.I.geometry.attributes.feld.array.set(t.feld,o*4)};
 const knapp={wand:[8,45],brocken:[20,60],latsche:[90]};
 const vergraben=t=>t.weg??=ground(t.ex,t.ez)>t.ey+1.6; // eine Straße, die im Hang steckt, lässt ihre Planken nicht herausragen
 const fuelle=e=>{const teil=[.12,.22,.3,.7,1][Fein.detail],karten=[.2,.35,.45,.8,1][Fein.detail],eng=snowy(e.x,e.z,ground(e.x,e.z))>.4;for(const n in sorten){const o=sorten[n],k=knapp[n.replace(/\d[nf]$/,'')];o.n=0;o.voll??=o.max;const w=Math.ceil(o.voll*(k?teil:n==='gras'||n==='kraut'?karten:1));o.max=eng&&k?Math.min(w,k[n.endsWith('f')?1:0]):w} /* kleine Stufen: die nächsten Plätze genügen */
  const det=Fein.detail,[rocks,busch,gras]=lagen;
  for(const L of[rocks,busch,gras]){const w=L.weit();const nach=[];for(const[k,z]of L.Z){const d=abstand(L,z.i,z.j,e);if(d>w+120)L.Z.delete(k);else if(d<=w)nach.push([Math.hypot((z.i+.5)*L.G-e.x,(z.j+.5)*L.G-e.z),z])}
   nach.sort((a,b)=>a[0]-b[0]);for(const[,z]of nach){for(const t of z.l){const q=Math.hypot(t.x-e.x,t.z-e.z);
     if(L===rocks){if(q>w||q>90&&t.gr<.75||q>150&&t.gr<.9||q>330&&t.gr<1.7)continue;const nah=q<[0,25,40,140,170][det];schreibe(sorten[t.f+(nah?'n':'f')],t,[t.c,t.c,t.c])}
     else if(q<w){const c=t.c,f=t.f==='gras'?[c,c,c]:t.f==='latsche'?[c*.55,c*.76,c*.54]:t.f==='kraut'?[1,1,1]:[c,c,c];
      if(t.f!=='latsche'&&q>w*(.6+.4*h2(t.x*8|0,t.z*8|0,7)))continue;schreibe(sorten[t.f],t,f)}}}}
  for(const t of planken.values()){if(vergraben(t))continue;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<[120,180,260,500,600][det])schreibe(sorten[q<[0,0,25,45,45][det]?'planken':'plankef'],t,[1,1,1])}
  for(const t of pfosten.values()){if(vergraben(t))continue;const q=Math.hypot(t.x-e.x,t.z-e.z);if(q<400)schreibe(sorten.pfosten,t,[1,1,1])}
  aktiv=false;for(const n in sorten){const{I,n:c,feld}=sorten[n];I.count=c;I.visible=c>0;if(!c)continue;aktiv=true;for(const[a,z]of[[I.instanceMatrix,16],[I.instanceColor,3],...feld?[[I.geometry.attributes.feld,4]]:[]]){a.clearUpdateRanges();a.addUpdateRange(0,c*z);a.needsUpdate=true}}};
 let dreckig=false,uhr=0;
 api.dbg={sorten,lagen,ground,away,neigung};
 return{tick(e,sprung){const w=anteil(e.x,e.z);U.stHier.value=w;const nah=w>0||anteil(e.x+400,e.z)>0||anteil(e.x-400,e.z)>0||anteil(e.x,e.z+400)>0||anteil(e.x,e.z-400)>0;
   if(!nah){if(aktiv){for(const n in sorten)sorten[n].I.visible=false;aktiv=false;ox=1e9}sprang=false;return}
   sprang||=sprung;lade();if(!gruppe)return;if(!gebaut)baue();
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
var api;const planken=new Map(),pfosten=new Map(),nichts={tick(){}};
/* true: hier steht die neue Planke, das alte Band entfällt. Von Punkt i zum nächsten ein Stück, in der Länge angepasst */
const planke=(r,i,s)=>{if(!an('rand'))return false;const p=r.P[i%r.N],q=r.P[(i+1)%r.N];if(!p||!q||!ist(p.x,p.z))return false;const n=r.right[i%r.N],m=r.right[(i+1)%r.N],
  a=new T.Vector3(p.x+n.x*s*4.85,p.y,p.z+n.z*s*4.85),b=new T.Vector3(q.x+m.x*s*4.85,q.y,q.z+m.z*s*4.85),d=b.clone().sub(a),l=d.length();if(l<.5||l>9)return true;
  // Die Vorderseite der Planke (lokal -z) zeigt zur Straße
  const x=d.clone().multiplyScalar(s<0?-1/l:1/l),z=new T.Vector3().crossVectors(x,new T.Vector3(0,1,0)).normalize(),y=new T.Vector3().crossVectors(z,x),M=new T.Matrix4().makeBasis(x,y,z);
  M.scale(new T.Vector3(l/4*1.01,1,1)).setPosition((a.x+b.x)/2,(a.y+b.y)/2-.04,(a.z+b.z)/2);planken.set((p.x*2|0)+','+(p.z*2|0)+s,{x:p.x,z:p.z,ex:a.x,ez:a.z,ey:a.y,m:M.toArray(new Float32Array(16))});return true};
const pfahl=(p,n,o,y)=>{if(!an('rand')||!ist(p.x,p.z))return false;const x=p.x+n.x*o,z=p.z+n.z*o,M=new T.Matrix4().makeRotationY(Math.atan2(-n.z,n.x)+Math.PI/2).setPosition(x,y-.05,z);pfosten.set((x|0)+','+(z|0),{x,z,ex:x,ez:z,ey:y,m:M.toArray(new Float32Array(16))});return true};
/* Die alten Halme, Farne und Kiesel weichen im Stelvio den Karten aus dem Atlas */
const ohne=(x,z)=>!!gruppe&&an('wiese')&&anteil(x,z)>h2(x*4|0,z*4|0,5)*.6+.2;
/* Schneewälle am Stelvio: Struktur statt Knete */
let schnee_=null;const schnee=basis=>{if(schnee_)return schnee_;const m=basis.clone();m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D stK,stKn,stS;uniform float stDa;').replace('#include <color_fragment>',`#include <color_fragment>
  if(stDa>.5){float a=texture2D(stS,vW.xz/13.).r,b=texture2D(stK,vec2(vW.x+vW.z,vW.y*3.)/17.).r,c=texture2D(stS,vW.xz/2.3).r;
  diffuseColor.rgb*=.66+.46*smoothstep(.14,.42,a*.6+b*.4)+.3*(c-.25);
  float dreck=smoothstep(.34,.52,a*.55+c*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.27),dreck*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175),smoothstep(.62,.8,b+c*.5)*.8);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(stDa>.5){vec3 n_=texture2D(stKn,vW.xz/5.7).xyz*2.-1.;normal=normalize(normal+(viewMatrix*vec4(n_.x,0.,n_.y,0.)).xyz*.35);}')};m.customProgramCacheKey=()=>'stschnee';return schnee_=m};
return api={da:()=>!!gruppe,vorlaeufig,teile,rand:(x,z)=>an('rand')&&ist(x,z),set nachsaeen(f){nachsaeen=f},lande,strasse,himmel,anteil,ist,form,boden,start,planke,pfahl,ohne,schnee}})();

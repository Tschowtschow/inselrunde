/* Visual Overhaul V3: gemeinsame Grundlage der drei Pilotlandschaften Stelvio, Hafenstadt und Herbstwald. Beschreibung für andere Module: V3-TECHNIK.md
   Überall sonst sind alle Anteile 0, dann ändert diese Datei nichts am Bild. ?v3=aus schaltet alles ab, ?v3=-strasse,-stimmung,-luft,-licht,-schatten,-strahlen einzelne Teile (zum Vergleichen).

   PILOT.bei(x,z)       Anteile an einem festen Ort: [stelvio, hafen, herbst, zusammen], je 0 bis 1. Für alles, was gebaut wird
   PILOT.hier           dieselben vier Werte für den Ort des Fahrers, weich nachgeführt. Für Licht, Luft und alles, was für das ganze Bild gilt
   PILOT.uniforms       geteilte Uniforms: v3P (vec4, PILOT.hier), v3N (vec4, Bodennebel), v3W (Straßennässe 0 bis 1), v3D (Körnung) */
self.PILOT=(()=>{
const wahl=/[?&]v3=([^&]*)/.exec(location.search)?.[1]||'',ohne=new Set(wahl.split(',').filter(s=>s[0]==='-').map(s=>s.slice(1))),an=wahl!=='aus',mit=s=>an&&!ohne.has(s);
const mix=(a,b,k)=>a+(b-a)*k,glatt=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
const hier=[0,0,0,0],ziel=[0,0,0,0],P=new Float32Array(4),N=new Float32Array([0,0,.2,0]);
const uniforms={v3P:{value:P},v3N:{value:N},v3W:{value:0},v3D:{value:null}};
let lands=null,draussen=null,T=null,gesetzt=-1,nebel=0,nebelH=5;
const HAFEN={x:-60,z:2055,a:450,b:620}; // TOWNS[0]

/* ================= Wo gilt was ================= */
const bei=(x,z,o=[0,0,0,0])=>{o[0]=o[1]=o[2]=o[3]=0;if(!an||!lands)return o;
 for(const[l,w]of lands(x,z)){if(l.id==='b-stelvio')o[0]+=w;else if(l.id==='herbst')o[2]+=w}
 o[0]=glatt(o[0],.04,.42);o[2]=glatt(o[2],.03,.26); // im Übergang zählt früh die Pilotlandschaft, sonst bleibt sie an den Rändern halb
 if(!draussen(x,z)){const h=1-glatt(Math.hypot((x-HAFEN.x)/HAFEN.a,(z-HAFEN.z)/HAFEN.b),1.2,1.65);o[1]=h;o[2]*=1-h}
 o[3]=Math.min(1,o[0]+o[1]+o[2]);return o};

/* ================= Tageszeit und Wetter je Pilot ================= */
/* alle: gilt in jedem Pilot, dazu je Pilot die Abweichungen. Dieselben Schlüssel wie TIMES in index.html */
const ZEITEN={
 morgen:{alle:{ray:[1,.79,.56],power:3.5,sky:[.62,.73,.88],soil:[.30,.30,.22],fill:1.12,haze:[.72,.74,.77],mid:[.33,.53,.80],lit:[1.3,1.1,.94],dark:[.48,.54,.65],far:[.34,.43,.56],glow:[1,.68,.38],day:[.84,.80,.76]},
  herbst:{sun:[.86,.27,.38],haze:[.80,.76,.70]},hafen:{haze:[.78,.76,.74]}},
 tag:{alle:{ray:[1,.83,.60],power:4.1,sky:[.60,.71,.88],soil:[.25,.22,.14],fill:1.08},
  stelvio:{ray:[1,.86,.67],mid:[.09,.30,.76],zen:[.022,.11,.46],haze:[.45,.62,.82],far:[.20,.34,.54]},hafen:{power:3.6,ray:[1,.82,.58],mid:[.10,.34,.78],zen:[.028,.13,.48],haze:[.52,.67,.80]},
  herbst:{fill:1.25,sun:[-.68,.47,.5],ray:[1,.78,.50],haze:[.57,.66,.74],mid:[.12,.34,.74],zen:[.03,.13,.46]}},
 abend:{alle:{sun:[-.84,.25,.40],ray:[1,.64,.34],power:6,sky:[.42,.56,.86],soil:[.30,.24,.18],fill:1.6,haze:[.66,.50,.44],mid:[.17,.32,.66],zen:[.04,.11,.40],lit:[1.55,.90,.50],dark:[.30,.32,.48],far:[.25,.30,.46],glow:[1.6,.68,.20],day:[.72,.66,.64],expo:1.06}},
 nacht:{alle:{sky:[.25,.33,.56]}}};
/* misch: von t zu den Werten der Piloten, anteilig */
const licht=(name,t,w,fein)=>{gesetzt=hier[3];const k=hier[3],Z=ZEITEN[name];
 {const m=w.murk*(1-w.rain)*hier[2],f=name==='morgen'?1:name==='nacht'?.25:.55; // Nebel im Herbstwald liegt am Boden, darüber scheint die Sonne durch
  nebel=mit('luft')?mix((name==='morgen'?.0075:name==='abend'?.0022:0)*hier[2],.034*f,m):0;nebelH=mix(4,6,m);
  if(m>.001&&mit('luft')){const q=m*f;w={...w,sun:mix(w.sun,.72,q),fill:mix(w.fill,.95,q),grey:mix(w.grey,.22,q),murk:mix(w.murk,.3,q),dim:mix(w.dim,1,q),cover:mix(w.cover,.46,q),fog:[mix(w.fog[0],20,q),mix(w.fog[1],950,q)]}}}
 if(!mit('licht')||!Z||k<=0)return[t,w];
 if(w.rain)w={...w,fill:w.fill*(1+.25*k*w.rain*(1-t.night))}; // bei Regen fehlt die Sonne, die Schatten würden sonst zulaufen
 const o={...t},ad=(s,q)=>{for(const n in s)o[n]=Array.isArray(s[n])?o[n].map((v,i)=>mix(v,s[n][i],q)):mix(o[n],s[n],q)};
 ad(Z.alle,k);if(!fein)o.fill=mix(o.fill,o.fill*1.3,k); // ohne Spiegelung fehlt auf Stufe 0 ein Teil des Himmelslichts
 ['stelvio','hafen','herbst'].forEach((n,i)=>{if(Z[n]&&hier[i])ad(Z[n],hier[i])});
 return[o,w]};
/* Bei jedem Bild. e: Ort des Fahrers, sprung: nach einem Sprung sofort. true heißt: das Licht muss neu gesetzt werden */
let uhr=9;const folge=(dt,e,sprung)=>{if(!an)return false;N[0]=sprung?e.y:mix(N[0],e.y,1-Math.exp(-dt/1.5));N[1]+=(nebel-N[1])*(sprung?1:1-Math.exp(-dt/4));N[2]=1/nebelH;N[3]+=dt;
 if((uhr+=dt)<.25&&!sprung)return false;bei(e.x,e.z,ziel);const q=sprung?1:1-Math.exp(-uhr/6);uhr=0;let d=0;
 for(let i=0;i<4;i++){hier[i]+=(ziel[i]-hier[i])*q;if(Math.abs(ziel[i]-hier[i])<.004)hier[i]=ziel[i];d=Math.max(d,Math.abs(hier[i]-P[i]))}
 if(d<.015&&!(d&&hier.every((v,i)=>v===ziel[i])))return false;P.set(hier);return true};
/* Dunst: in den Alpen kräftiger und blauer, damit sich die Grate staffeln */
const luft=L=>{if(!mit('luft'))return;const s=hier[0],h=hier[2];L[3]=mix(L[3],Math.min(.9,L[3]*1.22),s);L[7]*=1+.7*s+.35*h};
/* Der Schalter für die Farbstimmung steckt in der Belichtung, die ohnehin jedes Material bekommt: e + 8 × Stärke in Vierundsechzigsteln. So braucht es weder neue Uniforms noch neue Programme */
const belichtung=e=>mit('stimmung')?e+8*Math.round(hier[3]*64):e;
const schatten=(a,stufe)=>{const k=mit('schatten')&&stufe===0?hier[3]:0;return k>.5?[52,42,104]:a};

/* ================= Eingriffe in die Bausteine von three.js ================= */
const RAUSCH=`float v3h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float v3v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(v3h(i),v3h(i+vec2(1,0)),f.x),mix(v3h(i+vec2(0,1)),v3h(i+vec2(1,1)),f.x),f.y);}`;
const tausch=(s,a,b)=>{if(!s.includes(a))console.warn('V3: Stelle fehlt: '+a.slice(0,60));return s.replace(a,()=>b)};
const start=o=>{({T,lands,draussen}=o);if(!an)return;const Q=T.ShaderChunk,k='tonemapping_pars_fragment';uniforms.v3D.value=koernung();
 /* Farbstimmung: mehr Zeichnung in der Mitte, neutrale statt violette Schatten, warme Lichter. Kein eigener Durchgang */
 Q[k]=tausch(Q[k],'vec3 ACESFilmicToneMapping( vec3 color ) {',`float v3E(){return mod(toneMappingExposure,8.);}
 vec3 v3Stimmung(vec3 c){float k=floor(toneMappingExposure*.125)*.015625;if(k<.01)return c;vec3 a=c;
  float l=dot(c,vec3(.2126,.7152,.0722)),t=1.-smoothstep(.02,.34,l);
  c.g+=.55*max(0.,min(c.r,c.b)-c.g)*t;                                  // Violett im Schatten wird neutral
  c=mix(c,vec3(l)*vec3(.96,1.,1.08),.24*t*smoothstep(-.02,.06,c.b-c.r)); // Blaustich im Schatten wird zu kühlem Grau
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));c=mix(c,vec3(l),.17*smoothstep(.6,.97,(hi-lo)/(hi+.01))*smoothstep(.02,.12,l)); // Giftiges Gelbgrün und Orange etwas zahmer
  vec3 p=sqrt(c);p=mix(p,p*p*(3.-2.*p),.33);c=p*p;
  c*=mix(vec3(1.),vec3(1.025,1.,.95),smoothstep(.18,.7,l));
  return mix(a,saturate(c),k);}
 vec3 ACESFilmicToneMapping( vec3 color ) {`);
 {const i=Q[k].indexOf('vec3 ACESFilmicToneMapping'),j=Q[k].indexOf('}',i);let f=Q[k].slice(i,j);f=tausch(f,'toneMappingExposure / 0.6','v3E() / 0.6').replace(/return ([^;]+);/,'return v3Stimmung($1);');Q[k]=Q[k].slice(0,i)+f+Q[k].slice(j)}
 /* Bodennebel: Dichte nimmt mit der Höhe ab, entlang des Blicks genau aufsummiert. Je Punkt gerechnet, im Bildpunkt bleibt eine Exponentialfunktion */
 Q.fog_pars_vertex=tausch(Q.fog_pars_vertex,'varying vec2 vLuft;','varying vec2 vLuft;varying float vNebel;uniform vec4 v3N;');
 Q.fog_vertex+=`\n#ifdef USE_FOG
 vNebel=0.;if(v3N.y>0.){vec3 o_=transpose(mat3(viewMatrix))*mvPosition.xyz;float a_=clamp(o_.y*v3N.z,-6.,40.),m_=abs(a_)<.001?1.:(1.-exp(-a_))/a_;vec2 w_=o_.xz+cameraPosition.xz;
  float s_=.72+.5*sin(w_.x*.031+v3N.w*.05+1.7*sin(w_.y*.017))*sin(w_.y*.026-v3N.w*.04);
  vNebel=v3N.y*s_*exp(-clamp((cameraPosition.y-v3N.x-1.5)*v3N.z,-3.,20.))*m_*max(vFogDepth-9.,0.);}
 #endif`;
 Q.fog_pars_fragment=tausch(Q.fog_pars_fragment,'varying vec2 vLuft;','varying vec2 vLuft;varying float vNebel;');
 Q.fog_fragment=tausch(Q.fog_fragment,'fogFactor=luftDicht(fogFactor,vLuft.x);','fogFactor=luftDicht(fogFactor,vLuft.x);if(vNebel>0.)fogFactor=1.-(1.-fogFactor)*exp(-vNebel);');
 for(const n in T.ShaderLib)if(T.ShaderLib[n].uniforms.fogNear)T.ShaderLib[n].uniforms.v3N={value:N};
 himmel(o)};

/* Der Himmel über den Alpen: fünf Bergketten hintereinander, in der Auflösung des Bildschirms und nur in dem schmalen Streifen, in dem sie stehen. Hinten hoch, hell und blau, vorn niedrig und kräftiger.
   Sie reichen unter den Horizont, denn vom Pass aus sieht man auf sie hinunter. Im Herbstwald liegt über dem Horizont derselbe Bodennebel wie zwischen den Bäumen */
const himmel=({sky,LUFT,LUFT_FARBE,U,SUN})=>{const m=sky.material;Object.assign(m.uniforms,uniforms,{luft:{value:LUFT},v3F:U.far,v3M:U.murk,v3G:U.dunst,v3R:U.ray});
 m.fragmentShader=tausch(m.fragmentShader,'void main(){',`uniform vec4 luft[3],v3P,v3N;uniform vec3 v3F,v3R;uniform float v3M,v3G;${LUFT_FARBE}${RAUSCH}
 vec3 v3Berge(vec3 c,vec3 n,float d){vec2 kr=normalize(n.xz);float w=max(fwidth(n.y),.0004)*.9,kl=(1.-v3M)*(1.-.6*v3G);vec3 dunst=luftFarbe(d);
  for(int i=0;i<5;i++){float f=float(i)*.25;vec2 k=kr*(2.7+f*3.6)+vec2(9.+f*61.,2.+f*23.);
   float g=1.-abs(v3v(k*2.7+f)*2.-1.),z=1.-abs(v3v(k*6.9+4.)*2.-1.),e=1.-abs(v3v(k*17.+9.)*2.-1.),zug=v3v(k)*.7+v3v(k*1.9+3.)*.3,gr=smoothstep(.2,.8,zug);
   float h=mix(.02,-.062,f)+mix(.135,.066,f)*(gr*(.42+.62*g)+(.15*z*g+.05*e*z)*(1.-.55*f)+.02*v3v(k*41.));
   float da=smoothstep(h+w,h-w,n.y);if(da<=0.)continue;float tief=h-n.y;
   vec2 q=k*4.+vec2(n.y*31.,-n.y*23.);float hang=v3v(q)*.6+v3v(q*2.7+5.)*.4,seite=smoothstep(.3,.7,hang);
   vec3 b=v3F*mix(1.0,.38,f)*mix(.76,1.2,seite);float schnee=smoothstep(.052,.082,h)*smoothstep(.052+.035*hang,.0,tief)*smoothstep(.3,.6,hang+z*.2);
   b=mix(b,v3R*.62+v3F*.35,schnee*(.75-.4*f)*(.35+.65*seite));
   float tal=mix(.03,-.055,f),kraft=(.46+.42*f)*smoothstep(tal-.05,tal+.045,n.y)*kl;c=mix(c,mix(dunst,b,kraft),da);} // Dunst steht im Tal, seine Höhe hängt nicht am Grat
  return c;}
 void main(){`);
 m.fragmentShader=tausch(m.fragmentShader,'#include <tonemapping_fragment>',`{float d_=dot(n,s);
  if(v3P.x>.004&&n.y<.16&&n.y>-.3)gl_FragColor.rgb=mix(gl_FragColor.rgb,v3Berge(gl_FragColor.rgb,n,d_),v3P.x);
  if(v3N.y>0.){float t_=v3N.y/v3N.z*.8/max(n.y,.004);gl_FragColor.rgb=mix(gl_FragColor.rgb,luftFarbe(d_),1.-exp(-t_));}}
 #include <tonemapping_fragment>`);m.needsUpdate=true};

/* ================= Straße ================= */
/* Körnung: 256 × 256, nahtlos. rg Neigung, b Helligkeit der Steinchen, a große weiche Flecken. Eigener Zufall, die Welt würfelt nicht mit */
const koernung=()=>{const n=256,r=(z=>()=>(z=z*16807%2147483647)/2147483647)(4711),gitter=q=>{const t=Float32Array.from({length:q*q},r);return(x,y)=>{x=x*q/n;y=y*q/n;let i=x|0,j=y|0;x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);const a=(i+1)%q,b=(j+1)%q;return mix(mix(t[j*q+i],t[j*q+a],x),mix(t[b*q+i],t[b*q+a],x),y)}};
 const h=new Float32Array(n*n).fill(.32),A=gitter(6),B=gitter(17),C=gitter(64);
 for(let i=0;i<5200;i++){const x=r()*n,y=r()*n,g=1.1+r()*r()*2.6,v=.45+r()*.55;for(let b=-4;b<5;b++)for(let a=-4;a<5;a++){const X=Math.floor(x)+a,Y=Math.floor(y)+b,d=Math.hypot(X+.5-x,Y+.5-y)/g;if(d<1){const k=(Y+n)%n*n+(X+n)%n;h[k]=Math.max(h[k],v*(1-d*d*.6))}}} // Splitt
 const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],dy=h[(y+1)%n*n+x]-h[(y+n-1)%n*n+x];d.set([127.5-dx*110,127.5-dy*110,255*Math.min(1,h[k]*.8+C(x,y)*.2),255*(A(x,y)*.6+B(x,y)*.4)],k*4)}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t};
/* Anteile je Straßenpunkt als Attribut „pilot“. null, wenn das Stück ganz außerhalb liegt: ohne Attribut liest der Shader (0,0,0,1), das zählt als 0, und die Straße bleibt wie bisher */
const kontakt=()=>1+.3*hier[3]*(mit('schatten')?1:0);
const strasse=(P,von,bis,breit)=>{if(!mit('strasse'))return null;let da=false,o=[],v=null;const l=[];for(let i=von;i<=bis;i++){const p=P[i%P.length];if(!v||(i-von)%4===0){v=bei(p.x,p.z,[0,0,0,0]).map(a=>Math.round(a*255));if(v[3])da=true}for(let b=0;b<breit;b++)l.push(...v)}
 return da?new T.BufferAttribute(new Uint8Array(l),4,true):null};
/* Baut den Belag um, siehe asphalt in index.html. m: Meter quer (0 bis 8) und längs */
const asphalt=s=>{if(!mit('strasse'))return;Object.assign(s.uniforms,uniforms);
 s.vertexShader='attribute vec4 pilot;varying vec4 vPi;\n'+tausch(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvPi=pilot*step(.002,pilot.x+pilot.y+pilot.z);');
 s.fragmentShader=tausch(s.fragmentShader,'{vec2 m=vec2(vMapUv.x*8.,mod(','if(vPi.w<.996){vec2 m=vec2(vMapUv.x*8.,mod('); // der bisherige Belag wird nur gerechnet, wo man ihn noch sieht
 s.fragmentShader='varying vec4 vPi;uniform sampler2D v3D;uniform float v3W;vec4 v3K;float v3Env;\n'+tausch(s.fragmentShader,'#include <color_fragment>',`v3K=vec4(0.);v3Env=0.;
#ifdef USE_ENVMAP
 v3Env=envMapIntensity;
#endif
 if(vPi.w>.004){vec2 m=vMapUv*vec2(8.,16.);float nah=length(vAs-cameraPosition),fern=1.-smoothstep(25.,110.,nah),e=min(m.x,8.-m.x),px=fwidth(m.x)+.012;
  vec4 d1=texture2D(v3D,m/1.1),d2=texture2D(v3D,m.yx/vec2(9.7,6.1)+.3);vec3 roh=texture2D(map,vMapUv).rgb;
  float linie=smoothstep(.24,.46,roh.g),gross=vn(vec2(m.x*.23+3.,m.y*.037)),spur=exp(-pow((abs(abs(m.x-4.)-2.)-.72)/.34,2.));
  float t=.128*(.91+.18*gross)*(1.+(d2.a-.5)*.15)*(1.-.13*spur*(.85+.3*d2.a));
  t*=1.-.10*exp(-pow((m.x-4.)/.16,2.))*(1.-linie);                              // Naht zwischen den beiden Fertigerbahnen
  // Flicken: selten, mit weichem, leicht welligem Rand, im Ton kaum abgesetzt
  float c=floor(m.y/19.),h=h2(vec2(c,7.)),o=h2(vec2(c,31.));float fl=0.;
  if(h2(vec2(c,19.))<.2){vec2 a=vec2(h<.5?.62:4.35,c*19.+3.+o*7.),b=a+vec2(1.5+1.4*o,2.6+h*5.);vec2 w=min(m-a,b-m)+(d2.a-.5)*.10;float i=min(w.x,w.y);fl=smoothstep(-px,px+.02,i);
   t*=mix(1.,o<.6?.91:1.05,fl*fern);t*=1.-.08*fern*(1.-smoothstep(.0,.03+px,abs(i)));}
  float korn=mix(.5,d1.b*.62+texture2D(v3D,m/.43+.37).b*.38,fern);t*=.66+.68*korn;
  vec3 b=t*vec3(1.,.985,.96);
  // Markierung: Farbe liegt auf den Körnern, in den Vertiefungen ist sie abgefahren
  float stelle=smoothstep(.64,.86,vn(vec2(m.y*.09,step(4.,m.x)*7.+2.)));b=mix(b,vec3(.60,.59,.56)*(.91+.14*korn),linie*(.95-.34*stelle*smoothstep(.62,.3,korn)));
  // Rand: heller Staub, dann bröckelt der Belag unregelmäßig in das Bankett. In der Stadt sammelt sich dort Schmutz
  float land=1.-vPi.y/max(vPi.w,.01),rag=(vn(vec2(m.y*.55,3.+step(4.,m.x)*9.))*.24+vn(vec2(m.y*2.7,8.))*.13+(korn-.5)*.10)*mix(1.,.6,land);
  float staub=smoothstep(mix(.95,.42,land),.06,e+(d2.a-.5)*mix(.5,.22,land)),kante=smoothstep(rag+px+.02,rag-px-.02,e);
  b=mix(b,mix(vec3(.105,.100,.090),vec3(.27,.235,.18),land)*(.75+.5*korn),staub*mix(.5,.42,land)*(1.-linie*.7));
  b=mix(b,mix(vec3(.085,.08,.07),mix(vec3(.30,.26,.20),vec3(.21,.15,.085),vPi.z)*(.45+1.1*korn),land),kante*mix(.45,.95,land));
  // Herbstlaub: am Rand dicht, in der Mitte einzelne Blätter
  if(vPi.z>.01){float lb=0.;vec3 lf=vec3(0.);for(int i=0;i<2;i++){float g=.21+.10*float(i);vec2 z=m/g+float(i)*7.3,j=floor(z);float r=h2(j+3.),q=h2(j+11.),w=h2(j+23.);vec2 u=fract(z)-.5-(vec2(q,w)-.5)*.62;float a=r*40.;u=mat2(cos(a),sin(a),-sin(a),cos(a))*u;
    float dichte=mix(.035,.72,smoothstep(1.35,.0,e+(d2.a-.5)*1.5)),lx=clamp(u.x/.21,-1.,1.),bl=smoothstep(px/g,-px/g,abs(u.y+.05*lx*lx)-.105*(1.-lx*lx)*(1.-.25*lx))*step(r,dichte);
    lf=mix(lf,mix(mix(vec3(.50,.17,.035),vec3(.58,.33,.06),q),vec3(.24,.10,.04),w*w)*(.75+.5*w),bl);lb=max(lb,bl);}
   b=mix(b,lf,lb*vPi.z*(1.-smoothstep(30.,75.,nah)));b=mix(b,vec3(.30,.16,.05),vPi.z*.30*smoothstep(1.1,.1,e)*smoothstep(30.,75.,nah));v3K.w=lb*vPi.z;}
  // Nässe: die Spuren halten den Film, in flachen Mulden steht das Wasser
  float pf=smoothstep(.50,.66,vn(vec2(m.x*.55+1.,m.y*.16))*.62+d2.a*.30+spur*.13)*v3W;
  v3K.xyz=vec3(vPi.w,pf,spur*(1.-linie));
  b*=1.-.35*pf;if(fein<.5)b*=1.+.6*v3W; // ohne Spiegelung wäre die nasse Straße schwarz
  diffuseColor.rgb=mix(diffuseColor.rgb,b*mix(1.16,.64,v3W),vPi.w);v3Env=mix(v3Env,mix(.45,1.1,v3W),vPi.w);} // nicht über die Farbe des Materials: Straßen der weiten Welt behalten die Nässe, bei der sie entstanden sind
 #include <color_fragment>`);
 s.fragmentShader=tausch(s.fragmentShader,'#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g,'* v3Env'));
 s.fragmentShader=tausch(s.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 if(v3K.x>0.){float r=mix(.90-.13*v3K.z,.46-.12*v3K.z,v3W);roughnessFactor=mix(roughnessFactor,mix(r,.10,v3K.y),v3K.x);}`);
 s.fragmentShader=tausch(s.fragmentShader,'#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 if(v3K.x>0.)material.specularColor=mix(material.specularColor,vec3(mix(.05,.14,v3K.y)),v3K.x*v3W);`);
 s.fragmentShader=tausch(s.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(v3K.x>0.){vec2 g=(texture2D(v3D,vMapUv*vec2(8.,16.)/1.1).rg-.5)*(1.-smoothstep(12.,60.,length(vAs-cameraPosition)))*(1.-.92*v3K.y)*mix(1.,.55,v3W);normal=normalize(mix(normal,normalize(vNormal)+(viewMatrix*vec4(g.x*.7,0.,g.y*.7,0.)).xyz,v3K.x));}`)};

/* Bankett in den Piloten: schmal und unregelmäßig, Kies mit Grasbüscheln darin. q: Meter vom Asphaltrand, siehe edges in index.html */
const bankett=s=>{if(!mit('strasse'))return;Object.assign(s.uniforms,uniforms);
 s.vertexShader='attribute vec4 pilot;varying vec4 vPi;\n'+tausch(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvPi=pilot*step(.002,pilot.x+pilot.y+pilot.z);');
 s.fragmentShader='varying vec4 vPi;uniform sampler2D v3D;\n'+tausch(s.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
 if(vPi.w>.004){float u=vMapUv.x,q=u>.6?(1.-u)*1.25:.5+(.6-u)*1.833;vec2 m=vec2(q,vMapUv.y*2.);
  float korn=texture2D(v3D,m/1.3+.11).b,fein_=texture2D(v3D,m/.47+.61).b,weit=texture2D(v3D,m/vec2(5.,8.3)+.37).a,horst=texture2D(v3D,m/2.1+.19).a*.55+fein_*.45;
  float breit=.08+.6*smoothstep(.25,.8,weit),rand=q-breit+(fein_-.5)*.5,gras=smoothstep(.50,.62,horst+.22*smoothstep(.05,.55,q));
  vec3 kies=mix(vec3(.11,.095,.07),vec3(.36,.33,.27),korn*.6+fein_*.4),g=mix(vec3(.085,.14,.025),vec3(.19,.135,.035),vPi.z/max(vPi.w,.01))*(.45+1.15*fein_);
  float da=max(smoothstep(.08,-.08,rand),gras*smoothstep(.42,.05,rand));da=max(da,1.-smoothstep(.03,.09,q));
  diffuseColor=mix(diffuseColor,vec4(mix(kies,g,gras*smoothstep(.02,.1,q)),da),vPi.w);}`)};

/* ================= Lichtbahnen im Herbstwald ================= */
/* Weiche Streifen, die schräg aus den Kronen fallen: 44 Rechtecke in einem Zeichenaufruf, nur bei Bodennebel und ab Grafikstufe 2. Sie stehen neben Bäumen, abseits der Straße */
const strahlen=({S,SUN,U,baum,ground,away})=>{if(!mit('strahlen'))return()=>{};const M=44,g=new T.InstancedBufferGeometry(),ort=new T.InstancedBufferAttribute(new Float32Array(M*4),4);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,1,3,2]);g.setAttribute('ort',ort);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{...uniforms,s:{value:SUN},c:U.ray,k:{value:0}},
  vertexShader:`attribute vec4 ort;uniform vec3 s;varying vec2 u;varying float a;void main(){u=vec2(position.x,position.y);vec3 b=cameraPosition-ort.xyz;vec3 q=normalize(cross(s,b));float l=9./max(s.y,.25),d=length(b.xz);
   vec3 w=ort.xyz+s*(position.y*l)+q*position.x*(.5+1.1*ort.w)*(1.-.35*position.y);
   float g=max(dot(normalize(-b),s),0.);a=smoothstep(7.,16.,d)*smoothstep(75.,45.,d)*(.28+.72*g*g)*(.45+.55*ort.w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform vec3 c;uniform float k;varying vec2 u;varying float a;void main(){float x=1.-u.x*u.x,f=x*x*smoothstep(0.,.18,u.y)*smoothstep(1.,.55,u.y);gl_FragColor=vec4(c,a*f*k);
  #include <colorspace_fragment>
  }`}),q=new T.Mesh(g,m);q.frustumCulled=false;q.visible=false;q.renderOrder=3;S.add(q);
 let X=1e9,Z=0;const wurf=(i,j,s)=>{const v=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
 return(e,stufe)=>{const k=stufe>1?Math.min(1,N[1]*38)*hier[2]*Math.min(1,U.ray.value.r*1.6):0;q.visible=k>.02;if(!q.visible)return;m.uniforms.k.value=.34*k;
  if(Math.hypot(e.x-X,e.z-Z)<6)return;X=e.x;Z=e.z;let n=0;const G=9,I=Math.round(X/G),J=Math.round(Z/G),l=[];
  for(let j=-7;j<8;j++)for(let i=-7;i<8;i++){const a=I+i,b=J+j,x=(a+wurf(a,b,1)-.5)*G,z=(b+wurf(a,b,2)-.5)*G;if(wurf(a,b,3)<.75&&away(x,z)>7)l.push([Math.hypot(x-X,z-Z),x,z,wurf(a,b,4)])}
  l.sort((a,b)=>a[0]-b[0]);for(const[,x,z,w]of l){if(n===M)break;let nah=false;for(const[p,r]of[[0,0],[3,0],[-3,0],[0,3],[0,-3]])if(baum(x+p,z+r)){nah=true;break}if(nah)ort.setXYZW(n++,x,ground(x,z)-.3,z,w)}
  g.instanceCount=n;ort.needsUpdate=true}};

return{an,mit,strahlen,bei,hier,uniforms,start,licht,folge,luft,belichtung,schatten,kontakt,strasse,asphalt,bankett,ZEITEN,RAUSCH}})();

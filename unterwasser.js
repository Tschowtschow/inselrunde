/* Die Unterwasserwelt zwischen Hauptinsel und Lagune: Glasröhren, Kuppeln über den Kreuzungen und je Straße ein eigenes Thema. Die Tiere stehen in meerestiere.js, Korallen und Pflanzen in riff.js.
   Der Meeresgrund steht in welt.js (TIEFE), dort auch, welche Straße welches Thema hat, die Straßen selbst in werkzeug/welt/plan.mjs. Alles am Rand der Straße entsteht wie überall in der weiten Welt erst beim Näherkommen.
     self.unterwasser(api)  liefert {strassen,bau(q),frame(dt,e),k,farbe,hell,WEITE,tor,dach}
   bau(q): Glasröhre und Riff für ein Straßenstück. frame: Wasserfläche und Tiere, liefert k, 0 über Wasser und 1 in der Tiefe. farbe, hell und WEITE: Wasserfarbe, Tageslicht und Sicht an dieser Stelle. tor: Hier schneidet die Röhre die Wasserfläche, dort lässt index.html das Meer weg */
/* Liegt ein Punkt der Wasserfläche in der Röhre? Gilt für das Meer von oben (index.html) und von unten, damit beide genau am Glas enden */
self.IM_ROHR=`uniform vec3 tor[8];
  bool imRohr(vec3 w){if(abs(w.x-tor[0].x)>200.||abs(w.z-tor[0].z)>200.)return false;float n=1e9,h=0.;
   for(int i=0;i<7;i++){vec2 u=tor[i+1].xz-tor[i].xz,p=w.xz-tor[i].xz;float q=clamp(dot(p,u)/dot(u,u),0.,1.),d=length(p-u*q);if(d<n){n=d;h=mix(tor[i].y,tor[i+1].y,q);}}
   return length(vec2(n,max(0.,(w.y-h+.5)/.94)))<6.3;}`;
/* Dunst unter Wasser nach Blickrichtung (h: Steigung des Sehstrahls): nach unten dunkler und blauer, nach oben heller. Faktor auf die fertige Dunstfarbe, gilt für Dinge, Wasserfläche und Hintergrund gleich */
self.DUNSTBLICK='vec3 dunstBlick(float h){return mix(mix(vec3(1.),vec3(.44,.54,.66),smoothstep(0.,.5,-h)),vec3(1.5,1.45,1.32),smoothstep(0.,.7,h));}';
/* Lichtnetze: eine kachelbare Zelltextur (Abstand zum nächsten Zellkern). Zweimal gegenläufig gelesen und das Kleinere genommen, ergibt sich ein wanderndes Netz mit Maschen von rund 2 m.
   Eigener Würfel, damit sich sonst nichts verschiebt. kaustik(q,t,gx,gy): q in Metern, gx und gy die Ableitungen von q */
{let K;self.kaustikT=T=>{if(K)return K;const n=256,z=6,d=new Uint8Array(n*n);let w=97531;const r=()=>(w=w*16807%2147483647)/2147483647,P=[];for(let j=0;j<z;j++)for(let i=0;i<z;i++)P.push([(i+.15+.7*r())/z,(j+.15+.7*r())/z]);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let m=1;for(const[a,b]of P){let u=Math.abs(x/n-a),v=Math.abs(y/n-b);u=Math.min(u,1-u);v=Math.min(v,1-v);m=Math.min(m,u*u+v*v)}d[y*n+x]=Math.min(255,Math.sqrt(m)*z*1.25*255)}
  K=new T.DataTexture(d,n,n,T.RedFormat);K.wrapS=K.wrapT=T.RepeatWrapping;K.magFilter=T.LinearFilter;K.minFilter=T.LinearMipmapLinearFilter;K.generateMipmaps=true;K.anisotropy=4;K.needsUpdate=true;return K};
 self.KAUSTIK=`uniform sampler2D kT;
float kaustik(vec2 q,float t,vec2 gx,vec2 gy){float a=textureGrad(kT,q/12.+t*vec2(.013,.008),gx/12.,gy/12.).r,b=textureGrad(kT,-q.yx/10.7+t*vec2(.011,-.01)+.37,-gx.yx/10.7,-gy.yx/10.7).r;return smoothstep(.37,.86,min(a,b));}
`}
self.unterwasser=({T,S,byId,ground,rnd,strip,place,merge,tint,noise,clock,HAZE,U,deko,joints,surf,watch,Fein,feinU})=>{
const road=byId.tunnel;if(!road)return null;
const PI=Math.PI,V3=T.Vector3,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* Themen. farbe: Wasser bei Tag, weite: Sicht in Metern, hell: Anteil des Tageslichts */
const THEMA={riff:{farbe:[.02,.30,.38],weite:175,hell:1},tang:{farbe:[.035,.25,.17],weite:165,hell:.85},stadt:{farbe:[.05,.36,.40],weite:175,hell:1.12},graben:{farbe:[.004,.045,.12],weite:150,hell:.2},wrack:{farbe:[.03,.19,.29],weite:190,hell:.75}},WEITE=230;
const strassen=Object.entries(self.WELT?.TIEFE.strassen||{tunnel:'riff'}).filter(([id])=>byId[id]).map(([id,thema])=>Object.assign(byId[id],{thema}));
/* Straßenpunkte in Kacheln von 16 m: Liegt einer näher als d (höchstens 32) an x, z? */
const kachel=new Map(),kk=(i,j)=>i*4096+j;for(const r of strassen)for(let i=0;i<r.N;i+=2){const p=r.P[i],k=kk(Math.floor(p.x/16),Math.floor(p.z/16));kachel.has(k)?kachel.get(k).push(p):kachel.set(k,[p])}
const nahe=(x,z,d)=>{for(let i=Math.floor((x-d)/16);i<=Math.floor((x+d)/16);i++)for(let j=Math.floor((z-d)/16);j<=Math.floor((z+d)/16);j++)if(kachel.get(kk(i,j))?.some(p=>(p.x-x)**2+(p.z-z)**2<d*d))return true;return false};
/* Kreuzungen unter Wasser. Hier enden die Röhren an einer Glaskuppel, unter der die Straßen frei zusammenlaufen */
const KR=17,KH=11.5,kuppeln=Object.values(joints).filter(J=>strassen.includes(J.host)&&strassen.includes(J.road)),amKnoten=(x,z,d)=>kuppeln.some(J=>(J.p.x-x)**2+(J.p.z-z)**2<d*d);

/* ================= Röhre ================= */
const glas=new T.MeshPhongMaterial({color:0x9fe4ee,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,shininess:90,specular:0x88ccdd}),
 stahl=new T.MeshLambertMaterial({color:0xdfe9ec,side:T.DoubleSide}),beton=new T.MeshLambertMaterial({color:0xb9b4a8,side:T.DoubleSide});
/* Lichtband am Straßenrand: gedimmt und in Stücken, damit der Blick auf der Straße bleibt. Nur im Graben, wo es dunkel ist, heller */
const band_=(an,aus)=>{const d=new Uint8Array([...Array(8)].flatMap((_,i)=>{const c=new T.Color(i<6?an:aus).convertLinearToSRGB();return[c.r*255,c.g*255,c.b*255,255]})),t=new T.DataTexture(d,1,8);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.repeat.set(1,2);t.needsUpdate=true;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide})},
 licht=band_(0x78a8ac,0x527e82),lichtTief=band_(0x9ff2ff,0x4a8f9e),ring=new T.MeshBasicMaterial({color:0x78a8ac,side:T.DoubleSide}),ringTief=new T.MeshBasicMaterial({color:0x9ff2ff,side:T.DoubleSide});
/* Über Wasser ist das Glas klar. Unter der Wasserlinie steht das Meer dagegen, bis der Dunst der Tiefe (tauch) das übernimmt */
const tauch={value:0};
glas.onBeforeCompile=s=>{Object.assign(s.uniforms,{tauch,zeit:clock,tag:U.day});
 s.vertexShader='varying vec3 ort;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nort=position;');
 s.fragmentShader='varying vec3 ort;uniform float tauch,zeit;uniform vec3 tag;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float hoch=ort.y+.05*sin(ort.x*1.1+zeit*1.3)+.04*sin(ort.z*1.7-zeit*1.7),nass=(1.-smoothstep(-.03,.03,hoch))*(1.-tauch),saum=(1.-smoothstep(.02,.13,abs(hoch)))*(1.-tauch);
  diffuseColor.a=mix(diffuseColor.a,.16,pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*tauch);
  outgoingLight=mix(mix(outgoingLight,mix(vec3(.10,.46,.46),vec3(.03,.27,.34),smoothstep(0.,6.,-hoch))*tag,nass),vec3(.9)*tag,saum);diffuseColor.a=mix(mix(diffuseColor.a,.45,nass),.8,saum);
  #include <opaque_fragment>`)};
/* Rippen der Röhren: dasselbe Metall, im Scheitel innen ein Leuchtstreifen */
const rippenM=stahl.clone();rippenM.onBeforeCompile=s=>{s.uniforms.tauch=tauch;
 s.vertexShader='varying vec3 lok;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlok=position;');
 s.fragmentShader='varying vec3 lok;uniform float tauch;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight*=mix(vec3(1.),vec3(.46,.52,.44),step(lok.y,-.08)*step(5.7,abs(lok.x)));
  outgoingLight=mix(outgoingLight,vec3(.5,.78,.82),smoothstep(5.05,5.2,lok.y)*(1.-smoothstep(5.41,5.45,lok.y))*(1.-smoothstep(1.5,1.8,abs(lok.x)))*(.25+.45*tauch));
  #include <opaque_fragment>`)};rippenM.customProgramCacheKey=()=>'rippe';
const R=6.3,bogen=(r,n=14)=>Array.from({length:n+1},(_,i)=>{const a=i/n*PI;return[-Math.cos(a)*r,Math.sin(a)*r*.94-.5,i/n]});
const rippe=[[(()=>{const g=new T.TorusGeometry(R,.13,6,22,PI);g.scale(1,.94,1).translate(0,-.5,0);return merge([g,...[-R,R].map(x=>new T.CylinderGeometry(.13,.13,3,6).translate(x,-2,0))].concat([-R,R].map(x=>new T.CylinderGeometry(.27,.38,.34,8).translate(x,-.29,0))).map(o=>tint(o,'#ffffff')))})(),rippenM]];
const oben=[[(()=>{const g=new T.RingGeometry(R-.1,R+1.5,24,1,0,PI);g.scale(1,.96,1).translate(0,-.5,0);return merge([tint(g.clone().translate(0,0,.6),'#b9b4a8'),tint(g.clone().translate(0,0,-.6),'#b9b4a8'),tint(new T.CylinderGeometry(R+1.5,R+1.5,1.2,24,1,true,-PI/2,PI).rotateX(PI/2).rotateZ(PI).scale(1,.96,1).translate(0,-.5,0),'#a8a296'),...[-1,1].map(s=>tint(new T.BoxGeometry(1.6,3,1.2).translate(s*(R+.7),-1.98,0),'#b9b4a8'))])})(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})]];
const drin=p=>p.y<2.6,rohr=p=>drin(p)&&!amKnoten(p.x,p.z,KR-1.4);
const boden=new T.MeshLambertMaterial({color:0x9a9483,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:8});
/* Plattenfugen und Lichtnetze aus der Weltposition, sonst ist der Kuppelboden eine leere graue Fläche */
boden.onBeforeCompile=s=>{Object.assign(s.uniforms,{kT:{value:self.kaustikT(T)},zeit:clock,fein:feinU});
 s.vertexShader='varying vec3 ort;varying vec2 ru;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nort=position;ru=uv*2.-1.;');
 s.fragmentShader='varying vec3 ort;varying vec2 ru;uniform float zeit,fein;\n'+self.KAUSTIK+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 p=ort.xz/2.4;p.x+=.5*mod(floor(p.y),2.);vec2 f=abs(fract(p)-.5),w=fwidth(ort.xz)/2.4;float b=w.x+w.y,fuge=smoothstep(.487-b,.487,max(f.x,f.y))*(1.-smoothstep(.08,.3,b)),ton=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5);
   diffuseColor.rgb*=(.9+.2*ton)*(1.-.26*fuge);
   float wolke=texture2D(kT,ort.xz/31.).r,sand=smoothstep(.62,1.02,length(ru)+(wolke-.45)*.55+(texture2D(kT,ort.zx/7.3).r-.5)*.16);diffuseColor.rgb=mix(diffuseColor.rgb*(.92+.18*wolke),vec3(.44,.39,.22)*(.8+.4*texture2D(kT,ort.xz/1.9).r)*(1.+.08*sin(dot(ort.xz,vec2(7.,4.))+wolke*14.)),sand);
   if(fein>.5){float d=length(ort-cameraPosition),ka=kaustik(ort.xz,zeit,dFdx(ort.xz),dFdy(ort.xz))*smoothstep(-1.,-4.,ort.y)*smoothstep(-44.,-33.,ort.y)*(1.-smoothstep(25.,60.,d));diffuseColor.rgb*=.95+.6*ka;}}`)};
boden.customProgramCacheKey=()=>'kuppelboden';
/* Kuppel über der Kreuzung J: Glas, Rippen, ein Lichtband am Fuß und ein Portal vor jeder Röhre. weg: Richtungen, in denen Röhren abgehen */
const kuppel=J=>{const m=J.p,h=J.host,r=J.road,n=Math.round(KR/h.STEP),e=J.end?r.N-1-n:n,weg=[h.P[J.i-n],h.P[J.i+n],r.P[e]].map(p=>{const l=Math.hypot(p.x-m.x,p.z-m.z);return[(p.x-m.x)/l,(p.z-m.z)/l,p]}),
  offen=(x,y,z)=>weg.some(([a,b])=>{const v=x*a+z*b,q=x*b-z*a;return v>0&&Math.hypot(q,Math.max(0,(y+.5)/.94))<R}),ort=(a,b)=>[Math.cos(a)*Math.cos(b)*KR,Math.sin(b)*KH-.5,Math.sin(a)*Math.cos(b)*KR],hoch=(x,z)=>surf(J,m.x+x,m.z+z)-m.y;
 const mesh=(g,mat)=>{g.translate(m.x,m.y,m.z);g.computeBoundingSphere();const o=new T.Mesh(g,mat);S.add(o);watch(o,m.x,m.z,KR,420)};
 {const v=[],ix=[],A=72,B=16;for(let j=0;j<=B;j++)for(let i=0;i<=A;i++)v.push(...ort(i/A*2*PI,j/B*PI/2));for(let j=0;j<B;j++)for(let i=0;i<A;i++){if(offen(...ort((i+.5)/A*2*PI,(j+.5)/B*PI/2)))continue;const a=j*(A+1)+i,b=a+1,c=a+A+1,d=c+1;ix.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();mesh(g,glas)}
 /* Rippen und Ringe laufen, solange sie nicht in einer Röhre stecken */
 const teile=[],band=[],zug=(f,n,d,ziel)=>{let l=[];const fertig=()=>{if(l.length>1)ziel.push(new T.TubeGeometry(new T.CatmullRomCurve3(l),(l.length-1)*2,d,6));l=[]};for(let i=0;i<=n;i++){const p=f(i/n);if(offen(...p))fertig();else l.push(new V3(...p))}fertig()};
 const a0=Math.atan2(weg[2][1],weg[2][0]);for(let k=0;k<12;k++)zug(t=>ort(a0+PI/12+k*PI/6,t*PI*.47),24,.13,teile);
 zug(t=>ort(t*2*PI,PI*.47),24,.16,teile);zug(t=>ort(t*2*PI,.7),72,.11,teile);zug(t=>{const p=ort(t*2*PI,.02);p[1]=hoch(p[0],p[2])+.12;return p},150,.16,band);
 for(const[a,b,p]of weg)teile.push(new T.TorusGeometry(R+.12,.3,8,30,PI).scale(1,.94,1).translate(0,-.5,0).rotateY(Math.atan2(a,b)).translate(a*(KR-1.5),(p.y-m.y)*(KR-1.5)/KR,b*(KR-1.5)));
 mesh(merge(teile),stahl);mesh(merge(band),h.thema==='graben'||r.thema==='graben'?ringTief:ring);
 // Boden, der überall knapp unter der Fahrbahn liegt
 {const g=new T.RingGeometry(.01,KR,48,4).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hoch(p.getX(i),p.getZ(i))-.16);g.computeVertexNormals();mesh(g,boden)}};

/* Lichtstrahlen: schmale, zur Kamera gedrehte Streifen neben den Röhren, die ihr Licht nur addieren (ab Grafikstufe 2). Im Graben kommt kein Licht an. STRAHLT: im Dunst verblassen sie, statt ihn heller zu machen */
const strahlM=new T.MeshBasicMaterial({color:0xa6e6da,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true});strahlM.defines={STRAHLT:1};
strahlM.onBeforeCompile=s=>{Object.assign(s.uniforms,{zeit:clock,tauch,sonne:U.day});
 s.vertexShader='varying vec3 vS;uniform float zeit;\n'+s.vertexShader.replace('#include <project_vertex>',`vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,q=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));float h=position.y/32.,ph=c.x*.37+c.z*.23,fern=distance(c.xz,cameraPosition.xz);
  vec3 w=vec3(c.x+h*4.+sin(zeit*.3+ph)*h,mix(c.y,-.3,h),c.z+h*2.)+q*position.x*(1.1+.8*fract(ph))*(1.3-.6*h);
  vS=vec3(position.x,h,(1.-smoothstep(weit*.55,weit,fern))*smoothstep(6.,18.,fern)*(.62+.38*sin(zeit*.6+ph*3.)));
  vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;`);
 s.fragmentShader='varying vec3 vS;uniform float tauch;uniform vec3 sonne;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`diffuseColor.a=vS.z*(1.-smoothstep(.1,1.,abs(vS.x)))*smoothstep(.02,.45,vS.y)*(1.-smoothstep(.7,1.,vS.y))*tauch*.3*clamp((sonne.r+sonne.g+sonne.b)/2.4,.15,1.);
  #include <opaque_fragment>`)};
const strahlen=(()=>{const g=new T.PlaneGeometry(2,32).translate(0,16,0);g.userData.fuss=null;return[[g,strahlM]]})();

const korallen=self.riff?.({T,noise,clock,ground,rnd,Fein,feinU}),F={};
const bau=q=>{const{P,right}=q,mitte=R+2.6,thema=(q.whole||q).thema;
 const rippen=()=>{const o=[];for(let i=1;i<q.N;i+=3)if(rohr(P[i]))o.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});place(rippe,o,false,300,220);
  const t=[];for(let i=1;i<q.N;i++)if(drin(P[i])!==drin(P[i-1]))t.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});if(t.length)place(oben,t,true,1500)};
 // Riff in Abschnitten, damit das Bild beim Fahren nicht stockt
 const frei=(x,z,r)=>!nahe(x,z,R+1+r)&&!amKnoten(x,z,KR+1.5+r);
 const riff=[];if(korallen){for(const k in korallen.FORMEN)if(!F[k])riff.push(()=>F[k]??=korallen.bauen(k));for(let i=4;i<q.N-4;i+=60)riff.push(()=>{const o=korallen.garten(q,i,Math.min(q.N-4,i+60),mitte,frei,thema);for(const k in o)place(F[k],o[k],false,korallen.SICHT[k]||145,150,korallen.AB?.[k]||0)})}
 if(thema!=='graben')riff.push(()=>{let w=7919+Math.abs(Math.round(P[0].x*31+P[0].z*17));const r=()=>(w=w*16807%2147483647)/2147483647,o=[];for(let i=5;i<q.N-4;i+=5){const s=r()<.5?-1:1,d=mitte+1+r()*24,p=P[i],v=right[i],x=p.x+v.x*d*s,z=p.z+v.z*d*s,y=ground(x,z);if(r()<.6&&y<-8&&frei(x,z,2))o.push({x,y,z})}if(o.length)place(strahlen,o,false,170,300,2)});
 riff.push(()=>{const t=deko?.();if(!t)return;const fremd={saeule:[],muschel:[]};for(let i=9;i<q.N-4;i+=9)if(P[i].y<-12&&thema!=='graben'&&rnd()<(thema==='stadt'?.95:.5)){const s=rnd()<.5?-1:1,d=mitte+3+rnd()*30,p=P[i],w=right[i],x=p.x+w.x*d*s,z=p.z+w.z*d*s;if(frei(x,z,3))fremd[rnd()<(thema==='stadt'?.3:.75)?'muschel':'saeule'].push({x,y:ground(x,z)-.2,z,r:rnd()*6.3,k:1+rnd()*.8})}
  for(const k in fremd)if(fremd[k].length&&t.teile[k])place(t.teile[k],fremd[k],false,200,200)});
 return[()=>strip(bogen(R),glas,8,{max:420,keep:i=>rohr(P[i])},q),()=>strip([-1,1].map(s=>[[s*5.1,.05,0],[s*5.35,.3,1]]),thema==='graben'?lichtTief:licht,8,{max:420,keep:i=>P[i].y<1&&rohr(P[i])&&!amKnoten(P[i].x,P[i].z,KR+5)},q),rippen,()=>{for(const J of kuppeln)if(J===q.a||J===q.b)kuppel(J)},...riff,...(tiere?.bau(q)||[])]};

/* ================= Tiere und Wasserfläche ================= */
const herde=new T.Group();herde.visible=false;S.add(herde);
const tiere=self.meerestiere?.({T,herde,nahe,amKnoten,ground,rnd,WEITE,Fein});
/* Wasserfläche von unten: helle Wellen, die im Dunst verschwinden. Der Dunst kommt erst nach der Tonwertkurve dazu, wie bei three.js und dem Hintergrund, sonst sieht man den Rand der Fläche. In der Röhre sieht man durch die Öffnung den Himmel, aus der Tiefe nur noch Tageslicht */
 const tagUnten=new T.Color();const tor=Array.from({length:8},()=>new T.Vector3(1e6,0,1e6));
 const flaeche=new T.Mesh(new T.CircleGeometry(240,40).rotateX(PI/2),new T.ShaderMaterial({transparent:true,uniforms:{tor:{value:tor},tauch,hell:{value:1},weite:{value:WEITE},t:clock,c:{value:HAZE},day:{value:tagUnten}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec3 w;uniform float t,tauch,hell,weite;uniform vec3 c,day;\n'+self.IM_ROHR+'\n'+self.DUNSTBLICK+'\nvoid main(){bool rohr=imRohr(w);float tag=smoothstep(.35,.9,tauch);if(rohr&&tag<=0.)discard;vec2 p=w.xz*.16;float a=0.;for(int i=0;i<4;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.5+f*1.7),cos(p.x*1.2-t*.4+f*2.1))*.55;a+=1./abs(sin(p.x+p.y*.7+f)*7.+.6);}a=clamp(a*.42,0.,1.6);float d=length(w-cameraPosition),k=exp(-d*.013)*(1.-smoothstep(80.,min(weite*1.5,235.),d));gl_FragColor=vec4((vec3(.10,.50,.56)+vec3(.55,.75,.7)*a*a)*day*max(hell,.45),1.);vec3 e=w-cameraPosition;float auf=e.y/length(e);gl_FragColor.rgb*=mix(.58,1.18,smoothstep(.35,.8,auf+(a-.4)*.16));if(rohr)gl_FragColor=vec4(vec3(.40,.72,.84)*day,tag);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n if(!rohr)gl_FragColor.rgb=mix(linearToOutputTexel(vec4(c,1.)).rgb*dunstBlick(auf),gl_FragColor.rgb,k);}'}));
 flaeche.position.y=-.02;flaeche.frustumCulled=false;flaeche.renderOrder=-1;herde.add(flaeche);
/* Das offene Wasser hinter allem: derselbe Verlauf wie im Dunst, dahinter zwei Reihen ferner Riffrücken als Schichten und Lichtschäfte, die nach oben zur Sonne zusammenlaufen */
const weitM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:clock,c:{value:HAZE},day:{value:tagUnten},hell:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);}',
  fragmentShader:'varying vec3 d;uniform float t,hell;uniform vec3 c,day;\n'+self.DUNSTBLICK+`
void main(){vec3 v=normalize(d);float h=v.y,p=atan(v.z,v.x);
float a=.052+.022*sin(p*5.+1.)+.015*sin(p*13.+4.)+.008*sin(p*31.+2.)+.004*sin(p*71.),b=.022+.012*sin(p*9.+5.)+.008*sin(p*23.+1.)+.005*sin(p*47.+3.);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor.rgb*=dunstBlick(h)*(1.-.15*(1.-smoothstep(a-.007,a+.007,h))*smoothstep(-.07,.008,h))*(1.-.16*(1.-smoothstep(b-.004,b+.004,h))*smoothstep(-.07,.008,h));
vec3 q=v-vec3(.12,.99,.06)*dot(v,vec3(.12,.99,.06));float w=atan(q.z,q.x),s=max(0.,sin(w*13.+sin(t*.21)*2.+sin(w*5.))*.6+sin(w*29.-t*.33)*.4);
gl_FragColor.rgb+=vec3(.09,.2,.18)*day*hell*s*s*smoothstep(.02,.3,h)*(1.-smoothstep(.55,.97,h));}`});
const weit=new T.Mesh(new T.SphereGeometry(1,24,12),weitM);weit.frustumCulled=false;weit.renderOrder=-10;herde.add(weit);
/* Schwebeteilchen rund um die Kamera wie beim Schnee (ab Stufe 2). In Röhre und Kuppel ist Luft, dort sind sie aus: a sind acht Punkte auf der Achse der nächsten Straße, kup die Mitte der nächsten Kuppel */
const teilchen=(()=>{const n=800,p=new Float32Array(n*3);let w=24681;for(let i=0;i<n*3;i++)p[i]=(w=w*16807%2147483647)/2147483647;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:clock,px:{value:900},a:{value:Array.from({length:8},()=>new V3)},kup:{value:new V3(1e6,0,1e6)},c:{value:new T.Color()}},
  vertexShader:`uniform float t,px;uniform vec3 a[8],kup;varying float o;
void main(){vec3 B=vec3(36.,20.,36.),q=(fract(position+vec3(t*.006+sin(t*.31+position.y*40.)*.008,-t*.004+sin(t*.23+position.x*60.)*.006,t*.005+cos(t*.27+position.z*50.)*.008)-cameraPosition/B)-.5)*B,w=q+cameraPosition;
 o=smoothstep(18.,9.,length(q))*smoothstep(1.2,3.5,length(q))*(1.-smoothstep(-2.5,-1.,w.y));
 for(int i=0;i<7;i++){vec3 u=a[i+1]-a[i];float s=clamp(dot(w.xz-a[i].xz,u.xz)/max(dot(u.xz,u.xz),.01),0.,1.);vec3 d=w-a[i]-u*s;if(length(vec2(length(d.xz),max(0.,(d.y+.5)/.94)))<6.6)o=0.;}
 if(length((w-kup)*vec3(1.,1.45,1.))<17.6)o=0.;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);gl_PointSize=clamp(px*(.035+.05*fract(position.x*37.))/gl_Position.w,1.8,px*.014);}`,
  fragmentShader:'uniform vec3 c;varying float o;void main(){float a=o*smoothstep(.5,.15,length(gl_PointCoord-.5))*.6;if(a<.02)discard;gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const l=new T.Points(g,m);l.frustumCulled=false;l.onBeforeRender=r=>m.uniforms.px.value=r.domElement.height*1.2;herde.add(l);return l})();
const treiben=(e,d,hell)=>{const n=Fein.detail>=4?800:Fein.detail>=3?550:Fein.detail>=2?300:0;teilchen.visible=n>0;if(!n)return;teilchen.geometry.setDrawRange(0,n);const u=teilchen.material.uniforms;
 let r,j=0,best=1/0;for(const s of strassen)for(let i=0;i<s.N;i+=4){const p=s.P[i],v=(p.x-e.x)**2+(p.z-e.z)**2;if(v<best){best=v;r=s;j=i}}
 const s=Math.max(1,Math.round(11/r.STEP));u.a.value.forEach((v,k)=>v.copy(r.P[clamp(j+Math.round((k-3.5)*s),0,r.N-1)]));
 let m=null;best=1/0;for(const J of kuppeln){const v=(J.p.x-e.x)**2+(J.p.z-e.z)**2;if(v<best){best=v;m=J.p}}if(m)u.kup.value.copy(m);
 u.c.value.setRGB(d.r*.75,d.g*.9,d.b*.9).multiplyScalar(Math.max(hell,.4))};

const api={strassen,bau,k:0,dach:0,farbe:new T.Color(),hell:1,WEITE,tor};
/* Thema an einer Stelle: Jede Straße zählt umso mehr, je näher sie liegt. So wechseln Farbe und Licht auf den ersten hundert Metern nach einer Kreuzung */
const misch=e=>{let W=0,c=[0,0,0],weite=0,hell=0;for(const r of strassen){let d=1/0;for(let i=0;i<r.N;i+=12){const p=r.P[i];d=Math.min(d,(p.x-e.x)**2+(p.z-e.z)**2)}const w=(r.thema==='riff'?3:1)/(Math.sqrt(d)+55)**4,t=THEMA[r.thema];W+=w;t.farbe.forEach((v,i)=>c[i]+=v*w);weite+=t.weite*w;hell+=t.hell*w}return{farbe:c.map(v=>v/W),weite:weite/W,hell:hell/W}};
/* Wo die Röhre durch die Wasserfläche stößt, je Ende acht Punkte auf ihrer Achse, vom Ufer bis der Scheitel tief genug liegt */
const tore=[1,-1].map(d=>{const i=d>0?road.P.findIndex(p=>p.y<.6):road.P.length-1-[...road.P].reverse().findIndex(p=>p.y<.6);let j=i;while(road.P[j].y>-7.5)j+=d;return tor.map((_,k)=>road.P[Math.round(i+(j-i)*k/7)])});
/* dach: 1, wenn die Kamera in der Röhre oder unter Wasser ist. Dort regnet und schneit es nicht. An beiden Enden beginnt die Röhre schon über Wasser */
const muendung=[];road.P.forEach(p=>{if(drin(p)&&p.y>-3)muendung.push(p)});
/* Tageslicht im Wasser: Nachts bleibt ein blauer Schimmer, damit das Meer nicht schwarz wird */
const nachts=d=>{const k=.6*(1-(d.r+d.g+d.b)/3);return tagUnten.setRGB(mix(d.r,.3,k),mix(d.g,.42,k),mix(d.b,.55,k))};
api.frame=(dt,e)=>{api.dach=e.y<-.5||muendung.some(p=>(p.x-e.x)**2+(p.z-e.z)**2<R*R&&e.y<p.y+R)?1:0;let b=tore[0];if((tore[1][1].x-e.x)**2+(tore[1][1].z-e.z)**2<(b[1].x-e.x)**2+(b[1].z-e.z)**2)b=tore[1];b.forEach((p,i)=>api.tor[i].copy(p));
 const k=api.k=tauch.value=smooth(-e.y,.3,5);if(e.y>=0){herde.visible=false;return 0}
 herde.visible=true;const t=clock.value,d=nachts(U.day.value);const q=misch(e);api.WEITE=q.weite;api.hell=flaeche.material.uniforms.hell.value=q.hell;flaeche.material.uniforms.weite.value=q.weite;api.farbe.setRGB(q.farbe[0]*d.r,q.farbe[1]*d.g,q.farbe[2]*d.b).multiplyScalar(mix(1.5,1,smooth(-e.y,4,26)));
 flaeche.position.x=e.x;flaeche.position.z=e.z;weit.visible=k>=.35;weitM.uniforms.hell.value=q.hell; // darüber steht noch der Himmel
 tiere?.frame(e,t);treiben(e,d,q.hell);
 return k};
return api};

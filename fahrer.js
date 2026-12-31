/* Fahrer und Räder. index.html ruft self.fahrer(api) einmal auf und bekommt rider(...) zurück.
   Ein Fahrer besteht aus wenigen Stücken, das spart Zeichenaufrufe: der Mensch (eine Haut mit Knochen, dazu eine gemalte Textur
   für Haut und Gesicht), sein Trikot (Grafik aus trikots.js), das Rad ohne Laufräder und die beiden Laufräder. Farbe und Glanz stecken in den Punkten.
   Mensch und Rad sind immer für 180 cm beschrieben. Auf die eigene Größe bringt sie eine einzige Stelle: resize() */
{
self.fahrer=({schweiss={value:0},finest,T,V3,PI,clamp,mix,smooth,rnd,std,ANI,EMOTES,props,trikots,tex,paint,wrapDot})=>{
const UP=new V3(0,1,0),TAU=2*PI,gauss=(x,m,s)=>Math.exp(-(((x-m)/s)**2));

/* ================= Werkzeug ================= */
let dense=1; // Punkte rund um den Körper: 1 für dich, weniger für alle anderen
/* Weiche Kurve durch Stützstellen [t, Werte …] */
const curve=keys=>t=>{const n=keys.length;if(t<=keys[0][0])return keys[0].slice(1);if(t>=keys[n-1][0])return keys[n-1].slice(1);let i=0;while(t>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=(t-a[0])/h,p=keys[i-1]||a,q=keys[i+2]||b,u2=u*u,u3=u2*u;
  return a.slice(1).map((v,k)=>{const w=b[k+1],m0=(w-p[k+1])/(b[0]-p[0])*h,m1=(q[k+1]-v)/(q[0]-a[0])*h;return(2*u3-3*u2+1)*v+(u3-2*u2+u)*m0+(3*u2-2*u3)*w+(u3-u2)*m1})};
/* Normalen einer Haut aus n Ringen, an der Naht zwischen letztem und erstem Punkt gemittelt */
const _p=new V3(),_q=new V3(),sleek=(g,n,seg)=>{g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<n;i++){const a=i*(seg+1),b=a+seg;_p.fromBufferAttribute(N,a).add(_q.fromBufferAttribute(N,b)).normalize();N.setXYZ(a,_p.x,_p.y,_p.z);N.setXYZ(b,_p.x,_p.y,_p.z)}g.userData.rows=[n,seg]};
/* Haut aus Ringen entlang eines Wegs. at(t) = Mitte, size(t) = [halbe Breite, vorn, hinten], front = wohin die Vorderseite zeigt */
const hull=(at,size,ts,seg,front,o={})=>{if(seg>8)seg=Math.round(seg*dense/2)*2;
  const pos=[],uv=[],bo=[],bw=[],ix=[],p=new V3(),d=new V3(),x=new V3(),z=new V3(),n=ts.length,W=seg+1;
  ts.forEach((t,i)=>{at(t,p);if(o.dir)d.copy(o.dir);else{at(Math.min(ts.at(-1),t+.012),d);at(Math.max(ts[0],t-.012),z);d.sub(z).normalize()}z.copy(front).addScaledVector(d,-d.dot(front)).normalize();x.crossVectors(d,z);
    const[w,f,b]=size(t),e=o.bone?.(t);for(let j=0;j<W;j++){const q=j/seg,a=o.turn?o.turn(q):q*TAU,s=Math.sin(a),c=Math.cos(a);
      let u=s*w,v=c*(c>0?f:b);if(o.bump){const k=o.bump(t,a,s,c);u*=k;v*=k}
      const P=p.clone().addScaledVector(x,u).addScaledVector(z,v);if(o.shape)o.shape(P,t,a,s,c);pos.push(P.x,P.y,P.z);uv.push(q,o.v?o.v(t):t);if(e){bo.push(e[0],e[1]);bw.push(1-e[2],e[2])}
      if(i<n-1&&j<seg){const k=i*W+j;ix.push(k,k+1,k+W,k+1,k+W+1,k+W)}}});
  for(const[i,end]of[[0,o.cap0],[n-1,o.cap1]])if(end){const c=pos.length/3,k=i*W;at(ts[i],p);pos.push(p.x,p.y,p.z);uv.push(.5,o.v?o.v(ts[i]):ts[i]);if(bo.length){bo.push(bo[k*2],bo[k*2+1]);bw.push(bw[k*2],bw[k*2+1])}for(let j=0;j<seg;j++)i?ix.push(c,k+j,k+j+1):ix.push(c,k+j+1,k+j)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);if(o.open)g.computeVertexNormals();else sleek(g,n,seg);
  if(bo.length)Object.assign(g.userData,{bo,bw});return g};
const range=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
/* Rohr durch Punkte. r = Halbmesser oder Funktion */
const pipe=(pts,r,n=12,seg=8,o={})=>{const c=new T.CatmullRomCurve3(pts.map(p=>new V3(...p)),false,'centripetal'),R=typeof r==='function'?r:()=>r;let f=new V3(.31,.2,.93);const d=c.getTangent(0);if(Math.abs(f.normalize().dot(d))>.9)f.set(1,0,0);return hull((t,p)=>c.getPoint(clamp(t,0,1),p),t=>[R(t),R(t),R(t)],range(n),seg,f,{cap0:1,cap1:1,...o})};
const ball=(a,b,c,n=12)=>new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(a,b,c);
/* Sammelt Teile zu einem Stück. o.c = Farbe, o.f = [Rauheit, Metall, Spiegelung], o.b = Knochen, o.map = Feld der Textur, o.haut = [v0, v1] Bereich nackter Haut darin, o.ao = Abdunkelung je Punkt */
const MATT=[.8,0,.45],SKIN=[.58,0,.5],ARME=[.79,0,.45], // an diesen beiden Rauheiten erkennt das Material Haut, die schwitzen kann
 PLUM=[.9,0,.35],GLOSS=[.3,0,.75],CARBON=[.35,.2,.8],CHROME=[.25,.9,1];
const kit=()=>{let plain=false;const P=[],N=[],C=[],U=[],F=[],B=[],G=[],I=[],k=new T.Color(),v=new V3();return{
  put(g,o={},m){if(m)g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color,s=P.length/3,{bo,bw}=g.userData,f=o.f||MATT,u_=o.haut;if(o.c!==undefined)k.set(o.c);else k.set(0xffffff);
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));let q=o.ao?o.ao(v.fromBufferAttribute(p,i),i):1;if(c)C.push(c.getX(i)*k.r*q,c.getY(i)*k.g*q,c.getZ(i)*k.b*q);else C.push(k.r*q,k.g*q,k.b*q);
      if(o.map){const[x,y,w,h]=o.map;U.push((x+EDGE+u.getX(i)*(w-2*EDGE))/ATLAS,1-(y+EDGE+u.getY(i)*(h-2*EDGE))/ATLAS*2)}else if(o.uv){plain=true;o.uv<0?U.push(u.getY(i),u.getX(i)):U.push(u.getX(i),u.getY(i))}else U.push(WHITE[0],WHITE[1]); // o.uv: eigene Lage auf der Textur, -1 = u und v vertauscht
      const fi=u_&&u.getY(i)>u_[0]&&u.getY(i)<u_[1]?ARME:f;F.push(fi[0],fi[1],fi[2]);if(bo){B.push(bo[i*2],bo[i*2+1],0,0);G.push(bw[i*2],bw[i*2+1],0,0)}else{B.push(o.b||0,0,0,0);G.push(1,0,0,0)}}
    if(g.index)for(const i of g.index.array)I.push(s+i);else for(let i=0;i<p.count;i++)I.push(s+i);return g},get empty(){return!P.length},get punkte(){return P.length/3},
  done(skin){const g=new T.BufferGeometry(),A=(n,a,q)=>g.setAttribute(n,new T.Float32BufferAttribute(a,q));A('position',P,3);A('normal',N,3);A('color',C,3);A('finish',F,3);if(skin||plain)A('uv',U,2);if(skin){g.setAttribute('skinIndex',new T.Uint8BufferAttribute(B,4));A('skinWeight',G,4)}g.setIndex(I);g.computeBoundingSphere();for(const l of[P,N,C,U,F,B,G,I])l.length=0;return g}}}; // Die Listen sind jetzt in der Form. Blieben sie stehen, hielte jeder Fahrer noch rund 4 MB fest
/* Ein Material für alles: der Glanz kommt aus den Punkten. nass: Schweiß oder Regen macht die Haut glänzend */
const nass=schweiss;
const shine=s=>{s.uniforms.nass=nass;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 finish;varying vec3 vFinish;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFinish;uniform float nass;').replace('#include <envmap_physical_pars_fragment>','#define envMapIntensity vFinish.z\n#include <envmap_physical_pars_fragment>')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=vFinish.x*(1.-.62*nass*max(step(abs(vFinish.x-.58),.003),step(abs(vFinish.x-.79),.003))*step(vFinish.y,.01));').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vFinish.y;')};
const paintM=(o={})=>{const m=std(0xffffff,{vertexColors:true,roughness:1,metalness:1,side:T.DoubleSide,...o});m.onBeforeCompile=shine;return m};

/* Saum und drei Rückentaschen als Helligkeit über dem Trikot, so haben auch schlichte Shirts einen Rücken. Die Lage ist die der gemalten Taschen in trikots.js (sew).
   u=.5 ist die Rückenmitte, t läuft vom Saum (0) zum Kragen (1); Ärmel liegen unter v=1-BODY. Die Tempogruppe ersetzt den Programmschlüssel, deshalb ein Wert statt zweier Shader */
const saum=(m,an)=>{m.onBeforeCompile=s=>{s.uniforms.saum={value:an};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float saum;').replace('#include <map_fragment>',`#include <map_fragment>
{float t=1.-(1.-vMapUv.y)/${trikots.BODY.toFixed(5)},u=fract(vMapUv.x),w=max(fwidth(t),1e-4),q=max(fwidth(vMapUv.x),1e-4),x=abs(u-.5);
 float band=(1.-smoothstep(.042-w,.042+w,t))*step(0.,t),tasche=step(x,.165)*smoothstep(.05,.075,t)*(1.-smoothstep(.244-w,.244+w,t)),
  kante=step(x,.165+q)*(1.-smoothstep(.004,.004+w*1.5,abs(t-.244))),naht=step(.05,t)*step(t,.244)*(1.-smoothstep(.0022,.0022+q*1.5,min(abs(x-.163),abs(x-.054))));
 diffuseColor.rgb*=1.-saum*(.17*band+.06*tasche+.24*kante+.17*naht);}`)};m.customProgramCacheKey=()=>'trikot';return m};

/* ================= Textur ================= */
const ATLAS=512,EDGE=5,F_ARM=[256,0,112,256],F_LEG=[368,0,128,256],F_HEAD=[0,0,256,256],WHITE=[504/ATLAS,.5]; // Textur 512 × 256, ganz rechts ein weißer Streifen für alles, was nur seine Punktfarbe zeigt
const rgb=(()=>{const c=new T.Color(),m=new Map();return h=>{let r=m.get(h);if(!r){c.set(h);const s=c.getHex();r=[s>>16,s>>8&255,s&255];if(m.size>4000)m.clear();m.set(h,r)}return r}})();
const lay=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],dim=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const grain=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
/* Fahrertextur: jedes Feld ist eine Funktion (u,v) → Farbe. size: 512 für dich, 256 für alle anderen */
const picture=function*(size,fields){const c=document.createElement('canvas');c.width=size;c.height=size/2;const g=c.getContext('2d'),q=size/ATLAS;g.fillStyle='#fff';g.fillRect(0,0,size,size);
  for(const[[x,y,w,h],f]of fields){const X=x*q,Y=y*q,Wd=w*q,H=h*q,d=g.createImageData(Wd,H),a=d.data;for(let j=0,i=0;j<H;j++){if(j%32===31)yield;const v=((j+.5)/q-EDGE)/(h-2*EDGE);for(let k=0;k<Wd;k++,i+=4){const u=((k+.5)/q-EDGE)/(w-2*EDGE),p=f(u,v);a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=255}}g.putImageData(d,X,Y)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=ANI;return t};

/* ================= Lenkerband und Lack ================= */
/* Kleine Muster für Lenkerband und Lack. Gleiche Wünsche teilen sich eine Textur */
const swatches=new Map(),swatch=(key,n,rx,ry,f)=>{let t=swatches.get(key);if(!t){t=tex(paint(n,n,f));t.repeat.set(rx,ry);swatches.set(key,t);if(swatches.size>40){const[k,o]=swatches.entries().next().value;o.dispose();swatches.delete(k)}}return t};
const speckle=(g,n,c,k,r)=>{let s=k+1;const q=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<k;i++){g.fillStyle=c[i%c.length];wrapDot(g,n,n,q()*n,q()*n,r*(.4+q()))}};
const winding=(g,n)=>{g.lineWidth=n*.09;for(const[c,o]of[['#00000059',0],['#ffffff40',.09]]){g.strokeStyle=c;g.beginPath();for(const a of[-1,0,1]){g.moveTo((a+o)*n,0);g.lineTo((a+1+o)*n,n)}g.stroke()}}; // Kante des gewickelten Bandes
const TAPE={band:c=>({color:c,map:swatch('band',64,13,1,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);winding(g,n)})}),
 kork:()=>({color:0xffffff,map:swatch('kork',128,13,1,(g,n)=>{g.fillStyle='#cfa473';g.fillRect(0,0,n,n);speckle(g,n,['#8f6236','#e8cda2','#5f3f22','#b98a55'],240,4);winding(g,n)})}),
 gel:c=>({color:c,map:swatch('gel',64,26,3,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);g.fillStyle='#0009';for(const[x,y]of[[.25,.25],[.75,.75]])wrapDot(g,n,n,x*n,y*n,n*.12)})}),
 zwei:(c,a)=>({color:0xffffff,map:swatch('zwei'+c+a,64,7,1,(g,n)=>{g.fillStyle=c;g.fillRect(0,0,n,n);g.fillStyle=a;for(const o of[-n,0]){g.beginPath();g.moveTo(o,0);g.lineTo(o+n*.45,0);g.lineTo(o+n*1.45,n);g.lineTo(o+n,n);g.fill()}winding(g,n)})})};
const LACQUER={matt:{roughness:.85,metalness:0,envMapIntensity:.35},metallic:{roughness:.3,metalness:.75,envMapIntensity:1.3},gold:{roughness:.2,metalness:.95,envMapIntensity:1.5},
 get sprenkel(){return{map:swatch('sprenkel',256,1,3,(g,n)=>{g.fillStyle='#d8d8d8';g.fillRect(0,0,n,n);speckle(g,n,['#fff','#2a2a2a','#fff','#6e6e6e'],420,4)})}},
 get carbon(){return{roughness:.18,metalness:.3,map:swatch('carbon',64,4,22,(g,n)=>{const q=n/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=(i+j)%4<2,l=v?g.createLinearGradient(0,j*q,0,j*q+q):g.createLinearGradient(i*q,0,i*q+q,0);l.addColorStop(0,v?'#363c42':'#23272b');l.addColorStop(.5,v?'#4c5359':'#2e3338');l.addColorStop(1,v?'#363c42':'#23272b');g.fillStyle=l;g.fillRect(i*q,j*q,q,q)}})}}};
/* ================= Kopf ================= */
/* Höhe → [halbe Breite, Mitte, vorn, hinten], alles in Metern um die Kopfmitte */
const SKULL=curve([[-.112,.012,.048,.014,.014],[-.106,.027,.04,.0305,.042],[-.095,.0405,.027,.0515,.064],[-.077,.0525,.0165,.0675,.08],[-.055,.0615,.010,.0775,.088],[-.028,.0685,.005,.083,.092],[0,.0725,0,.0845,.095],[.03,.0745,0,.0905,.098],[.06,.071,0,.086,.095],[.088,.054,0,.064,.072],[.106,.02,0,.024,.028]]);
const FACE_B=.55,faceTurn=q=>TAU*(q-.5)-FACE_B*Math.sin(TAU*(q-.5)); // vorn liegen die Punkte dichter
const HEADY=[-.112,-.109,-.1035,-.0965,-.089,-.081,-.074,-.068,-.0635,-.0595,-.055,-.049,-.043,-.037,-.03,-.022,-.012,0,.012,.024,.038,.054,.072,.09,.106],headV=y=>(y+.12)/.23;
const headShape=(W,beard)=>(P,y,a,s,c)=>{const jaw=smooth(-y,.035,.1);P.x*=W?.955*(1-.07*jaw):1;if(c<=0)return;const x=P.x,f=smooth(c,0,.5);
   const nw=W?.0095:.0115,nh=W?.0155:.0185;let d=nh*gauss(x,0,nw+.0035*smooth(-y,.015,.035))*smooth(y,-.047,-.034)*(1-.72*smooth(y,-.026,.018)); // Nase mit Rücken
   d+=.0055*gauss(Math.abs(x),.0125,.006)*gauss(y,-.036,.0065);                                      // Nasenflügel
   d+=(W?.0062:.0045)*gauss(x,0,.02)*(gauss(y,-.0565,.0042)+1.1*gauss(y,-.0665,.0048))*smooth(.026-Math.abs(x),0,.01);              // Lippen
   d-=.003*gauss(x,0,.02)*gauss(y,-.0768,.005);d+=(W?.0015:.0025)*gauss(x,0,.02)*gauss(y,-.092,.012); // Kinn
   d-=.007*gauss(Math.abs(x),.031,.017)*gauss(y,.004,.013);d+=.004*gauss(Math.abs(x),.045,.017)*gauss(y,-.024,.015); // Augenhöhlen, Wangen
   d+=.004*gauss(x,0,.05)*gauss(y,.028,.012);if(beard)d+=.003*smooth(-y,.05,.08)*(1-gauss(x,0,.02)*gauss(y,-.062,.008));P.z+=d*f};
/* Haaransatz der Frisur 'licht': Höhe am Kopf je Winkel ab der Gesichtsmitte. Vorn ein schmaler Schopf, daneben tiefe Geheimratsecken, an den Schläfen dicht */
const THIN=curve([[0,.083],[.22,.085],[.45,.095],[.68,.0985],[.9,.086],[1.1,.062],[1.3,.03],[1.42,.004],[1.52,.018],[1.85,.018],[2.1,-.03],[2.4,-.058],[PI,-.062]]),thinAt=a=>THIN(a)[0];
const headPaint=(W,skin,hair,beard,{hair:cut,alter}={})=>{const S=rgb(skin),H=rgb(hair),light=(S[0]+S[1]+S[2])/765,lip=lay(S,W?[176,52,62]:[150,66,60],W?.6:.38),red=lay(S,[205,80,62],.32),dark=dim(S,.62),stub=lay(S,H,.17);
  return(u,v)=>{const y=v*.23-.12,a=faceTurn(u),q=SKULL(y),x=Math.sin(a)*q[0]*(W?.955:1),ax=Math.abs(x),front=Math.cos(a)>0,aa=Math.abs(a);let c=S;
    if(front){c=lay(c,red,.5*gauss(ax,.04,.018)*gauss(y,-.03,.018)+.45*gauss(x,0,.012)*gauss(y,-.03,.01));
      if(!W&&!beard)c=lay(c,stub,smooth(-y,.045,.062)*smooth(ax+Math.max(0,-y-.08),.0,.03)*.9);
      const w=.0235,l=1-(x/w)**2,lift=.0032*(x/w)**2,up=lift-.061+.0085*Math.max(0,l)**.6-.0016*gauss(x,0,.004),lo=lift-.0615-.0098*Math.max(0,l)**.6,edge=smooth(Math.min(up-y,y-lo),-.0006,.0012);
      if(l>0)c=lay(c,lip,edge);c=lay(c,dim(lip,.45),.85*(l>0?1:0)*gauss(y,-.0612+lift,.0011));
      c=lay(c,dark,.75*gauss(ax,.0068,.0033)*gauss(y,-.0425,.0022)+.28*gauss(ax,.0175,.004)*gauss(y,-.036,.008)+.22*gauss(x,0,.016)*gauss(y,-.077,.004)); // Nasenlöcher, Falten
      c=lay(c,H,.8*smooth(gauss(ax,.031,.017)*gauss(y,.0235-.1*(ax-.03),.0045),.35,.6))} // Brauen
    const line=1.52+.18*gauss(y,0,.02)+.62*smooth(-y,.022,.045)-(y>.03?(y-.03)*9:0),hairy=smooth(aa+.03*(grain(Math.round(u*180),1)-.5),line,line+.09)*smooth(y,-.068,-.058); // Haaransatz mit Kotelette
    if(cut==='licht'&&y>.012){const k=smooth(y,thinAt(aa)-.004,thinAt(aa)+.008);if(k)c=lay(c,dim(H,.8+.26*grain(Math.round(u*230),3)),k*.75)}else if(hairy)c=lay(c,dim(H,.86+.26*grain(Math.round(u*230),3)),hairy);
    if(alter&&front){const wave=.0016*Math.sin(x*90); // Falten: Stirn, Augenwinkel, Tränensäcke, neben Nase und Mund
      c=lay(c,dark,.34*smooth(.047-ax,0,.02)*(gauss(y,.041+wave,.0013)+gauss(y,.0515-wave,.0013)+.7*gauss(y,.062+wave,.0012))+.3*gauss(ax,.031,.012)*gauss(y,-.0165-.05*(ax-.031)**2/.02,.0018)
       +.42*gauss(ax,.0225+Math.max(0,-.03-y)*.42,.0022)*smooth(-y,.028,.036)*smooth(y,-.076,-.064)+.3*gauss(ax,.0095,.0016)*gauss(y,.024,.006)+.3*smooth(ax,.05,.054)*smooth(.066-ax,0,.006)*gauss(Math.abs(y-.003),.005,.0014))}
    if(beard){const m=.0245,open=(x/m)**2+((y+.0615)/.0125)**2,k=Math.max(smooth(-y,.052,.062)*smooth(open,.9,1.35),smooth(ax,.052,.06)*smooth(-y,.018,.034),gauss(y,-.0498,.0032)*smooth(.026-ax,0,.006));if(aa<1.75&&k>0)c=lay(c,dim(H,.8+.36*grain(Math.round(u*300),Math.round(v*110))),k*.97)}
    return c}};

/* ================= Fahrer ================= */
const _a=new V3(),_b=new V3(),_c=new V3(),_m=new T.Matrix4(),_n0=new V3();
/* Knochen von a nach b legen, z zeigt möglichst nach ref */
const lie=(b,ax,ay,az,bx,by,bz,ref)=>{_b.set(bx-ax,by-ay,bz-az).normalize();_c.copy(ref).addScaledVector(_b,-_b.dot(ref)).normalize();_a.crossVectors(_b,_c);b.position.set(ax,ay,az);b.quaternion.setFromRotationMatrix(_m.makeBasis(_a,_b,_c))};
const tailM=new T.MeshBasicMaterial({color:0xff2a18,transparent:true,visible:false}),tailG=new T.SphereGeometry(.028,10,8); // Rücklicht, nur nachts an
/* Größe: Der Mensch wächst um das Tretlager im Maßstab k, die Laufräder nur halb so stark. fit() verformt den Rahmen dazwischen:
   Sattel, Lenker und Tretlager gehen mit dem Menschen, Ausfallenden und Gabelspitze mit den Rädern */
const BB=.28,AXLE=.34,REAR=-.5,NOSE=.52;
const resize=k=>{const kw=1+(k-1)*.5,kx=(k+kw)/2,lift=BB*(kw-k);return{kw,kx,lift,fit(g){if(Math.abs(k-1)<.004)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.max(0,1-Math.hypot(y-AXLE,z-REAR)/.46),n=Math.max(0,1-Math.hypot(y-AXLE,z-NOSE)/.37),a=r>n?REAR:NOSE,w=Math.max(r,n);
   p.setXYZ(i,mix(x*k,x*kw,w),mix(lift+y*k,y*kw,w),mix(z*k,a*kx+(z-a)*kw,w))}p.needsUpdate=true;return g}}};
const AUFSTIEG={bereit:2.6,ende:3.4}; // Sekunden, siehe auf() am Fahrer
const FRONT=new V3(0,0,1),TH=.435,UA=.256,HY=.985,HZ=-.235;
/* Einen Fahrer zu bauen dauert ein paar Bilder lang. rider(...) macht es am Stück, rider.nachundnach(...) in kleinen Schritten, damit die Fahrt dabei nicht stockt */
const schritte=function*(jersey,accent,frame,skin='#c98f6b',hair='#3a2a20',o={}){
  // o: Auswahl aus der Garage. k = Größe zu 180 cm, wide = Statur, fit = trainiert von -1 bis 1, lean = Oberkörper gegenüber Bremsgriffhaltung, big = feine Textur, only 'rad' = ohne Mensch
  const dicht=o.big?1:.72;dense=dicht;const k=clamp(o.k||1,.75,1.2),wide=o.wide||1,m=clamp(o.fit||0,-1,1),fat=Math.max(0,wide-1),lean={hoch:-.2,tief:.15,aero:.44}[o.pose]||0,hy=HY,hz=HZ,suit=o.kit==='anzug',plain=o.kit==='basis',baggy=o.kit==='weit',loose=baggy?1.06:plain?1.035:1,bare=o.only==='rad';
  const W=o.figur==='frau',bust=W?.9:1,slim=W?.89:1,beard=!W&&o.beard==='bart',arm=(1+(wide-1)*.5)*slim,leg=(1+(wide-1)*.7)*(W?.985:1),span=1+(wide-1)*.5+.055*m;
  const css=h=>'#'+new T.Color(h).getHexString(),muster=o.muster||(baggy?'uni':'ring'),[J,A]=trikots.colours(muster,css(jersey),css(accent)),K=css(o.hose||'#15181c'),shoeC=css(o.shoe||'#f4f2ec');
  const {kw,lift}=resize(k),g=new T.Group(),b=new T.Group(),B=new T.Group();g.rotation.order='YXZ';g.add(b);B.scale.setScalar(k);B.position.y=lift; // b wiegt im Tritt, B trägt den Menschen in seiner Größe
  const bike=buildBike(b,{accent,jersey,frame,hy,k,o,J,A}),wheels=bike.wheels;b.add(B);yield;dense=dicht;
  const M=kit(),X=bare?{put(){}}:M,S=kit(); // M Mensch und Kurbeln, S Trikot
  /* Knochen: 0 Becken, 1 Rumpf, 2 Kopf, je Seite Oberarm, Unterarm, Griffhand, Oberschenkel, Schienbein, Fuß, Kurbel. s: 1 links, -1 rechts */
  const bones=Array.from({length:17},()=>{const q=new T.Bone();B.add(q);return q}),[hips,torso,hd]=bones,side=s=>s>0?3:10,HEAD=1+(1-k)*.35; // kleine Menschen haben im Verhältnis größere Köpfe
  const nod=rot=>{torso.rotation.x=rot;torso.position.set(0,hy,hz);const c=Math.cos(rot),n=Math.sin(rot);hd.position.set(0,hy+.563*c-.57*n,hz+.563*n+.57*c)};
  hips.position.set(0,hy,hz);hips.rotation.x=lean*.4;nod(lean);hd.rotation.x=.1+lean*.15;
  /* Der Körper ist in Neutralhaltung beschrieben und wird dann um die Hüfte gekippt */
  const tilt=rot=>new T.Matrix4().makeRotationX(rot).setPosition(0,hy,hz).multiply(new T.Matrix4().makeTranslation(0,-hy,-hz)),mT=tilt(lean),mH=tilt(lean*.4),mK=new T.Matrix4().compose(hd.position,new T.Quaternion().setFromEuler(hd.rotation),new V3(HEAD,HEAD,HEAD));
  const spine=c=>(t,p)=>{const q=c(t);return p.set(0,q[0],q[1])},FWD=new V3(0,-.75,.65);
  // Becken
  {const c=curve([[0,.868,-.268],[.35,.93,-.262],[.7,1.0,-.232],[1,1.075,-.18]]),w=curve(W?[[0,.05,.07,.06],[.18,.12,.095,.1],[.45,.164,.09,.124],[.75,.138,.082,.106],[1,.105,.076,.08]]:[[0,.05,.07,.06],[.18,.112,.095,.097],[.45,.149,.09,.118],[.75,.126,.08,.1],[1,.115,.08,.085]]);
   X.put(hull(spine(c),t=>{const q=w(t);return[q[0]*wide,q[1],q[2]*(1+fat*.4)]},range(12),24,FWD,{cap0:1,bump:(t,a,s,c)=>c<0?1-.09*gauss(s,0,.22)*smooth(.8-t,0,.4):1}),{c:K,b:0},mH)}
  /* Rumpf: gerundeter Rücken, Brustkorb, Schulterblätter. Training macht die Schultern breiter und die Taille schmaler, Gewicht wächst vor allem am Bauch */
  const bodyC=curve([[0,.998,-.25],[.17,1.085,-.185],[.36,1.17,-.1],[.55,1.262,.008],[.72,1.345,.115],[.85,1.4,.2],[.94,1.429,.25],[1,1.45,.28]]),
   bodyK=curve(W?[[0,.156,.104,.121],[.17,.129,.092,.097],[.36,.122,.09,.096],[.55,.14,.112,.106],[.72,.158,.108,.11],[.85,.142,.088,.095],[.94,.09,.068,.07],[1,.0545,.053,.056]]:[[0,.151,.108,.119],[.17,.134,.106,.103],[.36,.147,.104,.107],[.55,.162,.113,.115],[.72,.184,.113,.12],[.85,.163,.094,.106],[.94,.107,.074,.08],[1,.0625,.059,.064]]),
   bodyW=t=>{const q=bodyK(t),up=smooth(t,.35,.72),neck=smooth(t,.86,1),belly=gauss(t,.24,.2),chest=gauss(t,.66,.17),w=mix(mix(wide+fat*.35*belly,span,up),1+(wide-1)*.3+.05*m,neck)*(1-.055*m*belly)*loose;return[q[0]*w,q[1]*loose*(1+fat*2.3*belly+fat*.5*chest+m*(.07*chest-.07*belly)),q[2]*loose*(1+fat*.45*(1-neck)+.05*m*chest)]},
   ts=[0,.004,.012,.05,.1,.16,.22,.29,.36,.43,.5,.55,.6,.64,.68,.72,.76,.8,.84,.88,.915,.945,.975,1];
  const shell=hull(spine(bodyC),bodyW,ts,34,FWD,{v:t=>1-trikots.BODY*(1-t),
     bump:(t,a,s,c)=>(t<.002&&!suit?.93:1)*(1+(c<0?(.03+.02*m)*gauss(Math.abs(s),.55,.25)*gauss(t,.66,.13)-(.05+.02*m)*gauss(s,0,.16)*gauss(t,.5,.3):W?.06*gauss(Math.abs(s),.5,.24)*gauss(t,.6,.09)-.03*gauss(s,0,.15)*gauss(t,.62,.1):(.025+.035*m)*gauss(Math.abs(s),.45,.25)*gauss(t,.66,.1)))}).applyMatrix4(mT);
  yield;dense=dicht;
  // Hals, weich zwischen Rumpf und Kopf
  X.put(hull((t,p)=>p.set(0,mix(1.415,1.535,t),mix(.232,.318,t)),t=>{const r=((W?.0445:.054)+(1-t)**2*.004)*(1+(wide-1)*.3+.05*m);return[r,r*1.02,r*1.05]},range(6),18,FRONT,{bone:t=>[1,2,smooth(t,.25,.95)]}),{c:skin,f:SKIN,ao:()=>.92},mT);
  const glas=[];if(!bare)buildHead(M,{W,beard,hair,skin,accent,jersey,o,mK,mN:mT,glas});
  /* getönte Gläser folgen dem Kopf */for(const g of glas){const q=new T.Mesh(g,std(new T.Color(o.lens||'#2c2b33'),{transparent:true,opacity:.6,roughness:.15,metalness:.3,side:T.DoubleSide,depthWrite:false}));q.scale.setScalar(HEAD);hd.add(q)}
  yield;dense=dicht;
  /* Arme und Beine: ein Schlauch je Glied, am Gelenk rund gebogen */
  const bent=(pts,r)=>{const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+pts[i].distanceTo(pts[i-1]));const L=len.at(-1),on=(d,p)=>{d=clamp(d,0,L);let i=0;while(i<pts.length-2&&d>len[i+1])i++;return p.lerpVectors(pts[i],pts[i+1],(d-len[i])/(len[i+1]-len[i]))},q=new V3();
    return{len,L,at:(t,p)=>{const d=t*L,e=Math.min(r,d,L-d);p.set(0,0,0);for(let i=-3;i<=3;i++)p.add(on(d+e*i/3,q));return p.divideScalar(7)}}};
  /* Schulter: Rumpf und Ärmel wissen, wie weit die jeweils andere Fläche weg ist. In der Nähe der Naht wölben sich beide nach außen, teilen sich Normalen und Knochen. So fließt der Arm in den Rumpf */
  const rings=ts.length*2,slices=range(rings).map(t=>{const p=spine(bodyC)(t,new V3()).applyMatrix4(mT),d=spine(bodyC)(Math.min(1,t+.02),new V3()).sub(spine(bodyC)(Math.max(0,t-.02),new V3())).normalize().transformDirection(mT);const z=FWD.clone().transformDirection(mT);z.addScaledVector(d,-d.dot(z)).normalize();return{p,d,z,x:new V3().crossVectors(d,z),r:bodyW(t)}}),
   toBody=(p,n)=>{let best=9,q;for(const s of slices){const e=Math.abs(_p.subVectors(p,s.p).dot(s.d));if(e<best){best=e;q=s}}_p.subVectors(p,q.p);const u=_p.dot(q.x),v=_p.dot(q.z),w=q.r[0],h=v>0?q.r[1]:q.r[2],l=Math.hypot(u,v)||1e-6,e=Math.hypot(u/w,v/h)||1e-6;n.copy(q.x).multiplyScalar(u/w/w).addScaledVector(q.z,v/h/h).normalize();return l*(1-1/e)},
   weld=(geo,far,share)=>{const R=.06,p=geo.attributes.position,N=geo.attributes.normal,P=new V3(),n=new V3(),near=[],{bo,bw}=geo.userData;for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i);const d=far(P,n),e=Math.max(0,1-Math.abs(d)/R);near.push(e?[e,n.x,n.y,n.z]:null);if(!e)continue;if(share){const w=share(P,e);if(w>bw[i*2+1]){bo[i*2+1]=share.bone;bw[i*2+1]=w;bw[i*2]=1-w}}_q.fromBufferAttribute(N,i);p.setXYZ(i,P.x+_q.x*e*e*R*.3,P.y+_q.y*e*e*R*.3,P.z+_q.z*e*e*R*.3)}
     sleek(geo,...geo.userData.rows);for(let i=0;i<p.count;i++)if(near[i]){const[e,x,y,z]=near[i];_p.fromBufferAttribute(N,i);_p.x+=x*e*e;_p.y+=y*e*e;_p.z+=z*e*e;_p.normalize();N.setXYZ(i,_p.x,_p.y,_p.z)}};
  {const n=shell.attributes.position.count;shell.userData.bo=Array.from({length:n*2},(_,i)=>i%2?0:1);shell.userData.bw=Array.from({length:n*2},(_,i)=>i%2?0:1)}
  const sleeve={weit:.72,anzug:.84,basis:.62}[o.kit]||.64,hand={hoch:[.11,.985,.46],tief:[.21,.885,.555],aero:[.062,1.035,.64]}[o.pose]||[.21,1.004,.545],cl=Math.cos(lean),sl=Math.sin(lean),arms=[],legs=[],top=SOCK[o.socken||'mittel'],long=o.hand==='lang',nude=o.hand==='ohne';
  const Z=kit(); // Auflieger: gehört zum Rad und darf sich nicht mit dem Becken bewegen
  for(const s of[-1,1]){yield;dense=dicht;const i0=side(s),[ua,la,grip,th,sh,ft,cr]=bones.slice(i0,i0+7);
    // Schultern folgen dem Rumpf, die Hände liegen je nach Haltung am Lenker
    const sx=s*.168*span*bust,ry=.376,rz=.372,sy=hy+ry*cl-rz*sl,sz=hz+ry*sl+rz*cl,hx=s*(hand[0]+(o.pose==='hoch'?0:.006)),wy=hand[1]+.022,wz=hand[2]-.055;
    const D=new V3(hx-sx,wy-sy,wz-sz),half=Math.min(UA*.995,D.length()/2),be=Math.sqrt(UA*UA-half*half);D.normalize();const pole=o.pose==='aero'?new V3(s*.12,-1,-.15):new V3(s*.62,-.7,-.3);pole.addScaledVector(D,-D.dot(pole)).normalize();
    const E=new V3((sx+hx)/2,(sy+wy)/2,(sz+wz)/2).addScaledVector(pole,be),Sh=new V3(sx,sy,sz),Wr=new V3(hx,wy,wz),root=new V3(sx-s*.06,sy+.012,sz-.03);
    if(o.pose==='aero'&&!bare){ // Auflieger: Schale unter dem Unterarm, Stütze zum Lenker, Verlängerung bis in die Hand
     const P=E.clone().lerp(Wr,.14);Z.put(new T.BoxGeometry(.075,.018,.1).translate(P.x,P.y-.046,P.z),{c:0x15181c,f:PLUM});
     Z.put(pipe([[s*.1,.969,.462],[P.x,P.y-.056,P.z]],.011,3,8),{c:0x15181c,f:CARBON});Z.put(pipe([[P.x,P.y-.056,P.z],[s*.075,.985,.52],[s*.062,hand[1]-.004,hand[2]-.02],[s*.062,hand[1]+.022,hand[2]+.045]],.0115,16,8),{c:0x15181c,f:CARBON})}
    if(o.uhr&&s>0&&!bare){const d=new V3().subVectors(Wr,E).normalize(),P=Wr.clone().addScaledVector(d,-.035),q=new T.Quaternion().setFromUnitVectors(FRONT,d);
     M.put(new T.TorusGeometry(.027*arm,.0075,6,18).applyQuaternion(q).translate(P.x,P.y,P.z),{c:0x15181c,f:GLOSS,b:i0+1});M.put(new T.BoxGeometry(.034,.014,.034).applyQuaternion(q).translate(P.x+s*.006,P.y+.031,P.z),{c:0x22262b,f:GLOSS,b:i0+1})}
    lie(ua,sx,sy,sz,E.x,E.y,E.z,pole);lie(la,E.x,E.y,E.z,hx,wy,wz,pole);grip.position.set(hx,hand[1],hand[2]);
    const way=bent([root,Sh,E,Wr],.055),dS=way.len[1],dE=way.len[2],tS=dS/way.L,tE=dE/way.L,w=arm*(1+.19*m),v=arm*(1+.11*m),cuff=tS+(tE-tS)*sleeve,U=q=>mix(tS,tE,q),V=q=>mix(tE,1,q),
     size=curve([[0,.036*w,.04*w,.04*w],[tS*.55,.054*w,.06*w,.058*w],[U(.12),.0585*w,.0605*w,.0605*w],[U(.42),.049*w,.0505*w,.053*w],[U(.8),.041*w,.0405*w,.043*w],[tE,.0395*v,.0365*v,.0425*v],[V(.24),.0445*v,.0405*v,.041*v],[V(.62),.0335*v,.030*v,.031*v],[V(.9),.0278*v,.0222*v,.0232*v],[1,.0285*v,.023*v,.024*v]]),
     bone=t=>{const d=t*way.L;return d<(dS+dE)/2?[1,i0,smooth(d,dS-.05,dS+.06)]:[i0,i0+1,smooth(d,dE-.055,dE+.055)]},
     cloth=t=>(baggy?1.1+.12*smooth(t,tS,cuff):plain?1.06+.05*smooth(t,tS,cuff):1.045);
    const tube=hull(way.at,t=>size(t).map(q=>q*cloth(t)*(t>cuff-.0001?.96:1)),[...range(12,0,cuff-.002),cuff],20,pole,{bone,v:t=>(1-trikots.BODY)*(1-clamp((t-tS*.4)/(cuff-tS*.4),0,1))*.985+.004});
    for(let i=0,q=tube.attributes.uv;i<q.count;i++)q.setX(i,(s>0?0:.5)+.5*q.getX(i));
    const dir=new V3().subVectors(E,Sh).normalize(),toArm=(p,n)=>{const d=clamp(_p.subVectors(p,Sh).dot(dir),-.02,UA*sleeve),z=size((dS+Math.max(0,d))/way.L);n.copy(p).sub(Sh).addScaledVector(dir,-d);const l=n.length();n.divideScalar(l||1);return l-(z[0]+z[1]+z[2])/3},share=(p,e)=>smooth(_p.subVectors(p,Sh).dot(dir),-.04,.09)*smooth(e,.2,1)*.6;share.bone=i0;
    if(!bare){weld(tube,toBody);weld(shell,toArm,share);S.put(tube,{uv:1});
     X.put(hull(way.at,size,[...range(3,cuff-.05,Math.max(cuff-.03,tE-.05)),...range(5,tE-.02,tE+.07),...range(7,tE+.11,.985)],16,pole,{bone}),{map:F_ARM,haut:[0,1]});
     grips(M,{s,b:i0+2,skin,A,K,at:grip.position,Wr,tops:o.pose==='hoch',drops:o.pose==='tief',slim:arm,long,nude})}
    arms.push({s,sx,ry,rz,hx,wy,wz,ua,la,grip,rest:[Sh,E,Wr],pole});
    yield;dense=dicht;
    // Beine: gebaut mit mittlerer Kniebeuge, so bleibt das Knie in jeder Stellung rund
    const lx=s*.1,Hp=new V3(s*(.082+.03*(wide-1)),hy,hz),Kn=new V3(lx,hy-TH*Math.sin(.42),hz+TH*Math.cos(.42)),An=new V3(lx,Kn.y-TH*Math.cos(.35),Kn.z-TH*Math.sin(.35));
    lie(th,Hp.x,Hp.y,Hp.z,Kn.x,Kn.y,Kn.z,_n0.set(0,1,.5));lie(sh,Kn.x,Kn.y,Kn.z,An.x,An.y,An.z,FRONT);ft.position.set(An.x,An.y-.052,An.z+.076);
    const lw=leg*(1+.08*m),lm=Math.sqrt(leg)*(1+.03*m),calf=lm*(1+.13*m),quad=lw*(1+.06*m),up=new V3(Hp.x*.92,Hp.y-.012,Hp.z-.052),run=bent([up,Hp,Kn,An,new V3(An.x,An.y-.03,An.z+.004)],.06),L=run.L,tH=run.len[1]/L,tK=run.len[2]/L,tA=run.len[3]/L,T1=q=>mix(tH,tK,q),T2=q=>mix(tK,tA,q),hem=T1(baggy||plain?.72:.66),sock=T2(Math.min(top,1.2)),
     girth=curve([[0,.05*lw,.056*lw,.07*lw],[tH,.0905*lw,.095*lw,.1*lw],[T1(.22),.092*lw,.096*quad,.0985*lw],[T1(.5),.0845*lw,.091*quad,.086*lw],[T1(.8),.0685*lm,.0715*quad,.0665*lm],[T1(.93),.0615*lm,.0635*lm,.0585*lm],[tK,.0585*lm,.0615*lm,.0535*lm],[T2(.09),.0565*lm,.054*lm,.0545*lm],[T2(.28),.064*calf,.0465*lm,.0775*calf],[T2(.5),.0535*calf,.0415*lm,.0665*calf],[T2(.72),.04*lm,.036*lm,.046*lm],[T2(.9),.0328*lm,.0328*lm,.037*lm],[tA,.036*lm,.039*lm,.041*lm],[1,.034*lm,.039*lm,.037*lm]]),
     LV=(a,b)=>o.beine?null:[a,b].map(t=>t<tK?.5*(t-tH)/(tK-tH)*.9+.05:.5+.5*(t-tK)/(tA-tK)*.95),puff=t=>t<hem?(baggy||plain?1.06:1.03):t>sock?1.04:1;
    X.put(hull(run.at,t=>girth(t).map(q=>q*puff(t)),[...range(8,0,hem-.0015),hem+.0005,...range(3,hem+.02,T1(.88)),...range(6,T1(.93),T2(.1)),...(sock<1?[...range(6,T2(.16),sock-.002),sock,...range(5,sock+.02,1)]:range(12,T2(.16),1))],20,_n0.set(0,.35,1).clone(),{v:t=>t<tK?.5*(t-tH)/(tK-tH)*.9+.05:.5+.5*(t-tK)/(tA-tK)*.95,
      bone:t=>{const d=t*L;return d<(run.len[1]+run.len[2])/2?[0,i0+3,smooth(d,run.len[1]-.06,run.len[1]+.06)]:d<(run.len[2]+run.len[3])/2?[i0+3,i0+4,smooth(d,run.len[2]-.07,run.len[2]+.07)]:[i0+4,i0+5,smooth(d,run.len[3]-.035,run.len[3]+.02)]}}),{map:o.beine?[F_LEG[0]+(s>0?0:64),0,64,256]:F_LEG,haut:LV(hem,sock)});
    if(!bare)shoe(M,i0+5,s,shoeC,A,K,ft.position,o.schuh==='basis');
    // Kurbel mit Pedal, liegt im Ursprung ihres Knochens
    cr.position.set(s*.066,BB,0);const cm=new T.Matrix4().makeTranslation(s*.066,BB,0);M.put(pipe([[0,0,0],[s*.004,.17,0]],t=>.0125-.003*t,1,8),{c:0x1c1f23,f:[.45,.5,.7],b:i0+6},cm);M.put(new T.CylinderGeometry(.006,.006,.05,8).rotateZ(PI/2).translate(s*.024,.17,0),{c:0x858d92,f:[.35,.85,.9],b:i0+6},cm);
    legs.push({s,x:lx,th,sh,ft,cr,hx:Hp.x})}
  if(!Z.empty){const q=new T.Mesh(Z.done(),paintM());q.castShadow=true;B.add(q)}
  if(!bare){S.put(shell,{uv:1});o.extra?.({T,W,hull,pipe,ball,curve,range,kopf:(q,c,f=MATT)=>M.put(q,{c,f,b:2},mK),rumpf:(q,c,f=MATT)=>M.put(q,{c,f,b:1},mT)})} // extra: eigene Teile an Kopf und Rumpf
  yield;dense=dicht;
  // Haut
  const skeleton=new T.Skeleton(bones,bones.map(q=>(q.updateMatrix(),q.matrix.clone().invert()))),dressed=(kit_,mat)=>{const q=new T.SkinnedMesh(kit_.done(true),mat);q.bind(skeleton,new T.Matrix4());q.castShadow=true;q.boundingSphere=new T.Sphere(new V3(0,1,0),1.4);B.add(q);return q};
  const map=bare?null:yield*picture(o.big?512:256,fabric({J:rgb(J),A:rgb(A),K:rgb(K),S:rgb(skin),o,plain,baggy,top,long,W,skin,hair,beard}));if(map)map.userData.own=true;
  B.updateMatrixWorld(true);const haut=dressed(M,paintM({map}));yield;dense=dicht;const hemd=bare?null:dressed(S,saum(std(0xffffff,{map:trikots.texture(muster,J,A,o.big),roughness:suit?.5:.82,side:T.DoubleSide}),suit?0:1));
  {const q=new T.Mesh(tailG,tailM);q.position.set(0,.7,-.27);B.add(q)}
  const pipe_=!bare&&o.pfeife?props.pfeife():null;if(pipe_){pipe_.position.set(0,-hy,-hz);torso.add(pipe_)} // Trillerpfeife am Band, hängt am Rumpf
  let ph=o.ph??rnd()*6;
  /* Bewegung zur Fahrt (nur mit z, siehe step). Hy, Hz: Hüfte; px: seitlicher Ausschlag; dl: zusätzliche Neigung; rx, br: Kippen von Rumpf und Becken; ky, kz: Kopf */
  let px=0,Hy=hy,Hz=hz,dl=0,rx=0,br=0,ky=0,kz=0,ein=0,tritt=1,mit=1,wg=0,nk=0,ab=0,kr=0,dreck=false,alt='';
  let steht=0,dauer=0,pause=0,saat=Math.floor(Math.abs(ph)*1000)+1; // Wiegetritt: Sekunden im Stehen, geplante Dauer, Sitzpause
  const wuerfel=(a,b)=>{saat=saat*16807%2147483647;return a+(b-a)*saat/2147483647};pause=wuerfel(0,3);
  const glatt=(ist,soll,dt,tau)=>{const n=ist+(soll-ist)*(1-Math.exp(-dt/tau));return Math.abs(n-soll)<1e-3?soll:n},
   runter=()=>{px=dl=rx=br=ky=kz=0;Hy=hy;Hz=hz;ein=0;tritt=1;mit=1;wg=0;nk=0;ab=0;kr=0;steht=0;dreck=false},
   _sh=new V3(),_wr=new V3(),_e=new V3(),_pl=new V3(),_d=new V3(),
   neige=rot=>{torso.rotation.x=rot;torso.position.set(px,Hy,Hz);hd.position.set(0,.563,.57).applyQuaternion(torso.quaternion).add(torso.position)},
   schulter=a=>_sh.set(a.sx,a.ry,a.rz).applyQuaternion(torso.quaternion).add(torso.position),
   greif=a=>{const S=schulter(a);_wr.set(a.hx,a.wy,a.wz);_d.subVectors(_wr,S);const e=Math.min(_d.length(),UA*1.99);_d.normalize();_pl.copy(a.pole).addScaledVector(_d,-a.pole.dot(_d)).normalize(); // Arme: Ellbogen wie im Stand, die Hand bleibt am Lenker
    _e.addVectors(S,_wr).multiplyScalar(.5).addScaledVector(_pl,Math.sqrt(UA*UA-e*e/4));lie(a.ua,S.x,S.y,S.z,_e.x,_e.y,_e.z,_pl);lie(a.la,_e.x,_e.y,_e.z,_wr.x,_wr.y,_wr.z,_pl)},
   grund=()=>{hips.position.set(px,Hy,Hz);hips.rotation.set(lean*.4+dl*.3,0,br);torso.rotation.set(lean+dl,0,rx);neige(lean+dl);hd.rotation.set(.1+lean*.15-dl*.8,ky,kz)};
  /* Emotes bewegen Rumpf, Kopf und Arme. Offene Hand, Faust und Daumen entstehen beim ersten Emote, sonst greift die Hand den Lenker */
  const koerper={hemd,haut,becken:hips,rumpf:torso,kopf:hd,arme:arms}; // für Emotes, die auch die Kleidung ändern
  const sorte=Math.random()*4|0; // Gel und Riegel
  let mood='',next='',mt=0,free=false,fx=null; // fx: was sich bei einem Emote frei bewegt, etwa Konfetti
  const clear=()=>{if(!fx)return;B.remove(fx.o);drop(fx.o);fx.o.dispose?.();fx=null};
  const _hp=new V3(),_qh=new T.Quaternion(),_h=new V3(),_n=new V3(),_o=new V3(),_x=new V3(),_y=new V3(),_z=new V3(),_mm=new T.Matrix4(),_qa=new T.Quaternion(),_q0=new T.Quaternion(),
   facing=(q,y,z)=>{_y.set(...y).normalize();_z.set(...z).addScaledVector(_y,-_y.dot(_z.set(...z))).normalize();return q.setFromRotationMatrix(_mm.makeBasis(_x.crossVectors(_y,_z),_y,_z))};
  const wakeUp=()=>{const mat=paintM();for(const a of arms){const H=new T.Group();for(const[n,G]of Object.entries(freeHand(a.s,{skin,K,A,long,nude}))){const q=a[n]=new T.Mesh(G,mat);q.castShadow=true;H.add(q)}H.scale.setScalar(1.12*(W?.92:1));a.H=H;B.add(H)}};
  const rest=()=>{free=false;clear();bike.nimm?.(false);if(pipe_)pipe_.visible=true;hips.scale.setScalar(1);grund();for(const l of legs)l.ft.rotation.set(0,0,0);for(const a of arms){greif(a);a.grip.scale.setScalar(1);a.grip.position.set(a.hx,hand[1],hand[2]);if(a.H)a.H.visible=false}};
  const hush=()=>{mood=next='';if(free)rest()};
  const act=dt=>{const E=EMOTES[mood];mt+=dt;if(mt<0)return;
    if(mt>=E.len){mood=next;next='';mt=0;if(!mood)hush();return}
    if(pipe_)pipe_.visible=E.fx?.of!=='pfeife';
    if(!arms[0].H)wakeUp();free=true;
    const w=smooth(mt,0,.42)*(1-smooth(mt,E.len-.48,E.len)),up=(E.sit?.call?E.sit(mt):E.sit||0)*w,R_=2*UA;
    alt='';hips.rotation.x=lean*.4+dl*.3-up*.35;neige(lean+dl-up);const eyes=E.look?.(mt)||[0,E.turn||0];hd.rotation.set(.1+lean*.15-dl*.8-up*.15+eyes[0]*w,eyes[1]*w+ky,(eyes[2]||0)*w+kz);
    for(const a of arms){const s=a.s,{x:sx,y:sy,z:sz}=schulter(a),p=E.arm(s,mt),v=p?w:0;
      _h.set(a.hx,a.wy,a.wz);_o.copy(a.pole);facing(_q0,[0,-.3,1],[0,-1,0]);
      if(p){_n.set(sx+s*p.to[0]*R_,sy+p.to[1]*R_,sz+p.to[2]*R_);const near=p.at?p.near??1:0;if(near)_n.lerp(_hp.set(s*p.at[0],p.at[1]+(p.at[1]>.15?hd.userData.hut||0:0),p.at[2]).applyQuaternion(hd.quaternion).add(hd.position),near); // am Kopf zählt der Abstand zum Kopf, nicht zur Schulter
        _h.lerp(_n,v);_o.lerp(_n.set(s*p.elbow[0],p.elbow[1],p.elbow[2]),v);facing(_qa,[s*p.dir[0],p.dir[1],p.dir[2]],[s*p.palm[0],p.palm[1],p.palm[2]]);if(near)_qa.premultiply(_qh.identity().slerp(hd.quaternion,near));_q0.slerp(_qa,v)}
      _n.set(_h.x-sx,_h.y-sy,_h.z-sz);let d=_n.length();_n.divideScalar(d);if(p&&d>R_*.985){d=mix(d,R_*.985,v);_h.set(sx,sy,sz).addScaledVector(_n,d)}
      _o.addScaledVector(_n,-_o.dot(_n)).normalize();const be=Math.sqrt(Math.max(.0004,UA*UA-d*d/4)),ex=(sx+_h.x)/2+_o.x*be,ey=(sy+_h.y)/2+_o.y*be,ez=(sz+_h.z)/2+_o.z*be;
      lie(a.ua,sx,sy,sz,ex,ey,ez,_o);lie(a.la,ex,ey,ez,_h.x,_h.y,_h.z,_o);
      const off=!!p&&v>.02,flat=off&&v>.8&&!p.fist;a.grip.scale.setScalar(off?1e-4:1);if(off)a.grip.position.copy(_h);else a.grip.position.set(a.hx,hand[1],hand[2]);a.H.visible=off;a.H.position.copy(_h);a.H.quaternion.copy(_q0);
      a.open.visible=flat;a.fist.visible=!flat;a.up.visible=!!p?.thumb&&v>.35;const n=p?.prop||'';if(n&&!a.held?.[n])a.H.add((a.held??={})[n]=props[n](n==='flasche'&&o.flasche&&o.flasche!=='ohne'?{c:o.flasche==='thermo'?0xb9c2c7:accent,cap:o.flasche==='thermo'?0x101214:jersey}:{n:sorte}));for(const q in a.held)a.held[q].visible=q===n;if(E.halter&&a.s<0)bike.nimm?.(n==='flasche')}
    if(fx&&fx.of!==E.fx)clear();if(E.fx){if(!fx){fx={of:E.fx,o:E.fx.make(koerper)};B.add(fx.o)}E.fx.step(fx.o,mt,w,arms.map(a=>a.H.position),hd,koerper)}};
  hd.userData.k=HEAD;
  /* ================= Aufsteigen =================
     Alle Punkte im Maß des Fahrers und aufrecht gedacht: x nach links, y ab dem Boden, z nach vorn, das Rad steht in der Mitte. Beim Aufsteigen kippt er das Rad zu sich (k), danach rechnet insRad alles ins gekippte Rad um.
     Die Werte sind so gesucht, dass Schenkel, Wade, Schuh und Becken an Sattel, Rahmen, Lenker und Hinterrad vorbeikommen und die Arme reichen. Wer eine Station ändert, sieht sich den Schwung danach von hinten an */
  let auf=null,umher=0;const boden=lift/k,_f=new V3(),_k=new V3(),_w=new V3(),_u=new V3(),_qb=new T.Quaternion(),_qt=new T.Quaternion(),_qk=new T.Quaternion(),_qf=new T.Quaternion(),_eu=new T.Euler(0,0,0,'YZX'),STAND=.9,um_=o.pose==='tief'||o.pose==='aero', // Unterlenker und Auflieger erreicht er im Stehen nicht, da fasst er erst an die Bremsgriffe und greift beim Hinsetzen um
   ZEIT=[0,.6,1,1.3,1.6,1.9,2.2,2.6],WEG={ // je Station: Hüfte, Becken und Rumpf (Neigung, Drehung, Kippen), Kippen des Rads, rechter Fuß mit Neigung und Drehung, linker Fuß, Richtung des rechten Knies
   hx:[.4,.42,.434,.481,.343,.211,.101,.057],hy:[.925,.927,.962,.992,1.02,.997,.962,.947],hz:[-.014,.017,.123,.108,.044,.039,.021,.003],
   bp:[-.316,-.181,.068,.461,.301,.038,-.097,-.155],by:[-.101,-.055,-.078,-.41,-.155,.041,.017,0],br:[.142,.118,-.119,-.47,-.435,-.258,-.042,.034],
   tp:[-.323,-.328,-.12,.257,.1,-.162,-.294,-.337],ty:[-.38,-.308,-.063,-.119,-.023,.028,.007,-.002],tr:[.206,.318,.066,-.263,-.232,-.075,.001,-.002],
   k:[.034,.069,.136,.15,.239,.201,.128,.084],
   fx:[.298,.319,.365,.216,-.028,-.213,-.229,-.057],fy:[0,0,.368,.927,1.034,.667,.385,.382],fz:[-.025,-.116,-.52,-.755,-.645,-.396,-.061,.103],
   ft:[-.028,.208,.801,1.115,1.042,.488,.134,.05],fw:[-.203,-.097,.021,.178,.176,.02,-.006,-.002],
   lx:[.46,.46,.46,.46,.42,.368,.34,.32],ly:[0,0,0,0,.022,.012,.003,0],lz:[.125,.125,.125,.125,.118,.1,.081,.06],
   px:[.004,-.027,-.18,-.498,-.702,-.509,-.303,-.117],py:[.027,-.091,-.562,-.553,-.744,-.299,.111,.033],pz:[1.003,.998,.946,.828,.637,.917,1.013,1.007]},
   spur=(l,u)=>{const n=ZEIT.length;if(u<=0)return l[0];if(u>=ZEIT[n-1])return l[n-1];let i=0;while(u>ZEIT[i+1])i++; // weich durch alle Stationen, ohne an jeder anzuhalten und ohne Überschwingen
    const g=j=>(l[j+1]-l[j])/(ZEIT[j+1]-ZEIT[j]),m=j=>{if(j<=0||j>=n-1)return 0;const a=g(j-1),b=g(j);if(a*b<=0)return 0;const p=ZEIT[j]-ZEIT[j-1],q=ZEIT[j+1]-ZEIT[j];return 3*(p+q)/((2*q+p)/a+(q+2*p)/b)};
    const h=ZEIT[i+1]-ZEIT[i],t=(u-ZEIT[i])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*l[i]+(t3-2*t2+t)*m(i)*h+(3*t2-2*t3)*l[i+1]+(t3-t2)*m(i+1)*h},
   insRad=v=>{v.y+=boden;v.applyQuaternion(_qk);v.y-=boden;return v},dreh=(q,x,y,z)=>q.setFromEuler(_eu.set(x,y,z)).premultiply(_qk);
  const bein=(l,hx,y,z,fuss,px,py,pz)=>{const q=l.ft.quaternion;_o.set(0,.052,-.076).applyQuaternion(q);
   _w.copy(fuss).add(_o);_w.x-=hx;_w.y-=y;_w.z-=z;const L=_w.length(),e=Math.min(TH*1.996,L),h=Math.sqrt(Math.max(0,TH*TH-e*e/4));_w.divideScalar(L);_k.set(px,py,pz);_k.addScaledVector(_w,-_k.dot(_w)).normalize();
   const ax=hx+_w.x*e,ay=y+_w.y*e,az=z+_w.z*e,kx=hx+_w.x*e/2+_k.x*h,ky=y+_w.y*e/2+_k.y*h,kz=z+_w.z*e/2+_k.z*h;
   lie(l.th,hx,y,z,kx,ky,kz,_f.copy(_k));lie(l.sh,kx,ky,kz,ax,ay,az,_f);l.ft.position.set(ax-_o.x,ay-_o.y,az-_o.z)};
  /* Fuß am Pedal bei Kurbelwinkel a: Neigung t und Ursprung. Er dreht sich um die Pedalachse, so bleibt der Ballen darauf */
  const _fu={t:0,y:0,z:0},fuss=a=>{const t=.28-.16*Math.sin(a-.26),c=Math.cos(t),n=Math.sin(t);_fu.t=t;_fu.y=BB+Math.cos(a)*.17+.044*c+.028*n;_fu.z=Math.sin(a)*.17+.044*n-.028*c;return _fu};
  /* Knie beim Fahren: aus Hüftgelenk (y,z) und Knöchel in der Seitenansicht, leicht nach außen */
  const _kn=new V3(),knie=(l,jy,jz,ay,az)=>{const dy=ay-jy,dz=az-jz,q=Math.min(TH*1.996,Math.hypot(dy,dz)),h=Math.sqrt(Math.max(0,TH*TH-q*q/4));return _kn.set(l.x+l.s*.012*h/TH,jy+dy/2+h*(dz/q),jz+dz/2-h*(dy/q))};
  /* Die Kurbel tritt mit der Trittfrequenz. Beim Rollen dreht sie weich in eine Ruhestellung: in der Kurve das äußere Pedal unten, sonst beide waagrecht */
  const kurbel=(dt,cad,neig)=>{if(cad>=5)return void(ph+=cad/60*TAU*dt);const kurve=Math.abs(neig)>.12,P=kurve?TAU:PI,ziel=kurve?(neig>0?0:PI):PI/2,d=(((ziel-ph)%P)+P*1.5)%P-P/2;ph+=clamp(4*d,-3.5,3.5)*dt};
  const steige=(dt,v,cad)=>{const u=auf,w=n=>spur(WEG[n],u),sitzt=smooth(u,AUFSTIEG.bereit,AUFSTIEG.ende),frei=1-sitzt,tritt=smooth(u,2.35,2.6),ruhe=1-smooth(u,.05,.5);umher+=dt;
   if(u<.05)ph=STAND;else if(u<=AUFSTIEG.bereit||cad<5)ph+=Math.atan2(Math.sin(STAND-ph),Math.cos(STAND-ph))*(1-Math.exp(-6*dt));else ph+=cad/60*TAU*dt; // beim Anhalten dreht die Kurbel hin, statt zu springen
   for(const w of wheels)w.rotation.x+=v*dt/(AXLE*kw);
   const kipp=w('k')*frei+.006*Math.sin(umher*.9)*ruhe;b.rotation.z=Math.sin(ph)*.016*sitzt-kipp;_qk.setFromAxisAngle(FRONT,kipp);
   // Becken und Rumpf. Im Stand atmet er und verlagert das Gewicht. Das Becken wird etwas schmaler, damit die Hose nicht durchs Trikot sticht, wenn sich beide gegeneinander drehen
   const P=_u.set(w('hx')+.01*Math.sin(umher*.6)*ruhe,w('hy')-.004*(1+Math.sin(umher*1.2))*ruhe,w('hz'));P.y-=boden;insRad(P);const X=mix(P.x,0,sitzt),Y=mix(P.y,hy,sitzt),Z=mix(P.z,hz,sitzt),atem=.008*Math.sin(umher*1.7)*ruhe;
   dreh(_qb,mix(w('bp'),lean*.4,sitzt),w('by')*frei,w('br')*frei);dreh(_qt,mix(w('tp')+atem,lean,sitzt),w('ty')*frei,w('tr')*frei);
   hips.position.set(X,Y,Z);hips.quaternion.copy(_qb);hips.scale.set(1-.05*frei,1-.05*frei,1-.08*frei);torso.position.set(X,Y,Z);torso.quaternion.copy(_qt);hd.position.set(0,.563,.57).applyQuaternion(_qt).add(torso.position);
   const um=.5+.5*Math.sin(umher*.45),zu=1-smooth(u,0,.45); // schaut mal zur Kamera, mal den anderen hinterher, beim Aufsteigen kurz auf das Rad
   dreh(hd.quaternion,mix(-.1+.22*gauss(u,1.1,.5),.1+lean*.15,sitzt),mix(-.5,.45,smooth(um,.3,.7))*zu-.12*gauss(u,1.1,.4),w('tr')*.45*frei);
   for(const a of arms){const s=a.s;_n.set(a.sx,a.ry,a.rz).applyQuaternion(_qt).add(torso.position);const sx=_n.x,sy=_n.y,sz=_n.z,
     lose=s<0?1-smooth(u,.1,.6):0; // die rechte Hand liegt erst auf dem Sattel und greift dann an den Lenker
    _h.set(a.hx,a.wy,a.wz);_o.copy(a.pole);facing(_q0,[0,-.3,1],[0,-1,0]);const griff=um_?1-smooth(u,3,3.36):0;if(griff){_h.lerp(_f.set(s*.216,1.026,.49),griff);_o.lerp(_f.set(s*.62,-.7,-.3),griff)}
    if(lose){_h.lerp(_f.set(.088,.958,-.2),lose);_h.y+=.07*Math.sin(PI*lose);_o.lerp(_f.set(-.35,-.3,-1),lose);facing(_qa,[-1,-.12,-.12],[-.12,-1,0]);_q0.slerp(_qa,lose)}
    _n.set(_h.x-sx,_h.y-sy,_h.z-sz);const d=_n.length(),e=Math.min(d,UA*1.99);_n.divideScalar(d);if(d>e&&lose)_h.set(sx,sy,sz).addScaledVector(_n,e);
    _o.addScaledVector(_n,-_o.dot(_n)).normalize();const be=Math.sqrt(Math.max(.0004,UA*UA-e*e/4)),ex=(sx+_h.x)/2+_o.x*be,ey=(sy+_h.y)/2+_o.y*be,ez=(sz+_h.z)/2+_o.z*be;
    lie(a.ua,sx,sy,sz,ex,ey,ez,_o);lie(a.la,ex,ey,ez,_h.x,_h.y,_h.z,_o);
    const los=lose>.01||griff>.01;a.grip.scale.setScalar(los?1e-4:1);if(los)a.grip.position.copy(_h);else a.grip.position.set(a.hx,hand[1],hand[2]);a.H.visible=los;a.H.position.copy(_h);a.H.quaternion.copy(_q0);a.open.visible=lose>.12;a.fist.visible=los&&lose<=.12;a.up.visible=false;for(const q in a.held)a.held[q].visible=false}
   for(const l of legs){const s=l.s,a=ph+(s>0?PI:0),k_=s>0?sitzt:tritt,F=fuss(a),tip=F.t;
    if(s>0){_n.set(w('lx'),w('ly'),w('lz'));dreh(_qf,0,.15,0)}else{_n.set(w('fx'),w('fy'),w('fz'));dreh(_qf,w('ft'),w('fw'),0)}
    _n.y+=.052-boden;insRad(_n);_n.lerp(_f.set(l.x,F.y,F.z),k_);_n.y+=k_*(1-k_)*(s>0?.25:0);
    l.ft.quaternion.copy(_qf).slerp(_qa.setFromAxisAngle(_x.set(1,0,0),tip),k_);
    if(s>0)_f.set(.12*frei,0,1);else _f.set(w('px'),w('py'),w('pz')).lerp(_k.set(-.03,0,1),sitzt);_f.applyQuaternion(_qk);
    if(sitzt){const c=Math.cos(tip),n=Math.sin(tip),ay=F.y+.052*c+.076*n,az=F.z+.052*n-.076*c,K=knie(l,hy,hz,ay,az);K.x-=(l.hx+l.x)/2;K.y-=(hy+ay)/2;K.z-=(hz+az)/2;_f.lerp(_k.copy(K).normalize().applyQuaternion(_qk),sitzt)} // am Ende steht das Knie wie beim Fahren
    const px=_f.x,py=_f.y,pz=_f.z;
    _h.set(l.hx,0,0).applyQuaternion(_qb).add(hips.position);bein(l,_h.x,_h.y,_h.z,_n,px,py,pz);l.cr.rotation.x=a}};
  /* Für alles, was an der Figur hängt (Hut, Möwe, Flossen, Seil): koerper sind die Knochen, wiege schwankt im Tritt, k ist die Größe. hand legt in v ab, wo die Faust gerade ist, in der Welt */
  return{g,own:bike.own,hush,koerper,wiege:b,k,hand(s,v){const a=arms.find(a=>a.s===s),q=a.H?.visible?a.H:a.grip;q.updateWorldMatrix(true,false);return q===a.H?q.localToWorld(v.set(0,.066,.024)):v.setFromMatrixPosition(q.matrixWorld)},
   get busy(){return mood},get zeigt(){return!!mood&&!EMOTES[mood].still}, // zeigt: ein Emote, zu dem die Kamera schwenkt. Trinken und Essen gehören nicht dazu
   get flasche(){return!bare&&!!bike.nimm},trinkt(wait=0){if(this.flasche)this.emote('trinken',wait)}, // nur aus dem Halter am Rahmen
   isst(wait=0,was=Math.random()<.5?'Gel':'Riegel'){if(!bare)this.emote('essen'+was,wait)}, // aus der Rückentasche
   emote(name,wait=0){if(!EMOTES[name])return;if(mood&&mt>0){next=name;mt=Math.max(mt,EMOTES[mood].len-.48)}else{mood=name;mt=-wait}}, // läuft schon eines, wird es zu Ende geführt und das neue schließt an
   /* Neben dem Rad stehen und aufsteigen. u: Sekunden im Ablauf, 0 steht er links daneben, ab AUFSTIEG.bereit wartet er mit einem Fuß am Boden, bis AUFSTIEG.ende sitzt er. null: normal fahren */
   auf(u){if(u===null){if(auf!==null){auf=null;runter();rest()}return}if(bare)return;if(auf===null){runter();hush();if(!arms[0].H)wakeUp()}auf=u},
   /* z={hart: Watt/FTP, fern: m zur Kamera} belebt die Haltung. Ohne z (Tempogruppe, Garage, Geist) und weit weg bleibt es beim einfachen Tritt */
   step(dt,v,cad,z){if(auf!==null)return steige(dt,v,cad);const nah=!!z&&z.fern<35&&!bare;
    if(nah){const frei=!mood,hart=z.hart||0;dreck=true;ein=glatt(ein,frei?1:0,dt,.35);tritt=glatt(tritt,cad<5?0:1,dt,.35);mit=glatt(mit,1+.6*smooth(hart,.6,1.2),dt,.6);
     // Wiegetritt: steil und kräftig oder im Sprint, am Berg 8–12 s im Stehen, dann länger sitzen
     const sprint=hart>1.5,berg=-Math.tan(g.rotation.x)*100>5&&hart>.85&&cad>=45&&cad<=82,darf=frei&&o.pose!=='aero'&&cad>=20&&v>1;
     if(steht){steht+=dt;if(!darf||steht>4&&!sprint&&(!berg||steht>dauer)){pause=darf&&berg?wuerfel(25,40):5;steht=0}}
     else{pause-=dt;if(darf&&(sprint||berg&&pause<=0)){steht=1e-6;dauer=wuerfel(8,12)}}
     wg=glatt(wg,steht?1:0,dt,.35);
     // Schnelle Abfahrt: tief über den Lenker. Viel Druck im Sitzen: etwas tiefer. Nie aufrechter als die Grundhaltung, die Arme sind fast gestreckt
     ab=glatt(ab,frei&&!steht&&-Math.tan(g.rotation.x)*100<-3&&v>11?1:0,dt,.6);kr=glatt(kr,frei&&!steht?smooth(hart,.95,1.15):0,dt,.6);
     const p=Math.sin(ph+cad/60*TAU*dt),q=p*mit*ein*tritt*(1-wg),kipp=-.09*wg*p; // kipp: das Rad wiegt, der Körper hält dagegen
     nk=glatt(nk,frei?clamp(g.rotation.z,-.5,.5):0,dt,.25);ky=-.5*nk; // Kopf bleibt in der Kurve waagrecht und schaut hinein
     Hy=hy+.06*wg;Hz=hz+.12*wg;dl=.06*wg+(o.pose==='aero'?0:Math.max(.22*ab,.08*kr)); /* auf dem Auflieger liegt er schon tief */px=kipp*(lift+Hy*k)*.7/k;br=.025*q;rx=-.015*q-.7*kipp;kz=-.6*nk-.7*kipp;grund()}
    else if(dreck){runter();alt='';grund();for(const a of arms)greif(a)} // zurück in die Grundhaltung
    if(nah&&!mood){const k_=[px,Hy,Hz,dl,rx].map(x=>x.toFixed(4)).join();if(k_!==alt){alt=k_;for(const a of arms)greif(a)}} // Arme nur rechnen, wenn sich die Haltung ändert
    if(mood)act(dt);if(nah)kurbel(dt,cad,g.rotation.z);else ph+=cad/60*TAU*dt;for(const w of wheels)w.rotation.x+=v*dt/(AXLE*kw);b.rotation.z=Math.sin(ph)*(nah?mix(mix(.016,.01*tritt,ein),-.09,wg):.016);
    for(const l of legs){const a=ph+(l.s>0?PI:0),F=fuss(a),tip=F.t,fy=F.y,fz=F.z,c=Math.cos(tip),n=Math.sin(tip),ay=fy+.052*c+.076*n,az=fz+.052*n-.076*c;
      let jx=l.hx,jy=hy,jz=hz;if(nah){_h.set(l.hx,0,0).applyQuaternion(hips.quaternion).add(hips.position);jx=_h.x;jy=_h.y;jz=_h.z} // das Hüftgelenk wandert mit Becken und Hüfte
      const K=knie(l,jy,jz,ay,az);lie(l.th,jx,jy,jz,K.x,K.y,K.z,_n0.set(0,1,.5));lie(l.sh,K.x,K.y,K.z,l.x,ay,az,FRONT);l.ft.position.set(l.x,fy,fz);l.ft.rotation.set(tip,0,0);l.cr.rotation.x=a}}}};
const rider=(...a)=>{const g=schritte(...a);for(;;){const q=g.next();if(q.done)return q.value}};rider.nachundnach=schritte;
const SOCK={ohne:9,kurz:.86,mittel:.62,hoch:.46,ringel:.5,doppel:.72}; // Anfang der Socke auf dem Weg vom Knie zum Knöchel

/* Haut, Hose und Socken: was auf Arme, Beine und Kopf gemalt wird. Falten sind nur Helligkeit */
const fabric=({J,A,K,S,o,plain,baggy,top,long,W,skin,hair,beard})=>{
  const seam=(c,d,w,k=.72)=>d<w?dim(c,mix(k,1,smooth(d,w*.35,w))):c,warm=lay(S,[190,70,50],.16),white=[244,242,236],kind=o.socken||'mittel',hem=baggy||plain?.72:.66;
  const arm=(u,v)=>{const a=u*TAU;v=clamp(v,0,1);if(v>.94&&long)return K;const c=lay(S,warm,gauss(v,ARM_E,.05)*(Math.cos(a)>0?1:.2));return dim(c,1+.03*Math.sin(a*2+1)-.05*gauss(v,ARM_E+.02,.02)*(Math.cos(a)<0?1:0))};
  const leg=(u,v,bund=A)=>{const a=u*TAU,cs=Math.cos(a);v=clamp(v,0,1);if(v<.5){const q=(v-.05)/.45;if(q<hem){const h=q/hem;let c=h>(o.beine?.76:.88)&&!plain?bund:o.seite&&Math.abs(Math.sin(a))>.82?rgb(o.seite):K;c=seam(c,Math.abs(h-(plain?.95:o.beine?.76:.88)),.012,.7);if(h<.88)c=dim(c,1+.35*Math.sin(h*20+cs*2)*gauss(h,.1,.18));return c} // Hose mit Beinabschluss
      const c=lay(S,warm,.9*gauss(q,1,.1)*smooth(cs,.2,.9));return dim(c,1-.22*smooth(hem+.035-q,0,.035)-.06*gauss(q,.86,.05)*gauss(Math.abs(Math.sin(a)),.55,.2)*(cs>0?1:0)+.02*Math.sin(a*2))}
    const q=(v-.5)/.475;if(q>top){const h=q-top;let c=white;if(kind==='ringel')c=Math.floor(h/.062)%2?J:A;else if(kind==='hoch')c=h<.05?J:A;else if(kind==='mittel'&&(h>.03&&h<.065||h>.085&&h<.1))c=A;else if(kind==='doppel'&&(h>.018&&h<.036||h>.052&&h<.07))c=K;return dim(c,1-.05*(Math.floor(u*56)%2)-.14*smooth(q,.9,1))}
    const c=lay(S,warm,.9*gauss(q,0,.09)*smooth(cs,.2,.9));return dim(c,1-.2*smooth(q,top-.025,top)-.07*gauss(q,.09,.03)*smooth(cs,.3,.9)-.05*gauss(Math.sin(a),0,.12)*(cs<0?gauss(q,.3,.2):-.6*gauss(q,.35,.3)))};
  const q=o.haut?(n,f)=>(u,v)=>o.haut(n,u,v,f(u,v)):(n,f)=>f; // haut: letzter Eingriff in die gemalte Textur
  return[[F_ARM,q('arm',arm)],...o.beine?o.beine.map((c,i)=>[[F_LEG[0]+i*64,0,64,256],q('bein',(u,v)=>leg(u,v,rgb(c)))]):[[F_LEG,q('bein',leg)]],[F_HEAD,q('kopf',headPaint(W,skin,hair,beard,o))]]};
const ARM_E=.319/.575;
/* Kopf mit Frisur, Brille und Helm. mK = Kopf, mN = Hals und Rücken in Neutralhaltung */
const buildHead=(M,{W,beard,hair,skin,accent,jersey,o,mK,mN,glas})=>{
  const on=(geo,c,f,x=0,y=0,z=0,m=mK)=>M.put(geo.translate(x,y,z),{c,f,b:2},m),HF=[.62,0,.5];
  const shape=headShape(W,beard),center=(y,p)=>p.set(0,y,SKULL(y)[1]);
  M.put(hull(center,y=>{const q=SKULL(y);return[q[0],q[2],q[3]]},HEADY,40,FRONT,{dir:UP,cap0:1,cap1:1,turn:faceTurn,v:headV,shape}),{map:F_HEAD,b:2,f:SKIN},mK);
  const surf=(a,y,up=.0015)=>{const q=SKULL(y),s=Math.sin(a),c=Math.cos(a),P=new V3(s*q[0],y,q[1]+c*(c>0?q[2]:q[3]));shape(P,y,a,s,c);const n=new V3(s,0,c).multiplyScalar(up);return P.add(n).toArray()};
  // Ohren
  for(const s of[-1,1]){const e=ball(.0085,.0265,.0165,12),p=e.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(x*s>0)p.setX(i,x*(1-1.15*gauss(Math.hypot(y-.002,(z-.002)*1.5),0,.013)));p.setZ(i,z*(1-.3*smooth(-y,.0,.026)))}e.computeVertexNormals();
   on(e.rotateY(s*-.42).rotateX(-.16),skin,SKIN,s*(W?.0705:.0735),-.012,-.006)}
  /* Frisuren: was unter dem Helm am Kopf sitzt, hängt am Kopf. Was auf dem Rücken liegt, hängt am Rumpf und folgt so jeder Haltung */
  const back=(geo,c=hair)=>M.put(geo,{c,f:HF,b:1},mN),strands=(g,n)=>{const p=g.attributes.uv,c=[];for(let i=0;i<p.count;i++){const q=.78+.22*Math.sin(p.getX(i)*TAU*n);c.push(q,q,q)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g},
   lock=(keys,x=0,n=9)=>{const c=new T.CatmullRomCurve3(keys.map(([y,z])=>new V3(x,1.548+y,.335+z))),w=curve(keys.map((q,i)=>[i/(keys.length-1),q[2],q[3],q[3]]));back(strands(hull((t,p)=>c.getPoint(t,p),w,range(18),24,new V3(0,.8,-.6),{cap0:1,cap1:1,bump:(t,a)=>1+.05*Math.sin(a*n)}),n))},
   knot=(x,y,z,q)=>on(new T.TorusGeometry(.0125*q,.006*q,6,14).rotateX(.45),accent,MATT,x,y,z),nape=x=>[[.004,-.085],[-.016,-.128],[-.05,-.18],[-.078,-.24],[-.128,-.32]].map(([y,z])=>new V3(x,1.548+y,.335+z));
  const plait=(x,n,q)=>{const c=new T.CatmullRomCurve3(nape(x));for(let i=0;i<n;i++){const t=i/(n-1),p=c.getPoint(t),d=c.getTangent(t),e=(1-.45*t)*q; // zwei Reihen Strähnen, die sich abwechselnd überlappen
     back(ball(.0135*e,.0115*e,.021*e,9).rotateY((i%2?-1:1)*.55).rotateX(Math.atan2(-d.y,d.z)).translate(p.x+(i%2?1:-1)*.0065*e,p.y,p.z))}
     const p=c.getPoint(1);back(new T.ConeGeometry(.011*q,.045,8).rotateX(-2.15).translate(p.x,p.y-.012,p.z-.02))};
  const H=o.hair;
  if(H==='zopf'){lock([[.004,-.08,.014,.014],[-.012,-.125,.021,.019],[-.044,-.18,.027,.021],[-.074,-.245,.025,.018],[-.125,-.32,.014,.011],[-.15,-.352,.002,.002]]);knot(0,-.008,-.103,1.15)}
  if(H==='flecht')plait(0,13,1.65);
  if(H==='zwei')for(const e of[-1,1]){plait(e*.05,13,1.35);on(ball(.03,.03,.034),hair,HF,e*.038,-.022,-.068)}
  if(H==='dutt'){on(ball(.038,.034,.032,16),hair,HF,0,-.034,-.118);on(new T.TorusGeometry(.025,.0115,8,20).rotateX(.15),hair,HF,0,-.034,-.124)}
  if(H==='bob'||H==='offen'){const c=curve(H==='bob'?[[-.112,.066,.02,.088],[-.095,.082,.03,.106],[-.05,.0845,.03,.112],[0,.081,.022,.108],[.035,.077,.02,.102]]:[[-.12,.062,.0,.105],[-.09,.077,.012,.112],[-.05,.081,.02,.111],[0,.08,.02,.106],[.035,.077,.02,.102]]); // offene Schale um Hinterkopf und Seiten
   const g=hull((y,p)=>p.set(0,y,-.004),c,range(9,H==='bob'?-.112:-.12,.035),30,FRONT,{dir:UP,open:1,turn:q=>1.2+q*(TAU-2.4),bump:(t,a)=>1+.012*Math.sin(a*17)});M.put(strands(g,17),{c:hair,f:HF,b:2},mK)}
  if(H==='offen')lock([[.0,-.075,.06,.02],[-.03,-.135,.082,.026],[-.062,-.2,.092,.024],[-.1,-.275,.09,.021],[-.148,-.35,.08,.015],[-.163,-.372,.07,.005],[-.164,-.374,.01,.002]],0,17);
  if(H!=='bob'&&H!=='offen'&&H!=='licht'){const g=hull((y,p)=>p.set(0,y,0),curve([[-.066,.045,.02,.074],[-.055,.062,.02,.0885],[-.03,.0705,.02,.0955],[0,.0735,.02,.1],[.035,.0755,.02,.1015]]),range(6,-.066,.035),24,FRONT,{dir:UP,open:1,turn:q=>2.02+q*(TAU-4.04)});M.put(strands(g,21),{c:hair,f:HF,b:2},mK)} // kurzes Haar im Nacken
  if(H==='licht'){const n=56,m=11,v=[],uv=[],ix=[]; // dünnes Haar über hoher Stirn, nach hinten gekämmt. Die Kante folgt THIN, genau wie die gemalte Kopfhaut darunter
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=(i/n-.5)*TAU,y=mix(thinAt(Math.abs(a)),.1124,1-(1-j/m)**1.5),r=y<0?SKULL(y)[0]/.0725:Math.sqrt(1-(y/.1125)**3),c=Math.cos(a),s=Math.sin(a),u=.0005+(.0065+.0022*Math.sin(s*r*44+Math.sin(c*5)))*smooth(j/m,0,.3);
     const e=1+u/.085;v.push(s*r*.0768*e,y+u*Math.max(0,1-r)+.0005,c*r*(c>0?.0905:.1)*e);uv.push(i/n,j/m);if(j<m&&i<n){const q=j*(n+1)+i;ix.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}
   const g=new T.BufferGeometry(),c=[];g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);sleek(g,m+1,n);
   for(let i=0;i<v.length;i+=3){const q=.88+.14*Math.sin(v[i]*520+Math.sin(v[i+2]*40)*1.5);c.push(q,q,q)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));M.put(g,{c:hair,f:HF,b:2},mK)}
  // Kinnriemen liegen auf der Haut
  if(o.helmet!=='ohne')for(const s of[-1,1]){const st=(...q)=>on(pipe(q.map(([a,y,u])=>surf(s*a,y,u)),.0023,14,5),0x15181c,PLUM);st([1.12,.035,.004],[1.24,-.01,.003],[1.32,-.05,.003],[1.05,-.085,.003],[.55,-.104,.004],[0,-.1105,.004]);st([2.05,.03,.012],[1.75,-.02,.012],[1.32,-.05,.004])}
  // Augen, nur ohne Brille zu sehen
  const halb=!!o.brille?.halb,clear=halb||!!o.brille?.klar,gw=o.brille?.breit||1,gh=o.brille?.hoch||1; // Brille: Breite, Höhe, durchsichtige Gläser
  if(o.lens==='ohne'||clear)for(const s of[-1,1]){const x=s*.031,y=.0025,z=.0598,R_=.0128,lid=(t,rot,c,r)=>on(new T.SphereGeometry(r,16,7,0,TAU,0,t).rotateX(rot).rotateY(s*.12),c,SKIN,x,y,z);on(ball(R_,R_,R_,16),0xf3efe8,[.25,0,.7],x,y,z);
   const disc=(r,c,d)=>on(new T.CircleGeometry(r,16).translate(0,0,d).rotateY(s*.03),c,[.2,0,.8],x,y,z);disc(.0058,0x5b3d26,.0131);disc(.0029,0x0c0a09,.0134);on(new T.CircleGeometry(.0011,8),0xffffff,[.2,0,1],x+.0018,y+.002,z+.0137);
   lid(1.12,.2,skin,.0141);lid(.98,-.18+PI,skin,.0139);on(new T.TorusGeometry(.0141*Math.sin(1.12),W?.0012:.0008,5,20).rotateX(PI/2).translate(0,.0141*Math.cos(1.12),0).rotateX(.2).rotateY(s*.12),0x1d1512,PLUM,x,y,z)}
  if(clear){const fr=o.rahmen||'#15181c'; // zwei Fassungen mit Steg und Bügeln, die Gläser selbst bleiben unsichtbar
   for(const s of[-1,1]){const p=[];for(let i=0;i<=18;i++){const a=i/18*TAU,c=Math.cos(a),n=Math.sin(a),e=.62,x=s*.033+Math.sign(c)*Math.abs(c)**e*.0265*gw,y=.003+Math.sign(n)*Math.abs(n)**e*.0185*gh-.002*(n<0?Math.abs(c):0);p.push([x,y,.0985-9*(Math.abs(x)-.012)**2])}
    on(pipe(halb?p.slice(0,10):p,halb?.0038:.0026,halb?20:40,6),fr,GLOSS);
    if(halb){const v=[s*.033,.003,.0985-9*.021**2];for(const q of p)v.push(q[0],q[1],q[2]-.0004);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(p.slice(1).flatMap((_,i)=>[0,i+1,i+2]));g.computeVertexNormals();glas.push(g)}const o_=s*(.033+.0265*gw);on(pipe([[o_,.01,.0985-9*(Math.abs(o_)-.012)**2],[s*.0765,.013,.05],[s*.0785,.013,.012],[s*.0775,.012,-.012],[s*.074,.004,-.034]],t=>.003-.001*t,10,6),fr,GLOSS)}
   on(pipe([[-.0085,.007,.0985],[0,.0105,.1025],[.0085,.007,.0985]],.0024,8,6),fr,GLOSS)}
  else if(o.lens!=='ohne'){const own=o.lens?.[0]==='#',lens=own?o.lens:{orange:0xe8842a,blau:0x2a7fe0,pink:0xe0488f}[o.lens]||0x1b2128,lf=[.08,o.lens&&o.lens!=='dunkel'?.7:.55,1.25],v=[],ix=[],n=26,m=5,span=1.3,edge=[],pt=(i,h)=>{const a=(i/n-.5)*2*span*Math.min(1,gw),e=Math.abs(a)/(span*Math.min(1,gw)),top=.0355-.006*e*e,low=-.0165+.0185*gauss(a,0,.17)-.004*gauss(e,.45,.22)+.028*smooth(e,.62,1),y=mix(low,top,h),r=1-.35*(h-.6)**2*.25;return[Math.sin(a)*.0795*r*(1+(gw-1)*.35),.0095+(y-.0095)*gh,Math.cos(a)*.1045*r+.0015]};
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){v.push(...pt(i,j/m));if(j<m&&i<n){const q=j*(n+1)+i;ix.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();M.put(g,{c:lens,f:lf,b:2},mK);
   const fr=o.rahmen||(o.lens&&!own&&o.lens!=='dunkel'?'#f3f1ea':'#15181c'),rim=[];for(let i=0;i<=n;i+=2)rim.push(pt(i,1));on(pipe(rim,.0028,26,6),fr,GLOSS);
   for(const s of[-1,1])on(pipe([[s*.0768,.027,.03],[s*.0785,.024,.012],[s*.0775,.02,-.012],[s*.074,.012,-.034]],t=>.0032-.001*t,6,6),fr,GLOSS)}
  if(o.helmet!=='ohne')helmet(M,{o,accent,jersey,mK})};

/* Helm: innen dunkle Kappe, außen Rippen und Rand. So sind die Lüftungsschlitze echte Öffnungen */
const helmet=(M,{o,accent,jersey,mK})=>{
  const main=o.helm||'#f3f1ea',lightAc=['#f6f1e4','#f4f2ec'].includes('#'+new T.Color(accent).getHexString()),ac=o.helmAc||(o.helm||lightAc?jersey:accent),F=[.3,0,.7],aero=o.helmet==='aero',basic=o.helmet==='basis',DARK=0x0d0f12,wd=.0925*clamp(o.helmBreit||1,.8,1.35);
  const dome=(X,f,r)=>{const e=Math.sqrt(Math.max(0,1-X*X)),Y=Math.cos(f)*e,Z=Math.sin(f)*e;return[X*wd*r*(1-.1*smooth(-Z,.4,1)),.021+Y*.105*r,Z*(Z<0?(aero?.182:.143):.127)*r-.006]}; // X quer, f von vorn (+) nach hinten (−)
  const sheet=(fn,nu,nv,c,f=F)=>{const v=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){v.push(...fn(i/nu,j/nv));if(i<nu&&j<nv){const q=i*(nv+1)+j;ix.push(q,q+nv+1,q+1,q+1,q+nv+1,q+nv+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();M.put(g,{c,f,b:2},mK)};
  const low=a=>{const c=Math.cos(a),b=(1-c)/2;return 1.3+.1*Math.sin(a)**2+.36*b*b},polar=(a,t,r)=>{const X=Math.sin(t)*Math.sin(a),Z=Math.sin(t)*Math.cos(a),Y=Math.cos(t);return[X*wd*r*(1-.1*smooth(-Z,.4,1)),.021+Y*.105*r,Z*(Z<0?(aero?.182:.143):.127)*r-.006]};
  const turn=u=>-u*TAU; // Umlaufsinn, damit die Außenseite außen liegt
  if(basic){sheet((u,v)=>polar(turn(u),v*low(turn(u)),1-.05*smooth(v,.94,1)),32,12,main,PLUM);sheet((u,v)=>polar(turn(u),mix(.84,1,v)*low(turn(u)),mix(1.028,1.015,v)),32,2,0x2c3035,PLUM);sheet((u,v)=>polar(turn(u),mix(.82,.84,v)*low(turn(u)),mix(1,1.028,v)),32,1,0x2c3035,PLUM); // Rand steht ab
    // schlichte Schale mit wenigen Schlitzen
   for(const[x,f0,f1]of[[0,.75,.1],[.4,.62,0],[-.4,.62,0]])sheet((u,v)=>dome(x+(v-.5)*.12*Math.sin(PI*clamp(u,.04,.96)),mix(f0,f1,u),1.005),7,2,DARK,PLUM);
   for(const x of[-.4,0,.4])sheet((u,v)=>dome(x*(1-.12*u)+(v-.5)*.14*Math.sin(PI*clamp(u,.06,.94)),mix(-.62,-1.2,u),1.008),6,2,DARK,PLUM)} // hinten drei Schlitze: das sieht die Fahrerkamera
  else if(aero){sheet((u,v)=>polar(turn(u),v*low(turn(u)),1-.05*smooth(v,.94,1)),36,16,main);
   for(const x of[-.3,0,.3])sheet((u,v)=>dome(x+(v-.5)*.13*Math.sin(PI*clamp(u,.02,.98)),1.02-u*.5,1.004),8,2,DARK,PLUM);sheet((u,v)=>polar(turn(u),mix(.8,.985,v)*low(turn(u)),1.006),36,3,ac)}
  else{sheet((u,v)=>polar(turn(u),v*low(turn(u))*.99,.9),24,9,DARK,PLUM);
   // Rippen: runder Querschnitt, vorn und hinten laufen sie zusammen
   const rib=(cx,w,c)=>sheet((u,v)=>{const f=mix(1.1,-1.42,u),b=1-.16*smooth(f,.5,1.2)-.3*smooth(-f,.5,1.5),q=v*2-1,X=cx*b+q*w*b*(1-.12*Math.cos(f*2)),up=1.012-.105*Math.abs(q)**5;return dome(X,f,up)},18,8,c);
   rib(0,.125,main);for(const s of[-1,1]){rib(s*.41,.115,main);rib(s*.75,.105,ac)}
   for(const[f,w]of[[.36,.1],[-.42,.1],[-1.05,.09]])sheet((u,v)=>dome(mix(-.72,.72,u),f+(v*2-1)*w*1,.965-.05*Math.abs(v*2-1)**4),16,4,main); // Querstege
   sheet((u,v)=>{const a=turn(u),q=v*2-1,b=(1-Math.cos(a))/2;return polar(a,low(a)*(mix(.8,.74,b)+ (1-mix(.8,.74,b))*v),1.034-.085*Math.abs(q)**4)},40,7,ac)}
  sheet((u,v)=>polar(turn(u),low(turn(u))*mix(1,.96,v),mix(.955,.86,v)),32,1,DARK,PLUM)};

/* Schuh mit Sohle, Riemen und Drehverschluss, Ursprung im Knochen */
const shoe=(M,b,s,c,A,K,at,low)=>{const m=new T.Matrix4().setPosition(at),q=curve([[-.115,.012,-.012,.012],[-.108,.024,-.029,.034],[-.09,.0305,-.032,.05],[-.066,.032,-.032,.05],[-.04,.0325,-.032,.043],[-.01,.0345,-.032,.031],[.03,.0405,-.032,.017],[.068,.0435,-.031,.008],[.1,.0385,-.029,.0],[.122,.024,-.026,-.008],[.13,.008,-.021,-.014]]),
   bend=z=>s*(-.004*smooth(z,.02,.13)+.003*gauss(z,0,.05)),mid=(z,p)=>{const[,l,h]=q(z);return p.set(bend(z),(l+h)/2,z)},D=new V3(0,0,1),U=new V3(0,1,0);
  // Fersenkappe: hinten unten dunkler, als Helligkeit in den Punkten (keine zweite Schale, die durchstechen könnte)
  const ferse=g=>{const p=g.attributes.position,v=[];for(let i=0;i<p.count;i++){const k=p.getZ(i)<-.078&&p.getY(i)<.045?.2:1;v.push(k,k,k)}g.setAttribute('color',new T.Float32BufferAttribute(v,3));return g};
  M.put(ferse(hull(mid,z=>{const[w,l,h]=q(z);return[w,(h-l)/2,(h-l)/2]},[-.115,-.112,-.106,-.098,-.086,-.078,-.07,-.05,-.028,-.004,.02,.045,.068,.088,.104,.116,.125,.13],18,U,{dir:D,cap0:1,cap1:1,bump:(t,a,x,y)=>1+.07*Math.sin(2*a)**2})),{c,f:[.32,0,.6],b},m);
  M.put(new T.BoxGeometry(.05,.014,.07).translate(s*.004,low?-.05:-.044,.028),{c:0x9aa0a4,f:[.3,.85,.9],b},m); // Pedal
  if(low){ // Turnschuh: dicke Gummisohle, hoher Schaft, Schnürung
   M.put(hull((z,p)=>p.set(bend(z),-.032,z),z=>{const w=q(z)[0]*1.07+.002;return[w,.011,.011]},[-.117,-.108,-.09,-.06,-.02,.02,.06,.095,.118,.133],14,U,{dir:D,cap0:1,cap1:1,bump:(t,a)=>1+.1*Math.sin(2*a)**2}),{c:0x9d978b,b},m);
   M.put(ferse(hull((t,p)=>p.set(0,mix(.012,.062,t),mix(-.058,-.07,t)),t=>[.038+.001*t,.0415+.003*t,.047+.001*t],[0,.3,.6,.94,1],16,FRONT)),{c,b},m);
   for(const z of[-.006,.014,.034,.054]){const[w,l,h]=q(z);M.put(pipe([[bend(z)-w*.5,h-.003,z],[bend(z),h+.0035,z-.003],[bend(z)+w*.5,h-.003,z]],.0028,4,5),{c:0x5a6066,f:PLUM,b},m)}
   return}
  M.put(hull((z,p)=>p.set(bend(z),-.031,z),z=>{const w=q(z)[0]*1.03+.001;return[w,.006,.006]},[-.114,-.107,-.09,-.06,-.02,.02,.06,.095,.118,.13],14,U,{dir:D,cap0:1,cap1:1,bump:(t,a)=>1+.1*Math.sin(2*a)**2}),{c:K,f:CARBON,b},m);
  // Riemen über dem Spann und Drehverschluss
  for(const z of[.012,.056]){const[w,l,h]=q(z),r=(h-l)/2,y=(h+l)/2,p=[];for(let i=0;i<=8;i++){const a=(i/8-.5)*2.3,n=1.035+.07*Math.sin(2*a)**2;p.push([bend(z)+Math.sin(a)*w*n,y+Math.cos(a)*r*n,z])}M.put(pipe(p,.0036,12,5),{c:A,f:MATT,b},m)}
  M.put(new T.CylinderGeometry(.0095,.0105,.006,14).rotateZ(-s*.95).translate(s*.031,.016,.012),{c:0x22262b,f:GLOSS,b},m);};

/* Hand am Griff: Handrücken, vier Finger um den Griff, Daumen innen. Kurzfingerhandschuh */
const grips=(M,{s,b,skin,A,K,at,Wr,tops,drops,slim,long,nude})=>{const e=clamp(slim,.92,1.08),tip=long?{c:K}:{c:skin,f:SKIN},back=nude?{c:skin,f:SKIN}:{c:K},m=new T.Matrix4().makeRotationY(tops?-s*1.15:-s*.05);if(drops)m.multiply(new T.Matrix4().makeRotationX(.35));m.scale(new V3(e,e,e)).setPosition(at);const inv=m.clone().invert(),w=Wr.clone().applyMatrix4(inv);
  const c=new T.CatmullRomCurve3([w.clone().lerp(new V3(0,.012,-.02),-.35),w,new V3(s*.004,.021,-.018),new V3(s*.006,.017,.018),new V3(s*.006,.006,.032)]);
  M.put(hull((t,p)=>c.getPoint(t,p),curve([[0,.027,.021,.021],[.3,.029,.0195,.02],[.55,.037,.0165,.018],[.8,.038,.014,.017],[1,.03,.008,.01]]),range(10),14,new V3(0,1,.1),{cap0:1,cap1:1}),{...back,b},m);
  for(let i=0;i<4;i++){const z=.034-i*.0185,l=[1,1.06,1,.86][i],p=[[s*.016,.016,z],[s*.0335,.008,z+.004],[s*.035,-.012*l,z+.005],[s*.021,-.027*l,z+.003],[s*.003,-.03*l,z]];const cv=new T.CatmullRomCurve3(p.map(q=>new V3(...q))),cut=(a,b_)=>range(3,a,b_).map(t=>cv.getPoint(t).toArray());
   M.put(pipe(cut(0,.42),nude?.0092:.0102,4,8),{...back,b},m);M.put(pipe(cut(.4,1),t=>.0088-.0012*t,5,8),{...tip,b},m)}
  M.put(pipe([[-s*.012,.014,-.012],[-s*.03,.006,.004],[-s*.0335,-.004,.022]],nude?.0102:.0112,5,8),{...back,b},m);M.put(pipe([[-s*.0325,-.001,.017],[-s*.033,-.008,.031],[-s*.029,-.013,.04]],.0092,4,8),{...tip,b},m);
  if(!nude)M.put(new T.TorusGeometry(.0275,.0045,6,16).scale(1.02,.8,1.6).lookAt(w.clone().normalize()).translate(w.x,w.y,w.z),{c:A,b},m)};
/* Freie Hand für Emotes: y zeigt zu den Fingern, z aus der Handfläche */
const freeHand=(s,{skin,K,A,long,nude})=>{const tip=long?{c:K}:{c:skin,f:SKIN},back=nude?{c:skin,f:SKIN}:{c:K},row=[-.026,-.009,.009,.026],palm=q=>{q.put(hull((t,p)=>p.set(0,mix(-.018,.07,t),0),curve([[0,.026,.018,.02],[.3,.031,.016,.018],[.7,.039,.0135,.016],[1,.036,.009,.011]]),range(6),14,FRONT,{cap0:1,cap1:1}),back);if(!nude)q.put(new T.TorusGeometry(.0255,.0045,6,16).rotateX(PI/2).scale(1.05,1.4,.8).translate(0,-.014,0),{c:A});return q};
  const open=palm(kit()),fist=palm(kit()),up=kit();
  row.forEach((x,i)=>{const l=[.062,.074,.07,.054][s>0?3-i:i];open.put(pipe([[x,.058,0],[x*1.12,.08,.002]],.0102,2,8),back);open.put(pipe([[x*1.1,.078,.002],[x*1.3,.078+l*.5,.004],[x*1.4,.074+l,.009]],t=>.0092-.0016*t,5,8),tip);
   fist.put(pipe([[x,.056,-.002],[x*1.02,.08,.004],[x,.082,.024]],.0108,5,8),back);fist.put(pipe([[x,.083,.022],[x,.066,.036],[x,.047,.03],[x,.045,.02]],.0096,6,8),tip)});
  open.put(pipe([[-s*.02,.01,.004],[-s*.044,.034,.01]],.0118,2,8),back);open.put(pipe([[-s*.043,.033,.01],[-s*.058,.052,.013],[-s*.064,.07,.013]],t=>.0104-.002*t,4,8),tip);
  fist.put(pipe([[-s*.026,.02,.006],[-s*.034,.044,.024],[-s*.016,.056,.044]],.0104,6,8),tip);up.put(pipe([[-s*.026,.03,.008],[-s*.05,.045,.012],[-s*.078,.047,.01],[-s*.094,.043,.006]],t=>.0122-.0025*t,7,8),tip);
  return{open:open.done(),fist:fist.done(),up:up.done()}};

/* ================= Rad ================= */
const buildBike=(b,{accent,jersey,frame,hy,k,o,J,A})=>{ // alles in den Maßen für 180 cm, fit() bringt es auf die Größe des Fahrers
  const{fit,kw,kx}=resize(k),bar={c:0x23272b,f:[.55,.2,.5]},css=h=>'#'+new T.Color(h).getHexString();
  let depth={basis:.02,flach:.026,mittel:.048,hoch:.068,scheibe:.068,drei:.05,sonne:.03,polar:.055}[o.wheel]||.048;if(o.tiefe)depth=clamp(o.tiefe,.015,.12);const ax=PI/2,X=kit(),Xl=LACQUER[o.lack]?.map&&kit(),Xb=o.band&&o.band!=='basis'&&kit(),Fr=o.lack==='gold'?0xe0ab3c:frame, // Lack und Lenkerband mit Muster brauchen eigene Stücke
   Ff={matt:[.85,0,.35],metallic:[.3,.75,1.3],gold:[.2,.95,1.5]}[o.lack]||[.24,.25,1],RUB=0x101214,CAR=0x14171a,CHR=0xc9ced1,paintF={c:Fr,f:Ff},rub={c:RUB,f:[.9,0,.3]},metall={c:0x858d92,f:[.35,.85,.9]},car={c:CAR,f:CARBON},chr={c:CHR,f:CHROME},tape={c:o.tape||0x101214,f:PLUM};
  const own=finest?.frame(o.frame,{F:paintF,carbon:car,accent,hy}); // besondere Räder aus raeder.js bringen Rahmen und Gabel selbst mit
  const wheels=[-.5,.52].map((z,front)=>{const back=!front,w=kit(),fine=finest?.wheel(o.wheel,{carbon:car}),lamp=own?.ring||fine?.ring,alu=fine?.rim||(o.wheel==='basis'?{c:0x8f9498,f:[.55,.6,.45]}:o.wheel==='flach'?{c:0xaeb4b8,f:[.38,.8,.45]}:car);
    w.put(new T.TorusGeometry(.326,.014,8,44).rotateY(ax),rub);if(o.tyre==='rennen')w.put(new T.TorusGeometry(.32,.0135,8,44).rotateY(ax),{c:0xb98a55,f:PLUM});if(o.tyre==='pannen')w.put(new T.TorusGeometry(.33,.0145,8,44).rotateY(ax),rub);
    if(o.tyre==='allround')w.put(new T.TorusGeometry(.322,.0137,6,44).rotateY(ax),{c:0x59636a,f:[.7,0,.45]});if(o.wheel==='basis')for(const i of[0,1])w.put(new T.BoxGeometry(.012,.07,.022).translate(0,.2,0).rotateX(i*PI+.6),{c:0xffa84a,f:[.3,0,.8]}); // Speichenreflektoren
    const ri=.318-depth,rm=mix(ri,.318,.62),rim=[[ri,0],[rm,.011],[.318,.012],[.318,-.012],[rm,-.011],[ri,0]].map(p=>new T.Vector2(...p));w.put(new T.LatheGeometry(rim,44).rotateZ(ax),alu);
    if(o.wheel==='scheibe'&&back)w.put(new T.LatheGeometry([[.02,.022],[.29,.012],[.29,-.012],[.02,-.022]].map(p=>new T.Vector2(...p)),44).rotateZ(ax),car);w.put(new T.CylinderGeometry(.022,.022,.07,10).rotateZ(ax),chr);
    if(fine){for(const[g,m]of fine.parts)if(!m.isMaterial)w.put(g,m)}else if(o.wheel!=='scheibe'||!back)for(let i=0;i<20;i++)w.put(new T.CylinderGeometry(.0016,.0016,ri,4,1,true).translate(0,ri/2,0).rotateZ(i%2?.09:-.09).translate(i%2?.02:-.02,0,0).rotateX(i/20*TAU),chr);
    w.put(new T.RingGeometry(.045,.075,24).rotateY(-ax).translate(-.045,0,0),{c:0x9aa0a4,f:[.4,.8,.75]});
    const q=new T.Mesh(w.done(),paintM());q.castShadow=true;const G=new T.Group();G.add(q,...(fine?finest.meshes(fine.parts):[]));if(lamp)G.add(...finest.ring(ri-.008,lamp));else if(o.glow==='an')G.add(new T.Mesh(new T.TorusGeometry(ri-.008,.0045,6,44).rotateY(ax),new T.MeshBasicMaterial({color:new T.Color(accent).lerp(new T.Color(0x7ff0ff),.35)})));G.position.set(0,AXLE*kw,z*kx);G.scale.setScalar(kw);b.add(G);return G});
  const P0=new V3(),Q0=new T.Quaternion(),paint_=(g,m,M)=>m===paintF&&Xl?Xl.put(g,{uv:1},M):X.put(g,m,M),tube=(r,m,ax_,ay,az,bx,by,bz,sx=1,sz=1,r2=r)=>{P0.set(bx-ax_,by-ay,bz-az);const l=P0.length();Q0.setFromUnitVectors(UP,P0.divideScalar(l));paint_(new T.CylinderGeometry(r2,r,l,12).translate(0,l/2,0),m,new T.Matrix4().compose(new V3(ax_,ay,az),Q0,new V3(sx,1,sz)))},put=(g,m,x=0,y=0,z=0)=>paint_(g.translate(x,y,z),m);
  // Rahmen
  const ft=o.frame,aero=ft==='aero',thin=ft==='stahl'||ft==='basis',fr={aero:1.05,stahl:.62,basis:.74,berg:.85}[ft]||1,seatY=thin?.85:ft==='berg'?.77:.8,flat=(r,d,...p)=>tube(r,paintF,...p,aero?.62:fr,aero?d:fr);
  if(own){for(const[g,m]of own.parts)if(!m.isMaterial)put(g,m);for(const q of[...finest.meshes(own.parts),...own.extras]){if(!q.userData.loose)fit(q.geometry);b.add(q)}put(new T.CylinderGeometry(.026,.026,.078,14).rotateZ(ax),car,0,.28,0)}else{
  flat(.027,1.75,0,.28,0,0,.775,.385);flat(.021,1.9,0,.28,0,0,seatY,-.17);flat(.02,1.2,0,seatY-.01,-.165,0,.87,.36);tube(.031,paintF,0,.755,.391,0,.9,.35,aero?.62:fr,aero?1.5:fr,.025);tube(.02,paintF,0,.727,.399,0,.757,.3905,1,1,.031*(aero?1.1:fr)); // Steuerrohr unten weiter, Gabelkopf konisch
  put(new T.CylinderGeometry(.027,.027,.075,14).rotateZ(ax),paintF,0,.28,0);put(ball(.023*fr,.012,.023*fr,10),car,0,seatY+.002,-.17);
  if(aero)tube(.016,car,0,seatY-.02,-.168,0,hy-.05,-.215,.7,1.9);else tube(.013,thin?chr:car,0,seatY-.02,-.168,0,hy-.05,-.215);
  const hinten=o.akzent?car:paintF;for(const s of[-1,1]){tube(.011,hinten,s*.03,.29,-.02,s*.055,.34,-.5);tube(.009,hinten,s*.015,aero?.6:seatY-.06,aero?-.115:-.155,s*.055,.34,-.5);put(pipe([[s*.02,.775,.386],[s*.047,.72,.402],[s*.055,.52,.45],[s*.055,.34,.52]],t=>.0165-.006*t,14,10),o.akzent?car:paintF)}
  if(!(o.wheel==='scheibe'||fr>1)){const oben=aero?.6:seatY-.06,vz=aero?-.115:-.155,f=.37/Math.hypot(oben-.34,vz+.5),y=.34+(oben-.34)*f,z=-.5+(vz+.5)*f,halb=.055-.04*f,w=Math.atan2(vz+.5,oben-.34); // Bremse an den Sitzstreben, knapp über dem Reifen
   const teil=(g,m,dy,dz)=>put(g.translate(0,dy,dz).rotateX(w),m,0,y,z);teil(new T.BoxGeometry(halb*2+.012,.014,.016),car,0,0);for(const s of[-1,1]){teil(new T.BoxGeometry(.008,.052,.012).translate(s*.022,0,0),{c:0x6b7278,f:[.35,.7,.9]},-.022,-.012);teil(new T.BoxGeometry(.007,.012,.028).translate(s*.019,0,0),{c:0x101214,f:PLUM},-.046,-.012)}}
  if(o.akzent){flat(.0283,1.76,0,.28,0,0,.41,.101);tube(.0285,car,0,.735,.388,0,.775,.3895)}}
  if(o.schrift){const[text,farbe]=o.schrift,map=tex(paint(512,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.font='800 italic 52px "Saira Semi Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=farbe;g.fillText(text,w/2,h/2+2,w-8)}));map.userData.own=true; // Schriftzug längs auf dem Unterrohr, auf beiden Seiten lesbar
   map.wrapS=map.wrapT=T.ClampToEdgeWrapping;for(const s of[-1,1]){const q=new T.Mesh(new T.PlaneGeometry(.4,.05),std(0xffffff,{map:s>0?map:map.clone(),transparent:true,alphaTest:.3,roughness:.4}));q.material.map.userData.own=true;q.rotation.set(0,s*ax,0);q.rotateZ(s*-.908);q.position.set(s*(.027*fr+.0025),.545,.206);b.add(q)}}
  // Sattel mit schmaler Nase
  put(hull((t,p)=>p.set(0,.012*gauss(t,1,.25)-.02*gauss(t,0,.35),mix(.125,-.13,t)),curve([[0,.012,.009,.008],[.1,.02,.013,.014],[.4,.027,.014,.018],[.7,.056,.014,.02],[.92,.071,.014,.018],[1,.058,.008,.01]]),range(14),14,UP,{cap0:1,cap1:1}),{c:0x15181b,f:[.6,0,.5]},0,hy-.066,-.225);
  // Vorbau und Rennlenker: je Seite Oberlenker, Bogen nach vorn, Unterlenker
  tube(.0155,thin?bar:car,0,.9,.35,0,.967,.455);put(new T.CylinderGeometry(.0165,.0165,.045,12).rotateZ(ax),o.band?bar:car,0,.969,.46);
  put(pipe([[-.17,.969,.462],[-.05,.969,.46],[.05,.969,.46],[.17,.969,.462]],.0125,6,10),o.band?bar:car);
  for(const s of[-1,1]){const bow=pipe([[s*.09,.969,.46],[s*.17,.969,.462],[s*.2,.969,.474],[s*.209,.968,.505],[s*.21,.958,.545],[s*.211,.925,.571],[s*.212,.885,.567],[s*.213,.853,.538],[s*.214,.842,.495],[s*.215,.84,.435]],o.band==='basis'?.0118:o.band==='gel'?.0172:.0152,34,10);if(o.band==='basis'){put(bow,bar);put(pipe([[s*.212,.868,.555],[s*.2135,.8455,.515],[s*.2145,.8405,.47],[s*.215,.84,.428]],t=>.0165+.0014*(Math.round(t*12)%2),12,10),rub)}else if(Xb)Xb.put(bow,{uv:-1});else put(bow,tape); // einfache Griffe nur am Unterlenker
   put(new T.CylinderGeometry(.0158,.0158,.006,10).rotateX(ax),{c:o.band?0x9aa0a4:accent,f:GLOSS},s*.215,.84,.433);
   put(pipe([[s*.21,.962,.515],[s*.21,.977,.55],[s*.21,.984,.585],[s*.209,1.004,.608],[s*.208,1.028,.614]],t=>.0165+.0035*gauss(t,.45,.25)+.001*gauss(t,.95,.1),12,10),rub);
   put(pipe([[s*.211,.985,.606],[s*.212,.955,.625],[s*.214,.915,.62],[s*.217,.875,.602]],t=>.0062+.0022*gauss(t,.5,.35),10,7),{c:0x3a4046,f:[.3,.6,1]})}
  // Antrieb
  put(new T.TorusGeometry(.085,.006,6,36).rotateY(ax),metall,.045,.28,0);put(new T.TorusGeometry(.066,.004,5,30).rotateY(ax),metall,.04,.28,0);for(let i=0;i<4;i++)put(new T.CylinderGeometry(.005,.008,.075,6).translate(0,.042,0).rotateX(i*ax+.4),{c:0x2a2e33,f:[.3,.6,1]},.045,.28,0);
  [.057,.049,.042,.035,.028].forEach((r,i)=>put(new T.CylinderGeometry(r,r,.0038,22).rotateZ(ax),metall,.03+i*.006,.34,-.5));
  // Kette flach: schmal zur Seite, hoch von der Seite gesehen. Schaltwerk mit zwei Röllchen
  const kette={c:0x2b3035,f:[.35,.7,.8]};tube(.004,kette,.046,.366,0,.046,.383,-.5,.5,1.7);tube(.004,kette,.047,.194,0,.048,.213,-.482,.5,1.7);
  put(pipe([[.057,.33,-.5],[.061,.29,-.508],[.057,.232,-.482]],.007,6,6),car);for(const[r,y,z]of[[.017,.283,-.507],[.019,.232,-.482]])put(new T.CylinderGeometry(r,r,.007,10).rotateZ(ax),{c:0x454b51,f:[.45,.5,.7]},.049,y,z);
  // Flaschen im Halter
  let flasche=null,flascheG=null; // Punkte der vorderen Flasche, damit sie beim Trinken aus dem Halter verschwinden kann
  if(o.flasche!=='ohne'){const th=o.flasche==='thermo',bottle=(c,cap,y,z,rot)=>{const m=new T.Matrix4().makeRotationX(rot).setPosition(0,y,z),L=(p,q)=>X.put(new T.LatheGeometry(p.map(p=>new T.Vector2(...p)),16),q,m);const n0=X.punkte;L([[0,-.088],[.033,-.088],[.0355,-.082],[.0355,.0],[.032,.008],[.032,.022],[.0355,.03],[.0355,.05],[.03,.064]],c);L([[.031,.062],[.024,.074],[.011,.08],[.011,.098],[0,.1]],cap);flasche??=[n0,X.punkte];for(const y of[-.05,.015])X.put(new T.TorusGeometry(.0365,.0035,5,18).rotateX(ax).translate(0,y,0),car,m)};
   bottle(th?{c:0xb9c2c7,f:[.28,.9,1]}:{c:accent,f:[.4,0,.5]},th?rub:{c:jersey,f:[.5,0,.5]},.5,.217,.673);if(o.flasche==='zwei'&&(!own||own.bottle))bottle({c:jersey,f:[.4,0,.5]},{c:accent,f:[.5,0,.5]},.565,-.052,-.3)}
  // Anhängsel am Rad
  if(o.deko==='tasche'){X.put(new T.CapsuleGeometry(.042,.075,6,14),{c:0x23272b},new T.Matrix4().makeRotationX(1.15).multiply(new T.Matrix4().makeScale(.8,1,1)).setPosition(0,hy-.115,-.31));tube(.006,{c:accent},-.034,hy-.09,-.33,.034,hy-.09,-.33)}
  if(o.deko==='wimpel'){tube(.004,{c:0xe8e8e4},.03,.36,-.52,.06,1.32,-.66);const q=new T.Shape();q.moveTo(0,0);q.lineTo(0,.17);q.lineTo(-.27,.085);put(new T.ShapeGeometry(q).rotateY(-ax),{c:accent},.058,1.14,-.65)}
  if(o.deko==='ente'){const y={c:0xffd12e,f:[.35,0,.45]},m=new T.Matrix4().makeScale(1.25,1.25,1.25).setPosition(0,.983,.462),d=(g,c,x,Y,z)=>X.put(g.translate(x,Y,z),c,m);d(ball(.036,.028,.045,16),y,0,.026,0);d(new T.SphereGeometry(.024,14,10),y,0,.066,.02);d(new T.ConeGeometry(.012,.026,10).rotateX(ax).scale(1.3,.6,1),{c:0xf08020},0,.062,.05);d(new T.ConeGeometry(.013,.03,8).rotateX(-.9),y,0,.042,-.045);for(const s of[-1,1])d(new T.SphereGeometry(.0038,6,5),{c:0x101010},s*.011,.074,.04)}
  const hang=(K,m)=>{const q=new T.Mesh(fit(K.done()),m);q.castShadow=true;b.add(q);return q};flascheG=hang(X,paintM()).geometry;if(Xl&&!Xl.empty)hang(Xl,std(o.lack==='carbon'?new T.Color(0xffffff).lerp(new T.Color(frame),.25):frame,{roughness:.24,metalness:.25,envMapIntensity:1,...LACQUER[o.lack]}));if(Xb)hang(Xb,std(0xffffff,{roughness:o.band==='gel'?.7:.9,...TAPE[o.band](css(o.tape||0x101214),A)}));
  let weg=null;const nimm=flasche&&(an=>{if(an===!!weg)return;const p=flascheG.attributes.position,a=p.array,[i,j]=[flasche[0]*3,flasche[1]*3];if(an){weg=a.slice(i,j);for(let n=i;n<j;n++)a[n]=weg[n%3]}else{a.set(weg,i);weg=null}p.needsUpdate=true});
  return{wheels,fit,own,nimm}};
/* Gibt alles frei, was ein Fahrer auf der Grafikkarte belegt. Trikotgrafiken, Band- und Lackmuster gehören allen und bleiben */
const drop=g=>g.traverse(q=>{if(!q.isMesh||q.material===tailM)return;q.geometry.dispose();if(q.material.map?.userData.own)q.material.map.dispose();q.material.dispose();q.skeleton?.dispose()});
return{rider,tailM,drop,AUFSTIEG}};
}

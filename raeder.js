/* Besondere Räder: Rahmen und Laufräder, die man sich verdient oder für viele Münzen kauft.
   Hier steht nur das Aussehen. Gewicht und Luftwiderstand stehen in PARTS, Preise und Bedingungen in WARES und AWARDS (index.html).

   Schnittstelle, in index.html heißt das Objekt finest:
     finest.frame(id,{F,carbon,accent,hy})  {parts:[[Geometrie,Stoff]], extras:[Object3D], ring:Material|null, bottle: Platz für die zweite Flasche, pulse: glühendes Material, beat(t): dessen Stärke, flow: wandernde Textur} oder null für die üblichen Rahmen
     finest.wheel(id,{carbon})              {parts, rim:Stoff, ring} oder null für die üblichen Laufräder
     finest.neu(id,f), finest.neuesLaufrad(id,f)   weitere Räder und Laufräder anmelden, f wie die Einträge in FRAMES und WHEELS; finest.bau: die Werkzeuge dazu
     finest.meshes(parts)                   Netze für alle Teile, deren Stoff ein eigenes Material ist
     Extras mit userData.loose wachsen nicht mit der Körpergröße mit (Lichtschein, Schleier)
     Ein Stoff ist entweder {c:Farbe, f:[Rauheit, Metall, Spiegelung]} wie in fahrer.js, dann kommt das Teil ins gemeinsame Netz, oder ein Material
     finest.ring(radius,material)                  Leuchtring samt Schein für ein Laufrad
     finest.wear(frame)                            welches Rad im Takt glüht, also das eigene
     finest.plain(id)                              nimmt dieser Rahmen Lack und Farbe an?
     finest.lit(id)                                leuchtet dieser Rahmen oder dieses Laufrad von selbst?
     finest.step(dt,v)                             Lichter weiterlaufen lassen, einmal je Bild
     finest.night(n)                               0 Tag bis 1 Nacht, stellt den Schein ein
   Maße in Metern: x zur Seite, y nach oben, z nach vorn. Tretlager bei y .28, z 0, Hinterachse z -.5, Vorderachse z .52, Radradius .34 */
self.raeder=({T,std,canvas})=>{
const V3=T.Vector3,PI=Math.PI,X=new V3(1,0,0);
const time={value:0},shine={value:.22},speed={value:.35};

/* Rohr mit ovalem Querschnitt entlang einer Kurve. pts: [x,y,z], size: je Punkt [halbe Breite, halbe Tiefe] */
const sweep=(pts,size,seg=28,R=14)=>{
 const c=new T.CatmullRomCurve3(pts.map(p=>new V3(...p)),false,'centripetal'),len=c.getLength(),pos=[],nor=[],uv=[],ix=[],n=new V3(),m=new V3(),last=size.length-1;
 const ring=(t,cap)=>{const p=c.getPoint(t),d=c.getTangent(t);n.crossVectors(d,X).normalize();const f=t*last,i=Math.min(last-1,f|0),q=f-i,w=size[i][0]+(size[i+1][0]-size[i][0])*q,h=size[i][1]+(size[i+1][1]-size[i][1])*q;
  for(let k=0;k<=R;k++){const a=k/R*2*PI,x=Math.cos(a),y=Math.sin(a),s=cap?.0001:1;pos.push(p.x+x*w*s,p.y+n.y*y*h*s,p.z+n.z*y*h*s);
   if(cap)m.copy(d).multiplyScalar(cap);else m.set(x/w,n.y*y/h,n.z*y/h).normalize();nor.push(m.x,m.y,m.z);uv.push(t*len/.4,k/R)}};
 ring(0,-1);for(let i=0;i<=seg;i++)ring(i/seg);ring(1,1);
 for(let i=0;i<seg+2;i++)for(let k=0;k<R;k++){const a=i*(R+1)+k,b=a+R+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g};

/* Licht: ein Farbverlauf aus drei Farben, der langsam weiterläuft. soft: weicher Schein um den hellen Kern */
const light=(cols,soft)=>new T.ShaderMaterial({uniforms:{t:time,s:soft?shine:{value:1},a:{value:new T.Color(cols[0])},b:{value:new T.Color(cols[1])},c:{value:new T.Color(cols[2])}},
 vertexShader:'varying vec3 N,E;varying vec2 U;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;E=-p.xyz;U=uv;gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform float t,s;uniform vec3 a,b,c;varying vec3 N,E;varying vec2 U;void main(){float f=fract(U.x*.55-t*.22)*3.;vec3 q=f<1.?mix(a,b,smoothstep(0.,1.,f)):f<2.?mix(b,c,smoothstep(1.,2.,f)):mix(c,a,smoothstep(2.,3.,f));'
  +(soft?'float d=abs(dot(normalize(N),normalize(E)));gl_FragColor=vec4(q*pow(d,3.)*s,1.);':'gl_FragColor=vec4(mix(q,vec3(1.),.22),1.);')+'\n#include <colorspace_fragment>\n}',
 ...(soft?{transparent:true,depthWrite:false,blending:T.AdditiveBlending}:{})});
const glowMesh=(geos,m)=>geos.map(g=>{const q=new T.Mesh(g,m);q.renderOrder=3;return q});
/* Lichtschein auf der Straße */
const pool=cols=>{const m=new T.ShaderMaterial({uniforms:{t:time,s:shine,a:{value:new T.Color(cols[0])},b:{value:new T.Color(cols[1])}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
  vertexShader:'varying vec2 U;void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t,s;uniform vec3 a,b;varying vec2 U;void main(){float d=max(0.,1.-length(U));gl_FragColor=vec4(mix(a,b,.5+.5*sin(U.y*3.+t*1.4))*d*d*s*.55,1.);\n#include <colorspace_fragment>\n}'});
 const q=new T.Mesh(new T.PlaneGeometry(1.7,2.9).rotateX(-PI/2),m);q.userData.loose=true;q.position.y=.002;q.renderOrder=2;return q};
/* Nordlichtschleier hinter dem Rad, wird mit dem Tempo länger und kräftiger */
const veil=cols=>{const m=new T.ShaderMaterial({uniforms:{t:time,s:shine,v:speed,a:{value:new T.Color(cols[0])},b:{value:new T.Color(cols[2])}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'uniform float t,v;varying vec2 U;void main(){U=uv;vec3 p=position;float l=uv.x;p.z*=.45+v*.75;p.x+=l*(.11*sin(l*5.-t*4.)+.05*sin(l*11.-t*7.));p.y+=l*.06*sin(l*4.-t*2.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:'uniform float t,s,v;uniform vec3 a,b;varying vec2 U;void main(){float r=.76+.24*sin(U.x*34.+sin(U.x*9.-t*2.)*4.);float k=smoothstep(0.,.3,U.x)*pow(1.-U.x,1.3)*smoothstep(0.,.16,U.y)*pow(1.-U.y,1.5)*r;gl_FragColor=vec4(mix(a,b,U.y)*k*(.25+.75*v)*(.35+.65*s),1.);\n#include <colorspace_fragment>\n}'});
 const g=new T.PlaneGeometry(1,.5,36,4);g.translate(.5,.25,0);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,0,p.getY(i)+.38,-.62-p.getX(i)*1.7);const q=new T.Mesh(g,m);q.userData.loose=true;q.renderOrder=4;q.frustumCulled=false;return q};

/* Bilder für die Oberflächen, erst beim ersten Gebrauch gemalt und danach behalten */
const kept={},map=(id,w,h,f,color=true)=>kept[id]??=(()=>{const t=new T.CanvasTexture(canvas(w,h,g=>f(g,w,h)));t.wrapS=t.wrapT=T.RepeatWrapping;if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t})();
const dice=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const pixels=(g,w,h,f)=>{const d=g.createImageData(w,h);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const c=f(x/w,y/h);d.data[i]=c[0];d.data[i+1]=c[1];d.data[i+2]=c[2];d.data[i+3]=255}g.putImageData(d,0,0)};
const cells=(n,seed)=>{const r=dice(seed),P=Array.from({length:n},()=>[r(),r()]);return(x,y)=>{let a=9,b=9;for(const p of P){let u=Math.abs(p[0]-x),v=Math.abs(p[1]-y);if(u>.5)u=1-u;if(v>.5)v=1-v;const d=Math.hypot(u,v*.8);if(d<a){b=a;a=d}else if(d<b)b=d}return b-a}}; // Abstand zur nächsten Zellgrenze, kachelbar
const wave=(x,y)=>[x+.02*Math.sin(y*2*PI*3)+.012*Math.sin(x*2*PI*5),y+.03*Math.sin(x*2*PI*2)];
const lavaGlow=()=>map('lava',192,192,(g,w,h)=>{const c=cells(13,77);pixels(g,w,h,(x,y)=>{const d=c(...wave(x,y)),k=Math.max(0,1-d/.034),q=k*k;return[255*Math.min(1,q*1.5),190*q*q,70*q**4]})});
const rock=()=>map('fels',192,192,(g,w,h)=>{const c=cells(13,77),r=dice(5);pixels(g,w,h,(x,y)=>{const d=Math.min(1,c(...wave(x,y))/.12),v=24+30*d+r()*12;return[v,v*.94,v*.92]})});
const deepGlow=()=>map('tiefsee',256,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const r=dice(31);
 for(const y of[0,.5])for(let i=0;i<16;i++){const x=(i+.5)/16*w,q=y*h+h*.055*Math.sin(i/16*4*PI),s=i%4?2.6:5;for(const e of[0,h]){const z=g.createRadialGradient(x,q+e,0,x,q+e,s*2.1);z.addColorStop(0,'#e9fffb');z.addColorStop(.35,i%4?'#27e0d0':'#5fb4ff');z.addColorStop(1,'#0000');g.fillStyle=z;g.fillRect(x-14,q+e-14,28,28)}}
 for(let i=0;i<110;i++){g.fillStyle=['#1fae9f','#2d6fd0','#7a4fe0'][i%3];g.beginPath();g.arc(r()*w,r()*h,.5+r()*1.1,0,7);g.fill()}});
const wood=()=>map('holz',512,128,(g,w,h)=>{g.fillStyle='#9a4f24';g.fillRect(0,0,w,h);const r=dice(12);for(let i=0;i<150;i++){const y=r()*h,a=1+(r()*3|0),k=1+(r()*3|0);g.strokeStyle=['rgba(60,24,8,.34)','rgba(214,132,70,.28)','rgba(110,48,18,.4)'][i%3];g.lineWidth=.6+r()*2.2;g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,y+a*1.6*Math.sin(x/w*2*PI*k+i));g.stroke()}
 g.fillStyle='rgba(247,214,160,.95)';g.fillRect(0,h*.235,w,3);g.fillRect(0,h*.735,w,3)}); // helle Adern wie im Bootsdeck
const ice=()=>map('eis',192,192,(g,w,h)=>{const c=cells(15,9);pixels(g,w,h,(x,y)=>{const d=c(...wave(x,y)),k=Math.max(0,1-d/.022),m=Math.min(1,d/.25);return[176+79*k-26*m,222+33*k-12*m,255]})});

const ball=(x,y,z,a,b=a,c=a)=>new T.SphereGeometry(1,a<.006?8:16,a<.006?6:12).scale(a,b,c).translate(x,y,z),TAU=2*PI;
const candy=()=>map('zucker',128,128,(g,w,h)=>pixels(g,w,h,(x,y)=>{const f=(x*2+y)%1,e=Math.min(1,Math.max(0,(.25-Math.abs(f-.5))*30+.5)),t=f>.06&&f<.11;return t?[216,32,47]:[252-36*e,250-218*e,246-199*e]}));
const cane=()=>map('bambus',256,64,(g,w,h)=>{const r=dice(3),n=Array.from({length:h},()=>r()*14);pixels(g,w,h,(x,y)=>{const u=x*3%1,k=Math.exp(-(((u-.5)/.022)**2)),l=Math.exp(-(((u-.56)/.03)**2)),v=n[y*h|0]+10*Math.sin(x*TAU+y*9)*.6;return[212-v-88*k+20*l,176-v-86*k+20*l,98-v-56*k+18*l]})});
const haze=(x,y)=>.5+.22*Math.sin(x*TAU*2+2*Math.sin(y*TAU))+.16*Math.sin(y*TAU*2+3*Math.sin(x*TAU)+1)+.12*Math.sin((x*3+y*2)*TAU); // weiche, kachelbare Wolken
const nebula=()=>map('nebel',128,128,(g,w,h)=>pixels(g,w,h,(x,y)=>{const v=haze(x,y),q=v*v;return[24+120*q,12+38*q,52+130*v]}));
const starMap=()=>map('sterne',256,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const r=dice(17);for(let i=0;i<190;i++){const x=6+r()*(w-12),y=6+r()*(h-12),s=i%14?.4+r()*.9:2.6,c=['#ffffff','#bcd4ff','#ffd9f4'][i%3];if(i%14){g.fillStyle=c;g.beginPath();g.arc(x,y,s,0,7);g.fill();continue}
 const z=g.createRadialGradient(x,y,0,x,y,s*2);z.addColorStop(0,'#fff');z.addColorStop(.35,c);z.addColorStop(1,'#0000');g.fillStyle=z;g.fillRect(x-6,y-6,12,12);g.strokeStyle=c;g.lineWidth=.8;g.beginPath();g.moveTo(x-5.5,y);g.lineTo(x+5.5,y);g.moveTo(x,y-5.5);g.lineTo(x,y+5.5);g.stroke()}});
const scales=()=>map('schuppen',256,128,(g,w,h)=>{const n=12,m=8,a=w/n,b=h/m;g.fillStyle='#0f3d26';g.fillRect(0,0,w,h);for(let i=n+1;i>=-1;i--)for(let j=-1;j<=m;j++){const x=i*a,y=(j+(i&1?.5:0)+.5)*b,z=g.createRadialGradient(x+a*.1,y,1,x+a*.35,y,a*1.05);z.addColorStop(0,'#2f9a5c');z.addColorStop(.62,'#1f7a48');z.addColorStop(.86,'#8fd06a');z.addColorStop(1,'#0c3320');g.fillStyle=z;g.beginPath();g.ellipse(x+a*.3,y,a*.95,b*.56,0,0,7);g.fill()}});
const cloud=()=>map('wolken',128,128,(g,w,h)=>pixels(g,w,h,(x,y)=>{const v=haze(x,y);return[22+44*v,28+52*v,44+72*v]}));
const bolts=()=>map('blitze',256,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineJoin='round';const r=dice(41),bolt=(y0,amp,wd)=>{const p=[];for(let i=0;i<=16;i++)p.push([i/16*w,y0+(i%16?(r()-.5)*amp:0)]);for(const[c,l]of[['rgba(70,120,255,.35)',wd*4],['rgba(130,190,255,.8)',wd*1.9],['#ffffff',wd*.8]]){g.strokeStyle=c;g.lineWidth=l;g.beginPath();p.forEach(q=>g.lineTo(...q));g.stroke()}
 for(let i=2;i<15;i+=4){let[x,y]=p[i];g.strokeStyle='rgba(120,170,255,.75)';g.lineWidth=wd*.7;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++)g.lineTo(x+=5+r()*7,y+=(r()-.5)*20);g.stroke()}};bolt(h*.02+4,10,2);bolt(h*.5,30,2.2)});
const rainbow=()=>map('prisma',256,4,(g,w,h)=>{const z=g.createLinearGradient(0,0,w,0);for(let i=0;i<=12;i++)z.addColorStop(i/12,`hsl(${i*30} 92% 60%)`);g.fillStyle=z;g.fillRect(0,0,w,h)});
const coral=()=>map('koralle',160,160,(g,w,h)=>{const c=cells(60,23);pixels(g,w,h,(x,y)=>{const d=Math.min(1,c(x,y)/.07),v=haze(x,y);return[205+45*d,74+58*d+26*v,84+44*d+34*v]})});
/* Durchsichtig in der Mitte, hell am Rand */
const rim=cols=>new T.ShaderMaterial({transparent:true,uniforms:{t:time,a:{value:new T.Color(cols[0])},b:{value:new T.Color(cols[1])}},
 vertexShader:'varying vec3 N,E;varying vec2 U;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;E=-p.xyz;U=uv;gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform float t;uniform vec3 a,b;varying vec3 N,E;varying vec2 U;void main(){float d=1.-abs(dot(normalize(N),normalize(E))),w=.5+.5*sin(U.x*5.-t*1.8);gl_FragColor=vec4(mix(b,a,d),.2+.14*w+.7*d*d);\n#include <colorspace_fragment>\n}'});

const NORD=['#24ff9c','#19c8ff','#b04dff'],SEA=['#29f0d6','#3b8cff','#7b5cff'],FIRE=['#ff5a14','#ffb02e','#ff2f0a'],FROST=['#bdf1ff','#6fd0ff','#e6fbff'],COSMOS=['#8a4dff','#ff5fc8','#4d7bff'],STORM=['#4d8dff','#d6e8ff','#2f5cff'],GHOST=['#7dffcf','#d8fff0','#58d0ff'];
/* Leuchtring am Laufrad: Kern und Schein */
const hoop=(r,d,n)=>{const g=new T.TorusGeometry(r,d,n,64).rotateY(PI/2),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)/.55);return g}; // der Farbverlauf geht genau einmal herum, ohne Naht
const ring=(r,m)=>[new T.Mesh(hoop(r,.0052,8),m),...(m.halo?glowMesh([hoop(r,.022,10)],m.halo):[])];
const lamp=cols=>{const m=light(cols);m.halo=light(cols,true);return m};

const FRAMES={
 /* Falke: Zeitfahrrad ohne Sitzrohr, ein Bogen trägt den Sattel. Nimmt Farbe und Lack des Fahrers an */
 falke:({F,carbon,accent,hy})=>{const A={c:accent,f:[.3,0,.6]},down=[[0,.815,.372],[0,.61,.2],[0,.42,.065],[0,.285,-.015]],dz=[[.02,.05],[.022,.052],[.024,.054],[.028,.05]];
  const parts=[[sweep(down,dz,36,18),F],[sweep([[0,.85,.368],[0,.815,.2],[0,.79,.0],[0,.81,-.13],[0,hy-.05,-.225]],[[.021,.045],[.018,.036],[.017,.032],[.016,.034],[.0125,.026]],40,16),F],
   [sweep([[0,.91,.35],[0,.75,.392]],[[.022,.036],[.022,.042]],8,16),F]];
  for(const s of[-1,1])parts.push([sweep([[s*.012,.3,.01],[s*.034,.3,-.12],[s*.046,.315,-.3],[s*.055,.34,-.5]],[[.014,.045],[.011,.04],[.009,.03],[.009,.016]],24),F],
   [sweep([[s*.02,.775,.388],[s*.05,.7,.41],[s*.054,.52,.465],[s*.055,.34,.52]],[[.013,.03],[.011,.032],[.009,.028],[.007,.014]],24),F],
   [sweep(down.slice(0,3).map(([,y,z],i)=>[s*(dz[i][0]+.0004),y+.012,z-.012]),[[.0015,.006],[.0015,.013],[.0015,.004]],20,8),A],
   [sweep([[s*.0176,.806,.13],[s*.0172,.792,.02],[s*.0166,.803,-.1]],[[.0015,.003],[.0015,.009],[.0015,.003]],14,8),A]);
  return{parts}},
 /* Bootsbauer: gebogene Leisten aus lackiertem Holz mit Beschlägen aus Messing */
 holz:({hy})=>{const W=std(0xffffff,{map:wood(),roughness:.22,metalness:0,envMapIntensity:1}),M={c:0xd9a441,f:[.22,.95,1.3]},parts=[],knob=(x,y,z,a,b,c,r=0)=>parts.push([new T.SphereGeometry(1,18,12).scale(a,b,c).rotateX(r).translate(x,y,z),M]);
  for(const s of[-1,1])parts.push([sweep([[s*.012,.865,.362],[s*.02,.862,.17],[s*.026,.79,-.06],[s*.034,.63,-.29],[s*.055,.34,-.5]],[[.0105,.017],[.0105,.016],[.01,.015],[.009,.013],[.009,.011]],40),W],
   [sweep([[s*.018,.285,-.01],[s*.036,.292,-.16],[s*.05,.31,-.33],[s*.055,.34,-.5]],[[.012,.018],[.0095,.014],[.009,.012],[.009,.011]],24),W],
   [sweep([[s*.02,.775,.388],[s*.05,.71,.405],[s*.055,.5,.455],[s*.055,.34,.52]],[[.012,.013],[.011,.013],[.009,.011],[.007,.008]],24),M]),knob(s*.055,.34,-.5,.012,.02,.024),knob(s*.055,.345,.518,.01,.016,.016);
  parts.push([sweep([[0,.78,.38],[0,.6,.215],[0,.42,.075],[0,.285,.0]],[[.019,.021],[.021,.023],[.022,.024],[.022,.024]],32,16),W],[sweep([[0,.28,0],[0,.55,-.09],[0,.82,-.18]],[[.018,.02],[.016,.018],[.015,.016]],24),W],[sweep([[0,.8,-.172],[0,hy-.05,-.217]],[[.0125,.0125],[.0125,.0125]],6),M],
   [sweep([[0,.915,.346],[0,.745,.394]],[[.021,.022],[.022,.023]],8,16),M]);knob(0,.28,0,.036,.036,.036);knob(0,.8,-.172,.03,.017,.024,-.3);
  return{parts,bottle:true}},
 /* Glutkern: erstarrter Basalt, in den Rissen glüht es */
 glut:({hy})=>{const L=std(0xffffff,{map:rock(),roughness:.62,metalness:.15,envMapIntensity:.7,emissive:0xffffff,emissiveMap:lavaGlow(),emissiveIntensity:2});return{parts:solid(hy,1.12).map(g=>[g,L]),pulse:L,ring:lamp(FIRE),extras:[pool(FIRE)]}},
 /* Tiefsee: ein geschwungener Rücken vom Lenker bis zur Hinterachse, mit Leuchtpunkten wie bei Fischen der Tiefsee */
 tiefsee:({hy})=>{const L=std(0x0c2c44,{roughness:.2,metalness:.55,envMapIntensity:1.2,emissive:0xffffff,emissiveMap:deepGlow(),emissiveIntensity:1.6}),parts=[[sweep([[0,.86,.366],[0,.875,.2],[0,.81,.0],[0,.735,-.165]],[[.02,.034],[.018,.026],[.019,.028],[.023,.034]],36,16),L],
   [sweep([[0,.79,.38],[0,.63,.19],[0,.44,.05],[0,.28,0]],[[.02,.036],[.023,.043],[.024,.044],[.025,.036]],36,16),L],[sweep([[0,.28,0],[0,.45,-.075],[0,.7,-.155],[0,hy-.05,-.22]],[[.02,.03],[.015,.022],[.016,.022],[.012,.018]],32),L],[sweep([[0,.91,.35],[0,.75,.392]],[[.022,.034],[.022,.036]],8,16),L]];
  for(const s of[-1,1])parts.push([sweep([[s*.014,.755,-.14],[s*.031,.68,-.28],[s*.045,.53,-.41],[s*.055,.34,-.5]],[[.012,.024],[.0095,.018],[.0085,.014],[.0085,.012]],28),L],[sweep([[s*.016,.285,-.01],[s*.036,.268,-.16],[s*.05,.29,-.34],[s*.055,.34,-.5]],[[.012,.024],[.01,.019],[.009,.015],[.0085,.012]],24),L],
   [sweep([[s*.02,.775,.388],[s*.052,.71,.4],[s*.057,.52,.44],[s*.055,.34,.52]],[[.013,.024],[.0115,.024],[.0095,.019],[.007,.012]],24),L]);
  return{parts,pulse:L,ring:lamp(SEA),extras:[pool(SEA)]}},
 /* Gletscher: Rohre wie aus Eis, innen läuft ein Lichtfaden */
 gletscher:({hy})=>{const I=std(0xffffff,{map:ice(),transparent:true,opacity:.66,roughness:.07,metalness:.05,envMapIntensity:1.8,emissive:0x2f9fd6,emissiveIntensity:.22}),C=light(FROST),parts=[],tubes=[[[[0,.79,.38],[0,.54,.19],[0,.28,0]],[[.021,.026],[.022,.027],[.024,.028]]],[[[0,.87,.36],[0,.83,.1],[0,.765,-.155]],[[.017,.02],[.015,.017],[.015,.017]]],[[[0,.28,0],[0,.5,-.07],[0,.77,-.158]],[[.018,.02],[.016,.018],[.015,.017]]]];
  for(const s of[-1,1])tubes.push([[[s*.018,.8,-.02],[s*.026,.69,-.17],[s*.042,.51,-.34],[s*.055,.34,-.5]],[[.0075,.01],[.0085,.012],[.008,.012],[.008,.011]]],[[[s*.018,.285,-.01],[s*.042,.3,-.2],[s*.055,.34,-.5]],[[.01,.015],[.009,.014],[.008,.011]]],[[[s*.02,.775,.388],[s*.052,.7,.41],[s*.055,.5,.46],[s*.055,.34,.52]],[[.013,.017],[.011,.018],[.009,.015],[.007,.01]]]);
  for(const[p,z]of tubes)parts.push([sweep(p,z,26,16),I],[sweep(p,z.map(()=>[.0028,.0028]),20,6),C]);
  parts.push([sweep([[0,.915,.346],[0,.745,.394]],[[.021,.024],[.022,.026]],8,16),I],[sweep([[0,.75,-.152],[0,hy-.05,-.217]],[[.0115,.0115],[.0115,.0115]],6),{c:0xdfeaf0,f:[.2,.85,1.2]}]);return{parts,bottle:true}},
 /* Zuckerstange: runde Rohre mit rot-weißer Spirale */
 zucker:({hy})=>{const Z=std(0xffffff,{map:candy(),roughness:.16,envMapIntensity:1.1}),R={c:0xd8202f,f:[.16,.05,1]},parts=round(hy,1.12).map(g=>[g,Z]);for(const[y,z]of[[.28,0],[.79,-.17]])parts.push([ball(0,y,z,.034),R]);parts.push([sweep([[0,.915,.346],[0,.745,.394]],[[.0245,.0245],[.0255,.0255]],8,16),R]);return{parts,bottle:true}},
 /* Bambus: Halme mit Knoten, an den Ecken mit Hanf umwickelt */
 bambus:({hy})=>{const B=std(0xffffff,{map:cane(),roughness:.42,envMapIntensity:.8}),H={c:0x5a4028,f:[.95,0,.3]},parts=round(hy,1.05).map(g=>[g,B]),wrap=(x,y,z,a,b,c,r)=>parts.push([new T.SphereGeometry(1,16,12).scale(a,b,c).rotateX(r).translate(x,y,z),H]);
  wrap(0,.28,0,.034,.038,.046,0);wrap(0,.785,-.165,.026,.05,.036,.3);wrap(0,.86,.355,.028,.034,.05,-.2);wrap(0,.77,.38,.029,.036,.045,.5);for(const s of[-1,1]){wrap(s*.055,.34,-.495,.013,.022,.034,0);wrap(s*.055,.345,.518,.012,.022,.02,0);wrap(s*.022,.76,.39,.018,.03,.022,0)}return{parts,bottle:true}},
 /* Neonnacht: ein offener Rahmen aus Leuchtröhren in Pink und Türkis */
 neon:({hy})=>{const K={c:0x14101c,f:[.3,.5,.9]},P=lamp(['#ff2fa0','#ff5fd0','#ff2f6a']),C=lamp(['#18e6ff','#3fa0ff','#18ffd8']),parts=[],halo=[[],[]],tube=(i,p,r=.0085)=>{parts.push([sweep(p,p.map(()=>[r,r]),30,10),i?C:P]);halo[i].push(sweep(p,p.map(()=>[r+.02,r+.02]),24,10))};
  for(const s of[-1,1]){tube(0,[[s*.014,.86,.36],[s*.017,.815,.1],[s*.017,.77,-.17]]);tube(1,[[s*.016,.775,.375],[s*.02,.54,.19],[s*.021,.31,.01]]);tube(0,[[s*.018,.31,-.012],[s*.036,.3,-.18],[s*.055,.34,-.48]],.007);tube(1,[[s*.016,.76,-.175],[s*.034,.62,-.27],[s*.055,.355,-.485]],.007);tube(1,[[s*.024,.755,.392],[s*.052,.69,.41],[s*.055,.5,.46],[s*.055,.365,.51]],.0075)}
  parts.push([sweep([[0,.28,0],[0,.5,-.08],[0,.79,-.175],[0,hy-.05,-.22]],[[.021,.024],[.014,.019],[.015,.02],[.0115,.0145]],30,14),K],[sweep([[0,.91,.35],[0,.745,.394]],[[.024,.034],[.026,.036]],8,16),K],[ball(0,.285,0,.034),K]);for(const s of[-1,1])parts.push([ball(s*.055,.34,-.5,.014,.024,.026),K],[ball(s*.055,.345,.518,.011,.02,.018),K]);
  return{parts,ring:C,extras:[...glowMesh([join(halo[0])],P.halo),...glowMesh([join(halo[1])],C.halo),pool(['#ff2fa0','#18e6ff'])]}},
 /* Milchstraße: violetter Nebel mit funkelnden Sternen */
 sterne:({hy})=>{const L=std(0xffffff,{map:nebula(),roughness:.24,metalness:.35,envMapIntensity:1,emissive:0xffffff,emissiveMap:starMap(),emissiveIntensity:1.5});return{parts:solid(hy,1.06).map(g=>[g,L]),pulse:L,beat:t=>1.5+.45*Math.sin(t*2.3)+.35*Math.sin(t*7.1),ring:lamp(COSMOS),extras:[pool(COSMOS)]}},
 /* Drache: Schuppen, Zacken auf dem Rücken und ein Kopf unter dem Lenker */
 drache:({hy})=>{const S=std(0xffffff,{map:scales(),roughness:.34,metalness:.35,envMapIntensity:1}),G={c:0xe0a93a,f:[.28,.9,1.2]},D={c:0x1f7a48,f:[.4,.2,.8]},parts=solid(hy,1.1).map(g=>[g,S]),spike=(y,z,h,r)=>parts.push([new T.ConeGeometry(1,1,12).scale(.0075,h,.017).translate(0,h/2,0).rotateX(r).translate(0,y,z),G]);
  for(let i=0;i<7;i++){const t=i/6;spike(.878-.11*t,.29-.37*t,.034-.008*Math.abs(t-.4),-.55)}
  parts.push([sweep([[0,.845,.385],[0,.85,.43],[0,.825,.485],[0,.805,.52]],[[.027,.032],[.034,.034],[.026,.022],[.015,.011]],20,16),S],[sweep([[0,.822,.42],[0,.795,.47],[0,.785,.505]],[[.022,.014],[.019,.009],[.01,.006]],14,12),D]);
  for(const s of[-1,1])parts.push([sweep([[s*.02,.872,.425],[s*.034,.9,.395],[s*.04,.91,.355]],[[.0075,.0075],[.0055,.0055],[.001,.001]],14,8),G],[ball(s*.027,.858,.452,.0075),{c:0xffd23a,f:[.15,0,1]}],[ball(s*.0325,.859,.455,.0028,.0062,.0028),{c:0x120a08,f:[.2,0,.8]}],[ball(s*.009,.818,.513,.0035),{c:0x0d2a1a}],[sweep([[s*.031,.835,.44],[s*.05,.82,.42],[s*.06,.83,.39]],[[.004,.013],[.003,.011],[.001,.002]],12,8),D]);
  return{parts}},
 /* Dampfross: Kupferrohre mit Muffen, Kessel, Zahnrädern und Druckanzeige */
 dampf:({hy})=>{const C={c:0xb8683c,f:[.3,.9,1.1]},M={c:0xd2a24a,f:[.24,.95,1.3]},I={c:0x3a3632,f:[.5,.7,.7]},parts=round(hy,1).map(g=>[g,C]),along=(a,b,l,r)=>{const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A).normalize(),q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),d);for(const t of l){const p=A.clone().lerp(B,t);parts.push([new T.CylinderGeometry(r,r,.016,16).applyQuaternion(q).translate(p.x,p.y,p.z),M])}};
  along([0,.78,.38],[0,.28,0],[.06,.3,.55,.9],.0275);along([0,.87,.36],[0,.79,-.17],[.12,.5,.93],.0235);along([0,.28,0],[0,.79,-.17],[.13,.5,.92],.023);for(const s of[-1,1]){along([s*.055,.52,.45],[s*.055,.34,.52],[.1,.8],.0145);along([s*.02,.74,-.165],[s*.055,.34,-.5],[.25,.75],.0125)}
  const kz=.05,ky=.68;parts.push([new T.CapsuleGeometry(.04,.15,8,20).rotateX(PI/2-.12).translate(0,ky,kz),C]);for(const d of[-.07,0,.07])parts.push([new T.TorusGeometry(.0405,.0045,8,26).rotateX(-.12).translate(0,ky+d*.12,kz+d),M]);for(const s of[-1,1])for(let i=0;i<5;i++)parts.push([ball(s*.0395,ky+(i-2)*.0042,kz+(i-2)*.035,.0042),M]);
  parts.push([sweep([[0,.715,.0],[0,.75,-.01],[0,.775,.02],[0,.8,.03]],[[.008,.008],[.008,.008],[.008,.008],[.008,.008]],16,10),M],[sweep([[0,.69,.14],[0,.675,.2],[0,.64,.25],[0,.6,.24]],[[.009,.009],[.009,.009],[.009,.009],[.009,.009]],16,10),M]);
  const cog=(y,z,r,n,x)=>{parts.push([new T.TorusGeometry(r*.8,r*.16,8,30).rotateY(PI/2).scale(.7,1,1).translate(x,y,z),M],[new T.CylinderGeometry(r*.24,r*.24,.014,14).rotateZ(PI/2).translate(x,y,z),I]);for(let i=0;i<n;i++)parts.push([new T.BoxGeometry(.008,r*.24,TAU*r/n*.5).translate(0,r*1.02,0).rotateX(i/n*TAU).translate(x,y,z),M]);for(let i=0;i<4;i++)parts.push([new T.CylinderGeometry(r*.07,r*.09,r*.7,8).translate(0,r*.42,0).rotateX(i*PI/2+.3).translate(x,y,z),M])};
  for(const s of[-1,1]){cog(.525,.005,.05,14,s*.034);cog(.47,.078,.032,9,s*.034)}
  parts.push([new T.CylinderGeometry(.026,.026,.014,24).rotateX(.95).translate(0,1.0,.43),M],[new T.CylinderGeometry(.022,.022,.0155,24).rotateX(.95).translate(0,1.0005,.4295),{c:0xf5ecd6,f:[.4,0,.6]}],[new T.BoxGeometry(.003,.002,.017).translate(.004,.0085,-.004).rotateX(.95).translate(0,1.0005,.4295),{c:0xb02318}]);
  return{parts}},
 /* Gewitter: dunkle Wolken, durch den Rahmen zucken Blitze */
 gewitter:({hy})=>{const L=std(0xffffff,{map:cloud(),roughness:.45,metalness:.3,envMapIntensity:.9,emissive:0xffffff,emissiveMap:bolts(),emissiveIntensity:1.4});return{parts:solid(hy,1.04).map(g=>[g,L]),pulse:L,beat:t=>{const q=Math.floor(t*1.6),n=Math.abs(Math.sin(q*91.7)*437.5)%1,f=t*1.6-q;return .9+(n>.35?3.4*Math.exp(-f*7)*(.6+.4*Math.sin(f*70)):0)},ring:lamp(STORM),extras:[pool(STORM)]}},
 /* Prisma: verchromt, die Farben des Regenbogens laufen durch den Rahmen */
 prisma:({hy})=>{const t=rainbow(),L=std(0xffffff,{map:t,roughness:.13,metalness:.8,envMapIntensity:1.7,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.24});return{parts:solid(hy,.98).map(g=>[g,L]),flow:t}},
 /* Korallenriff: gewachsene Äste, dazwischen Perlen */
 koralle:({hy})=>{const K=std(0xffffff,{map:coral(),roughness:.7,envMapIntensity:.7}),P={c:0xf6efe6,f:[.14,.25,1.3]},r=dice(8),parts=[],arc=(p,z,n=0)=>{parts.push([sweep(p,z,32,14),K]);const c=new T.CatmullRomCurve3(p.map(p=>new V3(...p)),false,'centripetal');for(let i=0;i<n;i++){const t=.1+.8*(i+r()*.6)/n,q=c.getPoint(t),d=c.getTangent(t),u=i%2?1:-1,h=.026+r()*.02,ny=-d.z*u,nz=d.y*u,e=[q.x+(r()-.5)*.012,q.y+ny*(h+.012)+d.y*.015,q.z+nz*(h+.012)+d.z*.015];
    parts.push([sweep([[q.x,q.y,q.z],[q.x,q.y+ny*h*.7,q.z+nz*h*.7],e],[[.008,.008],[.0062,.0062],[.0052,.0052]],8,8),K],i%3?[ball(...e,.0072),K]:[ball(...e,.0098),P])}};
  arc([[0,.86,.362],[0,.885,.19],[0,.82,0],[0,.76,-.165]],[[.02,.024],[.016,.018],[.017,.02],[.021,.026]],7);arc([[0,.785,.38],[0,.6,.2],[0,.44,.05],[0,.28,0]],[[.02,.026],[.022,.028],[.023,.03],[.025,.03]],7);arc([[0,.28,0],[0,.47,-.06],[0,.72,-.155],[0,hy-.05,-.22]],[[.02,.024],[.015,.018],[.016,.019],[.012,.014]],3);arc([[0,.91,.35],[0,.75,.392]],[[.023,.027],[.024,.029]]);
  for(const s of[-1,1]){arc([[s*.012,.77,-.14],[s*.03,.69,-.27],[s*.045,.53,-.4],[s*.055,.34,-.5]],[[.011,.015],[.009,.013],[.0085,.012],[.0085,.012]]);arc([[s*.016,.285,-.01],[s*.036,.275,-.16],[s*.05,.3,-.34],[s*.055,.34,-.5]],[[.011,.016],[.0095,.014],[.009,.013],[.0085,.012]]);arc([[s*.02,.775,.388],[s*.052,.71,.4],[s*.057,.52,.445],[s*.055,.34,.52]],[[.013,.018],[.011,.017],[.0095,.014],[.007,.01]]);parts.push([ball(s*.055,.34,-.5,.013,.02,.02),P],[ball(s*.055,.345,.518,.011,.016,.016),P])}
  return{parts}},
 /* Geisterrad: nur die Umrisse schimmern, dahinter weht ein blasser Schleier */
 geist:({hy})=>{const W=rim(['#b8ffe0','#58e0b4']);return{parts:solid(hy,1.04).map(g=>[g,W]),ring:lamp(GHOST),extras:[pool(GHOST),veil(GHOST)]}},
 /* Nordlicht: mattschwarz, Lichtadern in den Farben des Polarlichts und ein Schleier hinter dem Rad */
 nordlicht:({hy})=>{const D={c:0x0b0e13,f:[.42,.45,.9]},N=lamp(NORD),line=[],halo=[];
  for(const s of[-1,1]){const on=(pts,w,h=.0034)=>{const p=pts.map(([x,y,z],i)=>[s*(x+w[i]),y,z]);line.push(sweep(p,p.map(()=>[.0026,h]),30,8));halo.push(sweep(p,p.map(()=>[.017,.021]),24,10))};
   on([[0,.85,.35],[0,.8,.1],[0,.735,-.15]],[.019,.0165,.0165]);on([[0,.775,.365],[0,.6,.2],[0,.42,.065],[0,.31,-.005],[.02,.305,-.1],[.03,.315,-.3],[.046,.34,-.48]],[.0205,.0225,.0245,.0265,.014,.0125,.01]);
   on([[0,.33,-.05],[0,.47,-.138],[0,.62,-.19],[0,.8,-.207]],[.0185,.0165,.0165,.014]);on([[.05,.7,.41],[.054,.52,.465],[.055,.37,.51]],[.0112,.0095,.008])}
  return{parts:[...solid(hy,1).map(g=>[g,D]),...line.map(g=>[g,N])],ring:N,extras:[...glowMesh([join(halo)],N.halo),pool(NORD),veil(NORD)]}}};
/* Klassische Form aus runden Rohren */
function round(hy,f){const g=(p,z,...q)=>sweep(p,z.map(a=>[a*f,a*f]),...q),o=[g([[0,.78,.38],[0,.53,.19],[0,.28,0]],[.021,.022,.023],30,16),g([[0,.87,.36],[0,.83,.095],[0,.79,-.17]],[.018,.0175,.0175],26,16),g([[0,.28,0],[0,.53,-.083],[0,.79,-.17]],[.019,.018,.0175],26,16),g([[0,.78,-.167],[0,hy-.05,-.217]],[.0125,.0125],6),g([[0,.91,.348],[0,.75,.392]],[.022,.023],8,16)];
 for(const s of[-1,1])o.push(g([[s*.014,.75,-.16],[s*.034,.57,-.31],[s*.055,.34,-.5]],[.0095,.0095,.0085],22),g([[s*.018,.285,-.01],[s*.04,.3,-.2],[s*.055,.34,-.5]],[.012,.0105,.009],22),g([[s*.02,.775,.386],[s*.05,.7,.408],[s*.055,.5,.455],[s*.055,.34,.52]],[.0135,.0125,.011,.008],26));return o}
/* Gemeinsame Grundform von Glutkern, Nordlicht und anderen: tiefes Unterrohr, das Sitzrohr folgt dem Hinterrad */
function solid(hy,f){const g=(p,z,...q)=>sweep(p,z.map(([a,b])=>[a*f,b*f]),...q),o=[g([[0,.86,.362],[0,.8,.1],[0,.725,-.185]],[[.019,.03],[.0165,.024],[.0165,.024]],30,16),g([[0,.8,.376],[0,.6,.2],[0,.42,.065],[0,.285,-.01]],[[.02,.044],[.0225,.046],[.0245,.047],[.027,.042]],36,18),
  g([[0,.28,0],[0,.37,-.1],[0,.5,-.145],[0,.64,-.195],[0,.8,-.207],[0,hy-.05,-.222]],[[.022,.03],[.018,.026],[.0165,.026],[.0165,.027],[.014,.025],[.0115,.022]],44,16),g([[0,.91,.35],[0,.75,.392]],[[.021,.034],[.022,.038]],8,16)];
 for(const s of[-1,1])o.push(g([[s*.012,.635,-.19],[s*.031,.575,-.29],[s*.046,.46,-.4],[s*.055,.34,-.5]],[[.009,.015],[.0085,.015],[.0075,.014],[.008,.013]],24),g([[s*.016,.295,0],[s*.034,.3,-.14],[s*.046,.315,-.32],[s*.055,.34,-.5]],[[.012,.03],[.0095,.025],[.0085,.02],[.0085,.013]],24),
  g([[s*.02,.775,.388],[s*.05,.7,.41],[s*.054,.52,.465],[s*.055,.34,.52]],[[.013,.026],[.011,.027],[.009,.023],[.007,.012]],24));return o}
function join(l){const pos=[],nor=[],uv=[],ix=[];for(const g of l){const n=pos.length/3;for(const[a,k]of[[pos,'position'],[nor,'normal'],[uv,'uv']])for(const v of g.attributes[k].array)a.push(v);for(const i of g.index.array)ix.push(i+n);g.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}

const spin=(n,f)=>Array.from({length:n},(_,i)=>f(i).rotateX(i/n*2*PI));
const WHEELS={
 /* Dreizack: drei breite Speichen aus Carbon */
 drei:({carbon})=>({parts:spin(3,()=>sweep([[0,.012,0],[0,.11,.006],[0,.2,.004],[0,.274,0]],[[.017,.034],[.0125,.026],[.0105,.029],[.0095,.06]],20,16)).map(g=>[g,carbon])}),
 /* Sonnenrad: vergoldet, gerade und geschwungene Strahlen im Wechsel */
 sonne:()=>{const G={c:0xe8ae3a,f:[.2,.95,1.5]};return{rim:G,parts:[...spin(16,i=>i%2?sweep([[0,.03,0],[0,.12,.016],[0,.2,-.014],[0,.292,0]],[[.005,.009],[.0045,.008],[.004,.006],[.003,.003]],22,8):sweep([[0,.03,0],[0,.292,0]],[[.0055,.013],[.003,.0025]],8,8)).map(g=>[g,G]),[new T.SphereGeometry(1,24,14).scale(.026,.052,.052),G]]}},
 /* Polarstern: ein heller Stern mit acht Zacken in einem Leuchtring */
 polar:()=>{const M=std(0xeaf4fb,{roughness:.22,metalness:.6,envMapIntensity:1.4,emissive:0x5fc4ff,emissiveIntensity:.35,side:T.DoubleSide}),v=[],n=16,P=i=>{const a=i/n*2*PI,r=i%2?.062:i%4?.17:.262;return[0,Math.cos(a)*r,Math.sin(a)*r]};
  for(let i=0;i<n;i++)for(const s of[-1,1])v.push([s*.024,0,0],...(s>0?[P(i),P(i+1)]:[P(i+1),P(i)]));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length*2),2));g.setIndex(v.map((_,i)=>i));g.computeVertexNormals();
  return{parts:[[g,M]],ring:lamp(['#8fe9ff','#ffffff','#5a9bff'])}}};
let pulsing=null,beat=null,flow=null;const glow=t=>1.75+.55*Math.sin(t*1.7)+.2*Math.sin(t*4.3);
const meshes=parts=>{const by=new Map();for(const[g,m]of parts)if(m.isMaterial)by.has(m)?by.get(m).push(g):by.set(m,[g]);return[...by].map(([m,l])=>{const q=new T.Mesh(join(l),m);q.castShadow=!m.isShaderMaterial;return q})};
return{meshes,bau:{sweep,solid,round,join}, // zum Bauen weiterer Räder zur Laufzeit, siehe crew.js
 neu:(id,f)=>{FRAMES[id]=f},neuesLaufrad:(id,f)=>{WHEELS[id]=f},
 frame(id,o){if(!Object.hasOwn(FRAMES,id))return null;const f=FRAMES[id](o);return{extras:[],ring:null,...f}},
 wheel:(id,o)=>Object.hasOwn(WHEELS,id)?WHEELS[id](o):null,ring,
 lit:id=>['glut','tiefsee','nordlicht','polar','neon','sterne','gewitter','geist'].includes(id),
 plain:id=>id==='falke'||!Object.hasOwn(FRAMES,id),
 wear(f){pulsing=f?.pulse||null;beat=f?.beat||glow;flow=f?.flow||null}, // nur das eigene Rad pulsiert
 step(dt,v){time.value=(time.value+dt)%600;const q=Math.min(1,Math.max(.35,v/11));speed.value+=(q-speed.value)*Math.min(1,dt*1.5);if(pulsing)pulsing.emissiveIntensity=beat(time.value);if(flow)flow.offset.x=-time.value*.3%1},
 night(n){shine.value=.22+.78*n}}};

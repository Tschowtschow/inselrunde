/* Kulisse für Shop und Garage: ein Radladen und eine Werkstatt statt der Insel.
   Der Raum steht still. Er wird deshalb nur einmal gezeichnet, als Bild auf der Grafikkarte behalten und danach nur noch hinter den Fahrer gelegt. Neu gezeichnet wird er bei anderer Fenstergröße,
   beim Wechsel zwischen Shop und Garage und wenn ein leuchtendes Rad das Licht ausmacht. Bewegen kann sich nur, was auf der Drehscheibe steht. Deko im Raum kostet also beim Anschauen nichts.

   self.radladen({T,R,std,bikes})  bikes(shop): bis zu drei Räder (Object3D) für die Wand, werden je Seite einmal gebaut
     buehne          Szene mit Drehscheibe, hier kommt der Fahrer hinein. Der Ursprung ist die Mitte der Scheibe
     env             kleine Spiegelwelt, auch für die Produktfotos
     zeige(shop,dunkel)       welcher Raum
     groesse(w,h,fw,fh)       Fenster und davon freie Fläche links oben, in CSS-Bildpunkten
     zeichne()                ein Bild
     halte(o)        merkt sich die Shader von o. Sonst wirft three.js sie mit dem letzten Fahrer weg und übersetzt sie beim nächsten Teil neu, das ist der teuerste Schritt beim Anprobieren
     vor(fahrer)     vorbereiten, damit das erste Öffnen nicht stockt
     andereRaeder()  nach einem Kauf: Räder an der Wand neu aussuchen
     neu()           nach dem Verlust der Grafikkarte: alles neu malen */
self.radladen=({T,R,std,bikes})=>{
const PI=Math.PI,ZU=-.1,WAND=-2.7,HOCH=4.4; // Boden unter der Scheibe, Rückwand, Raumhöhe

/* ================= Bausteine ================= */
const bild=(w,h,f)=>{const male=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c},t=new T.CanvasTexture(male());t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return self.ressourcen.fluechtig(t,male)};
const wurf=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const stoffe={},stoff=(c,o={})=>stoffe[c+JSON.stringify(o)]??=std(c,{roughness:.8,...o});
const netz=(g,m,x=0,y=0,z=0)=>{const q=new T.Mesh(g,typeof m==='string'?stoff(m):m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;return q};
const kiste=(w,h,t,m,x,y,z)=>netz(new T.BoxGeometry(w,h,t),m,x,y,z);
const rohr=(r,l,m,x,y,z,quer=false)=>{const q=netz(new T.CylinderGeometry(r,r,l,20),m,x,y,z);if(quer)q.rotation.z=PI/2;return q};
const leucht=c=>new T.MeshBasicMaterial({color:c});
/* Laufrad, flach an der Wand oder auf dem Boden angelehnt */
const laufrad=(x,y,z,c='#23272b',r=.34)=>{const g=new T.Group();g.add(netz(new T.TorusGeometry(r,.014,10,56),'#191c1f'),netz(new T.TorusGeometry(r-.022,.011,8,56),stoff(c,{metalness:.5,roughness:.35})));
 const n=netz(new T.CylinderGeometry(.02,.02,.09,14),stoff('#9aa3a8',{metalness:.8,roughness:.3}));n.rotation.x=PI/2;g.add(n);for(let i=0;i<20;i++){const s=netz(new T.CylinderGeometry(.0016,.0016,r-.03,4),stoff('#c9d0d3',{metalness:.7,roughness:.3}));s.position.set(Math.cos(i*PI/10)*r/2,Math.sin(i*PI/10)*r/2,0);s.rotation.z=i*PI/10+PI/2;g.add(s)}g.position.set(x,y,z);return g};
const helm=(c,x,y,z)=>{const g=new T.Group(),k=netz(new T.SphereGeometry(.13,24,14,0,2*PI,0,PI*.52),stoff(c,{roughness:.35}));k.scale.set(.85,.95,1.15);g.add(k);for(const s of[-1,0,1]){const l=kiste(.022,.03,.2,'#16191b',s*.045,.106-Math.abs(s)*.012,.02);l.rotation.x=.1;g.add(l)}g.position.set(x,y,z);return g};
const flasche=(c,x,y,z)=>{const g=new T.Group();g.add(netz(new T.CylinderGeometry(.036,.036,.15,18),c,0,.075),netz(new T.CylinderGeometry(.024,.036,.03,18),'#23272b',0,.165),netz(new T.CylinderGeometry(.011,.014,.03,12),'#f4f2ec',0,.193));g.position.set(x,y,z);return g};
const pflanze=(x,y,z,k=1)=>{const g=new T.Group(),r=wurf(9);g.add(netz(new T.CylinderGeometry(.15,.11,.26,20),'#c9653f',0,.13));for(let i=0;i<16;i++){const b=netz(new T.SphereGeometry(.1,10,8),i%3?'#3f7d4f':'#5c9a5b');b.scale.set(.45,2.2,.18);const a=i*2.4,n=.35+r()*.55;b.position.set(Math.cos(a)*n*.24,.42+r()*.26,Math.sin(a)*n*.24);b.rotation.set(Math.sin(a)*n,-a,-Math.cos(a)*n,'YXZ');g.add(b)}g.position.set(x,y,z);g.scale.setScalar(k);return g};
const lampe=(x,y,z,c)=>{const g=new T.Group(),s=netz(new T.CylinderGeometry(.05,.24,.2,28,1,true),stoff(c,{side:T.DoubleSide,roughness:.5}));g.add(s,netz(new T.CylinderGeometry(.006,.006,HOCH-y,6),'#23272b',0,(HOCH-y)/2),netz(new T.SphereGeometry(.07,16,12),leucht('#ffe9bd'),0,-.05));g.position.set(x,y,z);for(const q of g.children)q.castShadow=false;return g};
/* Silhouetten an der Lochwand: Schraubenschlüssel, Hammer, Zange, Kettenpeitsche */
const werkzeug=(x,y,z)=>{const g=new T.Group(),M=stoff('#b9c2c6',{metalness:.75,roughness:.35});
 for(let i=0;i<5;i++){const l=.2+i*.035,s=kiste(.022,l,.012,M,i*.095,-l/2,0),k=netz(new T.TorusGeometry(.021,.009,8,18,PI*1.5),M,i*.095,.012,0);k.rotation.z=-PI*.25;g.add(s,k)}
 g.add(kiste(.03,.32,.03,'#c98a4b',.62,-.16,0),kiste(.15,.06,.05,'#4a5358',.62,.01,0));for(const e of[-1,1]){const a=kiste(.022,.22,.02,'#d1402e',.82+e*.035,-.16,0);a.rotation.z=e*.16;g.add(a);const b=kiste(.02,.09,.02,M,.82-e*.012,-.01,0);b.rotation.z=-e*.2;g.add(b)}
 g.position.set(x,y,z);return g};

/* ================= Räume ================= */
const boden=(shop)=>bild(1024,1024,(g,w,h)=>{const r=wurf(shop?21:5);if(shop){for(let i=0;i<12;i++){const x=i*w/12;for(let y=-r()*400;y<h;){const l=300+r()*260,v=r();g.fillStyle=`hsl(${27+v*6} ${36+v*10}% ${45+v*11}%)`;g.fillRect(x,y,w/12,l);g.strokeStyle='#5a341a2e';g.lineWidth=1.5;for(let k=0;k<7;k++){const a=x+r()*w/12;g.beginPath();g.moveTo(a,y);g.bezierCurveTo(a+8*(r()-.5),y+l*.3,a+8*(r()-.5),y+l*.7,a,y+l);g.stroke()}g.fillStyle='#4a2a1688';g.fillRect(x,y+l-2,w/12,2);y+=l}g.fillStyle='#4a2a1699';g.fillRect(x,0,2,h)}}
 else{g.fillStyle='#a7a49c';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const s=1+r()*4;g.fillStyle=i%2?'#ffffff12':'#3a3f4212';g.fillRect(r()*w,r()*h,s,s)}g.strokeStyle='#6f6d6766';g.lineWidth=4;g.strokeRect(0,0,w,h)}});
const schild=(text,grund,farbe,w=1024,h=230)=>bild(w,h,(g)=>{g.fillStyle=grund;g.fillRect(0,0,w,h);g.strokeStyle=farbe;g.lineWidth=6;g.strokeRect(16,16,w-32,h-32);g.fillStyle=farbe;g.textAlign='center';g.textBaseline='middle';g.font='700 '+h*.6+'px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(text,w/2,h*.54,w-90)});
const strasse=()=>bild(512,512,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#8fcbe8');l.addColorStop(.62,'#e6f3ee');g.fillStyle=l;g.fillRect(0,0,w,h);g.fillStyle='#6fae7c';g.beginPath();g.moveTo(0,330);g.quadraticCurveTo(150,230,300,320);g.quadraticCurveTo(420,250,w,310);g.lineTo(w,h);g.lineTo(0,h);g.fill();g.fillStyle='#e9d9b8';g.fillRect(0,400,w,h);g.fillStyle='#7c8488';g.fillRect(0,430,w,50)});
const plakat=(a,b,c)=>bild(300,420,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle='#fff6e6';g.beginPath();g.arc(205,120,46,0,7);g.fill();g.fillStyle=b;g.beginPath();g.moveTo(0,300);g.lineTo(110,150);g.lineTo(190,250);g.lineTo(240,195);g.lineTo(w,280);g.lineTo(w,h);g.lineTo(0,h);g.fill();g.strokeStyle=c;g.lineWidth=16;g.beginPath();g.moveTo(40,h);g.bezierCurveTo(230,360,60,320,180,262);g.stroke()});

const huelle=(g,shop)=>{const f=boden(shop);f.repeat.set(5,3);const b=netz(new T.PlaneGeometry(14,8.4),std('#ffffff',{map:f,roughness:shop?.55:.85}),0,ZU,WAND+4.2);b.rotation.x=-PI/2;g.add(b);
 const oben=stoff(shop?'#f0dfbf':'#d9d5ca'),unten=stoff(shop?'#1f6f78':'#6d8a94');g.add(kiste(14,HOCH,.1,oben,0,ZU+HOCH/2,WAND-.05),kiste(14,1.08,.03,unten,0,ZU+.54,WAND+.015),kiste(14,.06,.06,shop?'#c98a4b':'#4d646d',0,ZU+1.1,WAND+.03),kiste(14,.12,.05,shop?'#155058':'#4d646d',0,ZU+.06,WAND+.03));
 if(shop)for(let x=-6.8;x<7;x+=.34)g.add(kiste(.012,.96,.006,'#155058',x,ZU+.58,WAND+.033));
 for(const s of[-1,1])g.add(kiste(.1,HOCH,8.4,oben,s*6.2,ZU+HOCH/2,WAND+4.2))};

const laden=()=>{const g=new T.Group();huelle(g,true);const holz='#b97a45',dunkel='#8a5630';
 // Schild mit Leuchten darüber
 g.add(kiste(2.5,.56,.06,'#10303a',0,3.02,WAND+.04));const s=netz(new T.PlaneGeometry(2.44,.5),std('#ffffff',{map:schild('RADLADEN','#10303a','#ffd9a0',1120,230)}),0,3.02,WAND+.075);g.add(s);
 // Regal rechts: Helme, Flaschen, Kartons
 const R_=[1.42,2.5];for(const x of R_)g.add(kiste(.05,1.75,.36,dunkel,x,ZU+.875,WAND+.24));for(const y of[.12,.56,1.0,1.44,1.74])g.add(kiste(1.1,.035,.36,holz,1.96,ZU+y,WAND+.24));
 ['#f0b92c','#d1402e','#f4f2ec'].forEach((c,i)=>g.add(helm(c,1.63+i*.33,ZU+1.03,WAND+.26)));['#245fa8','#15805f','#23272b'].forEach((c,i)=>g.add(helm(c,1.63+i*.33,ZU+1.47,WAND+.26)));
 for(let i=0;i<8;i++)g.add(flasche(['#d1402e','#f4f2ec','#7fc4b8','#f0b92c'][i%4],1.53+i*.122,ZU+.58,WAND+.3));
 [['#d9b27c',.3,.2],['#e07b39',.26,.24],['#7fc4b8',.3,.17]].forEach(([c,w,h],i)=>g.add(kiste(w,h,.26,c,1.63+i*.33,ZU+.14+h/2,WAND+.24)));g.add(kiste(.34,.13,.24,'#d9b27c',1.72,ZU+1.82,WAND+.24));
 // Werkbank links mit Lochwand
 g.add(kiste(1.5,.07,.55,holz,-2.05,ZU+.86,WAND+.32));for(const x of[-2.7,-1.4])g.add(kiste(.08,.83,.45,dunkel,x,ZU+.415,WAND+.32));g.add(kiste(1.24,.04,.42,dunkel,-2.05,ZU+.25,WAND+.32));
 g.add(kiste(.42,.24,.3,'#d1402e',-2.3,ZU+.39,WAND+.32),kiste(.36,.18,.3,'#e8b23c',-1.8,ZU+.36,WAND+.32),kiste(.36,.05,.02,'#8f2416',-2.3,ZU+.43,WAND+.48));
 g.add(kiste(1.34,.66,.03,'#d8b98b',-2.05,ZU+1.42,WAND+.05),werkzeug(-2.55,ZU+1.62,WAND+.09));
 g.add(rohr(.05,.16,'#4a5358',-1.55,ZU+.97,WAND+.4),kiste(.2,.07,.1,'#4a5358',-1.55,ZU+1.07,WAND+.4),flasche('#15805f',-2.45,ZU+.895,WAND+.35),rohr(.045,.1,'#f4f2ec',-2.2,ZU+.945,WAND+.36));
 // Theke mit Kasse, nur auf breiten Bildschirmen zu sehen
 g.add(kiste(1.7,1,.6,'#1f6f78',4.1,ZU+.5,WAND+.9),kiste(1.84,.06,.72,holz,4.1,ZU+1.03,WAND+.9),kiste(.36,.2,.3,'#23272b',4.3,ZU+1.16,WAND+.9),pflanze(3.5,ZU+1.06,WAND+.9,.8));const kasse=kiste(.32,.22,.02,'#8fd3df',4.3,ZU+1.36,WAND+.85);kasse.rotation.x=-.35;g.add(kasse);
 // Schaufenster
 g.add(kiste(2.3,1.9,.05,dunkel,-4.5,ZU+1.95,WAND+.02),netz(new T.PlaneGeometry(2.14,1.74),new T.MeshBasicMaterial({map:strasse(),color:'#e8e8e8'}),-4.5,ZU+1.95,WAND+.05),kiste(.05,1.74,.03,dunkel,-4.5,ZU+1.95,WAND+.06),pflanze(-3.6,ZU,WAND+.5,1.5));
 for(const x of[-4.9,-4.1])g.add(laufrad(x,ZU+.36,WAND+.25,'#d1402e'));
 g.add(laufrad(4.0,ZU+2.3,WAND+.06,'#f0b92c'),laufrad(4.8,ZU+2.3,WAND+.06,'#245fa8'),laufrad(3.2,ZU+2.3,WAND+.06));
 for(const x of[-1.7,1.7])g.add(lampe(x,2.95,-1.2,'#1f6f78'));for(const x of[-4.3,4.3])g.add(lampe(x,2.95,-1.2,'#1f6f78'));return g};

const werkstatt=()=>{const g=new T.Group();huelle(g,false);const holz='#a9793f';
 // Rolltor
 g.add(kiste(2.5,.12,.12,'#4d646d',0,ZU+2.72,WAND+.07));for(let i=0;i<14;i++)g.add(kiste(2.36,.17,.05,i%2?'#e3e0d6':'#d3d0c5',0,ZU+.1+i*.187,WAND+.05));for(const x of[-1.22,1.22])g.add(kiste(.1,2.7,.1,'#4d646d',x,ZU+1.35,WAND+.06));g.add(kiste(.34,.04,.05,'#23272b',0,ZU+.45,WAND+.1));
 // Werkbank und Lochwand links
 g.add(kiste(1.7,.07,.6,holz,-2.35,ZU+.88,WAND+.34));for(const x of[-3.1,-1.6])g.add(kiste(.09,.85,.5,'#6f4d26',x,ZU+.425,WAND+.34));g.add(kiste(1.5,.74,.03,'#c7b48f',-2.25,ZU+1.52,WAND+.04),werkzeug(-2.75,ZU+1.75,WAND+.08));
 g.add(kiste(.44,.26,.3,'#d1402e',-2.05,ZU+.32,WAND+.34),kiste(1.4,.04,.45,'#6f4d26',-2.35,ZU+.17,WAND+.34),kiste(.24,.2,.16,'#23272b',-1.85,ZU+1.02,WAND+.3),rohr(.045,.1,'#f4f2ec',-2.3,ZU+.965,WAND+.4));
 // rechts Reifen, Plakat, Pumpe
 for(let i=0;i<4;i++){const r=netz(new T.TorusGeometry(.32,.024,10,40),i%2?'#23272b':'#3a3f42',2.0,ZU+.03+i*.05,WAND+.55);r.rotation.x=PI/2;g.add(r)}
 g.add(netz(new T.PlaneGeometry(.62,.87),std('#ffffff',{map:plakat('#f2a65a','#1f6f78','#fff6e6')}),1.95,ZU+1.85,WAND+.02),kiste(.24,.04,.12,'#23272b',1.55,ZU+.02,WAND+.4),rohr(.025,.55,'#e8b23c',1.55,ZU+.3,WAND+.4),rohr(.014,.26,'#23272b',1.55,ZU+.62,WAND+.4,true));
 g.add(kiste(.9,1.5,.4,'#6d8a94',3.4,ZU+.75,WAND+.25),kiste(.02,1.4,.01,'#4d646d',3.4,ZU+.75,WAND+.456),laufrad(4.6,ZU+.37,WAND+.2,'#d1402e'),laufrad(-4.1,ZU+.37,WAND+.2),laufrad(-4.4,ZU+2,WAND+.06,'#f0b92c'),pflanze(5.3,ZU,WAND+.5,1.4),netz(new T.PlaneGeometry(.62,.87),std('#ffffff',{map:plakat('#7fc4b8','#245fa8','#f0b92c')}),4.6,ZU+1.9,WAND+.02));
 for(const x of[-1.7,1.7,-4.3,4.3])g.add(lampe(x,2.95,-1.2,'#d1402e'));return g};

/* Drehscheibe, gehört zum festen Bild: Sie ist rund, beim Drehen ändert sich nichts */
const scheibe=()=>{const g=new T.Group();g.add(netz(new T.CylinderGeometry(1.01,1.05,-ZU-.004,72),stoff('#10303a',{roughness:.4}),0,ZU/2-.002),netz(new T.CylinderGeometry(.95,.95,.006,72),stoff('#2b4c55',{roughness:.65}),0,-.004));
 const r=netz(new T.TorusGeometry(.98,.012,8,96),stoff('#ffd9a0',{metalness:.4,roughness:.3}),0,-.001);r.rotation.x=PI/2;g.add(r);return g};

/* ================= Festes Bild ================= */
const K=new T.PerspectiveCamera(50,1,.3,30),raum=new T.Scene(),sonne=new T.DirectionalLight(0xfff0d8,2.1),himmel=new T.HemisphereLight(0xfff8ec,0xb08a5c,1.25);sonne.position.set(-3,5.5,5);sonne.target.position.set(0,.6,-1.5);sonne.castShadow=true;sonne.shadow.mapSize.set(2048,2048);Object.assign(sonne.shadow.camera,{left:-7,right:7,top:4.5,bottom:-4.5,near:.5,far:16});sonne.shadow.normalBias=.02;sonne.shadow.radius=5;raum.add(sonne,sonne.target,himmel,scheibe());
const raeume={},wand={};
const an=shop=>{const k=shop?'laden':'werkstatt';if(!raeume[k])raum.add(raeume[k]=shop?laden():werkstatt());
 if(!wand[k]){const g=wand[k]=new T.Group();bikes(shop).forEach((b,i)=>{const x=shop?[-1.5,1.5,0][i]:[-2.35,2.4,0][i],y=shop?[1.86,1.86,3.5][i]:[1.98,2.3,0][i];b.rotation.y=PI/2*(i%2?-1:1);b.position.set(x,ZU+y,WAND+.2);b.traverse(q=>{if(q.isMesh){q.castShadow=!q.material.transparent;q.receiveShadow=true}});g.add(b,kiste(.05,.05,.2,'#23272b',x,ZU+y+.74,WAND+.1))});raum.add(g)}
 for(const o of[raeume,wand])for(const q in o)o[q].visible=q===k};

/* ================= Bühne ================= */
/* Zwei Richtungslichter und ein Himmelslicht wie im Fotostudio der Waren, so teilen sich beide dieselben Shader */
const buehne=new T.Scene(),licht=new T.DirectionalLight(0xfff0d8,2.4),kante=new T.DirectionalLight(0xbfe0ff,1.2),rund=new T.HemisphereLight(0xfffaf0,0xc9a878,1.35);licht.position.set(-3,5.5,5);kante.position.set(4,3,-3);buehne.add(licht,kante,rund);
const hinten=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{b:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D b;void main(){gl_FragColor=vec4(texture2D(b,u).rgb,1.);}'}));hinten.frustumCulled=false;hinten.renderOrder=-10;buehne.add(hinten);
/* Weicher Schatten unter dem Rad statt einer Schattenkarte, dreht sich mit */
const schatten=new T.Mesh(new T.PlaneGeometry(.95,2.1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,color:0x06161b,map:null,alphaMap:bild(128,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';for(const[x,y,a,b,v]of[[64,128,60,122,150],[64,64,20,40,150],[64,192,20,40,150]]){g.save();g.translate(x,y);g.scale(a,b);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgb(${v},${v},${v})`);q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}})}));
schatten.rotation.order='YXZ';schatten.rotation.x=-PI/2;schatten.position.y=.001;schatten.renderOrder=-5;buehne.add(schatten);

let env=null;const spiegeln=()=>{const s=new T.Scene(),M=(c,k=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}),b=new T.Mesh(new T.BoxGeometry(12,5,12),[M('#b9a98c'),M('#b9a98c'),M('#efe6d4',1.3),M('#8d6a45',.7),M('#b7b3a4'),M('#9db4b8')]);b.position.y=1.5;s.add(b);
  for(const[x,z]of[[-3,2],[3,2],[0,-3]]){const l=new T.Mesh(new T.PlaneGeometry(2.6,1),M('#fff3dc',9));l.position.set(x,3.8,z);l.rotation.x=PI/2;s.add(l)}
  const p=new T.PMREMGenerator(R);env?.dispose();env=p.fromScene(s,.02);p.dispose();for(const o of[b,...s.children])o.geometry.dispose();buehne.environment=raum.environment=env.texture};spiegeln();

let shop=true,dunkel=false,alt=true,W=1,H=1,frei=[1,1];const gross=new T.Vector2();
const backen=()=>{an(shop);const q=dunkel?.13:1;sonne.intensity=2.1*q;himmel.intensity=1.25*q;R.shadowMap.needsUpdate=true;R.render(raum,K);
 R.getDrawingBufferSize(gross);const t=hinten.material.uniforms.b;if(t.value?.image.width!==gross.x||t.value.image.height!==gross.y){t.value?.dispose();t.value=new T.FramebufferTexture(gross.x,gross.y);t.value.minFilter=t.value.magFilter=T.LinearFilter}
 R.copyFramebufferToTexture(new T.Vector2(),t.value);alt=false};
const gehalten=new WeakSet(),halte=o=>o.traverse(q=>{if(!q.isMesh)return;const p=R.properties.get(q.material).currentProgram;if(p&&!gehalten.has(p)){gehalten.add(p);p.usedTimes++}});

return{buehne,halte,get env(){return env.texture},
 zeige(s,d){if(s===shop&&d===dunkel)return;shop=s;dunkel=d;alt=true;const q=d?.22:1;licht.intensity=2.4*q;kante.intensity=d?.5:1.2;rund.intensity=1.35*q},
 groesse(w,h,fw,fh){W=w;H=h;frei=[fw,fh];K.aspect=w/h;const d=2.3*h/(2*Math.tan(25*PI/180)*Math.min(fw,fh))+.5;K.position.set(0,1.35,d);K.lookAt(0,.93,0);K.setViewOffset(w,h,(w-fw)/2,(h-fh)/2-fh*.07,w,h);K.updateProjectionMatrix();alt=true},
 zeichne(fahrer){const e=R.toneMappingExposure;R.toneMappingExposure=.95;schatten.rotation.y=fahrer.rotation.y;
  const w=Math.min(W,frei[0]+24),h=Math.min(H,frei[1]+24);R.setScissor(0,H-h,w,h);R.setScissorTest(true); // hinter dem Fenster mit den Waren sieht man nichts, dort wird auch nichts gezeichnet
  try{if(alt)backen();R.render(buehne,K)}finally{R.setScissorTest(false);R.toneMappingExposure=e}},
 andereRaeder(){for(const k in wand){wand[k].traverse(q=>{if(q.isMesh)q.geometry.dispose()});raum.remove(wand[k]);delete wand[k]}alt=true},
 /* Auf der Startseite schon im Hintergrund: Raum aufbauen, dann die Shader übersetzen lassen, wo der Browser es kann nebenher */
 vor(fahrer){if(raeume.laden)return;an(true);setTimeout(()=>{R.compileAsync(raum,K).then(()=>halte(raum)).catch(()=>{});R.compileAsync(fahrer,K,buehne).catch(()=>{})},600)},
 neu(){spiegeln();sonne.shadow.map?.dispose();sonne.shadow.map=null;hinten.material.uniforms.b.value?.dispose();hinten.material.uniforms.b.value=null;alt=true}}};

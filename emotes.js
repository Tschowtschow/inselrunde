/* Emotes: was es gibt, wie man es freischaltet und wie es aussieht.

   self.emoteList   [Name im Code, Name in der App, Ware] in der Reihenfolge der Knöpfe. Ohne Ware gehört das Emote allen,
                    sonst steht es als 'emote:…' in WARES und im Shop: {price, level} zum Kaufen oder {how, goal, value, unit} zum Verdienen.
   self.emotes(api) Haltungen (EMOTES), Antworten der Mitfahrer (REPLY) und Gegenstände in der Hand (props). Bewegt wird der Fahrer in rider() (act).
   Gegenstände entstehen erst, wenn jemand das Emote zum ersten Mal zeigt. */
self.emoteList=[
 ['winken','Winken'],['daumen','Daumen hoch'], // liegen am Lenker auf dem Steuerkreuz, deshalb von Anfang an dabei
 ['jubeln','Jubeln',{how:'Gewinne deinen ersten Ortsschildsprint',goal:1,value:z=>z.sprints}],
 ['herz','Herz',{price:150}],
 ['applaus','Applaus',{price:200}],
 ['salut','Salutieren',{how:'Mache insgesamt 10 Fahrten',goal:10,value:z=>z.n,unit:'Fahrten'}],
 ['posen','Freihändig',{price:300}],
 ['kuss','Kusshand',{price:350,level:2}],
 ['muskeln','Muskeln',{how:'Klettere insgesamt 2.500 Höhenmeter',goal:2500,value:z=>z.up,unit:'Höhenmeter'}],
 ['handy','Handy',{price:500,level:2}],
 ['facepalm','Facepalm',{price:500,level:3}],
 ['gaehnen','Gähnen',{price:700,level:4}],
 ['banane','Banane',{how:'Fahre 40 km am Stück',goal:40,value:z=>z.far/1000,unit:'km'}],
 ['gitarre','Luftgitarre',{price:1200,level:6}],
 ['roboter','Roboter',{price:2000,level:9}],
 ['konfetti','Konfetti',{how:'Fahre insgesamt 1.000 km',goal:1000,value:z=>z.d/1000,unit:'km'}],
 ['pokal','Pokal',{how:'Gewinne in der Karriere eine Rundfahrt',goal:1,value:(z,own)=>+Object.hasOwn(own,'muster:gelb')}],
 ['schultern','Schulterzucken',{price:250}],
 ['eis','Eis',{price:450,level:2}],
 ['blasen','Seifenblasen',{price:800,level:4}],
 ['trommel','Trommel',{price:1500,level:7}],
 ['jonglieren','Jonglieren',{price:2500,level:10}],
 ['ballons','Luftballons',{how:'Mache insgesamt 25 Fahrten',goal:25,value:z=>z.n,unit:'Fahrten'}],
 ['flasche','Trinkflasche',{how:'Leiste insgesamt 5.000 Kilojoule Arbeit',goal:5000,value:z=>z.kj,unit:'kJ'}],
 ['schlafen','Nickerchen',{how:'Fahre 2 Stunden am Stück',goal:2,value:z=>z.long/3600,unit:'Stunden'}],
 ['fernglas','Fernglas',{how:'Sammle 25 Entdeckungen im Album',goal:25,value:z=>z.album,unit:'Entdeckungen'}],
 ['trompete','Trompete',{how:'Gewinne 10 Ortsschildsprints',goal:10,value:z=>z.sprints,unit:'Sprintsiege'}],
 ['pfeife','Trillerpfeife',{how:'Schlage Trainer Jochen am Ende der Kampagne'}]];

self.emotes=({T,PI,clamp,mix,smooth,std,tex,paint})=>{
/* ================= Gegenstände =================
   props: liegen in der Hand, in deren Achsen: y zu den Fingern, z aus der Handfläche. fx (bei den Haltungen): bewegt sich frei am Rad. make baut, step(o,t,w,Hände,Kopf) bewegt */
let phoneM=null; // Handy: Hülle und leuchtender Bildschirm, für alle Fahrer gemeinsam
const phone=()=>{phoneM??=[std(0x1d2126,{roughness:.35}),new T.MeshBasicMaterial({map:tex(paint(96,200,(g,w,h)=>{g.fillStyle='#eef6f7';g.fillRect(0,0,w,h);g.fillStyle='#1c8c96';g.fillRect(0,0,w,34);[[8,48,58,22,'#fff'],[30,78,58,34,'#ffb4a3'],[8,120,64,22,'#fff'],[38,150,50,22,'#ffb4a3']].forEach(([x,y,a,b,c])=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,a,b,8);g.fill()})}))}),std(0x8fa3ad,{roughness:.2,metalness:.6})];
 const G=new T.Group(),add=(geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);G.add(q);return q};add(new T.BoxGeometry(.078,.16,.01),phoneM[0],0,0,0).castShadow=true;add(new T.PlaneGeometry(.07,.15),phoneM[1],0,0,.0056);
 for(const y of[.058,.034])add(new T.CylinderGeometry(.009,.009,.004,14).rotateX(PI/2),phoneM[2],.022,y,-.006);G.position.set(0,.088,.032);G.visible=false;return G};
const mesh=(geo,m)=>{const q=new T.Mesh(geo,m);q.castShadow=true;return q};
const banana=()=>{const G=new T.Group(),c=new T.CatmullRomCurve3([[-.075,-.012],[-.04,.004],[0,.01],[.04,.004],[.082,-.016]].map(([x,z])=>new T.Vector3(x,0,z))),yellow=std(0xf6cf2f,{roughness:.55}),flesh=std(0xfff3cf,{roughness:.8});
 const part=(a,b,r0,r1,m)=>{const q=new T.CatmullRomCurve3([0,.33,.67,1].map(t=>c.getPoint(mix(a,b,t)))),g=new T.TubeGeometry(q,8,1,8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const t=Math.floor(i/9)/8,o=q.getPointAt(t),r=mix(r0,r1,t);p.setXYZ(i,o.x+(p.getX(i)-o.x)*r,o.y+(p.getY(i)-o.y)*r,o.z+(p.getZ(i)-o.z)*r)}g.computeVertexNormals();return mesh(g,m)};
 G.add(part(0,.62,.01,.0185,yellow));const top=part(.6,.97,.0165,.012,flesh);G.add(top);
 for(let i=0;i<3;i++){const a=i*2.09+.4,q=mesh(new T.SphereGeometry(1,8,6).scale(.034,.004,.013),yellow);q.position.set(.03,Math.sin(a)*.026,Math.cos(a)*.026+.004);q.rotation.set(-a+PI/2,0,0);q.rotateZ(.75);G.add(q)}
 G.position.set(0,.066,.024);G.scale.setScalar(1.25);G.visible=false;return G};
/* Gold glänzt auch auf Geräten ohne Spiegelbild der Umgebung. Reines Metall wäre dort schwarz */
const GOLD={roughness:.26,metalness:.4,envMapIntensity:1.6,emissive:0x5c3a00};
const cup=()=>{const G=new T.Group(),gold=std(0xe9b233,GOLD),pts=[[0,.075],[.03,.078],[.014,.1],[.013,.135],[.03,.155],[.075,.2],[.094,.27],[.1,.335],[.106,.342],[.098,.345],[.088,.275],[.02,.18],[0,.175]].map(p=>new T.Vector2(...p));
 G.add(mesh(new T.LatheGeometry(pts,24),gold),mesh(new T.CylinderGeometry(.05,.056,.075,20).translate(0,.0375,0),std(0x23272b,{roughness:.4})));
 for(const s of[-1,1])G.add(mesh(new T.TorusGeometry(.05,.0085,8,16,PI*1.25).rotateZ(s>0?-PI*.62:PI*.37).translate(s*.1,.262,0),gold));return G};
/* Eis, Flasche, Ring und Stock steckt man durch die Faust: ihre Achse x zeigt zum Daumen der rechten Hand. */
const held=(...parts)=>{const G=new T.Group();G.add(...parts);G.position.set(0,.066,.024);G.visible=false;return G},turned=(pts,n=16)=>new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),n).rotateZ(-PI/2);
const cone=()=>held(mesh(turned([[0,-.075],[.006,-.07],[.03,.055],[.031,.06],[0,.06]]),std(0xd99a4e,{roughness:.85})),mesh(new T.SphereGeometry(.034,16,12).translate(.075,0,0),std(0xf7a8b8,{roughness:.6})),mesh(new T.SphereGeometry(.029,16,12).translate(.112,0,0),std(0xfff1cf,{roughness:.6})));
const bottle=({c=0x2fa6b0,cap=0xf4f2ea}={})=>{const G=held(mesh(turned([[0,-.1],[.03,-.1],[.034,-.094],[.034,-.01],[.029,.0],[.029,.02],[.034,.03],[.034,.062],[.03,.068],[0,.068]]),std(c,{roughness:.4})),mesh(turned([[.034,.06],[.034,.076],[.014,.09],[.011,.092],[.011,.112],[0,.114]]),std(cap,{roughness:.5})));G.position.x=-.03;return G};
const wand=()=>held(mesh(new T.CylinderGeometry(.004,.004,.13,8).rotateZ(PI/2).translate(.03,0,0),std(0xe04a2a,{roughness:.4})),mesh(new T.TorusGeometry(.026,.004,8,24).translate(.12,0,0),std(0xe04a2a,{roughness:.4})));
const stick=()=>{const m=std(0xe2bd84,{roughness:.6});return held(mesh(new T.CylinderGeometry(.005,.008,.3,10).translate(0,.1,0),m),mesh(new T.SphereGeometry(.011,10,8).translate(0,.252,0),m))};
const drum=()=>{const G=new T.Group(),band=std(0xf4f2ea,{roughness:.5});G.add(mesh(new T.CylinderGeometry(.135,.135,.11,28).translate(0,-.06,0),std(0xc8362a,{roughness:.45})),mesh(new T.CylinderGeometry(.13,.13,.008,28),std(0xfbf8ee,{roughness:.8})));for(const y of[-.006,-.114])G.add(mesh(new T.TorusGeometry(.136,.007,8,32).rotateX(PI/2).translate(0,y,0),band));return G};
const glass=()=>{const G=new T.Group(),dark=std(0x23272b,{roughness:.5}),lens=std(0x5fb4d8,{roughness:.1,metalness:.4});for(const s of[-1,1])G.add(mesh(new T.CylinderGeometry(.03,.02,.1,18).rotateX(PI/2).translate(s*.034,0,.06),dark),mesh(new T.CircleGeometry(.025,18).translate(s*.034,0,.111),lens));G.add(mesh(new T.CylinderGeometry(.01,.01,.03,12).rotateX(PI/2).translate(0,.004,.05),dark));return G};
const horn=()=>{const G=new T.Group(),gold=std(0xe9b233,GOLD),tube=std(0xe9b233,{...GOLD,side:T.DoubleSide});
 G.add(mesh(new T.LatheGeometry([[.013,0],[.006,.018],[.007,.03],[.008,.3],[.014,.38],[.03,.43],[.062,.46]].map(q=>new T.Vector2(...q)),20).rotateX(PI/2),tube));
 const loop=new T.CatmullRomCurve3([[.0,.1],[-.03,.085],[-.062,.1],[-.062,.27],[-.03,.29],[0,.27]].map(([y,z])=>new T.Vector3(0,y,z)));G.add(mesh(new T.TubeGeometry(loop,28,.0065,8),gold));
 for(const z of[.15,.175,.2])G.add(mesh(new T.CylinderGeometry(.0095,.0095,.085,12).translate(0,-.025,z),gold));return G};
/* Trillerpfeife, etwas größer als in echt, damit man sie sieht: Mundstück vorn bei z 0, der runde Teil zeigt von einem weg. hung: am Band um den Hals, in Maßen des Rumpfs */
const whistle=()=>{const G=new T.Group(),brass=std(0xeab42c,GOLD),dark=std(0x1b1e22);
 G.add(mesh(new T.BoxGeometry(.018,.011,.036).translate(0,.004,.016),brass),mesh(new T.CylinderGeometry(.0145,.0145,.02,20).rotateZ(PI/2).translate(0,-.005,.041),brass),mesh(new T.BoxGeometry(.012,.003,.007).translate(0,.0095,.026),dark),mesh(new T.TorusGeometry(.005,.0014,6,14).rotateY(PI/2).translate(0,-.005,.0595),brass));return G};
const cord=pts=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),36,.0032,6),std(0x1d2126,{roughness:.8}));
const hung=()=>{const G=new T.Group(),w=whistle();w.position.set(0,1.263,.335);w.rotation.x=-PI/2;G.add(w,cord([[0,1.325,.335],[-.03,1.37,.332],[-.062,1.425,.292],[-.058,1.468,.225],[0,1.488,.195],[.058,1.468,.225],[.062,1.425,.292],[.03,1.37,.332],[0,1.325,.335]]));return G};
/* Gel und Müsliriegel aus der Rückentasche. n: Sorte, also die Farbe der Tüte. Beim Essen werden sie kleiner, die leere Tüte wandert zurück in die Tasche */
const SORTE=[[0xe8502f,0xf7d23e],[0x1c8c96,0xf4f2ea],[0x7a3fa0,0xf7a8b8],[0x2b7a4b,0xf7d23e]],
 gel=(n=0,voll=1)=>{const[c,d]=SORTE[n],m=std(c,{roughness:.3,metalness:.25});return held(mesh(turned([[0,-.05],[.02,-.048],[.024,-.02],[.022,.03],[.009,.062],[.0075,.09],[0,.09]],14).scale(1,1,.25+.35*voll),m),mesh(turned([[.0236,-.022],[.0248,-.018],[.0236,.014],[.0225,.016]],14).scale(1,1,.27+.35*voll),std(d,{roughness:.4})))},
 riegel=(n=0,l=.072)=>{const[c,d]=SORTE[n],G=held(mesh(new T.BoxGeometry(.085,.034,.02).translate(-.018,0,0),std(c,{roughness:.3,metalness:.25})),mesh(new T.BoxGeometry(.03,.0345,.0205).translate(-.02,0,0),std(d,{roughness:.4})));
  for(let i=0;i<4;i++){const a=i*PI/2+.4;G.add(mesh(new T.BoxGeometry(.022,.013,.0015).translate(.032,0,0).rotateZ((i%2?.35:-.35)).translate(0,Math.cos(a)*.012,Math.sin(a)*.012),std(c,{roughness:.3,metalness:.25})))} // aufgerissene Tüte
  if(l){G.add(mesh(new T.BoxGeometry(l,.028,.017).translate(.024+l/2,0,0),std(0xb8803f,{roughness:.95})));for(let i=0;i<9;i++){const x=.03+(l-.008)*dice(i+3),s=i%2?1:-1;G.add(mesh(new T.SphereGeometry(.0042,6,5).translate(x,(dice(i+20)-.5)*.024,s*.0085),std(i%3?0xe6c48a:0x5a2f1c,{roughness:.9})))}}return G};
const film=(o=.42)=>new T.MeshStandardMaterial({color:0xcfeef7,transparent:true,opacity:o,roughness:.05,metalness:.3,depthWrite:false});
/* Setzt ein Teil an eine Stelle am Kopf, in m ab Kopfmitte, und dreht es mit */
const onHead=(o,hd,x,y,z)=>{o.quaternion.copy(hd.quaternion);o.position.set(x,y,z).applyQuaternion(hd.quaternion).add(hd.position)};
const PARTY=['#e04a2a','#f7c62f','#1c8c96','#d8568f','#2b7a4b'];
/* Viele kleine Stücke in einem Zeichenaufruf */
const swarm=(geo,m,n,colours)=>{const q=new T.InstancedMesh(geo,m,n),c=new T.Color();q.frustumCulled=false;if(colours)for(let i=0;i<n;i++)q.setColorAt(i,c.set(colours[i%colours.length]));return q};
const dice=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)}; // zu jedem Stück immer dieselbe Zufallszahl
const D=new T.Object3D(),HIDE=new T.Matrix4().makeScale(0,0,0);
const heart=()=>{const s=new T.Shape();s.moveTo(0,-.5);s.bezierCurveTo(-.95,.1,-.55,.75,0,.32);s.bezierCurveTo(.55,.75,.95,.1,0,-.5);return new T.ShapeGeometry(s,8)};
const FX={
 konfetti:{make:()=>swarm(new T.PlaneGeometry(.03,.018),new T.MeshBasicMaterial({side:T.DoubleSide}),130,['#e04a2a','#f7c62f','#1c8c96','#f4f2ea','#d8568f','#2b7a4b']),
  step(o,t){for(let i=0;i<o.count;i++){const a=t-.75-dice(i)*.12;if(a<0||a>3.1){o.setMatrixAt(i,HIDE);continue}
    const f=dice(i+200)*2*PI,v=.35+dice(i+400)*.95,up=.5+dice(i+600)*1.3,air=(1-Math.exp(-a*2.2))/2.2; // schneller Start, dann bremst die Luft
    D.position.set(Math.sin(f)*v*air*1.6+.05*Math.sin(a*5+i),Math.max(.02,1.85+up*air-.6*a*a/(1+.6*a)*(.7+.5*dice(i+800))),.15+Math.cos(f)*v*air*1.6-a*.12);D.rotation.set(a*(4+dice(i)*6)+i,a*3+i*2,i);D.scale.setScalar(1-smooth(a,2.5,3.1));D.updateMatrix();o.setMatrixAt(i,D.matrix)}o.instanceMatrix.needsUpdate=true}},
 herz:{make:()=>new T.Mesh(heart(),new T.MeshBasicMaterial({color:0xe8344e,side:T.DoubleSide})), // schwebt über den Händen und schlägt
  step(o,t,w,[a,b]){o.position.addVectors(a,b).multiplyScalar(.5);o.position.y+=.13;o.rotation.y=.35*Math.sin(t*1.8);o.scale.setScalar(.17*smooth(w,.6,1)*(1+.12*Math.max(0,Math.sin(t*7))))}},
 kuss:{make:()=>swarm(heart(),new T.MeshBasicMaterial({color:0xe8344e,side:T.DoubleSide}),6),
  step(o,t){for(let i=0;i<o.count;i++){const n=i/3|0,a=t-[1.05,2.45][n]-(i%3)*.27,s=n?-1:1;if(a<0||a>1.7){o.setMatrixAt(i,HIDE);continue}
    D.position.set(s*(.12+a*.36+.05*Math.sin(a*6+i)),1.45+a*.3,.7+a*.45);D.rotation.set(0,Math.sin(a*4+i)*.45,Math.sin(a*5+i)*.25);D.scale.setScalar((.1-.015*(i%3))*smooth(a,0,.25)*(1-smooth(a,1.2,1.7)));D.updateMatrix();o.setMatrixAt(i,D.matrix)}o.instanceMatrix.needsUpdate=true}},
 pokal:{make:cup,step(o,t,w,[a,b]){o.position.addVectors(a,b).multiplyScalar(.5);o.position.y+=.0;o.rotation.y=.25*Math.sin(t*3);o.scale.setScalar(1.15*smooth(w,.35,.8))}},
 blasen:{make:()=>swarm(new T.SphereGeometry(1,14,10),film(),16), // kommen aus dem Ring und treiben davon
  step(o,t,w,hands,hd){for(let i=0;i<o.count;i++){const a=t-.8-(i>7?1.5:0)-(i%8)*.11;if(a<0||a>1.9){o.setMatrixAt(i,HIDE);continue}
    const f=(dice(i)-.5)*.9,go=.16+.42*(1-Math.exp(-a*1.6));onHead(D,hd,Math.sin(f)*go+.02*Math.sin(a*5+i),-.06+(.1+.16*dice(i+30))*a,Math.cos(f)*go+.02);D.scale.setScalar((.016+.026*dice(i+60))*smooth(a,0,.25)*(1-smooth(a,1.8,1.9)));D.updateMatrix();o.setMatrixAt(i,D.matrix)}o.instanceMatrix.needsUpdate=true}},
 trommel:{make:drum,step(o,t,w,h,hd){o.position.set(0,hd.position.y-.66,hd.position.z+.36);o.rotation.x=.12;o.scale.setScalar(Math.max(.001,smooth(w,.3,.8)))}},
 baelle:{make:()=>swarm(new T.SphereGeometry(.036,16,12),std(0xffffff,{roughness:.5}),3,PARTY),
  step(o,t,w,[a,b]){const T_=.46;for(let i=0;i<3;i++){const n=(t+i*T_*2/3)/T_,k=Math.floor(n),q=n-k,up=smooth(t,.5,.8)*(1-smooth(t,4.6,4.9)),from=k%2?a:b,to=k%2?b:a,e=mix(k%2?1:0,k%2?0:1,q); // drei Bälle im Wechsel von Hand zu Hand
    D.position.lerpVectors(from,to,q);D.position.y+=.05+1.5*q*(1-q)*(.6+.4*(i%2))*up;D.position.z+=.1+.03*Math.sin(e*PI);D.rotation.set(0,0,0);D.scale.setScalar(Math.max(.001,smooth(w,.6,.95)));D.updateMatrix();o.setMatrixAt(i,D.matrix)}o.instanceMatrix.needsUpdate=true}},
 ballons:{make(){const G=new T.Group(),line=std(0x8a8f92);PARTY.forEach((c,i)=>{const g=new T.Group(),x=[-.13,.12,0,-.09,.1][i],y=[.72,.7,.88,.98,1][i],z=[.03,.06,.1,-.03,0][i],l=Math.hypot(x,y-.13,z),m=std(c,{roughness:.25});
    const thread=new T.Mesh(new T.CylinderGeometry(.0014,.0014,l,4).translate(0,l/2,0),line);thread.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,y-.13,z).normalize());g.add(thread,mesh(new T.SphereGeometry(.1,18,14).scale(1,1.22,1).translate(x,y,z),m),mesh(new T.ConeGeometry(.014,.02,10).translate(x,y-.128,z),m));G.add(g)});return G},
  step(o,t,w,[a,b]){const h=a.x<b.x?a:b,go=Math.max(0,t-3.4);if(!go)o.hold=(o.hold??h.clone()).copy(h);o.position.copy(o.hold);o.position.x+=.07+.1*go;o.position.y+=.02+go*go*1.1;o.position.z+=.03; // am Ende lässt die Hand sie los
    o.rotation.set(.05*Math.sin(t*1.9),.3*Math.sin(t*.8),.06*Math.sin(t*2.6));o.scale.setScalar(Math.max(.001,smooth(t,.35,.8)*(1-smooth(t,4.5,4.9))))}},
 schlafen:{make:()=>new T.Mesh(new T.SphereGeometry(1,18,14),film(.62)),step(o,t,w,h,hd){const r=.022+.042*(.5-.5*Math.cos(t*2.6));onHead(o,hd,.012,-.045-r*.3,.112+r);o.scale.setScalar(Math.max(.001,r*smooth(t,.9,1.3)*(1-smooth(t,4.3,4.4))))}}, // Blase an der Nase, atmet
 fernglas:{make:glass,step(o,t,w,h,hd){onHead(o,hd,0,.008,.118);o.scale.setScalar(Math.max(.001,smooth(w,.6,.95)))}},
 pfeife:{of:'pfeife',make(){const G=new T.Group(),w=whistle();w.position.z=.092;w.rotation.x=.12;w.scale.setScalar(1.1);G.add(w,...[-1,1].map(s=>cord([[0,-.012,.157],[s*.03,-.075,.13],[s*.058,-.125,.06],[s*.06,-.128,-.02],[0,-.115,-.075]])));return G}, // Pfeife im Mund, das Band läuft um den Hals
  step(o,t,w,h,hd){onHead(o,hd,0,-.0615,0);o.scale.setScalar(Math.max(.001,smooth(w,.6,.95)))}},
 trompete:{make:horn,step(o,t,w,h,hd){onHead(o,hd,0,-.062,.1);o.scale.setScalar(Math.max(.001,smooth(w,.6,.95)))}}};

/* ================= Haltungen =================
   len = Dauer in s, sit = wie weit der Oberkörper sich aufrichtet, Zahl oder sit(t) (über .15 reicht eine Hand nicht mehr an den Lenker, dann müssen beide Arme etwas tun), turn = Kopfdrehung nach links, look(t) = Kopf [nicken, drehen, neigen], shot = Zeitpunkt für das Bild im Shop, klang = Töne [Wellenform, von Hz, bis Hz, ab s, Länge, Lautstärke] beim eigenen Emote.
   arm(s,t) liefert je Seite (s: 1 links, -1 rechts) die Haltung oder null, dann bleibt die Hand am Lenker. Alles in x nach außen, y nach oben, z nach vorn:
   at = Hand am Kopf in m ab Kopfmitte (Gesicht vorn bei z .1, Mund y -.06, Helm oben y .13), near = wie stark at statt to gilt, 0 bis 1. So passt es bei jeder Größe und Breite.
   to = Hand ab Schulter in Armlängen, elbow = wohin der Ellbogen zeigt, dir = Fingerrichtung, palm = Handfläche, prop = Gegenstand in der Hand */
const keys=(k,t)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const q=smooth(t,k[i][0],k[i+1][0]);return k[i].slice(1).map((v,j)=>v.map((x,n)=>mix(x,k[i+1][j+1][n],q)))}; // Haltungen über die Zeit: [s, to, elbow, dir, palm]
const SIDE=[[.42,-.72,-.1],[1,-.1,-.5],[.1,-1,-.1],[-1,0,0]],BACK=[[-.12,-.5,-.8],[1,.1,-.5],[-.5,-.8,-.2],[-.2,0,1]],SHOW=[[.06,-.36,.62],[1,-.8,-.2],[-.2,1,.45],[-.1,.5,-1]],
 PHONE=[[.4,...SIDE],[.95,...BACK],[1.2,...BACK],[1.6,...SIDE],[2.15,...SHOW],[5.3,...SHOW],[5.8,...SIDE],[6.25,...BACK],[6.45,...BACK],[6.85,...SIDE]];
const MOUTH=[[-.24,.05,.68],[.6,-1,.1],[-.35,1,-.12],[-.15,0,-1]],THROW=[[.4,-.32,.48],[.6,-1,-.2],[.4,.1,1],[0,1,-.1]],KISS=[[.45,...MOUTH],[.95,...MOUTH],[1.35,...THROW],[2,...THROW]];
const BITE=[[-.1,.0,.6],[.6,-1,.1],[-1,0,0],[0,-.66,-.75]],CHEW=[[.0,-.2,.6],[.8,-1,-.1],[-1,.05,.15],[0,-.5,-.86]],TOSS=[[.55,.35,-.35],[1,-.4,0],[.4,.6,-.6],[-.3,.3,.8]],
 LUNCH=[[.4,...SIDE],[.95,...BACK],[1.2,...BACK],[1.6,...SIDE],[2.1,...CHEW],[2.5,...BITE],[2.8,...BITE],[3.2,...CHEW],[3.7,...CHEW],[4.1,...BITE],[4.4,...BITE],[4.8,...CHEW],[5.1,...CHEW],[5.5,...TOSS],[6,...TOSS]],munch=t=>smooth(t,2.1,2.5)*(1-smooth(t,2.8,3.2))+smooth(t,3.7,4.1)*(1-smooth(t,4.4,4.8)),bite=t=>smooth(t,2.3,2.6)*(1-smooth(t,2.8,3.1))+smooth(t,3.9,4.2)*(1-smooth(t,4.4,4.7));
const BEAT=12.6,ROLL=Array.from({length:14},(_,i)=>['triangle',i%2?190:165,70,.62+(i+.5)*PI/BEAT,.09,i%4?.1:.16]),FANFARE=[[392,.75,.16],[523,.93,.16],[659,1.11,.16],[784,1.29,.4],[659,1.75,.16],[784,1.95,.9]].map(([f,a,l])=>['sawtooth',f,f,a,l,.045]);
/* Zieljubel: Die Faust schwingt neben dem Rad achtmal wie beim Laufen von der Hüfte bis mittig vor die Brust, der Oberkörper bleibt ruhig, der Kopf wippt leicht mit */
const SWING=.72,jog=t=>clamp((t-.55)/SWING,0,8),beat=t=>.5-.5*Math.cos(jog(t)*2*PI); // Dauer eines Schwungs, wievielter Schwung, 0 hinten bis 1 vorn
/* Roboter: Ellbogen am Körper, beide Unterarme parallel nach vorn, ruckartig auf und ab. Beide Arme machen immer dasselbe */
const PISTON=(y,z,up)=>[[.02,y,z],[.12,-1,-.45],[0,up,1],[-1,0,0]],ROBO=[PISTON(-.44,.48,0),PISTON(-.26,.42,.6),PISTON(-.44,.48,0),PISTON(-.6,.42,-.35)],ROBO_LOOK=[.45,0,-.45,0];
const RIFF=[[0,82],[.3,82],[.45,98],[.75,110],[1.2,82],[1.5,82],[1.65,98],[1.95,117],[2.1,110],[2.7,82],[3,98],[3.3,82]].flatMap(([a,f])=>[['sawtooth',f*2,f*2,.3+a,.24,.06],['sawtooth',f*3,f*3,.3+a,.24,.045]]),BEEP=Array.from({length:7},(_,i)=>['square',[330,440,262,392][i%4],[350,420,280,392][i%4],.35+i*.62,.09,.035]);
/* Trinken beim Fahren, ohne Knopf im Menü: siehe self.durst in wetter.js. Die rechte Hand greift die Flasche im Halter am Unterrohr. Wer keine am Rad hat, trinkt nicht */
const CAGE=[[-.23,-1.2,.02],[.6,.1,-1],[0,-.62,.78],[-1,0,0]],LIFT=[[-.02,-.62,.5],[.8,-.7,-.4],[-.4,-.1,.9],[-.8,-.3,-.4]],SIP=[[-.02,-.2,.62],[.4,-1,0],[-1,0,0],[0,-.83,-.55]],
 AUS=[[.45,...CAGE],[.95,...CAGE],[1.35,...LIFT],[1.75,...SIP],[3.5,...SIP],[3.9,...LIFT],[4.3,...CAGE],[4.8,...CAGE]];
/* Essen beim Fahren, ebenfalls ohne Knopf: aus der Rückentasche und mit der leeren Tüte wieder dorthin */
const RAUS=[[.4,...SIDE],[.95,...BACK],[1.2,...BACK],[1.6,...SIDE]],REIN=t=>[[t,...SIDE],[t+.45,...BACK],[t+.7,...BACK],[t+1.1,...SIDE]],
 GEL=[...RAUS,[2.1,...CHEW],[2.5,...BITE],[3.9,...BITE],[4.3,...CHEW],...REIN(4.8)],BISSEN=[...LUNCH.slice(0,-2),...REIN(5.6)],saugt=t=>smooth(t,2.1,2.5)*(1-smooth(t,3.9,4.3));
const iss=(K,nah,wann,o)=>({still:1,sit:.15,...o,arm:(s,t)=>{if(s>0)return null;const[to,elbow,dir,palm]=keys(K,t);return{to,elbow,dir,palm,at:[.074,-.141,.177],near:nah(t),fist:t<.9||t>1.05,prop:t>1.05&&t<o.len-.95&&wann.find(q=>t<q[0])[1]}}});
const trink=(K,a,b,von,bis,o)=>{const am=t=>smooth(t,a-.35,a)*(1-smooth(t,b,b+.35)),kipp=t=>smooth(t,a,a+.35)*(1-smooth(t,b-.35,b)); // a bis b: Flasche am Mund
 return{still:1,...o,look:t=>[-.2*kipp(t)+.12*(1-am(t)),0],sit:t=>.12*am(t)-(o.tief||0)*(1-am(t)),arm:(s,t)=>{if(s>0)return null;const[to,elbow,dir,palm]=keys(K,t);return{to,elbow,dir,palm,at:[.074,-.09,.2+.003*Math.sin(t*9)],near:am(t),fist:1,prop:t>von&&t<bis&&'flasche'}}}};
/* Lasso werfen, ebenfalls ohne Knopf: gehört zum Power-up in powerups.js. Die rechte Hand schwingt es über dem Kopf und wirft es nach vorn */
const WURF=[[.65,[.1,.84,.1],[1,-.1,-.2],[0,1,.15],[0,-.15,1]],[.85,[.22,.76,-.3],[1,-.1,-.2],[0,1,-.5],[0,.5,1]],[1.08,[-.02,.3,.92],[.8,-.6,0],[0,.1,1],[0,-1,.1]],[1.4,[-.02,.24,.92],[.8,-.6,0],[0,.05,1],[0,-1,.1]]];
const EMOTES={
 lasso:{still:1,len:2,sit:.13,look:t=>[-.08*(1-smooth(t,.8,1.1)),0],arm:(s,t)=>{if(s>0)return null;const[to,elbow,dir,palm]=keys(WURF,t),q=.08*(1-smooth(t,.6,.8));to[0]-=q*Math.cos(t*11);to[2]+=q*Math.sin(t*11);return{to,elbow,dir,palm,fist:1}}},
 trinken:trink(AUS,1.85,3.45,.8,4.5,{len:5.25,shot:2.4,halter:1,tief:.36}),
 essenGel:iss(GEL,saugt,[[3.3,'gel'],[9,'gelleer']],{len:6.4,shot:3,look:t=>[-.13*saugt(t),0]}),
 essenRiegel:iss(BISSEN,munch,[[2.65,'riegel'],[4.25,'riegelhalb'],[9,'riegelleer']],{len:7.2,shot:2.3,look:t=>[.1*bite(t),0]}),
 winken:{len:3,sit:.05,turn:.45,arm:(s,t)=>{const q=Math.sin(t*9.5);return s>0?{to:[.5+.1*q,.2,.3],elbow:[.5,-1,-.1],dir:[.45*q,1,0],palm:[0,0,1]}:null}},
 jubeln:{len:3.2,sit:.62,arm:(s,t)=>{const q=Math.abs(Math.sin(t*6));return{to:[.34,.74+.17*q,.12],elbow:[1,-.2,.25],dir:[-.1,1,0],palm:[0,0,1],fist:1}}},
 daumen:{len:2.6,sit:.03,turn:.3,arm:(s,t)=>s>0?{to:[.56,.26+.05*Math.sin(t*7)*smooth(t,.5,.8),.5],elbow:[.7,-1,0],dir:[-.15,.1,1],palm:[-1,0,-.1],fist:1,thumb:1}:null},
 posen:{len:4.2,sit:.72,arm:(s,t)=>({to:[.93,.16+.04*Math.sin(t*2.2),-.04],elbow:[0,-1,-.3],dir:[1,.2,0],palm:[0,.35,1]})},
 muskeln:{len:3.2,sit:.6,arm:(s,t)=>{const q=.5+.5*Math.sin(t*5.5);return{to:[.42-.1*q,.56,.06],elbow:[.82,-.57,0],dir:[-.45-.3*q,1,0],palm:[-1,-.4,0],fist:1}}},
 herz:{len:3.4,sit:.62,fx:FX.herz,arm:(s,t)=>({to:[.1,.85,.06],at:[.165+.13*(1-smooth(t,.15,.5)*(1-smooth(t,2.75,3))),.2+.008*Math.sin(t*5),.02],elbow:[1,.1,.1],dir:[-1,-.2,0],palm:[0,-.5,1]})},
 handy:{len:7.3,shot:3,sit:.12,look:t=>{const q=smooth(t,1.7,2.3)*(1-smooth(t,5.2,5.7));return[.5*q,.14*q]},arm:(s,t)=>{if(s<0)return null;const[to,elbow,dir,palm]=keys(PHONE,t),q=smooth(t,2.2,2.5)*(1-smooth(t,5,5.3));
  to[1]+=.012*q*Math.sin(t*9);return{to,elbow,dir,palm,fist:t<.9||t>6.5,prop:t>1.05&&t<6.35&&'handy'}}},
 applaus:{len:3.2,shot:1.25,sit:.5,arm:(s,t)=>{const q=Math.abs(Math.sin(t*10));return{to:[-.265+.17*q,.0,.62],elbow:[.8,-.7,-.1],dir:[-.05-.15*q,1,.35],palm:[-1,0,.1]}}},
 salut:{len:2.8,sit:.12,look:t=>[-.05,0],arm:(s,t)=>s<0?{to:[.1,.36,.47],at:[.25,-.02,.095],elbow:[1,-.25,.1],dir:[-1,.42,.08],palm:[0,-.5,.85]}:null},
 kuss:{len:4.2,shot:1.6,sit:.12,fx:FX.kuss,look:t=>[-.04,.18*(smooth(t,.9,1.3)*(1-smooth(t,1.7,2.1))-smooth(t,2.4,2.8)*(1-smooth(t,3.4,3.8)))],arm:(s,t)=>{const u=s>0?t:t-1.4;if(s<0&&t<1.35)return null;const[to,elbow,dir,palm]=keys(KISS,u);return{to,elbow,dir,palm,at:[.03,-.145,.165],near:1-smooth(u,.95,1.35)}}},
 gaehnen:{len:4,shot:1.9,sit:.12,look:t=>{const q=smooth(t,.6,1.4)*(1-smooth(t,2.8,3.5));return[-.26*q,0,.1*q]},arm:(s,t)=>{const q=smooth(t,1.6,1.8)*(1-smooth(t,2.7,2.9)); // eine Hand klopft vor dem Mund, der Ellbogen bleibt unten, die andere Hand am Lenker
  return s>0?{to:[-.22,.04,.7],at:[.045,-.13,.17+.018*q*Math.sin(t*14)],elbow:[.2,-1,.1],dir:[-.55,.85,-.12],palm:[-.1,0,-1]}:null}},
 facepalm:{len:3.4,sit:.12,look:t=>{const q=smooth(t,.35,.8)*(1-smooth(t,2.8,3.2));return[.42*q,.16*q*Math.sin((t-.8)*5.2)*smooth(t,.9,1.2)]},arm:(s,t)=>s<0?{to:[-.24,.06,.66],at:[.026+.012*Math.sin((t-.8)*5.2),-.085,.172],elbow:[.6,-1,.1],dir:[-.3,1,-.12],palm:[-.1,.1,-1]}:null},
 banane:{len:6.6,shot:2.1,sit:.15,look:t=>[.1*bite(t),0],arm:(s,t)=>{if(s>0)return null;const[to,elbow,dir,palm]=keys(LUNCH,t);return{to,elbow,dir,palm,at:[.074,-.141,.177],near:munch(t),fist:t<.9||t>1.05,prop:t>1.05&&t<5.5&&'banane'}}},
 gitarre:{len:4.6,shot:1.2,sit:.62,klang:RIFF,look:t=>[.12+.3*Math.sin(t*10.5),.12,.1*Math.sin(t*5.25)],arm:(s,t)=>s>0?{to:[.62+.1*Math.sin(t*2.6),.02+.05*Math.sin(t*2.6),.5],elbow:[.5,-1,-.1],dir:[-.2,.75,.5],palm:[-.5,.2,-.9],fist:1}
  :{to:[-.12,-.42+.13*Math.sin(t*21),.5],elbow:[1,.05,-.35],dir:[-1,-.25-.3*Math.sin(t*21),.1],palm:[0,.1,-1]}},
 roboter:{len:5,shot:1.2,sit:.68,klang:BEEP,look:t=>{const i=t/.62|0,q=smooth(t%.62,0,.13);return[0,mix(ROBO_LOOK[i%4],ROBO_LOOK[(i+1)%4],q)]},arm:(s,t)=>{const i=t/.62|0,q=smooth(t%.62,0,.13),A=ROBO[i%4],B=ROBO[(i+1)%4];return Object.fromEntries(['to','elbow','dir','palm'].map((n,j)=>[n,A[j].map((v,m)=>mix(v,B[j][m],q))]))}},
 konfetti:{len:4.2,shot:1.3,sit:.6,klang:[['square',220,60,.72,.12,.12],['triangle',900,1500,.8,.2,.05],['triangle',1200,2000,.95,.2,.04]],fx:FX.konfetti,look:t=>[-.25*smooth(t,.7,1.1),0],arm:(s,t)=>{const q=smooth(t,.5,.78);return{to:[mix(-.2,.42,q),mix(-.15,.82,q),mix(.55,.1,q)],elbow:[1,-.6,0],dir:[mix(-.3,.4,q),1,mix(.5,0,q)],palm:[mix(-.4,0,q),mix(.6,0,q),mix(-.6,1,q)],fist:t<.62}}},
 pokal:{len:5,shot:2.2,sit:.66,klang:[[523,0],[659,.16],[784,.32],[1047,.5]].map(([f,a],i)=>['triangle',f,f,.9+a,i>2?.7:.16,.09]),fx:FX.pokal,look:t=>[-.28*smooth(t,1.1,1.6),0],arm:(s,t)=>{const q=smooth(t,.8,1.4),h=.04*Math.sin(t*7)*smooth(t,1.6,1.9);return{to:[-.2,mix(-.3,.86+h,q),mix(.66,.2,q)+.3*Math.sin(PI*q)+.35*smooth(t,4.4,4.7)],elbow:[1,-.5,.1],dir:[-.1,1,.1],palm:[-1,0,0]}}},
 ziel:{len:7,shot:.95,sit:t=>.1+.025*beat(t),look:t=>{const q=smooth(t,.4,.9)*(1-smooth(t,6.2,6.6));return[q*(.02-.08*beat(t)),-.1*q,.08*q*Math.sin(jog(t)*PI)]},
  arm:(s,t)=>{if(s>0)return null;const q=beat(t),v=(a,b)=>a.map((x,i)=>mix(x,b[i],q)),out=.12*Math.sin(q*PI);return{to:v([.24,-.6,-.24],[-.28,-.14,.58]).map((x,i)=>i?x-(i<2?out:0):x+out*.5),elbow:v([.35,.25,-1],[.75,-1,-.1]),dir:v([.05,-.75,.65],[-.85,.6,.35]),palm:v([-1,0,0],[-.35,.1,-1]),fist:1}}},
 schultern:{len:2.8,shot:1.2,sit:.5,look:t=>{const q=smooth(t,.4,.75)*(1-smooth(t,2,2.4));return[-.04,.1*Math.sin(t*3),.2*q]},arm:(s,t)=>{const q=smooth(t,.4,.7)*(1-smooth(t,1.9,2.3));return{to:[.3+.06*q,-.5+.12*q,.38],elbow:[.35,-1,-.4],dir:[.8,.12,.6],palm:[0,1,-.1]}}},
 eis:{len:5.2,shot:1.2,sit:.12,look:t=>[-.05+.13*Math.max(0,Math.sin(t*5.2))*smooth(t,.6,.9)*(1-smooth(t,4.2,4.5)),0],arm:(s,t)=>s<0?{to:[0,-.2,.6],at:[.074,-.202+.012*Math.sin(t*5.2),.215],near:smooth(t,.2,.6)*(1-smooth(t,2.2,2.6))+smooth(t,3,3.4)*(1-smooth(t,4.5,4.9)),elbow:[.6,-1,.1],dir:[-1,0,0],palm:[0,-.24,-.97],fist:1,prop:t>.3&&t<4.9&&'eis'}:null},
 blasen:{len:4.8,shot:1.75,sit:.12,fx:FX.blasen,look:t=>[-.06*Math.sin(t*1.5),.12*Math.sin(t*1.3)],arm:(s,t)=>s<0?{to:[0,-.2,.6],at:[.074,-.185,.2],elbow:[.6,-1,.1],dir:[-1,0,0],palm:[0,0,-1],fist:1,prop:t>.25&&t<4.55&&'ring'}:null},
 trommel:{len:4.6,shot:1.25,sit:.55,fx:FX.trommel,klang:ROLL,look:t=>[.2+.07*Math.sin(t*BEAT),0],arm:(s,t)=>{const q=Math.max(0,s*Math.sin(t*BEAT));return{to:[.06,-.5+.17*q,.49],elbow:[.7,-1,-.3],dir:[-.36,-.3+.75*q,1],palm:[-.1,-1,-.3],fist:1,prop:t>.3&&t<4.3&&'stock'}}},
 jonglieren:{len:5.4,shot:1.7,sit:.55,fx:FX.baelle,look:t=>[-.12,.06*Math.sin(t*6.8)],arm:(s,t)=>({to:[.08,-.44+.045*Math.sin(t*6.83*2+(s>0?0:PI)),.6],elbow:[.5,-1,-.3],dir:[-.1,.05,1],palm:[0,1,-.05]})},
 ballons:{len:5,shot:1.7,sit:.14,fx:FX.ballons,look:t=>[-.22*smooth(t,3.3,3.8)*(1-smooth(t,4.5,4.9)),-.1],arm:(s,t)=>s<0?{to:[.3,-.3+.03*Math.sin(t*2.6),.5],elbow:[.5,-1,-.1],dir:[-.6,0,.8],palm:[-.8,0,-.6],fist:t<3.4}:null},
 flasche:{len:4.4,shot:1.6,sit:.15,look:t=>[-.2*smooth(t,.6,1.1)*(1-smooth(t,3.1,3.6)),0],arm:(s,t)=>s<0?{to:[-.02,-.2,.62],at:[.074,-.09,.2+.003*Math.sin(t*9)],near:smooth(t,.45,.95)*(1-smooth(t,3.2,3.7)),elbow:[.4,-1,0],dir:[-1,0,0],palm:[0,-.83,-.55],fist:1,prop:t>.25&&t<4.1&&'flasche'}:null},
 schlafen:{len:5,shot:2.3,sit:.55,fx:FX.schlafen,look:t=>{const q=smooth(t,.4,1)*(1-smooth(t,4.3,4.5));return[.14*q+.03*q*Math.sin(t*2.6),0,.42*q]},arm:(s,t)=>({to:[s>0?-.5:.05,.1,.5],at:[s>0?-.112:.146,-.115,.155],elbow:[.4,-1,.2],dir:[0,1,-.7],palm:[-1,0,0]})},
 fernglas:{len:5,shot:1.5,sit:.55,fx:FX.fernglas,look:t=>[-.03,.5*Math.sin((t-.7)*1.9)*smooth(t,.6,1)*(1-smooth(t,4,4.4))],arm:(s,t)=>({to:[-.15,.2,.65],at:[.112,-.058,.165],elbow:[.8,-1,0],dir:[-.25,.95,.1],palm:[-1,-.25,0],fist:1})},
 pfeife:{len:2.6,shot:1.3,sit:.12,fx:FX.pfeife,klang:self.jochen?.pfiff.map(([a,b,c,at,...r])=>[a,b,c,at+.75,...r]),look:t=>[-.06-.05*smooth(t,.7,.8)*(1-smooth(t,1.6,1.8))+.012*Math.sin(t*40)*smooth(t,.7,.8)*(1-smooth(t,1.6,1.7)),0],arm:(s,t)=>s<0?{to:[-.05,-.2,.62],at:[.075,-.13,.165],elbow:[.5,-1,0],dir:[-.8,.6,.05],palm:[-.1,-.1,-1],fist:1}:null},
 trompete:{len:4.6,shot:1.5,sit:.55,fx:FX.trompete,klang:FANFARE,look:t=>[-.16*smooth(t,.7,1.1)*(1-smooth(t,3.6,4))+.02*Math.sin(t*12),0],arm:(s,t)=>({to:[-.2,.1,.65],at:[.078,s>0?-.1:-.08,s>0?.2:.15],elbow:[.8,-1,0],dir:[-.6,0,.8],palm:[-.8,0,-.6],fist:1})}};
/* Wie Mitfahrer in der Nähe antworten: [Emote, Text] */
const REPLY={winken:[['winken','winkt zurück']],jubeln:[['jubeln','jubelt mit'],['daumen','zeigt dir den Daumen hoch']],daumen:[['daumen','zeigt auch den Daumen hoch'],['winken','winkt dir zu']],
 posen:[['jubeln','feuert dich an'],['posen','fährt auch freihändig']],muskeln:[['muskeln','hält dagegen'],['daumen','zeigt dir den Daumen hoch']],herz:[['herz','schickt ein Herz zurück'],['winken','winkt zurück']],handy:[['winken','winkt in dein Handy'],['posen','posiert für dein Foto']],
 applaus:[['jubeln','freut sich über den Applaus'],['applaus','klatscht mit'],['daumen','bedankt sich']],salut:[['salut','salutiert zurück'],['winken','winkt zurück']],kuss:[['herz','schickt ein Herz zurück'],['kuss','wirft einen Kuss zurück'],['facepalm','wird ganz verlegen']],
 gaehnen:[['gaehnen','muss jetzt auch gähnen'],['muskeln','fühlt sich herausgefordert']],facepalm:[['facepalm','kann es auch nicht fassen'],['applaus','klatscht trotzdem']],banane:[['banane','hat auch eine dabei'],['daumen','wünscht guten Appetit']],
 gitarre:[['gitarre','steigt mit ein'],['jubeln','feiert dein Solo']],roboter:[['roboter','tanzt mit'],['facepalm','fasst sich an den Kopf']],konfetti:[['jubeln','feiert mit'],['applaus','klatscht']],pokal:[['applaus','applaudiert dem Champion'],['salut','salutiert vor dem Champion']],
 schultern:[['schultern','weiß es auch nicht'],['daumen','findet es nicht schlimm']],eis:[['eis','hat auch eins'],['daumen','hätte auch gern eins']],blasen:[['applaus','ist begeistert'],['blasen','pustet mit']],trommel:[['trommel','trommelt mit'],['jubeln','feiert den Takt']],
 jonglieren:[['applaus','staunt und klatscht'],['jonglieren','kann das auch']],ballons:[['winken','winkt den Ballons nach'],['ballons','hat auch welche dabei']],flasche:[['flasche','trinkt auch einen Schluck'],['daumen','sagt Prost']],
 schlafen:[['gaehnen','wird auch müde'],['facepalm','kann es nicht fassen']],fernglas:[['winken','winkt in dein Fernglas'],['fernglas','schaut zurück']],trompete:[['applaus','klatscht für dein Solo'],['trompete','spielt mit']],
 pfeife:[['salut','steht sofort stramm'],['facepalm','hört Jochen jetzt überall']]};
return{EMOTES,REPLY,props:{handy:phone,banane:banana,eis:cone,flasche:bottle,ring:wand,stock:stick,pfeife:hung,gel:q=>gel(q.n),gelleer:q=>gel(q.n,0),riegel:q=>riegel(q.n),riegelhalb:q=>riegel(q.n,.048),riegelleer:q=>riegel(q.n,0)}}};

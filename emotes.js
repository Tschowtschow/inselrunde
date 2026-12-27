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
 ['pokal','Pokal',{how:'Gewinne in der Karriere eine Rundfahrt',goal:1,value:(z,own)=>+Object.hasOwn(own,'muster:gelb')}]];

self.emotes=({T,PI,clamp,mix,smooth,std,tex,paint})=>{
/* ================= Gegenstände =================
   props: liegen in der Hand, in deren Achsen: y zu den Fingern, z aus der Handfläche. fx (bei den Haltungen): bewegt sich frei am Rad. make baut, step(o,t,w,Hände) bewegt */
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
const cup=()=>{const G=new T.Group(),gold=std(0xe9b233,{roughness:.22,metalness:.95,envMapIntensity:1.6}),pts=[[0,.075],[.03,.078],[.014,.1],[.013,.135],[.03,.155],[.075,.2],[.094,.27],[.1,.335],[.106,.342],[.098,.345],[.088,.275],[.02,.18],[0,.175]].map(p=>new T.Vector2(...p));
 G.add(mesh(new T.LatheGeometry(pts,24),gold),mesh(new T.CylinderGeometry(.05,.056,.075,20).translate(0,.0375,0),std(0x23272b,{roughness:.4})));
 for(const s of[-1,1])G.add(mesh(new T.TorusGeometry(.05,.0085,8,16,PI*1.25).rotateZ(s>0?-PI*.62:PI*.37).translate(s*.1,.262,0),gold));return G};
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
 pokal:{make:cup,step(o,t,w,[a,b]){o.position.addVectors(a,b).multiplyScalar(.5);o.position.y+=.0;o.rotation.y=.25*Math.sin(t*3);o.scale.setScalar(1.15*smooth(w,.35,.8))}}};

/* ================= Haltungen =================
   len = Dauer in s, sit = wie weit der Oberkörper sich aufrichtet (über .15 reicht eine Hand nicht mehr an den Lenker, dann müssen beide Arme etwas tun), turn = Kopfdrehung nach links, look(t) = Kopf [nicken, drehen, neigen], shot = Zeitpunkt für das Bild im Shop, klang = Töne [Wellenform, von Hz, bis Hz, ab s, Länge, Lautstärke] beim eigenen Emote.
   arm(s,t) liefert je Seite (s: 1 links, -1 rechts) die Haltung oder null, dann bleibt die Hand am Lenker. Alles in x nach außen, y nach oben, z nach vorn:
   at = Hand am Kopf in m ab Kopfmitte (Gesicht vorn bei z .1, Mund y -.06, Helm oben y .13), near = wie stark at statt to gilt, 0 bis 1. So passt es bei jeder Größe und Breite.
   to = Hand ab Schulter in Armlängen, elbow = wohin der Ellbogen zeigt, dir = Fingerrichtung, palm = Handfläche, prop = Gegenstand in der Hand */
const keys=(k,t)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const q=smooth(t,k[i][0],k[i+1][0]);return k[i].slice(1).map((v,j)=>v.map((x,n)=>mix(x,k[i+1][j+1][n],q)))}; // Haltungen über die Zeit: [s, to, elbow, dir, palm]
const SIDE=[[.42,-.72,-.1],[1,-.1,-.5],[.1,-1,-.1],[-1,0,0]],BACK=[[-.12,-.5,-.8],[1,.1,-.5],[-.5,-.8,-.2],[-.2,0,1]],SHOW=[[.06,-.36,.62],[1,-.8,-.2],[-.2,1,.45],[-.1,.5,-1]],
 PHONE=[[.4,...SIDE],[.95,...BACK],[1.2,...BACK],[1.6,...SIDE],[2.15,...SHOW],[5.3,...SHOW],[5.8,...SIDE],[6.25,...BACK],[6.45,...BACK],[6.85,...SIDE]];
const MOUTH=[[-.24,.05,.68],[.6,-1,.1],[-.35,1,-.12],[-.15,0,-1]],THROW=[[.4,-.32,.48],[.6,-1,-.2],[.4,.1,1],[0,1,-.1]],KISS=[[.45,...MOUTH],[.95,...MOUTH],[1.35,...THROW],[2,...THROW]];
const BITE=[[-.1,.0,.6],[.6,-1,.1],[-1,0,0],[0,-.66,-.75]],CHEW=[[.0,-.2,.6],[.8,-1,-.1],[-1,.05,.15],[0,-.5,-.86]],TOSS=[[.55,.35,-.35],[1,-.4,0],[.4,.6,-.6],[-.3,.3,.8]],
 LUNCH=[[.4,...SIDE],[.95,...BACK],[1.2,...BACK],[1.6,...SIDE],[2.1,...CHEW],[2.5,...BITE],[2.8,...BITE],[3.2,...CHEW],[3.7,...CHEW],[4.1,...BITE],[4.4,...BITE],[4.8,...CHEW],[5.1,...CHEW],[5.5,...TOSS],[6,...TOSS]],munch=t=>smooth(t,2.1,2.5)*(1-smooth(t,2.8,3.2))+smooth(t,3.7,4.1)*(1-smooth(t,4.4,4.8)),bite=t=>smooth(t,2.3,2.6)*(1-smooth(t,2.8,3.1))+smooth(t,3.9,4.2)*(1-smooth(t,4.4,4.7));
/* Roboter: Ellbogen am Körper, beide Unterarme parallel nach vorn, ruckartig auf und ab. Beide Arme machen immer dasselbe */
const PISTON=(y,z,up)=>[[.02,y,z],[.12,-1,-.45],[0,up,1],[-1,0,0]],ROBO=[PISTON(-.44,.48,0),PISTON(-.26,.42,.6),PISTON(-.44,.48,0),PISTON(-.6,.42,-.35)],ROBO_LOOK=[.45,0,-.45,0];
const RIFF=[[0,82],[.3,82],[.45,98],[.75,110],[1.2,82],[1.5,82],[1.65,98],[1.95,117],[2.1,110],[2.7,82],[3,98],[3.3,82]].flatMap(([a,f])=>[['sawtooth',f*2,f*2,.3+a,.24,.06],['sawtooth',f*3,f*3,.3+a,.24,.045]]),BEEP=Array.from({length:7},(_,i)=>['square',[330,440,262,392][i%4],[350,420,280,392][i%4],.35+i*.62,.09,.035]);
const EMOTES={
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
 pokal:{len:5,shot:2.2,sit:.66,klang:[[523,0],[659,.16],[784,.32],[1047,.5]].map(([f,a],i)=>['triangle',f,f,.9+a,i>2?.7:.16,.09]),fx:FX.pokal,look:t=>[-.28*smooth(t,1.1,1.6),0],arm:(s,t)=>{const q=smooth(t,.8,1.4),h=.04*Math.sin(t*7)*smooth(t,1.6,1.9);return{to:[-.13,mix(-.3,.86+h,q),mix(.66,.2,q)+.3*Math.sin(PI*q)+.35*smooth(t,4.4,4.7)],elbow:[1,-.5,.1],dir:[-.1,1,.1],palm:[-1,0,0]}}}};
/* Wie Mitfahrer in der Nähe antworten: [Emote, Text] */
const REPLY={winken:[['winken','winkt zurück']],jubeln:[['jubeln','jubelt mit'],['daumen','zeigt dir den Daumen hoch']],daumen:[['daumen','zeigt auch den Daumen hoch'],['winken','winkt dir zu']],
 posen:[['jubeln','feuert dich an'],['posen','fährt auch freihändig']],muskeln:[['muskeln','hält dagegen'],['daumen','zeigt dir den Daumen hoch']],herz:[['herz','schickt ein Herz zurück'],['winken','winkt zurück']],handy:[['winken','winkt in dein Handy'],['posen','posiert für dein Foto']],
 applaus:[['jubeln','freut sich über den Applaus'],['applaus','klatscht mit'],['daumen','bedankt sich']],salut:[['salut','salutiert zurück'],['winken','winkt zurück']],kuss:[['herz','schickt ein Herz zurück'],['kuss','wirft einen Kuss zurück'],['facepalm','wird ganz verlegen']],
 gaehnen:[['gaehnen','muss jetzt auch gähnen'],['muskeln','fühlt sich herausgefordert']],facepalm:[['facepalm','kann es auch nicht fassen'],['applaus','klatscht trotzdem']],banane:[['banane','hat auch eine dabei'],['daumen','wünscht guten Appetit']],
 gitarre:[['gitarre','steigt mit ein'],['jubeln','feiert dein Solo']],roboter:[['roboter','tanzt mit'],['facepalm','fasst sich an den Kopf']],konfetti:[['jubeln','feiert mit'],['applaus','klatscht']],pokal:[['applaus','applaudiert dem Champion'],['salut','salutiert vor dem Champion']]};
return{EMOTES,REPLY,props:{handy:phone,banane:banana}}};

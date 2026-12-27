/* Frankfurt am Main in der weiten Welt: Hochhäuser, Alte Oper, Römerberg, Dom, Eiserner Steg und die beiden Ufer.
   frankfurt(...) legt beim Aufbau der Welt nur den Plan fest. Gebaut wird in kleinen Schritten mit build(), sobald der Fahrer in die Nähe kommt.
   Alle Häuser liegen in wenigen großen Netzen mit vier gemeinsamen Materialien, damit die Stadt auch auf dem Handy kaum etwas kostet. Die Türme sind frei nachempfunden und tragen keine Logos. */
self.frankfurt=({T,S,byId,ground,rnd,tree,kit})=>{
const PI=Math.PI,{z:MZ,r:MR}=self.WELT.MAIN,N0=MZ-MR,S0=MZ+MR; // Kaikanten im Norden und im Süden
const Y=5.75,ring=byId.mainring,wall=byId.anlagenring,mid={x:9700,z:-6300},V=(x,y,z=0)=>new T.Vector3(x,y,z);
const ease=(v,a,b)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
const box=(x,z,[a,b,c,d])=>Math.max(a-x,x-b,c-z,z-d); // Abstand zu einem Rechteck, innen negativ
const PFLASTER=[[8890,10560,-6600,-6186],[9290,10420,-6715,-6560],[9350,9450,-6800,-6690],[8890,10560,-6018,-5955]]; // außerhalb liegen Mainwiesen und Wallanlagen
const lots=[];const paved=(x,z)=>x<8700||x>10750||z<-6950||z>-5800?0:1-ease(Math.min(...PFLASTER.map(p=>box(x,z,p))),-6,30);
const built=(x,z,r)=>paved(x,z)>.2||x>8880&&x<10570&&Math.abs(z-MZ)<100||Math.abs(z-MZ)<MR+8+r&&x>8650&&x<10790||x>8700&&x<10750&&z>-6950&&z<-5800&&lots.some(l=>Math.abs(l.x-x)<l.w/2+r+2&&Math.abs(l.z-z)<l.t/2+r+2);

/* ================= Plan ================= */
const way=[ring,wall,byId.apfelwein,byId.feldberg].flatMap(r=>r.P.filter((p,i)=>i%2===0&&Math.hypot(p.x-mid.x,p.z-mid.z)<1300));
const frei=(x,z,w,t,gap=9.2)=>{const R=Math.hypot(w,t)/2;for(const p of way){if(Math.abs(p.x-x)>R+gap||Math.abs(p.z-z)>R+gap)continue;const u=Math.max(0,Math.abs(p.x-x)-w/2),v=Math.max(0,Math.abs(p.z-z)-t/2);if(u*u+v*v<gap*gap)return false}return!lots.some(l=>Math.abs(l.x-x)<(l.w+w)/2+.05&&Math.abs(l.z-z)<(l.t+t)/2+.05)};
const lot=(x,z,w,t,o={},gap)=>{if(!frei(x,z,w,t,gap))return null;const l={x,z,w,t,...o};lots.push(l);return l};
// Hochhäuser: x, z, Breite, Tiefe, Höhe, Form
const TOWERS=[[9275,-6305,30,30,176,'dreieck'],[9392,-6300,34,28,140,'rund'],[9285,-6412,46,24,108,'zwilling'],[9385,-6395,34,34,158,'stufen'],[9280,-6520,30,30,150,'spitze'],[9388,-6500,32,30,124,'versatz'],[9385,-6590,34,26,96,'krone'],
 [9200,-6345,30,42,112,'glatt'],[9195,-6470,34,30,128,'krone'],[9205,-6590,30,30,84,'glatt'],[9470,-6340,30,30,104,'glatt'],[9475,-6450,28,34,132,'stufen'],[9120,-6400,36,28,88,'versatz'],[9470,-6560,32,32,90,'glatt'],[9080,-6290,24,34,66,'glatt'],[9110,-6530,30,30,102,'spitze'],[10440,-6300,34,26,118,'ezb']];
for(const[x,z,w,t,h,form]of TOWERS)lot(x,z,w+6,t+6,{turm:form,h,bw:w,bt:t},8);
const OPER={x:9395,z:-6752},ROEMER={x:9690,z:-6250},DOM={x:9850,z:-6262},STEG=9690;
lot(OPER.x,OPER.z,60,62,{fest:1},8);lot(ROEMER.x,ROEMER.z-12,112,92,{fest:1},8);lot(DOM.x,DOM.z,70,52,{fest:1},8);
// Häuserzeilen beiderseits der Straßen, dahinter eine zweite Reihe
const row=(x0,x1,z,t,face,o={})=>{for(let x=x0;x<x1-9;){const w=11+rnd()*6,h=o.h?o.h+rnd()*3:12.5+Math.floor(rnd()*3)*3.1;if(lot(x+w/2,z,w,t,{h,a:face,...o})||1)x+=w+.04}};
const col=(z0,z1,x,t,face)=>{for(let z=z0;z<z1-9;){const w=11+rnd()*6;lot(x,z+w/2,t,w,{h:12.5+Math.floor(rnd()*3)*3.1,a:face});z+=w+.04}};
row(8960,9640,-6206.5,13,0);row(9742,10540,-6206.5,13,0);row(8900,10560,-5997,13,2);row(8900,10540,-5966,13,2);
row(9420,10290,-6673,13,2);row(9450,10290,-6707,13,0);row(9500,10280,-6640,12,0);row(9560,10280,-6592,12,2);row(9560,10280,-6540,12,0);row(9560,10280,-6486,12,2);row(9560,10280,-6430,12,0);row(9560,10280,-6374,12,2);row(9560,10280,-6322,12,0);
col(-6660,-6210,10283,13,1);col(-6660,-6210,10317,13,3);col(-6660,-6210,9313,13,1);col(-6660,-6210,9347,13,3);
// Platanen an beiden Ufern, Bäume in den Wallanlagen
for(let x=8900;x<10560;x+=17)for(const z of[N0-11,S0+11])if(Math.abs(x-STEG)>14)tree('leaf',{x:x+rnd()*3,z,y:Y-.2,r:rnd()*6,k:.62+rnd()*.16,c:new T.Color().setHSL(.23+rnd()*.05,.3,.86)});
for(let x=8960;x<10500;x+=23)for(const z of[-6178.5,-6025.5])if(frei(x,z,2,2,8)&&Math.abs(x-ROEMER.x)>45)tree('leaf',{x,z,y:Y-.2,r:rnd()*6,k:.7+rnd()*.15,c:new T.Color().setHSL(.24+rnd()*.04,.3,.82)});
for(let i=0;i<700;i++){const x=8900+rnd()*1650,z=-6795+rnd()*580;if(frei(x,z,7,7,8))tree(rnd()<.8?'leaf':'birch',{x,z,y:Y-.25,r:rnd()*6,k:.55+rnd()*.35,c:new T.Color().setHSL(.22+rnd()*.06,.3,.85)})}

/* ================= Bauen ================= */
const build=function*(){
 const{std,tex,paint,merge,tint,watch,glowM,night,strip}=kit();
 /* Vier Bilder: Glasfassade, Hausfassade, Fachwerk, dazu je ein Nachtbild mit erleuchteten Fenstern */
 const wand=(w,h,f)=>{const t=tex(paint(w,h,g=>f(g,0))),n=tex(paint(w/2,h/2,g=>{g.scale(.5,.5);g.fillStyle='#000';g.fillRect(0,0,w,h);f(g,1)}));return[t,n]};
 const wuerfel=(i,j,k=1)=>{const v=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5;return v-Math.floor(v)};
 const glas=wand(256,256,(g,n)=>{if(!n){g.fillStyle='#c9d2d8';g.fillRect(0,0,256,256)}for(let j=0;j<8;j++)for(let i=0;i<8;i++){const q=wuerfel(i,j);if(n){if(q<.34){g.fillStyle=q<.12?'#fff0cc':'#c9a060';g.fillRect(i*32+2,j*32+4,28,21)}}else{const l=g.createLinearGradient(0,j*32,0,j*32+26);l.addColorStop(0,`hsl(204 ${24+q*14}% ${46+q*16}%)`);l.addColorStop(1,`hsl(206 30% ${32+q*12}%)`);g.fillStyle=l;g.fillRect(i*32+1.5,j*32+4,29,22)}}});
 const haus=wand(512,512,(g,n)=>{if(!n){g.fillStyle='#f3efe6';g.fillRect(0,0,512,512);g.fillStyle='rgba(90,70,50,.05)';for(let i=0;i<200;i++)g.fillRect(wuerfel(i,1)*512,wuerfel(i,2)*512,30,3)}for(let j=0;j<4;j++){if(!n){g.fillStyle='rgba(80,65,50,.28)';g.fillRect(0,j*128+122,512,6);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,j*128+118,512,4)}for(let i=0;i<4;i++){const x=i*128+38,y=j*128+24,q=wuerfel(i,j,3);if(n){if(q<.4){g.fillStyle='#ffd795';g.fillRect(x,y,52,78)}}else{g.fillStyle='#d9cfbd';g.fillRect(x-8,y-9,68,94);g.fillStyle='#fdfbf5';g.fillRect(x-3,y-3,58,84);g.fillStyle=q<.3?'#5f7480':'#3c4a54';g.fillRect(x,y,52,78);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x,y,20,78);g.fillStyle='#fdfbf5';g.fillRect(x+24,y,4,78);g.fillRect(x,y+24,52,4)}}}});
 const fach=wand(512,512,(g,n)=>{if(!n){g.fillStyle='#fbf4e4';g.fillRect(0,0,512,512);g.fillStyle='#7a3a2a';for(let j=0;j<4;j++){const y=j*128;g.fillRect(0,y,512,14);g.fillRect(0,y+112,512,9);for(let i=0;i<8;i++)g.fillRect(i*64-5,y,10,128);g.lineWidth=9;g.strokeStyle='#7a3a2a';for(let i=0;i<8;i+=2){g.beginPath();if((i/2+j)%2){g.moveTo(i*64,y+112);g.lineTo(i*64+64,y+12)}else{g.moveTo(i*64,y+12);g.lineTo(i*64+64,y+112)}g.stroke()}}}for(let j=0;j<4;j++)for(let i=1;i<8;i+=2){const x=i*64+12,y=j*128+28,q=wuerfel(i,j,5);if(n){if(q<.5){g.fillStyle='#ffd795';g.fillRect(x,y,40,62)}}else{g.fillStyle='#fffaf0';g.fillRect(x-4,y-4,48,70);g.fillStyle='#46525a';g.fillRect(x,y,40,62);g.fillStyle='#fffaf0';g.fillRect(x+18,y,4,62);g.fillRect(x,y+20,40,4);g.fillRect(x,y+41,40,4)}}});yield;
 const licht=([map,emissiveMap],o)=>{const m=std(0xffffff,{map,emissiveMap,emissive:0xffffff,emissiveIntensity:night()*.95,vertexColors:true,...o});glowM.push(m);return m};
 const mats=[licht(glas,{roughness:.3,metalness:.25,envMapIntensity:1}),licht(haus,{roughness:.9}),licht(fach,{roughness:.9}),std(0xffffff,{vertexColors:true,roughness:.85,side:T.DoubleSide})],KACHEL=[[26,28],[12,12.6],[9.6,11.6]];
 const heaps=new Map(),put=(k,g,fern)=>{g=g.index?g.toNonIndexed():g;const b=(g.computeBoundingBox(),g.boundingBox),key=fern?'fern':Math.floor((b.min.x+b.max.x)/1100)+','+(b.min.z>MZ?1:0);if(!heaps.has(key))heaps.set(key,[[],[],[],[]]);heaps.get(key)[k].push(g)};
 // Wände bekommen die Textur nach ihrer wahren Größe: u läuft um den Körper, v nach oben
 const haut=(g,k,y0=Y)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),[a,b]=KACHEL[k];for(let i=0;i<p.count;i++){const q=Math.abs(n.getY(i))>.7;u[i*2]=q?.01:(Math.abs(n.getX(i))>Math.abs(n.getZ(i))?p.getZ(i):p.getX(i))/a;u[i*2+1]=q?.005:(p.getY(i)-y0)/b}g.setAttribute('uv',new T.BufferAttribute(u,2));return g};
 const kiste=(w,h,t,x,y,z)=>new T.BoxGeometry(w,h,t).translate(x,y+h/2,z),stab=(a,b,h,x,y,z,n=16)=>new T.CylinderGeometry(a,b,h,n).translate(x,y+h/2,z);
 const prisma=(pts,h,x,y,z)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).rotateX(-PI/2).translate(x,y,z)};
 const dach=(w,t,h,x,y,z,laengs=true)=>{const a=(laengs?w:t)/2,b=(laengs?t:w)/2+.5,g=new T.BufferGeometry(),v=[-a,0,b,a,0,b,a,h,0,-a,0,b,a,h,0,-a,h,0,a,0,-b,-a,0,-b,-a,h,0,a,0,-b,-a,h,0,a,h,0,a,0,b,a,0,-b,a,h,0,-a,0,-b,-a,0,b,-a,h,0];g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();if(!laengs)g.rotateY(PI/2);return g.translate(x,y,z)};
 const rot='#a8503c',stein='#b8685a',sand='#d8c4a0',dunkel='#4a4f55',any=a=>a[rnd()*a.length|0];

 /* Hochhäuser */
 for(const l of lots)if(l.turm){const{x,z,h,bw:w,bt:t}=l,f=any(['#e4eef4','#c8d8e4','#f2f4f2','#b8ccd8','#dce4e0']),g=(q,c=f)=>put(0,haut(tint(q,c),0),1),s=(q,c='#e8ecec')=>put(3,tint(q,c),1);
  s(kiste(w+5,.5,t+5,x,Y-.2,z),'#a8a49c');
  if(l.turm==='dreieck'){const p=[];for(let k=0;k<3;k++){const a=k*2.094+.52;for(let e=-3;e<=3;e++)p.push([Math.cos(a+e*.13)*w*.66,Math.sin(a+e*.13)*w*.66])}g(prisma(p,h,x,Y,z),'#dfe9ea');for(let k=0;k<3;k++){const a=k*2.094+.52;s(stab(4,4,h+[16,8,2][k],x+Math.cos(a)*w*.56,Y,z+Math.sin(a)*w*.56,12),'#eef0ea')}s(stab(.4,1,44,x+w*.3,Y+h+14,z+5,8),'#f4d23c')}
  else if(l.turm==='rund'){g(stab(w*.42,w*.42,h,x-5,Y,z,28),'#c4dcec');g(kiste(w*.6,h*.86,t*.8,x+9,Y,z));s(stab(w*.44,w*.44,2,x-5,Y+h,z,28));for(let k=0;k<6;k++)s(stab(.5,.6,6,x-5,Y+h+2+k*6,z,8),k%2?'#ffffff':'#d8382c')}
  else if(l.turm==='zwilling'){for(const e of[-1,1]){const X=x+e*w*.29,b=w*.23;g(prisma([[-b,-t/2+5],[-b+5,-t/2],[b-5,-t/2],[b,-t/2+5],[b,t/2-5],[b-5,t/2],[-b+5,t/2],[-b,t/2-5]],h-(e>0?0:5),X,Y,z),'#b8d0e0')}g(kiste(w,14,t,x,Y,z),'#b8d0e0')}
  else if(l.turm==='stufen'){g(kiste(w,h*.55,t,x,Y,z));g(kiste(w*.78,h*.3,t*.78,x,Y+h*.55,z));g(kiste(w*.52,h*.15,t*.52,x,Y+h*.85,z));s(stab(.3,.6,16,x,Y+h,z,6))}
  else if(l.turm==='spitze'){const c='#d89a84';g(kiste(w,h*.68,t,x,Y,z),c);g(stab(w*.46,w*.46,h*.14,x,Y+h*.68,z,28),c);const q=new T.ConeGeometry(w*.55,h*.2,4).rotateY(PI/4).translate(x,Y+h*.92,z);s(q,'#8fa8b4')}
  else if(l.turm==='versatz'){const c='#eef0ee';g(kiste(w,h*.42,t,x,Y,z),c);g(kiste(w,h*.16,t,x+5,Y+h*.42,z+4),c);g(kiste(w,h*.42,t,x,Y+h*.58,z),c)}
  else if(l.turm==='krone'){g(kiste(w,h,t,x,Y,z),'#e8dcc8');for(let k=0;k<7;k++){const a=PI*k/6;s(kiste(1.2,9,1.2,x+Math.cos(a)*w*.4,Y+h,z+Math.sin(a)*t*.4),'#e8dcc8')}s(kiste(w*.9,1.4,3,x,Y+h+8.5,z+t*.35),'#e8dcc8')}
  else if(l.turm==='ezb'){const q=(e,H)=>prisma([[-w*.42,-t*.3],[w*.42,-t*.42],[w*.36,t*.3],[-w*.3,t*.42]],H,x+e*w*.1,Y,z+e*t*.45);g(q(-1,h),'#a8c4d4');g(q(1,h*.9),'#b8d4e0');s(kiste(10,3,14,x,Y+h*.4,z));s(kiste(10,3,14,x,Y+h*.7,z));put(1,haut(tint(kiste(110,15,18,x-6,Y,z+48),'#c89a7a'),1),1)}
  else{g(kiste(w,h,t,x,Y,z));s(kiste(w*.6,4,t*.6,x,Y+h,z),'#9aa4aa')}yield}

 /* Häuserzeilen: Gründerzeit mit Mansarddach */
 let n=0;for(const l of lots){if(l.turm||l.fest)continue;if(++n%24===0)yield;const{x,z,w,t,h}=l,c=any(['#f6ead2','#efe0c4','#e8c8b0','#dfe4dc','#f2d8a8','#e4b8a0','#f7f3ea','#d8dcd8']),quer=l.a%2===1,d=any(['#5a5f66','#6a5048','#4f565c','#84503f']);
  put(1,haut(tint(kiste(w,h,t,x,Y-.2,z),c),1,Y-.2));put(3,tint(kiste(w+.5,.5,t+.6,x,Y+h-.3,z),'#efe8da'));put(3,tint(dach(w,t,4.6,x,Y+h+.1,z,!quer),d));
  // Läden im Erdgeschoss, wo die Straße vorbeiführt
  if(way.some(p=>Math.abs(p.x-x)<24&&Math.abs(p.z-z)<24)){const r=l.a*PI/2,b=quer?t:w,e=(quer?w:t)/2,m=any(['#a8483c','#3f6a5a','#3f5f80','#c8963c','#efe8da']),v=(g,c)=>put(3,tint(g.rotateY(r).translate(x,Y,z),c));
   v(kiste(b-.1,3.5,.3,0,-.1,e+.1),'#c4b8a4');v(kiste(b*.32,2.3,.14,-b*.27,.5,e+.26),'#3a464c');v(kiste(b*.32,2.3,.14,b*.27,.5,e+.26),'#3a464c');v(kiste(1.4,2.7,.14,0,0,e+.26),'#4a3428');v(kiste(b*.8,.12,1.3,0,3,e+.8),m)}
  if(rnd()<.6)put(3,tint(kiste(1,3,1.2,x+(quer?1.5:w*.3),Y+h+2.6,z+(quer?w*.2:1.5)),'#8a5a48'))}yield;

 /* Römerberg: drei Treppengiebel, gegenüber Fachwerk, in der Mitte der Brunnen */
 {const{x,z}=ROEMER;put(3,tint(kiste(78,.25,50,x,Y-.12,z+6),'#b8a894'));
  [[-1,11],[0,12.5],[1,11]].forEach(([e,b],k)=>{const Z=z+6+e*12.4,X=x-46,c=['#d8a08c','#e0a890','#d8a08c'][k];put(1,haut(tint(kiste(16,13.5,b,X,Y,Z),c),1));for(let i=0;i<5;i++)put(1,haut(tint(kiste(1.6,2.4,b*(1-i*.19),X+7.2,Y+13.5+i*2.3,Z),c),1));put(3,tint(dach(b,15,11,X-.8,Y+13.4,Z,false).translate(0,0,0),'#5f4a44'));for(let i=0;i<5;i++)for(const s of i?[-1,1]:[-1,1])put(3,tint(kiste(1.9,.5,1.5,X+7.2,Y+15.9+i*2.3,Z+s*(b*(1-i*.19)/2-.6)),'#a85848'));for(const s of[-1,0,1])put(3,tint(kiste(.4,4,2.2,X+8,Y,Z+s*3.5),'#3a2c28'))});
  put(3,tint(kiste(2.4,.4,10,x-37,Y+5.6,z+6),'#a85848'));put(3,tint(kiste(.25,1.1,10,x-35.9,Y+6,z+6),'#a85848'));for(const[s,c]of[[-1,'#d8382c'],[0,'#ffffff'],[1,'#d8382c']]){put(3,tint(kiste(.12,.12,4,x-34.6,Y+9.4,z+6+s*3.4).rotateY(0),'#d8d8d8'));put(3,tint(kiste(.1,3.2,1.8,x-35.2,Y+6.2,z+6+s*3.4),c))}
  for(let i=0;i<6;i++){const w=8.2+i%3*.8,Z=z-17+i*9.2,h=10.8+i%2*2.9+(i===2?2.9:0),X=x+46,c=['#fff4e0','#f7dcc0','#fff8ec','#f0d0b0','#fff4e0','#f4e0c4'][i];put(2,haut(tint(kiste(13,3.2,w,X+.6,Y,Z),'#e8d8bc'),2,Y-1));put(2,haut(tint(kiste(14,h-3.2,w,X,Y+3.2,Z),c),2));const g=dach(14.6,w,9,X,Y+h,Z);put(3,tint(g,(a,b)=>'#5a4640'));put(2,haut(tint(new T.CylinderGeometry(.01,w*.71,8.6,4,1).rotateY(PI/4).scale(.12,1,1).translate(X-7,Y+h+4.3,Z),c),2))}
  for(let k=0;k<3;k++)put(3,tint(stab(3.6-k*.9,3.8-k*.9,.5,x-4,Y+k*.45,z+8,8),'#c8887a'));put(3,tint(stab(.35,.5,3,x-4,Y+1.2,z+8,8),'#c8887a'));put(3,tint(kiste(.6,1.9,.5,x-4,Y+4.2,z+8),'#4f6a5c'));put(3,tint(new T.SphereGeometry(.32,8,6).translate(x-4,Y+6.4,z+8),'#4f6a5c'));
  // Paulskirche: rund, mit Turm
  put(1,haut(tint(stab(13,13,13,x-20,Y,z-42,28).scale(1,1,1),'#d8937c'),1));put(3,tint(stab(5,13.6,4.5,x-20,Y+13,z-42,28),'#66727a'));put(1,haut(tint(kiste(8,25,8,x-20,Y,z-28),'#d8937c'),1));put(3,tint(stab(2.4,4.2,6,x-20,Y+25,z-28,8),'#66727a'))}yield;

 /* Dom: Schiff und Turm aus rotem Sandstein */
 {const{x,z}=DOM,k='#b0604e',fenster=(X,y,Z,w,h,quer)=>{put(3,tint(kiste(quer?.3:w,h,quer?w:.3,X,y,Z),'#3f3038'));const g=new T.CylinderGeometry(w/2,w/2,.3,12).rotateX(PI/2);if(quer)g.rotateY(PI/2);put(3,tint(g.translate(X,y+h,Z),'#3f3038'))};
  put(3,tint(kiste(44,17,14,x+10,Y,z),k));put(3,tint(dach(44,14,11,x+10,Y+17,z),'#59606a'));put(3,tint(kiste(13,17,38,x+14,Y,z),k));put(3,tint(dach(13,38,11,x+14,Y+17,z,false),'#59606a'));for(let i=0;i<4;i++)for(const s of[-1,1]){fenster(x-6+i*4.4,Y+4,z+s*7.1,1.9,8);put(3,tint(kiste(.9,15,1.8,x-8.2+i*4.4,Y,z+s*7.6),'#9a5040'))}
  put(3,tint(kiste(14,30,14,x-19,Y,z),k));for(const a of[-1,1])for(const b of[-1,1]){put(3,tint(kiste(2.6,34,2.6,x-19+a*6.6,Y,z+b*6.6),'#9a5040'));put(3,tint(new T.ConeGeometry(1.9,6,4).rotateY(PI/4).translate(x-19+a*6.6,Y+37,z+b*6.6),'#9a5040'))}
  for(const s of[-1,1]){fenster(x-19,Y+12,z+s*7.1,3,12);fenster(x-19+s*7.1,Y+12,z,3,12,true)}put(3,tint(stab(5.4,6,18,x-19,Y+30,z,8),k));for(let i=0;i<8;i++){const a=(i+.5)*PI/4;put(3,tint(kiste(.8,20,.8,x-19+Math.cos(a)*6,Y+30,z+Math.sin(a)*6),'#9a5040'));put(3,tint(new T.ConeGeometry(.7,4,4).translate(x-19+Math.cos(a)*6,Y+52,z+Math.sin(a)*6),'#9a5040'))}
  put(3,tint(new T.LatheGeometry([[5.5,0],[5,3],[3.6,6],[1.8,8.4],[1.5,9],[1.5,13],[.9,15],[.15,16.5],[.1,20]].map(p=>new T.Vector2(...p)),8).translate(x-19,Y+48,z),'#a8584a'))}yield;

 /* Alte Oper: Front nach Süden zur Straße */
 {const{x,z}=OPER,c='#e4d4b4',e='#cdb892';put(3,tint(kiste(52,.8,12,x,Y-.2,z+30),'#c8bca8'));put(3,tint(kiste(44,19,48,x,Y,z),c));put(3,tint(kiste(26,8,40,x,Y+19,z-2),c));put(3,tint(dach(26,42,8,x,Y+27,z-2,false),'#6f8f84'));put(3,tint(dach(24,5,6,x,Y+19,z+23,true).translate(0,0,0),c));
  put(3,tint(kiste(45,1,49,x,Y+9,z),e));put(3,tint(kiste(45.4,1.2,49.4,x,Y+18.4,z),e));for(let i=0;i<7;i++)for(const[y,h]of[[.4,5.6],[10.6,5]]){const X=x-18+i*6;put(3,tint(kiste(3,h,.4,X,Y+y,z+24.1),'#3f3a38'));put(3,tint(new T.CylinderGeometry(1.5,1.5,.4,14).rotateX(PI/2).translate(X,Y+y+h,z+24.1),'#3f3a38'));put(3,tint(stab(.45,.5,8.4,X+3,Y+(y>9?10:.4),z+24.6,10),'#f0e4cc'))}
  for(let i=0;i<7;i++)for(const s of[-1,1])for(const y of[2,11])put(3,tint(kiste(.4,5,2.6,x+s*22.1,Y+y,z-18+i*6),'#3f3a38'));put(3,tint(kiste(3,2.4,3,x,Y+34.4,z+17),'#e8dcc4'));put(3,tint(new T.ConeGeometry(1.4,4.4,6).translate(x,Y+39,z+17),'#5f8f80'));
  for(let k=0;k<3;k++)put(3,tint(stab(6-k*2.2,6.2-k*2.2,.6,x+34,Y+k*.9,z+34,20),k===2?'#8fc0d0':'#cfc6b6'))}yield;

 /* Kaimauern, Uferweg und die Straßenbrücken an beiden Enden */
 {const m='#b87f6a',x0=8650,x1=10790,B=[8800,10640];for(const s of[-1,1]){const zk=MZ+s*(MR-3);for(let x=x0;x<x1;x+=107)put(3,tint(kiste(107,10,6,x+53.5,Y-9.85,zk),(a,b)=>b>Y-.6?'#d0c4b0':m));
   for(let x=x0+60;x<x1-60;x+=36)put(3,tint(kiste(36,.09,.09,x+18,Y+1,MZ+s*(MR-5.6)),'#3f484c'));for(let x=x0+60;x<x1-60;x+=6)put(3,tint(kiste(.08,1,.08,x,Y,MZ+s*(MR-5.6)),'#3f484c'))}
  const con=std(0xc98a74,{roughness:.9,side:T.DoubleSide}),keep=i=>{const p=ring.P[i%ring.N];return Math.abs(p.z-MZ)<MR+5};
  for(const e of[[[-6.4,.05,0],[-4.02,.05,1]],[[4.02,.05,0],[6.4,.05,1]],[[-6.4,-1.3,0],[-6.4,.05,1]],[[6.4,.05,0],[6.4,-1.3,1]],[[6.4,-1.3,0],[-6.4,-1.3,1]],[[-6.4,.05,0],[-6.4,1.05,1]],[[6.4,1.05,0],[6.4,.05,1]],[[-6.4,1.05,0],[-6.1,1.05,1]],[[6.1,1.05,0],[6.4,1.05,1]],[[-6.1,1.05,0],[-6.1,.05,1]],[[6.1,.05,0],[6.1,1.05,1]]])strip(e,con,4,{keep,max:2600,sink:0},ring);
  for(const X of B)for(const o of[-32,0,32]){const p=ring.P.reduce((a,p)=>Math.hypot(p.x-X,p.z-MZ-o)<Math.hypot(a.x-X,a.z-MZ-o)?p:a);put(3,tint(kiste(12.4,p.y+3.7,4,X,-5,MZ+o),m));put(3,tint(stab(2,2,p.y+3.2,X-6.2,-5,MZ+o,10),m));put(3,tint(stab(2,2,p.y+3.2,X+6.2,-5,MZ+o,10),m))}}yield;

 /* Eiserner Steg: genietete Fachwerkbrücke für Fußgänger, in Bögen über den Main */
 {const c='#5a7a70',X=STEG,H=9.6,L=MR+7,st=(a,b,r=.16)=>{const l=a.distanceTo(b),g=new T.BoxGeometry(r*2,l,r*2).translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()));put(3,tint(g.translate(a.x,a.y,a.z),c))};
  put(3,tint(kiste(4.6,.35,L*2,X,H-.35,MZ),'#8a7a64'));for(const q of[-26,26])for(const s of[-1,1])put(3,tint(kiste(1.6,H+4.6,3,X+s*2.6,-5,MZ+q),'#b87f6a'));
  const top=z=>{const u=Math.abs(z);return H+1.5+(u<26?7.2*Math.pow(u/26,2):7.2*Math.pow(Math.max(0,1-(u-26)/(L-26)),1.6))},n=28;for(const s of[-1,1]){const x=X+s*2.5;for(let i=0;i<n;i++){const a=-L+i*2*L/n,b=a+2*L/n;st(V(x,top(a),MZ+a),V(x,top(b),MZ+b),.24);st(V(x,H,MZ+a),V(x,H,MZ+b),.2);st(V(x,H,MZ+a),V(x,top(a),MZ+a));i%2?st(V(x,H,MZ+a),V(x,top(b),MZ+b),.11):st(V(x,top(a),MZ+a),V(x,H,MZ+b),.11)}}
  for(const q of[-26,26]){st(V(X-2.5,top(26),MZ+q),V(X+2.5,top(26),MZ+q),.3);for(const s of[-1,1])put(3,tint(new T.ConeGeometry(.5,2.4,4).translate(X+s*2.5,top(26)+1.2,MZ+q),c))}
  for(const s of[-1,1]){for(let i=0;i<13;i++)put(3,tint(kiste(3,.3,.62,X+3.9,Y+i*.3,MZ+s*(L+1)).translate(i*.6-4,0,0),'#a89a88'));put(3,tint(kiste(5,H-Y,3.4,X,Y-.2,MZ+s*(L-.4)),'#b87f6a'))}}yield;

 /* Ausflugsschiffe */
 for(const[x,o,k]of[[9420,-20,1],[9930,16,1.15],[10260,-24,.9]]){const z=MZ+o,p=[];for(let i=0;i<=8;i++){const t=i/8;p.push([-17+34*t,3*Math.sqrt(Math.min(1,(1-t)*4.5))])}const q=[...p,...p.slice(0,-1).reverse().map(a=>[a[0],-a[1]])];const g=[[prisma(q,2.3,0,-.5,0),'#f4f4f0'],[prisma(q,.25,0,1.8,0),'#3f7f9a'],[kiste(22,2.3,4.6,-3,2,0),'#ffffff'],[kiste(21,1.1,4.7,-3,2.7,0),'#3a4a54'],[kiste(23,.2,5,-3,4.3,0),'#e8e8e4'],[kiste(3.4,2.1,3.2,5,4.4,0),'#f4f4f0']];for(const[e,c]of g)put(3,tint(e.scale(k,k,k).translate(x,0,z),c))}yield;

 for(const[key,h]of heaps){for(let k=0;k<4;k++){if(!h[k].length)continue;const g=merge(h[k]);g.computeBoundingSphere();const m=new T.Mesh(g,mats[k]),q=g.boundingSphere;m.castShadow=key!=='fern'||k===0;m.receiveShadow=true;S.add(m);watch(m,q.center.x,q.center.z,q.radius,key==='fern'?4300:k===3?1900:2300);yield}}};
let begun=false;
return{x:mid.x,z:mid.z,paved,built,lots,get begun(){return begun},build:()=>{begun=true;return build()}}};

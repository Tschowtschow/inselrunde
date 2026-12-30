/* Frankfurt am Main in der weiten Welt: Hochhäuser, Alte Oper, Römerberg, Dom, Eiserner Steg und die beiden Ufer.
   frankfurt(...) legt beim Aufbau der Welt nur den Plan fest. Gebaut wird in kleinen Schritten mit build(), sobald der Fahrer in die Nähe kommt.
   Alle Häuser liegen in wenigen großen Netzen mit vier gemeinsamen Materialien, damit die Stadt auch auf dem Handy kaum etwas kostet. Die Türme sind frei nachempfunden und tragen keine Logos. */
self.frankfurt=({T,S,byId,ground,rnd,tree,kit})=>{
const PI=Math.PI,{z:MZ,r:MR}=self.WELT.MAIN,N0=MZ-MR,S0=MZ+MR; // Kaikanten im Norden und im Süden
const Y=5.75,ring=byId.mainring,wall=byId.anlagenring,mid={x:9700,z:-6300},V=(x,y,z=0)=>new T.Vector3(x,y,z);
const ease=(v,a,b)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
const box=(x,z,[a,b,c,d])=>Math.max(a-x,x-b,c-z,z-d); // Abstand zu einem Rechteck, innen negativ
const PFLASTER=[[8890,10560,-6201,-6186],[9330,10300,-6715,-6560],[9335,9452,-6785,-6690],[8890,10560,-6018,-6003]]; // Straßen und Plätze zwischen den Vierteln, außerhalb liegen Mainwiesen und Wallanlagen
// Umrisse der Viertel mit geschlossenen Häuserblöcken
const VIERTEL=[
 [[9340.5,-6200.5],[10289.5,-6200.5],[10289.5,-6590],[10282,-6634],[10264,-6660],[10238,-6677],[10200,-6679.5],[9440,-6679.5],[9394,-6677],[9365,-6663],[9346,-6637],[9340.5,-6600]],
 [[10310.5,-6200.5],[10585,-6200.5],[10570,-6450],[10480,-6620],[10310.5,-6655]],
 [[8985,-6200.5],[9319.5,-6200.5],[9319.5,-6645],[9210,-6690],[9060,-6610],[8995,-6400]],
 [[9447,-6700.5],[9849,-6700.5],[9868,-6836],[9850,-6905],[9640,-6920],[9470,-6850]],
 [[9871,-6700.5],[10236,-6700.5],[10290,-6780],[10160,-6880],[9930,-6890],[9895,-6832]],
 [[8860,-6003.5],[8880,-5890],[9100,-5815],[9600,-5775],[10200,-5805],[10560,-5885],[10580,-6003.5]]].map(R=>R.reverse());
const lots=[];const paved=(x,z)=>x<8700||x>10750||z<-6950||z>-5800?0:1-ease(Math.min(...PFLASTER.map(p=>box(x,z,p)),...VIERTEL.map(R=>Math.max(...R.map((a,i)=>{const b=R[(i+1)%R.length];return((b[1]-a[1])*(x-a[0])-(b[0]-a[0])*(z-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1])})))),-6,30);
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
lot(OPER.x,OPER.z,60,62,{fest:1},8);lot(ROEMER.x,ROEMER.z-12,112,88,{fest:1},8);lot(DOM.x+4,DOM.z,66,46,{fest:1},8);lot(10434,-6252,118,24,{fest:1},8);
/* Häuserblöcke: Jedes Viertel wird in unregelmäßige Vielecke geteilt, dazwischen liegen Gassen. Die Häuser stehen geschlossen am Rand, in der Mitte bleibt ein Hof.
   Ein Vieleck ist eine Liste von Ecken [x, z, k], k ist die Nummer der Kante bis zur nächsten Ecke */
const clip=(P,nx,nz,c,k)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],d=nx*a[0]+nz*a[1]-c,e=nx*b[0]+nz*b[1]-c,t=d/(d-e);if(d<=0)o.push(a);if(d<=0!==e<=0)o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,d<=0?k:a[2]])}return o};
const area=P=>P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const inset=(P,f)=>{let Q=P;P.forEach((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01||Q.length<3)return;const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;Q=clip(Q,nx,nz,nx*a[0]+nz*a[1]-f(a[2]),a[2])});return Q.length>2?Q:null}; // Ecken im Uhrzeigersinn der Karte, die Kanten rücken um f(k) nach innen
const seite=(P,k)=>{const i=P.findIndex(a=>a[2]===k);return i<0?null:[P[i],P[(i+1)%P.length]]};
const alt=(x,z)=>Math.hypot((x-9770)/210,(z+6290)/135)<1; // Altstadt: kleine Häuser, enge Gassen
const blocks=[];VIERTEL.forEach((R,v)=>{R=R.map((p,i)=>[...p,-1-i]);const xs=R.map(p=>p[0]),zs=R.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs),w=Math.max(...xs)-x0,t=Math.max(...zs)-z0,seeds=[];
 const inside=(x,z)=>R.every((a,i)=>{const b=R[(i+1)%R.length];return(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>=0});
 for(let n=0;n<w*t/90;n++){const x=x0+rnd()*w,z=z0+rnd()*t;if(!inside(x,z))continue;const d=alt(x,z)?46:v===5?64:72;if(!seeds.some(s=>Math.hypot(s[0]-x,s[1]-z)<Math.min(d,s[2])))seeds.push([x,z,d])}
 seeds.forEach((s,i)=>{let P=R;seeds.forEach((q,j)=>{if(i===j||P.length<3)return;const nx=q[0]-s[0],nz=q[1]-s[1];if(nx*nx+nz*nz<9e4)P=clip(P,nx,nz,(q[0]*q[0]+q[1]*q[1]-s[0]*s[0]-s[1]*s[1])/2,j)});if(P.length<3)return;
  const old=alt(s[0],s[1]),B=inset(P,k=>k<0?0:old?3.6:6.4);if(!B||area(B)<260)return;const tief=old?9:12,Q=inset(B,()=>tief);blocks.push({x:s[0],z:s[1],v,old,P,B,Q});
  if(Q&&area(Q)>160&&!lots.some(l=>Math.abs(l.x-s[0])<l.w/2+9&&Math.abs(l.z-s[1])<l.t/2+9)){const n=Math.min(7,area(Q)/200+1|0);for(let k=0;k<n;k++){const a=Q[rnd()*Q.length|0],f=.25+rnd()*.35;tree(rnd()<.75?'leaf':'birch',{x:s[0]+(a[0]-s[0])*f,z:s[1]+(a[1]-s[1])*f,y:Y-.1,r:rnd()*6,k:.42+rnd()*.25,c:new T.Color().setHSL(.22+rnd()*.06,.3,.85)})}}})});
// Platanen an beiden Ufern und an den Straßen, Bäume in den Wallanlagen, auf den Plätzen und zwischen den Türmen
const baum=(x,z,k=.62,g=7)=>{if(frei(x,z,2,2,g))tree('leaf',{x,z,y:Y-.2,r:rnd()*6,k:k+rnd()*.15,c:new T.Color().setHSL(.23+rnd()*.05,.3,.84)})};
for(let x=8900;x<10560;x+=17)for(const z of[N0-11,S0+11])if(Math.abs(x-STEG)>14)baum(x+rnd()*3,z);
for(let x=8960;x<10500;x+=23)for(const z of[-6178.5,-6025.5])if(Math.abs(x-ROEMER.x)>30)baum(x,z,.7);
for(const[x,z,a]of[[9352,-6722,0],[9352,-6738,0],[9352,-6754,0],[9352,-6770,0],[9437,-6716,0],[9437,-6732,0],[9437,-6748,0],[9437,-6764,0],[9340,-6722,0],[9340,-6746,0],[9340,-6770,0],[9640,-6212,0],[9655,-6212,0],[9726,-6212,0],[9741,-6212,0]])baum(x,z,.6,6);
for(const l of lots)if(l.turm)for(const s of[-1,1])for(const e of[-1,1])if(rnd()<.8)baum(l.x+s*(l.w/2+3.5),l.z+e*l.t*.3,.42);
const rasen=[];{const da=[],frei_=VIERTEL.map(R=>R.map((a,i)=>{const b=R[(i+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/l,-(b[0]-a[0])/l,a[0],a[1]]}));for(let i=0;i<1500;i++){const x=9300+rnd()*1060,z=-6800+rnd()*150;if(paved(x,z)>.45&&Math.abs(x-OPER.x)+Math.abs(z+6735)>62&&!da.some(p=>Math.hypot(p[0]-x,p[1]-z)<9)&&frei_.every(R=>Math.max(...R.map(q=>q[0]*(x-q[2])+q[1]*(z-q[3])))>3)){da.push([x,z]);if(frei(x,z,2,2,8)){baum(x,z,.5,8);if(frei(x,z,8,8,5))rasen.push([x,z,3.4+rnd()*1.4])}}}} // Restflächen an den Straßen
for(let i=0;i<420;i++){const x=8900+rnd()*430,z=-6830+rnd()*200;if(!blocks.some(b=>Math.hypot(b.x-x,b.z-z)<44))baum(x,z,.6,8)}

/* ================= Bauen ================= */
const build=function*(){
 const{std,vertieft,tex,paint,merge,dicht,tint,watch,glowM,night,strip,place,bulbM,poolM,join}=kit();
 /* Vier Bilder: Glasfassade, Hausfassade, Fachwerk, dazu je ein Nachtbild mit erleuchteten Fenstern */
 const schein=(i,j,k)=>{const c=[[255,215,149],[255,184,100],[255,232,190],[255,160,84],[196,214,255]][wuerfel(i,j,k+60)*5|0],h=.45+.55*wuerfel(i,j,k+61);return`rgb(${c.map(v=>v*h|0)})`}; // jedes Fenster eigener Ton und eigene Helligkeit
 const wand=(w,h,f)=>{const t=tex(paint(w,h,g=>f(g,0))),n=tex(paint(w/2,h/2,g=>{g.scale(.5,.5);g.fillStyle='#000';g.fillRect(0,0,w,h);f(g,1)}));return[t,n]};
 const wand2=(...a)=>{const b=wand(...a);for(const t of b)t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return b};
 const wuerfel=(i,j,k=1)=>{const v=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5;return v-Math.floor(v)};
 const glasT=paint(256,256,g=>{g.fillStyle='#c9d2d8';g.fillRect(0,0,256,256);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const q=wuerfel(i,j),l=g.createLinearGradient(0,j*32,0,j*32+26);l.addColorStop(0,`hsl(204 ${24+q*14}% ${46+q*16}%)`);l.addColorStop(1,`hsl(206 30% ${32+q*12}%)`);g.fillStyle=l;g.fillRect(i*32+1.5,j*32+4,29,22)}});
 /* Nachts ist ein Hochhaus überwiegend dunkel. Licht brennt in Gruppen nebeneinander und nach Stockwerken verschieden: leer, ein paar Büros, selten ein ganzes Geschoss. Das Bild deckt zwei Kacheln in der Breite und vier in der Höhe,
    sonst wiederholt es sich in der Ferne als Muster. Fenster in Stockwerk j, Spalte i, je 16 mal 16 Bildpunkte */
 const glas=[tex(glasT),tex(paint(256,512,g=>{g.fillStyle='#000';g.fillRect(0,0,256,512);const TON=[[255,200,118],[255,176,92],[255,224,172],[196,218,255]];
  for(let j=0;j<32;j++){const e=wuerfel(j,3,11),voll=e>.93,an=voll?1:e<.4?.05:e<.72?.28:.5,t=voll?3:wuerfel(j,5,12)*3|0;
   for(let i=0;i<16;i++){const b=i>>1,an_=wuerfel(b,j,13)<an&&wuerfel(i,j,14)<.84||voll&&i>2;if(!an_)continue;
    const h=(voll?.55:.55+.45*wuerfel(b,j,15))*(.85+.15*wuerfel(i,j,16)),c=wuerfel(i,j,17)<.12?TON[3]:TON[t],y=j*16+2,roll=wuerfel(i,j,18)<.3?3:0; // roll: halb heruntergelassener Rollladen
    const l=g.createLinearGradient(0,y,0,y+11);l.addColorStop(0,`rgb(${c.map(v=>v*h|0)})`);l.addColorStop(1,`rgb(${c.map(v=>v*h*.72|0)})`);g.fillStyle=l;g.fillRect(i*16+1,y+roll,14,11-roll)}}}))];glas[1].repeat.set(.5,.25);
 const haus=wand(512,512,(g,n)=>{if(!n){g.fillStyle='#f3efe6';g.fillRect(0,0,512,512);g.fillStyle='rgba(90,70,50,.05)';for(let i=0;i<200;i++)g.fillRect(wuerfel(i,1)*512,wuerfel(i,2)*512,30,3)}for(let j=0;j<4;j++){if(!n){g.fillStyle='rgba(80,65,50,.28)';g.fillRect(0,j*128+122,512,6);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,j*128+118,512,4)}for(let i=0;i<4;i++){const x=i*128+38,y=j*128+24,q=wuerfel(i,j,3);if(n){if(q<.42){g.fillStyle=schein(i,j,3);g.fillRect(x,y,52,78);if(wuerfel(i,j,63)<.3){g.fillStyle='#000';g.fillRect(x,y,52,26)}}} // eine Spalte ist das Treppenhaus
else{g.fillStyle='#d9cfbd';g.fillRect(x-8,y-9,68,94);g.fillStyle='#fdfbf5';g.fillRect(x-3,y-3,58,84);g.fillStyle=q<.3?'#5f7480':'#3c4a54';g.fillRect(x,y,52,78);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x,y,20,78);g.fillStyle='#fdfbf5';g.fillRect(x+24,y,4,78);g.fillRect(x,y+24,52,4);g.fillStyle='rgba(20,14,8,.45)';g.fillRect(x,y,52,8);g.fillRect(x,y+8,6,70);g.fillStyle='rgba(60,40,20,.28)';g.fillRect(x-8,y+85,72,7)}}}});
 const fach=wand(512,512,(g,n)=>{if(!n){g.fillStyle='#fbf4e4';g.fillRect(0,0,512,512);g.fillStyle='#7a3a2a';for(let j=0;j<4;j++){const y=j*128;g.fillRect(0,y,512,14);g.fillRect(0,y+112,512,9);for(let i=0;i<8;i++)g.fillRect(i*64-5,y,10,128);g.lineWidth=9;g.strokeStyle='#7a3a2a';for(let i=0;i<8;i+=2){g.beginPath();if((i/2+j)%2){g.moveTo(i*64,y+112);g.lineTo(i*64+64,y+12)}else{g.moveTo(i*64,y+12);g.lineTo(i*64+64,y+112)}g.stroke()}}}for(let j=0;j<4;j++)for(let i=1;i<8;i+=2){const x=i*64+12,y=j*128+28,q=wuerfel(i,j,5);if(n){if(q<.48){g.fillStyle=schein(i,j,5);g.fillRect(x,y,40,62)}}else{g.fillStyle='#fffaf0';g.fillRect(x-4,y-4,48,70);g.fillStyle='#46525a';g.fillRect(x,y,40,62);g.fillStyle='#fffaf0';g.fillRect(x+18,y,4,62);g.fillRect(x,y+20,40,4);g.fillRect(x,y+41,40,4)}}});yield;
 const grund=wand(512,512,(g,n)=>{if(!n){g.fillStyle='#f4eee2';g.fillRect(0,0,512,512);g.fillStyle='rgba(120,90,60,.10)';for(let j=0;j<32;j++)g.fillRect(0,j*16,512,1.5)}for(let j=0;j<4;j++){const y=j*128;if(!n){g.fillStyle='#b5705c';g.fillRect(0,y+116,512,12);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,y+114,512,3)}for(let i=0;i<4;i++){const x=i*128+36,q=wuerfel(i,j,8),bogen=(X,Y,w,h)=>{g.beginPath();g.moveTo(X,Y+h);g.lineTo(X,Y+w*.35);g.quadraticCurveTo(X+w/2,Y-w*.2,X+w,Y+w*.35);g.lineTo(X+w,Y+h);g.fill()};if(n){if(q<.42){g.fillStyle=schein(i,j,8);bogen(x,y+18,56,86)}}else{g.fillStyle='#b5705c';bogen(x-11,y+6,78,104);g.fillStyle='#fffaf0';bogen(x-4,y+13,64,94);g.fillStyle=q<.3?'#6a7f8a':'#3a4852';bogen(x,y+18,56,86);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x+3,y+36,20,66);g.fillStyle='#fffaf0';g.fillRect(x+26,y+20,4,84);g.fillRect(x,y+44,56,4);g.save();g.beginPath();g.moveTo(x,y+104);g.lineTo(x,y+38);g.quadraticCurveTo(x+28,y+7,x+56,y+38);g.lineTo(x+56,y+104);g.clip();g.fillStyle='rgba(15,10,8,.4)';g.fillRect(x,y+14,56,18);g.fillRect(x,y+32,7,72);g.restore()}}}});
 /* Ladenzone: ein Bild 1024×512 mit vier Schaufenstern (384×224), vier Türen (128×256) und sechs neutralen Schildern (256×32), dazu das Nachtbild */
 const laeden=wand2(1024,512,(g,n)=>{const r=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},kreis=(c,x,y,e)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,e,0,7);g.fill()},verlauf=(x,y,w,h,a,b)=>{const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,a);l.addColorStop(1,b);r(l,x,y,w,h)};
  for(let i=0;i<4;i++){const x=i%2*384,y=(i>>1)*224,R=['#2f5a50','#8a3830','#35547a','#f0e8d8'][i];if(!n)r(R,x,y,384,224);verlauf(x+16,y+16,352,190,...(n?[['#ffe2a8','#d88a38'],['#ffd795','#c87a30'],['#ffe9bc','#cf9448'],['#8a6a42','#4a3418']][i]:['#c4dce8','#55707e']));
   if(i===0)for(let j=0;j<3;j++){r(n?'#5a3416':'#8a5a34',x+30,y+92+j*42,324,7);for(let k=0;k<8;k++){g.fillStyle=n?'#9a5a20':['#d9a35c','#c07f3d','#f0d9b0','#a8682f'][(k+j)%4];g.beginPath();g.ellipse(x+52+k*40,y+82+j*42,16,10+k%2*3,0,0,7);g.fill()}}
   else if(i===1)for(let k=0;k<9;k++){const X=x+46+k*37,H=k%3*24;r(n?'#4a2a18':'#a85838',X-13,y+170-H,26,36+H);for(let j=0;j<6;j++)kreis(n?'#3a4a18':'#4f8a3c',X-12+j%3*12,y+150-H+(j>>1)*7,10);for(let j=0;j<4;j++)kreis(n?['#e0603a','#f0b048','#e87888','#f8e0b0'][(k+j)%4]:['#d8382c','#f0b030','#e86a90','#fff4e0'][(k+j)%4],X-12+j*8,y+138-H+j%2*12,6)}
   else if(i===2)for(let j=0;j<3;j++){r(n?'#4a2a14':'#6a4a30',x+28,y+96+j*44,328,6);for(let X=x+34,k=0;X<x+340;k++){const w=9+(k*7+j*3)%9,h=28+(k*11+j*5)%12;r(n?['#8a3a1c','#c89848','#4a5a48','#7a4a28'][(k+j)%4]:['#b8483a','#e0b048','#46789a','#5f8a5a','#e8dcc0'][(k+j*2)%5],X,y+96+j*44-h,w,h);X+=w+2}}
   else for(let k=0;k<5;k++){const X=x+62+k*65,c=['#c84a3a','#3f6a9a','#e0a83c','#4f7a5c','#8a5a8a'][k];r(n?'#2a1c10':'#384048',X-2,y+52,4,22);g.fillStyle=c;g.globalAlpha=n?.55:1;g.beginPath();g.moveTo(X-24,y+84);g.lineTo(X-8,y+70);g.lineTo(X+8,y+70);g.lineTo(X+24,y+84);g.lineTo(X+15,y+98);g.lineTo(X+15,y+110);g.lineTo(X+26,y+176);g.lineTo(X-26,y+176);g.lineTo(X-15,y+110);g.lineTo(X-15,y+98);g.fill();g.globalAlpha=1}
   if(!n){g.fillStyle='rgba(255,255,255,.2)';for(const[a,w]of[[40,44],[100,14],[250,26]]){g.beginPath();g.moveTo(x+a+70,y+16);g.lineTo(x+a+70+w,y+16);g.lineTo(x+a+w,y+206);g.lineTo(x+a,y+206);g.fill()}}
   r(n?'#000':R,x+188,y+16,8,190);r(n?'#000':R,x+16,y+46,352,7);if(!n){r('rgba(0,0,0,.25)',x+16,y+16,352,5);r('rgba(255,255,255,.35)',x,y,384,6);r('rgba(0,0,0,.3)',x,y+214,384,10)}}
  ['#33586b','#8f3428','#3f6a48','#a87438'].forEach((c,i)=>{const x=768+i%2*128,y=(i>>1)*256;if(!n){r('#f0e8d8',x,y,128,256);r(c,x+12,y+52,104,204)}verlauf(x+14,y+12,100,32,n?'#ffd795':'#b8d0dc',n?'#b87838':'#5a7480');verlauf(x+28,y+68,72,90,n?'#c89050':'#a8c4d4',n?'#6a4018':'#405864');
   if(n)r('#000',x+61,y+68,6,90);else{r(c,x+61,y+68,6,90);r('rgba(0,0,0,.22)',x+26,y+172,76,68);r('rgba(255,255,255,.14)',x+30,y+176,68,60);r('#e8c060',x+100,y+158,7,20);r('rgba(0,0,0,.3)',x+12,y+246,104,10)}});
  ['Bäckerei','Blumen','Bücher','Café','Apfelwein','Kiosk'].forEach((t,i)=>{const x=i%3*256,y=448+(i/3|0)*32;if(!n){r(['#6a3a22','#2f5a44','#2c466a','#7a2f34','#3f6a3a','#d8a43c'][i],x,y,256,32);r('#d9b96a',x+4,y+3,248,2);r('#d9b96a',x+4,y+27,248,2)}g.fillStyle=n?'#d8b878':'#fff4d8';g.font='600 23px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+128,y+17)})});yield;
 /* Glas: G ist die Rauheit, B der Metallanteil. Die Scheiben spiegeln den Himmel, die Rahmen bleiben matt */
 const glanz=tex(paint(256,256,g=>{g.fillStyle='rgb(0,204,13)';g.fillRect(0,0,256,256);g.fillStyle='rgb(0,38,115)';for(let j=0;j<8;j++)for(let i=0;i<8;i++)g.fillRect(i*32+1.5,j*32+4,29,22)}),false);
 const licht=([map,emissiveMap],o)=>{const m=std(0xffffff,{map,emissiveMap,emissive:0xffffff,emissiveIntensity:night()*.95,vertexColors:true,...o});glowM.push(m);return m};
 const mats=[licht(glas,{roughness:1,roughnessMap:glanz,metalness:1,metalnessMap:glanz,envMapIntensity:1.2}),licht(haus,{roughness:.9}),licht(fach,{roughness:.9}),std(0xffffff,{vertexColors:true,roughness:.85,side:T.DoubleSide}),licht(grund,{roughness:.9}),std(0xffffff,{vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-12})];mats.push(mats[3]);mats.push(vertieft(licht(laeden,{roughness:.5}),1024,512,`if(p.x<768.&&p.y<448.){vec2 o=floor(p/vec2(384.,224.))*vec2(384.,224.),c=p-o;
   if(c.y>54.&&c.y<206.&&((c.x>17.&&c.x<188.)||(c.x>196.&&c.x<367.))){float x=c.x<192.?17.:196.;lo=o+vec2(x,54.);hi=o+vec2(x+171.,206.);drin=true;}}`,'laden2'),mats[3]);
 /* Turmkronen und Hindernislichter: ein Netz, die Farbe kommt aus einer kleinen Tafel. Tags schlicht, nachts leuchtend */
 const tafel=(a)=>{const t=tex(paint(4,1,g=>a.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i,0,1,1)})));t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;return t};
 mats.push(licht([tafel(['#e8ecee','#e8dcc0','#c8443c','#cfe4e8']),tafel(['#e8f4ff','#ffc860','#ff2a20','#58e0d8'])],{roughness:.7}));const KACHEL=[[26,28],[12,12.6],[9.6,11.6]];
 /* Gehwegplatten mit hellem Bordsteinrand links */
 const belag=tex(paint(256,256,g=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++){const q=wuerfel(i,j,31);g.fillStyle=`hsl(34 ${9+q*5}% ${62+q*6}%)`;g.fillRect(24+i*58+(j%2)*29,j*64,58,64);if(j%2&&i===3)g.fillRect(24,j*64,29,64);g.fillStyle='rgba(90,80,65,.35)';g.fillRect(24+i*58+(j%2)*29,j*64,2,64);g.fillRect(24,j*64,232,2)}g.fillStyle='#e6e2da';g.fillRect(0,0,24,256);g.fillStyle='rgba(70,62,52,.45)';g.fillRect(22,0,3,256);for(let j=0;j<4;j++)g.fillRect(0,j*64,24,2)}));mats.push(std(0xffffff,{map:belag,roughness:.95,side:T.DoubleSide}),mats[3]); // 11: Laibungen der Schaufenster, ab Hoch
 const zelle=(x,z,g)=>Math.floor(x/g)+','+Math.floor(z/g),klein=(x,z)=>'d'+zelle(x,z,150), // Feinteile in kleinen Kacheln, damit die kurze Sicht auch greift
 feld=(x,z)=>Math.floor(x/420)+','+(z>MZ?1:z>-6440?0:-1),heaps=new Map(),put=(k,g,fern)=>{g=g.index?g.toNonIndexed():g;const b=(g.computeBoundingBox(),g.boundingBox),key=k===8?klein((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2):typeof fern==='string'?fern:fern?'fern':feld((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);if(!heaps.has(key))heaps.set(key,mats.map(()=>[]));heaps.get(key)[k].push(g)};
 // Wände bekommen die Textur nach ihrer wahren Größe: u läuft um den Körper, v nach oben
 const haut=(g,k,y0=Y,[fu,fv,ou,ov]=[1,1,0,0])=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),[a,b]=KACHEL[k];for(let i=0;i<p.count;i++){const q=Math.abs(n.getY(i))>.7;u[i*2]=q?.01:(Math.abs(n.getX(i))>Math.abs(n.getZ(i))?p.getZ(i):p.getX(i))/a*fu+ou/8;u[i*2+1]=q?.005:(p.getY(i)-y0)/b*fv+ov/8}g.setAttribute('uv',new T.BufferAttribute(u,2));return g};
 const kiste=(w,h,t,x,y,z)=>new T.BoxGeometry(w,h,t).translate(x,y+h/2,z),stab=(a,b,h,x,y,z,n=16)=>new T.CylinderGeometry(a,b,h,n).translate(x,y+h/2,z);
 const prisma=(pts,h,x,y,z)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],-p[1])));return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).rotateX(-PI/2).translate(x,y,z)};
 const dach=(w,t,h,x,y,z,laengs=true)=>{const a=(laengs?w:t)/2,b=(laengs?t:w)/2+.5,g=new T.BufferGeometry(),v=[-a,0,b,a,0,b,a,h,0,-a,0,b,a,h,0,-a,h,0,a,0,-b,-a,0,-b,-a,h,0,a,0,-b,-a,h,0,a,h,0,a,0,b,a,0,-b,a,h,0,-a,0,-b,-a,0,b,-a,h,0];g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();if(!laengs)g.rotateY(PI/2);return g.translate(x,y,z)};
 const rot='#a8503c',stein='#b8685a',sand='#d8c4a0',dunkel='#4a4f55',any=a=>a[rnd()*a.length|0];

 /* Hochhäuser. Lisenen, dunkle Technikgeschosse, Dachaufbauten und eine verglaste Halle am Fuß geben jedem Turm Gliederung, alles in den fernen Netzen */
 const bau=(q,c)=>put(3,tint(q,c),'turm'),TECHNIK='#4c5a66';
 const geschoss=(cx,cz,w,t,y)=>bau(kiste(w+.5,3.2,t+.5,cx,y,cz),TECHNIK);
 // Lisenen ohne Rückseite, Deckel und Boden: die sieht man an der Wand nie
 const rippe=(q,...f)=>{const a=q.index.array;q.setIndex(f.flatMap(i=>Array.from(a.slice(i*6,i*6+6))));return q};
 const lisenen=(cx,cz,w,t,y0,y1,c,abst=8)=>{const nx=Math.max(1,Math.round(w/abst)),nz=Math.max(1,Math.round(t/abst));for(let i=0;i<=nx;i++)for(const e of[-1,1])bau(rippe(kiste(.7,y1-y0,.5,cx-w/2+i*w/nx,y0,cz+e*(t/2+.1)),0,1,e>0?4:5),c);for(let i=1;i<nz;i++)for(const e of[-1,1])bau(rippe(kiste(.5,y1-y0,.7,cx+e*(w/2+.1),y0,cz-t/2+i*t/nz),4,5,e>0?0:1),c)};
 const rundum=(cx,cz,r,y0,y1,c,n)=>{for(let i=0;i<n;i++){const a=(i+.5)*2*PI/n;bau(kiste(.7,y1-y0,.7,cx+Math.cos(a)*r,y0,cz+Math.sin(a)*r),c)}};
 const leucht=(q,i)=>{const u=q.attributes.uv;for(let j=0;j<u.count;j++)u.setXY(j,(i+.5)/4,.5);put(9,tint(q,'#ffffff'),'turm')},warn=(x,y,z)=>leucht(kiste(1.4,1.4,1.4,x,y,z),2);
 const kranz=(cx,cz,w,t,y,i)=>{for(const e of[-1,1]){leucht(kiste(w+1.2,.9,.5,cx,y,cz+e*(t/2+.4)),i);leucht(kiste(.5,.9,t+.3,cx+e*(w/2+.4),y,cz),i)}};
 const oben=(cx,cz,w,t,y,c)=>{for(const e of[-1,1]){bau(kiste(w+.8,1.3,.7,cx,y,cz+e*t/2),c);bau(kiste(.7,1.3,t+.8,cx+e*w/2,y,cz),c)}bau(kiste(w*.34,2.6,t*.26,cx-w*.16,y,cz-t*.14),'#9aa4aa');bau(kiste(w*.2,1.7,t*.2,cx+w*.24,y,cz+t*.18),'#b8bfc2');for(let i=0;i<3;i++)bau(stab(1.1,1.1,1.1,cx-w*.25+i*3,y,cz+t*.27,8),'#7a848a')};
 const block=(cx,cz,w,t,y0,y1,c,bis=true)=>{lisenen(cx,cz,w,t,y0,y1,c);for(let y=y0+30;y<y1-12;y+=34)geschoss(cx,cz,w,t,y);if(bis)oben(cx,cz,w,t,y1,c)};
 const halle=(x,z,w,t)=>{bau(kiste(w+1,7.4,t+1,x,Y,z),'#33434f');bau(kiste(w+4,.7,t+4,x,Y+7.4,z),'#dfe3e0');lisenen(x,z,w+1.6,t+1.6,Y,Y+7.4,'#eef0ea',5)};
 for(const l of lots)if(l.turm){const{x,z,h,bw:w,bt:t}=l,ton=[0,1,3][wuerfel(l.x,l.z,45)*3|0],f=any(['#cfe4f6','#94bcdc','#f4f2ea','#7ea2c4','#b4d8cc']),raster=[[1,1.5,.75,1.25,1.1][wuerfel(x,z,41)*5|0],[1,.875,1.125][wuerfel(x,z,42)*3|0],wuerfel(x,z,43)*8|0,wuerfel(x,z,44)*8|0],g=(q,c=f)=>put(0,haut(tint(q,c),0,Y,raster),1),s=(q,c='#e8ecec')=>put(3,tint(q,c),1);
  s(kiste(w+5,.5,t+5,x,Y-.2,z),'#a8a49c');if(l.turm!=='dreieck'&&l.turm!=='rund'&&l.turm!=='ezb')halle(x,z,w,t);
  if(l.turm==='dreieck'){const p=[];for(let k=0;k<3;k++){const a=k*2.094+.52;for(let e=-3;e<=3;e++)p.push([Math.cos(a+e*.13)*w*.66,Math.sin(a+e*.13)*w*.66])}g(prisma(p,h,x,Y,z),'#cfe6e4');for(let k=0;k<3;k++){const a=k*2.094+.52;s(stab(4,4,h+[16,8,2][k],x+Math.cos(a)*w*.56,Y,z+Math.sin(a)*w*.56,12),'#eef0ea')}s(stab(.4,1,44,x+w*.3,Y+h+14,z+5,8),'#f4d23c');for(const y of[.0,.3,.62,.985])s(prisma(p.map(q=>[q[0]*1.012,q[1]*1.012]),y?3.2:7.4,x,Y+h*y,z),y?TECHNIK:'#33434f');s(kiste(w*.3,3,t*.3,x-2,Y+h,z-2),'#9aa4aa');leucht(prisma(p.map(q=>[q[0]*1.03,q[1]*1.03]),1,x,Y+h-1,z),ton);warn(x+w*.3,Y+h+58,z+5)}
  else if(l.turm==='rund'){g(stab(w*.42,w*.42,h,x-5,Y,z,28),'#9cc8e8');g(kiste(w*.6,h*.86,t*.8,x+9,Y,z));s(stab(w*.44,w*.44,2,x-5,Y+h,z,28));rundum(x-5,z,w*.42,Y,Y+h,'#eef2f4',12);lisenen(x+9,z,w*.6,t*.8,Y,Y+h*.86,'#eef2f4');for(let y=34;y<h-12;y+=34)s(stab(w*.425,w*.425,3.2,x-5,Y+y,z,18),TECHNIK);oben(x+9,z,w*.6,t*.8,Y+h*.86,'#e8ecec');s(stab(w*.43,w*.43,7.4,x-5,Y,z,18),'#33434f');leucht(stab(w*.452,w*.452,1,x-5,Y+h+.6,z,18),ton);warn(x-5,Y+h+38,z);for(let k=0;k<6;k++)s(stab(.5,.6,6,x-5,Y+h+2+k*6,z,8),k%2?'#ffffff':'#d8382c')}
  else if(l.turm==='zwilling'){for(const e of[-1,1]){const X=x+e*w*.29,b=w*.23;g(prisma([[-b,-t/2+5],[-b+5,-t/2],[b-5,-t/2],[b,-t/2+5],[b,t/2-5],[b-5,t/2],[-b+5,t/2],[-b,t/2-5]],h-(e>0?0:5),X,Y,z),'#86acd0')}g(kiste(w,14,t,x,Y,z),'#86acd0');for(const e of[-1,1]){const H=h-(e>0?0:5);block(x+e*w*.29,z,w*.46-10,t,Y+14,Y+H,'#e8ecec');kranz(x+e*w*.29,z,w*.46-.6,t-.6,Y+H-1.2,ton);warn(x+e*w*.29,Y+H+2.6,z)}}
  else if(l.turm==='stufen'){g(kiste(w,h*.55,t,x,Y,z));g(kiste(w*.78,h*.3,t*.78,x,Y+h*.55,z));g(kiste(w*.52,h*.15,t*.52,x,Y+h*.85,z));s(stab(.3,.6,16,x,Y+h,z,6));block(x,z,w,t,Y+7.4,Y+h*.55,'#e8ecec');block(x,z,w*.78,t*.78,Y+h*.55,Y+h*.85,'#e8ecec');block(x,z,w*.52,t*.52,Y+h*.85,Y+h,'#e8ecec');kranz(x,z,w*.52,t*.52,Y+h-.2,ton);warn(x,Y+h+16,z)}
  else if(l.turm==='spitze'){const c='#d89a84';g(kiste(w,h*.68,t,x,Y,z),c);g(stab(w*.46,w*.46,h*.14,x,Y+h*.68,z,28),c);const q=new T.ConeGeometry(w*.55,h*.2,4).rotateY(PI/4).translate(x,Y+h*.92,z);s(q,'#8fa8b4');lisenen(x,z,w,t,Y+7.4,Y+h*.68,'#ecc4b0',6);rundum(x,z,w*.46,Y+h*.68,Y+h*.82,'#ecc4b0',10);for(const y of[.34,.66])geschoss(x,z,w,t,Y+h*y);s(stab(w*.49,w*.49,1.4,x,Y+h*.82,z,18),'#ecc4b0');leucht(stab(w*.5,w*.5,.8,x,Y+h*.82+1.4,z,18),1);warn(x,Y+h*1.02-.7,z)}
  else if(l.turm==='versatz'){const c='#eef0ee';g(kiste(w,h*.42,t,x,Y,z),c);g(kiste(w,h*.16,t,x+5,Y+h*.42,z+4),c);g(kiste(w,h*.42,t,x,Y+h*.58,z),c);block(x,z,w,t,Y+7.4,Y+h*.42,'#8fa0ac',false);block(x+5,z+4,w,t,Y+h*.42,Y+h*.58,'#8fa0ac',false);block(x,z,w,t,Y+h*.58,Y+h,'#8fa0ac');kranz(x,z,w,t,Y+h+1.3,ton);warn(x,Y+h+2.6,z)}
  else if(l.turm==='krone'){g(kiste(w,h,t,x,Y,z),'#e8dcc8');for(let k=0;k<7;k++){const a=PI*k/6;s(kiste(1.2,9,1.2,x+Math.cos(a)*w*.4,Y+h,z+Math.sin(a)*t*.4),'#e8dcc8')}s(kiste(w*.9,1.4,3,x,Y+h+8.5,z+t*.35),'#e8dcc8');block(x,z,w,t,Y+7.4,Y+h,'#e8dcc8');kranz(x,z,w*.9,t*.7,Y+h+9.9,1);warn(x,Y+h+10.8,z+t*.35)}
  else if(l.turm==='ezb'){const q=(e,H)=>prisma([[-w*.42,-t*.3],[w*.42,-t*.42],[w*.36,t*.3],[-w*.3,t*.42]],H,x+e*w*.1,Y,z+e*t*.45);g(q(-1,h),'#8cb0cc');g(q(1,h*.9),'#a8ccdc');s(kiste(10,3,14,x,Y+h*.4,z));s(kiste(10,3,14,x,Y+h*.7,z));put(1,haut(tint(kiste(110,15,18,x-6,Y,z+48),'#c89a7a'),1),1);for(const[e,H]of[[-1,h],[1,h*.9]]){const P=[[-w*.425,-t*.3],[w*.425,-t*.425],[w*.365,t*.3],[-w*.305,t*.425]];for(let y=26;y<H-10;y+=28)s(prisma(P,2.2,x+e*w*.1,Y+y,z+e*t*.45),TECHNIK);s(prisma(P,1.4,x+e*w*.1,Y+H,z+e*t*.45),'#e8ecec');warn(x+e*w*.1,Y+H+1.4,z+e*t*.45)}}
  else{g(kiste(w,h,t,x,Y,z));block(x,z,w,t,Y+7.4,Y+h,f);kranz(x,z,w,t,Y+h+1.3,ton);warn(x,Y+h+4,z)}yield}

 /* Häuserblöcke. Wände und Dächer entstehen Fläche für Fläche, damit jedes Haus seinen eigenen Winkel haben kann.
    a und b sind die Ecken der Straßenseite, n zeigt auf die Straße, c und d liegen im Hof dahinter */
 let vorn=true; // Ladenzone an befahrenen Straßen, sonst Gasse: die bleibt auf Stufe 0 weg
 // Die Fassadenpunkte wachsen in Zahlenpuffern: als normale Listen brauchten sie während des Aufbaus ein Mehrfaches an Speicher
 const puffer=()=>({a:new Float32Array(96),n:0,push(...v){if(this.n+v.length>this.a.length){const b=new Float32Array(this.a.length*2);b.set(this.a);this.a=b}for(const x of v)this.a[this.n++]=x}}),roh=()=>({p:puffer(),u:puffer(),c:puffer()}),F_=new Map(),stapel=(k,x,z)=>{const q=(k===6?'f'+Math.floor(x/170)+','+Math.floor(z/170):k===7?(vorn?'L':'G')+zelle(x,z,420):k===8||k===11?klein(x,z):feld(x,z))+'|'+k;if(!F_.has(q))F_.set(q,roh());return F_.get(q)},col=new T.Color();
 const eck=(k,P,c,uv)=>{const q=stapel(k,P[0][0],P[0][2]);const je=Array.isArray(c);if(!je)col.set(c); // c: eine Farbe oder eine je Ecke
  for(const i of P.length===4?[0,1,2,0,2,3]:[0,1,2]){if(je)col.set(c[i]);q.p.push(...P[i]);q.u.push(...(uv?uv[i]:[0,0]));q.c.push(col.r,col.g,col.b)}};
 const mal=(c,r,g,b)=>'#'+col.set(c).multiply(new T.Color(r,g,b)).getHexString();
 const wandAn=(k,a,b,y0,st,c,erden)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=Math.max(1,Math.round(l/3))/4,h=y0+st*3.15,v=rnd()*4|0,stueck=(y1,y2,c1,c2)=>eck(k,[[a[0],y1,a[1]],[b[0],y1,b[1]],[b[0],y2,b[1]],[a[0],y2,a[1]]],[c1,c1,c2,c2],[[v/4,(y1-y0)/12.6],[v/4+u,(y1-y0)/12.6],[v/4+u,(y2-y0)/12.6],[v/4,(y2-y0)/12.6]]);
  if(!erden)return stueck(y0,h,c,c); // an den Straßen: unten dunkler, unter der Traufe Schatten
  stueck(y0,y0+1.35,mal(c,.7,.66,.6),c);stueck(y0+1.35,h-.9,c,c);stueck(h-.9,h,c,mal(c,.78,.76,.76))};
 const leiste=(a,b,n,t0,t1,o0,o1,y0,y1,c,k=6)=>{const q=(t,o)=>[a[0]+(b[0]-a[0])*t+n[0]*o,a[1]+(b[1]-a[1])*t+n[1]*o],[A,B,C,D]=[q(t0,o1),q(t1,o1),q(t1,o0),q(t0,o0)],p=(e,y)=>[e[0],y,e[1]];
  eck(k,[p(A,y0),p(B,y0),p(B,y1),p(A,y1)],c);eck(k,[p(A,y1),p(B,y1),p(C,y1),p(D,y1)],c);eck(k,[p(B,y0),p(C,y0),p(C,y1),p(B,y1)],c);eck(k,[p(D,y0),p(A,y0),p(A,y1),p(D,y1)],c)}; // Leiste, Balkon, Markise: ein Kasten vor der Fassade
 const bild=(x,y,w,h)=>[[(x+1)/1024,1-(y+h-1)/512],[(x+w-1)/1024,1-(y+h-1)/512],[(x+w-1)/1024,1-(y+1)/512],[(x+1)/1024,1-(y+1)/512]],FENSTER=[0,1,2,3].map(i=>bild(i%2*384,(i>>1)*224,384,224)),TUER=[0,1,2,3].map(i=>bild(768+i%2*128,(i>>1)*256,128,256)),SCHILD=[0,1,2,3,4,5].map(i=>bild(i%3*256,448+(i/3|0)*32,256,32));
 const quad=(a,b,n,t0,t1,o,y0,y1,uv)=>{const q=(t,y)=>[a[0]+(b[0]-a[0])*t+n[0]*o,y,a[1]+(b[1]-a[1])*t+n[1]*o];eck(7,[q(t0,y0),q(t1,y0),q(t1,y1),q(t0,y1)],'#ffffff',uv)};
 const HELL=['#f6ead2','#efe0c4','#e8c8b0','#dfe4dc','#f2d8a8','#e4b8a0','#f7f3ea','#d8dcd8','#d9c0a0','#c9d4cc'],ALT=['#fff4e0','#f7dcc0','#f0d0b0','#e8dcc0','#f4e0c4'],DACH=['#5a5f66','#6a5048','#4f565c','#84503f','#73483c'],MARKISE=['#a8483c','#3f6a5a','#3f5f80','#c8963c','#efe8da','#7a3f56'];
 const lampen=[],sitze=[],plauder=[],autos=[];
 const sperre=lots.filter(l=>l.turm||l.fest),stoert=(x,z,m)=>sperre.some(l=>Math.abs(l.x-x)<l.w/2+m&&Math.abs(l.z-z)<l.t/2+m)||way.some(p=>Math.abs(p.x-x)<8.6&&Math.abs(p.z-z)<8.6&&Math.hypot(p.x-x,p.z-z)<8.6);
 const haus1=(a,b,c,d,n,o)=>{const m=[(a[0]+b[0]+c[0]+d[0])/4,(a[1]+b[1]+c[1]+d[1])/4],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<3||[a,b,c,d,m].some(p=>stoert(p[0],p[1],1.5)))return;
  const{old,shop,hof,front}=o;vorn=!!front;const neu=!old&&rnd()<.09,st=hof?2:old?2+(rnd()*2|0):neu?4+(rnd()*4|0):3+(rnd()*3|0),y0=Y-.15,h=y0+st*3.15,holz=old&&rnd()<.6,k=holz?2:neu?(rnd()<.35?0:1):rnd()<.45?4:1,C=neu?any(['#e8ecec','#dcd4c4','#c8d0d4']):any(old?ALT:HELL),D=any(DACH),p=(q,y)=>[q[0],y,q[1]],mitte=(q,r,t)=>[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t];
  wandAn(k,a,b,y0,st,C,front);wandAn(k===4?1:k,c,d,y0,st,C);wandAn(3,b,c,y0,st,C);wandAn(3,d,a,y0,st,C);
  if(front&&(k===1||k===4)){const N=Math.max(1,Math.round(l/3)),u=k===4?.47:.52;for(let i=1;i<st;i++)for(let j=0;j<N;j++){const t0=(j+.25)/N,t1=(j+.75)/N,Y0=y0+i*3.15;sims(a,b,n,t0,t1,.17,Y0+u,Y0+u+.12,k===4?'#d8a894':'#ece4d2');if(k===1)sims(a,b,n,t0,t1,.13,Y0+2.6,Y0+2.76,'#ece4d2')}} // Sims und Sturz je Fenster, nur an den Straßen
  if(neu){const t=.9;eck(3,[p(a,h),p(b,h),p(c,h),p(d,h)],'#a8a8a4');leiste(a,b,n,0,1,-.4,.15,h-.2,h+t,C,3);leiste(c,d,[-n[0],-n[1]],0,1,-.4,.1,h-.2,h+t,C,3);if(rnd()<.7){const[x,z]=m;put(3,tint(kiste(3,2.2,3,x,h,z),'#b8bcbc'))}}
  else{leiste(a,b,n,0,1,-.2,.45,h-.35,h+.05,holz?'#6a3a2a':'#efe8da');if(front){leiste(a,b,n,0,1,.4,.62,h-.12,h+.06,'#5f6a70',8);const t=(wuerfel(a[0],a[1],51)<.5?.25:l-.25)/l,e=.07/l;leiste(a,b,n,t-e,t+e,0,.16,y0,h-.1,'#6a747a',8)}
   const mans=!old&&rnd()<.65,H=mans?4.7+rnd():old?6.5+rnd()*2.5:4+rnd()*1.6,f=mans?.2:0,y1=mans?h+3.1:h,e=[a,b,c,d],g=[mitte(a,d,f),mitte(b,c,f),mitte(c,b,f),mitte(d,a,f)],r=[mitte(a,d,.5),mitte(b,c,.5)];
   if(mans)for(const[i,j]of[[0,1],[2,3]])eck(3,[p(e[i],h),p(e[j],h),p(g[j],y1),p(g[i],y1)],D);
   eck(3,[p(g[0],y1),p(g[1],y1),p(r[1],h+H),p(r[0],h+H)],D);eck(3,[p(g[2],y1),p(g[3],y1),p(r[0],h+H),p(r[1],h+H)],D);
   for(const[i,j,q]of[[1,2,1],[3,0,0]]){eck(3,[p(e[i],h),p(e[j],h),p(g[j],y1),p(g[i],y1)],C);eck(3,[p(g[i],y1),p(g[j],y1),p(r[q],h+H)],C)}
   const nG=Math.max(1,Math.round(l/5));for(let i=0;i<nG;i++){const t=(i+.5)/nG,w=.75/l,o0=mans?-2.6:-3.4,o1=mans?-.35:-1.3,z0=h+(mans?.5:H*.22);if(rnd()<.85){leiste(a,b,n,t-w*1.25,t+w*1.25,o0,o1,z0,z0+1.9,holz?'#f0e4cc':C);leiste(a,b,n,t-w*.8,t+w*.8,o1-.1,o1+.05,z0+.35,z0+1.6,'#3d4a54');leiste(a,b,n,t-w*1.6,t+w*1.6,o0,o1+.25,z0+1.9,z0+2.1,D)}}
   if(rnd()<.7){const q=mitte(r[0],r[1],.2+rnd()*.6);put(3,tint(kiste(.9,2.4,1.3,q[0],h+H-1.2,q[1]),'#8a5a48'))}
   if(!old&&l>9&&rnd()<.42){const t=.5,w=1.7/l;for(let i=1;i<st;i++){leiste(a,b,n,t-w,t+w,0,1.15,y0+i*3.15-.12,y0+i*3.15+.06,'#d8d0c0');gelaender(a,b,n,t-w,t+w,y0+i*3.15+.06,l)}}
   else if(l>8&&rnd()<.3){const w=1.5/l,q=t=>[a[0]+(b[0]-a[0])*t+n[0]*1.1,a[1]+(b[1]-a[1])*t+n[1]*1.1];leiste(a,b,n,.5-w,.5+w,0,1.08,y0+3.1,h+.6,C);wandAn(k,q(.5-w),q(.5+w),y0+3.15,st-1,C);eck(3,[p(q(.5-w),h+.6),p(q(.5+w),h+.6),p(mitte(a,b,.5),h+2.6)],D)}}
  const W=k=>wuerfel(a[0],a[1],k),tuer=TUER[W(23)*4|0];
  if(shop){const M=any(MARKISE),v=W(21)*4|0;{const P=holz?'#c8b490':'#c4b8a4';leiste(a,b,n,0,1,0,.12,y0,y0+3.5,P);if(front){const q=(t,y)=>[a[0]+(b[0]-a[0])*t+n[0]*.125,y,a[1]+(b[1]-a[1])*t+n[1]*.125],grad=(y1,y2,c1,c2)=>eck(6,[q(0,y1),q(1,y1),q(1,y2),q(0,y2)],[c1,c1,c2,c2]);grad(y0,y0+1,mal(P,.62,.58,.53),P);grad(y0+2.25,y0+2.95,P,mal(P,.72,.7,.7))}} // Fuß der Ladenfront dunkler, unter der Markise Schatten
   [[.07,.41,v],[.59,.93,(v+1+(W(22)*3|0))%4]].forEach(([p,q,i])=>{quad(a,b,n,p,q,.15,y0+.55,y0+2.75,FENSTER[i]);if(front){const e=.1/l;for(const t of[p-e,q])leiste(a,b,n,t,t+e,.12,.3,y0+.55,y0+2.85,'#d8d0c0',11);leiste(a,b,n,p,q,.12,.28,y0+2.75,y0+2.85,'#d8d0c0',11)}leiste(a,b,n,p,q,.12,.25,y0+.43,y0+.55,'#eae0cc')});const w=.75/l;quad(a,b,n,.5-w,.5+w,.15,y0,y0+2.75,tuer);const z=Math.min(.3,1.25/l);quad(a,b,n,.5-z,.5+z,.25,y0+3.12,y0+3.43,SCHILD[W(24)*6|0]);leiste(a,b,n,.05,.95,.12,1.5,y0+2.95,y0+3.08,M);leiste(a,b,n,.1,.9,.12,.24,y0+3.1,y0+3.45,M)}
  else{const w=.65/l;quad(a,b,n,.5-w,.5+w,.08,y0,y0+2.5,tuer)}};
 const sims=(a,b,n,t0,t1,o,y0,y1,c)=>{const q=(t,e,y)=>[a[0]+(b[0]-a[0])*t+n[0]*e,y,a[1]+(b[1]-a[1])*t+n[1]*e];eck(8,[q(t0,o,y0),q(t1,o,y0),q(t1,o,y1),q(t0,o,y1)],c)};
 // Balkongeländer: Handlauf und Stäbe statt einer geschlossenen Platte. Jeder dritte Stab steht immer, die übrigen ab Grafikstufe 2 in der Nähe
 const gelaender=(a,b,n,t0,t1,y,l)=>{const q=(t,o,h)=>[a[0]+(b[0]-a[0])*t+n[0]*o,h,a[1]+(b[1]-a[1])*t+n[1]*o],c='#3c444a',d=.035/l;
  eck(6,[q(t0,1.11,y+.88),q(t1,1.11,y+.88),q(t1,1.11,y+.96),q(t0,1.11,y+.96)],c);for(let i=0;i<=6;i++){const t=t0+(t1-t0)*i/6;eck(i%3?8:6,[q(t-d,1.11,y),q(t+d,1.11,y),q(t+d,1.11,y+.9),q(t-d,1.11,y+.9)],c)}for(const t of[t0,t1])eck(6,[q(t,.12,y+.88),q(t,1.1,y+.88),q(t,1.1,y+.96),q(t,.12,y+.96)],c)};
 const flach=(P,y,c)=>{for(let i=1;i<P.length-1;i++){const t=[P[0],P[i],P[i+1]].map(q=>[q[0],y,q[1]]);eck(5,[t[0],t[2],t[1]],c)}};
 let n=0;for(const B of blocks){if(++n%3===0)yield;const{P,B:R,Q,old,v}=B,rand=(k,z)=>k<0&&(v!==3&&v!==4||z>-6702); // rand: Kante an einer befahrenen Straße
  for(const k of new Set(R.map(e=>e[2]))){const s=seite(R,k),q=Q&&seite(Q,k);if(!s)continue;const[a,b]=s,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<5)continue;const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,tief=old?9:12;
   const[d,c]=q||[[B.x,B.z],[B.x,B.z]],N=Math.max(1,Math.round(l/(old?7.5:12.5))),cut=[0];for(let i=1;i<N;i++)cut.push((i+(rnd()-.5)*.35)/N);cut.push(1);const at=(A,E,t)=>[A[0]+(E[0]-A[0])*t,A[1]+(E[1]-A[1])*t];
   // Eckpunkte in der Reihenfolge, in der die Straßenseite nach außen zeigt
   for(let i=0;i<N;i++){const t0=cut[i],t1=cut[i+1];const A=at(b,a,1-t1),E=at(b,a,1-t0),kurz=(o,h)=>{const m=Math.hypot(h[0]-o[0],h[1]-o[1]);return m>tief*1.6?at(o,h,tief*1.6/m):h};haus1(A,E,kurz(E,at(c,d,1-t0)),kurz(A,at(c,d,1-t1)),[nx,nz],{old,shop:rnd()<(rand(k,Math.min(a[1],b[1]))?.85:old?.55:.28),front:rand(k,Math.min(a[1],b[1]))})}
   if(k>=0){ // Gasse: Fahrbahn, Laternen, parkende Autos, in der Altstadt Tische vor den Lokalen
    const g=(t,o)=>[a[0]+(b[0]-a[0])*t+nx*o,a[1]+(b[1]-a[1])*t+nz*o];
    if(!old){const C1=[g(-.02,2.7),g(1.02,2.7),g(1.02,6.5),g(-.02,6.5)];if(!C1.some(p=>stoert(p[0],p[1],0)))eck(5,[C1[0],C1[1],C1[2],C1[3]].map(p=>[p[0],Y+.32,p[1]]),'#6b6d70');
     for(let e=5;e<l-5;e+=5.6)if(rnd()<.5){const p=g(e/l,3.75);if(!stoert(p[0],p[1],2))autos.push([p[0],p[1],Math.atan2(-(b[1]-a[1]),b[0]-a[0])])}}
    else for(let e=4;e<l-3;e+=6)if(rnd()<.35){const p=g(e/l,1.8);if(!stoert(p[0],p[1],1))sitze.push([p[0],p[1],rnd()*6])}
    for(let e=8;e<l-4;e+=26){const p=g(e/l,old?.7:2.2);if(!stoert(p[0],p[1],1))lampen.push(p)}}}
  if(Q&&area(Q)>120&&!stoert(B.x,B.z,12))flach(Q,Y+.3,old?'#a89c88':'#6f9448');if(!old&&Q&&area(Q)>1000&&rnd()<.65){const w=rnd()*PI,c=Math.cos(w),s=Math.sin(w),q=(u,v)=>[B.x+u*c-v*s,B.z+u*s+v*c];haus1(q(-6,4),q(6,4),q(6,-4),q(-6,-4),[-s,c],{hof:1})}}yield;
 for(const[x,z,r]of rasen){const P=[];for(let i=0;i<9;i++){const w=i/9*PI*2,e=r*(.85+rnd()*.3);P.push([x+Math.cos(w)*e,z+Math.sin(w)*e])}flach(P,Y+.3,'#6f9448')}
 /* Gehweg mit Bordstein an den beiden Straßen: nur im gepflasterten Teil der Stadt, nicht auf den Brücken und nicht, wo eine andere Straße kreuzt. Außen 7,9 m: dort stehen noch die Laternen, die Häuser beginnen ab 8,6 m */
 {
  /* Die Stücke gehen als zehntes Material in die Stadtnetze: ein Netz je Straße, gerade Abschnitte bis 24 m am Stück, damit er auf Stufe 0 fast nichts kostet */
  const rows=[[4.12,-.03,0],[4.12,.12,.03],[7.7,.12,.97],[7.95,-.03,.999]];
  for(const[nr,r]of[ring,wall].entries()){const andere=[ring,wall,byId.apfelwein,byId.feldberg].filter(o=>o!==r).flatMap(o=>o.P.filter(p=>Math.hypot(p.x-mid.x,p.z-mid.z)<1500)),N=r.N,last=r.closed?N:N-1,q=F_.set('weg'+nr+'|10',roh()).get('weg'+nr+'|10');
   for(const e of[1,-1]){const gut=r.P.map((p,i)=>{if(paved(p.x,p.z)<=.6||Math.abs(p.z-MZ)<MR+8)return false;const n=r.right[i],x=p.x+n.x*e*6,z=p.z+n.z*e*6;return!andere.some(o=>Math.abs(o.x-x)<6.5&&Math.abs(o.z-z)<6.5&&Math.hypot(o.x-x,o.z-z)<6.5)}),
     breit=r.P.map((p,i)=>{const n=r.right[i],x=p.x+n.x*e*8.8,z=p.z+n.z*e*8.8;return gut[i]&&!andere.some(o=>Math.abs(o.x-x)<7&&Math.abs(o.z-z)<7&&Math.hypot(o.x-x,o.z-z)<7)}); // hinten bis unter die Hauswand, damit kein Erdstreifen bleibt
    const punkt=(i,[o,y,u])=>{const p=r.P[i%N],n=r.right[i%N];return[[p.x+n.x*o*e,p.y+y,p.z+n.z*o*e],[u,i*r.STEP/1.75]]},richt=i=>Math.atan2(r.right[i%N].z,r.right[i%N].x);
    for(let i=0;i<last;){if(!gut[i%N]||!gut[(i+1)%N]){i++;continue}let j=i+1;while(j<last&&gut[(j+1)%N]&&(j+1-i)*r.STEP<=24&&Math.abs(Math.atan2(Math.sin(richt(j+1)-richt(i)),Math.cos(richt(j+1)-richt(i))))<.025&&Math.abs(r.P[(i+j+1>>1)%N].y-(r.P[i%N].y+r.P[(j+1)%N].y)/2)<.03)j++;
     let voll=true;for(let k=i;k<=j;k++)voll&&=breit[k%N];
     for(const[A,B]of[[rows[0],rows[1]],[rows[1],rows[2]],voll?[rows[2],[9.3,.02,.45]]:[rows[2],rows[3]]]){const E=[punkt(i,A),punkt(i,B),punkt(j,B),punkt(j,A)];for(const t of[0,1,2,0,2,3]){q.p.push(...E[t][0]);q.u.push(...E[t][1]);q.c.push(1,1,1)}}i=j}}yield}}

 /* Uferwiese: ein Trampelpfad schlängelt sich zwischen Wasser und Bäumen, hinter der Kaimauer stehen Büschel langen Grases */
 for(const s of[-1,1]){const weg=x=>MZ+s*(MR+8.6+Math.sin(x*.031+s)*.9+Math.sin(x*.083)*.45);
  for(let x=8900;x<10540;x+=10){if(Math.abs(x+5-STEG)<14)continue;const p=(X,o)=>{const z=weg(X)+s*o;return[X,ground(X,z)+.05,z]};
   for(const[a,b,c]of[[-.95,-.5,'#8f9258'],[-.5,.5,'#b29a6c'],[.5,.95,'#8f9258']]){const P=[p(x,a),p(x+10,a),p(x+10,b),p(x,b)];eck(5,s>0?[P[0],P[3],P[2],P[1]]:P,c)}}
  for(let i=0;i<260;i++){const x=8900+(i+wuerfel(i,s,81)*.8)*6.3,d=MR+.4+wuerfel(i,s,82)*1.6;if(Math.abs(x-STEG)<14)continue;
   for(let j=0;j<3;j++){const X=x+j*.3+wuerfel(i,j,83)*.3,z=MZ+s*(d+wuerfel(i,j,84)*.5),y=ground(X,z),h=.3+wuerfel(i,j,85)*.35;eck(8,[[X-.16,y,z],[X+.16,y,z],[X+(wuerfel(i,j,86)-.5)*.3,y+h,z]],j===1?'#86a44c':'#5f8438')}}}
 for(const[key,q]of F_){const[e,k]=key.split('|'),g=new T.BufferGeometry();for(const[n,l,w]of[['position',q.p,3],['uv',q.u,2],['color',q.c,3]])g.setAttribute(n,new T.BufferAttribute(l.a.slice(0,l.n),w));g.computeVertexNormals();if(!heaps.has(e))heaps.set(e,mats.map(()=>[]));heaps.get(e)[k].push(g);yield}
 F_.clear(); // die Zahlenlisten der Fassaden sind jetzt in den Puffern. Sonst bleiben sie bis zum Schließen im Speicher (fast 300 MB)

 /* Straßenleben: Autos, Laternen, Lokale mit Schirmen, Bänke, Marktstände */
 {const lack=['#c8ccd0','#2a2e34','#a83228','#3a5a80','#e8e8e4','#5f6a64','#d8b04a'],teil=(g,c,x,z,r,y=Y+.3)=>put(3,tint(g.rotateY(r).translate(x,y,z),c));
  const wagen=c=>merge([tint(kiste(4.2,.62,1.75,0,.32,0),c),tint(new T.CylinderGeometry(.98,1.42,.62,4,1).rotateY(PI/4).scale(1.35,1,.8).translate(-.15,1.24,0),'#2c343a'),tint(kiste(1.7,.06,1.05,-.15,1.55,0),c),...[-1.3,1.3].map(e=>tint(kiste(.62,.6,1.8,e,.02,0),'#1c1e20'))]),W1=lack.map(()=>[]);
  autos.forEach(([x,z,r],i)=>W1[i*5%7].push({x,y:Y+.3,z,r}));W1.forEach((l,i)=>l.length&&place([[wagen(lack[i]),mats[3]]],l,false,380,340));yield;
  for(let i=0;i<way.length;i+=5)for(const s of[-1,1]){const p=way[i],q=way[i+1]||p,l=Math.hypot(q.x-p.x,q.z-p.z)||1;if(l>20||paved(p.x,p.z)<.6||Math.abs(p.z-MZ)<70)continue;const X=p.x-(q.z-p.z)/l*7.4*s,Z=p.z+(q.x-p.x)/l*7.4*s;if(!way.some(w=>Math.hypot(w.x-X,w.z-Z)<6.8))lampen.push([X,Z])}
  for(let x=8920;x<10560;x+=34)for(const z of[N0-5,S0+5])if(Math.abs(x-STEG)>12)lampen.push([x,z]);for(const[x,z]of[[9650,-6225],[9672,-6268],[9706,-6268],[9722,-6225],[9365,-6716],[9425,-6716],[9365,-6700],[9425,-6702]])lampen.push([x,z]);
  const L=lampen.map(([x,z])=>({x,y:Y+.1,z}));place([[merge([tint(new T.CylinderGeometry(.05,.09,4.2,6).translate(0,2.1,0),'#2f3a38'),tint(new T.CylinderGeometry(.26,.16,.5,6).translate(0,4.4,0),'#f2e8cc'),tint(new T.ConeGeometry(.34,.3,6).translate(0,4.8,0),'#2f3a38')]),mats[3]]],L,false,420,300);
  place([[new T.SphereGeometry(.31,8,6).translate(0,4.4,0),bulbM],[new T.CircleGeometry(4.6,16).rotateX(-PI/2).translate(0,.4,0),poolM]],L,false,520,300);yield;
  // Lokale: am Römerberg, am Opernplatz und am Fuß der Türme
  for(let i=0;i<14;i++)sitze.push([9716+i%3*4.2,-6266+(i/3|0)*8.6,rnd()*6]);for(let i=0;i<8;i++)sitze.push([9660+i%4*5,-6234+(i>>2)*6,rnd()*6]);for(let i=0;i<10;i++)sitze.push([9708+i%5*5.4+rnd()*2,-6222+(i>4?5.5:0)+rnd(),rnd()*6]);for(let i=0;i<10;i++)sitze.push([9372+i%5*11,-6714+(i>4?6:0),rnd()*6]);for(const l of lots)if(l.turm)for(let i=0;i<3;i++)sitze.push([l.x-8+i*8,l.z+l.t/2+1.5,rnd()*6]);
  const seats=[],S1=['#c8452e','#f0e4cc','#3f6a5a','#d8a03c','#efe8da'];const T1=[],U1=S1.map(()=>[]);sitze.forEach(([x,z,r],i)=>{if(way.some(p=>Math.hypot(p.x-x,p.z-z)<8)||!sperre.some(l=>Math.abs(l.x-x)<l.w/2&&Math.abs(l.z-z)<l.t/2)&&blocks.some(b=>Math.hypot(b.x-x,b.z-z)<90&&b.B.every((a,k)=>{const e=b.B[(k+1)%b.B.length];return((e[1]-a[1])*(x-a[0])-(e[0]-a[0])*(z-a[1]))/Math.hypot(e[0]-a[0],e[1]-a[1])<1.6})))return;T1.push({x,y:Y+.15,z,r});U1[i*7%5].push({x,y:Y+.15,z,r});for(const s of[-1,1])if(rnd()<.6)seats.push({x:x+Math.cos(r)*.85*s,y:Y+.15,z:z-Math.sin(r)*.85*s,a:r-s*PI/2,sit:1})});
  place([[merge([tint(new T.CylinderGeometry(.42,.42,.05,10).translate(0,.74,0),'#e8e0d0'),tint(new T.CylinderGeometry(.04,.2,.74,6).translate(0,.37,0),'#3a3f42'),...[-1,1].flatMap(s=>[tint(kiste(.42,.06,.42,s*.85,.44,0),'#8a5a3a'),tint(kiste(.05,.46,.42,s*1.06,.46,0),'#8a5a3a'),tint(kiste(.34,.44,.34,s*.85,0,0),'#5a4030')])]),mats[3]]],T1,false,240,300);
  U1.forEach((l,i)=>l.length&&place([[merge([tint(new T.ConeGeometry(1.75,.7,8).translate(0,2.55,0),S1[i]),tint(new T.CylinderGeometry(.04,.04,2.5,5).translate(0,1.25,0),'#6a5040')]),mats[3]]],l,true,420,300));yield;
  // Marktstände am Römerberg, Bänke und Büsche am Main
  for(const[x,z,r]of[[9662,-6252,.3],[9668,-6240,0],[9700,-6236,-.2],[9704,-6276,.5],[9680,-6278,-.3],[9712,-6229,.2],[9719,-6231,-.15],[9726,-6229,.1],[9733,-6232,-.3],[9676,-6222,.1],[9683,-6220,-.1],[9697,-6221,.2]]){const c=any(['#c8382c','#3f7a5a','#d8a03c']);teil(kiste(3,.9,1.4,0,0,0),'#9a6a42',x,z,r,Y+.1);for(const e of[-1.4,1.4])for(const o of[-.6,.6])teil(kiste(.09,2.5,.09,e,0,o),'#6a4a30',x,z,r,Y+.1);for(let i=0;i<6;i++)teil(kiste(.56,.08,2.1,-1.4+i*.56,2.45,0),i%2?'#fff8ec':c,x,z,r,Y+.1);plauder.push({x:x+Math.sin(r)*2,y:Y+.1,z:z+Math.cos(r)*2,a:rnd()*6})}
  const bank=[];for(let x=8930;x<10560;x+=27)for(const[z,r]of[[N0-6.5,0],[S0+6.5,PI]])if(Math.abs(x-STEG)>12){bank.push({x,y:Y+.05,z,r});if(rnd()<.4)seats.push({x:x+(rnd()-.5),y:Y+.05,z,a:r,sit:1})}
  place([[merge([tint(kiste(1.9,.07,.5,0,.45,0),'#8a5f3c'),tint(kiste(1.9,.45,.07,0,.55,-.25),'#8a5f3c'),tint(kiste(.08,.45,.45,-.75,0,0),'#3a4042'),tint(kiste(.08,.45,.45,.75,0,0),'#3a4042')]),mats[3]]],bank,false,260,300);
  for(let i=0;i<150;i++){const x=8900+rnd()*1660,s=rnd()<.5?-1:1,z=MZ+s*(MR+15+rnd()*8);if(Math.abs(x-STEG)>16){const R=.8+rnd()*.7,c=any(['#4f8038','#5f9444','#3f7034','#7aa04c']);for(let j=0;j<3+(i&1);j++){const a=j*2.4+i,e=j?R*.75:0,r=R*(j?.42+wuerfel(i,j,71)*.18:.68);put(8,tint(new T.SphereGeometry(r,7,4).rotateY(a).scale(1.1,.9,1.1).translate(x+Math.cos(a)*e,Y+r*.55,z+Math.sin(a)*e),j===1?'#86ac52':c))}}}yield; // je Busch drei bis vier Ballen
  // Promenade: Blumenkübel, Radständer und Bänke zum Wasser, ab Grafikstufe 2
  for(let x=8943,i=0;x<10560;x+=27,i++)for(const[z,e]of[[N0-3.6,1],[S0+3.6,-1]]){if(Math.abs(x-STEG)<14)continue;const q=(g,c)=>put(8,tint(g,c));
   if(i%3===0){for(let j=0;j<4;j++){for(const d of[-.34,.34])q(kiste(.09,.8,.09,x+j*.7+d*.4,Y,z+d),'#56636a');q(kiste(.09,.09,.77,x+j*.7,Y+.78,z),'#56636a')}}
   else if(i%3===1){q(kiste(1.5,.55,.7,x,Y,z),'#b8a890');q(kiste(1.62,.1,.82,x,Y+.55,z),'#d8ccb4');for(let j=0;j<4;j++)q(new T.IcosahedronGeometry(.27,0).translate(x-.54+j*.36,Y+.76,z),j%2?'#5f9444':['#d8483c','#f0b838','#e878a0'][(i+j/2|0)%3])}
   else{q(kiste(1.9,.07,.5,x,Y+.45,z+e*7),'#9a6a42');q(kiste(1.9,.45,.07,x,Y+.55,z+e*6.75),'#9a6a42');for(const d of[-.75,.75])q(kiste(.08,.45,.45,x+d,Y,z+e*7),'#3a4042')}}
  yield;
  // Leute: auf den Gehwegen, in den Lokalen, im Gespräch auf den Plätzen
  for(const[x,z]of[[9684,-6262],[9696,-6248],[9676,-6226],[9690,-6218],[9712,-6240],[9390,-6708],[9410,-6700],[9375,-6702],[9300,-6330],[9365,-6330],[9240,-6300],[9860,-6225]])plauder.push({x,y:Y+.15,z,a:rnd()*6});
  const lang=(r,x0,x1,z,s)=>{let a=-1,b=-1;r.P.forEach((p,i)=>{if(Math.abs(p.z-z)<4&&p.x>=x0&&p.x<=x1){if(a<0)a=i;b=i}});return a<0?[]:[{r,s,a:a*r.STEP,b:b*r.STEP}]},G=[];for(let x=8950;x<10500;x+=310)G.push([x+155,-6150,[...[-1,1].flatMap(s=>lang(ring,x,x+300,-6190,s)),...[-1,1].flatMap(s=>lang(ring,x,x+300,-6014,s))]]);
  G.push([9340,-6420,[-1,1].map(s=>({r:wall,s,a:75,b:420}))],[9640,-6690,[-1,1].map(s=>({r:wall,s,a:560,b:960}))],[10080,-6690,[-1,1].map(s=>({r:wall,s,a:970,b:1330}))]);
  for(const[x,z,walks]of G){const hier=p=>G.reduce((m,g)=>Math.hypot(g[0]-p.x,g[1]-p.z)<Math.hypot(m[0]-p.x,m[1]-p.z)?g:m)[0]===x&&(G.reduce((m,g)=>Math.hypot(g[0]-p.x,g[1]-p.z)<Math.hypot(m[0]-p.x,m[1]-p.z)?g:m)[1]===z);join(x,z,{walks,seats:seats.filter(hier),chats:plauder.filter(hier)})}}yield;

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

 for(const[key,h]of heaps){for(let k=0;k<mats.length;k++){if(!h[k].length)continue;const g=merge(h[k]);g.computeBoundingSphere();yield;dicht(g);const m=new T.Mesh(g,mats[k]),q=g.boundingSphere;m.castShadow=k<5&&key!=='turm'&&(key!=='fern'||k===0);m.receiveShadow=true;if(k===0)m.onBeforeRender=()=>{mats[0].metalness=leistung.jetzt.detail>0?1:0}; // ohne Umgebungsbild (Stufe 0) wäre Metall schwarz
  S.add(m);watch(m,q.center.x,q.center.z,q.radius,k===11?140:key==='fern'||key==='turm'?4300:k===7?(key[0]==='L'?420:350):k===10?700:k===8?70:k===5?900:k===6?430:k===3?1800:2300,k===11?3:k===8?2:key==='turm'||key[0]==='G'?1:0);yield}}
 heaps.clear()};
let begun=false;
// Uferwiese zwischen Kaimauer und Gehweg: wie grün das Gelände dort getönt wird, am Wasser am sattesten
const ufer=(x,z)=>{const d=Math.abs(z-MZ)-MR;return d<-2||d>32||x<8860||x>10580?0:(.9-.15*ease(d,3,9))*(1-ease(d,27,32))*ease(x,8860,8900)*(1-ease(x,10540,10580))};
return{x:mid.x,z:mid.z,paved,built,ufer,lots,get begun(){return begun},build:()=>{begun=true;return build()}}};

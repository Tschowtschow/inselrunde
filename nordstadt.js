/* Osterhaven, die Holzstadt im Nordland: bunte Giebelhäuser, Speicher am Binnenhafen, Stabkirche und Rathaus.
   nordstadt(...) legt beim Aufbau der Welt nur den Plan fest (Hausplätze, Pflaster, Gehwege, Cafés).
   Gebaut wird in kleinen Schritten mit build(), sobald der Fahrer in die Nähe kommt. tick() bewegt die Boote. */
self.nordstadt=({T,S,byId,on,at,dirAt,off,mouth,ground,rnd,pond,tree,kit})=>{
const V3=T.Vector3,PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=(v,a,b)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},any=a=>a[rnd()*a.length|0];
const WALK=10.2,Y=12.1; // Abstand der Fassaden von der Straßenmitte, Höhe von Kai und Plätzen
const main=byId.kueste,lane=byId.speicher,korn=byId.korn,mid={x:4338,z:-5700};
const town=main.P.reduce((b,p,i)=>Math.hypot(p.x-4300,p.z+5560)<Math.hypot(main.P[b].x-4300,main.P[b].z+5560)?i:b,0)*main.STEP;
const quarter=[{r:main,a:town-290,b:town+385},{r:lane,a:0,b:lane.LEN},{r:korn,a:korn.LEN-150,b:korn.LEN}];

/* ================= Plan ================= */
const pts=quarter.flatMap((c,k)=>{const o=[];for(let d=c.a;d<=c.b;d+=9)o.push({...on(c.r,()=>at(d)),e:k===0?Math.min(d-c.a,c.b-d):k===2?d-c.a:99});return o});
const plaza={x:4338,z:-5522,r:26},yard={x:4340,z:-5792,r:24}; // Rathausplatz und Kirchhof
const outside=(x,z)=>Math.max(pond.x0-x,x-pond.x1,pond.z0-z,z-pond.z1); // Abstand zum Hafenbecken, innen negativ
const paved=(x,z)=>{if(x<3900||x>4800||z>-5440||z<-5960)return 0;let k=0;for(const p of pts){const d=Math.hypot(p.x-x,p.z-z);if(d<26)k=Math.max(k,(1-ease(d,12,25))*ease(p.e,0,40))}
 return Math.max(k,1-ease(outside(x,z),12,20),1-ease(Math.max(Math.abs(x-plaza.x)-22,Math.abs(z+5536)-20),0,8))};
const lots=[],walks=[],seats=[],chats=[],cafes=[];
const axes=l=>[[Math.cos(l.a),-Math.sin(l.a),l.w/2],[Math.sin(l.a),Math.cos(l.a),l.t/2]],
 hit=(a,b)=>![...axes(a),...axes(b)].some(([x,z])=>{const R=l=>axes(l).reduce((s,[p,q,h])=>s+h*Math.abs(p*x+q*z),0);return Math.abs((a.cx-b.cx)*x+(a.cz-b.cz)*z)>R(a)+R(b)-.1}),
 way=[main,lane,korn].flatMap(r=>r.P.filter(p=>p.x>3900&&p.x<4800&&p.z<-5440)),
 lot=(A,B,o)=>{const w=Math.hypot(B.x-A.x,B.z-A.z),x=(A.x+B.x)/2,z=(A.z+B.z)/2,t=o.t||9+rnd()*4,a=Math.atan2(-(B.z-A.z),B.x-A.x),l={x,z,y:(A.y+B.y)/2+.1,w,t,a,cx:x-Math.sin(a)*t/2,cz:z-Math.cos(a)*t/2,r:Math.hypot(w,t)/2,...o,t};
  for(const s of[-1,0,1])for(const q of[0,.5,1]){const X=x+Math.cos(a)*s*w/2-Math.sin(a)*t*q,Z=z-Math.sin(a)*s*w/2-Math.cos(a)*t*q;
   if(outside(X,Z)<(o.quay?9:16)||Math.hypot(X-yard.x,Z-yard.z)<yard.r||Math.abs(X-plaza.x)<25&&Math.abs(Z-plaza.z)<32||way.some(p=>(p.x-X)**2+(p.z-Z)**2<(WALK-1.2)**2))return null}
  if(lots.some(b=>hit(b,l)))return null;lots.push(l);return l};
// Speicher rund um das Hafenbecken, Wand an Wand
{const row=(x,z,dx,dz,len)=>{let s=0;while(s<len-6){const w=Math.min(len-s,7.4+rnd()*1.8);lot({x:x+dx*s,y:Y-.1,z:z+dz*s},{x:x+dx*(s+w),y:Y-.1,z:z+dz*(s+w)},{quay:1,gable:1,fl:2+(rnd()*2|0),t:12+rnd()*3,store:rnd()<.7,shop:rnd()<.45,cafe:rnd()<.3});s+=w+.05}};
 row(pond.x0+2,pond.z0-11,1,0,pond.x1-pond.x0-4);row(pond.x0-11,pond.z0+72,0,-1,68);row(pond.x1+11,pond.z0+4,0,1,68)}
// Häuser an den Straßen: im Zentrum dicht, zum Rand hin mit Gärten dazwischen
for(const c of quarter)for(const s of[-1,1]){let d=c.a+8;while(d<c.b-10){const F=q=>off(c.r,q,s*WALK),gable=rnd()<.62,w=gable?7+rnd()*2.2:9.5+rnd()*3.5,A=F(d);let e=d+w*.6;while(e<d+w*2&&Math.hypot(F(e).x-A.x,F(e).z-A.z)<w)e+=.25;const B=F(e);
  const busy=c.r===main,l=!mouth(c.r,d,s,25)&&!mouth(c.r,e,s,25)&&lot(s>0?B:A,s>0?A:B,{gable,fl:busy?1+(rnd()*1.7|0):1+(rnd()*1.25|0),shop:rnd()<(busy?.5:.28),cafe:rnd()<(busy?.36:.25),lane:1});
  d=l?e+(rnd()<(busy?.25:.5)?3+rnd()*5:.9):d+3}}
const Fr=(x,y,z,a)=>({x,y,z,s:Math.sin(a),c:Math.cos(a)}),turned=(F,x,z,a=0)=>{const q=Math.atan2(F.s,F.c)+a;return{x:F.x+x*F.c+z*F.s,y:F.y,z:F.z-x*F.s+z*F.c,s:Math.sin(q),c:Math.cos(q)}};
const NAMES=['Café Nordlys','Kaffeestube Lund','Zimt & Kardamom','Teehaus Fjell','Hafenbäckerei','Fischhalle','Wollstube','Buchhandlung'],tables=[],pots=[];
for(const l of lots)if(l.cafe){l.name=rnd()*5|0;const F=Fr(l.x,l.y,l.z,l.a),n=Math.max(1,Math.floor((l.w-1)/2.7));for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.7;if(n>2&&i===1)continue;const q=turned(F,x,2.05);tables.push({x:q.x,y:q.y,z:q.z,r:l.a});for(const s of[-1,1])if(rnd()<.6){const e=turned(q,s*.68,0);seats.push({x:e.x,y:q.y,z:e.z,a:l.a-s*PI/2,sit:1})}}
 if(l.lane)cafes.push({x:F.x+F.s*2.05,z:F.z+F.c*2.05,name:NAMES[l.name]})}
// Gehwege: beide Straßen und der Kai rund um das Becken
const quayR=(()=>{const o=5.2,[a,b,c,d]=[pond.x0-o,pond.x1+o,pond.z0-o,pond.z1+o],q=[[a,c],[b,c],[b,d],[a,d]],P=[];for(let k=0;k<4;k++){const[x,z]=q[k],[u,v]=q[(k+1)%4],n=Math.round(Math.hypot(u-x,v-z)/4);for(let i=0;i<n;i++)P.push(new V3(mix(x,u,i/n),Y-.1,mix(z,v,i/n)))}const LEN=2*(b-a+d-c);return{P,N:P.length,LEN,STEP:LEN/P.length,closed:true}})();
walks.push({r:quayR,s:1,a:1,b:quayR.LEN-1,sea:1});
for(const c of quarter)for(const s of[-1,1]){let a=null;for(let d=c.a;d<=c.b+3;d+=3){const good=d<=c.b&&!mouth(c.r,d,s,23);if(good)a??=d;else if(a!==null){if(d-a>40)walks.push({r:c.r,s,a:a+1,b:d-4});a=null}}}
const stalls=[];for(let i=0;i<6;i++)stalls.push(Fr(pond.x0+22+i*31,Y,pond.z1+5.2,0));
for(const F of stalls){seats.push({x:F.x,y:Y,z:F.z-1.1,a:0,stand:1});if(rnd()<.8)seats.push({x:F.x+(rnd()-.5)*2,y:Y,z:F.z+1.75,a:PI,stand:1})}
for(const[x,z]of[[4326,-5538],[4352,-5533],[4343,-5545],[4226,-5640],[4452,-5615],[4300,-5684],[4391,-5685]])chats.push({x,y:Y,z,a:rnd()*6});
const built=(x,z,r)=>paved(x,z)>.35||x>3900&&x<4800&&z<-5440&&z>-5960&&(Math.hypot(x-yard.x,z-yard.z)<14+r||Math.abs(x-plaza.x)<16+r&&Math.abs(z+5510)<10+r||lots.some(l=>Math.hypot(l.cx-x,l.cz-z)<l.r+r*.6));
// Birken und Tannen zwischen den Häusern, Birken am Kirchhof
{const put=(k,x,z,s)=>tree(k,{x,y:ground(x,z)-.1,z,r:rnd()*6,k:s,c:k==='birch'?new T.Color(any(['#9cc04a','#b4cc5a','#8fb84a'])):new T.Color().setHSL(.2+rnd()*.05,.25,.9)});
 for(let i=0;i<13;i++){const a=i/13*2*PI+.25;if(Math.abs(Math.sin(a/2-PI*.75))<.2)continue;put('birch',yard.x+Math.sin(a)*21,yard.z+Math.cos(a)*21,.75+rnd()*.3)}
 for(const[x,z]of[[-19,-5543],[-19,-5528],[19,-5525],[20,-5544]])tree('birch',{x:plaza.x+x,y:Y,z,r:x+z,k:.62,c:new T.Color('#9cc04a')}); // auf den Baumscheiben am Rathausplatz
 for(let i=0,n=0;i<1400&&n<140;i++){const x=3990+rnd()*720,z=-5950+rnd()*480;if(!built(x,z,6)&&Math.hypot(x-yard.x,z-yard.z)>25){put(rnd()<.6?'birch':'fir',x,z,.6+rnd()*.45);n++}}}

/* ================= Bauen ================= */
const boats=[];
const build=function*(){
 const{std,tex,paint,grain,merge,dicht,tint,strip,place,watch,bow,glowM,bulbM,poolM,water,night}=kit();
 const AT=2048,HT=1024,at_={},put=(k,x,y,w,h)=>at_[k]=[x/AT,1-(y+h)/HT,(x+w)/AT,1-y/HT];
 const atlas=tex(paint(AT,HT,(g,W,H)=>{const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},glass=(x,y,w,h,a,b)=>{const q=g.createLinearGradient(x,y,x+w*.5,y+h);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x,y,w,h)};box('#e8e4da',0,0,W,H);
  // Sprossenfenster mit weißem Rahmen, 1,5 × 1,75 m
  for(let i=0;i<8;i++){const x=i*256,lit=i>3;box('#f4f1ea',x,0,256,256);box('rgba(0,0,0,.18)',x+20,22,216,214);glass(x+26,28,204,204,lit?'#e9c58c':'#9fb7c4',lit?'#7a5230':'#26343e');
   if(lit){box('rgba(255,250,240,.85)',x+26,28,34,204);box('rgba(255,250,240,.85)',x+196,28,34,204)}else if(i%2){g.fillStyle='rgba(250,248,240,.8)';g.beginPath();g.moveTo(x+26,28);g.lineTo(x+230,28);g.quadraticCurveTo(x+150,60,x+128,28);g.quadraticCurveTo(x+100,70,x+26,96);g.fill()}
   if(i%4===2){for(let k=0;k<5;k++){box('#fff6df',x+66+k*28,172-Math.abs(k-2)*-10,7,34);box('#ffca5a',x+67+k*28,162+Math.abs(k-2)*10,5,9)}box('#8a5a34',x+60,206,134,8)}else if(i%4===1){box('#a5583a',x+96,196,64,34);g.fillStyle='#5c8040';g.beginPath();g.arc(x+128,178,30,0,7);g.fill();g.fillStyle='#e8505f';for(let k=0;k<6;k++){g.beginPath();g.arc(x+108+k*8,166+k%3*9,5,0,7);g.fill()}}
   box('#f8f6f0',x+122,28,12,204);box('#f8f6f0',x+26,96,204,10);box('#ffffff',x,0,256,12);box('#d8d2c4',x,240,256,16);put('win'+i,x,0,256,256)}
  // Ladenfronten aus Holz, 5 × 2,9 m
  for(let i=0;i<4;i++){const x=i*512,y=264,c=['#2f4a45','#6d2f28','#33475f','#4c3a2a'][i];box(c,x,y,512,300);for(let k=0;k<512;k+=22)box('rgba(0,0,0,.14)',x+k,y,2,300);
   for(const[X,w]of[[18,176],[318,176]]){box('#efe9db',x+X-7,y+32,w+14,206);glass(x+X,y+39,w,192,'#f2cf94','#6b4326');for(let r=0;r<2;r++){box('#6b4a30',x+X,y+122+r*58,w,6);for(let k=0;k<8;k++){g.fillStyle=(i<2?['#d9a35c','#c07f3d','#f0d9b0','#8c4f2b']:['#a33a2c','#e8e0cf','#3f6a86','#c9a24a','#5c7d5a'])[rnd()*(i<2?4:5)|0];g.beginPath();g.roundRect(x+X+8+k*21,y+100+r*58+rnd()*8,15,20,6);g.fill()}}
    box('#efe9db',x+X+w/2-4,y+39,8,192);box('#efe9db',x+X,y+84,w,6)}
   box('#efe9db',x+208,y+30,96,270);box(c,x+216,y+38,80,262);glass(x+226,y+50,60,110,'#f2cf94','#7a5030');box('#d9b45a',x+284,y+176,6,20);box('rgba(255,255,255,.14)',x,y+4,512,6);put('shop'+i,x,y,512,300)}
  // Haustüren, Ladeluken, Uhr
  ['#33586b','#8f2f26','#3f5f45','#caa04a'].forEach((c,i)=>{const x=i*168,y=572;box('#f4f1ea',x,y,160,300);box(c,x+20,y+52,120,248);glass(x+22,y+14,116,30,'#e9c58c','#6a4a2c');for(const X of[32,86])for(const[a,b]of[[64,96],[176,108]]){box('rgba(0,0,0,.22)',x+X,y+a,42,b);box('rgba(255,255,255,.1)',x+X+4,y+a+4,34,b-8)}box('#e2c25a',x+76,y+172,7,14);put('door'+i,x,y,160,300)});
  for(let i=0;i<2;i++){const x=680+i*168,y=572;box('#efe9db',x,y,160,300);box(['#3f3a34','#5a6a5c'][i],x+12,y+12,136,288);for(let k=0;k<136;k+=17)box('rgba(0,0,0,.25)',x+12+k,y+12,2,288);box('#1f1c19',x+78,y+12,4,288);for(const q of[50,230])box('#1f1c19',x+16,y+q,128,8);put('hatch'+i,x,y,160,300)}
  {const x=1024,y=572;g.save();g.translate(x+150,y+150);g.fillStyle='#20383a';g.beginPath();g.arc(0,0,148,0,7);g.fill();g.fillStyle='#f5efdf';g.beginPath();g.arc(0,0,128,0,7);g.fill();for(let i=0;i<12;i++){g.fillStyle='#22282a';g.fillRect(-4,-120,8,i%3?14:28);g.rotate(PI/6)}g.rotate(.9);g.fillRect(-6,-74,12,84);g.rotate(2.2);g.fillRect(-4,-108,8,120);g.restore();put('clock',x+20,y+20,260,260)}
  NAMES.forEach((n,i)=>{const x=i%4*512,y=880+(i>>2)*72;box(['#22384a','#5a2a22','#2f4a3c','#3a2f28'][i%4],x,y,512,68);g.strokeStyle='#d9b96a';g.lineWidth=3;g.strokeRect(x+7,y+7,498,54);g.fillStyle='#f6e8c4';g.font='600 44px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,x+256,y+36,470);put('sign'+i,x,y,512,68)})}));yield;
 const nightT=tex(paint(AT/2,HT/2,g=>{g.scale(.5,.5);g.fillStyle='#000';g.fillRect(0,0,AT,HT);const warm=(x,y,w,h,k=1,[a,b]=['#ffdf9e','#e08a34'])=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,a);q.addColorStop(1,b);g.globalAlpha=k;g.fillStyle=q;g.fillRect(x,y,w,h);g.globalAlpha=1},bar=(x,y,w,h)=>{g.fillStyle='#2a1c10';g.fillRect(x,y,w,h)};
  for(let i=4;i<8;i++){const x=i*256;warm(x+26,28,204,204,1,[['#ffdf9e','#e08a34'],['#ffc56e','#b85a1e'],['#fff1cf','#d6b268'],['#e8b478','#8a4a24']][i-4]);bar(x+122,28,12,204);bar(x+26,96,204,10)}
  for(let i=0;i<4;i++){const x=i*512,y=264;for(const X of[18,318]){warm(x+X,y+39,176,192);bar(x+X+84,y+39,8,192);bar(x+X,y+84,176,6);for(let r=0;r<2;r++){bar(x+X,y+122+r*58,176,6);for(let k=0;k<8;k++)bar(x+X+9+k*21,y+103+r*58,12,18)}}warm(x+226,y+50,60,110)}
  g.fillStyle='#ffe9bd';g.globalAlpha=.8;g.beginPath();g.arc(1174,722,126,0,7);g.fill()}));self.ressourcen.schone(atlas);self.ressourcen.schone(nightT);yield;
 // Bretter, Schindeln, Ziegel, Planken: hell gehalten, die Farbe kommt aus den Punkten
 const lines=(w,h,f)=>tex(paint(w,h,(g,W,H)=>{f(g,W,H);grain(g,W,H,16)})),shade=(v,k=1)=>`rgb(${v*k|0},${v*k|0},${v*k|0})`;
 const plankT=lines(512,256,(g,w,h)=>{for(let k=0;k<20;k++){const x=k*25.6;g.fillStyle=shade(214+rnd()*38);g.fillRect(x,0,26,h);g.fillStyle='rgba(0,0,0,.42)';g.fillRect(x,0,2.4,h);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+2.4,0,1.6,h);for(let i=0;i<3;i++){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(x+4+rnd()*18,rnd()*h,1.5,40+rnd()*120)}}}),
  shingT=lines(256,256,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const X=x*32+y%2*16;for(const a of[0,-w]){g.fillStyle=shade(175+(x*37+y*53)%17*4);g.beginPath();g.roundRect(X+a+1,y*32-8,30,38,10);g.fill()}g.fillStyle='rgba(0,0,0,.25)';for(const a of[0,-w])g.fillRect(X+a,y*32+29,32,3)}}),
  brickT=lines(256,256,(g,w,h)=>{g.fillStyle='#c9c2b6';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<4;x++){g.fillStyle=shade(190+rnd()*60);const X=x*64+y%2*32;for(const a of[0,-w])g.fillRect(X+a+1.5,y*16+1.5,61,13)}}),
  cobT=tex(paint(256,256,(g,w,h)=>{g.fillStyle='#77756d';g.fillRect(0,0,w,h);const Z=Array.from({length:64},()=>rnd()),k=25.6; /* 64 Würfe wie bisher, sonst sähen die Häuser anders aus */
   for(let y=0;y<10;y++)for(let x=0;x<10;x++){const v=146+Z[(y*10+x*7)%64]*24|0,X=x*k+y%2*k/2;g.fillStyle=`rgb(${v},${v*.975|0},${v*.93|0})`;for(const a of[0,-w]){g.beginPath();g.roundRect(X+a+1.4,y*k+1.4,k-2.6,k-2.6,7);g.fill()}}grain(g,w,h,14)}));yield;
 const heaps=new Map(),heap=(x,z)=>{const k=Math.floor(x/200)+','+Math.floor(z/200);if(!heaps.has(k)){const h=['wood','pic','roof','bits','brick','trim','halm'].map(()=>({p:[],n:[],u:[],c:[]}));h[2].halm=h[6];heaps.set(k,h)}return heaps.get(k)};
 const col=new T.Color(),n_=new V3(),e1=new V3(),e2=new V3(),
  face=(b,F,q,uv,c)=>{const je=Array.isArray(c);if(!je)col.set(c);const w=q.map(([x,y,z])=>[F.x+x*F.c+z*F.s,F.y+y,F.z-x*F.s+z*F.c]);e1.set(w[1][0]-w[0][0],w[1][1]-w[0][1],w[1][2]-w[0][2]);e2.set(w.at(-1)[0]-w[0][0],w.at(-1)[1]-w[0][1],w.at(-1)[2]-w[0][2]);n_.crossVectors(e1,e2).normalize();for(const i of q.length>3?[0,1,2,0,2,3]:[0,1,2]){if(je)col.set(c[i]);b.p.push(...w[i]);b.n.push(n_.x,n_.y,n_.z);b.u.push(...uv[i]);b.c.push(col.r,col.g,col.b)}},
  flat=(w,h)=>[[0,0],[w/4,0],[w/4,h/4],[0,h/4]],
  box=(b,F,x,y,z,w,h,d,c)=>{const X=x+w/2,x0=x-w/2,Y=y+h,Z=z+d/2,z0=z-d/2;face(b,F,[[x0,y,Z],[X,y,Z],[X,Y,Z],[x0,Y,Z]],flat(w,h),c);face(b,F,[[X,y,z0],[x0,y,z0],[x0,Y,z0],[X,Y,z0]],flat(w,h),c);face(b,F,[[X,y,Z],[X,y,z0],[X,Y,z0],[X,Y,Z]],flat(d,h),c);face(b,F,[[x0,y,z0],[x0,y,Z],[x0,Y,Z],[x0,Y,z0]],flat(d,h),c);face(b,F,[[x0,Y,Z],[X,Y,Z],[X,Y,z0],[x0,Y,z0]],flat(w,d),c);if(y>1)face(b,F,[[x0,y,z0],[X,y,z0],[X,y,Z],[x0,y,Z]],flat(w,d),c)},
  pic=(b,F,x,y,z,w,h,k,c='#fff')=>{const[a,q,e,r]=at_[k];face(b,F,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],[[a,q],[e,q],[e,r],[a,r]],c)},
  slope=(R,F,q,c)=>{if(c===GRAS)return wiese(R,F,q);const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),h=d(q[0],q.at(-1)),w=d(q[0],q[1]),v=q.length>3?d(q[3],q[2]):0;face(R,F,q,[[0,0],[w/2.2,0],[(w+v)/4.4,h/2.2],[(w-v)/4.4,h/2.2]],c)},
  ledge=(b,F,x,y,w,h,d,c)=>{const a=x-w/2,e=x+w/2,Y=y+h;for(const q of[[[a,y,d],[e,y,d],[e,Y,d],[a,Y,d]],[[a,Y,d],[e,Y,d],[e,Y,0],[a,Y,0]],[[a,y,0],[e,y,0],[e,y,d],[a,y,d]],[[e,y,d],[e,y,0],[e,Y,0],[e,Y,d]],[[a,y,0],[a,y,d],[a,Y,d],[a,Y,0]]])face(b,F,q,flat(1,1),c)}, // Leiste vor der Wand, ohne Rückseite
  fen=(H,F,x,y,w,h,c)=>{ledge(H[5],F,x,y-.08,w+.18,.1,.17,c);ledge(H[5],F,x,y+h-.01,w+.24,.12,.14,c)}, // Sims und Verdachung an den Straßenfronten
 // unten verwitterte Bretter und Sockelschatten: 1 m Streifen, unten dunkel, oben Wandfarbe
  wetter=(b,F,w,y,c,z=.025)=>{const d=new T.Color(c).multiplyScalar(.6).lerp(new T.Color('#6d6a55'),.12);face(b,F,[[-w/2,y,z],[w/2,y,z],[w/2,y+1,z],[-w/2,y+1,z]],flat(w,1),[d,d,c,c])},
  wuerfle=(l,k)=>{const v=Math.sin(l.x*12.9898+l.z*78.233+k*37.719)*43758.5453;return v-Math.floor(v)}, // fester Zufall je Haus, ohne die Würfe zu verschieben
 /* Grasdach: keine Schindeln (alle Ecken auf einen Punkt der Textur), sondern gefleckte Farbe, unten dunkler, und Halme an der Traufe.
    q: erst die beiden Ecken an der Traufe, dann die am First */
  GRAS='#7f9a4a',punkt=[[.0625,.9375],[.0625,.9375],[.0625,.9375],[.0625,.9375]],gruen=(x,y,z,v)=>{const a=Math.sin(x*1.7+y*2.9+z*1.3)*Math.sin(x*.63-z*.81+y),b=Math.sin(x*4.1-z*3.3+y*5.7);return new T.Color('#86a546').lerp(new T.Color(a>0?'#b4b15a':'#5f8a3c'),Math.abs(a)*.8).multiplyScalar(1.05+.35*v+.12*b)},
  wiese=(R,F,q)=>{const P=(u,v)=>[0,1,2].map(k=>mix(mix(q[0][k],q[1][k],u),mix(q[3][k],q[2][k],u),v)),m=Math.max(1,Math.ceil(Math.hypot(...[0,1,2].map(k=>q[1][k]-q[0][k]))/1.1)),farbe=(p,v)=>gruen(F.x+p[0]*F.c+p[2]*F.s,p[1],F.z-p[0]*F.s+p[2]*F.c,v);
   for(let i=0;i<m;i++)for(let j=0;j<3;j++){const st=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[P(a/m,b/3),b/3]);face(R,F,st.map(s=>s[0]),punkt,st.map(([p,v])=>farbe(p,v)))}
   const n=Math.round(m*1.1/.17),zf=i=>Math.abs(Math.sin(i*78.233+F.x-F.z)*43758.5453)%1; /* dazu Büschel auf der Fläche */
   for(let i=0;i<m*14;i++){const u=zf(i)*.97,v=zf(i+.5)*.93,e=1/m/1.1;for(const k of[0,1]){const t=P(u+e*(k*.09+.01),v+.02);t[1]+=.1+zf(i+.7+k)*.14;face(R.halm,F,[P(u+e*k*.05,v),P(u+e*(k*.05+.055),v),t],punkt,farbe(t,zf(i+.3)*.7))}}for(let i=0;i<n;i++){const h=Math.abs(Math.sin(i*12.9898+F.x+F.z)*43758.5453)%1,a=P(i/n,0),b=P((i+1.3)/n,0),t=P((i+.4+h*.6)/n,-.02);t[1]+=.1+h*.22;face(R.halm,F,[a,b,t],punkt,farbe(a,.2+h*.6))}};
 /* Satteldach mit First in Blickrichtung über einem Baukörper w × t, dazu Giebelfelder und weiße Windbretter */
 const gabled=(H,F,w,t,h,rh,wall,roof,trim,{e=.5,o=.55,W=0}={})=>{const X=w/2+e,k=rh/(w/2),y0=h-e*k+.12,y1=h+rh+.12;
  for(const z of[0,-t])face(H[W],F,z?[[w/2,h,z],[-w/2,h,z],[0,h+rh,z]]:[[-w/2,h,z],[w/2,h,z],[0,h+rh,z]],[[0,0],[w/4,0],[w/8,rh/4]],wall);
  slope(H[2],F,[[X,y0,o],[X,y0,-t-o],[0,y1,-t-o],[0,y1,o]],roof);slope(H[2],F,[[-X,y0,-t-o],[-X,y0,o],[0,y1,o],[0,y1,-t-o]],roof);
  if(trim)for(const s of[-1,1])for(const[z,f]of[[o+.02,1],[-t-o-.02,-1]]){const q=[[s*X,y0-.3,z],[0,y1-.34,z],[0,y1+.04,z],[s*X,y0+.04,z]];face(H[3],F,s*f<0?q:q.reverse(),flat(1,1),trim)}
  box(H[3],F,0,y1-.06,-t/2,.24,.14,t+2*o,'#33363a')};
 // Walmdachkranz um einen kleineren Aufbau, für die Stabkirche
 const skirt=(R,F,w,t,y,u,v,Y1,z,c)=>{const a=w/2,b=t/2,p=u/2,q=v/2;slope(R,F,[[-a,y,z+b],[a,y,z+b],[p,Y1,z+q],[-p,Y1,z+q]],c);slope(R,F,[[a,y,z-b],[-a,y,z-b],[-p,Y1,z-q],[p,Y1,z-q]],c);slope(R,F,[[a,y,z+b],[a,y,z-b],[p,Y1,z-q],[p,Y1,z+q]],c);slope(R,F,[[-a,y,z-b],[-a,y,z+b],[-p,Y1,z+q],[-p,Y1,z-q]],c)};
 const PAINT=['#a8382b','#e0ad4c','#f0ebdf','#8f2f26','#6f8f7c','#b8492f','#4f7391','#e9d9b4','#c98a3c','#7f9fae','#a8382b','#d8c9b0'],ROOF=['#4d545d','#5f3a30','#3f444b','#6a6f74','#8a5040'];let was=0;const next=()=>was=(was+1+(rnd()*(PAINT.length-2)|0))%PAINT.length;
 let done=0;
 for(const l of lots){if(++done%5===0)yield;const H=heap(l.x,l.z),[W_,B_,R_,K_]=H,F=Fr(l.x,l.y,l.z,l.a),{w,t}=l,gh=3.35,sh=2.6+wuerfle(l,1)*.4,bs=.4+wuerfle(l,2)*.36,h=gh+l.fl*sh-(l.gable?1.1:.5),c=PAINT[next()],white=/f0eb|e9d9/.test(c),tr=white?'#7d8f96':'#f6f3ec',turf=!l.quay&&!l.shop&&rnd()<.16,rc=turf?GRAS:any(ROOF),wn=()=>'win'+((rnd()*4|0)+(rnd()<.55?4:0)),n=Math.max(2,Math.round(w/2.7)),bay=(w-.7)/n,X=i=>(i-(n-1)/2)*bay;
  box(W_,F,0,-4,-t/2,w,h+4,t,c);box(H[4],F,0,-4,-t/2,w+.12,4+bs,t+.12,'#8f8c88');
  wetter(W_,F,w,bs,c);wetter(W_,turned(F,0,-t,PI),w,bs,c);for(const s of[-1,1])wetter(W_,turned(F,s*w/2,-t/2,s*PI/2),t,bs,c);
  const erker=!l.quay&&!l.store&&l.fl>1&&wuerfle(l,3)<.45&&(n%2===1||bay>3.8),frei=(f,i)=>!erker||f||Math.abs(X(i))>1.9;
  if(erker){const y=gh+.3,H1=sh-.45,y1=y+H1,G=turned(F,0,.6);box(W_,F,0,y,.3,2.3,H1,.6,c);box(K_,F,0,y-.1,.32,2.44,.12,.66,tr);for(const s of[-1.12,1.12])box(K_,F,s,y,.58,.11,H1,.08,tr);slope(R_,F,[[-1.32,y1-.04,.8],[1.32,y1-.04,.8],[1.32,y1+.42,0],[-1.32,y1+.42,0]],rc);
   for(const s of[-1,1]){const q=[[s*1.15,y1,.6],[s*1.15,y1,0],[s*1.15,y1+.36,0]];face(W_,F,s>0?q:[q[1],q[0],q[2]],[[0,0],[.15,0],[.15,.09]],c)}
   pic(B_,G,0,y+.38,.04,1.42,1.5,'win'+(wuerfle(l,4)*8|0));fen(H,G,0,y+.38,1.42,1.5,tr)}
  for(const s of[-1,1])for(const z of[.02,-t-.02])box(K_,F,s*(w/2-.07),bs,z,.2,h-bs,.1,tr);
  if(l.gable){const rh=w/2*(1.02+rnd()*.22);gabled(H,F,w,t,h,rh,c,rc,tr,l.quay?{}:{e:.35+wuerfle(l,5)*.35,o:.35+wuerfle(l,6)*.4});
   if(l.store){pic(B_,F,0,h+.35,.06,1.25,1.9,'hatch'+(l.fl&1));for(let f=1;f<l.fl;f++)pic(B_,F,0,gh+(f-1)*sh+.3,.06,1.25,1.9,'hatch'+(l.fl&1));box(K_,F,0,h+rh*.8,.75,.18,.2,1.7,'#4a3a2c');box(K_,F,0,h+rh*.8-1.5,1.5,.03,1.5,.03,'#2b2a28');box(K_,F,0,h+rh*.8-1.7,1.5,.16,.2,.1,'#3a3a3a')}
   else if(rh>3.4){pic(B_,F,0,h+.55,.06,1.3,1.5,wn());fen(H,F,0,h+.55,1.3,1.5,tr)}
   for(let f=0;f<l.fl;f++){const y=gh+f*sh+.45;if(f>=l.fl-1)continue;for(let i=0;i<n;i++)if(!(l.store&&Math.abs(X(i))<.9)){const k=wn();if(frei(f,i)){pic(B_,F,X(i),y,.05,1.42,1.62,k);fen(H,F,X(i),y,1.42,1.62,tr)}}}
   if(rnd()<.8)box(H[4],F,w*.2*(rnd()<.5?1:-1),h+rh*.45,-t*.65,.75,rh*.55+.9,.75,'#a5604a')}
  else{const rh=t*(.36+rnd()*.1),S_=turned(F,w/2,-t/2,PI/2);gabled(H,S_,t,w,h,rh,c,rc,tr);for(let f=0;f<l.fl;f++){const y=gh+f*sh+.35;if(y+1.6<h+.3)for(let i=0;i<n;i++){const k=wn();if(frei(f,i)){pic(B_,F,X(i),y,.05,1.42,1.55,k);fen(H,F,X(i),y,1.42,1.55,tr)}}}
   {const G=turned(F,0,.35),q=Math.min(3.6,w*.36);box(W_,G,0,h-.15,-1.5,q,2.15,3,c);gabled(H,G,q,3.4,h+2,q*.52,c,rc,tr,{e:.3,o:.3});pic(B_,G,0,h+.25,.05,1.4,1.55,wn());fen(H,G,0,h+.25,1.4,1.55,tr)} // Zwerchgiebel
   box(H[4],F,w*.3,h+rh*.55,-t/2,.75,rh*.45+1,.75,'#a5604a')}
  // Seiten und Rückseite
  for(const s of[-1,1]){const S_=turned(F,s*w/2,-t/2,s*PI/2);if(!l.quay)for(const x of[-t/4,t/4])for(let f=0;f<=(l.gable?l.fl-1:0);f++)pic(B_,S_,x,f?gh+(f-1)*sh+.45:1.15,.08,1.42,1.62,wn())}
  {const S_=turned(F,0,-t,PI);for(let i=0;i<n;i++)pic(B_,S_,X(i),1.15,.08,1.42,1.62,wn())}
  if(l.shop||l.cafe){const nm=l.cafe?l.name:5+(rnd()*3|0),sw=Math.min(5.4,w-1.2);pic(B_,F,0,.02,.1,sw,2.75,'shop'+(l.cafe?rnd()*2|0:2+(rnd()*2|0)));box(K_,F,0,2.8,.14,sw+.3,.12,.3,tr);pic(B_,F,0,2.95,.16,Math.min(4,sw),.52,'sign'+nm);for(const s of[-1,1]){const q=turned(F,s*(w/2-.45),.6);pots.push({x:q.x,y:q.y,z:q.z,r:rnd()*6})}}
  else{const dx=rnd()*n|0;for(let i=0;i<n;i++)if(i===dx){const x=X(i);pic(B_,F,x,.28,.08,1.3,2.45,'door'+(rnd()*4|0));box(H[4],F,x,-.3,.55,1.9,.56,1.1,'#a09c96');
     const vor=!l.quay&&rnd()<.6;if(!vor&&wuerfle(l,7)<.7)slope(R_,F,[[x-.95,2.78,.85],[x+.95,2.78,.85],[x+.95,3.12,0],[x-.95,3.12,0]],rc); // Vordach
     if(vor){for(const s of[-1,1])box(K_,F,x+s*.85,.2,1.05,.12,2.6,.12,tr);const G=turned(F,x,1.25);gabled(H,G,2,1.25,2.75,.85,c,rc,tr,{e:.18,o:.12})}}else{pic(B_,F,X(i),1.1,.08,1.42,1.62,wn());fen(H,F,X(i),1.1,1.42,1.62,tr)}
   if(!l.quay&&rnd()<.3){const S_=turned(F,w/2,-t*.5,PI/2);for(let i=0;i<5;i++)for(let k=0;k<8;k++)box(K_,S_,-1+k*.27,.05+i*.24,.32,.23,.21,.5,any(['#b98a58','#a5743f','#c79a68']))}}} // Brennholz am Haus
 yield;
 /* Stabkirche: drei Stufen steiler Dächer, Dachreiter, Drachenköpfe */
 {const H=heap(yard.x,yard.z),[W_,B_,R_,K_,Q_]=H,F=Fr(yard.x,ground(yard.x,yard.z),yard.z+8,0),wood='#6a4227',dark='#3d2a1f',tar='#4a372b',z=-8;
  box(Q_,F,0,-3,z,15,3.5,20.5,'#8f8c88');box(W_,F,0,.5,z,11,2.7,17,dark);for(const[a,b]of[[13.4,0],[0,19]])for(const s of[-1,1])for(let k=-4;k<=4;k++){const x=a?s*a/2:k*1.62,Z=a?z+k*2.3:z+s*b/2;box(K_,F,x,.5,Z,.24,2.5,.24,wood);box(W_,F,x,.5,Z,a?.12:1.62,.95,a?2.3:.12,wood);box(W_,F,x,2.6,Z,a?.2:1.62,.4,a?2.3:.2,wood)}
  skirt(R_,F,15.2,21,2.8,9.2,15,5.6,z,tar);box(W_,F,0,5,z,9,4,14.6,wood);skirt(R_,F,10.8,16.4,8.6,6.6,12.2,11.4,z,tar);box(W_,F,0,10.8,z,6.4,3.2,12,wood);gabled(H,turned(F,0,z+6),6.4,12,14,6,wood,tar,'#8a5a34',{e:.7,o:.7});
  for(const s of[-1,1])for(const[y,x,d]of[[6.4,4.56,14],[11.9,3.26,11]]){const S_=turned(F,s*x,z,s*PI/2);for(let k=-2;k<=2;k++)pic(B_,S_,k*d/5.4,y,0,.8,1.1,'win'+(4+(k+2)%4),'#d8c8b0')}
  box(W_,F,0,18,z,3,4,3,wood);skirt(R_,F,4.2,4.2,21.9,1.5,1.5,25,z,tar);box(W_,F,0,24.8,z,1.4,1.6,1.4,wood);skirt(R_,F,2.4,2.4,26.3,.02,.02,34.5,z,tar);box(K_,F,0,34.2,z,.08,2,.08,'#d9b45a');box(K_,F,.35,35.4,z,.8,.35,.05,'#d9b45a');
  const G=turned(F,0,4.2);box(W_,G,0,.4,-1.6,3.6,3,3.4,wood);gabled(H,G,3.6,3.8,3.4,3.2,wood,tar,'#8a5a34',{e:.5,o:.6});pic(B_,G,0,.45,.13,1.7,2.9,'door1','#c98a5a');for(let k=0;k<3;k++)box(Q_,G,0,-.6,.6+k*.35,3.4,1.1-k*.3,.4,'#9a968f');
  gabled(H,turned(F,0,z-7.5),5,5,5,4,wood,tar,'#8a5a34',{e:.5,o:.4});box(W_,F,0,.5,z-10,5,4.5,5,wood);
  const snake=(x,y,Z,f,k)=>{const c=new T.CatmullRomCurve3([[0,0,0],[0,.5,.55],[0,1.25,.75],[0,1.75,1.25],[0,1.55,1.75]].map(p=>new V3(p[0],p[1]*k,p[2]*k*f)));const g=tint(new T.TubeGeometry(c,12,.13*k,7),'#5a3a24').translate(F.x+x,F.y+y,F.z+Z);return g},m=new T.Mesh(merge([snake(0,20,z+6.6,1,1.1),snake(0,20,z-18+11.4,-1,1.1),snake(0,6.6,4.7,1,.8)]),std(0xffffff,{vertexColors:true}));m.castShadow=true;S.add(m);watch(m,F.x,F.z,12,900);
  // Friedhofsmauer aus Feldsteinen
  for(let i=0;i<52;i++){const a=i/52*2*PI;if(Math.abs(Math.sin(a/2))<.1)continue;const x=yard.x+Math.sin(a)*18.5,Z=yard.z+Math.cos(a)*18.5;box(Q_,Fr(x,ground(x,Z)-.4,Z,a),0,0,0,2.3,1.25+rnd()*.15,.6,any(['#9a968f','#8a8781','#a5a19a']))}}
 yield;
 /* Rathaus aus Backstein mit Kupferhaube */
 {const H=heap(plaza.x,plaza.z),[W_,B_,R_,K_,Q_]=H,F=Fr(plaza.x,Y,-5521,PI),red='#b0573f',st='#e6dfd0',cu='#79b3a2';box(Q_,F,0,-3,-6,28,12.6,12,red);box(Q_,F,0,-3,-6,28.5,3.7,12.5,'#9a968f');box(K_,F,0,9.4,-6,28.7,.4,12.7,st);
  gabled(H,turned(F,14,-6,PI/2),12,28,9.7,6.2,red,cu,st,{W:4});for(const s of[-1,1])for(let f=0;f<2;f++)for(let i=0;i<4;i++){pic(B_,F,s*(4.9+i*2.45),1.5+f*3.9,.06,1.55,2.5,'win'+(4*(rnd()<.5)+i%4));box(K_,F,s*(4.9+i*2.45),4.05+f*3.9,.1,1.8,.25,.2,st)}
  const G=turned(F,0,1.4);box(Q_,G,0,-3,-3.6,7,24,7.2,red);for(const y of[5.2,12,17.6,20.8])box(K_,G,0,y,-3.6,7.4,.35,7.6,st);pic(B_,G,0,.3,.08,2.4,3.6,'door0');box(K_,G,0,4,.3,3.4,.4,.8,st);for(let k=0;k<4;k++)box(Q_,G,0,-.5,.5+k*.4,6-k*.0,.9-k*.2,.45,'#b5b0a6');
  for(let i=0;i<4;i++){const S_=turned(G,[0,3.5,0,-3.5][i],[0,-3.6,-7.2,-3.6][i],i*PI/2);pic(B_,S_,0,13.4,.1,3.2,3.2,'clock');for(const x of[-1.6,1.6])pic(B_,S_,x,18.4,.1,1.1,1.9,'win5');if(!i)for(const x of[-1.6,1.6])pic(B_,S_,x,7.4,.1,1.5,2.6,'win6')}
  const cap=new T.Mesh(new T.LatheGeometry([[5.1,0],[4.6,.5],[3.5,1.5],[3.1,2.7],[3.3,3.5],[2.6,4.8],[1.2,5.6],[1.05,7.2],[1.35,7.4],[1.1,8.2],[.4,9.4],[.14,12.5],[.01,13]].map(p=>new T.Vector2(...p)),20),std(0x79b3a2,{roughness:.55,metalness:.25})),q=turned(G,0,-3.6);cap.position.set(q.x,Y+21.1,q.z);cap.castShadow=true;S.add(cap);watch(cap,q.x,q.z,8,3000)}
 yield;
 /* Hafen: Wasser, Kai, Stege, Boote */
 const w=pond.x1-pond.x0,d=pond.z1-pond.z0,cx=(pond.x0+pond.x1)/2,cz=(pond.z0+pond.z1)/2;
 {const m=new T.Mesh(new T.PlaneGeometry(w+1,d+1).rotateX(-PI/2),water);m.position.set(cx,pond.y,cz);S.add(m);watch(m,cx,cz,110,1500)}
 {const D=11,F=Fr(cx,Y,cz,0),b={p:[],n:[],u:[],c:[]},quad=(x0,x1,z0,z1,y,t)=>{const p=[[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]];face(b,F,p,p.map(q=>t?[q[2]/4,q[0]/4]:[q[0]/4,q[2]/4]),'#a88f72')},a=w/2,e=d/2;
  quad(-a-D,a+D,-e-D,-e,0,0);quad(-a-D,a+D,e,e+9.7,0,0);quad(-a-D,-a,-e,e,0,1);quad(a,a+D,-e,e,0,1);
  for(const[x,z,l,r]of[[0,-e,w,0],[0,e,w,PI],[-a,0,d,PI/2],[a,0,d,-PI/2]]){const S_=turned(F,x,z,r);face(b,S_,[[-l/2,-4.5,0],[l/2,-4.5,0],[l/2,.02,0],[-l/2,.02,0]],flat(l,4.5),'#6f5a45');box(b,S_,0,-.12,.05,l,.3,.4,'#8a6f54')}
  for(const x of[-52,8,64]){box(b,F,x,-.75,-e+21,2.6,.16,42,'#b59c7e');for(let k=0;k<6;k++)for(const s of[-1.25,1.25])box(b,F,x+s,-4,-e+2+k*8,.28,3.9,.28,'#5a4736')}
  const g=new T.BufferGeometry();for(const[k,v,n]of[['position','p',3],['normal','n',3],['uv','u',2],['color','c',3]])g.setAttribute(k,new T.Float32BufferAttribute(b[v],n));const m=new T.Mesh(g,std(0xffffff,{map:plankT,vertexColors:true,roughness:.95,side:T.DoubleSide}));m.receiveShadow=true;m.castShadow=true;S.add(m);watch(m,cx,cz,110,1500)}
 yield;
 const cyl=(r0,r1,h,x,y,z,c,n=8)=>tint(new T.CylinderGeometry(r0,r1,h,n).translate(x,y,z),c),bx=(w,h,d,x,y,z,c)=>tint(new T.BoxGeometry(w,h,d).translate(x,y,z),c),vc=std(0xffffff,{vertexColors:true,roughness:.65,side:T.DoubleSide});
 const rod=(a,b,r,c)=>{const p=new V3(...a),q=new V3(...b),l=p.distanceTo(q),g=new T.CylinderGeometry(r,r,l,5).translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,1,0),q.sub(p).normalize()));return tint(g.translate(p.x,p.y,p.z),c)};
 const hull=(L,B,c)=>{const v=[],ix=[],cc=[],k=new T.Color(),N=18,M=12,sheer=t=>.75+.9*(t-.38)**2*2.4,half=t=>B/2*Math.min(1,.74+t*.8)*Math.pow(1-Math.pow(t,3.6),.75);
   for(let i=0;i<=N;i++){const t=i/N,b=half(t),y1=sheer(t),y0=-.7*(1-Math.pow(t,7));for(let j=0;j<=M;j++){const a=(j/M-.5)*PI,x=Math.sign(a)*Math.pow(Math.abs(Math.sin(a)),.7)*b,y=mix(y0,y1,1-Math.cos(a));v.push(x,y,(t-.5)*L+(y-y0)*t*t*.25);k.set(y<.08?'#6e2a22':y<.2?'#f2efe6':y>y1-.14?'#c9a26a':c);cc.push(k.r,k.g,k.b);if(i<N&&j<M){const q=i*(M+1)+j;ix.push(q,q+M+1,q+1,q+1,q+M+1,q+M+2)}}}
   for(let i=0;i<N;i++){const n=v.length/3;for(const t of[i/N,(i+1)/N])for(const s of[-1,1]){v.push(s*half(t)*.96,sheer(t)-.22,(t-.5)*L+.05);k.set('#c2a47c');cc.push(k.r,k.g,k.b)}ix.push(n,n+2,n+1,n+1,n+2,n+3)}
   const n=v.length/3;v.push(0,.4,-L/2);k.set(c);cc.push(k.r,k.g,k.b);for(let j=0;j<M;j++)ix.push(n,j,j+1);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setIndex(ix);g.computeVertexNormals();return g};
 const kutter=(c,L=11)=>merge([hull(L,3.7,c),bx(2.1,1.9,2.6,0,1.5,-L*.2,'#f4f1e8'),bx(2.5,.14,3,0,2.5,-L*.2,c),...[-1,1].map(s=>bx(.04,.6,1.7,s*1.06,1.85,-L*.2,'#22323c')),bx(1.6,.6,.04,0,1.85,-L*.2+1.31,'#22323c'),cyl(.08,.11,7,0,4,L*.1,'#b98a58'),rod([0,2.2,L*.1],[0,4.6,-L*.34],.06,'#b98a58'),rod([0,7.4,L*.1],[0,1.5,L*.49],.018,'#3a3a3a'),rod([0,7.4,L*.1],[0,1.2,-L*.47],.018,'#3a3a3a'),bx(1.3,.5,1.4,0,.95,L*.22,'#8a6a48'),tint(new T.TorusGeometry(.32,.09,8,16).rotateY(PI/2).translate(1.1,1.6,-L*.3),'#e8542e')]),
  segler=(c,L=15)=>merge([hull(L,3.9,c),bx(1.7,.6,4,0,1.1,-1,'#c9a26a'),cyl(.09,.14,13,0,7,1.6,'#c08a50'),cyl(.08,.12,10,0,5.5,-4,'#c08a50'),rod([0,2.6,1.4],[0,2.75,-3],.08,'#c08a50'),rod([0,2.5,-4.1],[0,2.6,-7.2],.07,'#c08a50'),tint(new T.CylinderGeometry(.2,.24,4.2,8).rotateX(PI/2).translate(0,2.95,-.8),'#a8442e'),tint(new T.CylinderGeometry(.17,.2,3,8).rotateX(PI/2).translate(0,2.8,-5.6),'#a8442e'),rod([0,1.3,L*.48],[0,2.1,L*.64],.08,'#c08a50'),rod([0,13.4,1.6],[0,2.1,L*.63],.018,'#3a3a3a'),rod([0,13.4,1.6],[0,10.4,-4],.015,'#3a3a3a'),...[-1,1].flatMap(s=>[rod([0,12,1.6],[s*1.8,1,.8],.016,'#3a3a3a'),rod([0,9,-4],[s*1.6,1,-4.8],.016,'#3a3a3a')])]),
  kahn=c=>merge([hull(4.4,1.6,c).scale(1,.62,1),bx(1.3,.05,.3,0,.32,-.4,'#b98a58'),bx(1.2,.05,.3,0,.32,.7,'#b98a58')]);
 for(const[g,x,z,a]of[[segler('#2f4a5f'),-46.8,-17,0],[kutter('#a8382b'),-57,-22,PI],[kutter('#3f6f8f',10),4.2,-20,0],[segler('#f0ebdf',13),13.4,-16,PI],[kutter('#d8a03c',9),60.6,-26,PI],[kutter('#4f7a5c',12),68.2,-20,0],[kutter('#c8502f',9),-20,46.6,PI/2],[kahn('#d8cdb8'),36,47.6,PI/2],[kahn('#7f9fae'),43,47.3,PI/2-.1],[kahn('#a8382b'),-82,30,.1],[segler('#7a2f28',14),-93.5,2,0],[kutter('#5f7f9a',10),94.6,-6,PI]]){const m=new T.Mesh(g,vc);m.position.set(cx+x,pond.y,cz+z);m.rotation.y=a;m.castShadow=m.receiveShadow=true;S.add(m);boats.push({m,p:rnd()*6});watch(m,m.position.x,m.position.z,8,1300)}
 yield;
 /* Fischmarkt am Kai */
 for(const[i,F]of stalls.entries()){const H=heap(F.x,F.z),K=H[3],c=['#a8382b','#2f5f7a','#c98a2c'][i%3];for(const x of[-1.6,1.6])for(const z of[-.9,1.1])box(K,F,x,0,z,.09,z>0?2.15:2.6,.09,'#8a6a48');for(let k=0;k<8;k++)for(const y of[1,-1])face(K,F,y>0?[[-1.9+k*.475,2.12,1.5],[-1.9+(k+1)*.475,2.12,1.5],[-1.9+(k+1)*.475,2.66,-1.1],[-1.9+k*.475,2.66,-1.1]]:[[-1.9+k*.475,1.9,1.5],[-1.9+(k+1)*.475,1.9,1.5],[-1.9+(k+1)*.475,2.12,1.5],[-1.9+k*.475,2.12,1.5]],flat(1,1),k%2?'#f4efe2':c);
  box(H[0],F,0,0,.5,3.2,.85,1,'#9a7a55');for(let k=0;k<5;k++){box(K,F,-1.25+k*.62,.85,.5,.56,.13,.85,'#c79a68');for(let q=0;q<6;q++)box(K,F,-1.42+k*.62+(q%3)*.17,.98,.3+(q/3|0)*.36,.11,.07,.3,any(i%2?['#c9d4da','#9fb2bd','#e08a6a','#d8dfe2']:['#d8453c','#e8b03c','#7a9a4a','#c9703c']))}}
 /* Gehwege aus Kopfstein, wie auf der Hauptinsel an den Straßen entlang */
 const cob=std(0xffffff,{map:cobT,vertexColors:true,roughness:.95,side:T.DoubleSide}),
  ton=(x,z)=>{const a=Math.sin(x*.21+2*Math.sin(z*.13))*Math.sin(z*.17+2*Math.sin(x*.09)),b=Math.sin(x*.057-z*.043),v=.9+.07*a+.03*b;return[v,v*(.985-.012*b),v*(.962-.035*b)]}, // große Flecken, mal wärmer, mal kühler
  WEISS=[1,1,1],tone=new Map(),hue=r=>{let t=tone.get(r);if(!t)tone.set(r,t=r.P.map(p=>Math.abs(p.x-mid.x)<600&&Math.abs(p.z-mid.z)<600?ton(p.x,p.z):WEISS));return t},lampAt=[],bench=[],rows=[[4.12,-.03,0],[4.12,.1,.04],[4.4,.12,.1],[WALK+.3,.12,3.6],[WALK+.3,-.5,3.8]];
 for(const c of quarter)for(const s of[-1,1]){const r=c.r,q=rows.map(([a,y,u])=>[s*a,y,u]);strip(s>0?q:q.reverse(),cob,1.75,{keep:i=>{const d=i*r.STEP;return d>=c.a&&d<=c.b&&!mouth(r,d,s,21.5)},max:900,sink:0,hue:hue(r)},r);
  for(let d=c.a+6;d<c.b-4;d+=27)if(!mouth(r,d,s,24)){const p=off(r,d,s*4.8),t=on(r,()=>dirAt(d,new V3()));lampAt.push({x:p.x,y:p.y+.1,z:p.z,r:Math.atan2(-t.x*s,-t.z*s)})}}
 for(const J of[lane.a,lane.b,korn.b])for(const e of[-1,1]){const P=bow(J,e),r={P,N:P.length,LEN:32,closed:false,J};r.right=P.map((_,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];return new V3(-(b.z-a.z),0,b.x-a.x).normalize()});const m=P[7],s=(m.x-J.p.x)*r.right[7].x+(m.z-J.p.z)*r.right[7].z>0?1:-1,q=rows.slice(0,4).map(([a,y,u])=>[s*a,y,u]);strip(s>0?q:q.reverse(),cob,1.75,{max:900,sink:0,hue:hue(r)},r)}
 {const g=new T.PlaneGeometry(48,29,16,10).rotateX(-PI/2),u=g.attributes.uv,q=g.attributes.position,c=[];for(let i=0;i<u.count;i++){u.setXY(i,u.getX(i)*28,u.getY(i)*17);c.push(...ton(plaza.x+q.getX(i),q.getZ(i)-5535.3))}g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,cob);m.position.set(plaza.x,Y,-5535.3); /* reicht bis ans Rathaus */ m.receiveShadow=true;S.add(m);watch(m,plaza.x,-5535,29,900)}
 // Rathausplatz möblieren. x von der Platzmitte aus, z in Weltmetern; Plauderecken und Gehweg bleiben frei
 {const H=heap(plaza.x,plaza.z),K=H[3],F=Fr(plaza.x,Y,0,0),at_=(x,z,r=0)=>({x:plaza.x+x,y:Y,z,r});
  for(const[x,z,r]of[[-19,-5536,PI/2],[19,-5540,-PI/2],[19,-5530,-PI/2],[-8,-5545.5,0],[8,-5537,PI]])bench.push(at_(x,z,r));
  for(const[x,z]of[[-4.6,-5524],[4.6,-5524],[-19,-5533],[19,-5535],[-14,-5546.5],[14,-5546.5]])pots.push(at_(x,z,x));
  lampAt.push(at_(-13,-5533,PI/2),at_(13,-5533,-PI/2));
  // Baumscheiben mit Steinrand
  for(const[x,z]of[[-19,-5543],[-19,-5528],[19,-5525],[20,-5544]]){box(H[4],F,x,-.3,z,2.1,.42,2.1,'#a9a59d');box(K,F,x,.1,z,1.7,.05,1.7,'#5a4a38')}
  // Fahnenmast mit Wimpel
  box(H[4],F,-9,-.3,-5529,1,.6,1,'#a9a59d');box(K,F,-9,.3,-5529,.12,9.2,.12,'#f1eee6');box(K,F,-9,9.5,-5529,.2,.2,.2,'#d9b45a');
  face(K,F,[[-8.94,9.3,-5529],[-8.94,8.35,-5529],[-5.6,8.75,-5529]],[[0,0],[0,.2],[.8,.1]],'#2f6f8a');face(K,F,[[-8.94,9.02,-5528.99],[-8.94,8.66,-5528.99],[-6.4,8.79,-5528.99]],[[0,0],[0,.1],[.6,.05]],'#f4efe2');
  // Fahrradständer mit fünf Bügeln
  for(let i=0;i<5;i++){const x=10+i*.95;for(const z of[-5545.9,-5545.1])box(K,F,x,0,z,.07,.8,.07,'#3d4a52');box(K,F,x,.76,-5545.5,.07,.07,.87,'#3d4a52')}}
 yield;
 for(let k=0;k<4;k++){const F=Fr(cx,Y,cz,k*PI/2),l=k%2?w:d,b=k%2?d:w;for(let x=-b/2+9;x<b/2;x+=18){const q=turned(F,x,l/2+1.4);lampAt.push({x:q.x,y:q.y,z:q.z,r:0})}for(let x=-b/2+18;x<b/2-6;x+=36){const q=turned(F,x,l/2+2.2);bench.push({x:q.x,y:q.y,z:q.z,r:k*PI/2+PI})}}
 // Poller, Fässer und Kisten am Wasser
 {const pol=[],bar=[],box_=[];for(let x=-w/2+4;x<w/2;x+=9)for(const s of[-1,1])pol.push({x:cx+x,y:Y,z:cz+s*(d/2+.55)});for(let i=0;i<34;i++){const s=rnd()<.6?-1:rnd()<.5?0:1,x=s?cx+(rnd()-.5)*w:cx+(rnd()<.5?-1:1)*(w/2+7.5+rnd()*2),z=s?cz+s*(d/2+(s<0?8.6:2.6)+rnd()*.8):cz+(rnd()-.5)*70;(rnd()<.5?bar:box_).push({x,y:Y,z,r:rnd()*6,k:.8+rnd()*.35})}
  place([[merge([cyl(.13,.17,.5,0,.25,0,'#2b3236',10),cyl(.2,.16,.12,0,.54,0,'#2b3236',10)]),vc]],pol,false,350,250);
  place([[tint(new T.LatheGeometry([[.01,0],[.27,0],[.34,.3],[.36,.45],[.34,.6],[.27,.9],[.01,.9]].map(p=>new T.Vector2(...p)),14),(x,y)=>Math.abs(y-.18)<.06||Math.abs(y-.72)<.06||y<.02?'#3a3a3a':'#9a6a3c'),vc]],bar,true,350,250);
  place([[merge([bx(.9,.5,.6,0,.25,0,'#b08a5a'),bx(.96,.08,.66,0,.12,0,'#8a6a44'),bx(.96,.08,.66,0,.42,0,'#8a6a44'),bx(.75,.4,.5,.1,.7,.02,'#7f9aa5')]),vc]],box_,true,350,250)}
 yield;
 // Cafétische mit Fellen auf den Stühlen, Blumenkübel mit Heide, Bänke
 const chair=s=>[bx(.44,.05,.44,s*.72,.46,0,'#8a5f3a'),bx(.05,.45,.42,s*.95,.74,0,'#8a5f3a'),tint(new T.SphereGeometry(1,10,6).scale(.24,.05,.24).translate(s*.74,.51,0),'#eee6d6'),tint(new T.SphereGeometry(1,10,6).scale(.05,.24,.22).translate(s*.9,.78,0),'#eee6d6'),...[[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]].map(([a,b])=>cyl(.02,.02,.46,s*.72+a,.23,b,'#6b4a30',5))];
 place([[merge([bx(.8,.05,.8,0,.74,0,'#a5743f'),cyl(.05,.05,.72,0,.37,0,'#6b4a30'),bx(.5,.05,.5,0,.03,0,'#6b4a30'),cyl(.045,.035,.1,.16,.81,.1,'#a8382b'),cyl(.045,.035,.1,-.17,.81,-.08,'#2f5f7a'),cyl(.04,.05,.13,0,.83,0,'#ffd98a'),...chair(-1),...chair(1)]),vc]],tables,true,260,200);
 {const pt=[bx(.56,.44,.56,0,.22,0,'#7a5a3c')];for(let i=0;i<24;i++){const a=i*2.4,q=.04+.24*Math.sqrt(i/24);pt.push(tint(new T.IcosahedronGeometry(.1+rnd()*.05,1).translate(Math.cos(a)*q,.5+(.26-q)*.7+rnd()*.08,Math.sin(a)*q),['#8f4f86','#b06aa0','#5f7a4a','#d8c8dc'][i%4]))}place([[merge(pt),vc]],pots,true,220,200)}
 place([[merge([...[0,.13,.26].map(z=>bx(1.8,.05,.11,0,.45,z-.13,'#a5743f')),...[.62,.78].map(y=>bx(1.8,.11,.04,0,y,-.24,'#a5743f')),...[-.75,.75].flatMap(x=>[bx(.08,.84,.07,x,.42,-.26,'#6b4a30'),bx(.08,.44,.07,x,.22,.14,'#6b4a30')])]),vc]],bench,true,260,250);
 // Holzmasten mit Schirmlampe
 place([[merge([cyl(.07,.1,4.3,0,2.15,0,'#6b5644'),bx(.08,.08,.9,0,4.15,.4,'#6b5644'),rod([0,3.6,0],[0,4.1,.6],.03,'#6b5644'),cyl(.05,.3,.2,0,3.98,.78,'#2f4a45',14),tint(new T.SphereGeometry(.12,10,8).translate(0,3.86,.78),'#fff1cc')]),vc]],lampAt,true,500,250);
 place([[new T.SphereGeometry(.17,10,8).translate(0,3.84,.78),bulbM],[new T.CircleGeometry(5.2,24).rotateX(-PI/2).translate(0,.06,.9),poolM]],lampAt,false,500,250);yield;
 /* Lichterketten über der Speichergasse und am Kai */
 {const dots=[],string=(A,B,sag,n)=>{const K=heap(A.x,A.z)[3],F=Fr(0,0,0,0),pt=k=>[mix(A.x,B.x,k),mix(A.y,B.y,k)-Math.sin(k*PI)*sag,mix(A.z,B.z,k)];for(let i=0;i<n;i++){const a=pt(i/n),b=pt((i+1)/n);face(K,F,[a,b,[b[0],b[1]+.03,b[2]],[a[0],a[1]+.03,a[2]]],flat(1,1),'#2f2c28');dots.push({x:b[0],y:b[1]-.09,z:b[2]})}};
  for(let q=60;q<lane.LEN-50;q+=22){const A=off(lane,q,-WALK),B=off(lane,q+(rnd()-.5)*6,WALK);if(![A,B].every(p=>lots.some(l=>Math.hypot(l.x-p.x,l.z-p.z)<l.w/2)))continue;A.y+=5;B.y+=5;string(A,B,.9,18)}
  for(let x=-w/2+9;x+18<w/2;x+=18)for(const s of[-1,1]){string({x:cx+x,y:Y+4.2,z:cz+s*(d/2+1.4)},{x:cx+x+18,y:Y+4.2,z:cz+s*(d/2+1.4)},.7,14)}
  place([[tint(new T.SphereGeometry(.075,7,5),'#ffedc0'),vc]],dots,false,260,200);place([[new T.SphereGeometry(.1,7,5),bulbM]],dots,false,420,200)}
 yield;
 const mat=map=>std(0xffffff,{map,vertexColors:true,roughness:.92}),mats=[mat(plankT),std(0xffffff,{map:atlas,vertexColors:true,roughness:.55,emissiveMap:nightT,emissive:0xffffff,emissiveIntensity:0}),std(0xffffff,{map:shingT,vertexColors:true,roughness:.85,side:T.DoubleSide}),std(0xffffff,{vertexColors:true,roughness:.8,side:T.DoubleSide}),mat(brickT),null,null];mats[5]=mats[6]=mats[3];glowM.push(mats[1]);mats[1].emissiveIntensity=night()*.95;
 for(const h of heaps.values()){yield;h.forEach((b,i)=>{if(!b.p.length)return;if(i===4)b.u=b.u.map(v=>v*3); // Ziegel sonst 1 m lang
  const g=new T.BufferGeometry();for(const[k,v,n]of[['position','p',3],['normal','n',3],['uv','u',2],['color','c',3]])g.setAttribute(k,new T.Float32BufferAttribute(b[v],n));b.p=b.n=b.u=b.c=null;g.computeBoundingSphere();dicht(g);const m=new T.Mesh(g,mats[i]),q=g.boundingSphere;m.castShadow=i!==1&&i<5;m.receiveShadow=true;S.add(m);watch(m,q.center.x,q.center.z,q.radius,[3200,1500,3200,600,3200,150,150][i],[0,0,0,0,0,2,3][i])})}};
const tick=(now,e)=>{if(boats.length&&Math.hypot(e.x-mid.x,e.z-mid.z)<600)for(const{m,p}of boats){m.position.y=pond.y+Math.sin(now*.9+p)*.06;m.rotation.z=Math.sin(now*.75+p*2)*.022;m.rotation.x=Math.sin(now*.6+p)*.008}};
let begun=false;
return{x:mid.x,z:mid.z,quarter,paved,built,lots,walks,seats,chats,cafes,tick,get begun(){return begun},build:()=>{begun=true;return build()}}};

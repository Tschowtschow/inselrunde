/* Eastereggs der Inselrunde. ACHTUNG SPOILER: Wer selbst suchen will, liest hier nicht weiter.

   index.html ruft self.eastereggs(api) einmal nach dem Aufbau der Welt auf und danach jedes Bild tick(dt, watt).
   Alles hier ist nur Kulisse: Tempo, Windschatten, Bestzeiten und Workouts bleiben unberührt.
   Figuren entstehen erst, wenn sie gebraucht werden. Orte stehen in Weltkoordinaten, d sind Meter auf der gefahrenen Strecke. */
self.eastereggs=api=>{
const {T,S,C,cfg,ride,live,sound,say,at,dirAt,slope,ground,push,put,bend,rider,loft,lathe,tint,std,merge,tex,paint,beast,herd,pods,free,treesAt,summit,LAKE,VOLCANO,TOWNS,byId,clock}=api;
const V3=T.Vector3,PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},rand=(a,b)=>a+Math.random()*(b-a);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,_p=new V3(),_q=new V3(),_t=new V3();
const memo=(()=>{try{return JSON.parse(localStorage.getItem(accounts.key('inselrunde-eier'))||'{}')}catch{return{}}})(),keep=()=>{try{localStorage.setItem(accounts.key('inselrunde-eier'),JSON.stringify(memo))}catch{}};
addEventListener('storage',e=>{if(e.key!==accounts.key('inselrunde-eier'))return;try{const q=JSON.parse(e.newValue??localStorage.getItem(e.key)??'{}');for(const k of Object.keys(memo))delete memo[k];Object.assign(memo,q)}catch{}});
const mesh=(g,m,p,x=0,y=0,z=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=true;p?.add(q);return q};
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g};
const later=f=>{let v;return()=>v??=f()}; // erst beim ersten Gebrauch bauen
const tube=(pts,r,n=20)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V3(...p))),n,r,8);
const skinM=later(()=>std(0xffffff,{vertexColors:true,roughness:.8,side:T.DoubleSide}));
/* Weg bis zu einem Punkt, wenn die Strecke in den nächsten max Metern dort vorbeiführt, sonst -1 */
const ahead=(q,max,near=7)=>{at(ride.d,_p);if(Math.hypot(q.x-_p.x,q.z-_p.z)>max)return-1;for(let s=0;s<=max;s+=8){at(ride.d+s,_p);if(Math.hypot(q.x-_p.x,q.z-_p.z)<near)return s}return-1};
/* setzt ein Objekt auf die Strecke: d Meter, x Meter rechts der Mitte. Neben der Straße steht es auf dem Boden */
const stand=(o,d,x,turn=0)=>{at(d,o.position);dirAt(d,_t);o.position.x-=_t.z*x;o.position.z+=_t.x*x;if(Math.abs(x)>4.6)o.position.y=ground(o.position.x,o.position.z);o.rotation.y=Math.atan2(_t.x,_t.z)+turn};
/* freie Sicht von Punkt p (Augenhöhe 2 m) zu x, y, z: weder Hügel noch Haus noch Baum dazwischen */
const sight=(p,x,y,z)=>{const l=Math.hypot(x-p.x,z-p.z);for(let k=10;k<l;k+=6){const u=k/l,a=mix(p.x,x,u),b=mix(p.z,z,u);if(ground(a,b)>mix(p.y+2,y,u)||!free(a,b,8)||treesAt(a,b))return false}return true};
const pan=o=>{dirAt(ride.d,_t);const x=o.x-C.position.x,z=o.z-C.position.z;return clamp((x*-_t.z+z*_t.x)/(Math.hypot(x,z)+4),-1,1)};

/* ================= Geräusche ================= */
const tone=(...a)=>sound.tone?.(...a);
const bell=(v=.14,p=0)=>{for(const t of[0,.16])for(const[f,k]of[[2090,1],[3140,.5],[4710,.22]])tone('sine',f,f*.998,t,.75,v*k,p)};
const baa=(p=0,v=.08,f=430)=>{for(let i=0;i<8;i++)tone('sawtooth',f-i*9,f-30-i*9,i*.07,.08,v*.5,p)};
const quack=(p=0)=>{for(const t of[0,.24])tone('sawtooth',520,310,t,.16,.09,p)};
const giggle=()=>{[880,990,830,1050,900].forEach((f,i)=>tone('triangle',f,f*1.18,i*.09,.07,.09))};
const rumble=(v=.3)=>{for(let i=0;i<5;i++)tone('sawtooth',rand(38,70),rand(24,34),i*.22,1.6,v*.5);tone('sine',90,28,0,1.4,v)};

/* ================= Funken: ein gemeinsamer Vorrat für Lava, Feuerwerk und Flammen ================= */
const sparks=later(()=>{const n=1500,pos=new Float32Array(n*3),col=new Float32Array(n*3),size=new Float32Array(n),P=Array.from({length:n},()=>({life:0})),g=new T.BufferGeometry();let next=0,alive=0;
 for(const[k,a,m]of[['position',pos,3],['color',col,3],['size',size,1]])g.setAttribute(k,new T.BufferAttribute(a,m).setUsage(T.DynamicDrawUsage));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{h:{value:innerHeight}},vertexShader:'attribute float size;attribute vec3 color;uniform float h;varying vec3 c;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size<=0.?0.:clamp(size*h/-p.z,1.5,90.);}',
  fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c*(1.-d*d),1.);\n#include <colorspace_fragment>\n}'});
 const o=new T.Points(g,m);o.frustumCulled=false;o.visible=false;S.add(o);
 return{add(x,y,z,vx,vy,vz,life,s,c,o={}){const q=P[next];next=(next+1)%n;Object.assign(q,{x,y,z,vx,vy,vz,life,all:life,s,c,g:9.8,slide:0,floor:false},o)},
  step(dt){const R=api.renderer.domElement.height;m.uniforms.h.value=R;alive=0;for(let i=0;i<n;i++){const q=P[i];if(q.life<=0){size[i]=0;continue}q.life-=dt;alive++;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
    if(q.slide)q.y=ground(q.x,q.z)+1.2;else if(q.floor&&q.vy<0){const y=ground(q.x,q.z)+.5;if(q.y<y){q.y=y;q.vx=q.vy=q.vz=q.g=0;q.life=Math.min(q.life,1.8)}}
    const k=clamp(q.life/q.all,0,1),f=Math.min(1,k*2.2);pos[i*3]=q.x;pos[i*3+1]=q.y;pos[i*3+2]=q.z;size[i]=q.s*(.5+.5*k);col[i*3]=q.c[0]*f;col[i*3+1]=q.c[1]*f*(.35+.65*k);col[i*3+2]=q.c[2]*f*k}
   o.visible=alive>0;if(alive)for(const k of['position','color','size'])g.attributes[k].needsUpdate=true}}});
let sparked=false;const spark=(...a)=>{sparked=true;sparks().add(...a)};
const firework=(x,y,z)=>{const c=[[1,.3,.2],[1,.8,.2],[.3,.9,1],[.6,1,.4],[1,.45,.9]][Math.random()*5|0];for(let i=0;i<90;i++){const a=rand(0,2*PI),b=Math.acos(rand(-1,1)),v=rand(9,13);spark(x,y,z,Math.sin(b)*Math.cos(a)*v,Math.cos(b)*v,Math.sin(b)*Math.sin(a)*v,rand(1.2,2),.5,c,{g:4})}tone('sine',160,40,0,.5,.25)};

/* ================= Eine Figur zu Fuß ================= */
const person=({top,legs,skin='#e0ac86',shoe='#1b1b1e'})=>{
 const g=new T.Group(),hip=group(g,0,.92),m=skinM(),half=(r0,r1,l,f)=>lathe([[.01,.03],[r0,0],[r0*.98,-l*.4],[r1,-l],[.01,-l-.02]].reverse(),f);
 mesh(loft([[-.1,0,.1,.09],[0,0,.165,.115],[.2,.01,.15,.105],[.4,.02,.195,.12],[.5,.01,.15,.09],[.56,.01,.05,.05]],t=>t<.2?legs:top),m,hip);
 const head=group(hip,0,.72,.02);mesh(new T.SphereGeometry(1,20,16).scale(.095,.125,.108),std(skin,{roughness:.6}),head);mesh(new T.SphereGeometry(.018,8,6),std(skin),head,0,-.01,.11);
 for(const s of[-1,1])mesh(new T.SphereGeometry(.013,8,6),std(0x14100e),head,s*.036,.022,.096);
 const L=[-1,1].map(s=>{const a=group(hip,s*.09);mesh(half(.085,.056,.44,()=>legs),m,a);const k=group(a,0,-.44);mesh(half(.056,.04,.42,()=>legs),m,k);mesh(new T.SphereGeometry(1,10,8).scale(.045,.04,.125),std(shoe),k,0,-.44,.05);return{a,k}});
 const A=[-1,1].map(s=>{const a=group(hip,s*.2,.44);mesh(half(.052,.042,.29,()=>top),m,a);const k=group(a,0,-.29);mesh(half(.041,.032,.26,()=>top),m,k);mesh(new T.SphereGeometry(.043,10,8),std(skin),k,0,-.29);return{a,k,hand:group(k,0,-.29)}});
 return{g,hip,head,L,A,run(ph,k=1){L.forEach((l,i)=>{const a=Math.sin(ph+i*PI);l.a.rotation.x=-a*.85*k-.15*k;l.k.rotation.x=(.45+.75*Math.max(0,Math.cos(ph+i*PI)))*k});hip.position.y=.92+Math.abs(Math.sin(ph))*.07*k;hip.rotation.x=.12*k}}};

/* ================= Auf der Straße: höchstens eine Begegnung gleichzeitig ================= */
/* Fund ans Sammelalbum melden (album.js). g: Figur fürs Foto, o: {size, far, front}, bei Geheimem dazu name. So bleiben geheime Namen in dieser Datei */
const found=(id,g,o={})=>api.found?.(id,g?{x:g.position.x,y:g.position.y,z:g.position.z,...o}:o);
let act=null,rest=25,seen={}; // rest: Sekunden bis zur nächsten möglichen Begegnung; seen: was in dieser Fahrt schon da war
const drop=()=>{if(act){act.end?.();act=null}rest=Math.max(rest,20)};
const steep=(a,b,min)=>{for(let s=a;s<=b;s+=25)if(slope(ride.d+s)<min)return false;return true};

/* Die Ziege am Gipfelpass */
const goat=later(()=>{const m=beast.ziege.make('m'),g=group();g.add(m.g);
 const t=tex(paint(256,128,(q,w,h)=>{q.fillStyle='#ffd21f';q.fillRect(0,0,w,h);q.fillStyle='#d8261c';for(let i=0;i<8;i++)for(let j=0;j<4;j++){q.beginPath();q.arc(i*32+16*(j%2)+8,j*32+16,8.5,0,7);q.fill()}}));
 m.bereit(({rumpf:[y,w,h]})=>{mesh(new T.CylinderGeometry(1,1,.42,24,1,true).rotateX(PI/2).scale(w*1.12,h*1.1,1),std(0xffffff,{map:t,side:T.DoubleSide,roughness:.8}),m.g,0,y,.01)});m.g.scale.setScalar(1.35);g.visible=false;S.add(g);return{...m,box:g}});
const startGoat=s=>{const q=goat();q.box.visible=true;const top=ride.d+s,o={d:Math.max(ride.d+45,top-190),x:3,v:0,ph:0,state:0,lead:0};
 return{id:'ziege',size:1.5,g:q.box,end(){q.box.visible=false},step(dt){const gap=o.d-ride.d;
  if(!o.state&&gap<-6)o.state=1;                                             // du bist vorbei: sie nimmt die Verfolgung auf
  const goal=o.state===1?clamp(3.7+Math.max(0,-gap-12)*.12,0,5.2):0;if(o.state===1&&o.d>=top+4)o.state=2;
  o.v+=(goal-o.v)*Math.min(1,dt*2);o.d+=o.v*dt;o.ph+=o.v*dt*3.4;
  if(o.state===1&&gap>1.5&&!o.lead){o.lead=1;baa(.4,.13,520);say('Die Bergziege zieht an dir vorbei.',4000)}
  if(!o.won&&ride.d>top+45){o.won=1;if(o.lead&&gap>0){baa(0,.13,520);say('Die Bergwertung geht an die Ziege.',4500)}else if(o.state===1)say('Bergwertung vor der Ziege gewonnen!',4500)}
  q.legs.forEach((l,i)=>l.rotation.x=Math.sin(o.ph+(i<2?0:2.4))*Math.min(.75,o.v*.2));q.hd.rotation.x=o.state===2?.1+Math.sin(clock.value*3)*.12:o.v>1?.2:-.05;
  stand(q.box,o.d,o.x,o.state===1?0:-.9);q.box.position.y+=Math.abs(Math.sin(o.ph*.5))*Math.min(.1,o.v*.03)+.02;
  return ride.d<top+120&&gap>-120}}};

/* Oma auf dem Hollandrad. Sie fährt mit 5 Watt je Kilo, das hält nur, wer richtig fit ist */
const granny=later(()=>{const r=rider('#a58bc4','#efe6da','#1f5a4c','#e8c2a2','#d9d5cd',{pose:'hoch',wheel:'flach',tyre:'pannen',kit:'weit',helm:'#d9d5cd',wide:1.12,k:.94,shoe:'#5a3b2a'}),b=r.g.children[0];
 const scarf=tex(paint(128,128,(q,w,h)=>{q.fillStyle='#c8354a';q.fillRect(0,0,w,h);q.fillStyle='#fff3e0';for(let i=0;i<5;i++)for(let j=0;j<5;j++){q.beginPath();q.arc(i*26+13*(j%2)+8,j*26+12,5,0,7);q.fill()}})),sm=std(0xffffff,{map:scarf,roughness:.9,side:T.DoubleSide});
 const hd=group(b,0,1.585,.215);mesh(new T.SphereGeometry(1,28,18,0,2*PI,0,PI*.56).scale(.118,.142,.158).rotateX(-.3),sm,hd,0,.028,-.012);mesh(new T.ConeGeometry(.085,.17,14).scale(1,1,.5).rotateX(.5),sm,hd,0,-.1,-.115);for(const s of[-1,1])mesh(new T.ConeGeometry(.026,.09,8).rotateZ(s*.7),sm,hd,s*.035,-.135,.085);
 mesh(loft([[1.05,-.235,.178,.15],[.95,-.2,.2,.21],[.84,-.07,.215,.27],[.72,.02,.215,.29],[.62,.06,.225,.3]],t=>'#5d4a7c'),skinM(),b); // Rock
 const wk=tex(paint(128,64,(q,w,h)=>{q.fillStyle='#b98a50';q.fillRect(0,0,w,h);for(let i=0;i<16;i++)for(let j=0;j<8;j++){q.fillStyle=(i+j)%2?'#94693a':'#cfa369';q.fillRect(i*8,j*8,7,6)}})),bk=group(b,0,.98,.68);
 mesh(new T.CylinderGeometry(.19,.15,.22,20,1,true).scale(1,1,.8),std(0xffffff,{map:wk,side:T.DoubleSide}),bk);mesh(new T.CircleGeometry(.15,20).rotateX(-PI/2).scale(1,1,.8),std(0x94693a),bk,0,-.1);
 mesh(new T.CapsuleGeometry(.032,.42,6,10).rotateZ(.35).rotateX(-.2),std(0xc98a45,{roughness:.7}),bk,.06,.17,.02);for(let i=0;i<5;i++)mesh(new T.SphereGeometry(.05,12,10),std([0xc2301f,0xe08a2a,0x86a83a][i%3],{roughness:.4}),bk,Math.cos(i*1.3)*.09-.02,.08,Math.sin(i*1.3)*.07);
 for(let i=0;i<4;i++)mesh(new T.CapsuleGeometry(.012,.3,4,6).rotateZ(-.25-i*.06),std(i%2?0x4f8a3a:0xf1f0df),bk,-.09-i*.012,.17,.03);
 r.g.visible=false;S.add(r.g);return r});
const startGranny=(w)=>{const q=granny();q.g.visible=true;const fit=w>my()*4.4,o={d:ride.d+(fit?45:-38),v:ride.v,x:-2.1,led:fit,t:0,rung:fit};if(fit)say('Da vorne fährt eine Oma mit Einkaufskorb. Holst du sie ein?',5000);
 return{id:'oma',size:1.9,g:q.g,end(){q.g.visible=false},step(dt){o.t+=dt;const g=slope(o.d),gap=o.d-ride.d;let v=push(o.v,o.away?780:400,80,g,.4,dt);if(gap<-20&&!o.led)v=Math.max(v,ride.v+1.6);if(g<2&&!o.away)v=Math.min(v,Math.max(ride.v+1.5,6));o.v=v;o.d+=v*dt;
  if(!o.rung&&gap>-9){o.rung=1;bell(.16,-.4)}
  if(!o.led&&gap>3){o.led=1;say('Oma muss noch einkaufen. Schönen Tag noch!',4500)}
  if(o.led&&gap<-3&&!o.beat){o.beat=1;bell(.1,-.2);say('Oma eingeholt! Respekt.',5000)}
  if(o.t>75)o.away=1;put(q,o.d,o.x,bend(o.d,o.v));q.step(dt,o.v,58);return gap<170&&gap>-60}}};
const my=()=>cfg.kg||75;

/* Der Teufel am Streckenrand */
const devil=later(()=>{const f=person({top:'#c3170f',legs:'#a5120c',skin:'#d2432f',shoe:'#3a0c08'}),red=std(0xb3150d,{roughness:.7}),dk=std(0x2a1512),gold=std(0xd9a02c,{metalness:.6,roughness:.4});
 for(const s of[-1,1])mesh(tube([[s*.045,.09,.03],[s*.085,.16,.045],[s*.075,.23,.02]],.017,10),std(0xf0e2c2),f.head);mesh(new T.ConeGeometry(.045,.17,12).rotateX(PI-.2),std(0xe9e4da),f.head,0,-.17,.085);mesh(new T.SphereGeometry(1,16,10,0,2*PI,0,PI*.55).scale(.1,.13,.114),red,f.head,0,.005,-.008);
 const cp=new T.PlaneGeometry(.62,.95,8,8).translate(0,-.475,0);{const p=cp.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(.5-p.getY(i)*.85))}const cape=mesh(cp,std(0x7d0d14,{side:T.DoubleSide}),f.hip,0,.5,-.12),tail=mesh(tube([[0,-.05,-.1],[0,-.2,-.3],[.05,-.12,-.5],[.08,.08,-.55]],.018),red,f.hip);mesh(new T.ConeGeometry(.05,.11,4),red,tail,.085,.12,-.55);
 const fork=group(f.A[1].hand);mesh(new T.CylinderGeometry(.016,.016,1.7,8),dk,fork,0,.25);mesh(tube([[-.13,1.36,0],[-.12,1.16,0],[0,1.1,0],[.12,1.16,0],[.13,1.36,0]],.014),gold,fork);mesh(new T.CylinderGeometry(.014,.014,.3,6),gold,fork,0,1.24);for(const x of[-.13,0,.13])mesh(new T.ConeGeometry(.028,.08,8),gold,fork,x,1.41);
 f.g.visible=false;S.add(f.g);return{...f,cape,cp,base:cp.attributes.position.clone()}});
const startDevil=()=>{const q=devil();q.g.visible=true;const o={d:ride.d+95,x:5.4,v:0,ph:0,ran:0,shout:0};
 return{id:'teufel',size:2.1,g:q.g,end(){q.g.visible=false},step(dt){const gap=o.d-ride.d;if(!o.on&&gap<9){o.on=1;say('Allez, allez, allez!',3000)}const run=o.on&&o.ran<75;
  const goal=run?Math.min(7.5,Math.max(0,ride.v+(3.2-gap)*.6)):0;o.v+=(goal-o.v)*Math.min(1,dt*4);o.d+=o.v*dt;o.ran+=o.v*dt;o.x+=((run?3.4:5.4)-o.x)*Math.min(1,dt*1.5);o.ph+=dt*(o.v>.5?3+o.v*1.5:7);
  if((o.shout-=dt)<0&&Math.abs(gap)<30){o.shout=rand(.5,.9);for(const[f,k]of[[810,1],[1230,.6]])tone('square',f,f*.99,0,.16,.035*k*(1-Math.abs(gap)/32),.5);if(Math.random()<.4)tone('sawtooth',300,420,.05,.3,.05,.5)}
  const k=Math.min(1,o.v/3);q.run(o.ph,k);if(k<.3)q.hip.position.y=.92+Math.abs(Math.sin(o.ph*.9))*.22*(1-k);
  q.A[1].a.rotation.set(-2.5+Math.sin(o.ph*1.3)*.25,0,.25);q.A[1].k.rotation.x=-.35;q.A[1].hand.rotation.x=2.85;q.A[0].a.rotation.set(-2.2+Math.sin(o.ph*1.9)*.6,0,-.5);q.A[0].k.rotation.x=-.7;
  const p=q.cp.attributes.position;for(let i=0;i<p.count;i++){const y=-q.base.getY(i);p.setZ(i,-y*(.12+.5*k)-Math.sin(y*5-o.ph*1.4+q.base.getX(i)*3)*.07*y)}p.needsUpdate=true;q.cp.computeVertexNormals();
  stand(q.g,o.d,o.x,o.on?0:PI-.5);return gap>-90}}};

/* Schafstau. Wer nicht klingelt, kommt trotzdem ungebremst durch: Die Schafe springen im letzten Moment zur Seite */
const flock=later(()=>Array.from({length:13},(_,i)=>{const m=beast.schaf.make(i%5===2?'k':i===6?'m':'w');m.g.scale.setScalar(rand(.92,1.1));m.g.visible=false;S.add(m.g);return m}));
const horn=document.createElement('button');horn.className='go';horn.textContent='Klingeln (B)';horn.hidden=true;horn.style.justifySelf='center';document.querySelector('.low')?.prepend(horn);
const ring=()=>{bell();act?.bell?.()};horn.onclick=ring;
const startFlock=()=>{const F=flock(),d0=ride.d+230,Q=F.map((m,i)=>({m,d:d0+rand(-5,5),x:-3.6+7.2*(i+.5)/F.length+rand(-.3,.3),v:0,a:rand(-PI,PI),ph:rand(0,6),out:0}));let said=0,rung=0;Q.forEach(q=>q.m.g.visible=true);
 return{id:'herde',size:3,g:Q[5].m.g,end(){for(const q of Q)q.m.g.visible=false;horn.hidden=true},
  bell(){const g=d0-ride.d;if(rung||g>110||g<-5)return;rung=1;Q.forEach((q,i)=>{q.out=1;q.wait=i*.06});for(let i=0;i<4;i++)setTimeout(()=>baa(rand(-.6,.6),.09,rand(380,500)),250+i*180);say('Die Herde macht Platz.',3000)},
  step(dt){const g=d0-ride.d;if(!said&&g<100){said=1;say('Schafstau! Klingel dich frei.',4000);baa()}horn.hidden=rung||g>110||g<6;
   for(const q of Q){let goal=0;for(const r of[{d:ride.d,x:1.5,v:ride.v,me:1},...api.bots]){const t=(q.d-r.d)/Math.max(r.v,2);if(t>-.3&&t<1.5&&Math.abs(q.x-r.x)<2.1){if(r.me&&!q.out&&!q.hop)baa(clamp(q.x/4,-1,1),.09,rand(400,520));q.hop=.6;q.dir=q.x>r.x?1:-1}}
    if((q.wait-=dt)>0){}else if(q.out&&Math.abs(q.x)<7.2+q.ph*.3){goal=4;q.dir=q.x>.3?1:q.x<-.3?-1:q.dir||1}
    if(q.hop>0){q.hop-=dt;goal=5.5}else if(!goal)q.hop=0;
    q.v+=(goal-q.v)*Math.min(1,dt*7);q.x=clamp(q.x+(q.dir||1)*q.v*dt,-9.5,9.5);const want=q.v>.6?(q.dir>0?-PI/2:PI/2):q.a;q.r=q.r===undefined?want:q.r+Math.atan2(Math.sin(want-q.r),Math.cos(want-q.r))*Math.min(1,dt*7);q.ph+=q.v*dt*2;
    q.m.legs.forEach((l,i)=>l.rotation.x=Math.sin(q.ph*2.2+(i<2?0:2.4))*Math.min(.7,q.v*.2));q.m.hd.rotation.x=q.v>.6?.1:.15+Math.sin(clock.value*.6+q.a*3)*.25;stand(q.m.g,q.d,q.x,q.r);q.m.g.position.y+=Math.abs(Math.sin(q.ph*1.1))*Math.min(.3,q.v*.07)}
   return g>-50}}};

const plan=w=>{ // einmal je Sekunde: Passt gerade etwas?
 const top=ahead(summit,330);
 if(!seen.goat&&top>150&&top<330&&at(ride.d+top,_p).y>at(ride.d,_q).y+6){seen.goat=1;return startGoat(top)}
 if(top>=0&&!seen.goat)return null; // der Ziege nicht die Straße wegnehmen
 if(!(seen.granny>ride.d)&&steep(-10,130,6.5)){seen.granny=ride.d+6000;return startGranny(w)}
 if(!(seen.devil>ride.d)&&steep(0,170,4)&&Math.random()<.12){seen.devil=ride.d+9000;return startDevil()}
 if(!(seen.flock>ride.d)&&steep(0,330,-4.5)){seen.flock=ride.d+1000;if(ride.d>1500&&Math.random()<.09&&!api.busy(ride.d+230)){seen.flock=ride.d+22000;return startFlock()}} // im Schnitt etwa alle 30 km
 return null};

/* ================= Der Vulkan ================= */
let hard=0,erupt=0,calm=0,shake=0,pour=0;
const fume=later(()=>{const t=tex(paint(128,128,(q,w)=>{for(let i=0;i<24;i++){const a=rand(0,6.3),r=rand(0,30),x=w/2+Math.cos(a)*r,y=w/2+Math.sin(a)*r,g=q.createRadialGradient(x,y,0,x,y,30);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,w,w)}}));
 const l=Array.from({length:22},(_,i)=>{const q=new T.Sprite(new T.SpriteMaterial({map:t,color:0x2b2320,transparent:true,depthWrite:false,rotation:rand(0,6)}));q.p=i/22;S.add(q);return q}),g=new T.Sprite(new T.SpriteMaterial({map:t,color:0xff5a14,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));g.position.set(VOLCANO.x,VOLCANO.top+15,VOLCANO.z);g.scale.setScalar(330);S.add(g);return{l,g}});
const volcano=(dt,w)=>{const p=api.me.g.position;calm-=dt;hard=!api.paused&&w>600&&Math.hypot(p.x-VOLCANO.x,p.z-VOLCANO.z)<1500?hard+dt:0;
 if(hard>1&&erupt<=0&&calm<0){erupt=26;calm=60;say('Über 600 Watt! Der Vulkan bricht aus!',6000);rumble(.5)}
 if(erupt<=0)return;if(erupt>21&&erupt-dt<=21){const l=Math.hypot(p.x-VOLCANO.x,p.z-VOLCANO.z);api.found?.('vulkan',{x:VOLCANO.x,y:VOLCANO.top-150,z:VOLCANO.z,size:420,far:Math.max(750,l)})}erupt-=dt;const k=smooth(erupt,0,5)*smooth(26-erupt,0,1.2),y=VOLCANO.top-34;
 if((pour+=dt*80*k)>=1)for(;pour>=1;pour--){const a=rand(0,2*PI),v=rand(2,17),c=[1.6,rand(.45,.85),.12];spark(VOLCANO.x+rand(-14,14),y,VOLCANO.z+rand(-14,14),Math.cos(a)*v,rand(42,78),Math.sin(a)*v,rand(8,11),rand(7,13),c,{g:13,floor:true});
  if(Math.random()<.35){const b=(Math.floor(rand(0,6))+rand(-.09,.09))*PI/3;spark(VOLCANO.x+Math.cos(b)*108,VOLCANO.top,VOLCANO.z+Math.sin(b)*108,Math.cos(b)*13,0,Math.sin(b)*13,rand(9,14),12,[1.5,.42,.06],{g:0,slide:1})}}
 const f=fume();f.g.material.opacity=k*(.75+Math.random()*.25);for(const q of f.l){const u=(clock.value*.075+q.p)%1;q.position.set(VOLCANO.x+u*u*150+Math.sin(q.p*40)*22,VOLCANO.top-20+Math.sqrt(u)*330,VOLCANO.z-u*u*90+Math.cos(q.p*33)*22);q.scale.setScalar(80+u*230);q.material.opacity=k*Math.min(1,u*8)*(1-u)*.85}
 if((shake-=dt)<0&&erupt>4){shake=rand(1.1,2);rumble(.32)}
 if(!still&&!api.paused){const s=k*.035;C.position.x+=rand(-s,s);C.position.y+=rand(-s,s)}};

/* ================= Café-Stopp ================= */
const PORT=TOWNS[0],cafeSpot=later(()=>{const r=PORT.on,i=Math.round((PORT.d+45)/r.STEP),p=r.P[i],n=r.right[i],s=api.sea>0?-1:1;return{x:p.x+n.x*s*6,z:p.z+n.z*s*6,name:'Café Kettenblatt',a:Math.atan2(-n.x*s,-n.z*s)}});
const cafes=()=>api.cafes?.length?api.cafes:[cafeSpot()];
const wood=later(()=>std(0x8a5c36,{roughness:.8})),china=later(()=>std(0xfaf7f0,{roughness:.25}));
const kreide=()=>{const c=document.createElement('canvas');c.width=512;c.height=640;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 return{t,write(lines){const q=c.getContext('2d');q.fillStyle='#22302b';q.fillRect(0,0,512,640);q.fillStyle='#f6f1e2';q.textAlign='center';q.textBaseline='middle';let y=66;for(const[s,px,col]of lines){q.font=`700 ${px}px "Saira Semi Condensed","Arial Narrow",sans-serif`;q.fillStyle=col||'#f6f1e2';q.fillText(s,256,y,460);y+=px*1.2}t.needsUpdate=true}}};
const aframe=()=>{const g=new T.Group(),k=kreide(),A=group(g,0,.02);mesh(new T.BoxGeometry(.78,1,.03),wood(),A,0,.5);const f=mesh(new T.PlaneGeometry(.7,.88),new T.MeshStandardMaterial({map:k.t,roughness:.9,emissive:0xffffff,emissiveMap:k.t,emissiveIntensity:.25}),A,0,.51,.017);f.castShadow=false;A.rotation.x=-.16;const B=mesh(new T.BoxGeometry(.78,1,.03),wood(),g,0,.5,-.32);B.rotation.x=.16;S.add(g);return{g,write:k.write}};
const table=later(()=>{const g=new T.Group();mesh(new T.CylinderGeometry(.36,.36,.03,32),wood(),g,0,.74);mesh(new T.CylinderGeometry(.025,.025,.74,10),std(0x2a2f31,{metalness:.5}),g,0,.37);mesh(new T.CylinderGeometry(.2,.22,.03,24),std(0x2a2f31,{metalness:.5}),g,0,.015);
 const cup=group(g,.12,.755,.12),pr=(...p)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),24);mesh(pr([0,0],[.05,0],[.085,.014],[.085,.018],[.04,.008]),china(),cup);mesh(pr([0,.012],[.025,.012],[.04,.045],[.044,.075],[.039,.075],[.034,.045],[0,.02]),china(),cup);mesh(new T.CircleGeometry(.039,20).rotateX(-PI/2),std(0x3a1d0e,{roughness:.3}),cup,0,.064);mesh(new T.TorusGeometry(.02,.006,8,16),china(),cup,.052,.045);
 const pl=group(g,-.1,.755,-.02);mesh(pr([0,0],[.08,0],[.125,.016],[.125,.02],[.07,.007]),china(),pl);const slice=(h,r,m,y)=>mesh(new T.CylinderGeometry(r,r,h,12,1,false,0,.85).translate(-r*.28,0,-r*.62),m,pl,0,y);slice(.03,.16,std(0xd9a35c),.025);slice(.05,.155,std(0xf6e6c8),.065);slice(.012,.158,std(0xb52338,{roughness:.25}),.097);mesh(new T.SphereGeometry(.018,12,10),std(0xc01f2f,{roughness:.2}),pl,-.02,.12,-.05);
 const steam=[0,1,2].map(i=>{const q=new T.Sprite(new T.SpriteMaterial({map:fumeSoft(),transparent:true,depthWrite:false,opacity:0}));q.p=i/3;cup.add(q);return q});g.visible=false;S.add(g);return{g,steam,board:aframe()}});
const fumeSoft=later(()=>tex(paint(64,64,(q,w)=>{const g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,w,w)})));
let sat=0,served=false,work=0; // work: geleistete Arbeit dieser Fahrt in Kilojoule
let sign=null;const coffee=(dt,w)=>{const p=api.me.g.position;
 if(!sign&&!api.cafes?.length&&Math.hypot(p.x-cafeSpot().x,p.z-cafeSpot().z)<400){const c=cafeSpot();sign=aframe();sign.write([['Café',90,'#ffd98a'],['Kettenblatt',88,'#ffd98a'],['',20],['Espresso',56],['Kirschkuchen',56],['',16],['Radler willkommen',50,'#9fd8b0']]);sign.g.position.set(c.x,ground(c.x,c.z),c.z);sign.g.rotation.y=c.a-.7;sign.g.scale.setScalar(1.35)}
 const here=!ride.done&&(api.paused||ride.v<1)&&cafes().map(c=>({c,m:Math.hypot(c.x-p.x,c.z-p.z)})).reduce((a,b)=>b.m<a.m?b:a,{m:34}).c;sat=here?sat+dt:0;
 if(sat>1.2&&!served&&ride.t>5){served=true;const t=table(),kcal=work/4.184/.24,n=kcal/380; // Wirkungsgrad rund 24 %, ein Stück Kuchen rund 380 kcal
  stand(t.g,ride.d+1.5,3.1,.6);stand(t.board.g,ride.d+2.7,4.1,PI+.2);t.board.g.position.y=Math.max(t.board.g.position.y,p.y-.1);t.g.visible=t.board.g.visible=true;
  t.board.write([[here.name||'Café',64,'#ffd98a'],['',12],['Schon verbrannt:',50],[Math.round(kcal)+' kcal',62],['Das sind',50],[n.toFixed(1).replace('.',',')+' Stück',92,'#ff9d8a'],['Kuchen',80,'#ff9d8a'],[n<1?'Eins geht trotzdem.':'Greif zu!',46,'#9fd8b0']]);
  for(const f of[1900,2500])tone('sine',f,f,.05,.4,.05,.3);found('cafe',t.g,{size:1.3,up:1.7,far:2.4});say('Espresso und Kuchen, bitte sehr. Verbrannt hast du bisher '+n.toFixed(1).replace('.',',')+' Stück Kuchen.',7000)}
 if(served){const t=table();for(const q of t.steam){const u=(clock.value*.35+q.p)%1;q.position.set(Math.sin(u*5+q.p*9)*.02,.08+u*.26,0);q.scale.setScalar(.05+u*.1);q.material.opacity=Math.sin(u*PI)*.45}
  if(p.distanceTo(t.g.position)>45||api.lobby){served=false;t.g.visible=t.board.g.visible=false}}};

/* ================= Nessie im Bergsee, nur nachts ================= */
const nessie=later(()=>{const g=new T.Group(),m=std(0x3f6b58,{roughness:.35,emissive:0x3c8a70,emissiveIntensity:.5,envMapIntensity:1}),pale=std(0xffe9a0,{emissive:0xffe08a,emissiveIntensity:1.2});
 const pts=[[0,-3,0],[0,0,.2],[0,2.6,.1],[0,4.6,.7],[0,5.6,1.7]].map(p=>new V3(...p)),c=new T.CatmullRomCurve3(pts),n=new T.TubeGeometry(c,40,1,14),a=n.attributes.position;for(let i=0;i<=40;i++){const q=c.getPoint(i/40),r=mix(.95,.42,smooth(i/40,0,.75));for(let j=0;j<=14;j++){const k=i*15+j;a.setXYZ(k,q.x+(a.getX(k)-q.x)*r,q.y+(a.getY(k)-q.y)*r,q.z+(a.getZ(k)-q.z)*r)}}n.computeVertexNormals();mesh(n,m,g);
 const h=group(g,0,5.7,1.9);mesh(new T.SphereGeometry(1,24,16).scale(.58,.5,.85),m,h);mesh(new T.SphereGeometry(1,20,14).scale(.42,.32,.72),m,h,0,-.12,.8);for(const s of[-1,1]){mesh(new T.SphereGeometry(.13,12,10),pale,h,s*.4,.26,.36);mesh(new T.SphereGeometry(.06,10,8),std(0x101010),h,s*.45,.27,.47);mesh(new T.ConeGeometry(.1,.42,8),m,h,s*.25,.6,-.1)}
 for(let i=0;i<9;i++)mesh(new T.ConeGeometry(.16,.5,6).scale(.4,1,1),m,g,0,i*.52+.4,-.72+(i>5?(i-5)*.28:0));
 [[-3.4,1.5,1.9],[-7,1.15,1.6],[-10,.7,1.2]].forEach(([z,h,w])=>mesh(new T.SphereGeometry(1,24,16).scale(w*.62,h*1.5,w),m,g,0,-.25*h,z));
 const rg=[0,1,2].map(i=>{const q=mesh(new T.RingGeometry(.94,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x9cc4d8,transparent:true,depthWrite:false,opacity:0}),g);q.castShadow=false;q.p=i/3;return q});g.scale.setScalar(2.2);g.visible=false;S.add(g);return{g,h,rg}});
let ness=0,nessWait=8;const loch=dt=>{const p=api.me.g.position,l=Math.hypot(LAKE.x-p.x,LAKE.z-p.z);
 if(ness<=0){if(api.night<.9||l>430){nessWait=Math.max(nessWait,3);return}if((nessWait-=dt)>0)return;
  // Sie taucht nur dort auf, wo man von der Straße aus freie Sicht aufs Wasser hat
  dirAt(ride.d,_t);const a0=Math.atan2(_t.x,_t.z);let x,z,ok=false;for(const da of[.1,-.1,.2,-.2,.3,-.3,.4,-.4,.5,-.5]){const u=Math.sin(a0+da),v=Math.cos(a0+da);
   for(let s=48,wet=0;s<240&&!ok;s+=8){x=p.x+u*s;z=p.z+v*s;wet=Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+30&&ground(x,z)<LAKE.y-2.5?wet+1:0;if(wet<3)continue;ok=sight(p,x,LAKE.y+5,z);if(!ok)break}if(ok)break}if(!ok)return;
  const q=nessie();q.g.position.set(x,LAKE.y-17,z);q.g.rotation.y=Math.atan2(_t.x,_t.z)-.9;q.g.visible=true;ness=13;nessWait=rand(150,260);tone('sine',95,150,.6,1.8,.22);tone('sine',142,210,.8,1.6,.1)}
 if(ness>9&&ness-dt<=9)found('nessie',nessie().g,{size:15});ness-=dt;const q=nessie(),t=13-ness,k=smooth(t,0,2.6)*smooth(ness,0,2.6);q.g.position.y=LAKE.y-17*(1-k)+Math.sin(t*1.7)*.18;q.g.position.x+=Math.sin(q.g.rotation.y)*dt*1.4;q.g.position.z+=Math.cos(q.g.rotation.y)*dt*1.4;q.h.rotation.y=Math.sin(t*.8)*.7;
 for(const r of q.rg){const u=(t*.3+r.p)%1;r.scale.setScalar(1.5+u*7);r.position.y=(LAKE.y+.12-q.g.position.y)/2.2;r.material.opacity=(1-u)*.35*k}
 if(ness<=0)q.g.visible=false};

/* ================= Entführung: nachts holt ein Ufo eine Kuh. Danach macht sie Urlaub auf der Feuerinsel ================= */
const saucer=later(()=>{const g=new T.Group(),m=std(0x8f9ba3,{metalness:.85,roughness:.28,emissive:0x2a3a44,emissiveIntensity:.6,envMapIntensity:1.2});mesh(new T.LatheGeometry([[0,-.7],[1.6,-.7],[3.4,-.25],[4.6,.05],[3.4,.4],[1.9,.75],[0,.85]].map(p=>new T.Vector2(...p)),48),m,g);
 mesh(new T.SphereGeometry(1.75,28,14,0,2*PI,0,PI/2),new T.MeshStandardMaterial({color:0x9be8ff,emissive:0x4fc4e8,emissiveIntensity:.9,transparent:true,opacity:.6,roughness:.1}),g,0,.7);const pilot=mesh(new T.SphereGeometry(1,14,10).scale(.45,.6,.45),std(0x6fd06a,{emissive:0x2f7a2c,emissiveIntensity:.8}),g,0,1.2);for(const s of[-1,1])mesh(new T.SphereGeometry(1,10,8).scale(.13,.2,.08),std(0x050505),pilot,s*.18,.1,.4);
 const bulbs=Array.from({length:14},(_,i)=>{const a=i/14*2*PI,q=mesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:0xffffff}),g,Math.cos(a)*4.1,-.12,Math.sin(a)*4.1);q.castShadow=false;return q});
 const beam=mesh(new T.CylinderGeometry(1.2,4.4,1,32,1,true).translate(0,-.5,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0},t:clock},vertexShader:'varying float y;void main(){y=-position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;uniform float k,t;void main(){gl_FragColor=vec4(vec3(.45,1.,.75)*k*(1.-y*.6)*(.3+.1*sin(y*40.+t*9.)),1.);}'}),g,0,-.6);beam.castShadow=false;beam.frustumCulled=false;
 const spot=mesh(new T.CircleGeometry(4.4,32).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x6fffb8,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-40}),S);spot.castShadow=false;g.scale.setScalar(1.5);g.visible=false;S.add(g);return{g,bulbs,beam,spot}});
let ufo=null,taken=false;const abduct=dt=>{
 if(!ufo){if(taken||api.night<.9||ride.t<150||api.paused||act)return;const p=api.me.g.position;dirAt(ride.d,_t);
  const h=herd.find(h=>{if(h.kind!=='kuh')return false;const x=h.x-p.x,z=h.z-p.z,l=Math.hypot(x,z);return l>70&&l<190&&(x*_t.x+z*_t.z)/l>.88});if(!h)return;
  taken=true;herd.splice(herd.indexOf(h),1);S.add(h.g);const y=ground(h.x,h.z);ufo={h,y,t:0,q:saucer(),hum:0};ufo.q.g.visible=true}
 const{h,q,y}=ufo,t=ufo.t+=dt,H=24,come=smooth(t,0,3.2),go=smooth(t,12.5,15.5);
 q.g.position.set(h.x+(1-come)*160-go*420,y+H+(1-come)**2*90+go*go*330+Math.sin(t*2)*.4,h.z-(1-come)*120-go*260);q.g.rotation.set(Math.sin(t*1.3)*.06,t*1.2,(1-come)*.4-go*.5);
 q.bulbs.forEach((b,i)=>b.material.color.setHSL((i%7)/7,1,(Math.floor(t*7)+i)%3?.28:.75));const k=smooth(t,3.2,4)*smooth(12.3,t,t+.01)*smooth(12.3-t,0,.6);
 q.beam.material.uniforms.k.value=k;q.beam.scale.y=(H-.6)/1.5;q.spot.position.set(h.x,y+.4,h.z);q.spot.material.opacity=k*.4;
 const up=smooth(t,4.4,11.6);h.g.position.set(h.x,y+up*(H-2),h.z);h.g.rotation.set(Math.sin(t*1.7)*.5*up,h.a+up*9,Math.cos(t*1.3)*.4*up);h.g.scale.setScalar(h.sz*mix(1,.35,smooth(up,.75,1)));h.legs.forEach((l,i)=>l.rotation.x=up>0&&up<1?Math.sin(t*9+i*2)*.5:0);if(up>=1)h.g.visible=false;
 if(t>7.5&&!ufo.pic){ufo.pic=1;api.found?.('ufo',{x:h.x,y,z:h.z,size:30,far:42})}
 if(t>4.6&&!ufo.moo){ufo.moo=1;for(const f of[562,845])tone('triangle',f,f*1.5,0,1.1,.12,pan(h.g.position))}
 if((ufo.hum-=dt)<0&&t<14){ufo.hum=.28;tone('sine',210+Math.sin(t*3)*60,250+Math.sin(t*3+1)*60,0,.4,.05,pan(q.g.position))}
 if(t>13&&!ufo.said){ufo.said=1;memo.kuh=1;keep();say('War das gerade eine Kuh?',5000);tone('sine',300,2200,0,.9,.09)}
 if(t>16.5){q.g.visible=false;q.spot.material.opacity=0;S.remove(h.g);ufo=null}};
let holiday=null,met=false;const beach=()=>{if(holiday===null&&memo.kuh){holiday=false;const r=byId.feuer;
  for(let i=Math.round(r.N*.2);i<r.N&&!holiday;i+=6)for(const s of[1,-1]){const p=r.P[i%r.N],n=r.right[i%r.N],x=p.x+n.x*s*10,z=p.z+n.z*s*10,y=ground(x,z);if(y<2.8||y>32||TOWNS.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+40)||Math.abs(ground(x+2,z)-y)>.7||Math.abs(ground(x,z+2)-y)>.7||!free(x,z,11)||treesAt(x,z)||api.busyAt(p,60)||![-32,32].every(o=>sight(r.P[(i+Math.round(o/r.STEP)+r.N)%r.N],x,y+1.2,z)))continue;
   const g=group(S,x,y,z),m=beast.kuh.make('w'),black=std(0x0c0d10,{roughness:.12,metalness:.6,envMapIntensity:1.4});g.add(m.g);
   m.bereit(({auge:[ax,ay,az],hals:h,kopf:k})=>{const ey=ay-h[1],ez=az-h[2];for(const e of[-1,1])mesh(new T.SphereGeometry(1,16,12).scale(.022,.06,.075),black,m.hd,e*(ax+.015),ey,ez);mesh(tube([[-ax-.015,ey+.03,ez+.02],[0,ey+.09,ez+.06],[ax+.015,ey+.03,ez+.02]],.013),black,m.hd);
    const u=new T.Vector3(0,k[1]-h[1],k[2]-h[2]),c=u.clone().multiplyScalar(.5);u.normalize();for(let i=0;i<12;i++){const a=i/12*2*PI,v=Math.sin(a)*.3;mesh(new T.SphereGeometry(.05,8,6),std([0xff5f8a,0xffd34a,0xfff3e0][i%3]),m.hd,Math.cos(a)*.24,c.y+u.z*v,c.z-u.y*v)}}); // Blumenkette
   const tw=mesh(new T.BoxGeometry(1.5,.03,2.6),std(0xffffff,{map:tex(paint(64,128,(q,w,h)=>{for(let i=0;i<8;i++){q.fillStyle=i%2?'#fff4e0':'#1f9aa8';q.fillRect(0,i*16,w,16)}}))}),g,1.7,.07,0);tw.castShadow=false;mesh(new T.CylinderGeometry(.03,.03,2.6,8),china(),g,2.6,1.3,-.9);mesh(new T.ConeGeometry(1.5,.55,16,1,true),std(0xf2643d,{side:T.DoubleSide}),g,2.6,2.6,-.9);
   mesh(new T.CylinderGeometry(.09,.06,.22,14),std(0xff9a3a,{transparent:true,opacity:.85,roughness:.1}),g,1.2,.2,1);mesh(new T.CylinderGeometry(.008,.008,.3,6),std(0xe03a4a),g,1.23,.36,1);
   g.rotation.y=Math.atan2(-n.x*s,-n.z*s)+.5;holiday={g,hd:m.hd};break}}
 if(!holiday)return;const l=holiday.g.position.distanceTo(api.me.g.position);holiday.g.visible=l<600;if(l<40&&!met){met=true;found('urlaub',holiday.g,{size:3,name:'Kuh im Urlaub'});say('Die Kuh! Mit Sonnenbrille. Ihr geht es gut.',5000);for(const f of[562,845])tone('triangle',f,f*.995,0,.6,.1,pan(holiday.g.position))}holiday.hd.rotation.x=Math.sin(clock.value*2.4)*.09;holiday.hd.rotation.y=Math.sin(clock.value*.5)*.3};

/* ================= Geheimcodes: während der Fahrt tippen ================= */
let costume='',worn=null,typed='';// Die Wörter dürfen keine Taste enthalten, die index.html schon belegt (c, e, k, m, Ziffern)
const WORDS={solo:['einrad','Ein Rad reicht.'],aqua:['delfin','Jetzt wird geschwommen.'],hut:['zwerg','Mütze sitzt.']};
const cap=(c,r=.112)=>{const q=mesh(new T.SphereGeometry(1,24,14,0,2*PI,0,PI*.52).scale(r,r*1.05,r*1.25),std(c,{roughness:.35}));return q};
const outfits={
 einrad(){const f=person({top:cfg.fit.cJersey,legs:'#15181c',skin:cfg.fit.cSkin,shoe:cfg.fit.cShoe}),w=group(f.g,0,.34),ch=std(0xc9ced1,{metalness:.9,roughness:.25}),dk=std(0x14171a);mesh(new T.TorusGeometry(.322,.02,10,44).rotateY(PI/2),dk,w);mesh(new T.TorusGeometry(.3,.012,8,44).rotateY(PI/2),ch,w);for(let i=0;i<14;i++)mesh(new T.CylinderGeometry(.002,.002,.3,4).translate(0,.15,0).rotateX(i/14*2*PI),ch,w);
  for(const s of[-1,1])mesh(new T.CylinderGeometry(.014,.014,.6,8),std(cfg.fit.cFrame,{roughness:.3}),f.g,s*.05,.63);mesh(new T.SphereGeometry(1,16,10).scale(.09,.035,.15),dk,f.g,0,.98);const cr=[-1,1].map(s=>mesh(new T.CylinderGeometry(.012,.012,.13,8).translate(0,.065,0),ch,f.g,s*.075,.34));f.head.add(cap(cfg.fit.cHelm));let ph=0;
  return{g:f.g,step(dt,v){ph+=v*dt/.34*.6;w.rotation.x+=v*dt/.34;const t=clock.value,b=Math.sin(t*2.1)*.09+Math.sin(t*3.7)*.05;f.g.rotation.z=b;f.g.rotation.x=.05+Math.sin(t*1.6)*.05;f.hip.position.y=1.06;f.hip.rotation.x=.08;
   f.L.forEach((l,i)=>{const a=ph+i*PI,y=.34+Math.cos(a)*.13+.07-1.06,z=Math.sin(a)*.13-.02,L=Math.min(.855,Math.hypot(y,z)),bn=Math.acos(L/2/.43);cr[i].rotation.x=a;l.a.rotation.x=-Math.atan2(z,-y)-bn;l.k.rotation.x=2*bn});f.A.forEach((q,i)=>{const s=i?1:-1;q.a.rotation.z=s*(1.45+b*s*3+Math.sin(t*4+i)*.12);q.k.rotation.z=s*.25})}}},
 delfin(){const g=new T.Group(),b=group(g,0,.75);mesh(pods[0].q.geometry,pods[0].q.material,b);const c=cap(cfg.fit.cHelm,.17);c.position.set(0,.11,.62);c.rotation.x=.25;b.add(c);const wt=tex(paint(128,32,(q,w,h)=>{q.fillStyle=cfg.fit.cJersey;q.fillRect(0,0,w,h);q.fillStyle=cfg.fit.cAccent;q.fillRect(0,0,w,7)}));mesh(new T.CylinderGeometry(.262,.258,.42,24,1,true).rotateX(PI/2),std(0xffffff,{map:wt,side:T.DoubleSide}),b,0,.0,.1);let ph=0;
  return{g,step(dt,v){ph+=dt*(1.6+v*.28)*(v>.3?1:.3);const u=Math.sin(ph),k=Math.min(1,v/5);b.position.y=.75+Math.max(-.25,u)*.75*k;b.rotation.x=-Math.cos(ph)*.5*k;b.rotation.z=Math.sin(ph*.5)*.12;if(u<-.95&&k>.3&&!g.wet){g.wet=1;g.getWorldPosition(_p);for(let i=0;i<14;i++)spark(_p.x,_p.y+.1,_p.z,rand(-1.6,1.6),rand(1.5,3.4),rand(-1.6,1.6),.6,.09,[.45,.75,.9])}if(u>0)g.wet=0}}},
 zwerg(){const g=new T.Group();g.over=true;const k=(cfg.fit.cm||180)/180,h=mesh(new T.ConeGeometry(.135,.46,20).translate(0,.2,0),std(0xc92a1e,{roughness:.8}),g);h.position.set(0,1.62*k+.03,.3*k);h.rotation.x=-.25;mesh(new T.SphereGeometry(.05,12,10),china(),h,0,.44);return{g,step(){}}}};
const undress=()=>{if(!worn)return;for(const c of worn.host.children)c.visible=true;worn.host.remove(worn.o.g);worn=null};
const wear=dt=>{const g=api.me.g;if(worn&&(worn.host!==g||worn.id!==costume||api.garage))undress();if(!costume||api.garage)return;if(!worn){const o=outfits[costume]();if(!o.g.over)for(const c of g.children)c.visible=false;g.add(o.g);worn={host:g,id:costume,o,t:0}}if(!api.paused&&worn.t<1&&(worn.t+=dt)>=1)found(costume,g,{size:2,far:4,front:1,...(costume==='zwerg'?{name:'Zipfelmütze'}:{})});worn.o.step(dt,api.paused?0:ride.v)};
addEventListener('keydown',e=>{if(api.lobby||/INPUT|TEXTAREA/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.key.length!==1)return;const k=e.key.toLowerCase();if(k==='b'&&!e.repeat)ring();typed=(typed+k).slice(-12);
 for(const w in WORDS)if(typed.endsWith(w)){typed='';const[id,text]=WORDS[w];costume=costume===id?'':id;say(costume?text+' Noch einmal tippen, und alles ist wie vorher.':'Alles wieder normal.',4000);sound.tone&&giggle()}});

/* ================= Geheim ================= */
/* Zwerge: Straße, Anteil der Länge, Seite. Gefundene merkt sich der Browser */
const GNOMES=[['ring',.107,1],['ring',.655,-1],['tal',.46,1],['hirsch',.52,-1],['alm',.38,1],['see',.63,-1],['krater',.57,1]];
const gnomeG=later(()=>{const b=merge([lathe([[.17,0],[.19,.05],[.185,.2],[.15,.34],[.08,.42],[.01,.43]].reverse(),(x,y)=>y>.17&&y<.215?'#3a2617':'#2f6fa8'),tint(new T.SphereGeometry(.1,16,12).translate(0,.47,0),'#e8b48c'),tint(new T.SphereGeometry(1,14,10).scale(.095,.14,.06).translate(0,.39,.075),'#f7f4ec'),tint(new T.SphereGeometry(.026,10,8).translate(0,.475,.1),'#e09070'),tint(new T.ConeGeometry(.115,.34,18).rotateX(-.12).translate(0,.68,-.015),'#cf2b1f'),...[-1,1].map(s=>tint(new T.SphereGeometry(1,10,8).scale(.055,.04,.09).translate(s*.08,.03,.06),'#4a2f1c')),tint(new T.TorusGeometry(.075,.012,6,20).translate(.19,.16,.1),'#22262a')]);return b});
let gnomes=null;const garden=()=>{gnomes??=GNOMES.flatMap(([id,f,s],n)=>{const r=byId[id];if(!r)return[];for(let k=0;k<60;k++){const i=(Math.round(r.N*f)+k*2)%r.N,p=r.P[i],q=r.right[i];for(const o of[6.6,7.6,9]){const x=p.x+q.x*o*s,z=p.z+q.z*o*s,y=ground(x,z);if(Math.abs(y-p.y)>1.4||y<2.5||!free(x,z,8)||treesAt(x,z))continue;const m=mesh(gnomeG(),skinM(),S,x,y-.02,z);m.scale.setScalar(1.25);m.rotation.y=Math.atan2(p.x-x,p.z-z);return[{m,n}]}}return[]});
 memo.zwerge??=[];const p=api.me.g.position;for(const g of gnomes){const l=g.m.position.distanceTo(p);g.m.visible=l<260;if(l<9.5&&!api.lobby&&!memo.zwerge.includes(g.n)){memo.zwerge.push(g.n);keep();giggle();found('garten',g.m,{size:1.2,name:'Gartenzwerg'});const n=memo.zwerge.length;
   if(n>=gnomes.length){say('Alle '+gnomes.length+' Gartenzwerge gefunden! Das Geheimwort heißt „hut“.',12000);party=7}else say('Gartenzwerg entdeckt: '+n+' von '+gnomes.length,4500)}}};
let party=0;const cheer=dt=>{if(party<=0)return;const was=Math.floor(party*1.6);party-=dt;if(Math.floor(party*1.6)!==was){at(ride.d+45,_q);firework(_q.x+rand(-18,18),_q.y+rand(14,24),_q.z+rand(-18,18))}};
/* Die Ente vor Nordhafen */
let duck=null,duckAt=0;const bath=dt=>{const p=api.me.g.position,t=TOWNS[1];if(!duck){if(Math.hypot(p.x-t.x,p.z-t.z)>900)return;const r=t.on;duck=false;
  let best=null;for(let off=-640;off<640;off+=24){const i=(Math.round((t.d+off)/r.STEP)+r.N)%r.N,q=r.P[i],n=r.right[i];let o=20;while(o<320&&ground(q.x+n.x*o*api.sea,q.z+n.z*o*api.sea)>-3.5)o+=4;if(o>=320)continue;o+=14;
   const x=q.x+n.x*o*api.sea,z=q.z+n.z*o*api.sea;let see=0;for(const b of[-40,-28,-18,18,28,40])if(sight(r.P[(i+b+r.N)%r.N],x,3,z))see++;const k=see*60-o;if(see&&(!best||k>best.k))best={k,o,q,n}}
  if(best){const{o,q,n}=best,g=group(S,q.x+n.x*o*api.sea,0,q.z+n.z*o*api.sea),y=std(0xffc91c,{roughness:.32,envMapIntensity:.9}),or=std(0xf0701c,{roughness:.4});
   mesh(new T.SphereGeometry(1,32,22).scale(1.15,.85,1.5),y,g,0,.55);mesh(new T.SphereGeometry(.74,28,20),y,g,0,1.75,.62);mesh(new T.ConeGeometry(.42,.9,16).rotateX(-1.05).scale(1.2,1,1),y,g,0,.95,-1.4);mesh(new T.SphereGeometry(1,16,12).scale(.34,.12,.36),or,g,0,1.62,1.34);for(const s of[-1,1]){mesh(new T.SphereGeometry(.1,12,10),std(0x111111,{roughness:.1}),g,s*.3,1.98,1.2);mesh(new T.SphereGeometry(1,16,12).scale(.2,.5,.8),y,g,s*1.05,.72,-.1)}
   const c=cap('#d8402b',.7);c.position.set(0,2.06,.5);c.rotation.x=-.3;g.add(c);g.scale.setScalar(3.4);g.rotation.y=Math.atan2(-n.x*api.sea,-n.z*api.sea)+.5;duck={g,a:g.rotation.y}}}
 if(!duck)return;const g=duck.g,l=g.position.distanceTo(p),now=clock.value;g.visible=l<1500;g.position.y=-.5+Math.sin(now*.9)*.25;g.rotation.set(Math.sin(now*.8)*.05,duck.a+Math.sin(now*.15)*.5,Math.sin(now*.63)*.07);if((duckAt-=dt)<0&&l<110&&!api.paused){found('ente',g,{size:9,name:'Riesenente mit Radhelm'});duckAt=rand(25,50);quack(pan(g.position))}};
/* Sehr schnell: eine Feuerspur. Und zwei besondere Kilometerstände */
let hot=0,hotWait=0;const flames=dt=>{hotWait-=dt;if(ride.v*3.6>=64&&hotWait<0){hot=5;hotWait=1500;found('reifen',null,{name:'Heiße Reifen'});say('Heiße Reifen!',3000);tone('sawtooth',90,420,0,.8,.12)}if(hot>0&&!api.paused){hot-=dt;const p=api.me.g.position;for(let i=0;i<5;i++){dirAt(ride.d,_t);spark(p.x-_t.x*rand(.5,1.1)+rand(-.04,.04),p.y+.06,p.z-_t.z*rand(.5,1.1)+rand(-.04,.04),rand(-.2,.2),rand(.4,1.6),rand(-.2,.2),rand(.5,1.5),rand(.12,.28),[1.4,.6,.12],{g:-1})}}};
const MILES=[[42195,'Marathon geschafft. Auf dem Rad zählt das leider nur halb.'],[66600,'66,6 Kilometer. Der Teufel lässt grüßen.']];

if(memo.kuh)found('ufo',null,{old:1});if(memo.zwerge?.length)found('garten',null,{old:1,name:'Gartenzwerg'}); // vor dem Album gefunden

/* ================= Ablauf ================= */
let lastD=ride.d,lastT=ride.t,way=api.way,sec=0;
const tick=(dt,w)=>{const run=api.paused?0:dt;
 if(ride.t<lastT){seen={};served=false;work=0;rest=25;drop()} // neue Fahrt
 else if(Math.abs(ride.d-lastD)>50||way!==api.way){const by=ride.d-lastD;drop();rest=12;for(const k in seen)if(k!=='goat')seen[k]=Math.min(seen[k],seen[k]+by)} // gesprungen oder andere Strecke
 if(run)for(const[m,t]of MILES)if(lastD<m&&ride.d>=m&&ride.d-lastD<50){say(t,8000);found('km'+m,null,{name:m===42195?'Marathon':'66,6 Kilometer'})}
 lastD=ride.d;lastT=ride.t;way=api.way;if(run)work+=w*run/1000;
 if(act){const run_=act.step(run);if(!act.hit&&run&&act.g.position.distanceTo(api.me.g.position)<18){act.hit=1;found(act.id,act.g,{size:act.size})}if(!run_){act.end();act=null;rest=rand(25,60)}}else if(run)rest-=run;
 if((sec+=dt)>1){sec=0;if(!act&&rest<0&&run&&!api.lobby)act=plan(w);garden();beach();if(act)act.step(0)}
 volcano(dt,w);coffee(dt,w);loch(dt);abduct(run);bath(dt);flames(dt);cheer(dt);wear(dt);if(sparked)sparks().step(dt)};
return{tick,test:{sight,table,start:{goat:startGoat,granny:startGranny,devil:startDevil,flock:startFlock},set(k,...a){drop();act={goat:startGoat,granny:startGranny,devil:startDevil,flock:startFlock}[k](...a)},get act(){return act},ring,wear(c){costume=c},erupt(){erupt=26;calm=60},nessie(){nessWait=0},get ness(){return ness},abduct(){taken=false},get ufo(){return ufo},memo,get gnomes(){return gnomes},get duck(){return duck},get holiday(){return holiday},resetHoliday(){holiday=null},cafes,party(){party=5},hot(){hot=5},get served(){return served}}};
};

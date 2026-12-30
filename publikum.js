/* Publikum am Berg: An manchen Anstiegen stehen Leute an der Straße und feuern an.
   Es gibt immer nur eine Menge auf einmal. Sie entsteht außer Sichtweite vor dem Fahrer und verschwindet hinter ihm.
   index.html ruft publikum(...) beim Aufbau der Welt und danach frame() in jedem Bild auf. */
self.publikum=({T,S,sound,clock,at,dirAt,high,lap,open,ground,blocked,rails})=>{
const V3=T.Vector3,PI=Math.PI,MAX=170,FLAGS=26,WORDS=3;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,any=a=>a[Math.random()*a.length|0],between=(a,b)=>mix(a,b,Math.random());

/* ================= Anstiege ================= */
const STEEP=4,LONG=1400; // ab dieser Steigung in Prozent; längere Anstiege zählen als mehrere
const findClimbs=(from,to)=>{ // liefert je Anstieg die Stelle, an der Leute stehen können: am steilsten Stück oder kurz vor dem Ende
 const n=Math.floor((to-from)/20),y=Array.from({length:n+1},(_,i)=>high(Math.min(to-.1,from+i*20))),g=y.map((_,i)=>{const a=Math.max(0,i-3),b=Math.min(n,i+3);return(y[b]-y[a])/((b-a)*20)*100}),out=[];
 for(let i=0;i<=n;i++){if(g[i]<STEEP)continue;let j=i;while(j<n&&g[j+1]>=STEEP)j++;
  const parts=Math.ceil((j-i)*20/LONG);
  if((j-i)*20>=180)for(let k=0;k<parts;k++){const a=Math.round(mix(i,j,k/parts)),b=Math.round(mix(i,j,(k+1)/parts));let s=a+3;for(let m=a+3;m<=b-2;m++)if(g[m]>g[s])s=m;out.push(from+(Math.random()<.4?b*20-60:s*20))}
  i=j}
 return out};

/* ================= Figuren ================= */
/* Alle Leute sind eine einzige Form, die im Grafikchip bewegt wird. Merkmal limb je Punkt: Farbgruppe, Armseite, Unterarm, Kopf.
   Farbgruppen: 0 Haut, 1 Oberteil, 2 Hose, 3 Haare, 4 lange Haare, 5 Mütze, 6 Glocke, 7 dunkel */
const join=parts=>{const o={position:[],normal:[],limb:[]},index=[];let base=0;
 for(const[g,...l]of parts){const n=g.attributes.position.count;for(const k of['position','normal'])for(const v of g.attributes[k].array)o[k].push(v);for(let i=0;i<n;i++)o.limb.push(l[0],l[1]||0,l[2]||0,l[3]||0);for(const i of g.index.array)index.push(base+i);base+=n}
 const r=new T.BufferGeometry();for(const k in o)r.setAttribute(k,new T.Float32BufferAttribute(o[k],k==='limb'?4:3));r.setIndex(index);return r};
const turned=(rows,seg,sx=1,sz=1)=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),seg).scale(sx,1,sz);
const ball=(r,x,y,z,sx=1,sy=1,sz=1,w=10,h=7,...cut)=>new T.SphereGeometry(r,w,h,...cut).scale(sx,sy,sz).translate(x,y,z);
const body=()=>{const p=[];
 for(const s of[-1,1]){
  p.push([turned([[.042,.04],[.05,.14],[.062,.33],[.054,.46],[.078,.66],[.088,.88]],7).translate(s*.092,0,0),2]);
  p.push([ball(.06,s*.095,.045,.045,.85,.75,1.9,6,4),7]);
  p.push([turned([[.05,1.09],[.056,1.22],[.066,1.34],[.055,1.42],[.001,1.45]],6).translate(s*.2,0,0),1,s]);
  p.push([turned([[.034,.86],[.043,1.0],[.045,1.09],[.04,1.13],[.001,1.15]],6).translate(s*.2,0,0),0,s,1]);
  p.push([ball(.046,s*.2,.82,.005,.7,1.25,1,6,4),0,s,1]);
  p.push([ball(.015,s*.037,1.655,.093,1,1.1,.6,5,3),7,0,0,1]);
 }
 p.push([turned([[.001,.8],[.13,.81],[.165,.88],[.155,.97],[.001,1.0]],10,1,.6),2]);
 p.push([turned([[.176,.86],[.174,.95],[.158,1.08],[.175,1.24],[.198,1.35],[.175,1.42],[.09,1.475],[.05,1.49]],11,1,.68),1]);
 p.push([turned([[.05,1.42],[.047,1.56]],6),0]);
 p.push([ball(.105,0,1.64,.008,.88,1.18,1,11,8),0,0,0,1],[ball(.02,0,1.63,.112,.7,1.1,1,5,3),0,0,0,1],[ball(.026,0,1.586,.09,1.35,.75,.5,6,3),7,0,0,1]);
 p.push([ball(.116,0,0,0,.92,1.1,1,11,5,0,PI*2,0,PI*.62).rotateX(-.62).translate(0,1.655,-.01),3,0,0,1]);
 p.push([turned([[.001,1.36],[.075,1.38],[.1,1.5],[.095,1.68]],8,1,.55).translate(0,0,-.055),4,0,0,1]);
 p.push([ball(.124,0,0,0,.94,1,1.04,10,4,0,PI*2,0,PI*.5).rotateX(-.12).translate(0,1.68,0),5,0,0,1],[ball(.09,0,1.69,.105,1,.12,1,8,3),5,0,0,1]);
 p.push([turned([[.062,.66],[.05,.72],[.036,.78],[.001,.795]],6,1,.8).translate(.2,0,.02),6,1,1]);
 return join(p)};

const near={value:new V3(1e6,0,0)}; // wo der Fahrer ist: Wer nah dran steht, dreht den Kopf mit und jubelt kräftiger
/* kind je Person: Haltung (0 klatschen, 1 Arme hoch, 2 Kuhglocke, 3 Faust, 4 Fahne), Phase, Tempo, Kopfbedeckung (1 lange Haare, 2 Mütze) */
const POSE=`uniform float t;uniform vec3 rider;attribute vec4 limb,kind;
void rx(inout vec3 v,float a){float c=cos(a),s=sin(a);v.yz=vec2(v.y*c+v.z*s,v.z*c-v.y*s);}
void rz(inout vec3 v,float a){float c=cos(a),s=sin(a);v.xy=vec2(v.x*c-v.y*s,v.y*c+v.x*s);}
void ry(inout vec3 v,float a){float c=cos(a),s=sin(a);v.xz=vec2(v.x*c+v.z*s,v.z*c-v.x*s);}
void pose(inout vec3 p,inout vec3 n){
 vec3 to=transpose(mat3(instanceMatrix))*(rider-instanceMatrix[3].xyz);
 float ex=mix(.55,1.,smoothstep(60.,14.,length(to))),w=t*kind.z+kind.y,m=kind.x,g=limb.x,s=limb.y;
 if((g==4.&&kind.w!=1.)||(g==5.&&kind.w!=2.)||(g==6.&&m!=2.))p=vec3(0.,1.2,0.);
 if(s!=0.){
  float fore,inner=0.,pitch,roll;
  if(m<.5){float c=.5+.5*sin(w*2.);pitch=.7+.15*ex;fore=1.05;inner=mix(.86,.3,c*ex);roll=.05;}
  else if(m<1.5){pitch=2.75+.25*sin(w+s*.7)*ex;fore=.35+.25*sin(w*2.);roll=-.3-.25*sin(w)*ex;}
  else if(m<2.5){if(s>0.){pitch=1.5;fore=.7+.5*sin(w*2.6)*ex;roll=-.4;}else{pitch=.15;fore=.35;roll=.12;}}
  else if(m<3.5){if(s*(fract(kind.y)-.5)>0.){pitch=2.1+.6*sin(w)*ex;fore=1.;roll=-.1;}else{pitch=-.1;fore=1.5;roll=.35;inner=.5;}}
  else{if(s>0.){pitch=2.3;fore=.3;roll=-.25;}else{pitch=.25+.15*sin(w);fore=.5;roll=.1;}}
  vec3 S=vec3(s*.2,1.4,0.),E=vec3(s*.2,1.11,0.);
  if(limb.z>0.){p-=E;rz(p,-s*inner);rx(p,fore);p+=E;rz(n,-s*inner);rx(n,fore);}
  p-=S;rx(p,pitch);rz(p,s*roll);p+=S;rx(n,pitch);rz(n,s*roll);
 }
 if(limb.w>0.){float a=clamp(atan(to.x,to.z),-1.15,1.15)*smoothstep(70.,40.,length(to));ry(p,a);ry(n,a);}
 if(m<3.5){float up=smoothstep(.0,1.4,p.y);p.x+=up*.035*sin(w);p.z+=up*(.05+.04*sin(w*.5))*ex;
  if(m>.5&&(m<1.5||m>2.5)&&fract(kind.y*7.)<.65)p.y+=.13*ex*ex*pow(abs(sin(w)),1.5);}
}`;
const animate=(m,head,key,extra)=>{m.onBeforeCompile=s=>{s.uniforms.t=clock;s.uniforms.rider=near;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+head).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 posed=position;pose(posed,objectNormal);')
   .replace('#include <begin_vertex>',s.vertexShader.includes('objectNormal')||s.vertexShader.includes('#include <defaultnormal_vertex>')?'vec3 transformed=posed;':'vec3 transformed=position,nn=vec3(0.,1.,0.);pose(transformed,nn);');extra?.(s)};m.customProgramCacheKey=()=>key;return m};
const paints=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 cSkin,cTop,cLegs,cHair,cCap;').replace('#include <color_vertex>',`#include <color_vertex>
 {float g=limb.x;vColor=g<.5?cSkin:g<1.5?cTop:g<2.5?cLegs:g<4.5?cHair:g<5.5?cCap:g<6.5?vec3(.62,.42,.12):vec3(.035,.028,.028);vColor*=mix(.72,1.,smoothstep(0.,1.1,position.y));}`)};
const depth=(head,key)=>animate(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),head,key);

const people=new T.InstancedMesh(body(),animate(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,envMapIntensity:.4}),POSE,'publikum',paints),MAX);
people.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(people.geometry.attributes.position.count*3).fill(1),3));
people.customDepthMaterial=depth(POSE,'publikum-schatten');
const attr=(I,name,size)=>{const a=new T.InstancedBufferAttribute(new Float32Array(I.instanceMatrix.count*size),size);I.geometry.setAttribute(name,a);return a};
const kind=attr(people,'kind',4),hues=['cSkin','cTop','cLegs','cHair','cCap'].map(n=>attr(people,n,3));

/* Fahnen: der Stock dreht sich um die Hand der Person, das Tuch weht */
const HAND=(()=>{const v=new V3(0,-.3,0),rx=a=>v.set(v.x,v.y*Math.cos(a)+v.z*Math.sin(a),v.z*Math.cos(a)-v.y*Math.sin(a));rx(.3);v.y-=.29;rx(2.3);const c=Math.cos(-.25),s=Math.sin(-.25);return new V3(v.x*c-v.y*s+.2,v.y*c+v.x*s+1.4,v.z)})();
const WAVE=`uniform float t;uniform vec3 rider;attribute vec4 kind;attribute vec2 cell;attribute float cloth;
void pose(inout vec3 p,inout vec3 n){float w=t*kind.z*.55+kind.y;
 if(cloth>0.){float k=p.x;p.z+=sin(k*7.-t*9.+kind.y)*.09*k;p.y-=k*k*.1;n=normalize(vec3(-cos(k*7.-t*9.+kind.y)*.55*k,0.,1.));}
 float a=.42*sin(w)-.05,c=cos(a),s=sin(a);p.xy=vec2(p.x*c-p.y*s,p.y*c+p.x*s);n.xy=vec2(n.x*c-n.y*s,n.y*c+n.x*s);
 p+=vec3(${[HAND.x,HAND.y,HAND.z].map(v=>v.toFixed(3))});}`;
const canvas=(w,h,f,zufall)=>{const male=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c},x=new T.CanvasTexture(male());x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;return zufall?self.ressourcen.schone(x):self.ressourcen.fluechtig(x,male)}; // zufall: neu gemalt sähe es anders aus
const flagT=canvas(1024,384,g=>{const W=256,H=192,bars=(x,y,c,up)=>c.forEach((q,i)=>{g.fillStyle=q;up?g.fillRect(x+i*W/3,y,W/3+1,H):g.fillRect(x,y+i*H/3,W,H/3+1)});
 bars(0,0,['#1d1c1c','#c8202b','#f0c02e']);bars(W,0,['#1f8a4c','#f4f1ea','#cc2b36'],1);bars(2*W,0,['#26428f','#f4f1ea','#d0303a'],1);bars(3*W,0,['#1d1c1c','#f0c632','#d0303a'],1);
 g.fillStyle='#c9252f';g.fillRect(0,H,W,H);g.fillStyle='#f7f4ee';g.fillRect(W/2-18,H+36,36,120);g.fillRect(W/2-60,H+78,120,36);
 g.fillStyle='#f7f4ee';g.fillRect(W,H,W,H);g.fillStyle='#d3303a';for(let i=0;i<5;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(W+(i+.5)*W/5+(j%2?13:-13),H+(j+.5)*H/4,15,0,7);g.fill()} // Punkte wie beim Bergtrikot
 g.fillStyle='#f2c431';g.fillRect(2*W,H,W,H);g.fillStyle='#17343f';g.beginPath();g.moveTo(2*W+30,H+160);g.lineTo(2*W+110,H+45);g.lineTo(2*W+150,H+105);g.lineTo(2*W+175,H+75);g.lineTo(2*W+230,H+160);g.fill();
 g.fillStyle='#fff';g.fillRect(3*W,H,W,H)});
const flagG=(()=>{const pole=new T.CylinderGeometry(.013,.016,2,6).translate(0,.75,0),tuch=new T.PlaneGeometry(1,.7,10,3).translate(.5,1.38,0),r=new T.BufferGeometry(),o={position:[],normal:[],uv:[]},index=[],cloth=[];let base=0;
 for(const[g,c]of[[pole,0],[tuch,1]]){for(const k in o)for(const v of g.attributes[k].array)o[k].push(v);for(const i of g.index.array)index.push(base+i);for(let i=0;i<g.attributes.position.count;i++)cloth.push(c);base+=g.attributes.position.count}
 for(const k in o)r.setAttribute(k,new T.Float32BufferAttribute(o[k],k==='uv'?2:3));r.setAttribute('cloth',new T.Float32BufferAttribute(cloth,1));r.setIndex(index);return r})();
const flags=new T.InstancedMesh(flagG,animate(new T.MeshStandardMaterial({map:flagT,side:T.DoubleSide,roughness:.9,envMapIntensity:.4}),WAVE,'publikum-fahne',s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=cloth>0.?(uv*.97+.015)*vec2(.25,.5)+cell:vec2(.9,.2);')}),FLAGS);
flags.customDepthMaterial=depth(WAVE,'publikum-fahne-schatten');
const flagKind=attr(flags,'kind',4),cell=attr(flags,'cell',2);
for(const I of[people,flags]){I.count=0;I.frustumCulled=false;I.receiveShadow=true;S.add(I)} // leer, aber sichtbar: So werden die Materialien beim Start übersetzt und nicht mitten im Anstieg

/* Mit Kreide auf den Asphalt geschrieben */
const TEXT=['HOPP HOPP!','ALLEZ!','WEITER!','DU SCHAFFST DAS','HOPP!','GIB ALLES!'];
const chalkT=canvas(1024,1536,(g,w,h)=>{const H=h/TEXT.length;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
 TEXT.forEach((s,i)=>{g.save();g.translate(w/2,(i+.5)*H);g.rotate((i%2?1:-1)*.02);g.font='800 210px "Saira Semi Condensed","Arial Narrow",sans-serif';const k=Math.min(1.5,(w-70)/g.measureText(s).width);g.scale(k,1);g.fillText(s,0,8);g.restore()});
 g.globalCompositeOperation='destination-out';for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.7})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*5,1+Math.random()*3)}},true);
const chalkM=new T.MeshStandardMaterial({map:chalkT,transparent:true,opacity:.85,roughness:1,envMapIntensity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-10});
const ROWS=8,chalk=Array.from({length:WORDS},()=>{const g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array((ROWS+1)*6),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array((ROWS+1)*4),2));
 g.setAttribute('normal',new T.BufferAttribute(new Float32Array((ROWS+1)*6).map((_,i)=>i%3===1?1:0),3));for(let i=0;i<ROWS;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);const m=new T.Mesh(g,chalkM);m.visible=false;m.receiveShadow=true;S.add(m);return m});
const p=new V3(),q=new V3();
const write=(m,d,line)=>{const a=m.geometry.attributes;for(let i=0;i<=ROWS;i++){const f=i/ROWS;at(d+f*4.6,p);dirAt(d+f*4.6,q);for(const s of[0,1]){const x=(s*2-1)*2.1;a.position.setXYZ(i*2+s,p.x-q.z*x,p.y+.035,p.z+q.x*x);a.uv.setXY(i*2+s,s,1-(line+1-f)/TEXT.length)}}
 a.position.needsUpdate=a.uv.needsUpdate=true;m.geometry.computeBoundingSphere();m.visible=true};

/* ================= Eine Menge aufstellen ================= */
const SKIN=['#e6b792','#d9a27c','#e0ac86','#b57a52','#7a4a30','#efc6a4','#94603f'],HAIR=['#3a2a20','#17130f','#7a3f22','#a8743a','#c79a4a','#5a4030','#8d8880'],
 TOP=['#d1402e','#f2c23a','#245fa8','#f4f2ec','#2f8f5b','#e07b2c','#d96a8c','#23272b','#2f8fb5','#9aa53a','#7d4a96','#f0ece0','#c7502c'],LEGS=['#2c3a52','#23272b','#5d6b7d','#8a7a5c','#3d4a3a','#b9a88a','#6d3f3a'];
const O=new T.Object3D(),K=new T.Color();
let crowd=null; // {a,b}: Anfang und Ende in Streckenmetern
const clear=()=>{crowd=null;people.count=flags.count=0;for(const m of chalk)m.visible=false};
const gather=(mid,size,limit=MAX)=>{
 clear();const spots=[],half=clamp(size*.42,16,58),wall=[];let nf=0;
 for(let d=-half-5;d<=half+5;d+=5)wall.push([-1,1].map(s=>rails(mid+d,s)));
 for(let tries=0;tries<size*14&&spots.length<Math.min(size,limit);tries++){
  const u=(Math.random()+Math.random()+Math.random())/1.5-1,d=mid+u*half,s=Math.random()<.5?-1:1,rail=wall[clamp(Math.round((u*half+half+5)/5),0,wall.length-1)][s<0?0:1];
  const off=rail?(Math.random()<.6?4.35:between(5.4,6)):4.4+Math.pow(Math.random(),1.5)*2.6; // vor der Leitplanke ist nur Platz für eine Reihe
  at(d,p);dirAt(d,q);const x=p.x-q.z*s*off,z=p.z+q.x*s*off,g=ground(x,z),y=off<5?p.y-.07:g;
  if(Math.abs(g-p.y)>(off<5?6:1.1)||blocked(x,z)||spots.some(o=>(o.x-x)**2+(o.z-z)**2<.3))continue;
  spots.push({x,y,z,a:Math.atan2(q.z*s,-q.x*s)-s*between(-.1,.55)})}
 let cx=0,cz=0,cy=0;
 spots.forEach((o,i)=>{const kid=Math.random()<.14,k=kid?between(.62,.78):between(.92,1.08),r=Math.random();let m=r<.36?0:r<.62?1:r<.76?2:r<.9?3:4;if(m===4&&(kid||nf>=FLAGS))m=1;
  O.position.set(o.x,o.y,o.z);O.rotation.set(0,o.a,0);O.scale.set(k*between(.94,1.1),k,k*between(.94,1.12));O.updateMatrix();people.setMatrixAt(i,O.matrix);
  const phase=Math.random()*40,tempo=m===0?between(6.5,8.5):m===2?between(4.5,6):between(4,6.5);kind.setXYZW(i,m,phase,tempo,any([0,0,1,1,2]));
  [SKIN,TOP,LEGS,kid?HAIR.slice(0,-1):HAIR,TOP].forEach((c,j)=>{K.set(any(c));hues[j].setXYZ(i,K.r,K.g,K.b)});
  if(m===4){const f=Math.random()*7|0;flags.setMatrixAt(nf,O.matrix);flagKind.setXYZW(nf,m,phase,tempo,0);cell.setXY(nf,f%4/4,f<4?.5:0);nf++}
  cx+=o.x;cy+=o.y;cz+=o.z});
 const n=spots.length;if(n<8)return clear(),false; // zu wenig Platz, zum Beispiel auf einer Brücke
 people.count=n;flags.count=nf;for(const b of[people.instanceMatrix,kind,...hues,flags.instanceMatrix,flagKind,cell])b.needsUpdate=true;
 for(const I of[people,flags]){I.boundingSphere=new T.Sphere(new V3(cx/n,cy/n+1,cz/n),half+12);I.frustumCulled=true}
 const lines=TEXT.map((_,i)=>i).sort(()=>Math.random()-.5);if(n>45)chalk.forEach((m,i)=>write(m,mid-half*.9+i*half*.65,lines[i]));
 crowd={a:mid-half,b:mid+half,n,mid,p:at(mid).clone()};return true};

/* ================= Jubel ================= */
/* Das Stimmengewirr wird einmal berechnet und läuft als Schleife. Einzelne Rufe und Glocken kommen live dazu */
let loop=null,gain,making=false,bellAt=0,shoutAt=0;
const VOWEL={a:[780,1250],e:[480,1900],o:[480,860],i:[330,2200]};
const voice=(A,out,t,len,f0,from,to,vol,pan)=>{const o=A.createOscillator(),g=A.createGain(),s=A.createStereoPanner();o.type='sawtooth';o.frequency.setValueAtTime(f0*.9,t);o.frequency.linearRampToValueAtTime(f0*1.12,t+len*.3);o.frequency.linearRampToValueAtTime(f0*.85,t+len);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.06,len*.25));g.gain.setValueAtTime(vol,t+len*.6);g.gain.linearRampToValueAtTime(0,t+len);s.pan.value=pan;
 [0,1].forEach(i=>{const f=A.createBiquadFilter(),k=A.createGain();f.type='bandpass';f.Q.value=5;f.frequency.setValueAtTime(VOWEL[from][i],t);f.frequency.linearRampToValueAtTime(VOWEL[to][i],t+len*.7);k.gain.value=i?.5:1;o.connect(f).connect(k).connect(g)});
 g.connect(s).connect(out);o.start(t);o.stop(t+len+.02)};
const render=async A=>{
 const LEN=9,FADE=1,rate=A.sampleRate,X=new OfflineAudioContext(2,LEN*rate,rate),mixer=X.createGain();mixer.connect(X.destination);
 for(let i=0;i<34;i++){const high=Math.random()<.5,f=high?between(240,400):between(130,230),pan=between(-.9,.9),vol=between(.03,.1);
  for(let t=between(0,1.2);t<LEN-.3;){const len=Math.min(LEN-t-.05,between(.25,1.5)),[a,b]=any(['ae','oo','aa','ee','ea','oe']);voice(X,mixer,t,len,f*between(.9,1.25),a,b,vol,pan);t+=len+between(.1,1.4)}}
 const nb=X.createBuffer(1,rate*.05,rate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=(Math.random()*2-1)*Math.exp(-i/rate*110);
 for(let c=0;c<16;c++){const step=between(.2,.31),pan=between(-.9,.9),v=between(.12,.4),f=between(900,2100);for(let t=between(0,.3);t<LEN-.1;t+=step*between(.94,1.06)){const s=X.createBufferSource(),b=X.createBiquadFilter(),g=X.createGain(),q=X.createStereoPanner();s.buffer=nb;b.type='bandpass';b.frequency.value=f;b.Q.value=1.1;g.gain.value=v;q.pan.value=pan;s.connect(b).connect(g).connect(q).connect(mixer);s.start(t)}}
 const buf=await X.startRendering();let sum=0,n=0;const chans=[0,1].map(i=>buf.getChannelData(i));for(const d of chans)for(let i=0;i<d.length;i+=7){sum+=d[i]*d[i];n++}
 const k=.13/Math.max(1e-6,Math.sqrt(sum/n)),f=FADE*rate|0;for(const d of chans){for(let i=0;i<d.length;i++)d[i]*=k;for(let i=0;i<f;i++){const e=i/f,j=d.length-f+i;d[j]=d[j]*Math.sqrt(1-e)+d[i]*Math.sqrt(e)}} // Ende in den Anfang überblenden
 gain=A.createGain();gain.gain.value=0;loop=A.createBufferSource();loop.buffer=buf;loop.loop=true;loop.loopStart=FADE;loop.loopEnd=LEN;loop.connect(gain).connect(sound.out);loop.start(0,FADE)};
const bell=(A,vol,pan)=>{const f=between(520,900),s=A.createStereoPanner();s.pan.value=pan;s.connect(sound.out);const n=3+Math.random()*5|0,step=between(.13,.19);
 for(let i=0;i<n;i++){const t=A.currentTime+i*step*between(.93,1.07);for(const[r,v,len]of[[1,1,.28],[1.48,.7,.2],[2.63,.35,.1]]){const o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.value=f*r;g.gain.setValueAtTime(vol*v,t);g.gain.exponentialRampToValueAtTime(.0003,t+len);o.connect(g).connect(s);o.start(t);o.stop(t+len+.02)}}};
const shout=(A,vol,pan)=>{const f=Math.random()<.5?between(150,230):between(270,390),t=A.currentTime+.02;
 if(Math.random()<.6)for(let i=0,n=2+Math.random()*3|0;i<n;i++)voice(A,sound.out,t+i*.34,.2,f*between(.97,1.05),'o','o',vol,pan); // hopp, hopp
 else{voice(A,sound.out,t,.16,f,'a','a',vol,pan);voice(A,sound.out,t+.17,.5,f*1.2,'e','e',vol,pan)}}; // allez
const loudness=d=>{if(!crowd||crowd.off)return 0;const away=d<crowd.a?crowd.a-d:d>crowd.b?d-crowd.b:0;return Math.max(0,1-away/(d<crowd.a?170:75))**2*mix(.55,1,crowd.n/MAX)};
const cheer=(d,still)=>{const A=sound.ctx,v=still?0:loudness(d);
 if(!A||A.state!=='running'){return v}
 if(crowd&&!loop&&!making){making=true;render(A).catch(e=>console.warn('Jubel:',e.message))}
 if(gain)gain.gain.setTargetAtTime(v*.85,A.currentTime,.25);
 if(v>.05){const now=A.currentTime;if(now>bellAt){bellAt=now+between(.35,1.5);bell(A,.05*v*between(.4,1),between(-.9,.9))}if(now>shoutAt){shoutAt=now+between(.5,1.8);shout(A,.3*v*between(.4,1),between(-.8,.8))}}
 return v};

/* ================= Pro Bild ================= */
const CHANCE=[.35,.6,1]; // je länger niemand mehr da stand, desto wahrscheinlicher; spätestens am dritten Anstieg
let climbs=[],key='',done=new Set(),dry=0,last=0,checkAt=0;
const reset=()=>{clear();done.clear();dry=0;climbs=lap()<1/0?findClimbs(0,lap()):[]};
const nextClimb=d=>{ // noch nicht ausgeloster Anstieg, der weit genug vorn und außer Sicht liegt
 const L=lap(),fits=m=>m-d>330&&m-d<700;
 if(L===1/0){climbs=findClimbs(Math.max(0,d-600),d+1500);const m=climbs.find(m=>fits(m)&&![...done].some(o=>Math.abs(o-m)<500));if(m)done.add(m);return m} // freie Fahrt: Der Weg entsteht erst unterwegs
 const n=Math.floor(d/L);for(const r of open()?[0]:[n,n+1])for(const c of climbs){const m=r*L+c;if(fits(m)&&!done.has(m)){done.add(m);return m}}};
return{
 frame(d,me,still,level,id){ // Streckenmeter, Ort des Fahrers, steht das Bild still, Sparstufe, Kennung der Strecke
  near.value.copy(me);const k=id+'|'+Math.round(lap());
  if(k!==key||Math.abs(d-last)>150){key=k;reset()}last=d;
  if(crowd&&(crowd.off?crowd.p.distanceTo(me)>300:d>crowd.b+90))clear();
  if(!still&&clock.value>checkAt){checkAt=clock.value+.5;
   if(crowd)crowd.off=at(crowd.mid,p).distanceTo(crowd.p)>5; // in der freien Fahrt vorher abgebogen: Die Leute stehen jetzt an einer anderen Straße
   else{const mid=nextClimb(d);if(mid)Math.random()<CHANCE[Math.min(dry,2)]&&gather(mid,Math.round(Math.random()<.75?between(90,MAX):between(22,45)),level>2?70:level>1?110:MAX)?dry=0:dry++}}
  const close=!!crowd&&d>crowd.a-90&&d<crowd.b+50;people.castShadow=flags.castShadow=close&&level<2;
  cheer(d,still)},
 gather,get climbs(){return climbs},get crowd(){return crowd},people,flags,loudness,render,voice}};

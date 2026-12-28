/* Die Unterwasserwelt zwischen Hauptinsel und Lagune: Glastunnel, Korallenriff und Meerestiere.
   Der Meeresgrund steht in welt.js (TIEFE), die Straßen tunnel und riffbogen in werkzeug/welt/plan.mjs. Alles am Rand der Straße entsteht wie überall in der weiten Welt erst beim Näherkommen.
     self.unterwasser(api)  liefert {bau(q),frame(dt,e),k,tor}
   bau(q): Glasröhre und Riff für ein Straßenstück. frame: Tiere bewegen, liefert k, 0 über Wasser und 1 in der Tiefe. tor: Hier schneidet die Röhre die Wasserfläche, dort lässt index.html das Meer weg */
self.unterwasser=({T,S,byId,ground,rnd,strip,place,merge,tint,noise,clock,HAZE,U,deko})=>{
const road=byId.tunnel;if(!road)return null;
const PI=Math.PI,V3=T.Vector3,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const hell=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
const FARBE=new T.Color(.02,.30,.38),WEITE=230; // Farbe des Wassers bei Tag und wie weit man darin sieht

/* ================= Röhre ================= */
const glas=new T.MeshPhongMaterial({color:0x9fe4ee,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false,shininess:90,specular:0x88ccdd}),
 stahl=new T.MeshLambertMaterial({color:0xdfe9ec,side:T.DoubleSide}),licht=new T.MeshBasicMaterial({color:0x9ff2ff,side:T.DoubleSide}),beton=new T.MeshLambertMaterial({color:0xb9b4a8,side:T.DoubleSide});
const R=6.3,bogen=(r,n=14)=>Array.from({length:n+1},(_,i)=>{const a=i/n*PI;return[-Math.cos(a)*r,Math.sin(a)*r*.94-.5,i/n]});
const rippe=[[(()=>{const g=new T.TorusGeometry(R,.13,6,22,PI);g.scale(1,.94,1).translate(0,-.5,0);return g})(),stahl]];
const oben=[[(()=>{const g=new T.RingGeometry(R-.1,R+1.5,24,1,0,PI);g.scale(1,.96,1).translate(0,-.5,0);return merge([tint(g.clone().translate(0,0,.6),'#b9b4a8'),tint(g.clone().translate(0,0,-.6),'#b9b4a8'),tint(new T.CylinderGeometry(R+1.5,R+1.5,1.2,24,1,true,-PI/2,PI).rotateX(PI/2).rotateZ(PI).scale(1,.96,1).translate(0,-.5,0),'#a8a296')])})(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})]];
const drin=p=>p.y<2.6;

/* ================= Riff: wenige glatte Körper je Art, die Farbe kommt je Stück dazu ================= */
const matt=new T.MeshLambertMaterial({vertexColors:true,emissive:0x0a3038,emissiveIntensity:.5}),blatt=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x0a3038,emissiveIntensity:.5});
blatt.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float t;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float w=max(0.,transformed.y)*.09;transformed.x+=sin(t*.9+transformed.y*.45+instanceMatrix[3].x)*w;transformed.z+=cos(t*.7+transformed.y*.38+instanceMatrix[3].z)*w*.7;}\n#endif')};
const rohr=(pts,r,s=6,n=6)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V3(...p))),s,r,n),kugel=(r,x,y,z,sx=1,sy=1,sz=1,n=10)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)).scale(sx,sy,sz).translate(x,y,z);
const beule=(g,a,f)=>{const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(noise(x*f+y*f*.7+9,z*f+y*f*.6+4)-.5)*2*a;p.setXYZ(i,x+n.getX(i)*k,y+n.getY(i)*k,z+n.getZ(i)*k)}g.computeVertexNormals();return g};
const grau=k=>'#'+new T.Color(k,k,k).getHexString();
const formen=()=>{const f={};
 f.hirn=[[merge([kugel(1.5,0,.5,0,1.1,.75,1,16),kugel(.9,1.7,.2,.6,1,.8,1,12)].map(g=>tint(beule(g,.12,2.2),(x,y,z)=>grau(.55+.45*(Math.sin((noise(x*1.6,z*1.6+y)*9))>0))))),matt]];
 {const g=[];for(let i=0;i<9;i++){const a=i*2.4,r=.5+i%3*.35,h=1.5+(i*7%5)*.32,x=Math.cos(a),z=Math.sin(a);g.push(rohr([[x*.1,-.2,z*.1],[x*r*.7,h*.5,z*r*.7],[x*r*1.3,h,z*r*1.3]],.13,5,6),rohr([[x*r*.7,h*.5,z*r*.7],[x*r*1.1+z*.3,h*.8,z*r*1.1-x*.3]],.1,3,5),kugel(.14,x*r*1.3,h,z*r*1.3,1,1,1,6))}f.geweih=[[merge(g.map(q=>tint(q,(x,y)=>grau(.45+.27*Math.max(0,y))))),matt]]}
 {const g=[];for(const[a,s,x]of[[.2,1,0],[1.5,.75,.7]]){const q=new T.CircleGeometry(1.7*s,18,0,PI).rotateY(a).translate(x,.35,x*.4);g.push(tint(q,(X,y,z)=>grau(.5+.5*(Math.sin(Math.atan2(y,X*Math.cos(a)-z*Math.sin(a))*26)>-.2)))) ;g.push(tint(rohr([[x,-.4,x*.4],[x,.5,x*.4]],.12,2,6),grau(.5)))}f.faecher=[[merge(g),blatt]]}
 f.roehren=[[merge([[0,0,2.3],[.7,.2,1.7],[-.5,.5,1.9],[.1,-.7,1.3],[-.7,-.4,1]].map(([x,z,h])=>tint(new T.LatheGeometry([[.2,-.2],[.3,h*.5],[.42,h],[.36,h+.03],[.24,h-.3],[.01,h-.7]].map(p=>new T.Vector2(...p)),10).translate(x,0,z),(a,y)=>grau(y<h-.2&&y>h-.8?.35:.6+.17*y)))),matt]];
 f.tisch=[[merge([tint(rohr([[0,-.3,0],[0,.8,0]],.3,3,8),grau(.5)),tint(beule(kugel(2.1,0,1,0,1,.13,.9,18),.1,1.3),(x,y,z)=>grau(.75+.25*noise(x*4,z*4)))]),matt]];
 {const g=[];for(let i=0;i<5;i++){const a=i*2.4,h=6+(i*3%4)*1.7,q=new T.PlaneGeometry(.55,h,1,10).translate(0,h/2-.2,0),p=q.attributes.position;for(let j=0;j<p.count;j++){const y=p.getY(j);p.setX(j,p.getX(j)*(1.15-y/h)+Math.sin(y*1.1+i)*.22)}q.computeVertexNormals();g.push(tint(q.rotateY(a).translate(Math.cos(a)*.6,0,Math.sin(a)*.6),(x,y)=>hell('#5f9a3c',.6+.09*y)))}f.tang=[[merge(g),blatt]]}
 return f};
const BUNT=['#ff5f7f','#ff8a4a','#f7c33c','#c86ae8','#5f8af0','#ff9ec4','#46d0b0','#f0f0e0'];
let F=null;
const bau=q=>{const{P,right}=q,mitte=R+2.6;
 const rippen=()=>{const o=[];for(let i=1;i<q.N;i+=3)if(drin(P[i]))o.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});place(rippe,o,false,300,220);
  const t=[];for(let i=1;i<q.N;i++)if(drin(P[i])!==drin(P[i-1]))t.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});if(t.length)place(oben,t,true,1500)};
 const riff=()=>{F??=formen();const o=Object.fromEntries(Object.keys(F).map(k=>[k,[]])),fremd={saeule:[],muschel:[],steinkopf:[]};
  for(let i=4;i<q.N-4;i++){if(P[i].y>-12)continue;const p=P[i],w=right[i];for(let n=0;n<3;n++){const s=rnd()<.5?-1:1,a=rnd(),d=mitte+a*a*95,x=p.x+w.x*d*s+rnd()*4,z=p.z+w.z*d*s+rnd()*4;if(noise(x/38+3,z/38)<.36&&rnd()<.8)continue; // Riffe stehen in Gruppen, dazwischen liegt Sand
    if([road,byId.riffbogen].some(r=>r&&r.P.some((e,j)=>j%3===0&&(e.x-x)**2+(e.z-z)**2<72)))continue;
    const k=rnd(),art=k<.2?'geweih':k<.36?'hirn':k<.5?'faecher':k<.62?'roehren':k<.76?'tisch':'tang',gr=d<14?.7+rnd()*.5:.8+rnd()*1.5;o[art].push({x,y:ground(x,z)-.1,z,r:rnd()*6.3,k:gr,c:art==='tang'?['#ffffff','#d8f0a0','#a8d8a0'][rnd()*3|0]:BUNT[(noise(x/60,z/60)*5+rnd()*4|0)%8]})}
   if(i%9===0&&rnd()<.5){const s=rnd()<.5?-1:1,d=mitte+3+rnd()*30,x=p.x+w.x*d*s,z=p.z+w.z*d*s;fremd[rnd()<.75?'muschel':'saeule'].push({x,y:ground(x,z)-.2,z,r:rnd()*6.3,k:1+rnd()*.8})}}
  for(const k in o)if(o[k].length)place(F[k],o[k],false,k==='tang'?210:170,120);const t=deko?.();if(t)for(const k in fremd)if(fremd[k].length&&t.teile[k])place(t.teile[k],fremd[k],false,200,200)};
 return[()=>strip(bogen(R),glas,8,{max:420,keep:i=>drin(P[i])},q),()=>{for(const s of[-1,1])strip([[s*5.1,.05,0],[s*5.35,.3,1]],licht,8,{max:420,keep:i=>P[i].y<1},q)},rippen,riff]};

/* ================= Tiere ================= */
const O=new T.Object3D(),herde=new T.Group();herde.visible=false;S.add(herde);
const fischForm=()=>{const g=new T.SphereGeometry(1,10,7).scale(.16,.3,.62),s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute([0,0,-.52,0,.36,-1,0,-.3,-.98,0,.2,.1,0,.55,-.25,0,.25,-.35],3));s.computeVertexNormals();
 const q=merge([tint(g,(x,y,z)=>Math.abs(z-.12)<.1?'#ffffff':y>.12?grau(.72):grau(.95)),tint(new T.BufferGeometry().copy(s),grau(.8))]);return q};
const fische=[];
const leben=()=>{const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x113a44,emissiveIntensity:.6}),g=fischForm();
 [['#ff9a2c',34,.62],['#ffd83c',40,.45],['#4a8cff',46,.5],['#e8f4ff',60,.36]].forEach(([c,n,k],i)=>{const m=new T.InstancedMesh(g,mat,n);for(let j=0;j<n;j++)m.setColorAt(j,new T.Color(c).multiplyScalar(.85+rnd()*.3));m.frustumCulled=false;herde.add(m);
  fische.push({m,k,mitte:new V3(1e6,0,0),ph:i*2,w:Array.from({length:n},()=>[rnd()*6.3,3+rnd()*7,(rnd()-.5)*5,.8+rnd()*.4,.8+rnd()*.5])})});
 // Wal, Rochen und Quallen
 const wal=new T.Group(),haut=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x0c2c38,emissiveIntensity:.6}),W=new T.LatheGeometry([[.01,9.6],[1.1,9],[2,7],[2.35,4],[2.2,0],[1.5,-4],[.75,-7.5],[.3,-9.5]].map(p=>new T.Vector2(...p)),18).rotateX(PI/2).scale(1.05,.92,1),
  flosse=(a,b,c)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...b],3));q.computeVertexNormals();return q};
 wal.add(new T.Mesh(merge([tint(W,(x,y,z)=>y<-.7?(Math.sin(x*9)>.2?'#c8d8de':'#a8bcc6'):hell('#3f5f78',.85+.3*noise(x*2,z))),...[-1,1].map(s=>tint(flosse([s*1.9,-.8,4.2],[s*5.6,-2.2,1.6],[s*1.9,-.9,2.2]),'#36536a')),tint(kugel(.14,1.72,.1,7,1,1,1,8),'#101418'),tint(kugel(.14,-1.72,.1,7,1,1,1,8),'#101418')]),haut));
 const fluke=new T.Mesh(merge([-1,1].map(s=>tint(flosse([0,0,.6],[s*3.6,.1,-2.4],[0,0,-1]),'#36536a'))),haut);fluke.position.z=-9.2;wal.add(fluke);wal.fluke=fluke;herde.add(wal);
 const rochen=[0,1,2].map(()=>{const r=new T.Group();r.add(new T.Mesh(tint(new T.SphereGeometry(1,14,8).scale(.8,.22,1.2),(x,y)=>y>0?'#2f4658':'#dfe8ea'),haut));r.fl=[-1,1].map(s=>{const m=new T.Mesh(merge([tint(flosse([0,0,1],[s*2.8,0,-.3],[0,0,-1]),'#2f4658')]),haut);m.position.x=s*.4;r.add(m);return m});r.add(new T.Mesh(tint(rohr([[0,0,-1],[0,.05,-2.2],[0,0,-3.4]],.05,4,5),'#2f4658'),haut));herde.add(r);return r});
 const qm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}),qg=merge([tint(new T.SphereGeometry(1,14,7,0,2*PI,0,PI*.55),(x,y)=>y>.6?'#ffd0f4':'#c88af0'),...[0,1,2,3,4,5].map(i=>tint(rohr([[Math.cos(i)*.55,.1,Math.sin(i)*.55],[Math.cos(i)*.5,-1.2,Math.sin(i)*.5+.15],[Math.cos(i)*.62,-2.6,Math.sin(i)*.62]],.045,5,4),'#f0b8ff'))]),quallen=new T.InstancedMesh(qg,qm,16);quallen.frustumCulled=false;herde.add(quallen);
 const qs=Array.from({length:16},()=>[(rnd()-.5)*70,rnd()*13+5,(rnd()-.5)*70,rnd()*6,.6+rnd()*.9]);
 /* Wasserfläche von unten: helle Wellen, die im Dunst verschwinden */
 const flaeche=new T.Mesh(new T.CircleGeometry(240,40).rotateX(PI/2),new T.ShaderMaterial({uniforms:{t:clock,c:{value:HAZE},day:U.day},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec3 w;uniform float t;uniform vec3 c,day;void main(){vec2 p=w.xz*.16;float a=0.;for(int i=0;i<4;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.5+f*1.7),cos(p.x*1.2-t*.4+f*2.1))*.55;a+=1./abs(sin(p.x+p.y*.7+f)*7.+.6);}a=clamp(a*.42,0.,1.6);float d=length(w-cameraPosition),k=exp(-d*.013);gl_FragColor=vec4(mix(c,(vec3(.10,.50,.56)+vec3(.55,.75,.7)*a*a)*day,k),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 flaeche.position.y=-.35;flaeche.frustumCulled=false;herde.add(flaeche);
 return{wal,rochen,quallen,qs,flaeche}};
let L=null;const api={bau,k:0,farbe:new T.Color(),WEITE,tor:Array.from({length:3},()=>new T.Vector3(1e6,0,1e6))};
/* Wo die Röhre durch die Wasserfläche stößt, je Ende drei Punkte auf ihrer Achse */
const tore=[1,-1].map(d=>{const i=d>0?road.P.findIndex(p=>p.y<.6):road.P.length-1-[...road.P].reverse().findIndex(p=>p.y<.6);let j=i;while(road.P[j].y>-7.5)j+=d;return[road.P[i-d*2],road.P[i+j>>1],road.P[j]]});
const _m=new V3();let nah=1e9;
api.frame=(dt,e)=>{let b=tore[0];if((tore[1][1].x-e.x)**2+(tore[1][1].z-e.z)**2<(b[1].x-e.x)**2+(b[1].z-e.z)**2)b=tore[1];b.forEach((p,i)=>api.tor[i].copy(p));
 const k=api.k=e.y<0?smooth(-e.y,.3,5):0;if(!k){herde.visible=false;return 0}
 L??=leben();herde.visible=true;const t=clock.value,d=U.day.value;api.farbe.setRGB(FARBE.r*d.r,FARBE.g*d.g,FARBE.b*d.b).multiplyScalar(mix(1.5,1,smooth(-e.y,4,26)));
 L.flaeche.position.x=e.x;L.flaeche.position.z=e.z;
 // Schwärme kreisen neben der Röhre und ziehen nach, wenn der Fahrer weiter ist
 let i0=0;nah=1e9;for(const r of[road,byId.riffbogen])if(r)for(let i=0;i<r.N;i+=12){const q=(r.P[i].x-e.x)**2+(r.P[i].z-e.z)**2;if(q<nah){nah=q;i0=[r,i]}}
 fische.forEach((f,n)=>{if(f.mitte.distanceTo(e)>120){const[r,i]=i0,v=clamp(i+(fische.weg||1)*(14+n*5),0,r.N-1),p=r.P[v],w=r.right[v],s=n%2?1:-1;f.mitte.set(p.x+w.x*s*(15+n*2),p.y+4+n*1.4,p.z+w.z*s*(15+n*2))}
  f.w.forEach(([a,r,h,v,g],j)=>{const u=a+t*v*.42*(n%2?1:-1)+f.ph,q=r+Math.sin(t*.5+a*3)*1.2,dir=n%2?1:-1;O.position.set(f.mitte.x+Math.cos(u)*q,f.mitte.y+h*.55+Math.sin(t*.8+a)*.5,f.mitte.z+Math.sin(u)*q);O.rotation.set(0,Math.atan2(-Math.sin(u)*dir,Math.cos(u)*dir)+Math.sin(t*9+a*5)*.16,0);O.scale.setScalar(f.k*g);O.updateMatrix();f.m.setMatrixAt(j,O.matrix)});f.m.instanceMatrix.needsUpdate=true});
 if(api.vor!==undefined){const g=(i0[1]-api.vor)||0;if(g)fische.weg=Math.sign(g)}api.vor=i0[1];
 const a=t*.035;L.wal.position.set(-6000+Math.cos(a)*170,-13+Math.sin(t*.11)*2.5,900+Math.sin(a)*620);L.wal.rotation.set(Math.sin(t*.55)*.06,Math.atan2(-Math.sin(a)*170,Math.cos(a)*620),0);L.wal.fluke.rotation.x=Math.sin(t*.9)*.35;
 if(L.wal.position.distanceTo(e)>330){const[r,i]=i0,p=r.P[clamp(i+30*(fische.weg||1),0,r.N-1)],b=t*.06;L.wal.position.set(p.x+Math.cos(b)*60,-11+Math.sin(t*.11)*2,p.z+Math.sin(b)*60);L.wal.rotation.y=Math.atan2(-Math.sin(b),Math.cos(b))}
 L.rochen.forEach((r,n)=>{const b=t*.12+n*2.1,q=18+n*7;r.position.set(fische[n].mitte.x+Math.cos(b)*q,-14-n*2.5+Math.sin(t*.3+n)*1.5,fische[n].mitte.z+Math.sin(b)*q);r.rotation.set(0,Math.atan2(-Math.sin(b),Math.cos(b)),.15);r.fl.forEach((m,s)=>m.rotation.z=Math.sin(t*1.7+n)*.45*(s?1:-1))});
 const c=fische[3].mitte;L.qs.forEach(([x,y,z,ph,g],j)=>{const u=Math.sin(t*1.3+ph);O.position.set(c.x+x,c.y+y*.8+Math.sin(t*.25+ph)*1.5,c.z+z);O.rotation.set(.1*u,ph,0);O.scale.set(g*(1+.13*u),g*(1-.13*u),g*(1+.13*u));O.updateMatrix();L.quallen.setMatrixAt(j,O.matrix)});L.quallen.instanceMatrix.needsUpdate=true;
 return k};
return api};

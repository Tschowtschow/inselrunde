/* Backt die Tierformen aus formen.mjs und arten.mjs, je Art in eine Datei ../../tiere/<art>.js, und trägt deren Fassung in ../../tiere.js ein.
     npm install && node backen.mjs            alle Arten
     node backen.mjs kuh,schaf                 nur diese, die übrigen Dateien bleiben
   Je Variante: Abstandsfunktion, daraus ein feines Netz, dann vereinfacht auf TRI Dreiecke (nah) und FERN Dreiecke (aus denselben Punkten).
   Die App liest die Dateien mit tiere.js, das Format steht dort bei `lies`. */
import{MeshoptSimplifier as MS,MeshoptEncoder as ME}from'meshoptimizer';import*as T from'three';import fs from'fs';import{createHash}from'crypto';import os from'os';import{Worker,isMainThread,workerData,parentPort}from'worker_threads';
import{cl,mix,ss,hex,field,tagAt,dist,nets}from'./sdf.mjs';import{V,quad}from'./formen.mjs';
const TRI=2900,FERN=650,OUT=new URL('../../tiere/',import.meta.url),LADER=new URL('../../tiere.js',import.meta.url);
const HEAD=['head','nose','ear'],UP=['neck','mane','beard',...HEAD],LEG=['leg','hoof'];

const bake=async q=>{const o=q.o||q,K=q.o?quad(o):q,ps=K.ps,f=field(ps,q.wool),lo=[9,9,9],hi=[-9,-9,-9],h=q.h;
 for(const p of ps)for(const[c,r]of[[p.a,p.ra],[p.b,p.rb]])for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],c[i]-r*1.1-h*3);hi[i]=Math.max(hi[i],c[i]+r*1.1+h*3)}if(q.wool)for(let i=0;i<3;i++){lo[i]-=.06;hi[i]+=.06}for(let i=0;i<3;i++){lo[i]-=o.ch*.25;hi[i]+=o.ch*.25}
 const{v,ix}=nets(f,lo,hi,h),e=h*.08,gr=(x,y,z)=>{const g=[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)],l=Math.hypot(...g)||1;return g.map(a=>a/l)},pos=new Float32Array(v),n=pos.length/3,nor=new Float32Array(pos.length),at=new Float32Array(n*7);
 for(let i=0;i<pos.length;i+=3){for(let k=0;k<2;k++){const d=f(pos[i],pos[i+1],pos[i+2]),g=gr(pos[i],pos[i+1],pos[i+2]);for(let a=0;a<3;a++)pos[i+a]-=g[a]*cl(d,-h*.4,h*.4)*.9}nor.set(gr(pos[i],pos[i+1],pos[i+2]),i)}
 // Farben: Mittel über die Umgebung, dunkler in Falten
 const D=[[0,0,0]];for(let a=0;a<3;a++)for(const s of[-1,1]){const d=[0,0,0];d[a]=s*h*.9;D.push(d)}
 for(let i=0;i<n;i++){const p=pos.subarray(i*3,i*3+3),N=nor.subarray(i*3,i*3+3),c=new Float32Array(7);for(const d of D){const x=p[0]+d[0],y=p[1]+d[1],z=p[2]+d[2],[A,B,m]=q.coat(x,y,z,tagAt(ps,x,y,z).tag);for(let a=0;a<3;a++){c[a]+=A[a]/7;c[a+3]+=B[a]/7}c[6]+=cl(m,-1,1)/7}
  const r=o.ch*.35,ao=.62+.38*cl(f(p[0]+N[0]*r,p[1]+N[1]*r,p[2]+N[2]*r)/r,0,1);for(let a=0;a<6;a++)c[a]*=ao;at.set(c,i*7)}
 const slim=(I,P,A,t,err)=>MS.simplifyWithAttributes(I,P,3,A,7,[.35,.35,.35,.2,.2,.2,.5],null,t*3,err,[])[0];
 // Gelenke. leg: y Drehpunkt, z vorn und hinten, von hi bis lo wächst das Gewicht, kn Knie
 const s=o.hd?o.hd.s:K.s,m=o.hd?o.hd.m:K.m,H=o.H,z1=o.L/2,pv=K.pv||[0,H-o.ch*.72,z1*.68],leg=K.leg||{y:H*.66,z:[z1*.6,-z1*.7],hi:H*.7,lo:H*.5,kn:H*.3},two=leg.z.length<2,X=leg.x||0,ns=[0,s[1]-pv[1],s[2]-pv[2]],nl=ns[1]**2+ns[2]**2,tail=ps.filter(p=>p.tag==='tail'),zt=tail[0]?.a[2],lt=tail.length?Math.max(...tail.map(p=>Math.hypot(p.b[1]-tail[0].a[1],p.b[2]-zt))):1;
 const skin=(x,y,z,rigid)=>{if(rigid)return[1,15];const t=((y-pv[1])*ns[1]+(z-pv[2])*ns[2])/nl,tag=tagAt(ps,x,y,z).tag; // Paar 0 Rumpf-Hals, 1 Hals-Kopf, 2-5 Rumpf-Bein, 6-9 Bein-Knie, 10 Rumpf-Schwanz
  if(tag==='tail')return[10,Math.round(15*ss(0,.5,Math.hypot(y-tail[0].a[1],z-zt)/lt))];
  if(HEAD.includes(tag))return[1,15];
  if(UP.includes(tag)&&t>.45)return[1,Math.round(15*ss(.62,1.02,t))];
  let dl=1e9,d=1e9;for(const p of ps){const e=dist(p,x,y,z);d=Math.min(d,e);if(LEG.includes(p.tag))dl=Math.min(dl,e)}
  const w=(X?ss(X*.7,X*1.4,Math.abs(x)):ss(leg.hi,leg.lo,y))*(1-ss(0,o.ch*.22,dl-d)),i=(two?0:z<(leg.z[0]+leg.z[1])/2?2:0)+(x<0?0:1);
  if(w>.02){if(X)return w>.99?[6+i,15]:[2+i,Math.round(w*15)];const k=ss(leg.kn*1.12,leg.kn*.88,y);return k>.02?[6+i,Math.round(k*15)]:[2+i,Math.round(w*15)]}
  return z>pv[2]-o.ch*.6?[0,Math.round(15*ss(-.12,.45,t))]:[0,0]};
 // Fressen: Hals senken, bis das Maul am Boden ist. Der Kopf dreht ein Stück zurück, reicht der Hals nicht, sinkt die Schulter
 const rest=Math.atan2(s[1]-m[1],m[2]-s[2]),aim=two?1.45:1.25,mouth=(w,k)=>{const r=(a,y,z)=>[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)],q=r(w,ns[1],ns[2]),p=r(w-k,m[1]-s[1],m[2]-s[2]);return pv[1]+q[0]+p[0]};
 let th=0,back=0,low=9,best=0;for(let w=.1;w<2.3;w+=.02){const k=Math.max(0,w-(aim-rest)),y=mouth(w,k);if(y<low){low=y;best=w;back=k}if(y<(o.hd?.rm||.02)*1.05)break}th=best;const sink=Math.max(0,low-(o.hd?.rm||.02)*1.05);
 // Anbauten: Augen, Hörner, Nase
 const ex=[],put=(g,c,far=0)=>ex.push([g,hex(c),far]),ball=(x,y,z,a,b,c,t,n=7,far=0)=>put(new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(a,b,c).translate(x,y,z),t,far);let E;
 {const[,y,z]=K.eyeAt||K.ey;let x=.4;while(x>0&&f(x,y,z)>0)x-=.0004;E=[x-q.eye*.42,y,z,q.eye]}
 let tip=q.tip;if(q.nos&&!tip){const c=K.on(1,K.rm*.35),d=K.d;let t=0;while(t<.3&&f(c[0],c[1]+d[1]*t,c[2]+d[2]*t)<0)t+=.001;tip=[0,c[1]+d[1]*t,c[2]+d[2]*t]}
 const tube=(l,sg)=>{const c=new T.CatmullRomCurve3(l.map(p=>new T.Vector3(sg*p[0],s[1]+p[1],s[2]+p[2]))),N=l.length*2,R=6,g=new T.TubeGeometry(c,N,1,R),P=g.attributes.position,v=new T.Vector3();for(let i=0;i<P.count;i++){const u=Math.floor(i/(R+1))/N;c.getPointAt(u,v);const k=u*(l.length-1),a=Math.min(l.length-2,k|0),r=mix(l[a][3],l[a+1][3],k-a)*(q.ring&&Math.floor(i/(R+1))%2?.86:1);P.setXYZ(i,v.x+(P.getX(i)-v.x)*r,v.y+(P.getY(i)-v.y)*r,v.z+(P.getZ(i)-v.z)*r)}return g};
 for(const g of[-1,1]){if(q.eyec)ball(g*(E[0]-E[3]*.08),E[1],E[2],E[3]*.75,E[3]*1.12,E[3]*1.25,q.eyec);ball(g*(E[0]+(q.eyec?E[3]*.12:0)),E[1],E[2],E[3]*.75,E[3]*(q.eyec?.72:.95),E[3]*(q.eyec?.72:1.1),'#120c09');ball(g*(E[0]+E[3]*.6),E[1]+E[3]*.4,E[2]+E[3]*.35,E[3]*.24,E[3]*.24,E[3]*.24,'#ffffff',4);
  if(q.horn)for(const l of q.horn.l)put(tube(l,g),q.horn.c,1);if(q.nos&&!q.nos[2])ball(g*K.rm*.42,tip[1],tip[2]-q.nos[1]*.35,q.nos[1]*.8,q.nos[1],q.nos[1]*.7,'#2a1c18',5)}
 if(q.nos?.[2])ball(0,tip[1],tip[2]-q.nos[1]*.25,q.nos[1]*1.15,q.nos[1]*.85,q.nos[1]*.7,q.nos[0]);
 // Alles in ein Netz
 const si=slim(new Uint32Array(ix),pos,at,q.dicht||(q.tri&&q.tri<3000?Math.min(q.tri,TRI):TRI),.03),P=[],Nn=[],At=[],Sk=[],I=[],map=new Map();
 for(const i of si){if(!map.has(i)){map.set(i,map.size);const p=pos.subarray(i*3,i*3+3);P.push(...p);Nn.push(...nor.subarray(i*3,i*3+3));At.push(...at.subarray(i*7,i*7+7));Sk.push(...skin(...p))}I.push(map.get(i))}
 const F=[...slim(new Uint32Array(I),new Float32Array(P),new Float32Array(At),FERN,.2)];
 for(const[g,c,far]of ex){const b=P.length/3,p=g.attributes.position,w=new Map(),id=[],J=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(a=>a.toFixed(4)).join();if(!w.has(k)){w.set(k,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(0,0,0);At.push(...c,...c,-1);Sk.push(...skin(0,0,0,1))}id.push(w.get(k))}
  for(let i=0;i<g.index.count;i+=3){const t=[0,1,2].map(a=>id[g.index.getX(i+a)]);if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])J.push(...t)}
  for(let i=0;i<J.length;i+=3){const[a,b,c]=[J[i],J[i+1],J[i+2]].map(j=>new T.Vector3(...P.slice(j*3,j*3+3))),u=b.sub(a).cross(c.sub(a));for(let k=0;k<3;k++){Nn[J[i+k]*3]+=u.x*1e4;Nn[J[i+k]*3+1]+=u.y*1e4;Nn[J[i+k]*3+2]+=u.z*1e4}}
  I.push(...J);if(far)F.push(...MS.simplify(new Uint32Array(J),new Float32Array(P),3,Math.floor(J.length/9)*3,1,[])[0])}
 // Reihenfolge fürs Grafikgerät und fürs Packen
 const N=P.length/3,perm=(()=>{const x=new Uint32Array(I),[r]=ME.reorderMesh(x,true,true);return{x,r}})(),inv=new Uint32Array(N);let used=0;perm.r.forEach((t,i)=>{if(t!==0xffffffff){inv[t]=i;used++}});
 const LO=[0,1,2].map(a=>P.reduce((m,v,i)=>i%3===a?Math.min(m,v):m,9)),HI=[0,1,2].map(a=>P.reduce((m,v,i)=>i%3===a?Math.max(m,v):m,-9)),span=Math.max(...HI.map((a,i)=>a-LO[i]));
 const ch=c=>String.fromCharCode(c+35>=92?c+36:c+35),st=()=>[],S={p0:st(),p1:st(),o:st(),c:st(),b:st(),w:st()};let lp=[0,0,0],lc=Array(7).fill(0),lw=0;
 for(let j=0;j<used;j++){const i=inv[j];for(let a=0;a<3;a++){const u=Math.round((P[i*3+a]-LO[a])/span*4095),d=(u-lp[a]+6144)%4096-2048,z=(d<0?-d*2-1:d*2)&4095;lp[a]=u;S.p0.push(ch(z>>6));S.p1.push(ch(z&63))}
  let[x,y,z]=Nn.slice(i*3,i*3+3);const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;z/=l;if(z<0)[x,y]=[(1-Math.abs(y))*(x<0?-1:1),(1-Math.abs(x))*(y<0?-1:1)];S.o.push(ch(Math.round((x+1)*45)),ch(Math.round((y+1)*45)));
  for(let a=0;a<7;a++){const v=At[i*7+a],u=a<6?Math.round(Math.sqrt(cl(v,0,1))*63):Math.round((cl(v,-1,1)+1)*31.5),d=(u-lc[a]+96)%64-32;lc[a]=u;S.c.push(ch(d<0?-d*2-1:d*2))}
  S.b.push(ch(Sk[i*2]));S.w.push(ch(Sk[i*2+1]))}
 const pack=I=>{let hw=0,s='';for(const i of I){const v=hw-i;if(v<0)throw'Reihenfolge '+v;if(!v)hw++;s+=v<60?ch(v):ch(60+Math.floor((v-60)/91))+ch((v-60)%91);if(v>=60+31*91)throw'zu viele Punkte'}return s},abs=I=>{let l=0,s='';for(const i of I){const d=i-l,z=d<0?-d*2-1:d*2;l=i;s+=z<60?ch(z):ch(60+Math.floor((z-60)/91/16))+ch(Math.floor((z-60)/91)%16)+ch((z-60)%91)}return s};
 const R=(a,k=4)=>a.map(x=>+x.toFixed(k)),mid=K.eyeAt?null:R([H-o.ch*.98-(o.sag||0),Math.max(o.ch,o.be)*(o.w||.8),Math.max(o.ch,o.be)]);
 return{n:used,lo:R(LO),k:+(span/4095).toFixed(7),i:pack(perm.x),f:abs(F.map(i=>perm.r[i])),...Object.fromEntries(Object.entries(S).map(([k,a])=>[k,a.join('')])),
  hals:R(pv),kopf:R(s),bein:[+leg.y.toFixed(4),...R(leg.z)],knie:+(leg.kn||0).toFixed(4),x:+(X||o.ch*(o.w||.8)*.5).toFixed(4),seit:X?1:0,schwanz:tail.length?R(tail[0].a):null,fress:R([th,back,sink],3),auge:R(E),rumpf:mid,tri:[I.length/3,F.length/3]}};

if(isMainThread){const only=process.argv[2]?.split(','),jobs=Object.keys(V).filter(k=>!only||only.includes(k)).flatMap(k=>V[k].map((_,i)=>[k,i])),out={},t0=Date.now();let bad=0;
 await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,os.cpus().length-1))},()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:1}),next=()=>{const j=jobs.shift();if(j)w.postMessage(j);else{w.terminate();ok()}};w.on('message',([k,i,d,ms,err])=>{if(err){bad++;console.log(k,i,'FEHLER',err)}else{(out[k]??=[])[i]=d;console.log(k,i,'Dreiecke',...d.tri,'Punkte',d.n,'Fressen',...d.fress,ms+' ms')}next()});w.on('error',no);next()})));
 if(bad)process.exit(1);fs.mkdirSync(OUT,{recursive:true});let mb=0;
 for(const k in V)if(out[k]){const t='/* Von werkzeug/tiere/backen.mjs erzeugt, nicht von Hand ändern */\n(self.TIERFORMEN??={}).'+k+'='+JSON.stringify(out[k])+';\n';fs.writeFileSync(new URL(k+'.js',OUT),t);mb+=t.length/1e6}
 const h=createHash('sha256');for(const n of fs.readdirSync(OUT).sort())h.update(fs.readFileSync(new URL(n,OUT)));
 fs.writeFileSync(LADER,fs.readFileSync(LADER,'utf8').replace(/FV='[^']*'/,"FV='"+h.digest('hex').slice(0,8)+"'"));
 console.log(Object.keys(out).length,'Arten,',mb.toFixed(2),'MB,',((Date.now()-t0)/1000).toFixed(0),'s')}
else{await MS.ready;await ME.ready;MS.useExperimentalFeatures=true;parentPort.on('message',async([k,i])=>{const t=Date.now();try{parentPort.postMessage([k,i,await bake(V[k][i]),Date.now()-t])}catch(e){parentPort.postMessage([k,i,null,0,String(e?.stack||e)])}})}

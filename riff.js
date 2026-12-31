/* Pflanzen und Korallen der Unterwasserwelt. Die Formen entstehen beim ersten Bedarf, jede in einer feinen und einer einfachen Fassung für die Ferne.
   Zwei Materialien reichen für alles: stein für Festes, weich für alles, was sich in der Strömung wiegt. Welche Zeichnung ein Teil trägt, steht je Punkt in uv.x (ART), uv.y sagt, wie hell die Spitze ist.
     self.riff(api)  liefert {FORMEN,FARBEN,SICHT,bauen(art),garten(q,von,bis,mitte,frei,thema)}
   bauen: Teile für place
   garten: Fundstellen für ein Stück Riff, {art:[{x,y,z,r,k,c}]} */
self.riff=({T,noise,clock,ground,rnd})=>{
const PI=Math.PI,{netz,kurve,mix,clamp}=self.meerform(T),V3=T.Vector3;
const ART={fels:1,hirn:2,geweih:3,schwamm:4,teller:5,stern:6,mauer:7,holz:8,glut:9,tang:1,gras:2,anemone:3,faecher:10};
/* Anbauten auf Bänken und Bogen: die sparsame Fassung reicht, sie sind klein im Bild */
const sparsam=f=>{const war=grob;grob=true;try{return f()}finally{grob=war}};
/* Netz, das sich zu jedem Punkt Art und Spitze merkt. f liefert [x,y,z,Helligkeit,Spitze] */
let grob=false; // baut gerade die einfache Fassung mit halb so feinen Gittern
const form=()=>{const g=netz(),uv=[];let art=0;return{art(a){art=a;return this},gitter(n,m,f,zu){if(grob){n=Math.ceil(n/2);m=zu&&m<7?3:Math.ceil(m/2)}g.gitter(n,m,(u,v)=>{const[x,y,z,h,s=0,a=art]=f(u,v);uv.push(a,s);return[x,y,z,[h,h,h]]},zu);return this},
 /* fertige Form (samt uv) verschoben, um k vergrößert und um w gedreht dazusetzen */
 dazu(q,x,y,z,k,w){const P=q.attributes.position,F=q.attributes.color,U=q.attributes.uv,o=g.p.length/3,c=Math.cos(w),s=Math.sin(w);for(let i=0;i<P.count;i++){const X=P.getX(i)*k,Z=P.getZ(i)*k;g.punkt(x+X*c+Z*s,y+P.getY(i)*k,z-X*s+Z*c,[F.getX(i),F.getY(i),F.getZ(i)]);uv.push(U.getX(i),U.getY(i))}for(const i of q.index.array)g.ix.push(o+i);q.dispose();return this},
 fertig(){const q=g.fertig();q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return q}}};
/* Schlauch entlang von Punkten [x,y,z,Radius] */
const _a=new V3(),_b=new V3(),_d=new V3();
const schlauch=(g,l,m,hell,spitze,rund=0)=>{const n=l.length-1,ring=l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(n,i+1)];_d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();_a.set(1,0,.01);if(Math.abs(_d.x)>.9)_a.set(0,0,1);_b.crossVectors(_d,_a).normalize();_a.crossVectors(_b,_d);return[_a.clone(),_b.clone()]});
 g.gitter(n+(rund?1:0),m,(u,v)=>{const i=Math.min(n,Math.round(u*(n+(rund?1:0)))),ende=rund&&u===1,p=l[i],[A,B]=ring[i],w=v*2*PI,c=ende?0:Math.cos(w)*p[3],s=ende?0:Math.sin(w)*p[3],h=ende?p[3]*rund:0,q=l[Math.max(0,i-1)],L=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])||1;
  return[p[0]+A.x*c+B.x*s+(p[0]-q[0])/L*h,p[1]+A.y*c+B.y*s+(p[1]-q[1])/L*h,p[2]+A.z*c+B.z*s+(p[2]-q[2])/L*h,hell(i/n),spitze(i/n)]},true)};
const zufall=s=>()=>(s=(s*16807)%2147483647)/2147483647; // eigene Reihe je Form, damit sie immer gleich aussieht

/* ================= Haut ================= */
const LICHT='vec2 lq=vW*.55;lq+=vec2(sin(lq.y*1.7+t*.8),cos(lq.x*1.5-t*.6));lq+=vec2(sin(lq.y*2.1-t*.5),cos(lq.x*1.9+t*.7))*.5;float li=pow(1.-abs(sin(lq.x+lq.y*.6)),6.)*vO_;';
const haut=(name,wiegen,bild,o={})=>{const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x0a3038,emissiveIntensity:.45});m.customProgramCacheKey=()=>'riff-'+name;m.onBeforeCompile=s=>{s.uniforms.t=clock;if(o.bild)s.uniforms.netzbild={value:o.bild};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;varying vec2 vA,vW;varying float vO_,vHell;').replace('#include <begin_vertex>',`#include <begin_vertex>
vHell=color.r;vO=position;vA=uv;vW=position.xz;vO_=0.;
#ifdef USE_INSTANCING
{vec2 wo=instanceMatrix[3].xz;vW=(instanceMatrix*vec4(position,1.)).xz;vO_=max(0.,normalize(mat3(instanceMatrix)*normal).y);${wiegen}}
#endif`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;varying vec2 vA,vW;varying float vO_,vHell;'+(o.bild?'uniform sampler2D netzbild;':'')+`
float fleck(vec3 p){return sin(p.x+1.7*sin(p.z*.7+p.y))*sin(p.y*1.1+1.3*sin(p.x*.8))*sin(p.z*1.2+1.5*sin(p.y*.9));}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
float hoehe=0.,scharf=0.;{vec3 p=vO,c=diffuseColor.rgb;float px=length(fwidth(p)),a=floor(vA.x+.5),sp=clamp(vA.y,0.,1.);${bild}
c=mix(c,c*.35+vec3(.62,.6,.56),sp);${LICHT}c+=c*li*1.1;diffuseColor.rgb=c;}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(scharf>0.){vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);det*=float(gl_FrontFacing)*2.-1.;vec3 gr=sign(det)*(dFdx(hoehe)*r1+dFdy(hoehe)*r2);normal=normalize(abs(det)*normal+gr*scharf);}${o.licht||''}`)};return m};
/* Rillen und Poren werden mit der Entfernung flacher, sonst flimmern sie. px: Größe eines Bildpunkts am Teil */
const stein=haut('stein','',`
if(a==2.){vec3 q=p*15.;q+=1.5*sin(q.yzx*.55+vec3(.3,1.7,2.9));q+=.9*sin(q.zxy*.9+vec3(1.,.2,2.));float w=sin(q.x+q.y*.6-q.z*.8),k=1.-smoothstep(.015,.055,px);hoehe=smoothstep(-.55,.35,w)*.03;scharf=k;c*=mix(.85,.42+.72*smoothstep(-.5,.3,w),k);}
else if(a==3.){float w=sin(p.x*48.)*sin(p.y*42.+p.x*9.)*sin(p.z*48.),k=1.-smoothstep(.008,.03,px);hoehe=w*.012;scharf=k;c*=1.+.35*w*k;c*=.9+.12*sin(p.y*9.);}
else if(a==4.){float w=sin(atan(p.z,p.x)*9.+p.y*2.)*.5+sin(p.y*11.+sin(p.x*9.))*.5,z=smoothstep(.55,.9,fleck(p*15.)),k=1.-smoothstep(.015,.05,px);hoehe=(w*.02-z*.03);scharf=k;c*=1.+(.16*w-.5*z)*k;}
else if(a==5.){float r=atan(p.z,p.x),w=sin(r*46.+sin(length(p.xz)*7.)*1.5),z=sin(p.x*30.)*sin(p.z*30.),k=1.-smoothstep(.01,.04,px);hoehe=(w*.6+z*.5)*.012;scharf=k;c*=1.+(.13*w+.16*z)*k;c*=.93+.1*sin(length(p.xz)*14.);}
else if(a==6.){float w=smoothstep(.35,.7,sin(p.x*40.)*sin(p.z*40.)),k=1.-smoothstep(.01,.04,px);hoehe=w*.02;scharf=k;c=mix(c,vec3(.95,.8,.55),w*k*.7);}
else if(a==7.){float w=fleck(p*2.3+1.),v=fleck(p*9.),k=1.-smoothstep(.03,.1,px);hoehe=v*.03;scharf=k;c*=1.+.14*v*k;c=mix(c,vec3(.17,.24,.13)*(1.+.3*v),smoothstep(.1,.45,w)*.6);}
else if(a==8.){float w=sin(p.y*34.+sin(p.x*3.+p.z*2.)*1.5)*sin(p.x*5.+p.z*5.),k=1.-smoothstep(.015,.05,px);hoehe=w*.012;scharf=k;c*=1.+.22*w*k;c=mix(c,vec3(.15,.2,.12),smoothstep(.2,.5,fleck(p*2.6))*.6);}
else if(a==9.){totalEmissiveRadiance+=c*(1.1+.35*sin(t*1.3+p.y*3.+vW.x));sp=0.;}
else{float w=fleck(p*3.1+2.),v=fleck(p*7.3),k=1.-smoothstep(.03,.1,px);hoehe=(v*.05+fleck(p*19.)*.02);scharf=k;vec3 b=vec3(.27,.245,.2);b=mix(b,vec3(.36,.17,.22),smoothstep(.22,.5,w)*.75);b=mix(b,vec3(.34,.29,.13),smoothstep(.22,.5,-w)*.7);b=mix(b,vec3(.15,.2,.11),smoothstep(.15,.5,v)*.6);c=b*vHell*(1.+.3*v*k);} // nur die Helligkeit der Form: Riffbänke sind eingefärbt, ihr Fels bleibt Fels`);
const netzbild=()=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),z=zufall(77);x.fillStyle='#000';x.fillRect(0,0,N,N);x.strokeStyle='#fff';x.lineCap='round';
 const ast=(a,b,w,l,d,n)=>{const e=a+Math.cos(w)*l,f=b-Math.sin(w)*l,r=Math.hypot(e-N/2,(f-N)*.98);if(r>N*.49||f>N-4)return;x.lineWidth=d;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo((a+e)/2+(z()-.5)*l*.3,(b+f)/2+(z()-.5)*l*.3,e,f);x.stroke();if(!n)return;
  const s=.2+z()*.2;ast(e,f,w+s,l*.87,Math.max(2.4,d*.74),n-1);ast(e,f,w-s*1.05,l*.87,Math.max(2.4,d*.74),n-1)};
 for(const w of[.45,.85,1.2,1.57,1.95,2.3,2.7])ast(N/2,N-2,w,38,10,8);
 x.lineWidth=1.3;x.strokeStyle='#ddd';for(let r=34;r<122;r+=8)for(let w=.12;w<3;w+=6/r){const k=r+(z()-.5)*5;if(z()<.75){x.beginPath();x.moveTo(N/2+Math.cos(w)*k,N-Math.sin(w)*k);x.lineTo(N/2+Math.cos(w+5/r)*(k+(z()-.5)*5),N-Math.sin(w+5/r)*(k+(z()-.5)*5));x.stroke()}}
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
let W=null;const weich=()=>W??=haut('weich',`float h=max(0.,transformed.y),ar=floor(uv.x+.5),w=ar==1.?h*.085:ar==2.?h*h*.16:ar==3.?max(0.,h-.45)*.34:h*.035,f=ar==3.?1.7:ar==2.?1.3:.9;
transformed.x+=sin(t*f+h*.55+wo.x+(ar==3.?position.z*3.:0.))*w;transformed.z+=cos(t*f*.8+h*.45+wo.y+(ar==3.?position.x*3.:0.))*w*.75;`,`
if(vA.x>9.){vec2 u=vec2(vA.x-10.,vA.y);sp=0.;if(vA.x<11.5){float n=texture2D(netzbild,u).r*(1.+min(1.6,length(fwidth(u))*40.));if(n<.3)discard;c*=.55+.6*length(u-vec2(.5,0.));}}
else if(a==1.){float sz=smoothstep(.86,1.08,vColor.r),hoch=smoothstep(0.,7.,p.y);c*=.86+.44*smoothstep(.0,.35,abs(vA.y-.5));sp=0.;c*=.94+.1*sin(p.y*7.+p.x*9.);c=mix(c,c*vec3(1.4,1.3,.85),max(sz,hoch*.35));totalEmissiveRadiance+=c*(.05+.06*hoch+.08*sz);}
else if(a==2.){c*=.52+.82*sp;totalEmissiveRadiance+=c*.07*sp;sp=0.;}`,{bild:netzbild(),
 // Durchscheinen: Blätter nehmen das Licht von oben auch auf der Rückseite, sonst stehen sie schwarz gegen die helle Fläche
 licht:'{float ar=floor(vA.x+.5);if(ar<2.5)normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),.4));}'});

/* ================= Formen ================= */
const FORMEN={
 fels(){const g=form().art(ART.fels);g.gitter(8,15,(u,v)=>{const a=u*PI*.62,b=v*2*PI,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b),r=1+.5*(noise(x*1.7+8,z*1.7+y*1.3)-.5)+.22*(noise(x*4+3,z*4+y*3)-.5);return[x*1.5*r,y*.85*r-.05,z*1.25*r,.75+.35*y]},true);return[g.fertig(),stein]},
 kiesel(){const g=form().art(ART.fels);g.gitter(5,9,(u,v)=>{const a=u*PI*.6,b=v*2*PI,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b),r=1+.7*(noise(x*2+4,z*2+y)-.5);return[x*1.3*r,y*.8*r-.05,z*r,.75+.3*y]},true);return[g.fertig(),stein]},
 hirn(){const g=form().art(ART.hirn);for(const[X,Y,Z,R,n]of[[0,0,0,1.25,1],[1.35,-.15,.5,.72,.8],[-.75,-.12,1.1,.55,.7]])g.gitter(n>.9?8:5,n>.9?16:11,(u,v)=>{const a=u*PI*.6,b=v*2*PI,x=Math.sin(a)*Math.cos(b),y=Math.cos(a),z=Math.sin(a)*Math.sin(b),r=R*(1+.22*(noise(x*1.6+X+5,z*1.6+y)-.5));return[X+x*r,Y+y*r*.82,Z+z*r,.62+.4*y]},true);return[g.fertig(),stein]},
 geweih(){const g=form().art(ART.geweih),z=zufall(41);const ast=(p,w,h,l,r,n)=>{const pts=[],m=grob?1:n?3:2;let[x,y,q]=p,hh=h;for(let i=0;i<=m;i++){pts.push([x,y,q,mix(r,r*.62,i/m)]);const s=l/m;x+=Math.cos(w)*Math.cos(hh)*s;y+=Math.sin(hh)*s;q+=Math.sin(w)*Math.cos(hh)*s;hh=Math.min(1.45,hh+.13)}
   schlauch(g,pts,5-(2-n),i=>.62+.13*pts[Math.round(i*m)][1],i=>n?0:Math.max(0,i-.45)*1.5,grob&&n?0:.9);
   if(n)for(let i=0,k=n>1?3:grob?1:2;i<k;i++){const a=pts[Math.min(m,1+i)];ast([a[0],a[1],a[2]],w+(i%2?1:-1)*(.7+z()*.7),h*.75+z()*.25,l*(.62+z()*.22),a[3]*.82,n-1)}};
  for(let i=0;i<5;i++)ast([Math.cos(i*1.26)*.12,-.15,Math.sin(i*1.26)*.12],i*1.26+z()*.4,i%2?.95:.6,1+z()*.35,.125,2);return[g.fertig(),stein]},
 schwamm(){const g=form().art(ART.schwamm),z=zufall(9);for(const[x,q,h,r]of[[0,0,2.1,.34],[.62,.2,1.55,.29],[-.5,.42,1.75,.3],[.12,-.62,1.2,.27],[-.62,-.35,.95,.24],[.6,-.5,.7,.2]].slice(0,grob?4:6)){const k=kurve([[0,r*.62,-.25],[.18,r*.8,h*.22],[.42,r*.92,h*.55],[.62,r*1.12,h*.85],[.74,r*1.2,h],[.8,r*1.05,h*1.015],[.86,r*.78,h*.97],[1,r*.35,h*.55]]),nx=x*.24,nz=q*.24,f=z()*6;
   g.gitter(11,8,(u,v)=>{const[R,y]=k(u),w=v*2*PI,b=R*(1+.07*Math.sin(w*3+f+y*2)+.05*Math.sin(y*5+f));return[x+nx*y+Math.cos(w)*b,y,q+nz*y+Math.sin(w)*b,u>.84?.62-(u-.84)*3.2:.62+.18*y,u>.7&&u<.82?.45:0]},true)}return[g.fertig(),stein]},
 teller(){const g=form().art(ART.teller),z=zufall(5);schlauch(g,[[0,-.3,0,.42],[.03,.25,.02,.26],[.06,.75,.05,.24],[.1,1.25,.08,.4]],9,()=>.5,()=>0);
  for(const[X,Y,Z,R,nx,nz]of[[.1,1.25,.08,1.9,.05,-.06],[-.55,.72,.4,1.15,-.12,.1],[.7,.5,-.45,.85,.14,-.05]]){const rand=w=>R*(1+.1*Math.sin(w*3+X*9)+.06*Math.sin(w*7+1)+.035*Math.sin(w*17)),hoch=(x,q,r)=>Y+nx*x+nz*q+.13*r*r;
   g.gitter(4,26,(u,v)=>{const w=v*2*PI,r=u*rand(w),x=Math.cos(w)*r,q=Math.sin(w)*r;return[X+x,hoch(x,q,u)+.03,Z+q,.7+.2*u,u>.85?.4:0]});g.gitter(2,26,(u,v)=>{const w=v*2*PI,r=u*rand(w)*.995,x=Math.cos(w)*r,q=Math.sin(w)*r;return[X+x,hoch(x,q,u)-.12*(1-u*.8),Z+q,.38]},true);
   for(let i=0,n=grob?0:R*R*10|0;i<n;i++){const w=i*2.4,u=Math.sqrt((i+.5)/n)*.95,r=u*rand(w),x=Math.cos(w)*r,q=Math.sin(w)*r,h=.06+z()*.05,d=.06,y=hoch(x,q,u);g.gitter(1,3,(a,v)=>{const b=v*2*PI,e=d*(1-a*.6);return[X+x*(1+a*.03)+Math.cos(b)*e,y+a*h,Z+q*(1+a*.03)+Math.sin(b)*e,.75+.2*a,a*.22]},true)}}
  return[g.fertig(),stein]},
 salat(){const g=form().art(ART.teller),z=zufall(23);for(let i=0;i<9;i++){if(grob&&i%3===1)continue;const w0=i*2.4,R=.55+i*.1,br=1.5+z()*.5,st=mix(1.05,.35,i/8);g.gitter(4,10,(u,v)=>{const w=w0+(v-.5)*br*(1.15-.2*u),welle=Math.sin(v*17+i*2)*.1*u*u,r=.12+R*u*(Math.sin(v*PI)**.35*.35+.65)*Math.cos(st*u*.85);return[Math.cos(w)*(r+welle*.4),-.1+R*1.05*u*Math.sin(st)+welle,Math.sin(w)*(r+welle*.4),.42+.5*u,u>.88?.75:0]})}return[g.fertig(),stein]},
 stern(){const g=form().art(ART.stern);g.gitter(4,40,(u,v)=>{const w=v*2*PI,s=.5+.5*Math.cos(w*5),R=.13+.42*s**2.2,r=R*u;return[Math.cos(w)*r,.1+.1*(1-u)*(1-u*.4)-(u>.9?.11:0),Math.sin(w)*r,.95-.25*u]},true);return[g.fertig(),stein]},
 faecher(){const g=form();for(const[a,s,x,q]of[[.15,1.25,0,0],[1.0,.85,.55,.35]]){const c=Math.cos(a),e=Math.sin(a);g.gitter(6,8,(u,v)=>{const X=(v-.5)*2*s*1.35,Y=u*1.4*s,Z=.16*s*Math.sin(v*5+a)*u+.1*X*X;return[x+X*c-Z*e,.12+Y,q+X*e+Z*c,1,u,10+v]});
   g.art(12);schlauch(g,[[x,-.35,q,.12*s],[x,.05,q,.075*s],[x,.32*s,q,.05*s]],6,()=>.6,()=>0)}return[g.fertig(),weich()]},
 anemone(){const g=form(),z=zufall(3);g.art(12);schlauch(g,[[0,-.2,0,.42],[0,.1,0,.34],[0,.34,0,.42],[0,.44,0,.36]],12,i=>.55+.2*i,()=>0,.05);g.art(ART.anemone);
  for(let i=0;i<34;i+=grob?2:1){const w=i*2.4,r=.38*Math.sqrt((i+.5)/34),n=.25+r*1.9,l=.62+z()*.3,c=Math.cos(w),s=Math.sin(w),p=[];for(let k=0;k<=3;k++){const u=k/3,o=r+Math.sin(n)*l*u*(.75+.35*u);p.push([c*o,.4+Math.cos(n)*l*(u-.18*u*u*n),s*o,(k===3?.055:.052-.016*u)*(grob?1.5:1)])}schlauch(g,p,3,u=>.6+.35*u,u=>u>.9?.85:0,.8)}
  return[g.fertig(),weich()]},
 tang(){const g=form().art(ART.tang),z=zufall(61);for(let i=0;i<3;i++){const h=[8.6,6.6,5][i],w0=i*2.1,bx=Math.cos(w0)*.4,bz=Math.sin(w0)*.4,at=y=>[bx+Math.sin(y*.55+i*2)*.28+bx*.05*y,y,bz+Math.cos(y*.45+i)*.25+bz*.05*y],l=[];for(let k=0;k<=9;k++){const y=-.3+(h+.3)*k/9;l.push([...at(y),mix(.07,.03,k/9)])}schlauch(g,l,5,()=>.75,()=>.3);
   for(let y=.7,k=0;y<h;y+=.5,k++){const p=at(y),w=k*2.5+i,L=(1.75-.8*Math.abs(y/h-.45))*(.85+z()*.3),c=Math.cos(w),s=Math.sin(w),dr=z()*.5;g.gitter(3,2,(u,v)=>{const b=(v-.5)*.5*Math.sin(Math.min(1,u*1.02+.07)*PI)**.7,o=.06+L*u*.86,H=L*(.75*u-.62*u*u*(.6+dr)),fa=Math.abs(v-.5)*.12,wl=Math.sin(u*9+k)*.035;return[p[0]+c*o-s*b,p[1]+H+fa+wl*(v*2-1),p[2]+s*o+c*b,.85+.25*u,v]});
    if(k%3===1&&!grob)g.gitter(3,4,(u,v)=>{const a=u*PI,b=v*2*PI;return[p[0]+c*.09+Math.sin(a)*Math.cos(b)*.055,p[1]+.05+Math.cos(a)*.08,p[2]+s*.09+Math.sin(a)*Math.sin(b)*.055,1.25,.1]},true)}
   }return[g.fertig(),weich()]},
 gras(){const g=form().art(ART.gras),z=zufall(19);for(let i=0;i<20;i+=grob?2:1){const w=i*2.4,r=.42*Math.sqrt((i+.5)/20),x=Math.cos(w)*r,q=Math.sin(w)*r,h=.55+z()*.75,a=z()*6.3,c=Math.cos(a),s=Math.sin(a),n=.12+z()*.25;g.gitter(3,1,(u,v)=>{const b=(v-.5)*.075*(grob?1.6:1)*(1-u*.75),o=n*u*u*h;return[x+c*b+Math.cos(w)*o,-.05+h*u,q+s*b+Math.sin(w)*o,1,u]})}return[g.fertig(),weich()]}};

/* Quader mit leicht unregelmäßigen Kanten, um y gedreht (a) und um z gekippt (b) */
const quader=(g,w,h,l,x,y,z,a=0,b=0,hell=.8)=>{const e=[[1,0,0],[0,1,0],[0,0,1]],c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),D=Math.sin(b);for(let k=0;k<3;k++)for(const q of[-1,1])g.gitter(1,1,(u,v)=>{const p=e[k].map(v=>v*q),i=(k+1)%3,j=(k+2)%3;p[i]=(u*2-1)*q;p[j]=v*2-1;const X=p[0]*w/2,Y=p[1]*h/2,Z=p[2]*l/2,x1=X*C-Y*D,y1=X*D+Y*C;return[x+x1*c+Z*s,y+y1,z-x1*s+Z*c,hell*(k===1?q>0?1.15:.6:.9)]})};
const dreh=(g,l,m,hell,um=(x,y,z)=>[x,y,z])=>g.gitter(l.length-1,m,(u,v)=>{const[r,y]=l[Math.round(u*(l.length-1))],w=v*2*PI;return[...um(Math.cos(w)*r,y,Math.sin(w)*r),hell]},true);
Object.assign(FORMEN,{
 // versunkene Stadt
 mauer(){const g=form().art(ART.mauer),z=zufall(12);for(let j=0;j<5;j++){let x=-4.2+(j%2)*.5;const bis=[4.4,4.2,2.6,1.1,-1.2][j];while(x<bis){const w=1.05+z()*.5,m=x+w/2;if(!(m>.4&&m<2.4&&j<3))quader(g,w-.05,.78,.95,m,.35+j*.8,(z()-.5)*.08,(z()-.5)*.06,0,.72+z()*.25);x+=w}}quader(g,3,.6,1.15,1.4,2.7,0,.02,.03,.85);for(let i=0;i<4;i++)quader(g,.9+z()*.4,.7,.8,-3+z()*7,.15,1.3+z()*1.8,z()*3,z()*.5-.2,.7+z()*.2);return[g.fertig(),stein]},
 stumpf(){const g=form().art(ART.mauer),um=(x,y,z)=>[2.6+y*.94+x*.1,.42+x*.9,z+1.1+y*.34];quader(g,2,.5,2,0,.1,0,0,0,.8);dreh(g,[[.75,.3],[.72,.6],[.68,2.1],[.66,2.6],[.3,2.75],[.01,2.6]],14,.85);dreh(g,[[.01,-1.7],[.64,-1.7],[.64,-.6],[.62,.4],[.6,1.7],[.01,1.7]],14,.78,um);return[g.fertig(),stein]},
 platte(){const g=form().art(ART.mauer),z=zufall(31);for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)if(z()>.18)quader(g,1.5,.3,1.5,i*1.6,.02+z()*.1,j*1.6,(z()-.5)*.12,(z()-.5)*.1,.65+z()*.3);return[g.fertig(),stein]},
 amphore(){const g=form().art(ART.mauer),um=(x,y,z)=>[y*.95-.4,.3+x*.98,z+y*.2];dreh(g,[[.02,-.1],[.14,0],[.34,.35],[.4,.7],[.3,1.05],[.13,1.25],[.12,1.45],[.19,1.52],[.12,1.5]],12,.95,um);for(const s of[-1,1])schlauch(g,[[.75,.3+s*.13,.28,.035],[.85,.3+s*.36,.29,.035],[.62,.3+s*.38,.25,.035]],5,()=>.9,()=>0);return[g.fertig(),stein]},
 // Schiffsfriedhof
 fass(){const g=form().art(ART.holz);for(const[x,z,a]of[[0,0,.3],[1.1,.8,1.7]]){const c=Math.cos(a),s=Math.sin(a);dreh(g,[[.01,-.6],[.34,-.6],[.42,-.25],[.44,0],[.42,.25],[.34,.6],[.01,.6]],12,.85,(X,Y,Z)=>[x+Y*c-Z*s,.34+X,z+Y*s+Z*c])}return[g.fertig(),stein]},
 truhe(){const g=form().art(ART.holz);quader(g,1.5,.75,.95,0,.3,0,0,0,.8);for(const x of[-.5,.5])quader(g,.12,.8,1,x,.31,0,0,0,.35);quader(g,1.5,.16,.95,0,1.05,-.62,0,0,.75);g.art(ART.glut);for(let i=0;i<(grob?5:16);i++){const a=i*2.4,r=.09*Math.sqrt(i+.5);dreh(g,[[.09,0],[.07,.07],[.01,.08]],5,.5,(x,y,z)=>[x+Math.cos(a)*r*1.7,.68+y+.1*(1-r*2),z+Math.sin(a)*r])}return[g.fertig(),stein]},
 anker(){const g=form().art(ART.holz),um=(x,y)=>[x*.94-y*.3,y*.86+x*.28+.35,y*.42];const l=(p,r)=>schlauch(g,p.map(([x,y])=>[...um(x,y),r]),6,()=>.5,()=>0,.4);l([[0,-.3],[0,1.5],[0,3.4]],.13);l([[-1.5,.75],[-1.1,.05],[0,-.35],[1.1,.05],[1.5,.75]],.15);l([[-.9,2.9],[.9,2.9]],.1);l([0,1,2,3,4,5,6,7,8].map(i=>[Math.cos(i*PI/4)*.3,3.7+Math.sin(i*PI/4)*.3]),.06);return[g.fertig(),stein]},
 spanten(){const g=form().art(ART.holz);for(let i=0;i<7;i++)for(const s of[-1,1]){const h=2.6+1.5*Math.sin(i*2.1+s)-(i===3&&s>0?1.8:0),b=2.1*Math.sin((i+1.2)/8.4*PI)+.3;schlauch(g,[0,.35,.7,1].map(t=>[i*1.35-4,-.2+h*t,s*b*(.35+.75*Math.sin(t*1.5)),.15-.05*t]),5,()=>.75,()=>0,.3)}quader(g,10.5,.35,.4,0,.05,0,0,0,.7);for(let i=0;i<4;i++)quader(g,2.6,.1,.4,-3+i*2.1,.1,(i%2?1:-1)*(2.8+i*.3),i*.9,.05,.8);return[g.fertig(),stein]},
 // Tiefsee: Schlote, Röhrenwürmer und leuchtende Korallen
 schlot(){const g=form(),z=zufall(8);for(const[x,q,h,r]of[[0,0,6.2,.85],[1.5,.6,3.9,.6],[-1,1.2,2.7,.5]]){const f=z()*6;g.art(ART.fels).gitter(12,11,(u,v)=>{const w=v*2*PI,R=r*(1.5-u*.95+.22*Math.sin(u*13+f))*(1+.2*Math.sin(w*3+u*7+f));return[x+Math.cos(w)*R+Math.sin(u*4+f)*.25,-.3+h*u,q+Math.sin(w)*R,.55+.2*u]},true);
   g.art(ART.glut).gitter(1,11,(u,v)=>{const w=v*2*PI,R=r*(.55+.22*Math.sin(13+f))*(1+.2*Math.sin(w*3+7+f))*(1-u*.98);return[x+Math.cos(w)*R+Math.sin(4+f)*.25,-.3+h-.03-.12*u,q+Math.sin(w)*R,1.2]},true)}return[g.fertig(),stein]},
 wurm(){const g=form(),z=zufall(44);for(let i=0;i<(grob?9:16);i++){const w=i*2.4,r=.2*Math.sqrt(i+.4),h=.9+z()*1.3,x=Math.cos(w)*r,q=Math.sin(w)*r,a=x*.5,b=q*.5;g.art(ART.mauer);schlauch(g,[[x,-.1,q,.06],[x+a*.5,h*.6,q+b*.5,.055],[x+a,h,q+b,.06]],5,()=>1.1,()=>0);g.art(ART.glut);schlauch(g,[[x+a,h,q+b,.05],[x+a*1.15,h+.2,q+b*1.15,.1],[x+a*1.25,h+.42,q+b*1.25,.05]],5,()=>.7,()=>0,.6)}return[g.fertig(),stein]},
 leucht(){const g=form(),z=zufall(17);for(let i=0;i<7;i++){const w=i*.9+z()*.3,n=.25+z()*.5,h=1.2+z()*1.1,p=[0,.33,.66,1].map(t=>[Math.cos(w)*n*h*t*(1-.3*t),-.1+h*t,Math.sin(w)*n*h*t*(1-.3*t),.1-.035*t]);g.art(ART.geweih);schlauch(g,p,6,()=>.35,()=>0);const e=p[3];g.art(ART.glut).gitter(4,6,(u,v)=>{const a=u*PI,b=v*2*PI;return[e[0]+Math.sin(a)*Math.cos(b)*.13,e[1]+.05+Math.cos(a)*.13,e[2]+Math.sin(a)*Math.sin(b)*.13,1]},true)}return[g.fertig(),stein]}});
Object.assign(FORMEN,{
 /* Riffbank: mehrere Felsbuckel mit Korallen obenauf, ein Stück in der Farbe seines Flecks */
 bank(){const g=form(),z=zufall(71);g.art(ART.fels);for(const[x,q,r,h]of[[0,0,2.8,1.9],[2.9,1,2,1.3],[-2.7,-.8,2.1,1.2],[.5,-2.4,1.5,.9],[-1,2.3,1.4,.8]])g.gitter(6,11,(u,v)=>{const a=u*PI*.56,b=v*2*PI,X=Math.sin(a)*Math.cos(b),Y=Math.cos(a),Z=Math.sin(a)*Math.sin(b),R=1+.55*(noise(X*2+x+7,Z*2+Y+q)-.5);return[x+X*r*R,Y*h*R-.15,q+Z*r*R,.7+.4*Y]},true);
  for(const[art,x,y,q,k]of[['geweih',-.3,1.6,.2,1.5],['schwamm',2.8,1,.9,1.2],['hirn',-2.7,.9,-.7,.95],['geweih',.7,.65,-2.4,1],['salat',-1,.6,2.3,1.15],['hirn',1.3,1.5,-.6,.6]])g.dazu((x<0&&art==='geweih'?FORMEN[art]():sparsam(FORMEN[art]))[0],x,y,q,k,z()*6.3);
  return[g.fertig(),stein]},
 /* Felsbogen über die Röhre, quer zur Straße. Bogenmitte 12 m neben der Achse, Fels höchstens 2,3 m dick: überall mehr als R+2,5 frei. Die Beine reichen in den Grund */
 bogen(){const g=form().art(ART.fels),M=12,weg=u=>{if(u<.16)return[-M,-7+u/.16*7,-1,0];if(u>.84)return[M,-7*(u-.84)/.16,1,0];const a=(u-.16)/.68*PI;return[-M*Math.cos(a),M*.95*Math.sin(a),-Math.cos(a),Math.sin(a)]};
  g.gitter(44,11,(u,v)=>{const[x,y,nx,ny]=weg(u),w=v*2*PI,n=noise(u*19+3,Math.cos(w)*2.3+Math.sin(w)*3.1+9),m=noise(u*47+11,Math.sin(w)*4.7-Math.cos(w)*1.9+2),fuss=clamp(1-y/6,0,1),d=.7+.9*n+.7*m,aus=Math.cos(w)*(d+(Math.cos(w)>0?fuss*1.4:0)),z=Math.sin(w)*(d*1.15+fuss*.8);return[x+nx*aus,y+ny*aus,z,.55+.35*n+.5*m+.12*Math.cos(w)]},true);
  g.gitter(6,11,(u,v)=>{const a=u*PI*.55,b=v*2*PI,s=u>0?1+.4*noise(b*2,a*3):1;return[-13.2+Math.sin(a)*Math.cos(b)*2.6*s,Math.cos(a)*2.4*s-.6,.6+Math.sin(a)*Math.sin(b)*2.8*s,.7+.3*Math.cos(a)]},true);
  for(const[art,a,z,k,w]of[['geweih',.36,.3,1.3,1],['schwamm',.52,-.4,1.1,2],['salat',.66,.5,1.4,4],['hirn',.28,-.6,.8,0]]){const[x,y,nx,ny]=weg(.16+a*.68);g.dazu(sparsam(FORMEN[art])[0],x+nx*1.5,y+ny*1.5,z,k,w)}
  g.dazu(sparsam(FORMEN.schwamm)[0],-13.4,1.6,1.2,1.2,3);g.dazu(sparsam(FORMEN.hirn)[0],13,.4,1.8,1.3,5);
  return[g.fertig(),stein]},
 /* Seegraswiese: ein Fleck aus vielen kurzen Halmen */
 wiese(){const g=form().art(ART.gras),z=zufall(53),n=grob?36:80;for(let i=0;i<n;i++){const w=i*2.4,r=3.4*Math.sqrt((i+.5)/n),x=Math.cos(w)*r+(z()-.5)*.5,q=Math.sin(w)*r+(z()-.5)*.5,h=(.45+z()*.65)*(1-r*.1),a=z()*6.3,c=Math.cos(a),s=Math.sin(a),nei=.15+z()*.3;g.gitter(2,1,(u,v)=>{const b=(v-.5)*(grob?.17:.1)*(1-u*.75),o=nei*u*u*h;return[x+c*b+s*o,-.08+h*u,q+s*b-c*o,1,u]})}return[g.fertig(),weich()]}});
Object.assign(FORMEN,{
 /* Blumenkohlkoralle: dicht gedrängte, knubbelige Äste zu einer Halbkugel */
 kohl(){const g=form().art(ART.geweih),z=zufall(37);for(let i=0;i<26;i+=grob?2:1){const w=i*2.4,r=Math.sqrt((i+.5)/26),a=r*1.15,l=.75+z()*.3,x=Math.cos(w)*Math.sin(a),y=Math.cos(a),q=Math.sin(w)*Math.sin(a),d=grob?1.4:1;
   schlauch(g,[[x*.2,-.15,q*.2,.1*d],[x*l*.7,y*l*.65,q*l*.7,.12*d],[x*l,y*l,q*l,.19*d]],6,u=>.55+.4*u,u=>u>.8?.35:0,.8)}return[g.fertig(),stein]},
 /* Peitschenkoralle: ein Büschel langer dünner Ruten, die sich in der Strömung wiegen */
 peitsche(){const g=form().art(12),z=zufall(83);for(let i=0;i<13;i+=grob?2:1){const w=i*2.4,n=.15+z()*.55,h=1.3+z()*1.3,p=[0,.33,.66,1].map(t=>[Math.cos(w)*(.1+n*h*.5*t*(1.4-.6*t)),-.15+h*t,Math.sin(w)*(.1+n*h*.5*t*(1.4-.6*t)),(.06-.03*t)*(grob?1.5:1)]);
   schlauch(g,p,4,u=>.75+.6*u,()=>0,.8)}return[g.fertig(),weich()]}});
/* Ab dieser Grafikstufe sichtbar */
const AB={bank:2,wiese:4,kohl:3,peitsche:3};
/* Ab dieser Entfernung in Metern wird eine Art nicht mehr gezeichnet, sonst 145 */
const SICHT={kohl:100,peitsche:100,bogen:260,bank:170,wiese:95,tang:210,stern:85,gras:85,kiesel:85,mauer:210,stumpf:210,platte:100,amphore:80,fass:110,truhe:90,anker:150,spanten:210,schlot:210,leucht:120,wurm:110};

const FARBEN={kohl:['#ffffff'],peitsche:['#ffffff'],bogen:['#ffffff'],bank:['#ffffff'],wiese:['#86b04a','#74a552','#9ab84e'],mauer:['#a89f86','#b5aa8c','#9d9a8a'],stumpf:['#b0a78e','#a39c88'],platte:['#a29a83','#948f7f'],amphore:['#b5694a','#a8583c','#c08a5a'],fass:['#7a5a3c','#6a4e36'],truhe:['#8a6238'],anker:['#5a5450','#6a4a3a'],spanten:['#6f5640','#7d6148'],schlot:['#ff7a3a'],wurm:['#ff5a4a','#ff7a5a','#f0506a'],leucht:['#38e8ff','#5affb8','#b070ff','#ff6ad0'],hirn:['#b9a05a','#8fa06a','#c98f5e','#a9785f','#7fa58a'],geweih:['#d9a066','#8f9be0','#e58aa4','#c8b06a','#a58ad6','#6fb3c9'],schwamm:['#e0b23c','#b765b0','#e07a48','#8d6fc4','#d9688a'],teller:['#b7925c','#7fa08a','#c98aa0','#8f86b8','#a8a05c'],salat:['#c2703f','#8c9c54','#b58aa8','#d0a35a'],
 faecher:['#b04a8c','#e0893a','#c2423e','#8656b4','#e3c04a'],anemone:['#d98ab0','#9fc07a','#e0c08a','#8fb6d9','#c98a5a'],stern:['#e0642e','#c43a3a','#4a78c8','#e0a030'],tang:['#a3a83c','#8c9a3a','#b0953a'],gras:['#7fae4a','#6a9a52','#94b24e'],fels:['#ffffff'],kiesel:['#ffffff']};
const aus=l=>l[rnd()*l.length|0];
/* Gruppieren statt streuen: Flecken von etwa 26 m, mit Rauschen verzogen, tragen je zwei Arten und eine Leitfarbe */
const fleck=(x,z,n,s)=>{const a=Math.floor((x+noise(z/17+s,x/17)*16)/26),b=Math.floor((z+noise(x/17,z/17+s)*16)/26);return((Math.imul(a+s,73856093)^Math.imul(b-s,19349663))>>>7)%n};
const PAARE=[['geweih','salat'],['hirn','anemone'],['schwamm','faecher'],['teller','geweih'],['faecher','anemone'],['hirn','schwamm'],['salat','hirn']];
const LEIT=['#e5843a','#d8587f','#8e62c4','#e6c14a','#4f93c4','#c8483f'],KORALLE=new Set(['geweih','hirn','salat','schwamm','faecher','anemone','teller']);
const leit=(x,z)=>LEIT[fleck(x,z,LEIT.length,5)],ton=(x,z,eigen)=>new T.Color(leit(x,z)).lerp(new T.Color(eigen),.22);
/* Was je Thema wächst, als Häufigkeit je Straßenpunkt (alle 4,35 m). dicht: Tang steht überall und ist bis zu so viel größer. dazu: [Art, Häufigkeit, Abstand von der Röhre, Streuung, freier Umkreis, kleinste und größte Größe] */
const THEMEN={riff:{bank:1,wiese:.8,block:.7,einzeln:.36,gras:3,tang:.62,rand:.36,stern:.12},
 tang:{bank:.35,wiese:.6,block:.2,einzeln:.06,gras:3,tang:3.4,dicht:1.3,rand:.1,stern:.16},
 stadt:{bank:.3,wiese:.45,block:.22,einzeln:.12,gras:2,tang:.16,rand:.14,stern:.08,dazu:[['mauer',.3,4,40,5.5,.8,1.25],['stumpf',.24,3,32,4.5,.8,1.3],['platte',.32,4,22,4.5,.8,1.1],['amphore',.2,1,16,1.2,.8,1.4]]},
 graben:{block:.45,einzeln:.6,gras:0,tang:0,rand:.75,stern:0,arten:['leucht','wurm','leucht','anemone'],dazu:[['schlot',.14,6,45,3.5,.7,1.5]]},
 wrack:{bank:.4,wiese:.45,block:.16,einzeln:.1,gras:1,tang:.2,rand:.08,stern:.1,dazu:[['spanten',.1,6,38,7,.8,1.3],['fass',.26,2,26,2,.8,1.2],['truhe',.05,1,9,1.4,.9,1.2],['anker',.08,3,22,2.5,.8,1.3]]}};
/* Ein Riffblock ist ein Fels, auf und neben dem Korallen sitzen. Zwischen den Blöcken wachsen Seegras und Tang. frei(x,z,r): Platz neben allen Röhren */
const garten=(q,von,bis,mitte,frei,thema)=>{const W=THEMEN[thema]||THEMEN.riff,o={},P=q.P,setz=(art,x,z,y,k,fx=x,fz=z)=>{const r=rnd()*6.28,c=aus(FARBEN[art]);(o[art]??=[]).push({x,y,z,r,k,c:!W.arten&&KORALLE.has(art)?ton(fx,fz,c):c})},
  los=(x,z,r=rnd())=>W.arten?W.arten[r*W.arten.length|0]:PAARE[fleck(x,z,PAARE.length,11)][r<.68?0:1];
 for(let i=von;i<bis;i++){if(P[i].y>-12)continue;const p=P[i],w=q.right[i],wo=(eng,weit)=>{const s=rnd()<.5?-1:1,a=rnd(),d=eng+a**2.5*weit;return[p.x+w.x*d*s+(rnd()-.5)*4,p.z+w.z*d*s+(rnd()-.5)*4,d]};
  // Blöcke: dicht, wo das Rauschen hoch ist, dazwischen bleibt Sand
  if(rnd()<W.block){const[x,z,d]=wo(mitte+2.2,55),dicht=noise(x/38+3,z/38);if(dicht>.42||rnd()<.3){const k=(d<16?.8:1.1)+rnd()*(d<16?.6:1.3);if(frei(x,z,1.5*k)){const y=ground(x,z)-.12,a0=rnd()*6.28,n=2+(rnd()*2.6|0);setz('fels',x,z,y,k);
    for(let j=0;j<n;j++){const a=a0+j*6.28/n+rnd()*.5,r=j?.55+rnd()*.3:.1,X=x+Math.cos(a)*r*1.25*k,Z=z+Math.sin(a)*r*1.25*k,w0=rnd();if(!W.arten&&w0>=.91&&j)continue; // derselbe Ausfall wie früher, damit nichts verrutscht
     let art=los(x,z,w0);if(art==='teller'&&j)art='geweih';if(frei(X,Z,.8))setz(art,X,Z,y+.85*k*Math.sqrt(1-r*r)-.16*k,(.62+rnd()*.5)*(.65+.4*k)*(art==='anemone'?1.25:1),x,z)}
    for(let j=0;j<2;j++){const a=rnd()*6.28,r=(1.5+rnd()*1.2)*k,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(frei(X,Z,.9))setz(rnd()<.45||!W.gras?los(x,z):'gras',X,Z,ground(X,Z)-.1,.55+rnd()*.6,x,z)}}}}
  if(rnd()<W.einzeln){const[x,z]=wo(mitte+2.2,65);if(noise(x/38+3,z/38)>.36&&frei(x,z,2))setz(rnd()<.2&&!W.arten?PAARE[fleck(x,z,PAARE.length,11)][0]:los(x,z),x,z,ground(x,z)-.12,.95+rnd()*1.15)}
  for(let j=0;j<W.gras;j++){const[x,z]=wo(mitte+.3,38);if(noise(x/22+9,z/22)>.45&&frei(x,z,.4))setz('gras',x,z,ground(x,z)-.05,.9+rnd()*1.1)}
  for(let j=rnd()+W.tang;j>1;j--){const[x,z]=wo(mitte+2,80);if((W.dicht||noise(x/30+21,z/30)>.44)&&frei(x,z,1.5))setz('tang',x,z,ground(x,z)-.1,(W.dicht?1.1:.8)+rnd()*(W.dicht||.8))}
  if(rnd()<.5){const[x,z]=wo(mitte,30);if(frei(x,z,.5))setz('kiesel',x,z,ground(x,z)-.05,.15+rnd()*.3)}
  if(rnd()<W.rand){const[x,z]=wo(mitte+.8,9);let art=los(x,z);if(art==='teller')art='geweih';if(frei(x,z,1.1))setz(art,x,z,ground(x,z)-.08,(W.arten?.9:.6)+rnd()*.7)}
  if(rnd()<W.stern){const[x,z]=wo(mitte,22);if(frei(x,z,.5))setz('stern',x,z,ground(x,z)-.03,.7+rnd()*.7)}
  for(const[art,wie,eng,weit,r,k0,k1]of W.dazu||[])if(rnd()<wie){const[x,z]=wo(mitte+eng,weit);if(frei(x,z,r))setz(art,x,z,ground(x,z)-.12,k0+rnd()*(k1-k0))}}
 neues(q,von,bis,mitte,frei,W,o);return o};
/* Alles, was später dazukam, würfelt für sich, damit das Bisherige an seinem Ort bleibt. G zählt die Punkte über die ganze Straße */
const neues=(q,von,bis,mitte,frei,W,o)=>{const P=q.P,G=q.first||0,Z=zufall(1+((G+von)*7919+Math.abs(Math.round(P[von].x*3+P[von].z*7)))%2147483000),setz=(art,x,z,y,k,c)=>(o[art]??=[]).push({x,y,z,r:Z()*6.28,k,c:c??FARBEN[art][Z()*FARBEN[art].length|0]});
 Z();Z();Z();
 for(let i=von;i<bis;i++){const p=P[i];if(p.y>-13)continue;const w=q.right[i],neben=(d,s)=>[p.x+w.x*d*s+(Z()-.5)*3,p.z+w.z*d*s+(Z()-.5)*3];
  // Wahrzeichen: etwa alle 1,2 km ein Felsbogen über der Röhre, der Ort folgt allein aus der Zählung
  if((G+i)%276===138)for(const j of[0,9,-9,18,-18]){const n=i+j,m=P[n],r=q.right[n];if(!m||m.y>-16||![-7,0,7].every(k=>P[n+k]&&[-1,1].every(s=>{const x=P[n+k].x+q.right[n+k].x*12.5*s,z=P[n+k].z+q.right[n+k].z*12.5*s,h=ground(x,z)-m.y;return frei(x,z,3.5)&&h>-5.5&&h<2})))continue;
   setz('bogen',m.x,m.z,m.y-.5,1,new T.Color(leit(m.x,m.z)));o.bogen.at(-1).r=Math.atan2(-r.z,r.x);break}
  // Riffbänke 12 bis 30 m neben der Röhre, abwechselnd links und rechts
  if((G+i)%9===5&&Z()<(W.bank||0)){const s=((G+i)/9|0)%2?1:-1,[x,z]=neben(mitte+4.5+Z()*16,s),k=1+Z()*.5;if(frei(x,z,4*k))setz('bank',x,z,ground(x,z)-.25,k,new T.Color(leit(x,z)))}
  // Blumenkohl- und Peitschenkorallen, je Fleck eine der beiden
  if(!W.arten&&(G+i)%3===1&&Z()<W.block){const s=Z()<.5?-1:1,[x,z]=neben(mitte+1.5+Z()**2*24,s),art=fleck(x,z,2,23)?'kohl':'peitsche';for(let j=0;j<3;j++){const X=x+(j?(Z()-.5)*5:0),Y=z+(j?(Z()-.5)*5:0),k=(.8+Z()*.6)*(j?.75:1.15);if(frei(X,Y,1.2*k))setz(art,X,Y,ground(X,Y)-.08,k,ton(x,z,'#ffffff'))}}
  // Seegraswiesen aus ein paar Flecken
  if((G+i)%11===2&&Z()<(W.wiese||0)){const s=Z()<.5?-1:1,[x,z]=neben(mitte+2+Z()*16,s),c=FARBEN.wiese[Z()*3|0];for(let j=0;j<5;j++){const X=x+(j?(Z()-.5)*11:0),Y=z+(j?(Z()-.5)*11:0),k=.75+Z()*.5;if(frei(X,Y,3.4*k))setz('wiese',X,Y,ground(X,Y)-.05,k,c)}}}};
const bauen=k=>{const[g,m]=FORMEN[k]();grob=true;try{return[[g,m,FORMEN[k]()[0],k==='tang'?.06:k==='anemone'?.075:k==='bank'?.07:.04]]}finally{grob=false}};
return{FORMEN,FARBEN,SICHT,AB,bauen,garten}};

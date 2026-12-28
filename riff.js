/* Pflanzen und Korallen der Unterwasserwelt. Die Formen entstehen beim ersten Bedarf, jede in einer feinen und einer einfachen Fassung für die Ferne.
   Zwei Materialien reichen für alles: stein für Festes, weich für alles, was sich in der Strömung wiegt. Welche Zeichnung ein Teil trägt, steht je Punkt in uv.x (ART), uv.y sagt, wie hell die Spitze ist.
     self.riff(api)  liefert {FORMEN,FARBEN,bauen(art),garten(q,von,bis,mitte,frei)}
   bauen: Teile für place
   garten: Fundstellen für ein Stück Riff, {art:[{x,y,z,r,k,c}]} */
self.riff=({T,noise,clock,ground,rnd})=>{
const PI=Math.PI,{netz,kurve,mix,clamp}=self.meerform(T),V3=T.Vector3;
const ART={fels:1,hirn:2,geweih:3,schwamm:4,teller:5,stern:6,tang:1,gras:2,anemone:3,faecher:10};
/* Netz, das sich zu jedem Punkt Art und Spitze merkt. f liefert [x,y,z,Helligkeit,Spitze] */
let grob=false; // baut gerade die einfache Fassung mit halb so feinen Gittern
const form=()=>{const g=netz(),uv=[];let art=0;return{art(a){art=a;return this},gitter(n,m,f,zu){if(grob){n=Math.ceil(n/2);m=zu&&m<7?3:Math.ceil(m/2)}g.gitter(n,m,(u,v)=>{const[x,y,z,h,s=0,a=art]=f(u,v);uv.push(a,s);return[x,y,z,[h,h,h]]},zu);return this},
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
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;varying vec2 vA,vW;varying float vO_;').replace('#include <begin_vertex>',`#include <begin_vertex>
vO=position;vA=uv;vW=position.xz;vO_=0.;
#ifdef USE_INSTANCING
{vec2 wo=instanceMatrix[3].xz;vW=(instanceMatrix*vec4(position,1.)).xz;vO_=max(0.,normalize(mat3(instanceMatrix)*normal).y);${wiegen}}
#endif`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float t;varying vec3 vO;varying vec2 vA,vW;varying float vO_;'+(o.bild?'uniform sampler2D netzbild;':'')+`
float fleck(vec3 p){return sin(p.x+1.7*sin(p.z*.7+p.y))*sin(p.y*1.1+1.3*sin(p.x*.8))*sin(p.z*1.2+1.5*sin(p.y*.9));}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
float hoehe=0.,scharf=0.;{vec3 p=vO,c=diffuseColor.rgb;float px=length(fwidth(p)),a=floor(vA.x+.5),sp=clamp(vA.y,0.,1.);${bild}
c=mix(c,c*.35+vec3(.62,.6,.56),sp);${LICHT}c+=c*li*1.1;diffuseColor.rgb=c;}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(scharf>0.){vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);det*=float(gl_FrontFacing)*2.-1.;vec3 gr=sign(det)*(dFdx(hoehe)*r1+dFdy(hoehe)*r2);normal=normalize(abs(det)*normal+gr*scharf);}`)};return m};
/* Rillen und Poren werden mit der Entfernung flacher, sonst flimmern sie. px: Größe eines Bildpunkts am Teil */
const stein=haut('stein','',`
if(a==2.){vec3 q=p*15.;q+=1.5*sin(q.yzx*.55+vec3(.3,1.7,2.9));q+=.9*sin(q.zxy*.9+vec3(1.,.2,2.));float w=sin(q.x+q.y*.6-q.z*.8),k=1.-smoothstep(.015,.055,px);hoehe=smoothstep(-.55,.35,w)*.03;scharf=k;c*=mix(.85,.42+.72*smoothstep(-.5,.3,w),k);}
else if(a==3.){float w=sin(p.x*48.)*sin(p.y*42.+p.x*9.)*sin(p.z*48.),k=1.-smoothstep(.008,.03,px);hoehe=w*.012;scharf=k;c*=1.+.35*w*k;c*=.9+.12*sin(p.y*9.);}
else if(a==4.){float w=sin(atan(p.z,p.x)*9.+p.y*2.)*.5+sin(p.y*11.+sin(p.x*9.))*.5,z=smoothstep(.55,.9,fleck(p*15.)),k=1.-smoothstep(.015,.05,px);hoehe=(w*.02-z*.03);scharf=k;c*=1.+(.16*w-.5*z)*k;}
else if(a==5.){float r=atan(p.z,p.x),w=sin(r*46.+sin(length(p.xz)*7.)*1.5),z=sin(p.x*30.)*sin(p.z*30.),k=1.-smoothstep(.01,.04,px);hoehe=(w*.6+z*.5)*.012;scharf=k;c*=1.+(.13*w+.16*z)*k;c*=.93+.1*sin(length(p.xz)*14.);}
else if(a==6.){float w=smoothstep(.35,.7,sin(p.x*40.)*sin(p.z*40.)),k=1.-smoothstep(.01,.04,px);hoehe=w*.02;scharf=k;c=mix(c,vec3(.95,.8,.55),w*k*.7);}
else{float w=fleck(p*3.1+2.),v=fleck(p*7.3),k=1.-smoothstep(.03,.1,px);hoehe=(v*.05+fleck(p*19.)*.02);scharf=k;vec3 b=vec3(.27,.245,.2);b=mix(b,vec3(.36,.17,.22),smoothstep(.22,.5,w)*.75);b=mix(b,vec3(.34,.29,.13),smoothstep(.22,.5,-w)*.7);b=mix(b,vec3(.15,.2,.11),smoothstep(.15,.5,v)*.6);c=b*vColor.r*(1.+.3*v*k);}`);
const netzbild=()=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),z=zufall(77);x.fillStyle='#000';x.fillRect(0,0,N,N);x.strokeStyle='#fff';x.lineCap='round';
 const ast=(a,b,w,l,d,n)=>{const e=a+Math.cos(w)*l,f=b-Math.sin(w)*l,r=Math.hypot(e-N/2,(f-N)*.98);if(r>N*.49||f>N-4)return;x.lineWidth=d;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo((a+e)/2+(z()-.5)*l*.3,(b+f)/2+(z()-.5)*l*.3,e,f);x.stroke();if(!n)return;
  const s=.2+z()*.2;ast(e,f,w+s,l*.87,Math.max(2.4,d*.74),n-1);ast(e,f,w-s*1.05,l*.87,Math.max(2.4,d*.74),n-1)};
 for(const w of[.45,.85,1.2,1.57,1.95,2.3,2.7])ast(N/2,N-2,w,38,10,8);
 x.lineWidth=1.3;x.strokeStyle='#ddd';for(let r=34;r<122;r+=8)for(let w=.12;w<3;w+=6/r){const k=r+(z()-.5)*5;if(z()<.75){x.beginPath();x.moveTo(N/2+Math.cos(w)*k,N-Math.sin(w)*k);x.lineTo(N/2+Math.cos(w+5/r)*(k+(z()-.5)*5),N-Math.sin(w+5/r)*(k+(z()-.5)*5));x.stroke()}}
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
let W=null;const weich=()=>W??=haut('weich',`float h=max(0.,transformed.y),ar=floor(uv.x+.5),w=ar==1.?h*.085:ar==2.?h*h*.16:ar==3.?max(0.,h-.45)*.34:h*.035,f=ar==3.?1.7:ar==2.?1.3:.9;
transformed.x+=sin(t*f+h*.55+wo.x+(ar==3.?position.z*3.:0.))*w;transformed.z+=cos(t*f*.8+h*.45+wo.y+(ar==3.?position.x*3.:0.))*w*.75;`,`
if(vA.x>9.){vec2 u=vec2(vA.x-10.,vA.y);sp=0.;if(vA.x<11.5){float n=texture2D(netzbild,u).r*(1.+min(1.6,length(fwidth(u))*40.));if(n<.3)discard;c*=.55+.6*length(u-vec2(.5,0.));}}
else if(a==1.){c*=.72+.5*smoothstep(.0,.35,abs(vA.y-.5));sp=0.;c*=.92+.12*sin(p.y*7.+p.x*9.);c+=vec3(.05,.06,0.)*smoothstep(3.,9.,p.y);}
else if(a==2.){c*=.45+.75*sp;sp=0.;}`,{bild:netzbild()});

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

const FARBEN={hirn:['#b9a05a','#8fa06a','#c98f5e','#a9785f','#7fa58a'],geweih:['#d9a066','#8f9be0','#e58aa4','#c8b06a','#a58ad6','#6fb3c9'],schwamm:['#e0b23c','#b765b0','#e07a48','#8d6fc4','#d9688a'],teller:['#b7925c','#7fa08a','#c98aa0','#8f86b8','#a8a05c'],salat:['#c2703f','#8c9c54','#b58aa8','#d0a35a'],
 faecher:['#b04a8c','#e0893a','#c2423e','#8656b4','#e3c04a'],anemone:['#d98ab0','#9fc07a','#e0c08a','#8fb6d9','#c98a5a'],stern:['#e0642e','#c43a3a','#4a78c8','#e0a030'],tang:['#a3a83c','#8c9a3a','#b0953a'],gras:['#7fae4a','#6a9a52','#94b24e'],fels:['#ffffff'],kiesel:['#ffffff']};
const aus=l=>l[rnd()*l.length|0];
/* Ein Riffblock ist ein Fels, auf und neben dem Korallen sitzen. Zwischen den Blöcken wachsen Seegras und Tang. frei(x,z,r): Platz neben allen Röhren */
const garten=(q,von,bis,mitte,frei)=>{const o={},P=q.P,setz=(art,x,z,y,k)=>{(o[art]??=[]).push({x,y,z,r:rnd()*6.28,k,c:aus(FARBEN[art])})},los=k=>{const r=rnd();return r<.18?'geweih':r<.35?'hirn':r<.49?'salat':r<.62?'schwamm':r<.77?'faecher':r<.91?'anemone':'teller'};
 for(let i=von;i<bis;i++){if(P[i].y>-12)continue;const p=P[i],w=q.right[i],wo=(eng,weit)=>{const s=rnd()<.5?-1:1,a=rnd(),d=eng+a**2.5*weit;return[p.x+w.x*d*s+(rnd()-.5)*4,p.z+w.z*d*s+(rnd()-.5)*4,d]};
  // Blöcke: dicht, wo das Rauschen hoch ist, dazwischen bleibt Sand
  if(rnd()<.7){const[x,z,d]=wo(mitte+2.2,55),dicht=noise(x/38+3,z/38);if(dicht>.42||rnd()<.3){const k=(d<16?.8:1.1)+rnd()*(d<16?.6:1.3);if(frei(x,z,1.5*k)){const y=ground(x,z)-.12,a0=rnd()*6.28,n=2+(rnd()*2.6|0);setz('fels',x,z,y,k);
    for(let j=0;j<n;j++){const a=a0+j*6.28/n+rnd()*.5,r=j?.55+rnd()*.3:.1,X=x+Math.cos(a)*r*1.25*k,Z=z+Math.sin(a)*r*1.25*k,art=los();if(art==='teller'&&j)continue;if(frei(X,Z,.8))setz(art,X,Z,y+.85*k*Math.sqrt(1-r*r)-.16*k,(.62+rnd()*.5)*(.65+.4*k)*(art==='anemone'?1.25:1))}
    for(let j=0;j<2;j++){const a=rnd()*6.28,r=(1.5+rnd()*1.2)*k,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(frei(X,Z,.9))setz(rnd()<.45?los():'gras',X,Z,ground(X,Z)-.1,.55+rnd()*.6)}}}}
  if(rnd()<.36){const[x,z]=wo(mitte+2.2,65);if(noise(x/38+3,z/38)>.36&&frei(x,z,2))setz(rnd()<.2?'geweih':los(),x,z,ground(x,z)-.12,.95+rnd()*1.15)}
  for(let j=0;j<3;j++){const[x,z]=wo(mitte+.3,38);if(noise(x/22+9,z/22)>.45&&frei(x,z,.4))setz('gras',x,z,ground(x,z)-.05,.9+rnd()*1.1)}
  if(rnd()<.62){const[x,z]=wo(mitte+2,80);if(noise(x/30+21,z/30)>.44&&frei(x,z,1.5))setz('tang',x,z,ground(x,z)-.1,.8+rnd()*.8)}
  if(rnd()<.5){const[x,z]=wo(mitte,30);if(frei(x,z,.5))setz('kiesel',x,z,ground(x,z)-.05,.15+rnd()*.3)}
  if(rnd()<.36){const[x,z]=wo(mitte+.8,9),art=aus(['faecher','anemone','hirn','schwamm','salat','geweih']);if(frei(x,z,1.1))setz(art,x,z,ground(x,z)-.08,.6+rnd()*.6)}
  if(rnd()<.12){const[x,z]=wo(mitte,22);if(frei(x,z,.5))setz('stern',x,z,ground(x,z)-.03,.7+rnd()*.7)}}
 return o};
const bauen=k=>{const[g,m]=FORMEN[k]();grob=true;try{return[[g,m,FORMEN[k]()[0],k==='tang'?.06:k==='anemone'?.075:.04]]}finally{grob=false}};
return{FORMEN,FARBEN,bauen,garten}};

/* Die Unterwasserwelt zwischen Hauptinsel und Lagune: Glastunnel und Korallenriff. Die Tiere stehen in meerestiere.js, Korallen und Pflanzen in riff.js.
   Der Meeresgrund steht in welt.js (TIEFE), die Straßen tunnel und riffbogen in werkzeug/welt/plan.mjs. Alles am Rand der Straße entsteht wie überall in der weiten Welt erst beim Näherkommen.
     self.unterwasser(api)  liefert {bau(q),frame(dt,e),k,tor,dach}
   bau(q): Glasröhre und Riff für ein Straßenstück. frame: Wasserfläche und Tiere, liefert k, 0 über Wasser und 1 in der Tiefe. tor: Hier schneidet die Röhre die Wasserfläche, dort lässt index.html das Meer weg */
/* Liegt ein Punkt der Wasserfläche in der Röhre? Gilt für das Meer von oben (index.html) und von unten, damit beide genau am Glas enden */
self.IM_ROHR=`uniform vec3 tor[8];
  bool imRohr(vec3 w){if(abs(w.x-tor[0].x)>200.||abs(w.z-tor[0].z)>200.)return false;float n=1e9,h=0.;
   for(int i=0;i<7;i++){vec2 u=tor[i+1].xz-tor[i].xz,p=w.xz-tor[i].xz;float q=clamp(dot(p,u)/dot(u,u),0.,1.),d=length(p-u*q);if(d<n){n=d;h=mix(tor[i].y,tor[i+1].y,q);}}
   return length(vec2(n,max(0.,(w.y-h+.5)/.94)))<6.3;}`;
self.unterwasser=({T,S,byId,ground,rnd,strip,place,merge,tint,noise,clock,HAZE,U,deko})=>{
const road=byId.tunnel;if(!road)return null;
const PI=Math.PI,V3=T.Vector3,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const FARBE=new T.Color(.02,.30,.38),WEITE=230; // Farbe des Wassers bei Tag und wie weit man darin sieht

/* ================= Röhre ================= */
const glas=new T.MeshPhongMaterial({color:0x9fe4ee,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,shininess:90,specular:0x88ccdd}),
 stahl=new T.MeshLambertMaterial({color:0xdfe9ec,side:T.DoubleSide}),licht=new T.MeshBasicMaterial({color:0x9ff2ff,side:T.DoubleSide}),beton=new T.MeshLambertMaterial({color:0xb9b4a8,side:T.DoubleSide});
/* Über Wasser ist das Glas klar. Unter der Wasserlinie steht das Meer dagegen, bis der Dunst der Tiefe (tauch) das übernimmt */
const tauch={value:0};
glas.onBeforeCompile=s=>{Object.assign(s.uniforms,{tauch,zeit:clock,tag:U.day});
 s.vertexShader='varying vec3 ort;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nort=position;');
 s.fragmentShader='varying vec3 ort;uniform float tauch,zeit;uniform vec3 tag;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float hoch=ort.y+.05*sin(ort.x*1.1+zeit*1.3)+.04*sin(ort.z*1.7-zeit*1.7),nass=(1.-smoothstep(-.03,.03,hoch))*(1.-tauch),saum=(1.-smoothstep(.02,.13,abs(hoch)))*(1.-tauch);
  outgoingLight=mix(mix(outgoingLight,mix(vec3(.10,.46,.46),vec3(.03,.27,.34),smoothstep(0.,6.,-hoch))*tag,nass),vec3(.9)*tag,saum);diffuseColor.a=mix(mix(diffuseColor.a,.45,nass),.8,saum);
  #include <opaque_fragment>`)};
const R=6.3,bogen=(r,n=14)=>Array.from({length:n+1},(_,i)=>{const a=i/n*PI;return[-Math.cos(a)*r,Math.sin(a)*r*.94-.5,i/n]});
const rippe=[[(()=>{const g=new T.TorusGeometry(R,.13,6,22,PI);g.scale(1,.94,1).translate(0,-.5,0);return merge([g,...[-R,R].map(x=>new T.CylinderGeometry(.13,.13,3,6).translate(x,-2,0))].map(o=>tint(o,'#ffffff')))})(),stahl]];
const oben=[[(()=>{const g=new T.RingGeometry(R-.1,R+1.5,24,1,0,PI);g.scale(1,.96,1).translate(0,-.5,0);return merge([tint(g.clone().translate(0,0,.6),'#b9b4a8'),tint(g.clone().translate(0,0,-.6),'#b9b4a8'),tint(new T.CylinderGeometry(R+1.5,R+1.5,1.2,24,1,true,-PI/2,PI).rotateX(PI/2).rotateZ(PI).scale(1,.96,1).translate(0,-.5,0),'#a8a296'),...[-1,1].map(s=>tint(new T.BoxGeometry(1.6,3,1.2).translate(s*(R+.7),-1.98,0),'#b9b4a8'))])})(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})]];
const drin=p=>p.y<2.6;

const korallen=self.riff?.({T,noise,clock,ground,rnd}),F={};
const bau=q=>{const{P,right}=q,mitte=R+2.6;
 const rippen=()=>{const o=[];for(let i=1;i<q.N;i+=3)if(drin(P[i]))o.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});place(rippe,o,false,300,220);
  const t=[];for(let i=1;i<q.N;i++)if(drin(P[i])!==drin(P[i-1]))t.push({x:P[i].x,y:P[i].y,z:P[i].z,r:Math.atan2(-right[i].z,right[i].x)});if(t.length)place(oben,t,true,1500)};
 // Riff in Abschnitten, damit das Bild beim Fahren nicht stockt
 const roehren=[road,byId.riffbogen].filter(Boolean),frei=(x,z,r)=>{const d=(R+1+r)**2;return!roehren.some(o=>o.P.some((e,j)=>j%3===0&&(e.x-x)**2+(e.z-z)**2<d))};
 const riff=[];if(korallen){for(const k in korallen.FORMEN)if(!F[k])riff.push(()=>F[k]??=korallen.bauen(k));for(let i=4;i<q.N-4;i+=60)riff.push(()=>{const o=korallen.garten(q,i,Math.min(q.N-4,i+60),mitte,frei);for(const k in o)place(F[k],o[k],false,k==='tang'?210:k==='stern'||k==='gras'||k==='kiesel'?85:145,150)})}
 riff.push(()=>{const t=deko?.();if(!t)return;const fremd={saeule:[],muschel:[]};for(let i=9;i<q.N-4;i+=9)if(P[i].y<-12&&rnd()<.5){const s=rnd()<.5?-1:1,d=mitte+3+rnd()*30,p=P[i],w=right[i],x=p.x+w.x*d*s,z=p.z+w.z*d*s;fremd[rnd()<.75?'muschel':'saeule'].push({x,y:ground(x,z)-.2,z,r:rnd()*6.3,k:1+rnd()*.8})}
  for(const k in fremd)if(fremd[k].length&&t.teile[k])place(t.teile[k],fremd[k],false,200,200)});
 return[()=>strip(bogen(R),glas,8,{max:420,keep:i=>drin(P[i])},q),()=>{for(const s of[-1,1])strip([[s*5.1,.05,0],[s*5.35,.3,1]],licht,8,{max:420,keep:i=>P[i].y<1},q)},rippen,...riff,...(tiere?.bau(q)||[])]};

/* ================= Tiere und Wasserfläche ================= */
const herde=new T.Group();herde.visible=false;S.add(herde);
const tiere=self.meerestiere?.({T,herde,strassen:[road,byId.riffbogen].filter(Boolean),ground,rnd,WEITE});
/* Wasserfläche von unten: helle Wellen, die im Dunst verschwinden. In der Röhre sieht man durch die Öffnung den Himmel, aus der Tiefe nur noch Tageslicht */
 const tor=Array.from({length:8},()=>new T.Vector3(1e6,0,1e6));
 const flaeche=new T.Mesh(new T.CircleGeometry(240,40).rotateX(PI/2),new T.ShaderMaterial({transparent:true,uniforms:{tor:{value:tor},tauch,t:clock,c:{value:HAZE},day:U.day},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec3 w;uniform float t,tauch;uniform vec3 c,day;\n'+self.IM_ROHR+'\nvoid main(){bool rohr=imRohr(w);float hell=smoothstep(.35,.9,tauch);if(rohr&&hell<=0.)discard;vec2 p=w.xz*.16;float a=0.;for(int i=0;i<4;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.5+f*1.7),cos(p.x*1.2-t*.4+f*2.1))*.55;a+=1./abs(sin(p.x+p.y*.7+f)*7.+.6);}a=clamp(a*.42,0.,1.6);float d=length(w-cameraPosition),k=exp(-d*.013);gl_FragColor=vec4(mix(c,(vec3(.10,.50,.56)+vec3(.55,.75,.7)*a*a)*day,k),1.);if(rohr)gl_FragColor=vec4(vec3(.40,.72,.84)*day,hell);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 flaeche.position.y=-.02;flaeche.frustumCulled=false;flaeche.renderOrder=-1;herde.add(flaeche);
const api={bau,k:0,dach:0,farbe:new T.Color(),WEITE,tor};
/* Wo die Röhre durch die Wasserfläche stößt, je Ende acht Punkte auf ihrer Achse, vom Ufer bis der Scheitel tief genug liegt */
const tore=[1,-1].map(d=>{const i=d>0?road.P.findIndex(p=>p.y<.6):road.P.length-1-[...road.P].reverse().findIndex(p=>p.y<.6);let j=i;while(road.P[j].y>-7.5)j+=d;return tor.map((_,k)=>road.P[Math.round(i+(j-i)*k/7)])});
/* dach: 1, wenn die Kamera in der Röhre oder unter Wasser ist. Dort regnet und schneit es nicht. An beiden Enden beginnt die Röhre schon über Wasser */
const muendung=[];road.P.forEach(p=>{if(drin(p)&&p.y>-3)muendung.push(p)});
api.frame=(dt,e)=>{api.dach=e.y<-.5||muendung.some(p=>(p.x-e.x)**2+(p.z-e.z)**2<R*R&&e.y<p.y+R)?1:0;let b=tore[0];if((tore[1][1].x-e.x)**2+(tore[1][1].z-e.z)**2<(b[1].x-e.x)**2+(b[1].z-e.z)**2)b=tore[1];b.forEach((p,i)=>api.tor[i].copy(p));
 const k=api.k=tauch.value=smooth(-e.y,.3,5);if(e.y>=0){herde.visible=false;return 0}
 herde.visible=true;const t=clock.value,d=U.day.value;api.farbe.setRGB(FARBE.r*d.r,FARBE.g*d.g,FARBE.b*d.b).multiplyScalar(mix(1.5,1,smooth(-e.y,4,26)));
 flaeche.position.x=e.x;flaeche.position.z=e.z;
 tiere?.frame(e,t);
 return k};
return api};

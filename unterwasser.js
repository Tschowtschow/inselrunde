/* Die Unterwasserwelt zwischen Hauptinsel und Lagune: Glastunnel und Korallenriff. Die Tiere stehen in meerestiere.js, Korallen und Pflanzen in riff.js.
   Der Meeresgrund steht in welt.js (TIEFE), die Straßen tunnel und riffbogen in werkzeug/welt/plan.mjs. Alles am Rand der Straße entsteht wie überall in der weiten Welt erst beim Näherkommen.
     self.unterwasser(api)  liefert {bau(q),frame(dt,e),k,tor}
   bau(q): Glasröhre und Riff für ein Straßenstück. frame: Wasserfläche und Tiere, liefert k, 0 über Wasser und 1 in der Tiefe. tor: Hier schneidet die Röhre die Wasserfläche, dort lässt index.html das Meer weg */
self.unterwasser=({T,S,byId,ground,rnd,strip,place,merge,tint,noise,clock,HAZE,U,deko})=>{
const road=byId.tunnel;if(!road)return null;
const PI=Math.PI,V3=T.Vector3,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const FARBE=new T.Color(.02,.30,.38),WEITE=230; // Farbe des Wassers bei Tag und wie weit man darin sieht

/* ================= Röhre ================= */
const glas=new T.MeshPhongMaterial({color:0x9fe4ee,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false,shininess:90,specular:0x88ccdd}),
 stahl=new T.MeshLambertMaterial({color:0xdfe9ec,side:T.DoubleSide}),licht=new T.MeshBasicMaterial({color:0x9ff2ff,side:T.DoubleSide}),beton=new T.MeshLambertMaterial({color:0xb9b4a8,side:T.DoubleSide});
const R=6.3,bogen=(r,n=14)=>Array.from({length:n+1},(_,i)=>{const a=i/n*PI;return[-Math.cos(a)*r,Math.sin(a)*r*.94-.5,i/n]});
const rippe=[[(()=>{const g=new T.TorusGeometry(R,.13,6,22,PI);g.scale(1,.94,1).translate(0,-.5,0);return g})(),stahl]];
const oben=[[(()=>{const g=new T.RingGeometry(R-.1,R+1.5,24,1,0,PI);g.scale(1,.96,1).translate(0,-.5,0);return merge([tint(g.clone().translate(0,0,.6),'#b9b4a8'),tint(g.clone().translate(0,0,-.6),'#b9b4a8'),tint(new T.CylinderGeometry(R+1.5,R+1.5,1.2,24,1,true,-PI/2,PI).rotateX(PI/2).rotateZ(PI).scale(1,.96,1).translate(0,-.5,0),'#a8a296')])})(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})]];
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
/* Wasserfläche von unten: helle Wellen, die im Dunst verschwinden */
 const flaeche=new T.Mesh(new T.CircleGeometry(240,40).rotateX(PI/2),new T.ShaderMaterial({uniforms:{t:clock,c:{value:HAZE},day:U.day},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'varying vec3 w;uniform float t;uniform vec3 c,day;void main(){vec2 p=w.xz*.16;float a=0.;for(int i=0;i<4;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.5+f*1.7),cos(p.x*1.2-t*.4+f*2.1))*.55;a+=1./abs(sin(p.x+p.y*.7+f)*7.+.6);}a=clamp(a*.42,0.,1.6);float d=length(w-cameraPosition),k=exp(-d*.013);gl_FragColor=vec4(mix(c,(vec3(.10,.50,.56)+vec3(.55,.75,.7)*a*a)*day,k),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 flaeche.position.y=-.35;flaeche.frustumCulled=false;herde.add(flaeche);
const api={bau,k:0,farbe:new T.Color(),WEITE,tor:Array.from({length:3},()=>new T.Vector3(1e6,0,1e6))};
/* Wo die Röhre durch die Wasserfläche stößt, je Ende drei Punkte auf ihrer Achse */
const tore=[1,-1].map(d=>{const i=d>0?road.P.findIndex(p=>p.y<.6):road.P.length-1-[...road.P].reverse().findIndex(p=>p.y<.6);let j=i;while(road.P[j].y>-7.5)j+=d;return[road.P[i-d*2],road.P[i+j>>1],road.P[j]]});
api.frame=(dt,e)=>{let b=tore[0];if((tore[1][1].x-e.x)**2+(tore[1][1].z-e.z)**2<(b[1].x-e.x)**2+(b[1].z-e.z)**2)b=tore[1];b.forEach((p,i)=>api.tor[i].copy(p));
 const k=api.k=e.y<0?smooth(-e.y,.3,5):0;if(!k){herde.visible=false;return 0}
 herde.visible=true;const t=clock.value,d=U.day.value;api.farbe.setRGB(FARBE.r*d.r,FARBE.g*d.g,FARBE.b*d.b).multiplyScalar(mix(1.5,1,smooth(-e.y,4,26)));
 flaeche.position.x=e.x;flaeche.position.z=e.z;
 tiere?.frame(e,t);
 return k};
return api};

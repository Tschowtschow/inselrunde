/* Wetter je Gegend, Hitze und Trinken. Wie eine Wetterlage aussieht, steht in index.html unter SKIES, hier steht, wo sie vorkommt.

   self.klima           an(land,schnee,zeit) liefert je Wetterlage ihre Häufigkeit an einem Ort: land ist die Kennung aus LANDS, schnee 0 bis 1, zeit die Tageszeit
                        wuerfeln(k,nicht) wählt eine davon aus, dauer(id) sagt, wie viele Sekunden sie bleibt, tag(jetzt) wählt die nächste Tageszeit
   self.hitze(api)      frame(dt,q): Flimmern über der Straße, Schweiß auf der Haut und Schweißtropfen am Kinn. Alles zusammen höchstens zwei Zeichenaufrufe, und nur bei Bedarf
   self.durst(api)      tick(dt,q): lässt dich und Mitfahrer ab und zu trinken und seltener ein Gel oder einen Müsliriegel essen. Das ist reine Zierde und ändert nichts an der Fahrt */
{
const smooth=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},rand=(a,b)=>a+Math.random()*(b-a);

/* ================= Klima ================= */
const ART={
 mild:{heiter:4,wolken:3,regen:1.3,niesel:1,dunst:.8,nebel:.4},
 kueste:{heiter:2.5,wolken:3,regen:2,niesel:1.5,dunst:1,nebel:1},
 feucht:{heiter:2,wolken:1.8,regen:2,niesel:1.2,dunst:2,nebel:2},
 sued:{heiter:5,hitze:2.5,wolken:1.5,niesel:.5,dunst:.4,regen:.3},
 wueste:{hitze:6,heiter:3,wolken:.8},
 berg:{heiter:3.5,wolken:3,regen:1,niesel:.8,nebel:.9,dunst:.7},
 kalt:{heiter:2.5,wolken:2.5,schnee:4,nebel:.8,dunst:.8}};
/* Was hier nicht steht, ist mild */
const WO={kueste:'duenen fjordland trollstigen fjord asturien angliru',feucht:'dschungel riesenwald pilzwald teegarten kegelberge nebelberge wuling moor',
 sued:'reben lavendel pinien kalkkueste weissberg sacalobra poggio lagune ventoux',wueste:'duenen_ salzsee canyonland rot lavaland teide asche haleakala',
 berg:'hochland almen hochalpen gruenberge alpe glockner tourmalet galibier stelvio pordoi mortirolo zoncolan',kalt:'tundra eis'};
const LAND={};for(const a in WO)for(const l of WO[a].split(' '))LAND[l]=a;
const fertig=new Map(),an=(land,schnee,zeit)=>{const art=schnee>.5?'kalt':LAND[land]||'mild',key=art+zeit;let k=fertig.get(key);if(k)return k;k={...ART[art]};
 if(k.hitze&&zeit!=='tag'){const n=zeit==='nacht'?k.hitze:k.hitze/2;k.heiter+=n;if(!(k.hitze-=n))delete k.hitze} // die Sonne knallt vor allem mittags, nachts nie
 if(zeit==='morgen'){if(k.dunst)k.dunst*=2;if(k.nebel)k.nebel*=1.5}if(zeit==='nacht'&&k.nebel)k.nebel*=.5;
 fertig.set(key,k);return k};
const wuerfeln=(k,nicht)=>{const l=Object.entries(k).filter(([id])=>id!==nicht);let r=Math.random()*l.reduce((a,q)=>a+q[1],0);for(const[id,n]of l)if((r-=n)<0)return id;return l[0][0]};
const dauer=id=>['regen','nebel'].includes(id)?rand(170,300):rand(240,480);
const TAGE={morgen:2,tag:3,abend:2,nacht:1.3},tag=jetzt=>wuerfeln(TAGE,jetzt);
self.klima={an,wuerfeln,dauer,tag,ART,LAND};

/* ================= Hitze ================= */
self.hitze=({T,S,at,dirAt,clock,haze,schweiss,meins})=>{
/* Luftspiegelung: ein Band auf der Straße weit vorn, das den Himmel spiegelt. Es zeigt sich nur bei flachem Blick und löst sich beim Näherkommen auf */
const N=26,VON=38,BIS=260,pos=new Float32Array(N*6),lang=new Float32Array(N*4),ix=[];
for(let i=0;i<N;i++){const k=i/(N-1);lang.set([k,-1,k,1],i*4);if(i<N-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('l',new T.BufferAttribute(lang,2));g.setIndex(ix);
const band=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,uniforms:{t:clock,k:{value:0},c:{value:haze}},
 vertexShader:'attribute vec2 l;varying vec2 u;varying vec3 w;void main(){u=l;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t,k;uniform vec3 c;varying vec2 u;varying vec3 w;void main(){vec3 e=cameraPosition-w;float d=length(e),flach=e.y/d;
  float z=u.x*34.,q=sin(z*2.1-t*2.3+sin(u.y*3.+t*1.7)*.9)*.5+sin(z*4.7+t*3.1+u.y*2.)*.3+sin(z*.6-t*.5)*.45;
  float a=k*smoothstep(.085,.03,flach)*smoothstep(0.,.12,u.x)*smoothstep(1.,.8,u.x)*smoothstep(1.,.55,abs(u.y))*smoothstep(-.75,.7,q);
  if(a<.01)discard;gl_FragColor=vec4(c*1.12,a*.95);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));band.frustumCulled=false;band.visible=false;band.renderOrder=1;S.add(band);
/* Tropfen am Kinn: neun Punkte, die nacheinander fallen */
const M=9,tp=new Float32Array(M*3);for(let i=0;i<M;i++)tp.set([(i*.37)%1,(i*.61)%1,i/M],i*3);
const tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(tp,3));
const tropfen=new T.Points(tg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:clock,k:{value:0},v:{value:0},px:{value:900},o:{value:new T.Vector3()},r:{value:new T.Vector3()}},
 vertexShader:`uniform float t,k,v,px;uniform vec3 o,r;varying float a;void main(){float f=fract(t*.55+position.z+position.x),s=f*.62;
  vec3 q=o+vec3(-r.z,0.,r.x)*(position.x-.5)*.1-r*min(v,9.)*s*s*.35;q.y-=4.9*s*s;a=k*smoothstep(0.,.08,f)*smoothstep(1.,.8,f)*step(position.y,k);
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);gl_PointSize=clamp(px*.02/gl_Position.w,1.5,14.);}`,
 fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);float q=a*smoothstep(.5,.3,d);if(q<.03)discard;gl_FragColor=vec4(vec3(.82,.92,1.)*(1.-.35*smoothstep(.0,.4,d)),q*.85);}`}));
tropfen.frustumCulled=false;tropfen.visible=false;S.add(tropfen);
const p=new T.Vector3(),d=new T.Vector3();let nass=0;
return{get nass(){return nass},set nass(v){nass=v},
 frame(dt,q){const heiss=q.heat*(1-q.night);
  // Anstrengung, Hitze und Regen machen die Haut glänzend. Das baut sich über etwa eine Minute auf
  const ziel=Math.max(Math.min(1,heiss*.75+smooth(q.hart,.55,1.1)*.55),q.nass*.8);nass+=(ziel-nass)*Math.min(1,dt/(q.nass>ziel-.01?12:45));schweiss.value=nass;
  const m=tropfen.material.uniforms,an=q.an&&q.meiner&&heiss>.3&&nass>.55;tropfen.visible=an;if(an){d.set(0,0,1).applyEuler(q.g.rotation);m.k.value=smooth(nass,.5,1);m.v.value=q.v;m.px.value=meins()*1.2;m.r.value.copy(d);q.kopf.updateWorldMatrix(true,false);q.kopf.localToWorld(m.o.value.set(0,-.11,.06))}
  band.visible=q.an&&heiss>.02;if(!band.visible)return;band.material.uniforms.k.value=heiss;
  for(let i=0;i<N;i++){const s=q.d+VON+(BIS-VON)*Math.pow(i/(N-1),1.4);at(s,p);dirAt(s,d);const l=Math.hypot(d.x,d.z)||1,x=-d.z/l*3.1,z=d.x/l*3.1;pos.set([p.x+x,p.y+.07,p.z+z,p.x-x,p.y+.07,p.z-z],i*6)}g.attributes.position.needsUpdate=true}}};

/* ================= Durst ================= */
self.durst=({ride,ich,bots,seen,frei,bend})=>{
const einer=kann=>{const l=bots.filter(b=>b.r&&kann(b)&&!b.r.busy&&seen(b)&&frei(b)&&b.d-ride.d>-6&&b.d-ride.d<45&&b.v>2&&b.v<14);return l[Math.random()*l.length|0]?.r}; // ein Mitfahrer, den du gerade siehst
const pause=q=>q.heat>.5?rand(75,140):q.kalt>.5?rand(380,560):rand(200,340);
let rest=rand(50,90),andere=rand(12,25),hunger=rand(1000,1700),snack=rand(30,70),warm=false;
return{get rest(){return rest},set rest(v){rest=v},set andere(v){andere=v},get hunger(){return hunger},set hunger(v){hunger=v},set snack(v){snack=v},
 tick(dt,q){if(q.heat>.5!==warm){warm=!warm;if(warm)rest=Math.min(rest,rand(15,45))} // es ist gerade heiß geworden
  if(ride.v>2){rest-=dt;hunger-=dt}const me=ich();
  if(rest<=0||hunger<=0){const ruhig=!me.busy&&ride.v<14&&q.hart<1.05&&q.cad<105&&q.grade<9&&Math.abs(bend(ride.d+ride.v*2,ride.v))<.12; // nicht im Sprint, in der Abfahrt oder in der Kurve
   if(hunger<=0){if(ruhig){me.isst();hunger=rand(1200,1900);rest=Math.max(rest,rand(12,20))}else hunger=3} // du selbst isst nur alle 20 bis 30 Minuten, danach ein Schluck
   else if(ruhig){me.trinkt();rest=pause(q)}else rest=3}
  if((andere-=dt)<=0){andere=q.heat>.5?rand(9,20):rand(20,45);einer(b=>b.r.flasche)?.trinkt()}
  if((snack-=dt)<=0){snack=rand(35,80);einer(b=>b.r.isst)?.isst()}}}};
}

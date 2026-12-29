/* Power-ups: An manchen Straßen stehen violette Torbögen. Wer mit leeren Händen hindurchfährt, bekommt zufällig einen kurzen Vorteil und setzt ihn ein, wann er will.

   Ein Power-up ändert nur das Tempo im Spiel, nie deine Watt. Aufzeichnung, Export und Strava rechnen ohne ihn, siehe ride.echt in index.html.
   Wer eins einsetzt, fährt die laufende Runde und die angefangenen Anstiege außer Wertung: ride.lapKraft in lapDone() und ride.kraft in bergwertung.js.
   Aufheben allein kostet nichts. Runden mit Power-ups haben eine eigene Bestenliste in cfg.kraftzeiten.
   Während Missionen, Liga, Rundfahrt, Rivalenduell und Ausreißversuch gibt es keine, die Bögen sind dann weg.

   index.html ruft auf
     tick(dt, watt, steigung)  in jedem Schritt der Fahrt, vor der Physik. Liefert den laufenden Vorteil {power, kg, cda, pull} oder null
     frame(dt, auge, fahrer)   in jedem Bild, fahrer kommt aus rider(), stellt die Bögen und zeigt die Power-ups an den Rädern. Zuletzt aufrufen, weil es den Fahrer anhebt oder kippt
     use()                     setzt ein, was du hast. Liefert false, wenn da nichts ist
   Andere Teile
     race(an)                  im Rennen: true an, false aus, null danach wieder wie eingestellt. Leert den Vorrat, damit alle gleich starten
     aktiv                     wahr, solange ein Power-up wirkt. Dasselbe steht in ride.kraft
     auch(name, art)           zeigt ein Power-up an einem Mitfahrer, ohne Wirkung
     along(q)                  Meter der Bögen auf einer Strecke aus TOURS, aufsteigend */
self.powerups=api=>{
const{T,S,cfg,ride,live,konto,say,sound,at,dirAt,roads,gate,blocked,bots}=api;
const $=id=>document.getElementById(id),V3=T.Vector3,_p=new V3(),_d=new V3(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* power: Faktor auf die Kraft, kg: Änderung des Gewichts, cda: Faktor auf den Luftwiderstand, pull: Watt, die jemand anders beisteuert. gut(watt, steigung): lohnt es sich gerade? */
const KINDS={
 feder:{name:'Federleicht',info:'10 kg leichter, stark bergauf',secs:30,kg:-10,col:'#3f9e5a',gut:(w,g)=>g>3,icon:'M12 3a5 5.500 0 0 1 0 11a5 5.500 0 0 1 0-11M12 14l-1 2h2zM12 16c-2 2 2 3 0 5'},
 schwer:{name:'Schwergewicht',info:'30 kg schwerer, stark bergab',secs:30,kg:30,col:'#59636a',gut:(w,g)=>g<-2,icon:'M9 8a3 3 0 1 1 6 0M7 8h10l3 12H4z'},
 pfeil:{name:'Haifisch',info:'ein Viertel weniger Luftwiderstand',secs:30,cda:.75,col:'#2f7fc4',gut:(w,g)=>g<1&&ride.v>7,icon:'M5 17c1-7 5-12 13-13-3 4-3 9 0 13M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0'},
 lasso:{name:'Lasso',info:'zieht dich an den Vordermann',secs:25,col:'#c4552f',gut:()=>!!prey(),icon:'M12 3c5 0 8 2 8 4.500S17 12 12 12 4 10 4 7.500 7 3 12 3M8 11.500c0 4 6 3 6 6s-3 3.500-5 3.500'},
 turbo:{name:'Turbo',info:'20 Prozent mehr Kraft',secs:20,power:1.2,col:'#d43d6b',gut:w=>w>cfg.ftp*1.15,icon:'M12 2c4 3 5 8 3 13H9C7 10 8 5 12 2M9 12l-3 3v3l3-2M15 12l3 3v3l-3-2M12 18v4M12 8v.1'}};
/* Lasso: Wer eingefangen ist, zieht mit bis zu PULL Watt und nimmt den Wind weg. Es reicht REACH Meter weit und springt weiter, sobald du vorbei bist */
const REACH=35,PULL=60;let caught=null;
const group=new WeakMap(),inGroup=m=>{let b=group.get(m);if(!b)group.set(m,b={m,get name(){return m.name},get d(){return m.d},r:{g:new T.Object3D()}});return b}; // die Tempogruppe zeichnet alle auf einmal, deshalb hat dort niemand ein eigenes Modell
const prey=()=>{let o=null,best=1e9;const test=(b,d)=>{const g=d-ride.d,far=Math.abs(g-10);if(g>2.5&&g<REACH&&far<best){best=far;o=b}}; // am liebsten jemand gut 10 Meter weiter vorn, dann lohnt sich der Zug
 for(const b of bots)if(b.r.g.visible)test(b,b.d);for(const m of api.group())test(m,m.d);return o&&!o.r?inGroup(o):o};
const COINS=15,LUCK=.15,ROLL=1.1; // Münzen statt Power-up, wie oft, Sekunden Auslosung
const any=a=>a[Math.random()*a.length|0];
/* Federleicht und Schwergewicht gibt es nur, wenn sie sich bald lohnen: Steigt oder fällt die Straße in den nächsten 3 km irgendwo auf 400 m um m Meter? */
const ahead=m=>{for(let d=ride.d;d<ride.d+3000;d+=100){const a=at(d,_p).y,h=at(d+400,_p).y-a;if(m>0?h>m:h<m)return true}return false},NEED={feder:16,schwer:-10};

/* ================= Wo die Bögen stehen ==========   Fest in der Welt, etwa alle GAP Meter je Straße und nie an Kreuzungen, anderen Bögen, Häusern oder Brücken */
const GAP=2600,SHORT=1400,TILE=100;
let sites=null,tiles=null;const cell=(x,z)=>Math.floor(x/TILE)*1e5+Math.floor(z/TILE);
const fits=(r,i)=>{const p=r.P[i],a=r.P[i-3],b=r.P[i+3];if(!a||!b||r.deck&&i>r.deck[0]-12&&i<r.deck[1]+12)return null;
 const x=b.x-a.x,z=b.z-a.z,l=Math.hypot(x,z);if(!l||Math.abs(b.y-a.y)/l>.09)return null;const dx=x/l,dz=z/l;
 for(const s of[-1,1])if(blocked(p.x-dz*s*6.2,p.z+dx*s*6.2,p))return null;return{x:p.x,y:p.y,z:p.z,dx,dz}};
const place=()=>{if(sites)return;sites=[];tiles=new Map();
 for(const r of roads){const len=r.N*r.STEP;if(len<SHORT)continue;const n=Math.max(1,Math.round(len/GAP));
  for(let k=0;k<n;k++){const mid=Math.round((k+.5)*r.N/n),most=Math.floor(r.N/n*.4);let s=null;
   for(let o=0;o<most&&!s;o+=8)s=fits(r,mid+o)||fits(r,mid-o);
   if(s&&!sites.some(q=>Math.hypot(q.x-s.x,q.z-s.z)<700))sites.push(s)}}
 for(const s of sites){const k=cell(s.x,s.z);tiles.has(k)?tiles.get(k).push(s):tiles.set(k,[s])}};
const around=(x,z)=>{const o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=tiles.get(cell(x+a*TILE,z+b*TILE));if(l)o.push(...l)}return o};
const along=q=>{place();if(q.bows_)return q.bows_;const o=[];for(const s of sites){let m=49,k=-1;q.P.forEach((p,i)=>{const d=(p.x-s.x)**2+(p.z-s.z)**2;if(d<m&&Math.abs(p.y-s.y)<5){m=d;k=i}});if(k>=0)o.push(k*q.STEP)}return q.bows_=o.sort((a,b)=>a-b)};

/* ================= Zustand ================= */
let have=null,rolling=null,on=null,left=0,forced=null,told=false,last=0,sides=new Map(),w_=0,g_=0; // have: im Vorrat, rolling: {t, kind} wird ausgelost, on: läuft gerade, sides: Abstand zu den nahen Bögen im letzten Schritt
const allowed=()=>forced??(cfg.powerups&&cfg.wettkampf!==false&&!api.busy());
const clear=()=>{have=rolling=on=caught=null;left=0;sides=new Map()};
const race=v=>{forced=v;clear();show()};
function pick(){
 if(have||rolling)return; // wer noch eins hat, fährt einfach durch
 if(live.trainer&&!ride.test&&Math.random()<LUCK){const n=konto.earn(COINS,'Torbogen');if(n){sound.ping('rekord');shower=2.6;say('Münzregen am Torbogen: +'+n+' Münzen.',3500);return}}
 rolling={t:ROLL,kind:any(Object.keys(KINDS).filter(k=>!NEED[k]||ahead(NEED[k])))};sound.ping('schritt')}
function use(){
 if(!have||on||api.paused()||api.lobby()||!allowed())return false;
 if(have==='lasso'&&!(caught=prey())){say('Niemand in Wurfweite. Das Lasso reicht '+REACH+' Meter nach vorn.',3500);return true}
 on=have;have=null;const k=KINDS[on];left=k.secs;NOISE[on]();mine=rig(mine,on);
 const first=!ride.lapKraft;ride.kraft=ride.lapKraft=true;say(k.name+': '+(caught?caught.name+' ist eingefangen und zieht dich.':k.secs+' Sekunden lang '+k.info+'.')+(first&&api.timed()?' Diese Runde zählt nicht als Bestzeit.':''),4000);show();return true}
function tick(dt,w,g){
 if(ride.t<last){clear();told=false}last=ride.t;w_=w;g_=g; // neue Fahrt
 if(!allowed()){on=rolling=caught=null;ride.kraft=false;sides.clear();return null}
 place();at(ride.d,_p);dirAt(ride.d,_d);const now=new Map();
 for(const s of around(_p.x,_p.z)){const x=s.x-_p.x,z=s.z-_p.z,f=x*_d.x+z*_d.z;if(Math.abs(f)>40||Math.abs(x*_d.z-z*_d.x)>7||Math.abs(s.y-_p.y)>6)continue;now.set(s,f);if(sides.get(s)>0&&f<=0)pick()}
 sides=now;
 if(rolling&&(rolling.t-=dt)<=0){have=rolling.kind;rolling=null;sound.ping('gang');if(!told){told=true;say('Power-up: '+KINDS[have].name+'! Heb es auf oder setz es gleich ein, '+(matchMedia('(hover:none)').matches?'mit einem Tipp auf das Symbol.':'mit P oder einem Klick.'),7000)}}
 if(on==='lasso'){const g=caught.d-ride.d;if(g<1.2||g>REACH+12||!caught.r.g.visible){caught=prey();if(caught)NOISE.lasso();else left=0}} // vorbei oder gerissen: auf zum Nächsten
 if(on&&(left-=dt)<=0){on=caught=null;sound.ping('gang')}
 ride.kraft=!!on;if(!on)return null;return on==='lasso'?{cda:.55,pull:PULL*clamp((caught.d-ride.d-2)/6,0,1)}:KINDS[on]}

/* ================= Anzeige ================= */
document.head.append(Object.assign(document.createElement('style'),{textContent:`.left{display:grid;gap:8px;justify-items:start;pointer-events:none}.left>*{pointer-events:auto}
#kraft{--c:#6b3fc4;position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 14px 6px 8px;border-radius:14px;border:3px solid var(--c);background:var(--paper);color:var(--ink);text-align:left;font-size:17px;line-height:1.15}#kraft[hidden]{display:none}
#kraft svg{flex:none;width:40px;height:40px;padding:7px;border-radius:50%;background:var(--c);fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}#kraft b,#kraft small{display:block}#kraft small{font-size:14px;font-weight:500}
#kraft i{position:absolute;left:0;bottom:0;height:6px;width:100%;transform-origin:0 0;background:var(--c)}
@media(prefers-reduced-motion:no-preference){#kraft.gut{animation:kraft 1s ease-in-out infinite alternate}@keyframes kraft{to{box-shadow:0 0 0 7px color-mix(in srgb,var(--c) 45%,transparent)}}}
@media(max-height:480px){.left{grid-auto-flow:column;align-items:start}#kraft{min-height:44px;padding:3px 10px 3px 5px;font-size:15px}#kraft svg{width:32px;height:32px;padding:5px}#kraft small{display:none}}`}));
const box=Object.assign(document.createElement('button'),{id:'kraft',type:'button',hidden:true});box.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span><b></b><small></small></span><i hidden></i>';
const[svg,label,bar]=box.children,path=svg.firstChild,[name,sub]=label.children;$('hud').querySelector('.left').append(box);box.onclick=()=>{use();box.blur()};
const text=(e,s)=>{if(e.textContent!==s)e.textContent=s};
function show(){
 const id=on||have||rolling&&Object.keys(KINDS)[Math.floor(rolling.t*9)%5];box.hidden=!id||!allowed()||api.lobby();if(box.hidden)return;
 const k=KINDS[id];box.style.setProperty('--c',k.col);if(path.getAttribute('d')!==k.icon)path.setAttribute('d',k.icon);
 text(name,rolling&&!on?'Power-up …':k.name);text(sub,on?'noch '+Math.ceil(left)+' s':rolling?'':k.info+(matchMedia('(hover:none)').matches?'':' · Taste P'));
 bar.hidden=!on;if(on)bar.style.transform='scaleX('+clamp(left/k.secs,0,1)+')';box.classList.toggle('gut',!on&&!!have&&k.gut(w_,g_));box.disabled=!have||!!on;
 box.setAttribute('aria-label',on?k.name+' wirkt':have?k.name+' einsetzen, '+k.info:'Power-up wird ausgelost')}

/* ================= In der Welt ==========   Fünf Bögen reichen, sie stehen immer an den nächsten Plätzen. In der Ferne wachsen sie langsam, damit keiner aufploppt */
const FAR=1000,NEAR=750,bow=gate(0,'POWER-UP','#6b3fc4'),bows=[bow,...Array.from({length:4},()=>{const b=bow.clone();S.add(b);return b})];for(const b of bows)b.visible=false;

/* ================= Was man sieht ==========   Jedes Power-up hängt sichtbar am Rad. MAKE baut ein Teil einmal, danach wird es wiederverwendet.
   Maße wie in fahrer.js: z nach vorn, Boden bei 0, Sattel bei 0.92/-0.3, Lenker bei 0.97/0.46, Räder bei -0.5 und 0.52.
   step(q) bekommt {t: Sekunden seit dem Einsatz, u: 0 bis 1 beim Anfang, out: 0 bis 1 beim Abgang, v, dt, g: Fahrer} und liefert {up, pitch, flat}: Meter nach oben, Neigung nach hinten, Stauchung */
const PI=Math.PI,std=(c,o={})=>api.std(c,{roughness:.45,...o}),mesh=(p,geo,m,x=0,y=0,z=0)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;p.add(q);return q};
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},boing=t=>t<=0?0:t>=1?1:1-Math.exp(-6*t)*Math.cos(12*t),iron=()=>std(0x77838b,{metalness:.25,roughness:.42});
const rod=(q,a,b,r)=>{q.position.copy(a).add(b).multiplyScalar(.5);_p.subVectors(b,a);const l=_p.length();q.quaternion.setFromUnitVectors(UP,_p.divideScalar(l||1));q.scale.set(r,l,r)},UP=new V3(0,1,0),_a=new V3(),_b=new V3(),_m=new T.Matrix4(),_q=new T.Object3D();
/* Hängt ein Teil an einen Knochen, damit es jede Bewegung mitmacht. Ohne Knochen bleibt es am Rad */
const an=(o,bone,p,y=0,z=0)=>{const h=bone||p;if(o.parent===h)return;h.add(o);o.position.set(0,bone?y:0,bone?z:0)};
const swarm=(p,geo,m,n)=>{const q=new T.InstancedMesh(geo,m,n);q.frustumCulled=false;p.add(q);return q},setAt=(q,i)=>{_q.updateMatrix();q.setMatrixAt(i,_q.matrix)};
/* Cowboyhut, sitzt über dem Helm: Krempe seitlich hochgebogen, Krone oben eingedrückt. Ursprung am unteren Rand der Krone */
const hut=()=>{const G=new T.Group(),felt=std(0x8a5a30,{roughness:.85,side:T.DoubleSide}),turn=pts=>new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),36);
 const g=turn([[.236,.004],[.24,0],[.2,-.004],[.15,-.004],[.121,0],[.119,.06],[.112,.13],[.1,.165],[.075,.182],[.04,.186],[.001,.186]]),a=g.attributes.position;
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),r=Math.hypot(x,z),out=clamp((r-.125)/.115,0,1),top=clamp((y-.11)/.07,0,1);a.setXYZ(i,x*(1-.16*top*clamp(z/.1,0,1)),y+out*out*(.085*(x/(r||1))**2-.022)-top*.045*Math.exp(-((x/.04)**2)),z*1.27)}g.computeVertexNormals();mesh(G,g,felt);
 const b=mesh(G,turn([[.1215,.004],[.1235,.006],[.1225,.034],[.1205,.036]]),std(0x3a2416,{side:T.DoubleSide}));b.scale.z=1.27;b.castShadow=false;return G};
const MAKE={
 /* Fünf Luftballons heben das Rad an, er tritt in der Luft weiter. Am Ende reißen sie sich los */
 feder(p){const cols=[0xe8483c,0xf7c62f,0x3f9e5a,0x2f7fc4,0xd43d6b],B=cols.map((c,i)=>{const g=new T.Group(),m=std(c,{roughness:.22});const b=mesh(g,new T.SphereGeometry(.24,20,14),m);b.scale.y=1.18;mesh(g,new T.ConeGeometry(.045,.07,10),m,0,-.3,0);p.add(g);
   const s=mesh(p,new T.CylinderGeometry(1,1,1,5),std(0xf4f2ea));s.castShadow=false;const back=i<3;return{g,s,foot:new V3(0,back?.9:.98,back?-.42:.5),x:[-.34,.02,.36,-.24,.26][i],y:[1.9,2.25,1.95,1.75,2][i],z:back?-.75:.65,ph:i*1.7}});
  return q=>{for(const b of B){const w=Math.sin(q.t*1.7+b.ph),o=q.out;b.g.position.set(b.x*(.3+.7*q.u)+w*.05+o*o*b.x*3,b.foot.y+(b.y-b.foot.y)*boing(q.t/1.2)+w*.05+o*o*5,b.z-Math.min(.35,q.v*.025)-o*o*2);b.g.rotation.set(-.12,0,w*.12);b.g.scale.setScalar(Math.max(.05,q.u));
    _a.copy(b.foot);if(o)_a.lerpVectors(b.foot,_a.copy(b.g.position).setY(b.g.position.y-1),ease(o*4));_b.copy(b.g.position);_b.y-=.32*b.g.scale.y;rod(b.s,_a,_b,.004)}
   const h=ease(q.t/1.4)*(1-ease(q.out*2));return{up:h*(.42+.07*Math.sin(q.t*2.1)),pitch:h*.07*Math.sin(q.t*1.3),flat:0}}},
 /* Ein Amboss fällt auf den Gepäckträger, Kugelhanteln baumeln am Lenker, das Rad geht in die Knie */
 schwer(p){const m=iron(),A=new T.Group();mesh(A,new T.BoxGeometry(.3,.13,.62),m,0,.34,0);mesh(A,new T.BoxGeometry(.18,.18,.28),m,0,.2,0);mesh(A,new T.BoxGeometry(.34,.1,.46),m,0,.05,0);mesh(A,new T.ConeGeometry(.12,.34,14).rotateX(-PI/2).scale(1,.62,1),m,0,.36,-.46);p.add(A);
  const T_=new T.Group();for(const s of[-1,1]){const h=mesh(T_,new T.CylinderGeometry(1,1,1,8),m);rod(h,_a.set(s*.06,.36,-.51),_b.set(s*.08,.965,-.74),.011)}mesh(T_,new T.BoxGeometry(.2,.018,.52),m,0,.968,-.8);p.add(T_); // Gepäckträger
  const face=api.sign?.('30 KG');if(face)for(const s of[-1,1]){const f=mesh(A,new T.PlaneGeometry(.5,.13),face,s*.152,.34,0);f.rotation.y=s*PI/2;f.castShadow=false}
  const red=std(0xc93a2c,{roughness:.35}),K=[-1,1].map(s=>{const g=new T.Group();mesh(g,new T.SphereGeometry(.15,18,12),red,0,-.36,0);const h=mesh(g,new T.TorusGeometry(.075,.022,8,18),m,0,-.2,0);h.scale.y=1.15;mesh(g,new T.CylinderGeometry(.008,.008,.14,6),m,0,-.06,0);g.position.set(s*.27,.94,.48);p.add(g);return g});let hit=false;
  return q=>{if(q.t<.1)hit=false;T_.visible=q.out<.5;T_.scale.setScalar(Math.max(.01,ease(q.t/.25)));const f=Math.min(1,(q.t/.42)**2),y=.98+(1-f)*3,o=q.out;if(f===1&&!hit&&q.t<1){hit=true;if(q.mine)CLANG()}A.position.set(o*o*1.1,Math.max(.02,y-o*o*3.2),-.82-o*o*1.5);A.rotation.z=-o*2.4;const b=q.t-.42;
   K.forEach((k,i)=>{k.scale.setScalar(Math.max(.01,q.u*(1-ease(o*2))));k.rotation.set(.2*Math.sin(q.t*4+i)+Math.min(.3,q.v*.012),0,(i?1:-1)*.1+.1*Math.sin(q.t*3.1+i*2))});
   const s=b>0?1-Math.exp(-5*b)*Math.cos(18*b):0,k=1-ease(o*2);return{up:0,pitch:s*k*.045,flat:s*k*.11}}},
 /* Haiflossen an Rücken und Seiten, Schwanzflosse am Sattel und Windstreifen, die vorbeiziehen */
 pfeil(p){const m=std(0x8fb0c4,{roughness:.35}),fin=(w,h,d,sweep)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.quadraticCurveTo(-w*.1-sweep*.4,h*.75,-w/2-sweep,h);s.quadraticCurveTo(w*.35-sweep*.2,h*.7,w/2,0);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:12});return g.translate(0,0,-d/2).rotateY(-PI/2)};
  const R=new T.Group(),F=mesh(R,fin(.5,.6,.06,.14),m,0,1.33,.02),H=new T.Group(),side=[-1,1].map(s=>{const f=mesh(R,fin(.34,.62,.05,.2),m,s*.15,1.12,.02);f.rotation.order='YXZ';f.userData.s=s;return f});F.rotation.x=-.5;for(const s of[1,-1]){const f=mesh(H,fin(.24,.46,.05,.16),m);f.rotation.x=s>0?-.35:PI+.35}H.position.set(0,.98,-.72);p.add(H);p.userData.more=[R];mesh(H,new T.ConeGeometry(.09,.5,12).rotateX(-PI/2),m,0,0,.2);
  const W=swarm(p,new T.BoxGeometry(.012,.012,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false}),16),S_=Array.from({length:16},(_,i)=>({a:i*2.4,r:.55+(i%4)*.16,z:i*.31}));
  return q=>{an(R,q.r?.koerper?.rumpf,p,-.985,.235);const k=q.u*(1-ease(q.out*2));F.scale.setScalar(Math.max(.01,boing(q.t/.9)*(1-ease(q.out*2))));H.scale.setScalar(F.scale.x);side.forEach(f=>{f.scale.copy(F.scale);f.rotation.z=-f.userData.s*(1.75+.16*Math.sin(q.t*3.5))});H.rotation.y=.4*Math.sin(q.t*7);F.rotation.z=.05*Math.sin(q.t*7+1);
   S_.forEach((s,i)=>{s.z-=q.dt*(4+q.v*.9);if(s.z<-2.6)s.z+=5;_q.position.set(Math.cos(s.a)*s.r,.95+Math.sin(s.a)*s.r*.9,s.z);_q.rotation.set(0,0,0);_q.scale.set(1,1,Math.max(.01,k*(.4+(i%3)*.25)));setAt(W,i)});W.instanceMatrix.needsUpdate=true;return{up:0,pitch:-.02*k,flat:.02*k}}},
 /* Zwei Feuerwerksraketen am Sattel. Das Vorderrad steigt, hinten bleiben Rauchwölkchen zurück */
 turbo(p){const red=std(0xd8402b),cream=std(0xf7f3ea),fire=new T.MeshBasicMaterial({color:0xffb02e}),core=new T.MeshBasicMaterial({color:0xfff3b0}),R=new T.Group(),fl=[];
  for(const s of[-1,1]){const g=new T.Group();g.position.x=s*.17;mesh(g,new T.CylinderGeometry(.085,.085,.5,16).rotateX(PI/2),red);mesh(g,new T.CylinderGeometry(.088,.088,.09,16).rotateX(PI/2),cream,0,0,.08);mesh(g,new T.ConeGeometry(.095,.2,16).rotateX(PI/2),cream,0,0,.35);
   for(let i=0;i<3;i++){const h=new T.Group();h.rotation.z=i*PI*2/3+(s>0?PI/3:0);mesh(h,new T.BoxGeometry(.015,.12,.16),cream,0,.12,-.18);g.add(h)}
   for(const[m,r,l]of[[fire,.075,.55],[core,.042,.34]]){const f=mesh(g,new T.ConeGeometry(r,l,12).rotateX(-PI/2).translate(0,0,-l/2),m,0,0,-.25);f.castShadow=false;fl.push(f)}R.add(g)}
  R.position.set(0,.72,-.5);R.rotation.x=-.06;p.add(R);const n=18,D=swarm(S,new T.SphereGeometry(.15,10,8),new T.MeshBasicMaterial({color:0xf2efe8,transparent:true,opacity:.62,depthWrite:false}),n),P=Array.from({length:n},()=>({a:9,p:new V3()}));let at_=0,k=0;p.userData.more=[D];
  return q=>{const on=1-ease(q.out*3);R.scale.setScalar(Math.max(.01,q.u*(1-ease(q.out*1.5))));fl.forEach((f,i)=>f.scale.set(1,1,Math.max(.01,on*(.75+.35*Math.sin(q.t*41+i*2)+.2*Math.sin(q.t*67+i)))));
   if((at_+=q.dt)>.035&&on>.2){at_=0;const o=P[k++%n];o.a=0;o.p.set((k%2-.5)*.34,.7,-1.1).applyMatrix4(p.matrixWorld)}
   P.forEach((o,i)=>{o.a+=q.dt;_q.position.copy(o.p);_q.position.y+=o.a*.4;_q.rotation.set(0,0,0);_q.scale.setScalar(o.a<.5?Math.sin(o.a/.5*PI)*(.7+o.a)+.001:0);setAt(D,i)});D.instanceMatrix.needsUpdate=true;
   const w=q.u*on;return{up:0,pitch:w*(.13+.02*Math.sin(q.t*9)),flat:0}}},
 /* Das Lasso kreist über dem Kopf, fliegt nach vorn und legt sich um den Vordermann */
 lasso(p){const m=std(0xe3b25a,{roughness:.8}),n=18,RAD=.34,rope=swarm(S,new T.CylinderGeometry(.017,.017,1,6),m,n),L=mesh(S,new T.TorusGeometry(RAD,.02,8,36).rotateX(PI/2),m),hat=hut();p.userData.more=[rope,L,hat];rope.castShadow=true;let who=null,since=0;
  const was=new V3(),A=new V3(),B=new V3(),q0=new T.Quaternion(),q1=new T.Quaternion(),tilt=new T.Quaternion().setFromUnitVectors(UP,new V3(0,.68,.73)),e=new T.Euler();
  return q=>{const b=q.mine?caught:q.prey,o=ease(q.out*2),bone=q.r?.koerper?.kopf;if(q.t<.1&&!q.out)who=null;if(b&&b!==who){who=b;since=q.t;if(q.r?.koerper&&!q.r.busy)q.r.emote('lasso')}if(who?.m)api.put(who.r,who.m.d,who.m.x,0);
   const g=who?.r.g,t=q.t-since,fly=ease((t-.95)/.45),a=q.t*11,k=p.scale.x;
   an(hat,bone,p);const up=Math.max(.01,boing(q.t/.7)*(1-o));hat.position.set(0,bone?.066:1.62,bone?-.01:.31);hat.scale.setScalar(up*(bone?.userData.k||1));if(bone)bone.userData.hut=.15*Math.min(1,up);
   if(q.r?.hand)q.r.hand(-1,_a);else _a.set(-.22,.98,.5).applyMatrix4(p.matrixWorld);
   // Schlinge: kreist über der Hand, fliegt und legt sich dann um den Oberkörper
   _b.copy(_a);_b.y=Math.max(_a.y+.12,p.position.y+2.02*k);_b.x+=Math.cos(a)*.26;_b.z+=Math.sin(a)*.26;q0.setFromEuler(e.set(.22*Math.sin(a),0,-.22*Math.cos(a)));let size=1;
   if(g&&fly){const r=who.r.koerper?.rumpf;if(r){r.updateWorldMatrix(true,false);r.localToWorld(was.set(0,.24,.2));r.getWorldQuaternion(q1).multiply(tilt)}else{g.updateMatrix();was.set(0,1.12,-.05).applyMatrix4(g.matrix);q1.copy(g.quaternion)}_b.lerp(was,fly);q0.slerp(q1,fly);size=1-(r?.32:0)*fly}
   _b.y+=Math.sin(fly*PI)*1.1;size*=Math.max(.01,q.u*(1-o));L.position.copy(_b);L.quaternion.copy(q0);L.scale.setScalar(size);
   // Das Seil endet am Rand der Schlinge, nicht in ihrer Mitte
   B.subVectors(_a,_b);A.copy(UP).applyQuaternion(q0);B.addScaledVector(A,-B.dot(A));if(B.lengthSq()>1e-6)_b.addScaledVector(B.normalize(),RAD*size);
   const far=_a.distanceTo(_b),sag=fly*(.05+far*.02*(1+Math.sin(q.t*3)*.4)),pt=(f,v)=>{v.lerpVectors(_a,_b,f*(1-o));v.y-=Math.sin(f*PI)*sag+o*f*.6;return v};
   pt(0,A);for(let i=0;i<n;i++){pt((i+1)/n,B);rod(_q,A,B,Math.max(.01,q.u*(1-o)));setAt(rope,i);A.copy(B)}rope.instanceMatrix.needsUpdate=true;
   return{up:0,pitch:fly*(1-o)*-.03,flat:0}}}};
/* Töne: [Wellenform, von Hz, bis Hz, ab Sekunde, Länge, Lautstärke] */
const play=l=>l.forEach(q=>sound.tone(...q)),CLANG=()=>play([['triangle',190,60,0,.35,.3],['square',1250,1180,0,.7,.05],['sine',2130,2080,0,.9,.06]]);
const NOISE={feder:()=>play([0,.12,.24,.36,.48].map((t,i)=>['sine',300+i*90,620+i*120,t,.16,.09])),schwer:()=>play([['sine',1500,260,0,.42,.07]]),pfeil:()=>play([[0,82,82],[.32,87,87],[.64,82,82],[.86,87,87]].map(([t,a,b])=>['sawtooth',a,b,t,.2,.12])),
 lasso:()=>play([['sine',420,900,0,.2,.06],['sine',420,900,.25,.2,.06],['sine',420,900,.5,.2,.06],['triangle',900,240,.78,.35,.12]]),turbo:()=>play([['sawtooth',70,420,0,.9,.08],['triangle',200,1500,0,.9,.08]])};
/* Ein Teil am Rad: für dich und für einen Mitfahrer. Beide laufen nach dem Ende noch OUT Sekunden weiter */
const OUT=1.6,store={};let mine=null,theirs=null;
const hide=r=>{if(!r)return;for(const q of[r.p,...(r.p.userData.more||[])])q.visible=false;if(r.host)r.host.scale.y=1;const h=r.p.userData.more?.find(q=>q.parent?.userData.hut);if(h)h.parent.userData.hut=0};
const rig=(old,kind,b=null)=>{hide(old);const key=kind+(b?'+':'');const r=store[key]??=(()=>{const p=new T.Group();S.add(p);return{kind,p,step:MAKE[kind](p)}})();return Object.assign(r,{t:0,out:0,b,host:null})};
const auch=(name,kind)=>{const b=bots.find(b=>b.name===name&&b.r.g.visible);if(b&&KINDS[kind])theirs=Object.assign(rig(theirs,kind,b),{left:KINDS[kind].secs*.5})};
const legen=(p,f)=>{p.position.copy(f.g.position);p.quaternion.copy(f.g.quaternion);if(f.wiege)p.quaternion.multiply(f.wiege.quaternion)}; // schwankt mit dem Rad
function wear(r,dt,f,k,v,go){ // stellt ein Teil an den Fahrer f und bewegt ihn. go: wirkt es noch?
 const g=f?.g; r.t+=dt;if(!go)r.out+=dt/OUT;if(r.out>=1||!g){hide(r);return null}const see=g.visible;if(r.host&&r.host!==g)r.host.scale.y=1;r.host=g;
 r.p.visible=see;for(const q of r.p.userData.more||[])q.visible=true;legen(r.p,f);r.p.scale.setScalar(k);r.p.updateMatrixWorld();
 const o=r.step({t:r.t,u:ease(r.t/.5),out:r.out,v,dt,r:f,mine:!r.b,prey:r.b&&bots.find(b=>b!==r.b&&b.d>r.b.d+2.5&&b.d<r.b.d+REACH&&b.r.g.visible)});
 g.position.y+=o.up+Math.max(0,o.pitch)*.5;g.rotation.x-=o.pitch;g.scale.y=1-o.flat;legen(r.p,f);r.p.scale.y=k*(1-o.flat);return r}
/* Münzregen */
let shower=0,gold=null;const rain=(dt,g)=>{if(shower<=0){if(gold)gold.visible=false;return}shower-=dt;const n=26,t=2.6-shower;gold??=swarm(S,new T.CylinderGeometry(.09,.09,.025,18).rotateX(PI/2),std(0xf7c62f,{metalness:.55,roughness:.3,emissive:0x6b4a00}),n);gold.visible=true;
 for(let i=0;i<n;i++){const s=t-i*.045,f=Math.max(0,s),y=3.4-4.9*f*f,b=f-.8;_q.position.set(Math.sin(i*2.4)*(.35+i%5*.2),b>0?Math.abs(Math.sin(b*6))*.45*Math.exp(-2.2*b)+.06:Math.max(.06,y),Math.cos(i*2.4)*(.35+i%5*.2)+.3).applyMatrix4(g.matrix);_q.rotation.set(f*7+i,f*5,0);_q.scale.setScalar(s<0||t>2.2&&i%2||t>2.45?0:1);setAt(gold,i)}gold.instanceMatrix.needsUpdate=true};
let lookT=1,showT=1,close=[],g_t=0;
function frame(dt,eye,me){
 if(!sites){if(api.lobby())return;place()}
 if((lookT+=dt)>.4){lookT=0;close=allowed()?sites.map(s=>[Math.hypot(s.x-eye.x,s.z-eye.z),s]).filter(q=>q[0]<FAR).sort((a,b)=>a[0]-b[0]).slice(0,bows.length).map(q=>q[1]):[];
  bows.forEach((b,i)=>{const s=close[i];if(!s)return;b.position.set(s.x,s.y,s.z);b.rotation.y=Math.atan2(s.dx,s.dz)})}
 bows.forEach((b,i)=>{const s=close[i];b.visible=!!s;if(s)b.scale.setScalar(clamp((FAR-Math.hypot(s.x-eye.x,s.z-eye.z))/(FAR-NEAR),.01,1))});
 g_t=api.paused()?0:dt;me.g.updateMatrix();rain(g_t,me.g);
 if(mine)mine=api.lobby()?(hide(mine),null):wear(mine,g_t,me,api.size(),ride.v,on===mine.kind);
 if(theirs)theirs=api.lobby()?(hide(theirs),null):wear(theirs,g_t,theirs.b.r.g.visible?theirs.b.r:null,theirs.b.r.k||1,theirs.b.v,(theirs.left-=g_t)>0);
 if((showT+=dt)>.1){showT=0;show()}}
return{KINDS,auch,rain(){shower=2.6},tick,frame,use,race,along,get have(){return have},set have(v){have=v},get on(){return on},get aktiv(){return!!on},get rest(){return left},get sites(){place();return sites},get power(){return on&&KINDS[on].power||1}}};

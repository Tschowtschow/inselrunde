/* Power-ups: An manchen Straßen stehen violette Torbögen. Wer mit leeren Händen hindurchfährt, bekommt zufällig einen kurzen Vorteil und setzt ihn ein, wann er will.

   Ein Power-up ändert nur das Tempo im Spiel, nie deine Watt. Aufzeichnung, Export und Strava rechnen ohne ihn, siehe ride.echt in index.html.
   Wer eins einsetzt, fährt die laufende Runde und die angefangenen Anstiege außer Wertung: ride.lapKraft in lapDone() und ride.kraft in bergwertung.js.
   Aufheben allein kostet nichts. Runden mit Power-ups haben eine eigene Bestenliste in cfg.kraftzeiten.
   Während Missionen, Liga, Rundfahrt, Rivalenduell und Ausreißversuch gibt es keine, die Bögen sind dann weg.

   index.html ruft auf
     tick(dt, watt, steigung)  in jedem Schritt der Fahrt, vor der Physik. Liefert den laufenden Vorteil {power, kg, cda, draft} oder null
     frame(dt, auge, fahrer)   in jedem Bild, stellt die Bögen und den Ring unter dem Rad
     use()                     setzt ein, was du hast. Liefert false, wenn da nichts ist
   Andere Teile
     race(an)                  im Rennen: true an, false aus, null danach wieder wie eingestellt. Leert den Vorrat, damit alle gleich starten
     aktiv                     wahr, solange ein Power-up wirkt. Dasselbe steht in ride.kraft
     along(q)                  Meter der Bögen auf einer Strecke aus TOURS, aufsteigend */
self.powerups=api=>{
const{T,S,cfg,ride,live,konto,say,sound,at,dirAt,roads,gate,blocked,bots}=api;
const $=id=>document.getElementById(id),V3=T.Vector3,_p=new V3(),_d=new V3(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* power: Faktor auf die Kraft, kg: so viel leichter, cda: Faktor auf den Luftwiderstand, draft: dasselbe, aber nur hinter anderen. gut(watt, steigung): lohnt es sich gerade? */
const KINDS={
 feder:{name:'Federleicht',info:'10 kg leichter',secs:30,kg:10,col:'#3f9e5a',gut:(w,g)=>g>3,icon:'M20 4c-7 0-13 4-13 11v2l-3 3M20 4c0 7-4 12-11 12M14 9l-6 7'},
 pfeil:{name:'Windschnittig',info:'ein Viertel weniger Luftwiderstand',secs:30,cda:.75,col:'#2f7fc4',gut:(w,g)=>g<1&&ride.v>7,icon:'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3'},
 sog:{name:'Supersog',info:'doppelter Windschatten hinter anderen',secs:30,draft:.6,col:'#c4552f',gut:()=>bots.some(b=>b.d-ride.d>1.5&&b.d-ride.d<7),icon:'M6 17a3 3 0 1 0 0-.1M18 17a3 3 0 1 0 0-.1M4 9h7M2 5h12M9 9l3 4'},
 turbo:{name:'Turbo',info:'20 Prozent mehr Kraft',secs:20,power:1.2,col:'#d43d6b',gut:w=>w>cfg.ftp*1.15,icon:'M13 2 5 13h6l-1 9 8-12h-6z'}};
const COINS=15,LUCK=.15,ROLL=1.1; // Münzen statt Power-up, wie oft, Sekunden Auslosung
const any=a=>a[Math.random()*a.length|0];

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
const clear=()=>{have=rolling=on=null;left=0;sides=new Map()};
const race=v=>{forced=v;clear();show()};
function pick(){
 if(have||rolling)return; // wer noch eins hat, fährt einfach durch
 if(live.trainer&&!ride.test&&Math.random()<LUCK){const n=konto.earn(COINS,'Torbogen');if(n){sound.ping('rekord');say('Münzregen am Torbogen: +'+n+' Münzen.',3500);return}}
 rolling={t:ROLL,kind:any(Object.keys(KINDS))};sound.ping('schritt')}
function use(){
 if(!have||on||api.paused()||api.lobby()||!allowed())return false;on=have;have=null;const k=KINDS[on];left=k.secs;sound.ping('los');
 const first=!ride.lapKraft;ride.kraft=ride.lapKraft=true;say(k.name+': '+k.secs+' Sekunden lang '+k.info+'.'+(first&&api.timed()?' Diese Runde zählt nicht als Bestzeit.':''),4000);show();return true}
function tick(dt,w,g){
 if(ride.t<last){clear();told=false}last=ride.t;w_=w;g_=g; // neue Fahrt
 if(!allowed()){on=rolling=null;ride.kraft=false;sides.clear();return null}
 place();at(ride.d,_p);dirAt(ride.d,_d);const now=new Map();
 for(const s of around(_p.x,_p.z)){const x=s.x-_p.x,z=s.z-_p.z,f=x*_d.x+z*_d.z;if(Math.abs(f)>40||Math.abs(x*_d.z-z*_d.x)>7||Math.abs(s.y-_p.y)>6)continue;now.set(s,f);if(sides.get(s)>0&&f<=0)pick()}
 sides=now;
 if(rolling&&(rolling.t-=dt)<=0){have=rolling.kind;rolling=null;sound.ping('gang');if(!told){told=true;say('Power-up: '+KINDS[have].name+'! Heb es auf oder setz es gleich ein, '+(matchMedia('(hover:none)').matches?'mit einem Tipp auf das Symbol.':'mit P oder einem Klick.'),7000)}}
 if(on&&(left-=dt)<=0){on=null;sound.ping('gang')}
 ride.kraft=!!on;return on?KINDS[on]:null}

/* ================= Anzeige ================= */
document.head.append(Object.assign(document.createElement('style'),{textContent:`.left{display:grid;gap:8px;justify-items:start;pointer-events:none}.left>*{pointer-events:auto}
#kraft{--c:#6b3fc4;position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 14px 6px 8px;border-radius:14px;border:3px solid var(--c);background:var(--paper);color:var(--ink);text-align:left;font-size:17px;line-height:1.15}#kraft[hidden]{display:none}
#kraft svg{flex:none;width:40px;height:40px;padding:7px;border-radius:50%;background:var(--c);fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}#kraft b,#kraft small{display:block}#kraft small{font-size:14px;font-weight:500}
#kraft i{position:absolute;left:0;bottom:0;height:6px;width:100%;transform-origin:0 0;background:var(--c)}
@media(prefers-reduced-motion:no-preference){#kraft.gut{animation:kraft 1s ease-in-out infinite alternate}@keyframes kraft{to{box-shadow:0 0 0 7px color-mix(in srgb,var(--c) 45%,transparent)}}}
@media(max-height:480px){#kraft{min-height:44px;padding:3px 10px 3px 5px;font-size:15px}#kraft svg{width:32px;height:32px;padding:5px}#kraft small{display:none}}`}));
const box=Object.assign(document.createElement('button'),{id:'kraft',type:'button',hidden:true});box.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span><b></b><small></small></span><i hidden></i>';
const[svg,label,bar]=box.children,path=svg.firstChild,[name,sub]=label.children;$('hud').querySelector('.left').append(box);box.onclick=()=>{use();box.blur()};
const text=(e,s)=>{if(e.textContent!==s)e.textContent=s};
function show(){
 const id=on||have||rolling&&Object.keys(KINDS)[Math.floor(rolling.t*9)%4];box.hidden=!id||!allowed()||api.lobby();if(box.hidden)return;
 const k=KINDS[id];box.style.setProperty('--c',k.col);if(path.getAttribute('d')!==k.icon)path.setAttribute('d',k.icon);
 text(name,rolling&&!on?'Power-up …':k.name);text(sub,on?'noch '+Math.ceil(left)+' s':rolling?'':k.info+(matchMedia('(hover:none)').matches?'':' · Taste P'));
 bar.hidden=!on;if(on)bar.style.transform='scaleX('+clamp(left/k.secs,0,1)+')';box.classList.toggle('gut',!on&&!!have&&k.gut(w_,g_));box.disabled=!have||!!on;
 box.setAttribute('aria-label',on?k.name+' wirkt':have?k.name+' einsetzen, '+k.info:'Power-up wird ausgelost')}

/* ================= In der Welt ==========   Fünf Bögen reichen, sie stehen immer an den nächsten Plätzen. In der Ferne wachsen sie langsam, damit keiner aufploppt */
const FAR=1000,NEAR=750,bow=gate(0,'POWER-UP','#6b3fc4'),bows=[bow,...Array.from({length:4},()=>{const b=bow.clone();S.add(b);return b})];for(const b of bows)b.visible=false;
const ring=new T.Mesh(new T.RingGeometry(.6,.7,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.7,depthWrite:false}));ring.visible=false;ring.scale.z=1.5;S.add(ring);
let lookT=1,showT=1,close=[];
function frame(dt,eye,me){
 if(!sites){if(api.lobby())return;place()}
 if((lookT+=dt)>.4){lookT=0;close=allowed()?sites.map(s=>[Math.hypot(s.x-eye.x,s.z-eye.z),s]).filter(q=>q[0]<FAR).sort((a,b)=>a[0]-b[0]).slice(0,bows.length).map(q=>q[1]):[];
  bows.forEach((b,i)=>{const s=close[i];if(!s)return;b.position.set(s.x,s.y,s.z);b.rotation.y=Math.atan2(s.dx,s.dz)})}
 bows.forEach((b,i)=>{const s=close[i];b.visible=!!s;if(s)b.scale.setScalar(clamp((FAR-Math.hypot(s.x-eye.x,s.z-eye.z))/(FAR-NEAR),.01,1))});
 ring.visible=!!on&&!api.lobby()&&me.visible;if(ring.visible){ring.material.color.set(KINDS[on].col);ring.position.copy(me.position);ring.position.y+=.05;ring.rotation.copy(me.rotation);ring.material.opacity=left<4?.35+.35*Math.cos(left*6):.7}
 if((showT+=dt)>.1){showT=0;show()}}
return{KINDS,tick,frame,use,race,along,get have(){return have},set have(v){have=v},get on(){return on},get aktiv(){return!!on},get sites(){place();return sites},get power(){return on&&KINDS[on].power||1}}};

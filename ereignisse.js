/* Zufallsereignisse: Alle paar Minuten passiert unterwegs etwas.
     kurier    Lieferauftrag: ein Paket rechtzeitig zu einem Ort oder Café auf dem Weg bringen
     flucht    Ausreißer: zwei oder drei Mitfahrer vor dir einholen, bevor sie weg sind
     wetter    Wetterumschwung: ein paar Minuten anderes Wetter, danach gilt wieder die eigene Einstellung. Bei wechselhaftem Wetter richtet er sich nach der Gegend
   Kurier und Flucht fragen vorher (annehmen oder ablehnen) und kommen nicht im Workout, nicht auf GPX-Strecken und nie zusammen mit einem Ortsschildsprint oder Rivalenduell.
   Wie schwer sie sind, richtet sich nach deiner Leistung der letzten Minuten. Das Wetter verlangt nichts und darf immer kommen.
   index.html ruft self.ereignisse(api) nach dem Aufbau der Welt auf und danach tick(dt, watt) in jedem Bild, in dem gefahren wird. */
self.ereignisse=api=>{
const{T,S,cfg,ride,live,my,sound,say,at,dirAt,slope,ground,push,std,dot,MAP,bots,held,enter,clamp,clock,dec,konto,emote,nextBorder,cafes}=api;
const $=id=>document.getElementById(id),V3=T.Vector3,_p=new V3(),_t=new V3(),rand=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0];
const ASK_S=12,FIRST=[150,240],PAUSE=[300,540]; // Sekunden: Zeit zum Antworten, bis zum ersten Ereignis, zwischen zwei Ereignissen
let now=null,storm=null,wait=rand(...FIRST),last='',lookT=0,showT=0,base=0,warm=0;

/* ================= Anzeige ================= */
document.head.append(Object.assign(document.createElement('style'),{textContent:`#event{border:4px solid var(--ink);background:#bfe3df}#event .stats b{font-size:22px;line-height:1.15}#event .stats span{font-size:16px}
#event .bar{margin-top:8px}#event .bar button{font-size:18px;background:var(--paper)}#event .bar .go{background:var(--ink);color:#fff}#event small{margin-left:8px;font-size:13px;font-weight:500}
@media(hover:none){#event small{display:none}}@media(max-height:760px){.low:has(#event:not([hidden])) .prof{display:none}}`}));
const box=Object.assign(document.createElement('div'),{id:'event',className:'wo',hidden:true});box.setAttribute('role','group');box.setAttribute('aria-label','Zufallsereignis');
box.innerHTML='<div class="stats"><b id="evT" role="status"></b><span id="evS"></span></div><div class="lane" id="evL" aria-hidden="true"><i id="evMe"></i></div><div class="bar" id="evB"><button id="evYes" class="go">Annehmen<small aria-hidden="true">J</small></button><button id="evNo">Ablehnen<small aria-hidden="true">N</small></button></div>';
$('duel').after(box);$('evYes').onclick=e=>{api.answer(true);e.currentTarget.blur()};$('evNo').onclick=e=>{api.answer(false);e.currentTarget.blur()};
const text=(id,s)=>{const e=$(id);if(e.textContent!==s)e.textContent=s};
const left=s=>clock(Math.max(0,Math.ceil(s)))+' min', far=m=>m<1000?Math.max(0,Math.round(m/10)*10)+' m':dec(m/1000)+' km';
const panel=()=>{const e=now;box.hidden=!e;if(!e)return;const ask=e.state==='ask';$('evB').hidden=!ask;$('evL').hidden=ask;text('evT',e.title());text('evS',e.line()+(ask?' · noch '+Math.max(1,Math.ceil(ASK_S-e.t))+' s':''));
  if(!ask)$('evMe').style.left=clamp(e.part(),0,1)*100+'%'};

/* ================= Wie stark du fährst ================= */
const level=f=>{const b=Math.max(70,base||cfg.ftp*.6);return Math.max(b,Math.min(b*f,cfg.ftp*.95))}; // f-mal deine übliche Leistung, aber nicht über die Schwelle hinaus
const road=(d,w,secs,end=1/0)=>{let v=Math.max(4,ride.v);const o=[d];while(o.length<=secs&&d<end){v=push(v,w,my().mass,slope(d),my().cda,1,my().crr);d+=Math.max(v,1);o.push(d)}return o}; // wo man mit w Watt nach jeder Sekunde ist
const hill=len=>(api.high(ride.d+len)-api.high(ride.d))/len*100;

/* ================= Ablauf ================= */
const stop=()=>{const e=now;now=null;box.hidden=true;e?.free();wait=rand(...PAUSE)};
const pay=(n,what)=>{ // zählt wie alle Belohnungen nur mit Trainer und nicht auf Testfahrten
  if(ride.test||ride.probe)return' Testfahrt, zählt nicht.';if(!live.trainer)return' Belohnungen gibt es nur mit Trainer.';
  konto.count('ereignis');const c=konto.earn(n,what);return c?' +'+c+' Münzen.':''};
const win=(t,n,what)=>{stop();sound.ping('sieg');emote('jubeln');say(t+pay(n,what),9000)};
const lose=t=>{stop();sound.ping('zweiter');say(t,7000)};
const ask=e=>{now=Object.assign(e,{state:'ask',t:0});sound.ping('duell');panel()};
const answer=yes=>{if(now?.state!=='ask')return false;const e=now;if(!yes){stop();say(e.no,3500);return true}
  if(!e.go()){stop();say('Zu spät, die Gelegenheit ist vorbei.',3500);return true}
  e.state='run';e.t=0;sound.ping('schritt');panel();return true};

/* ================= Lieferauftrag ================= */
const GOODS=[['Eine Torte','von der Bäckerei'],['Ein Blumenstrauß','vom Blumenladen'],['Ein Ersatzschlauch','vom Radladen'],['Ein eiliger Brief','von der Post'],['Eine Kiste Orangen','vom Markt'],['Zwei Flaschen Wein','von der Weinbar'],['Ein vergessener Schlüssel','von der Vermieterin'],['Ein dicker Roman','vom Buchladen']];
const flag=(()=>{let g;return()=>{if(!g){g=new T.Group();const add=(geo,c,x,y)=>{const m=new T.Mesh(geo,std(c,{roughness:.8,side:T.DoubleSide}));m.position.set(x,y,0);m.castShadow=true;g.add(m)};
  add(new T.CylinderGeometry(.04,.04,3.2,8),0x9aa0a2,0,1.6);add(new T.PlaneGeometry(1.3,.8),0xff5a3c,.68,2.75);add(new T.BoxGeometry(.7,.5,.5),0xc89a5e,.1,.25);S.add(g)}return g}})(); // Fahne mit Paket am Ziel, nur solange ein Auftrag läuft
let pin=null;
const spots=()=>{const a=ride.d+700,b=Math.min(ride.d+6500,api.end()-40),o=[];if(b<=a)return o; // Orte und Cafés, an denen du bald vorbeikommst
  for(let d=a;d<b;){const n=nextBorder(d,b);if(!n)break;o.push({d:n.d,to:'nach '+n.town,name:n.town});d=n.d+300}
  for(const c of cafes||[]){let m=81,q=0;for(let d=a;d<Math.min(b,a+2500);d+=8){at(d,_p);const k=(c.x-_p.x)**2+(c.z-_p.z)**2;if(k<m){m=k;q=d}}if(q)o.push({d:q,to:'zu „'+c.name+'“',name:'„'+c.name+'“'})}
  return o};
const again=e=>{const end=Math.min(ride.d+8000,api.end()-20);for(let d=ride.d;d<end;d+=10){at(d,_p);if(Math.hypot(_p.x-e.p.x,_p.z-e.p.z)<12&&Math.abs(_p.y-e.p.y)<6)return d}return null}; // führt der Weg noch am Ziel vorbei?
function courier(){
  const g=any(spots());if(!g)return null;const[what,from]=any(GOODS),p=at(g.d,new V3()),d0=ride.d;
  const time=()=>road(ride.d,level(1.08),620,g.d).slice(1),n=time().length;if(n<75||n>600)return null; // zu nah oder zu weit
  const e={kind:'kurier',p,d:g.d,no:'Kein Problem, dann fährt jemand anders.',
    title:()=>e.state==='ask'?'Lieferauftrag: '+what+' '+g.to+'?':what+' '+g.to,
    line:()=>{if(e.state==='ask')return from.replace(/^v/,'V')+' · '+far(e.d-ride.d)+' in '+left(n);
      if(e.d===null)return'Ziel '+far(Math.hypot(p.x-at(ride.d,_p).x,p.z-_p.z))+' Luftlinie · '+left(e.limit-e.t);
      const s=e.lead();return'noch '+far(e.d-ride.d)+' · '+left(e.limit-e.t)+' · '+(Math.abs(s)<2?'genau im Plan':Math.abs(Math.round(s))+' s '+(s>0?'Vorsprung':'zu spät'))},
    lead:()=>{let i=e.par.findIndex(d=>d>=ride.d);if(i<0)i=e.par.length;return i-e.t}, // Sekunden vor dem Plan
    part:()=>e.d===null?0:(ride.d-e.from)/(e.d-e.from),
    go(){if(e.d-ride.d<300)return false;e.par=time();e.limit=e.par.length+3;e.from=ride.d;e.way=e.d-ride.d;const f=flag();f.position.copy(p);dirAt(e.d,_t);f.position.x-=_t.z*4.3;f.position.z+=_t.x*4.3;f.position.y=Math.max(p.y,ground(f.position.x,f.position.z));f.rotation.y=Math.atan2(_t.x,_t.z);f.visible=true;return true},
    run(){at(ride.d,_p);if(e.d!==null?ride.d>=e.d:Math.hypot(_p.x-p.x,_p.z-p.z)<30&&Math.abs(_p.y-p.y)<8){const s=Math.round(e.limit-e.t);return win('Geliefert! '+what+' '+g.to+', '+s+' s vor der Zeit.',Math.round(clamp(30+e.way/1000*12,35,90)),'Lieferung '+g.to)}
      if(e.t>e.limit)return lose('Zu spät, '+g.name+' hat nicht länger gewartet. Beim nächsten Auftrag klappt es.');
      if(e.d===null&&(e.look=(e.look||0)+1)%50===0)e.d=again(e)},
    turned(d){if(e.d===null||e.d>d)e.d=again(e);return e.state!=='ask'||e.d!==null}, // abgebogen: das Ziel bleibt, der Weg dorthin ist deine Sache
    free(){if(pin)pin.style.display='none';flag().visible=false}};
  return e}

/* ================= Ausreißer ================= */
const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' und '+a.at(-1);
function escape_(){
  const h=hill(1500);if(h<-1.5||h>6||api.end()<ride.d+2500)return null; // bergab holt niemand jemanden ein
  const gap=clamp(ride.v*22,80,230),far_=bots.filter(b=>!held(b)&&!b.own&&!b.r.busy&&(b.d-ride.d>330||b.d-ride.d<(api.cam===1?-35:-14))).sort(()=>Math.random()-.5).slice(0,Math.random()<.5?2:3);if(far_.length<2)return null; // nur wer gerade außer Sicht ist
  far_.forEach((b,i)=>{enter(b);b.on=b.skip=null;b.d=ride.d+gap+i*4.6;b.v=ride.v;b.x=.45});
  const names=list(far_.map(b=>b.name)),e={kind:'flucht',gang:far_,no:'Dann ziehen '+names+' davon.',
    title:()=>e.state==='ask'?names+' sind ausgerissen! Holst du sie ein?':'Hol '+names+' ein',
    gap:()=>far_[0].d-ride.d-5,line:()=>far(e.gap())+(e.state==='ask'?' vor dir':' Rückstand · noch '+left(e.limit-e.t)),part:()=>1-e.gap()/e.from,
    go(){ // so stark fahren sie, dass du sie mit etwa einem Fünftel mehr als sonst gerade einholst
      e.from=Math.max(20,e.gap());const w=level(1.2),you=road(ride.d,w,420);let s=180;
      for(;;s+=30){let a=w*.4,b=w;for(let i=0;i<9;i++){const m=(a+b)/2;if(road(far_[0].d,m,s).at(-1)>you[s]-5)b=m;else a=m}e.w=a;if(a>w*.8||s>=420)break}
      e.limit=s+10;return true},
    run(dt){if(e.gap()<=0)return win('Eingeholt! '+names+' nehmen dich in ihre Gruppe auf.',60,'Ausreißer eingeholt');
      if(e.t>e.limit)return lose(names+' sind weg, dir fehlten noch '+far(Math.max(10,e.gap()))+'.')},
    move(dt){const L=far_[0],near=bots.some(b=>!far_.includes(b)&&b.d-L.d>-14&&b.d-L.d<14); // an anderen links vorbei, auf der eigenen Spur
      L.v=e.state==='ask'?L.v+clamp(ride.v+(gap-(L.d-ride.d))*.1-L.v,-2*dt,2*dt):push(L.v,e.w*(e.gap()>e.from*1.4?.92:1),my().mass,slope(L.d),my().cda,dt,my().crr);L.d+=L.v*dt;
      far_.forEach((b,i)=>{b.v=L.v;b.d=L.d+i*4.6;b.x+=clamp((near?.45:.8)-b.x,-.7*dt,.7*dt)})},
    turned:d=>far_.at(-1).d<=d,gone:'Du bist abgebogen, die Ausreißer sind weg.',
    free(){for(const b of far_){b.w=clamp((e.w||level(1))*rand(.94,1.02),60,360);b.lane=rand(2.3,3);b.cool=rand(5,20)}}};
  return e}

/* ================= Wetterumschwung ================= */
const SKY={regen:['Wetterumschwung! Ein Schauer zieht auf. Halte durch, bis er vorbei ist.','Der Schauer ist durch, gut durchgehalten!'],nebel:['Wetterumschwung! Nebel zieht über die Straße. Halte durch, bis er sich lichtet.','Der Nebel lichtet sich, gut durchgehalten!'],schnee:['Wetterumschwung! Es fängt an zu schneien. Halte durch, bis es aufhört.','Der Schneeschauer ist durch, gut durchgehalten!'],heiter:['Wetterumschwung! Die Sonne kommt heraus.','Die Sonne verschwindet wieder.']};
function turnSky(id){
  if(storm||api.trocken())return false;if(cfg.wetter==='wechsel'&&!id){id=api.umschwung();if(!id)return false}id??=['regen','nebel','schnee'].includes(cfg.wetter)?'heiter':Math.random()<.65?'regen':'nebel';
  storm={id,t:0,moved:0,len:rand(150,240)};api.blow(id);say(SKY[id][0],7000);
  if(id==='regen')for(let i=0;i<4;i++)sound.tone('sawtooth',rand(40,65),rand(24,32),1+i*.25,1.7,.12,rand(-.5,.5));else sound.ping('schritt');return true} // fernes Grollen
const clear=()=>{if(storm){storm=null;api.blow(null)}};
function skyTick(dt){const s=storm;s.t+=dt;if(ride.v>2)s.moved+=dt;if(s.t<s.len)return;clear();wait=Math.max(wait,rand(...PAUSE));
  if(s.id==='heiter')return say(SKY.heiter[1],5000);if(s.moved<s.len*.8)return;sound.ping('runde');say(SKY[s.id][1]+pay(25,'Wetterumschwung überstanden'),7000)}

/* ================= Zufall ================= */
const MAKE={kurier:courier,flucht:escape_};
const calm=()=>cfg.wettkampf!==false&&!api.work&&!api.course&&ride.v>2.5&&!self.turnOpen&&api.quiet()&&!document.querySelector('dialog[open]');
const start=k=>{if(k==='wetter'){if(!turnSky())return false}else{const e=calm()&&MAKE[k]();if(!e)return false;ask(e)}last=k;wait=rand(...PAUSE);return true};
function look(dt){
  if(ride.v>2)wait-=dt;if(!api.quiet())wait=Math.max(wait,60);if(wait>0||storm||(lookT+=dt)<1)return;lookT=0; // nach einem Sprint erst einmal Ruhe
  for(const k of['kurier','kurier','flucht','flucht','wetter'].filter(k=>k!==last).sort(()=>Math.random()-.5))if(start(k))return;
  wait=15}
return{
  tick(dt,w){
    if(w>40){warm+=dt;base+=(w-base)*Math.min(1,dt/Math.min(240,warm))}
    if(!cfg.events){if(now)stop();clear();return}
    if(now&&cfg.wettkampf===false)stop();
    if(storm)skyTick(dt);if(!now)return look(dt);
    const e=now;if(api.work||api.course)return stop();e.t+=dt;e.move?.(dt);
    if(e.state==='ask'){if(e.t>ASK_S)return void answer(false)}else{e.run(dt);if(now!==e)return}
    if((showT+=dt)<.2)return;showT=0;panel();
    if(e.kind==='kurier'&&e.state==='run'){pin??=dot(80,'#fff');pin.style.display='';if(!pin.isConnected)$('dots')?.append(pin);pin.setAttribute('cx',e.p.x*MAP);pin.setAttribute('cy',e.p.z*MAP);pin.setAttribute('r',80*api.zoom)}},
  answer,start,get busy(){return!!now},get now(){return now},get storm(){return storm},get base(){return base},set wait(v){wait=v},get wait(){return wait},
  holds:b=>!!now?.gang?.includes(b),
  reroute(d){const e=now;if(e&&!e.turned(d)){stop();if(e.gone)say(e.gone,4000)}}, // in der freien Fahrt führt der Weg ab d woanders hin
  calm(){storm=null}, // du hast selbst ein anderes Wetter gewählt
  drop(){if(now)stop();clear();wait=rand(...FIRST);last=''}}; // neue Fahrt
};

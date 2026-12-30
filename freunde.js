/* Mit Freunden fahren: bis zu sechs Leute sehen sich auf der Insel, mit Namen, Tempo und Watt. Ohne Server, ohne Konto.
   Wer seine Bestleistungen teilt, bleibt gespeichert (mine.list) und fährt später als simulierter Mitfahrer oder Gegner im freien Rennen mit.

   index.html ruft self.freunde(api) nach dem Aufbau der Welt auf und danach jedes Bild tick(dt). Fehlt die Datei, fährt man wie bisher allein.
   Die Browser sprechen direkt miteinander (WebRTC). Zusammen finden sie auf zwei Wegen:
   - Einladungslink #gruppe=CODE: trystero.js tauscht die Verbindungsdaten verschlüsselt über öffentliche Nostr-Relays aus. Der Code ist das Passwort.
   - Einladung von Hand #einladung=…: Die Verbindungsdaten stecken im Link selbst, die Antwort kommt als Text zurück. Der Ersatz, falls kein Relay erreichbar ist.
   Kommen zwei aus der Gruppe nicht direkt zueinander, reicht ein Dritter ihre Nachrichten weiter, siehe pass().

   Nachrichten: i Absender, q laufende Nummer, r weitergereicht, k Art: h Vorstellung, p Position, e Emote, d Bestleistungen, g Geist eines Abschnitts (abschnittsgeist.js), t gemeinsamer Start (siehe treffen.js), b Abschied.
   Alles, was von anderen kommt, wird geprüft (look, num, clean). Namen gehen nur als Text in die Seite, nie als HTML. */
self.freunde=api=>{
const{T,S,C,ride,el,note,clamp,dec,at,dirAt,bend,treten,dot,MAP,FIT,choices,wearing,EMOTES}=api,$=i=>document.getElementById(i);
const VERSION=1,OTHERS=5,KEY=accounts.key('inselrunde-freunde'),STAY='inselrunde-gruppe',ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',LEN=12;
const LANES=[.5,2.5,3.3,-.4,-1.2],TINTS=['#ff5fa2','#7a5cff','#1fb0ff','#ff9a2e','#35b34a']; // je Freund eine Spur neben dir und eine Farbe
const STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const random=n=>{let s='';while(s.length<n)for(const b of crypto.getRandomValues(new Uint8Array(n)))if(b<ABC.length*8&&s.length<n)s+=ABC[b%ABC.length];return s};
const clean=s=>String(s??'').replace(/[<>&"'`\p{C}\s]+/gu,' ').trim().slice(0,accounts.MAX);
const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d;
const ME=random(8),mates=new Map(),links=new Map(); // mates: Kennung -> Freund, links: direkte Leitungen {id, send}
let mine={name:'',share:true,npc:true,uid:random(10),list:[]}; // uid: Kennung, an der Freunde dich wiedererkennen; share: Bestleistungen teilen; npc: Freunde als Mitfahrer
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(mine))}catch(e){console.warn('Freunde:',e.message)}};
const myName=()=>mine.name||accounts.name,named=()=>mine.name||!/^Fahrer \d+$/.test(accounts.name); // „Fahrer 1“ heißt jeder, der noch nichts eingetragen hat
let group=null,room=null,seq=0,state='aus',trouble='',beat=0; // group: Code der Gruppe, 'hand' ohne Relay oder null; state: aus, sucht, bereit, stumm

/* ================= Nachrichten ================= */
const direct=()=>[...new Set([...links.values()].map(l=>l.id).filter(Boolean))];
const post=(l,m)=>{try{l.send(m)?.catch?.(()=>{})}catch{}}; // eine Leitung, die gerade abreißt, meldet sich über ihr Ende
const lineTo=id=>[...links.values()].find(l=>l.id===id);
const send=m=>{m={...m,i:ME,q:++seq};for(const[,l]of links)if(!l.id||lineTo(l.id)===l)post(l,m)};
/* X und Y sind beide mit mir verbunden, aber nicht miteinander: Dann reicht von allen, die beide kennen, der mit der kleinsten Kennung weiter */
const pass=(m,x)=>{for(const y of direct()){if(y===x||mates.get(y)?.l.includes(x)||mates.get(x)?.l.includes(y))continue;
  const between=[ME,...[...mates.values()].filter(z=>z.l.includes(x)&&z.l.includes(y)).map(z=>z.id)].sort();if(between[0]===ME)post(lineTo(y),{...m,r:1})}};
function receive(link,m){
  if(!m||typeof m!=='object'||typeof m.i!=='string'||!/^[A-Z2-9]{8}$/.test(m.i)||m.i===ME||!Number.isSafeInteger(m.q))return;
  if(!m.r&&link.id!==m.i){if(link.id||m.k!=='h')return;link.id=m.i;hello()}
  let f=mates.get(m.i);
  if(!f){if(m.k!=='h'||mates.size>=OTHERS)return;const lane=LANES.findIndex((_,i)=>![...mates.values()].some(o=>o.lane===i));mates.set(m.i,f={id:m.i,lane,q:0,l:[],name:'',state:0,geister:0,v:0,w:0,cad:0,err:new T.Vector3()})}
  if(m.q<=f.q)return;f.q=m.q;f.heard=performance.now();
  if(m.k==='h')meet(f,m);else if(m.k==='p')move(f,m);else if(m.k==='e')f.r&&Object.hasOwn(EMOTES,m.n)&&f.r.emote(m.n);else if(m.k==='d')learn(f,m.s);else if(m.k==='g'){if(saved(f.uid)&&++f.geister<1000)api.jagd?.()?.learn(f.uid,m.n,m.g)}else if(m.k==='t'){if(f.name)meetup?.receive(f,m)}else if(m.k==='b')drop(f,true);
  if(!m.r)pass(m,m.i)}
const intro=()=>({k:'h',v:VERSION,n:myName(),u:mine.uid,f:myLook(),l:direct(),g:meetup?1:0,...(self.crew?.wer&&{c:self.crew.wer})}),hello=()=>send(intro());

/* ================= Aussehen ================= */
/* Körpergewicht geht niemanden etwas an: Verschickt wird nur leicht, mittel oder schwer. Auch die Breite der Figur wird daraus gerechnet, sonst ließe es sich aus ihr und der Größe ablesen */
const CLASS=[60,75,90],heavy=()=>{const kg=api.kg();return CLASS[kg<68?0:kg<83?1:2]};
const myLook=()=>{const f=api.fit(),o={};for(const k in FIT)o[k]=f[k];[o.cJersey,o.cAccent]=api.colourOf(f);o.wide=+(clamp(Math.sqrt(heavy()/(f.cm/100)**2/23.1),.88,1.25)*(1+(f.breite-50)*.0044)).toFixed(2);return o};
const look=q=>{q=q&&typeof q==='object'?q:{};const o={wide:num(q.wide,.68,1.53,1)};
  for(const k in FIT)o[k]=k==='cm'?num(q.cm,140,210,FIT.cm):typeof FIT[k]==='number'?num(q[k],0,100,FIT[k]):k[0]==='c'?/^#[0-9a-f]{6}$/i.test(q[k])?q[k]:FIT[k]:typeof q[k]==='string'&&Object.hasOwn(choices[k]||{},q[k])?q[k]:FIT[k];return o};
const undress=f=>{if(!f.r)return;S.remove(f.r.g);api.drop(f.r.g);f.r=null};
function dress(f){undress(f);const o=f.look;f.r=wearing({...o,muster:'uni'},{muster:o.muster,wide:o.wide,big:false}); // colourOf ersetzt sonst die Farben durch die ab Werk
  f.r.step(0,0,0);f.r.g.visible=false;S.add(f.r.g);if(f.tag)f.r.g.add(f.tag)}
/* Schild über dem Fahrer. Neu gemalt wird es höchstens einmal je Sekunde und nur, wenn sich der Text ändert */
const TW=320,TH=104;
function sign(f,sub=status(f),tint=TINTS[f.lane]){const now=performance.now(),text=f.name+'|'+sub;if(f.sign===text||f.signAt>now-1000)return;f.sign=text;f.signAt=now;
  if(!f.tag){const c=el('canvas',{width:TW,height:TH}),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;f.ink=c.getContext('2d');f.tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false}));f.r?.g.add(f.tag)}
  const g=f.ink;g.clearRect(0,0,TW,TH);g.textAlign='center';g.fillStyle='#fff6e6';g.beginPath();g.roundRect(3,3,TW-6,TH-6,22);g.fill();g.lineWidth=6;g.strokeStyle=tint;g.stroke();
  g.fillStyle='#10303a';const font=(s,w)=>g.font=w+' '+s+'px "Saira Semi Condensed","Arial Narrow",sans-serif';font(40,700);g.fillText(f.name,TW/2,46,TW-36);font(33,500);g.fillText(sub,TW/2,84,TW-36);f.tag.material.map.needsUpdate=true}
const hang=(f,far)=>{if(!f.tag)return;const h=clamp(far*.062,.34,20);f.tag.scale.set(h*TW/TH,h,1);f.tag.position.set(0,1.85+h*.55,0)};
const untag=f=>{f.tag?.removeFromParent();f.tag?.material.map.dispose();f.tag?.material.dispose();f.tag=null};

/* ================= Freunde ================= */
const met=new Map(); // Name -> wann zuletzt da, damit ein kurzer Abriss nicht jedes Mal gemeldet wird
function meet(f,m){
  const fresh=!f.name,q=look(m.f),name=clean(m.n)||'Freund';f.l=(Array.isArray(m.l)?m.l:[]).filter(x=>typeof x==='string').slice(0,12);f.name=name;f.old=m.v!==VERSION;f.meets=m.g===1;f.crew=/^[a-e]$/.test(m.c)?m.c:'';f.uid=/^[A-Z2-9]{10}$/.test(m.u)&&m.u!==mine.uid?m.u:'';
  if(JSON.stringify(q)!==JSON.stringify(f.look)){f.look=q;dress(f)}
  const s=saved(f.uid);if(s&&(s.name!==name||s.look!==f.look||(s.crew||'')!==f.crew)){s.name=name;s.look=f.look;s.crew=f.crew||undefined;store()}
  if(!fresh)return;trouble='';if(!(performance.now()-met.get(name)<12e4))note({title:name+' ist dabei',text:'Ihr seht euch jetzt auf der Insel'});hello();tellBest();ghosts=mine.share?api.jagd?.()?.mine()||[]:[];meetup?.tell();for(const b of api.bots)if(b.pal===f.uid&&f.uid&&!b.own){plain(b);b.d=-1e9}draw()} // jetzt fährt er selbst
function drop(f,bye){mates.delete(f.id);met.set(f.name,performance.now());if(bye)for(const[k,l]of links)if(l.id===f.id)links.delete(k); // wer nur verstummt, etwa weil das Handy schläft, kommt auf derselben Leitung wieder
  undress(f);untag(f);f.dot?.remove();f.row?.remove();meetup?.gone(f);if(bye&&f.name)note({title:f.name+' ist ausgestiegen'});draw()}
/* Position: der Weg des Freundes liegt als drei Punkte vor (jetzt, in g und in 2g Metern). Zwischen zwei Nachrichten fährt er darauf mit seinem Tempo weiter,
   deshalb bleibt ihr nebeneinander, statt dass jeder den anderen verspätet hinter sich sieht */
function move(f,m){
  const now=performance.now(),a=Array.isArray(m.a)&&m.a.length===9&&m.a.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5)?m.a:null;
  const t=num(m.t,0,1e12),o=now-t;f.lag=f.lag===undefined||o-f.lag>2000?o:Math.min(f.lag+1,o); // Unterschied der Uhren samt kürzester Laufzeit
  f.state=a||m.s===0||m.s===3?num(m.s,0,3)|0:0;f.v=num(m.v,0,45);f.w=num(m.w,0,2500);f.cad=num(m.c,0,220);f.lean=num(m.b,-.4,.4);f.d=Number.isFinite(m.d)?m.d:NaN;f.at=t;if(f.w<15)f.lazy||=now;else f.lazy=0;if(!a)return f.a=null;
  const was=f.a&&f.r?.g.visible?spot(f,now).p.clone().add(f.err):null;f.a=a;f.g=num(m.g,1,60,5);f.t=t;
  if(was){f.err.copy(was).sub(spot(f,now).p);if(f.err.length()>25)f.err.set(0,0,0)}else f.err.set(0,0,0)}
const P=new T.Vector3(),D=new T.Vector3(),H=new T.Vector3(),W=new T.Vector3();
const spot=(f,now)=>{const a=f.a,u=f.v*clamp((now-f.lag-f.t)/1000,0,1.2)/f.g,q=[(u-1)*(u-2)/2,u*(2-u),u*(u-1)/2],e=[u-1.5,2-2*u,u-.5],v=(k,i)=>k[0]*a[i]+k[1]*a[i+3]+k[2]*a[i+6];
  P.set(v(q,0),v(q,1),v(q,2));D.set(v(e,0),v(e,1),v(e,2));if(D.lengthSq()<1e-6)D.set(0,0,1);D.normalize();return{p:P,d:D}};
const onRoad=f=>f.a&&(f.state===1||f.state===2);
const status=f=>f.old?'andere Version':f.state===0?'auf der Startseite':f.state===3?'fährt eine eigene Strecke':f.state===2?'macht Pause':Math.round(f.v*3.6)+' km/h · '+Math.round(f.w)+' W';
const gap=f=>{const p=api.me.g.position;dirAt(ride.d,H);W.copy(spot(f,performance.now()).p).sub(p);const m=Math.hypot(W.x,W.z),ahead=W.x*H.x+W.z*H.z>=0;return m<8?'bei dir':(ahead?'+':'−')+(m<1000?Math.round(m)+' m':dec(m/1000)+' km')};

/* Eigene Position verschicken: unterwegs fünfmal je Sekunde, sonst einmal */
const packet=()=>{const s=api.lobby?0:api.course?3:api.paused||document.hidden?2:1,v=s===1?ride.v:0,m={k:'p',t:Math.round(performance.now()),s,...(meetup?.busy?{d:+ride.d.toFixed(2)}:{}),v:+v.toFixed(2),w:s===1?Math.round(api.watt):0,c:s===1?Math.round(api.cad):0};
  if(s===1||s===2){const g=Math.max(2,v*.7);m.g=+g.toFixed(2);m.b=+(bend(ride.d,v)*Math.min(1,v/5)).toFixed(3);m.a=[0,1,2].flatMap(n=>at(ride.d+n*g,P).toArray().map(q=>+q.toFixed(2)))}return m};
function pulse(){
  if(!group)return;const now=performance.now();beat++;
  if(links.size&&(!(beat%5)||!api.lobby&&!api.paused&&!document.hidden))send(packet());
  if(links.size&&!(beat%15))hello();
  if(links.size&&!(beat%5))meetup?.tell();
  for(const f of[...mates.values()])if(now-f.heard>12e3)drop(f);
  if(links.size&&mine.share&&ghosts.length&&!(beat%2)){const[n,g]=ghosts.shift();send({k:'g',n,g})} // nacheinander, damit die Positionen nicht warten müssen
  if(!(beat%5))check();if(!(beat%150))recheck()}
document.addEventListener('visibilitychange',()=>{if(links.size)send(packet())});
addEventListener('pagehide',()=>{if(links.size)send({k:'b'})});addEventListener('pageshow',e=>{if(e.persisted&&group)location.reload()}); // aus dem Zwischenspeicher zurück: die Leitungen sind tot

/* ================= Bestleistungen =================
   s: {ftp, kg (nur 60, 75 oder 90), p: beste Watt über 5 s, 1, 5 und 20 min, t: Strecke -> [Länge, Sekunden], z: Sprint oder Anstieg -> Sekunden (wertung.js), n: Sprint oder Anstieg -> Fahrten in 90 Tagen (stammfahrer.js), km, up, lv} */
const TIMES=['5 Sekunden','1 Minute','5 Minuten','20 Minuten'];
const saved=u=>u?mine.list.find(o=>o.uid===u):undefined;
const vet=s=>{if(!s||typeof s!=='object')return null;const t={};if(s.t&&typeof s.t==='object')for(const q of api.tours()){const b=Object.hasOwn(s.t,q.id)&&s.t[q.id];if(Array.isArray(b)&&Math.abs(b[0]-q.LEN)<1.5&&b[1]>30&&b[1]<4e5)t[q.id]=[+b[0],+b[1]]}
  const z={};if(s.z&&typeof s.z==='object')for(const[id,v]of Object.entries(s.z).slice(0,500))if(api.segment?.(id,v))z[id]=+v;
  const n={};if(s.n&&typeof s.n==='object')for(const[id,v]of Object.entries(s.n).slice(0,500))if(Number.isInteger(v)&&v>0&&v<1000&&api.section?.(id))n[id]=v;
  return{z,n,ftp:Math.round(num(s.ftp,60,500,200)),kg:CLASS.includes(s.kg)?s.kg:75,p:TIMES.map((_,i)=>Math.round(num(Array.isArray(s.p)?s.p[i]:0,0,2500))),t,km:num(s.km,0,1e6),up:num(s.up,0,1e8),lv:Math.round(num(s.lv,1,999,1))}};
try{const q=JSON.parse(localStorage.getItem(KEY)||'{}');Object.assign(mine,{name:clean(q.name),share:q.share!==false,npc:q.npc!==false,uid:/^[A-Z2-9]{10}$/.test(q.uid)?q.uid:mine.uid,
  list:(Array.isArray(q.list)?q.list:[]).filter(o=>/^[A-Z2-9]{10}$/.test(o?.uid)).map(o=>({uid:o.uid,name:clean(o.name)||'Freund',look:look(o.look),s:vet(o.s),at:num(o.at,0,1e14),crew:/^[a-e]$/.test(o.crew)?o.crew:undefined})).filter(o=>o.s)})}catch{}
let ghosts=[]; // Geister, die noch zu verschicken sind: [Abschnitt, Aufzeichnung]
const ghost=id=>{if(!links.size||!mine.share)return;const g=api.jagd?.()?.mine().find(q=>q[0]===id);if(g)ghosts=[g,...ghosts.filter(q=>q[0]!==id)]}; // neue eigene Bestzeit auf einem Abschnitt
let best=null,told=''; // eigene Werte, zuletzt verschickter Stand
const load=()=>best=vet({...api.best(),kg:heavy()});
function tellBest(){if(!links.size)return;const s=mine.share?load():null;told=JSON.stringify(s);send({k:'d',s})}
const recheck=()=>{if(links.size&&mine.share&&JSON.stringify(load())!==told)tellBest()};
function learn(f,s){ // null: teilt nichts oder nicht mehr, dann wird auch Gemerktes gelöscht
  if(!f.uid)return;s=vet(s);if(!s){forget(f.uid);return}
  const o=saved(f.uid)||{uid:f.uid};Object.assign(o,{name:f.name,look:f.look,s,at:Date.now(),crew:f.crew||undefined});const l=[o,...mine.list.filter(x=>x!==o)];mine.list=l.slice(0,20);for(const x of l.slice(20))api.jagd?.()?.forget(x.uid);store();draw()}
function forget(u){if(!saved(u))return;mine.list=mine.list.filter(o=>o.uid!==u);store();api.jagd?.()?.forget(u);for(const b of api.bots)if(b.pal===u)plain(b);const m=sims.get(u);if(m&&!busy(m))shed(m);if(person===u)person=null;draw()}

/* ================= Freunde als simulierte Fahrer =================
   Ein Mitfahrer (bots) leiht sich Modell und Namen eines Freundes. b.pal ist dessen Kennung, b.was der Körper darunter. Darüber kann karriere.js ihn wie jeden anderen übernehmen (b.own) */
const sims=new Map(),busy=m=>api.bots.some(b=>b.r===m.r||b.own?.r===m.r); // Kennung -> {name, r, look, w, used}
const shed=m=>{sims.delete(m.uid);untag(m);undress(m)};
const short=n=>n.length>15?n.slice(0,14).trim()+'…':n; // passt so in die Rangliste
const power=o=>Math.max(o.s.ftp,Math.round(o.s.p[3]*.95)); // wer 20 Minuten lang mehr geschafft hat, als seine FTP sagt, ist stärker
function sim(o){let m=sims.get(o.uid);if(m&&m.key!==JSON.stringify([o.look,o.name])&&!busy(m)){shed(m);m=null}
  if(!m){for(const x of[...sims.values()].sort((a,b)=>a.used-b.used))if(sims.size>=4&&!busy(x))shed(x);m={uid:o.uid,name:o.name,look:o.look,key:JSON.stringify([o.look,o.name])};dress(m);sims.set(o.uid,m)}m.used=performance.now();return m}
function plain(b){if(!b.pal)return;const m=sims.get(b.pal),{r,name}=b.was;b.pal=b.was=null;if(!m)return;m.r.g.visible=false;if(m.r.busy)m.r.hush();m.left=performance.now();
  if(b.own?.r===m.r){b.own.r=r;b.own.name=name;if(b.r===m.r)b.r=r}else if(b.r===m.r){b.r=r;b.name=name}}
/* Kommt ein neuer Mitfahrer auf die Straße, ist er manchmal ein Freund. Liefert dann eine Funktion, die ihm eine Leistung für heute gibt */
function join_(b,chance=.35){
  if(!mine.npc||!mine.list.length||Math.random()>chance)return null;const now=performance.now(),taken=u=>api.bots.some(q=>q.pal===u||q.rival==='freund:'+u)||[...mates.values()].some(f=>f.uid===u);
  if(api.bots.filter(q=>q.pal).length>2)return null;const l=mine.list.filter(o=>!taken(o.uid)&&!(self.crew?.wer&&o.crew)&&!(now-sims.get(o.uid)?.left<12e4));if(!l.length)return null;
  const o=l[Math.random()*l.length|0],m=sim(o);b.pal=o.uid;b.was={r:b.r,name:b.name};b.r.g.visible=false;if(b.r.busy)b.r.hush();b.r=m.r;b.name=short(o.name);
  return(k=.58+Math.random()*.27)=>{b.kg=o.s.kg;b.w=m.w=Math.round(power(o)*k)}} // Ausfahrt, kein Rennen: 58 bis 85 Prozent der Schwelle
/* Gegner für rennen.js, mit voller Leistung */
const guests=()=>mine.list.map(o=>({uid:o.uid,name:short(o.name),w:power(o),kg:o.s.kg,cda:api.cda(o.look,o.s.kg),c:{id:'freund:'+o.uid,name:short(o.name),model(){for(const b of api.bots)if(b.pal===o.uid)plain(b);const m=sim(o);m.w=power(o);return m.r}}}));

/* ================= Verbinden ================= */
let loading=null;const library=()=>loading??=new Promise((ok,no)=>{const s=el('script',{src:'trystero.js?v=0.27.0',onload:()=>self.trystero?ok(self.trystero):no(Error('trystero')),onerror:()=>{loading=null;s.remove();no(Error('trystero.js fehlt'))}});document.head.append(s)});
const plug=(key,send_)=>{const l={id:null,send:send_};links.set(key,l);post(l,{...intro(),i:ME,q:++seq});return l};
let since=0;
async function join(code){
  await leave();group=code;state='sucht';trouble='';since=performance.now();try{sessionStorage.setItem(STAY,code)}catch{}draw();
  try{const lib=await library();if(group!==code)return;
    const r=room=lib.joinRoom({appId:'tschowtschow/inselrunde',password:code,identity:'none',maxUsers:OTHERS+1,rtcConfig:{iceServers:STUN},relayConfig:{warnOnRelayFailure:false}},code.slice(0,5)),act=r.makeAction('fahrt');
    act.onMessage((m,{peerId})=>{const l=links.get(peerId);if(l&&room===r)receive(l,m)});
    r.onPeerJoin(({peerId})=>{if(room!==r)return;trouble='';plug(peerId,m=>act.send(m,{target:peerId}));draw()},{replay:true});
    r.onPeerLeave(({peerId})=>{if(room===r){links.delete(peerId);draw()}});
    r.onError(e=>{if(room!==r)return;if(e.code==='peer-connect-failed')trouble='netz';else if(e.code==='room-full'&&!links.size)trouble='voll';else return;draw()})}
  catch(e){console.warn('Freunde:',e.message);if(group===code){state='stumm';draw()}}}
function check(){ // steht mindestens ein Relay bereit?
  if(!room)return;const up=Object.values(self.trystero.getRelaySockets()).some(s=>s?.readyState===1),now=up?'bereit':performance.now()-since>12e3?'stumm':state;if(now!==state){state=now;draw()}}
async function leave(){
  meetup?.leave();if(links.size)send({k:'b'});const r=room;room=null;group=null;state='aus';trouble='';try{sessionStorage.removeItem(STAY)}catch{}
  for(const f of[...mates.values()])drop(f);links.clear();for(const p of hands.values())setTimeout(()=>p.close(),300);hands.clear();offer=answer=null;draw();
  if(r)await r.leave().catch(e=>console.warn('Freunde:',e.message))}

/* Einladung von Hand: Angebot und Antwort als Text, jede gilt für einen Freund */
const hands=new Map();let offer=null,answer=null; // Kennung -> Verbindung; Text, der gerade zu verschicken ist
const pack=async o=>{const b=new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unpack=async s=>{if(s.length>8000)throw Error('zu lang');const b=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),r=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0,t='';const d=new TextDecoder();
  for(;;){const{done,value}=await r.read();if(done)break;if((n+=value.length)>4e4)throw Error('zu lang');t+=d.decode(value,{stream:true})}return JSON.parse(t)};
const gathered=p=>new Promise(ok=>{const t=setTimeout(ok,4000);const q=()=>p.iceGatheringState==='complete'&&(clearTimeout(t),ok());p.addEventListener('icegatheringstatechange',q);q()});
function wire(id,p,ch){let l;const key='hand:'+id;hands.set(id,p);
  ch.onopen=()=>{l=plug(key,m=>{if(ch.readyState==='open')ch.send(JSON.stringify(m))});offer=answer=null;trouble='';draw()};
  ch.onmessage=e=>{if(l&&typeof e.data==='string'&&e.data.length<2e4)try{receive(l,JSON.parse(e.data))}catch(x){console.warn('Freunde:',x.message)}};
  ch.onclose=()=>{links.delete(key);hands.delete(id);p.close();draw()}}
async function invite(){ // Angebot
  const id=random(6),p=new RTCPeerConnection({iceServers:STUN});wire(id,p,p.createDataChannel('fahrt'));await p.setLocalDescription();await gathered(p);
  offer=base()+'#einladung='+await pack({v:VERSION,id,s:p.localDescription.sdp});draw()}
async function accept(text){ // Angebot annehmen, liefert die Antwort zum Zurückschicken
  const o=await unpack(text);if(o?.v!==VERSION||typeof o.id!=='string'||typeof o.s!=='string')throw Error('unlesbar');
  await leave();group='hand';state='bereit';const p=new RTCPeerConnection({iceServers:STUN});
  p.ondatachannel=e=>wire(o.id,p,e.channel);hands.set(o.id,p);try{await p.setRemoteDescription({type:'offer',sdp:o.s})}catch(e){await leave();throw e}await p.setLocalDescription();await gathered(p);
  answer=await pack({v:VERSION,id:o.id,s:p.localDescription.sdp});draw()}
async function finish(text){const o=await unpack(text.trim()),p=hands.get(o?.id);if(!p||typeof o.s!=='string')throw Error('passt nicht');await p.setRemoteDescription({type:'answer',sdp:o.s})}

/* ================= Zu einem Freund fahren ================= */
function visit(f){if(!onRoad(f))return;const{p,d}=spot(f,performance.now());box.close();api.go(p.clone(),d.clone(),f.v)}

/* ================= Fenster ================= */
document.head.append(el('style',{textContent:`
#dFreunde .share{display:flex;gap:8px;margin:0 0 12px}#dFreunde .share input,#dFreunde textarea{flex:1;border:2px solid var(--ink);border-radius:8px;background:#fff;padding:0 10px;font:inherit;color:inherit}#dFreunde textarea{display:block;width:100%;height:92px;padding:8px 10px;resize:none;font-size:14px;overflow-wrap:anywhere;margin:0 0 8px}
#dFreunde .share button{flex:none}#dFreunde .share button:not(.go){background:#f3dfbd}#dFreunde .mate{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:2px solid #f3dfbd}#dFreunde .mate>span:nth-child(2){flex:1}#dFreunde .mate b,#dFreunde .mate small{display:block;overflow-wrap:anywhere}#dFreunde .mate button{flex:none;background:#f3dfbd}
#dFreunde .mate button{padding:0 10px}#dFreunde .mate span span{font-weight:500}#dFreunde table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}#dFreunde th,#dFreunde td{text-align:right;padding:7px 0 7px 10px;border-top:2px solid #f3dfbd}#dFreunde th:first-child,#dFreunde td:first-child{text-align:left;padding-left:0}#dFreunde thead th{border:0;font-size:14px}#dFreunde .win{font-weight:700;color:#17693f}
#dFreunde .pip,#mates .pip{flex:none;width:16px;height:16px;border-radius:50%;border:2px solid var(--ink)}#dFreunde .warn{background:#ffd24a;border-radius:10px;padding:10px 14px}#dFreunde details{margin-top:14px;border-top:2px solid #f3dfbd}
#mates{margin:0;padding:6px 10px;list-style:none;background:var(--paper);border-radius:14px;font-size:16px;line-height:1.2;pointer-events:none}#mates li{display:flex;align-items:center;gap:7px;padding:3px 0}#mates .pip{width:12px;height:12px}#mates span{flex:1}#mates b,#mates small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mates small{font-size:13px;font-variant-numeric:tabular-nums}
#dMenu .menu{grid-template-columns:repeat(3,1fr)}
@media(max-width:560px){#dMenu .menu{grid-template-columns:1fr 1fr}#dMenu .menu>:last-child:nth-child(odd){grid-column:1/-1}}
`}));
const box=el('dialog',{id:'dFreunde',className:'mid'}),body=el('div'),msg=el('p',{role:'status',className:'fine'});
const shut=el('button',{className:'x',textContent:'✕',onclick:()=>box.close()});shut.setAttribute('aria-label','Schließen');box.append(el('header',{className:'dh'},el('h2',{tabIndex:-1,autofocus:true,textContent:'Mit Freunden fahren'}),shut),body,msg);document.body.append(box);
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.500" cy="8" r="3.500"/><path d="M2 20c0-4 2.800-6.500 6.500-6.500S15 16 15 20M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14c2.500.8 4 3 4 6"/></svg>';
const card=Object.assign($('bFreunde'),{hidden:false,onclick:()=>open()}),menu=el('button',{innerHTML:ICON+'Freunde',onclick:api.fromMenu(()=>open())});menu.dataset.taste='M';
document.querySelector('#dMenu .menu').append(menu);
const list=el('ol',{id:'mates',hidden:true});list.setAttribute('aria-label','Freunde');$('map').parentNode.append(list);
const web=/^https?:$/.test(location.protocol)&&self===top,base=()=>web?location.origin+location.pathname:'',pretty=c=>c.match(/.{4}/g).join('-');
const read=s=>{s=String(s).trim();const h=/#?einladung=([\w-]+)/.exec(s);if(h)return{hand:h[1]};const c=(/gruppe=([\w-]+)/.exec(s)?.[1]||s).toUpperCase().replace(/[^A-Z0-9]/g,'');return c.length===LEN&&[...c].every(x=>ABC.includes(x))?{code:c}:null};
const tell=t=>msg.textContent=t;
const tryIt=async(b,f,bad)=>{b.disabled=true;tell('');try{await f()}catch(e){console.warn('Freunde:',e);tell(bad)}finally{b.disabled=false}};
async function copy(i,t){try{await navigator.clipboard.writeText(t);tell('Kopiert.')}catch{i.focus();i.select();tell('Markiert. Zum Kopieren Strg+C drücken oder lange darauf tippen.')}}
const sharer=(value,label,title)=>{const i=el('input',{type:'text',readOnly:true,value,onfocus:()=>i.select()}),out=[i,el('button',{className:'go',textContent:'Kopieren',onclick:()=>copy(i,value)})];i.setAttribute('aria-label',label);
  if(navigator.share&&matchMedia('(pointer:coarse)').matches)out.push(el('button',{textContent:'Teilen',onclick:()=>navigator.share(/^https?:/.test(value)?{title,url:value}:{title,text:value}).catch(()=>{})}));return el('div',{className:'share'},...out)};
const nameField=()=>{const i=el('input',{type:'text',value:named()?myName():'',maxLength:accounts.MAX,autocomplete:'off',onchange:()=>{mine.name=clean(i.value);i.value=named()?myName():'';store();if(links.size)hello()}});i.dataset.k='name';return el('label',{className:'wide'},'Dein Name für die anderen',i)};
const asked=()=>{if(named())return true;tell('Trag zuerst deinen Namen ein, damit die anderen dich erkennen.');body.querySelector('[data-k=name]')?.focus();return false};
const privacy=()=>el('p',{className:'fine',textContent:'Ihr seid direkt miteinander verbunden. Wer in der Gruppe ist, sieht deinen Namen, deinen Fahrer, Ort, Tempo und Watt und könnte deine IP-Adresse herausfinden. Lade deshalb nur Leute ein, die du kennst.'});
const toggle=(title,text,key,f)=>{const i=el('input',{type:'checkbox',checked:mine[key],onchange:()=>{mine[key]=i.checked;store();f?.()}});return el('label',{className:'set'},el('span',{},el('b',{textContent:title}),el('small',{textContent:text})),i)};
const sharing=()=>toggle('Meine Bestleistungen teilen','FTP, beste Watt, Bestzeiten auf Strecken, an Sprints und Anstiegen samt Geist, wie oft du sie fährst, Kilometer und Level. Dein Gewicht nur grob als leicht, mittel oder schwer. Freunde können damit auch ohne dich gegen dich fahren. Schaltest du es ab, werden die Werte bei ihnen gelöscht, sobald ihr wieder verbunden seid.','share',tellBest);
/* Freunde, die gerade nicht da sind */
let person=null; // Kennung des Freundes, dessen Bestleistungen offen sind
const friends=()=>{const l=mine.list.filter(o=>![...mates.values()].some(f=>f.uid===o.uid));if(!mine.list.length)return[];
  return[el('h3',{textContent:l.length?'Gerade nicht da':'Unterwegs'}),...l.map(o=>{const b=el('button',{textContent:'Bestwerte',onclick:()=>show(o.uid)});return el('div',{className:'mate'},el('span'),el('span',{},el('b',{textContent:o.name}),el('small',{textContent:'FTP '+o.s.ftp+' W · zuletzt am '+new Date(o.at).toLocaleDateString('de-DE',{day:'numeric',month:'numeric'})})),b)}),
    toggle('Freunde als Mitfahrer','Wer gerade nicht da ist, begegnet dir simuliert mit den eigenen Leistungswerten.','npc',()=>{if(!mine.npc)for(const b of api.bots)if(!b.own)plain(b)})]};
function show(u){person=u;load();tell('');draw();box.scrollTop=0}
function profile(o){
  const s=o.s,here=[...mates.values()].some(f=>f.uid===o.uid),me=best,W=v=>v?Math.round(v)+' W':'–',row=(t,a,b,f,less)=>{const x=a&&b&&a!==b&&(less?a<b:a>b),y=a&&b&&a!==b&&!x,c=(v,w)=>el('span',{className:w?'win':'',textContent:v?f(v):'–'});return[t,c(a,x),c(b,y)]};
  const tours=api.tours().filter(q=>s.t[q.id]).map(q=>row(q.name,me?.t[q.id]?.[1],s.t[q.id][1],api.clock,true)),list=tours.length?api.table(['Bestzeit','Du',o.name],tours):null,km=v=>Math.round(v).toLocaleString('de-DE');
  return[el('div',{className:'bar',style:'margin:0 0 6px'},el('button',{textContent:'← Zurück',onclick:()=>{person=null;draw()}})),el('h3',{textContent:o.name}),el('p',{textContent:'Level '+s.lv+' · '+km(s.km)+' km · '+km(s.up)+' Höhenmeter'+(here?' · gerade verbunden':' · Stand vom '+new Date(o.at).toLocaleDateString('de-DE'))}),
    api.table(['Leistung','Du',o.name],[row('FTP',me?.ftp,s.ftp,W),...TIMES.map((t,i)=>row(t,me?.p[i],s.p[i],W))]),
    ...(list?[tours.length>8?el('details',{},el('summary',{textContent:'Bestzeiten auf '+tours.length+' Strecken'}),list):el('div',{style:'margin-top:14px'},list)]:[el('p',{className:'fine',style:'margin-top:12px',textContent:o.name+' hat noch keine Bestzeit mit Trainer.'})]),
    el('p',{className:'fine',style:'margin-top:12px',textContent:'Im freien Rennen unter „Karriere“ kannst du gegen '+o.name+' fahren, auch wenn ihr nicht verbunden seid.'}),
    ...(here?[]:[el('div',{className:'bar'},el('button',{textContent:'Aus der Liste löschen',onclick:()=>forget(o.uid)}))])]}
let invited=null; // Einladung aus der Adresse, die noch angenommen werden muss
const SAY={sucht:'Verbindung wird aufgebaut …',bereit:'Bereit. Wer deinen Link öffnet, taucht hier auf.',stumm:'Der Vermittler ist gerade nicht erreichbar. Er wird weiter versucht. Mit einer Einladung von Hand klappt es auch ohne ihn, siehe unten.'};
const TROUBLE={voll:'Diese Gruppe ist schon voll. Mehr als '+(OTHERS+1)+' Leute gehen nicht.',netz:'Mit jemandem aus der Gruppe klappt die direkte Verbindung nicht. Meist liegt das am Netz, zum Beispiel im Mobilfunk, in einer Firma oder mit VPN. Ein anderes WLAN hilft oft.'};
let details=false;
function draw(){
  const n=mates.size;card.querySelector('small').textContent=meetup?.brief()?meetup.brief():!group?'Einladen und zusammen fahren':n?n===1?[...mates.values()][0].name+' ist dabei':n+' Freunde sind dabei':'Gruppe offen, noch niemand da';
  rows();if(!box.open)return;const active=document.activeElement?.dataset?.k,typed=[...body.querySelectorAll('[data-k]')].map(e=>[e.dataset.k,e.value]); // was gerade getippt wird, bleibt stehen
  if(!self.RTCPeerConnection)body.replaceChildren(el('p',{textContent:'Dieser Browser kann keine direkten Verbindungen aufbauen. Mit einem aktuellen Chrome, Edge, Firefox oder Safari klappt es.'}));
  else if(invited){const b=el('button',{className:'go',textContent:'Mitfahren',onclick:()=>asked()&&tryIt(b,async()=>{const q=invited;if(q.hand){await accept(q.hand);invited=null}else{invited=null;await join(q.code)}draw()},'Diese Einladung lässt sich nicht lesen. Lass dir eine neue schicken.')});
    body.replaceChildren(el('p',{textContent:group?'Du bist in eine andere Gruppe eingeladen. Beim Mitfahren verlässt du deine jetzige.':'Du bist eingeladen, zusammen auf der Insel zu fahren.'}),nameField(),sharing(),privacy(),el('div',{className:'bar'},b,el('button',{textContent:'Nicht jetzt',onclick:()=>{invited=null;box.close()}})))}
  else if(saved(person))body.replaceChildren(...profile(saved(person)));
  else if(!group){const i=el('input',{type:'text',autocomplete:'off',placeholder:'Link oder Code'}),b=el('button',{textContent:'Beitreten'}),o=el('button',{className:'go',textContent:'Gruppe öffnen',onclick:()=>asked()&&tryIt(o,()=>join(random(LEN)),'Das hat nicht geklappt.')});i.dataset.k='code';i.setAttribute('aria-label','Einladung');
    body.replaceChildren(el('p',{textContent:'Öffne eine Gruppe und schick den Link an bis zu '+OTHERS+' Freunde. Alle brauchen nur einen Browser, kein Konto.'}),nameField(),el('div',{className:'bar'},o),el('h3',{textContent:'Du hast eine Einladung bekommen?'}),
      el('form',{className:'share',onsubmit:e=>{e.preventDefault();const q=read(i.value);if(!q)return tell('Das ist keine gültige Einladung. Der Code hat '+LEN+' Zeichen.');tell('');invited=q;draw()}},i,b),...friends(),sharing(),privacy())}
  else{const hand=group==='hand',parts=[];
    if(!hand)parts.push(el('p',{textContent:'Schick diesen Link an deine Freunde:'}),sharer(web?base()+'#gruppe='+group:pretty(group),'Einladungslink','Fahr mit mir auf der Insel'));
    if(answer)parts.push(el('p',{textContent:'Fast fertig: Schick diese Antwort zurück an den, der dich eingeladen hat. Lass die Seite dabei offen.'}),sharer(answer,'Antwort','Antwort auf die Einladung'));
    if(trouble)parts.push(el('p',{className:'warn',textContent:TROUBLE[trouble]}));
    if(!hand&&!n)parts.push(el('p',{className:state==='stumm'?'warn':'',textContent:SAY[state]||''}));
    if(hand&&!n&&!answer)parts.push(el('p',{className:'warn',textContent:'Die Verbindung ist weg. Lass dir eine neue Einladung schicken.'}));
    const start=n&&meetup?meetup.view():[];if(meetup?.ev)parts.unshift(...start.splice(0,1)); // was gerade ansteht, zuerst
    f_rows=el('div');parts.push(f_rows,...start,...friends(),nameField(),sharing());
    if(!hand){const d=el('details',{open:details||!!offer,ontoggle:()=>details=d.open},el('summary',{textContent:'Klappt es nicht? Einladung von Hand'}),el('p',{textContent:'Das geht ohne Vermittler: Du schickst einen langen Link, dein Freund schickt dir eine Antwort zurück, die fügst du hier ein. Jeder Link gilt für einen Freund.'}));
      if(!offer){const b=el('button',{textContent:'Einladung erzeugen',onclick:()=>tryIt(b,invite,'Das hat nicht geklappt. Dein Browser ist dafür vielleicht zu alt.')});d.append(el('div',{className:'bar'},b))}
      else{const t=el('textarea',{placeholder:'Antwort hier einfügen'}),b=el('button',{className:'go',textContent:'Verbinden',onclick:()=>tryIt(b,async()=>{await finish(t.value);tell('Verbindung wird aufgebaut …')},'Diese Antwort passt nicht zu deiner Einladung.')});t.dataset.k='antwort';t.setAttribute('aria-label','Antwort deines Freundes');d.append(sharer(offer,'Einladung von Hand','Fahr mit mir auf der Insel'),t,el('div',{className:'bar',style:'margin-top:0'},b))}
      parts.push(d)}
    parts.push(el('div',{className:'bar'},el('button',{textContent:'Gruppe verlassen',onclick:()=>{tell('');leave()}})));body.replaceChildren(...parts);people()}
  for(const[k,v]of typed){const e=body.querySelector(`[data-k=${k}]`);if(e)e.value=v}if(active)body.querySelector(`[data-k=${active}]`)?.focus()}
let f_rows=null; // Zeilen der Freunde im Fenster, werden laufend aufgefrischt
const pip=f=>{const e=el('i',{className:'pip',ariaHidden:'true'});e.style.background=TINTS[f.lane];return e};
function people(){if(!f_rows?.isConnected)return;const all=[...mates.values()];
  if(f_rows.children.length!==all.length||all.some((f,i)=>f_rows.children[i].dataset.id!==f.id))f_rows.replaceChildren(...all.map(f=>{const b=el('button',{textContent:'Hinfahren',onclick:()=>visit(f)}),v=el('button',{textContent:'Bestwerte',onclick:()=>show(f.uid)}),r=el('div',{className:'mate'},pip(f),el('span',{},el('b'),el('small')),v,b);r.dataset.id=f.id;return r}));
  all.forEach((f,i)=>{const r=f_rows.children[i],s=r.children[1];s.children[0].textContent=f.name;s.children[1].textContent=status(f);r.lastChild.hidden=!onRoad(f);r.children[2].hidden=!saved(f.uid)})}
/* Kleine Liste unter der Karte während der Fahrt */
function rows(){list.hidden=!mates.size;for(const f of mates.values()){
  if(!f.row){f.row=el('li',{},pip(f),el('span',{},el('b'),el('small')));list.append(f.row)}
  const[a,b]=f.row.children[1].children;a.textContent=f.name;b.textContent=meetup?.placeOf(f)||(onRoad(f)&&!api.course&&!api.lobby?gap(f)+(f.state===2?' · Pause':''):status(f))}}
function open(){tell('');details=false;person=null;if(!box.open)box.showModal();draw();box.scrollTop=0}
box.addEventListener('close',()=>{invited=null;api.closed()});

/* ================= Jedes Bild ================= */
let slow=0;
function tick(dt){
  meetup?.tick(dt);
  for(const m of sims.values())if(m.r.g.visible){const far=m.r.g.position.distanceTo(C.position);if(m.tag)m.tag.visible=far>3;sign(m,'simuliert · '+m.w+' W','#8b7a57');hang(m,far)}
  if(!mates.size)return;const now=performance.now(),fade=Math.exp(-dt*4),p=api.me.g.position,eye=C.position;slow+=dt;const full=slow>.25;if(full)slow=0;
  dirAt(ride.d,H);for(const f of mates.values()){const g=f.r?.g;f.ahead=NaN;if(!g)continue;
    if(!onRoad(f)||api.course||api.garage){g.visible=false;if(f.dot)f.dot.style.display='none';continue}
    spot(f,now);f.err.multiplyScalar(fade);P.add(f.err);const x=meetup?.lane(f)??LANES[f.lane],flat=Math.hypot(D.x,D.z)||1,away=Math.hypot(P.x-p.x,P.z-p.z);
    {const c=at(ride.d,W),dx=P.x-c.x,dz=P.z-c.z;if(D.x*H.x+D.z*H.z>.5&&Math.abs(dx*H.z-dz*H.x)<4&&f.state===1&&now-f.heard<2500)f.ahead=dx*H.x+dz*H.z} // Meter vor dir auf derselben Straße
    if(full){f.dot??=dot(56,TINTS[f.lane]);if(!f.dot.isConnected)$('dots')?.append(f.dot);f.dot.style.display='';f.dot.setAttribute('cx',P.x*MAP);f.dot.setAttribute('cy',P.z*MAP);f.dot.setAttribute('r',56*api.zoom);f.dot.setAttribute('stroke-width',14*api.zoom)}
    if(g.visible=away<400){g.position.set(P.x-D.z/flat*x,P.y+.05*(1-Math.abs(x)/4),P.z+D.x/flat*x);g.rotation.y=Math.atan2(D.x,D.z);g.rotation.x=-Math.asin(clamp(D.y,-1,1));g.rotation.z=f.lean||0;
      const far=g.position.distanceTo(eye);if(far<2.4){g.visible=false;continue} // nicht direkt vor der Kamera
      treten(f.r,dt,f.v,0,f.w/220,f.cad);sign(f);hang(f,far);if(f.tag)f.tag.visible=far>4.5}} // dicht neben der Kamera wäre das Schild riesig
  if(full){rows();if(box.open)people()}}

/* ================= Start ================= */
const arrive=()=>{if(!/^#(gruppe|einladung)=/.test(location.hash))return false;const q=read(location.hash);history.replaceState(null,'',location.pathname+location.search);if(!q){open();tell('Dieser Einladungslink ist unvollständig. Lass ihn dir noch einmal schicken.');return true}if(q.code&&q.code===group){open();return true}open();invited=q;draw();return true};
/* Gemeinsamer Start liegt in treffen.js. Fehlt die Datei, sieht man sich nur unterwegs */
const meetup=self.treffen?.({...api,mates,ME,TINTS,send,random,draw,close:()=>box.close(),show:()=>api.halt(open),
  start(q){box.close();api.start(q)},get lobby(){return api.lobby},get paused(){return api.paused},get watt(){return api.watt},get way(){return api.course?'':api.way},get trainer(){return api.trainer}})||null;
/* Fährt ein Freund dicht vor dir? Dann hast du Windschatten wie hinter jedem anderen Fahrer */
const draft=()=>{for(const f of mates.values())if(f.ahead>1.5&&f.ahead<7)return true;return false};
addEventListener('hashchange',arrive);setInterval(pulse,200);draw();
if(!arrive())try{const c=sessionStorage.getItem(STAY);if(c&&read(c)?.code)join(c)}catch{} // nach dem Neuladen wieder in die Gruppe
store();
return{hallo:()=>{if(links.size)hello()},crew:()=>[...mates.values()].map(f=>f.crew).filter(Boolean),tick,open,plain,draft,meetup,get hold(){return!!meetup?.hold},get busy(){return!!meetup?.busy},pace:(v,dt)=>meetup?.pace(v,dt)??null,board:()=>meetup?.board()||null,status:()=>meetup?.status()||null,answer:y=>!!meetup?.answer(y),join:join_,guests,saved:()=>mine.list,news:recheck,ghost,sims,emote:n=>{if(links.size&&!api.lobby&&!api.garage&&Object.hasOwn(EMOTES,n))send({k:'e',n})},mates,links,visit,get group(){return group},get state(){return state}}};

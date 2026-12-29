/* Die Crew: feste Figuren mit eigenem Aussehen, die nur sieht, wer sich als Crew anmeldet. Alle anderen merken davon nichts.

   Repo und App sind öffentlich, die Figuren sind es nicht. Sie liegen verschlüsselt in crew/a.bin bis crew/e.bin (AES-GCM, der Schlüssel entsteht mit PBKDF2 aus dem
   Crew-Passwort). Eingepackt werden sie mit werkzeug/crew/packen.mjs. Klartext, Namen und Passwort gehören nie ins Repo, auch nicht in Commits und Pull Requests.
   Nach der Anmeldung merkt sich das Gerät den Schlüssel, und jeder Account, wer mit ihm fährt. Wer selbst fährt, begegnet sich nicht.

   self.crew.auf(passwort)       anmelden, liefert false beim falschen Passwort
   self.crew.lade(api)           Figuren entschlüsseln und ihre Trikots, Räder und Emotes anmelden, sofern das Gerät angemeldet ist
   self.crew.ich, .waehle(platz) wer mit diesem Account fährt; '' heißt Gast, dann ist keine Figur unterwegs
   self.crew.kasten(neu)         Abschnitt für das Fenster „Accounts“
   self.crew.unterwegs(api)      Begegnungen, siehe unten */
{
const PLATZ=[...'abcde'],SALZ='kxPq4nT0sV7eWm2cYb9LrA==',RUNDEN=1000000; // packen.mjs liest SALZ und RUNDEN von hier
const TUER='inselrunde@crew',WER=accounts.key('inselrunde-crew'); // Schlüssel fürs Gerät, gewählte Figur je Account
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),text=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const get=k=>{try{return localStorage.getItem(k)||''}catch{return''}},set=(k,v)=>{v?localStorage.setItem(k,v):localStorage.removeItem(k)};
const el=(tag,o={},...kids)=>{const e=Object.assign(document.createElement(tag),o);e.append(...kids);return e};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,chance=(a,b)=>a+Math.random()*(b-a);
const figuren=[];let api=null,wer=get(WER),laden=null;

/* ================= Schloss ================= */
const schluessel=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
const hole=async(p,key)=>{const r=await fetch('crew/'+p+'.bin?v='+self.crew.stand);if(!r.ok)return null;const b=new Uint8Array(await r.arrayBuffer());
 const klar=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12)); // wirft beim falschen Schlüssel
 return new Response(new Blob([klar]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()};
async function auf(pass){
 const roh=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.trim()),'PBKDF2',false,['deriveBits']),raw=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(SALZ),iterations:RUNDEN},roh,256),key=await schluessel(raw);
 let da=null;try{for(const p of PLATZ)if((da=await hole(p,key))!==null)break}catch(e){if(e.name==='OperationError')return false;throw e}
 if(da===null)throw Error('Die Crew ist gerade nicht erreichbar.');set(TUER,text(raw));await lade();return true}
/* Eine Figur ist der Rumpf einer Funktion mit api als Parameter. AES-GCM lässt nur durch, was mit dem Passwort eingepackt wurde */
function figur(code,platz){
 const E=n=>'crew-'+platz+'-'+n,f=new Function('api',code)({...api.bau,bau:api.finest?.bau,trikots:api.trikots,EMOTES:api.EMOTES,props:api.props,
  trikot:(n,farben,art)=>{api.trikots.LIST[E(n)]=[n,farben,art];return E(n)},rahmen:(n,f)=>{api.finest?.neu(E(n),f);return E(n)},laufrad:(n,f)=>{api.finest?.neuesLaufrad(E(n),f);return E(n)},
  emote:(n,e)=>{api.EMOTES[E(n)]=e;return E(n)},prop:(n,f)=>{api.props[E(n)]=f;return E(n)}});
 return{emotes:[],gruss:'winken',cda:.3,...f,form:{flach:1,berg:1,ausdauer:1,sprint:1,...f.form},platz,modelle:{}}}
const lade=a=>{if(a)api=a;return laden=(async()=>{
 const raw=get(TUER);if(!raw||!api||figuren.length)return;const key=await schluessel(bytes(raw));
 for(const p of PLATZ)try{const code=await hole(p,key);if(code)figuren.push(figur(code,p))}catch(e){if(e.name==='OperationError'){set(TUER,'');figuren.length=0;return}console.error('Crew '+p+':',e)} // das Passwort hat sich geändert, also neu anmelden
 api.neu?.()})().catch(e=>console.warn('Crew:',e.message))};
/* Baut den Fahrer dieser Figur in kleinen Schritten. art: 'berg' oder 'flach', wer nur ein Rad hat, nimmt immer dasselbe */
const radArt=(f,art)=>f.raeder?.[art]?art:'eins';
const bauer=function*(f,art){const n=radArt(f,art),l={...f.look,...f.raeder?.[n]},o={...f.look.o,...f.raeder?.[n]?.o,k:f.cm/180,ph:Math.random()*6};
 const r=yield*api.rider.nachundnach(l.jersey,l.accent,l.frame,l.skin,l.hair,o);r.g.visible=false;r.step(0,0,0);return r};

/* ================= Anmelden ================= */
function kasten(neu){
 const fertig=()=>neu(),ich=figuren.find(f=>f.platz===wer),box=el('div',{});
 if(!figuren.length){
  const i=el('input',{type:'password',autocomplete:'current-password',maxLength:60}),b=el('button',{className:'go',textContent:'Anmelden'}),m=el('p',{role:'status'});
  box.append(el('p',{textContent:'Nur für die Crew. Einmal anmelden, danach merkt sich das Gerät die Anmeldung. Als Gast brauchst du nichts zu tun.'}),
   el('form',{onsubmit:async e=>{e.preventDefault();if(!i.value||b.disabled)return;b.disabled=true;m.textContent='Einen Moment …';
     try{if(await auf(i.value))return fertig();m.textContent='Das Passwort stimmt nicht.';i.select()}catch(x){m.textContent=x.message}b.disabled=false}},el('label',{className:'wide'},'Crew-Passwort',i),el('div',{className:'bar',style:'margin-top:0'},b)),m);
  return box}
 const knopf=(p,t)=>{const b=el('button',{textContent:t,onclick:()=>{waehle(p);fertig()}});b.setAttribute('aria-pressed',(ich?.platz||'')===p);return b};
 box.append(el('p',{textContent:'Wer fährt mit dem Account „'+accounts.name+'“? '+(ich?'Die anderen begegnen dir ab und zu unterwegs.':'Als Gast begegnet dir niemand aus der Crew.')}),
  el('div',{className:'bar crewwahl',role:'group',ariaLabel:'Wer fährt?'},...figuren.map(f=>knopf(f.platz,f.name)),knopf('','Gast')),
  el('div',{className:'bar'},el('button',{textContent:'Gerät von der Crew abmelden',onclick:()=>{set(TUER,'');waehle('');figuren.length=0;fertig()}})));
 return box}
const waehle=p=>{wer=PLATZ.includes(p)?p:'';try{set(WER,wer)}catch{}api?.neu?.()};

/* ================= Begegnungen =================
   Jede Figur kommt je Fahrt höchstens einmal, nie zwei gleichzeitig, dazwischen liegen Minuten. Zwei Arten:
   gleiche Richtung: Wer langsamer ist, taucht vor dir auf, wer schneller ist, kommt von hinten. Dann geht es ein Stück gemeinsam (phase 'mit'), bis die Kraft ausgeht, die Person davonzieht oder beide ihr eigenes Tempo fahren ('los').
   Gegenrichtung: Gruß, dann dreht die Person hinter dir um, holt auf, fährt ein bis drei Minuten mit und kehrt wieder um. Auf kurzen Runden trifft man sich noch einmal, genau dann, wenn beide wieder am selben Ort sind.
   In deiner Richtung leiht sich die Figur den Platz eines Mitfahrers (b), so gelten Windschatten, Rangliste und Karte von selbst. In der Gegenrichtung und beim Wenden fährt sie frei (p).

   api: {ride, bots, rider, slope, push, runde, ende, frei, gesperrt, ruhig, watt, seen, say, stelle, plain, release, warm, add, online} */
const LINKS=.45,DRUEBEN=-2.7,NAH=2.2,SICHT=300;
function unterwegs(q){
 const{ride,bots,slope}=q;let plan=[],pause=0,b=null,p=null,f=null,phase='',t=0,dauer=0,kraft=0,tag=1,ruf=0,naht=null,getroffen=new Set(),spaeter=[],kurz=false,runden=null,dran=0,zwang={};
 const id=()=>'crew:'+f.platz,cp=(o,g)=>o.ftp*tag*mix(o.form.flach,o.form.berg,clamp((g-1)/4,0,1)); // was die Person heute auf Dauer tritt, je nach Steigung
 const braucht=(o,v,g)=>{const s=g/100,n=1/Math.hypot(1,s);return v*((o.kg+9)*9.81*(s*n+.004*n)+.6*o.cda*v*v)/.97};
 const tempo=(o,w,g)=>{let v=7;for(let i=0;i<40;i++)v=q.push(v,w,o.kg+9,g,o.cda,.6);return clamp(v,1.8,16)};
 const berg=()=>{let up=0;const h=Math.min(ride.d+3000,q.ende());for(let d=ride.d;d<h;d+=50)up+=Math.max(0,slope(d))*.5;return up>75?'berg':'flach'};
 const ruhe=()=>{phase='';b=p=f=null;zwang={};pause=chance(300,660)};
 const weg=()=>{if(b&&b.rival===id()){q.release(b);b.d=ride.d-999}if(p){p.r.g.visible=false;if(p.r.busy)p.r.hush()}ruhe()};
 const darf=o=>(o.platz!==wer||zwang.selbst)&&!getroffen.has(o.platz)&&!q.online().includes(o.platz)&&!bots.some(x=>x.name===o.name);
 function reset(){if(phase)weg();for(const s of spaeter)s.r.g.visible=false;spaeter=[];getroffen=new Set();naht=null;pause=chance(150,330);
  plan=wer?figuren.filter(o=>Math.random()<.8).sort(()=>Math.random()-.5):[]}
 /* Modelle in kleinen Schritten bauen: auf der Startseite und in der Pause die nächsten beiden, unterwegs nur, wer gleich dran ist */
 function bau(ruhig){
  if(!naht){const l=plan.filter(o=>(o.platz!==wer||zwang.selbst)&&!getroffen.has(o.platz)).slice(0,ruhig?2:pause<45?1:0),art=l.length&&berg(),o=l.find(o=>!o.modelle[radArt(o,art)]);if(!o)return;naht={o,n:radArt(o,art),g:bauer(o,art)}}
  const at=performance.now();try{do{const s=naht.g.next();if(s.done){naht.o.modelle[naht.n]=s.value;q.add(s.value.g);q.warm(s.value);naht=null;return}}while(performance.now()-at<1.5)}
  catch(e){console.error('Crew:',e);plan=plan.filter(o=>o!==naht.o);naht=null}}
 const leihe=(r,d,x,v)=>{const m=bots.filter(o=>!o.own&&!o.weg&&!q.seen(o)&&!q.held(o)).sort((a,z)=>a.d-z.d)[0];if(!m)return false;q.plain(m);
  m.own={r:m.r,name:m.name};m.r.g.visible=false;if(m.r.busy)m.r.hush();m.r=r;m.name=f.name;m.rival=id();m.on=m.skip=null;m.kg=f.kg;m.w=cp(f,0);m.d=d;m.x=x;m.v=v;b=m;return true};
 function start(){
  const o=plan.find(darf);if(!o)return void(pause=60);const r=o.modelle[radArt(o,berg())]||Object.values(o.modelle)[0];if(!r)return; // wird gerade gebaut
  f=o;tag=chance(.74,.9);t=0;kurz=false;runden=null;kraft=f.ftp*60*f.form.sprint;dauer=chance(100,240)*f.form.ausdauer;ruf=chance(8,14);dran=Math.random()*f.emotes.length|0;
  const L=q.runde(),v=tempo(f,cp(f,slope(ride.d)),slope(ride.d));
  if((zwang.gegen??Math.random()<.4)&&ride.d+SICHT+40<q.ende()){getroffen.add(f.platz);phase='entgegen';p={r,d:ride.d+SICHT+20,x:DRUEBEN,v:6,dreh:Math.PI,wende:zwang.wende??true,gruss:false,rest:L&&L<9000?2:0,L};return}
  const hinten=zwang.hinten??v>ride.v+.2,d=hinten?ride.d-45:ride.d+SICHT+30;if(!hinten&&d>q.ende()||!leihe(r,d,hinten?LINKS:2.4,hinten?ride.v+1.5:v))return ruhe();
  getroffen.add(f.platz);phase='kommt'}
 const los=(text,w)=>{if(text)q.say(f.name+text,5000);b.lane=2.4;b.cool=60;b.on=b.skip=null;b.w=clamp(w,50,380);phase='los';t=0};
 /* Neben dir herfahren. ziel: Meter vor dir */
 function neben(dt,ziel,mehr){
  const gap=b.d+b.v*dt-ride.d,g=slope(b.d);let v=clamp(ride.v+clamp((ziel-gap)*.4,-2,mehr),b.v-3*dt,b.v+2.5*dt),x=LINKS;
  for(const o of bots)if(o!==b){const a=o.d-b.d;if(a<-1||a>14||o.x>1.3)continue;if(o.v<ride.v+.5)x=Math.min(x,Math.max(-.3,o.x-.75));if(a>0&&a<5&&Math.abs(o.x-b.x)<.6)v=Math.min(v,Math.max(0,o.v+(a-2.6)*.5,b.v-3*dt))}
  b.v=Math.max(0,v);b.d+=b.v*dt;b.x+=clamp(x-b.x,-.8*dt,.6*dt);
  kraft=Math.min(f.ftp*60*f.form.sprint,kraft-(braucht(f,b.v,g)-cp(f,g)*1.12)*dt);return gap}
 const zeigt=()=>phase==='mit'&&!!b&&f.emotes.includes(b.r.busy); // eines der eigenen Emotes läuft, die Kamera zeigt es von vorn
 const huelle=r=>({r,d:b.d,x:b.x,v:b.v,dreh:0});
 function tick(dt){
  if(!wer||!figuren.length){if(phase)weg();return}
  for(const s of[...spaeter]){s.d-=tempo(s.f,cp(s.f,-slope(ride.d)),-slope(ride.d))*dt;const g=s.d-ride.d;if(g<SICHT+20){spaeter.splice(spaeter.indexOf(s),1);if(phase||q.gesperrt()||q.online().includes(s.f.platz)||g<SICHT-60)continue;f=s.f;phase='entgegen';t=0;p={r:s.r,d:s.d,x:DRUEBEN,v:6,dreh:Math.PI,gruss:false,rest:s.rest-1,L:s.L,wieder:true}}}
  if(phase&&f&&(q.online().includes(f.platz)||q.gesperrt()&&phase!=='los'))return weg(); // fährt jetzt selbst mit, oder ein Rennen hat die Straße für sich
  if(!phase){if(ride.v>2)pause-=dt;if(pause<=0&&ride.v>2.5&&q.frei())start();return}
  t+=dt;
  if(b&&b.rival!==id())return ruhe(); // der Platz ist wieder vergeben
  if(phase==='kommt'){
   const vorn=b.d>ride.d+12;
   if(vorn){const g=slope(b.d);b.v=q.push(b.v,cp(f,g)*.85,f.kg+9,g,f.cda,dt);b.d+=b.v*dt;b.x+=clamp(2.4-b.x,-.5*dt,.5*dt);if(b.d-ride.d>SICHT+60){getroffen.delete(f.platz);plan.push(...plan.splice(plan.indexOf(f),1));return weg()}if(t>300)return los('',cp(f,g)*.85)} // nie eingeholt, dann vielleicht später
   else{const gap=neben(dt,NAH,kurz?3.5:2.8);if(gap<(kurz?-220:-90))return weg();if(t>240)return los('',cp(f,slope(b.d))*.8);if(gap>-2){phase='mit';t=0;if(kurz)kraft=Math.max(kraft,f.ftp*110);b.r.emote(f.gruss);q.say(f.name+(kurz?' hat gewendet und fährt ein Stück mit.':' fährt ein Stück mit.'),5000)}}
   return}
  if(phase==='mit'){
   const g=slope(b.d),gap=neben(dt,ruf<3||zeigt()?.5:NAH,2.8); // fürs Emote auf gleicher Höhe, dann sind beide von vorn zu sehen
   if((ruf-=dt)<0&&!b.r.busy&&b.v<12.5&&q.ruhig()){ruf=chance(35,65);const l=f.emotes;if(l.length)b.r.emote(l[dran++%l.length])}
   if(gap<-70)return weg();
   if(zeigt())return; // erst zu Ende zeigen
   if(kurz&&t>dauer){b.r.emote(f.gruss);q.say(f.name+' dreht wieder um. Bis bald!',5000);p=huelle(b.r);const m=b;b=null;m.r=m.own.r;q.release(m);m.d=ride.d-999;p.r.g.visible=true;phase='zurueck';t=0;return}
   if(kraft<0&&(!kurz||t>60))return los(g>2.5?' muss am Berg abreißen lassen.':' muss abreißen lassen.',cp(f,g)*.8);
   if(!kurz&&t>dauer){const v=tempo(f,cp(f,g)*1.05,g);if(v>ride.v+.4)return los(' zieht davon.',cp(f,g)*1.12);b.r.emote(f.gruss);return los(' fährt jetzt im eigenen Tempo weiter.',cp(f,g)*.8)}
   return}
  if(phase==='los'){ // rollt mit den anderen Mitfahrern weiter, mit der eigenen Stärke
   if(t<3)return;const g=slope(b.d),v=b.d-ride.d;b.w=clamp(cp(f,g)*(v>0?1.05:.8),50,380);if(v>SICHT||v<-55)weg();return}
  /* frei: Gegenrichtung und Wenden */
  if(phase==='entgegen'){
   const gap=p.d-ride.d;if(!p.gruss&&gap<16+(p.v+ride.v)*1.1){p.gruss=true;p.r.emote(f.gruss);q.say(f.name+(p.wieder?' kommt dir schon wieder entgegen.':' kommt dir entgegen.'),4500)}
   const g=-slope(p.d),ziel=p.wende&&gap<34?2.2:tempo(f,cp(f,g),g);p.v+=clamp(ziel-p.v,-3.5*dt,1.5*dt);p.d-=Math.max(1.5,p.v)*dt;
   if(p.wende&&gap<-3){phase='wende';t=0;runden={rest:p.rest,L:p.L}}
   else if(gap<-32){p.r.g.visible=false;if(p.r.busy)p.r.hush();if(p.rest>0&&p.L)spaeter.push({f,r:p.r,d:p.d+p.L,rest:p.rest,L:p.L});return ruhe()}
   else if(p.d<2)return weg();
   return}
  if(phase==='wende'){ // in drei Sekunden auf deine Spur
   const u=Math.min(1,t/3),s=u*u*(3-2*u);p.dreh=Math.PI*(1-s);p.x=mix(DRUEBEN,LINKS+.3,s);if(u<1)p.v=2.2;p.d-=Math.cos(Math.PI*s)*p.v*dt;
   if(u<1)return;if(!leihe(p.r,p.d,p.x,Math.max(2.5,p.v))){if(p.d-ride.d<-120||t>40)return weg();p.v=Math.min(p.v+2.5*dt,ride.v);return} // gerade kein Platz frei: hinter dir herfahren, bis einer frei wird
   p.r.g.visible=true;p=null;kurz=true;phase='kommt';t=0;dauer=chance(75,150)*f.form.ausdauer;return}
  if(phase==='zurueck'){
   const u=clamp((t-1.2)/3,0,1),s=u*u*(3-2*u);p.dreh=Math.PI*s;p.x=mix(p.x0??=p.x,DRUEBEN,s);const ziel=u<1?2.2:7;p.v+=clamp(ziel-p.v,-3.5*dt,1.5*dt);p.d+=Math.cos(Math.PI*s)*p.v*dt;if(p.d-ride.d<-70||p.d<2){const s=runden?.rest>0&&runden.L&&p.d>2&&{f,r:p.r,d:p.d+runden.L,...runden};weg();if(s)spaeter.push(s)}}}
 /* Lage der frei fahrenden Figur, einmal je Bild */
 function male(dt,rock,zeigen){if(!p)return;const r=p.r,on=zeigen&&p.d-ride.d<SICHT&&p.d>0;r.g.visible=on;if(!on)return;q.stelle(r,p.d,p.x,p.dreh,p.v*rock);r.step(dt,p.v,p.dreh>2&&-slope(p.d)<-3?0:76)}
 return{tick,male,reset,bau,holds:x=>x===b&&phase!=='los'&&!!phase,get da(){return!!phase&&phase!=='los'},get schau(){return zeigt()?b.r:null},get neben(){return phase==='mit'||phase==='kommt'?b:null},
  reroute(d){if(p&&p.d>d||b&&b.d>d)weg();spaeter=[]},get stand(){return{phase,wer:f?.platz,b,p,t,kraft,pause,plan:plan.map(o=>o.platz),getroffen:[...getroffen],spaeter:spaeter.length}},
  jetzt(platz,o={}){if(phase)weg();getroffen.delete(platz);zwang=o;const a=figuren.find(x=>x.platz===platz);plan=[a,...plan.filter(x=>x!==a)];pause=0;return!!a}}}; // für Tests und testen.js, o: {gegen, wende, hinten, selbst}
self.crew={stand:'2',PLATZ,auf,lade,kasten,waehle,unterwegs,figur,bauer,figuren,get bereit(){return laden},get offen(){return figuren.length>0},get wer(){return figuren.length?wer:''},get ich(){return figuren.find(f=>f.platz===wer)||null}};
}

/* Karriere der Inselrunde: die Kampagne aus kampagne.js, feste Rivalen, die sich merken, wer zuletzt gewonnen hat, die Liga aus liga.js, die Rundfahrt aus rundfahrt.js und freie Rennen aus rennen.js.

   index.html ruft self.karriere(api) einmal nach dem Aufbau der Welt auf und danach bei jedem gefahrenen Schritt tick(dt, watt, was).
   Ein Rivale übernimmt unterwegs den Platz eines Mitfahrers, der gerade nicht zu sehen ist. Es fährt also nie jemand zusätzlich mit.
   Duelle zählen nur mit echtem Trainer. Der Rivale fährt mit seiner eigenen Leistung und wartet nicht auf dich. */
self.karriere=api=>{
const{cfg,ride,live,say,sound,konto,slope,high,push,rider,add,BOTS,el,dec,coin,clock,emote}=api;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,chance=(a,b)=>a+Math.random()*(b-a),any=l=>l[Math.random()*l.length|0];
const tiles=l=>api.ui().tiles(l),table=(...a)=>api.ui().table(...a);
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},num=(v,d=0)=>Number.isFinite(v)?v:d;

/* ================= Die Rivalen =================
   f: Schwellenleistung am Anfang als Anteil an deiner FTP. berg: wie gern der Rivale am Berg herausfordert, 0 bis 1.
   art: gleich (gleichmäßig), antritt (spart für den Schluss), vorn (geht hart los), lauer (bleibt an deinem Hinterrad, wenn er kann) */
const CAST=[
 {id:'nadia',name:'Nadia',typ:'Bergziege',info:'Leicht wie eine Feder. Am Berg kaum zu halten, im Flachen verliert sie Zeit.',kg:54,f:.75,cda:.275,berg:1,art:'gleich',look:[0x6a3fa0,0xf8f5ec,'#c98f6b','#17130f',{figur:'frau',hair:'zopf',k:.92,wide:.92,muster:'ring'}],
  hallo:'Oben wartet die Aussicht. Auf mich jedenfalls.',sieg:'Bergauf zählt jedes Gramm.',pleite:'Am Berg geschlagen? Das passiert mir nicht zweimal.',rache:'Du hast mich zuletzt abgehängt. Heute nicht.',top:'Na, wieder mit Blick auf mein Hinterrad?'},
 {id:'rocco',name:'Rocco',typ:'Sprinter',info:'Breite Schultern, große Klappe. Spart Kraft für die letzten 200 Meter.',kg:86,f:1.02,cda:.34,berg:.05,art:'antritt',look:[0x16191b,0xf7c62f,'#b57a52','#17130f',{k:1.03,wide:1.15,fit:1,muster:'streifen'}],
  hallo:'Auf den letzten Metern gehört die Straße mir.',sieg:'Zu früh gefreut!',pleite:'Pah. Ich hatte Gegenwind.',rache:'Ich habe da noch eine Rechnung offen.',top:'Schon wieder du? Das wird schnell gehen.'},
 {id:'henrike',name:'Henrike',typ:'Zeitfahrerin',info:'Fährt wie ein Uhrwerk. Im Flachen und gegen die Uhr am stärksten.',kg:70,f:.95,cda:.285,berg:.25,art:'gleich',look:[0x1c8c96,0xf4f2ec,'#e6b792','#c79a4a',{figur:'frau',hair:'bob',helmet:'aero',pose:'tief',wheel:'hoch'}],
  hallo:'Ich fahre meinen Rhythmus. Komm mit, wenn du kannst.',sieg:'Genau nach Plan.',pleite:'Sauber gefahren. Ich schaue mir meine Werte noch mal an.',rache:'Ich habe nachgerechnet. Heute reicht es.',top:'Meine Zahlen sprechen für mich.'},
 {id:'jonte',name:'Jonte',typ:'Allrounder',info:'Kann alles ein bisschen und verliert nie die Laune.',kg:74,f:.97,cda:.315,berg:.5,art:'gleich',look:[0x2f9e44,0xf4f2ec,'#e0ac86','#a8743a',{beard:'bart',muster:'halb'}],
  hallo:'Lust auf ein kleines Rennen?',sieg:'Das war knapp! Noch mal?',pleite:'Stark! Das üben wir noch.',rache:'Letztes Mal warst du besser. Ich habe trainiert.',top:'Komm, diesmal schaffst du es bestimmt.'},
 {id:'alwin',name:'Alwin',typ:'Alter Fuchs',info:'Vierzig Jahre im Sattel. Bleibt an deinem Hinterrad und geht erst am Schluss vorbei.',kg:69,f:.92,cda:.31,berg:.4,art:'lauer',look:[0x8d2f45,0xf2dfb2,'#d9a27c','#c9c5bd',{beard:'bart',frame:'stahl'}],
  hallo:'Fahr du ruhig vor. Ich schaue mir das an.',sieg:'Mit Köpfchen, nicht mit Kraft.',pleite:'Respekt. So etwas sehe ich selten.',rache:'Noch mal lasse ich dich nicht so ziehen.',top:'Du lernst es schon noch.'},
 {id:'suki',name:'Suki',typ:'Ausreißerin',info:'Geht sofort in die Vollen und hofft, dass es bis oben reicht.',kg:59,f:.83,cda:.285,berg:.65,art:'vorn',look:[0xe0559a,0x23272b,'#e0ac86','#17130f',{figur:'frau',hair:'dutt',k:.94,wide:.94,muster:'karo'}],
  hallo:'Wer zuerst zuckt, verliert!',sieg:'Und tschüss!',pleite:'Zu schnell los. Schon wieder.',rache:'Diesmal gehe ich noch früher!',top:'Kommst du diesmal mit?'}];
/* Gastfahrer der Kampagne, dazu Trainer Jochen aus jochen.js: keine Rivalen, also ohne Duelle unterwegs, Liga und freie Rundfahrt */
const GUEST=[{id:'vega',name:'Vega',typ:'Team Orkan',info:'',kg:63,f:.98,cda:.29,berg:.6,art:'gleich',look:[0x23272b,0x8fa3b5,'#e6b792','#8a2f1c',{figur:'frau',hair:'zopf',helmet:'aero',pose:'tief',wheel:'hoch',muster:'halb'}],
 hallo:'Fangen wir an.',sieg:'Wie erwartet.',pleite:'Das war ... schön.',rache:'Noch einmal.',top:'Noch einmal.'},...(self.jochen?[self.jochen.cast]:[])],FOLK=[...CAST,...GUEST];
const byId=Object.fromEntries(CAST.map(c=>[c.id,c]));

/* ================= Spielstand =================
   r[id]: w Schwellenleistung, w0 am Anfang, won und lost aus deiner Sicht, row Siege in Folge, last {t,won,wo,by}. log: Siege mit Zeitpunkt */
const KEY=accounts.key('inselrunde-karriere');
const load=()=>{let q={};try{q=obj(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){console.warn('Karriere:',e.message)}
 const k={...q,ftp:num(q.ftp,cfg.ftp),n:num(q.n),r:{...obj(q.r)},log:Array.isArray(q.log)?q.log:[],liga:obj(q.liga),tour:q.tour||null,tours:Array.isArray(q.tours)?q.tours:[],story:q.story&&obj(q.story).done?{...q.story,done:obj(q.story.done),fails:obj(q.story.fails)}:{done:{},fails:{}}};
 for(const c of FOLK){const o=obj(k.r[c.id]),w=num(o.w,k.ftp*c.f);k.r[c.id]={won:num(o.won),lost:num(o.lost),row:num(o.row),w,w0:num(o.w0,w),last:o.last||null}}
 return k};
let k=load();addEventListener('storage',e=>{if(e.key===KEY)k=load()});
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(k))}catch(e){console.warn('Karriere:',e.message)}};
const bound=(c,w)=>clamp(w,c.kg*1.3,c.kg*5.4); // glaubhafte Grenzen je Kilogramm
/* Neue FTP: Die Rivalen gehen einen Teil des Wegs mit */
const follow=()=>{if(cfg.ftp===k.ftp)return;const q=1+(cfg.ftp/k.ftp-1)*.6;for(const c of FOLK){const o=k.r[c.id];o.w=bound(c,o.w*q)}k.ftp=cfg.ftp;keep()};follow();

/* ================= Wie ein Rivale fährt ================= */
const hold=t=>1+.9/(t/60+2); // so viel mehr als die Schwelle hält man über t Sekunden durch
const effort=(c,p,left)=>c.art==='antritt'?(left<220?1.55:.95):c.art==='vorn'?(p<.3?1.16:.94):c.art==='lauer'?(left<260?1.25:.97):1; // p: Anteil der Strecke, left: Meter bis zum Ziel
const MASS=8.5;
/* Geschätzte Fahrzeit über den Abschnitt */
const guess=(c,w,a,b)=>{let d=a,v=7,t=0;while(d<b&&t<3600){v=Math.max(1,push(v,w,c.kg+MASS,slope(d),c.cda,1));d+=v;t++}return t};

/* ================= Duell unterwegs =================
   ask (Frage, der Rivale schließt auf), ready (nebeneinander zur Startlinie rollen), run (Rennen) */
const ASK=14,FIRST=180,PAUSE=600; // Sekunden: zum Antworten, bis zur ersten Frage, zwischen zwei Duellen
let duel=null,since=0,look=0,next=FIRST;
const models={};
const model=c=>c.model?c.model():models[c.id]??=(()=>{const[j,h,skin,hair,o]=c.look,r=rider(j,h,h,skin,hair,o);r.g.visible=false;add(r.g);r.step(0,0,0);return r})();
const swap=(b,c)=>{b.own={r:b.r,name:b.name};b.r.g.visible=false;if(b.r.busy)b.r.hush();b.r=model(c);b.name=c.name;b.rival=c.id};
const release=b=>{if(!b.own)return;b.r.g.visible=false;if(b.r.busy)b.r.hush();b.r=b.own.r;b.name=b.own.name;b.own=null;b.rival=null;b.race=false;if(b.away){b.away=false;b.d=ride.d-999;b.dot.style.display=''}};
/* Fahrer eines Rennens auf die Straße bringen. list: [{c,d,v,lane}], c ist ein Rivale. Alle anderen haben statt c einen Namen n und fahren im Körper eines Mitfahrers, es kommt also kein Modell dazu.
   start: am Start dürfen sie direkt neben dir stehen. all: Das Rennen hat die Straße für sich, wer nicht mitfährt, ist solange weg */
const FRAUEN=/^(Clara|Esther|Gesa|Isa|Maren|Paula|Svea|Ulla|Wanda)$/;
const LEFT=.45; // so weit links fährt höchstens, wer in deine Richtung unterwegs ist, die Mittellinie liegt bei 0. Nur ein Rennfeld darf etwas darüber
const lend=(b,n)=>{api.plain?.(b);b.own={r:b.r,name:b.name};b.name=n;b.race=true;b.on=b.skip=null};
const park=b=>{if(b.away)return;if(b.own)release(b);b.own={r:b.r,name:b.name};b.race=b.away=true;b.d=-1e9;b.v=0;b.dot.style.display='none'};
function stage(list,start,all){
 const near=o=>Math.abs(o.d-ride.d),idOf=o=>o.c?o.c.id:o.key||o.n;
 if(all)list=[...list].sort((p,q)=>near(p)-near(q));
 for(const[i,{c,d,v,lane,n,key}]of list.entries()){const g=d-ride.d,id=c?c.id:key||n;let b=BOTS.find(b=>b.rival===id);
  if(g<-32||g>318){if(b){release(b);b.v=v}continue}
  if(!b){if(!start&&g>-25&&g<(all?120:250))continue; // niemand taucht aus dem Nichts auf
   const idle=BOTS.filter(b=>!b.own||b.away);
   b=(all?idle.find(b=>!c&&b.woman===FRAUEN.test(n))||idle[0]:idle.filter(b=>start||!api.seen(b)).sort((p,q)=>p.d-q.d)[0]);
   if(!b&&all){const last=new Set(list.slice(BOTS.length).map(idOf));b=BOTS.find(b=>last.has(b.rival)&&(b.d-ride.d>150||b.d<ride.d-12));if(b)release(b)} // mehr Fahrer als Modelle: den Fernsten ablösen
   if(!b)continue;if(b.away)release(b);
   if(c){swap(b,c);b.race=true;b.on=b.skip=null}else{lend(b,n);b.rival=id}b.x=lane}
  b.d=d;b.v=v;let x=Math.abs(g)<5&&lane>LEFT&&lane<2.4?LEFT:lane;
  if(all)for(const q of BOTS)if(q!==b&&q.race&&!q.away&&q.d>=b.d&&q.d-b.d<2.2&&Math.abs(q.x-x)<.65)x=q.x+(q.x>.2?-.75:.75)*(q.x>.2&&q.x<1.6?-1:1); // nicht ineinander fahren
  b.x+=clamp(clamp(x,all?-.8:LEFT,3.2)-b.x,-.012,.012)}
 if(all)for(const b of BOTS)if(!b.own)park(b)}
const skill=self.faehigkeiten({state:()=>k,keep,ftp:()=>k.ftp,el,paint:()=>paint()});
const tour=self.rundfahrt?.({...api,skill,rise:()=>story?.rise()||1,CAST,GUEST,state:()=>k,keep,hold,only:()=>{if(story)story.armed=null;if(races)races.armed=null},power:id=>k.r[id].w,ftp:()=>k.ftp,stage,show:()=>api.hold(()=>{tab='Rundfahrt';open()}),paint:()=>paint(),
 go:q=>{$('dCareer').close();api.rideTour(q)},done:()=>{api.wear(null);for(const b of BOTS)if(b.race)release(b);since=0;next=240}});
const liga=tour&&self.liga?.({konto,rivals:CAST,state:()=>k.liga,keep,power:id=>k.r[id].w,ftp:()=>k.ftp,dice:tour.dice,NAMES:tour.NAMES,earn:(n,text)=>konto.earn(n,text)});
const done=()=>{for(const b of BOTS)if(b.race)release(b);api.wear(null);since=0;next=240};
const story=liga&&self.kampagne?.({...api,skill,CAST,GUEST,state:()=>k,keep,tour,liga,boss:(...a)=>boss(...a),powerHold:hold,power:id=>k.r[id].w,stage,table:(...a)=>api.ui().table(...a),paint:()=>paint(),ftp:()=>k.ftp,done,only:()=>{tour.armed=null;if(races)races.armed=null},go:q=>{$('dCareer').close();api.rideTour(q)},open:(...a)=>show_(...a)});
/* Freies Rennen und Ausreißversuch liegen in rennen.js */
const races=tour&&self.rennen?.({...api,skill,CAST,state:()=>k,keep,tour,power:id=>k.r[id].w,ftp:()=>k.ftp,stage,paint:()=>paint(),done,only:()=>{tour.armed=null;if(story)story.armed=null},
 go:q=>{$('dCareer').close();api.rideTour(q)},show:()=>api.hold(()=>show_('','Rennen'))});
/* Jochen fährt in harten Phasen ab und zu neben dir, siehe jochen.js */
const jochen=self.jochen?.cast,beside=jochen&&self.jochen.begleiter?.({cfg,ride,slope,bots:BOTS,work:api.work,funk:(...a)=>story?.funk(...a),leise:()=>story?.leise!==false,frei:()=>!duel&&api.quiet(),stoert:()=>self.crew?.ich?.id==='jochen'||!!duel||!!tour?.now||!!story?.run||!!races?.hunt||api.voll(),
 pfeifen(){for(const q of self.jochen.pfiff)sound.tone(...q);const r=beside.b?.r;if(r&&!r.busy)r.emote('pfeife')},
 leihen(){const alt=BOTS.find(b=>b.rival==='jochen');if(alt){if(api.seen(alt))return null;release(alt)}const b=BOTS.filter(b=>!b.own&&!b.weg&&!api.seen(b)&&!api.held(b)).sort((p,q)=>p.d-q.d)[0];if(!b)return null;api.plain?.(b);swap(b,jochen);b.on=b.skip=null;b.kg=jochen.kg;return b},
 loslassen(b,w){if(!w){release(b);b.d=ride.d-999;return}b.on=b.skip=null;b.cool=60;b.lane=2.4;b.w=clamp(w,60,360)}})||null;
/* Abschnitt vor dir, der sich für ein Rennen eignet: bis zu einer Passhöhe oder ein Stück flache Straße */
function stretch(){
 const from=ride.d+clamp(ride.v*22,130,300),end=api.end();
 for(const[name,d]of api.tops()){const l=d-from;if(l<500||l>2600||d>end)continue;const g=(high(d)-high(from))/l*100;if(g>2.5)return{from,goal:d,wo:name,g}}
 const l=Math.round(chance(1000,1700)/50)*50,goal=from+l;if(goal>end)return null;
 let lo=1/0,hi=-1/0;for(let d=from;d<=goal;d+=50){const y=high(d);lo=Math.min(lo,y);hi=Math.max(hi,y)}
 const g=(high(goal)-high(from))/l*100;if(g<-1||g>1.6&&g<2.5||g<2.5&&hi-lo>l*.02+4)return null;
 return{from,goal,wo:'',g}}
const pickRival=g=>{const up=g>2.5,l=CAST.map(c=>{const o=k.r[c.id],age=o.last?Math.min(3,(Date.now()-o.last.t)/864e5):3;return[c,(up?c.berg:1-c.berg)*(.4+age)*(o.last?.won?1.4:1)]}); // wer zuletzt verloren hat, will eher Revanche
 let q=Math.random()*l.reduce((a,x)=>a+x[1],0);for(const[c,w]of l)if((q-=w)<=0)return c;return l[0][0]};
function challenge(c,s){
 const b=BOTS.filter(b=>!b.own&&!api.seen(b)).sort((p,q)=>p.d-q.d)[0];if(!b)return false;
 swap(b,c);b.on=b.skip=null;b.d=ride.d-34;b.v=ride.v+1;b.x=LEFT;b.w=k.r[c.id].w;b.kg=c.kg;
 const o=k.r[c.id],T=guess(c,o.w*1.12,s.from,s.goal);
 duel={b,c,...s,len:s.goal-s.from,state:'ask',t:0,p:o.w*hold(T),T,sum:0,secs:0,done:0};
 const old=o.last;$('duel').setAttribute('aria-label','Duell mit '+c.name);$('duel').hidden=false;$('duB').hidden=false;$('duL').hidden=true;
 $('duT').textContent=c.name+' fordert dich heraus: '+(s.wo?'bis zur Höhe '+s.wo:dec(duel.len/1000)+' km '+(s.g>2.5?'bergauf':'flach'))+'!';
 say(c.name+': „'+(!old?c.hallo:old.won?c.rache:c.top)+'“',7000);sound.ping('duell');b.r.emote(c.gruss||'winken',1.5);show();return true}
const stand=o=>o.won+':'+o.lost;
const show=()=>{const{b,c,goal,from,len,state,t}=duel,m=ride.d-b.d,o=k.r[c.id];
 if(state==='ask')$('duS').textContent=(o.won+o.lost?'Bilanz '+stand(o)+' · ':c.typ+' · ')+'noch '+Math.max(1,Math.ceil(ASK-t))+' s';
 else if(state==='ready')$('duS').textContent='Start in '+Math.max(0,Math.round(from-ride.d))+' m, dann '+Math.round(len)+' m';
 else{$('duT').textContent=duel.done?c.name+' ist im Ziel':Math.abs(m)<.5?'Gleichauf mit '+c.name:dec(Math.abs(m),Math.abs(m)<10?1:0)+' m '+(m>0?'vor ':'hinter ')+c.name;$('duS').textContent='noch '+Math.max(0,Math.round(goal-ride.d))+' m'}
 for(const[id,d]of[['duMe',ride.d],['duHe',b.d]])$(id).style.left=clamp(1-(goal-d)/len,0,1)*100+'%'};
const free=()=>{const b=duel?.b;duel=null;since=0;$('duel').hidden=true;$('duel').setAttribute('aria-label','Ortsschildsprint');if(b){b.on=b.skip=null;b.cool=8;b.lane=2.4;b.w=clamp(b.w*.8,60,360)}}; // danach rollt er mit den anderen weiter
const drop=t=>{if(!duel)return;const cb=duel.cb;free();next=240;api.line(null);if(t)say(t,5000);cb?.(null)};
/* Duell der Kampagne: ohne Frage, von from bis goal in Metern der Fahrt. ease macht den Gegner schwächer. cb bekommt {won, lead, counts} oder null */
const boss=(c,from,goal,ease,cb)=>{if(duel||!challenge(c,{from,goal,wo:'',g:(high(goal)-high(from))/(goal-from)*100}))return false;duel.p*=ease;duel.cb=cb;answer(true);return true};
function answer(yes){
 if(duel?.state!=='ask')return false;const{c}=duel;
 if(!yes){drop();say(c.name+': Schade. Dann ein andermal.',4000);return true}
 duel.state='ready';$('duB').hidden=true;$('duL').hidden=false;$('duT').textContent='Duell mit '+c.name;sound.ping('schritt');api.line(duel.goal);show();return true}
function lookout(dt){
 since+=dt;if((look+=dt)<1)return;look=0;
 if(cfg.wettkampf===false||cfg.rivalen===false||tour?.now||story?.run||races?.hunt||beside?.b||since<next||ride.v<3||!api.calm())return;
 const s=stretch();if(s&&challenge(pickRival(s.g),s))next=PAUSE}
function tick(dt,w,was){
 tour?.tick(dt);story?.tick(dt);races?.tick(dt);beside?.tick(dt,w);
 for(const b of BOTS)if(b.own&&!b.race&&b!==duel?.b&&b!==beside?.b&&!String(b.rival).startsWith('crew:')&&(b.d<ride.d-60||b.d>ride.d+320))release(b);
 if(!duel)return lookout(dt);
 const q=duel,{b,c}=q;if(api.work())return drop();
 q.t+=dt;q.halt=ride.v<.8?(q.halt||0)+dt:0;if(q.halt>10&&q.state!=='run')return drop('Du hältst an, das Duell fällt aus.');
 const b0=b.d,gap=b.d-ride.d;
 if(q.state==='run'){
  const p=clamp((b.d-q.from)/q.len,0,1),left=q.goal-b.d,close=gap<-1.5&&gap>-8,gr=slope(b.d); // close: in deinem Windschatten
  let v=push(b.v,left<0?q.p*.6:q.p*effort(c,p,left),c.kg+MASS,gr,c.cda*(close?.76:1),dt);
  if(c.art==='lauer'&&left>260&&close)v=Math.min(v,Math.max(b.v-1.5*dt,ride.v+(-gap-4)*.3)); // am Hinterrad bleiben
  b.v=v;q.sum+=w*dt;q.secs+=dt}
 else b.v+=clamp(ride.v+clamp(-gap*.4,-2,2.8)-b.v,-3*dt,3*dt);
 b.d+=b.v*dt;const side=Math.abs(gap)>3&&q.state==='run'?(gap<0?.9:.5):LEFT;b.x+=clamp((q.state==='ask'&&gap<-2.5?LEFT:side)-b.x,-.7*dt,.7*dt);
 if(q.state==='ask'&&(q.t>ASK||ride.d>q.from-10))return void answer(false);
 if(q.state==='ready'&&ride.d>=q.from){q.state='run';q.t=0;sound.ping('los');say('Los!',1500)}
 if(q.state==='run'){
  if(!q.done&&b.d>=q.goal)q.done=q.t-(b.d-q.goal)/Math.max(1,b.v);
  if(ride.d>=q.goal){const t=q.t-(ride.d-q.goal)/Math.max(1,ride.v);return settle(q.done?q.done-t:(q.goal-b.d)/Math.max(2,b.v),t)}
  if(q.done&&q.t-q.done>30)return settle(-30,0)}
 show()}
function settle(lead,t){ // lead: Vorsprung in Sekunden, negativ bei einer Niederlage. t: deine Zeit, 0 ohne Zielankunft
 const{c,b,sum,secs,wo,T,g,cb}=duel,won=lead>=0,by=dec(Math.max(.1,Math.abs(lead)))+' s',where=wo||(g>2.5?'am Berg':'im Flachen');free();api.settled();
 const counts=live.trainer&&!ride.test;let msg=won?'Gewonnen! '+by+' vor '+c.name+'.':c.name+' gewinnt'+(t?' mit '+by+' Vorsprung.':' deutlich.');
 if(counts){
  k=load();const o=k.r[c.id],off=clamp(Math.abs(lead)/Math.max(60,T),0,.15);
  if(!cb&&k.n++<3&&secs>40){const q=clamp(1+(sum/secs/(cfg.ftp*hold(secs))-1)*.5,.7,1.35);for(const x of CAST){const y=k.r[x.id],w=bound(x,y.w*q);if(y.last)y.w0*=w/y.w;else y.w0=w;y.w=w}} // die ersten Duelle zeigen, was du wirklich fährst
  o.w=bound(c,o.w*(won?1+.01+off*.25:1-.008-off*.25)); // nach einer Niederlage trainiert er, nach einem Sieg lässt er es ruhiger angehen
  if(won){o.won++;o.row++;k.log=[...k.log,{t:Date.now(),id:c.id}].slice(-200)}else{o.lost++;o.row=0}
  o.last={t:Date.now(),won,wo:where,by:+Math.abs(lead).toFixed(1)};keep();
  msg+=' Bilanz '+stand(o)+'.';
  if(won){konto.count('rivale');const n=konto.earn(60+Math.min(4,o.row-1)*10,'Duell gegen '+c.name),first=konto.earn(100,'Erster Sieg gegen '+c.name,{key:'rivale:'+c.id});if(n+first)msg+=' +'+coin(n+first)+'.'}}
 else msg+=ride.test?' Testfahrt, zählt nicht.':' Für die Bilanz zählen nur Duelle mit Trainer.';
 if(cb)return cb({won,lead,counts});
 sound.ping(won?'sieg':'zweiter');if(won)emote('jubeln');else b.r.emote('jubeln');
 say(msg+' '+c.name+': „'+(won?c.pleite:c.sieg)+'“',10000)}
/* d: ab hier führt der Weg jetzt woanders hin */
const reroute=d=>{if(duel&&duel.goal>d)drop('Du bist abgebogen, das Duell fällt aus.');for(const b of BOTS)if(b.d>d)release(b)};
const reset=()=>{beside?.reset();story?.reset();tour?.reset();races?.reset();if(duel){free();api.line(null)}for(const b of BOTS)release(b);since=0;look=0;next=FIRST;};

/* ================= Fenster „Karriere“ ================= */
const face=c=>{const e=el('span',{className:'face',textContent:c.name[0]});e.setAttribute('aria-hidden','true');e.style.background='#'+c.look[0].toString(16).padStart(6,'0');return e};
const ago=t=>{const d=Math.round((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return d<1?'heute':d<2?'gestern':'vor '+d+' Tagen'};
const card=c=>{const o=k.r[c.id],n=o.won+o.lost,l=o.last,up=Math.round((o.w/o.w0-1)*100);
 return el('div',{className:'item acc'},face(c),el('div',{},el('b',{textContent:c.name+', '+c.typ}),el('small',{textContent:Math.round(o.w)+' W Schwelle · '+dec(o.w/c.kg)+' W/kg'+(up?' · '+(up>0?'+':'−')+Math.abs(up)+' % seit dem Start':'')})),
  el('p',{textContent:c.info+' '+(n?'Bilanz '+o.won+(o.won===1?' Sieg':' Siege')+', '+o.lost+(o.lost===1?' Niederlage':' Niederlagen')+'. '+(l.won?'Zuletzt hast du gewonnen, ':'Zuletzt hat '+c.name+' gewonnen, ')+ago(l.t)+', '+l.wo+'.':'Ihr seid noch nie gegeneinander gefahren.')}))};
function rivals(){
 const w=CAST.reduce((a,c)=>a+k.r[c.id].won,0),l=CAST.reduce((a,c)=>a+k.r[c.id].lost,0),on=el('input',{type:'checkbox',checked:cfg.rivalen!==false,onchange:e=>{cfg.rivalen=e.target.checked;api.save()}});
 return[el('h3',{textContent:'Rivalen'}),el('p',{textContent:'Sechs simulierte Gegner mit eigenen Stärken. Sie fordern dich unterwegs zu kurzen Duellen heraus und merken sich, wer gewonnen hat. Wen du schlägst, der trainiert und kommt etwas stärker wieder.'}),
  ...(w+l?[tiles([['Siege',w+''],['Niederlagen',l+'']])]:[]),el('label',{},'Rivalen dürfen mich herausfordern',on),...CAST.map(card),
  el('p',{className:'fine',textContent:'Das erste Duell kommt frühestens nach drei Minuten, danach höchstens alle zehn. Mit J oder A am Zwift Ride nimmst du an, mit N oder B lehnst du ab. Während eines Trainings fragt niemand. Es zählen nur Duelle mit Trainer.'})]}
const name=i=>liga.CLASS[i][0]+'liga';
function league(){
 const out=story?.outcome()||[],ladder=()=>el('ol',{className:'ladder'},...liga.CLASS.map(([n,,c],i)=>{const e=el('li',{textContent:n});if(i===liga.s.lv){e.setAttribute('aria-current','true');e.style.background=c}return e}));
 if(!story.ligaOpen())return[el('h3',{textContent:'Liga'}),ladder(),el('p',{textContent:'Deinen ersten Startplatz besorgt dir Marga in der Kampagne, mit der Mission „Die erste Startnummer“. Danach kannst du hier jederzeit Ligarennen fahren und bis in die Diamantliga aufsteigen.'}),
  ...(liga.s.lv?[el('p',{textContent:'Du startest dann in der '+liga.name+'. Dein Aufstieg aus der bisherigen Wochentabelle bleibt erhalten.'})]:liga.s.season.bonus?[el('p',{textContent:'Aus der bisherigen Wochentabelle nimmst du '+liga.s.season.bonus+(liga.s.season.bonus===1?' Punkt':' Punkte')+' Vorsprung mit.'})]:[])];
 const s=liga.s,q=s.season,n=liga.next(),race={typ:'liga'},last=s.lv===liga.CLASS.length-1,rows=liga.table(),T=api.tours().find(x=>x.id===n.tour);
 const t=table(['Platz','Fahrer','Punkte'],rows.map(o=>[({1:'▲ ','-1':'▼ '}[liga.zone(o.place,s.lv)]||'')+o.place,o.me?'Du':o.n+(o.id?', '+byId[o.id].typ:''),(o.me?q.me:o.p)+'']));
 t.className='liga';rows.forEach((o,i)=>{const z=liga.zone(o.place,s.lv);t.tBodies[0].rows[i].className=(o.me?'me ':'')+(z>0?'up':z<0?'down':'')});
 return[...out,el('h3',{textContent:liga.name}),ladder(),
  el('div',{className:'brief'},story.face('marga',104),el('div',{},el('small',{textContent:'Rennen '+n.nr+' von '+n.of}),el('b',{textContent:T.name+(n.laps>1?', '+n.laps+' Runden':'')}),el('ul',{className:'chips'},...story.demand(race).map(textContent=>el('li',{textContent}))))),
  el('div',{className:'bar',style:'margin:0 0 14px'},el('button',{className:'go',textContent:'Ligarennen starten',onclick:()=>story.start(race)})),
  el('p',{textContent:'Nach vier Rennen '+(last?'ist die Saison zu Ende. Höher geht es nicht':'steigen die ersten drei auf')+(s.lv?', die letzten drei steigen ab.':'.')}),t,
  ...(s.hist.length?[el('h3',{textContent:'Vergangene Saisons'}),table(['Datum','Liga','Platz','Punkte'],s.hist.map(h=>[new Date(h.t).toLocaleDateString('de-DE',{day:'numeric',month:'numeric'}),liga.CLASS[h.lv][0]+(h.move?h.move>0?' ▲':' ▼':''),h.place+'',h.pts+'']))]:[]),
  el('p',{className:'fine',style:'margin-top:12px',textContent:'Punkte je Rennen für Platz 1 bis 10: '+liga.POINTS.join(', ')+'. Die neun Gegner sind simuliert. Ihre Stärke richtet sich nach deiner FTP und der Liga, nicht nach deinem Tempo im Rennen. Gewertet wird nur mit Trainer.'})]}
const TABS=[...(story?[['Kampagne',()=>story.view()]]:[]),...(story?[['Liga',league]]:[]),...(races?[['Rennen',()=>races.view()]]:[]),...(tour?[['Rundfahrt',()=>tour.view()]]:[]),['Rivalen',rivals],...(story?[['Fähigkeiten',()=>skill.view()]]:[])];let tab=TABS[0][0];
const paint=()=>{const tabs=TABS.map(([n])=>{const b=el('button',{textContent:n,onclick:()=>{tab=n;paint()}});b.setAttribute('aria-pressed',n===tab);return b});$('careerBody').replaceChildren(el('div',{className:'bar',style:'margin:0 0 14px'},...tabs),...TABS.find(t=>t[0]===tab)[1]())};
const show_=(_,t)=>{tab=t;open()};
const open=()=>{k=load();follow();paint();if(!$('dCareer').open)$('dCareer').showModal();$('dCareer').scrollTop=0};
const brief=()=>{if(story?.brief())return story.brief();if(tour?.brief())return tour.brief();if(liga)return liga.name+', Rennen '+liga.next().nr+' von 4';
 const w=CAST.reduce((a,c)=>a+k.r[c.id].won,0);return'Rivalen: '+w+(w===1?' Sieg':' Siege')};
/* Gelten gerade die Fähigkeiten des Charakters? */
const skilled=()=>!!(story?.skilled||tour?.now&&!story?.run)&&skill.any()&&!ride.test;
return{jochen:beside,relax(){if(duel&&!duel.cb)drop()},get armed(){return[tour,story,races].some(q=>q?.armed)},get racing(){return!!tour?.now||!!story?.run||!!races?.hunt},clear:()=>stage([],true,true),done,disarm(){for(const q of[tour,story,races])if(q)q.armed=null},skill,get skilled(){return skilled()},boost:(w,g)=>skill.boost(w,g),draft:()=>skill.draft(),liga,tick,answer,reroute,reset,release,open,brief,tour,holds:b=>b===duel?.b||b===beside?.b&&!!b.own||!!b.race,beside,bau(){if(!jochen||models.jochen)return false;model(jochen);return true}, // bau: Jochens Modell in Ruhe vorbereiten
 story,trained:(o,hit)=>!!story?.trained(o,hit),get busy(){return!!duel||!!tour?.now||!!story?.run||!!races?.hunt},races,board:()=>tour?.board()||races?.board(),status:()=>tour?.now?tour.status():races?.status(),get b(){return duel?.b},get duel(){return duel},get k(){return k},CAST,byId,stretch,challenge,guess,hold,effort,settle}};

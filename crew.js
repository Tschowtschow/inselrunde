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
   Jede Figur kommt je Fahrt höchstens einmal, dazwischen liegen Minuten. Sie kommen allein oder als Trupp in jeder Zusammensetzung, bis alle beisammen sind. Zwei Arten:
   gleiche Richtung: Wer langsamer ist, taucht vor dir auf, wer schneller ist, kommt von hinten. Dann geht es ein Stück gemeinsam (phase 'mit'), bis die Kraft ausgeht, die Person davonzieht oder beide ihr eigenes Tempo fahren ('los').
   Gegenrichtung: Gruß, dann dreht die Person hinter dir um, holt auf, fährt ein bis drei Minuten mit und kehrt wieder um. Auf kurzen Runden trifft man sich noch einmal, genau dann, wenn beide wieder am selben Ort sind.
   Jede Figur, die gerade unterwegs ist, ist ein Eintrag m in da_ mit eigener phase. In deiner Richtung leiht sie sich den Platz eines Mitfahrers (m.b), so gelten Windschatten, Rangliste und Karte von selbst. In der Gegenrichtung und beim Wenden fährt sie frei (m.p).
   m.platz ist der Platz in der Gruppe (PLAETZE). Es verabschiedet sich immer nur, wer links hinten fährt, die anderen rücken nach.

   api: {ride, bots, rider, slope, push, runde, ende, frei, gesperrt, besetzt, ruhig, watt, seen, say, stelle, plain, release, warm, add, online} */
/* Kehrtwende als gefahrener Bogen: Das Rad rollt immer dorthin, wohin es zeigt. u: 0 bis 1 auf dem Bogen, Blickrichtung dazu in Halbkreisen. BOGEN: wie weit man dabei je Meter Weg zur Seite kommt */
const blick=u=>.4*u+.6*u*u*(3-2*u),BOGEN=(()=>{let s=0;for(let i=0;i<200;i++)s+=Math.sin(Math.PI*blick((i+.5)/200))/200;return s})();
const kehre=(p,dt)=>{const weg=p.v*dt,alt=p.dreh;p.u=Math.min(1,(p.u||0)+weg/p.lang);p.dreh=p.von+Math.PI*blick(p.u);const h=(alt+p.dreh)/2;p.x-=Math.sin(h)*weg;p.d+=Math.cos(h)*weg;
 const schraeg=p.u<1?-.75*Math.atan((p.dreh-alt)/dt*p.v/9.81):0;p.neig+=(schraeg-p.neig)*Math.min(1,dt*6);return p.u>=1};
const LINKS=.45,DRUEBEN=-2.7,NAH=2.2,SICHT=300;
const PLAETZE=[[LINKS,-.4],[LINKS,3.1],[1.5,3.1],[LINKS,-2.9],[LINKS,5.9]]; // Spur und Meter vor dir. Versetzt, damit die Kamera beim Emote alle von schräg vorn sieht
const VON_HINTEN=[4,2,1,0,3],VON_VORN=[3,0,1,2,4]; // wer dir am nächsten auftaucht, bekommt welchen Platz, damit sich niemand überholen muss
const SATZ={mit:[' fährt ein Stück mit.',' fahren ein Stück mit.'],kurz:[' hat gewendet und fährt ein Stück mit.',' haben gewendet und fahren ein Stück mit.'],gegen:[' kommt dir entgegen.',' kommen dir entgegen.'],wieder:[' kommt dir schon wieder entgegen.',' kommen dir schon wieder entgegen.'],
 um:[' dreht wieder um. Bis bald!',' drehen wieder um. Bis bald!'],berg:[' muss am Berg abreißen lassen.',' müssen am Berg abreißen lassen.'],reisst:[' muss abreißen lassen.',' müssen abreißen lassen.'],davon:[' zieht davon.',' ziehen davon.'],tempo:[' fährt jetzt im eigenen Tempo weiter.',' fahren jetzt im eigenen Tempo weiter.']};
function unterwegs(q){
 const{ride,bots,slope}=q;let plan=[],trupp=[],pause=0,naht=null,getroffen=new Set(),spaeter=[],da_=[],gerufen=[],ruf=10,ansage=null,letzter=-99;
 const id=f=>'crew:'+f.platz,cp=(m,g)=>m.f.ftp*m.tag*mix(m.f.form.flach,m.f.form.berg,clamp((g-1)/4,0,1)); // was die Person heute auf Dauer tritt, je nach Steigung
 const braucht=(o,v,g)=>{const s=g/100,n=1/Math.hypot(1,s);return v*((o.kg+9)*9.81*(s*n+.004*n)+.6*o.cda*v*v)/.97};
 const tempo=(o,w,g)=>{let v=7;for(let i=0;i<40;i++)v=q.push(v,w,o.kg+9,g,o.cda,.6);return clamp(v,1.8,16)};
 const berg=()=>{let up=0;const h=Math.min(ride.d+3000,q.ende());for(let d=ride.d;d<h;d+=50)up+=Math.max(0,slope(d))*.5;return up>75?'berg':'flach'};
 const aktiv=o=>da_.find(m=>m.f===o),dabei=()=>da_.filter(m=>m.phase==='mit'),zeigt=m=>m.phase==='mit'&&m.f.emotes.includes(m.b.r.busy); // eines der eigenen Emotes läuft, die Kamera zeigt es von vorn
 /* Kommen oder gehen mehrere fast gleichzeitig, wird daraus ein Satz */
 const sag=(m,art)=>{if(ansage&&ansage.art!==art)melde();ansage??={art,wer:[],t:0};ansage.wer.push(m.f.name);ansage.t=da_.length>1?3.2:0;if(!ansage.t)melde()};
 const melde=()=>{const{art,wer:w}=ansage;ansage=null;q.say((w.length>1?w.slice(0,-1).join(', ')+' und '+w.at(-1):w[0])+SATZ[art][+(w.length>1)],5000)};
 /* Wer als Nächstes kommt: meist eine Person, manchmal zwei, drei oder alle */
 const plane=()=>{const z=Math.random(),n=z<.45?1:z<.72?2:z<.88?3:4;trupp=plan.filter(darf).slice(0,n)};
 const geht=m=>{da_.splice(da_.indexOf(m),1);if(!da_.length){pause=chance(300,660);plane()}};
 const weg=m=>{if(m.b&&m.b.rival===id(m.f)){q.release(m.b);m.b.d=ride.d-999}if(m.p){m.p.r.g.visible=false;if(m.p.r.busy)m.p.r.hush()}geht(m)};
 const alleWeg=()=>{for(const m of[...da_])weg(m)};
 const frei=o=>!aktiv(o)&&!q.online().includes(o.platz)&&!bots.some(x=>x.name===o.name),darf=o=>o.platz!==wer&&!getroffen.has(o.platz)&&frei(o);
 function reset(){alleWeg();for(const s of spaeter)s.r.g.visible=false;spaeter=[];gerufen=[];ansage=null;getroffen=new Set();naht=null;pause=chance(150,330);
  letzter=-99;plan=wer?figuren.filter(o=>Math.random()<.85).sort(()=>Math.random()-.5):[];plane()}
 /* Modelle in kleinen Schritten bauen: auf der Startseite und in der Pause den ganzen Trupp, unterwegs erst, wenn er bald dran ist */
 function bau(ruhig){
  if(!naht){const l=[...gerufen.flatMap(g=>g.l),...ruhig||pause<60?trupp:[]],art=l.length&&berg(),o=l.find(o=>!o.modelle[radArt(o,art)]);if(!o)return;naht={o,n:radArt(o,art),g:bauer(o,art)}}
  const at=performance.now();try{do{const s=naht.g.next();if(s.done){naht.o.modelle[naht.n]=s.value;q.add(s.value.g);q.warm(s.value);naht=null;return}}while(performance.now()-at<1.5)}
  catch(e){console.error('Crew:',e);const o=naht.o;plan=plan.filter(x=>x!==o);trupp=trupp.filter(x=>x!==o);for(const g of gerufen)g.l=g.l.filter(x=>x!==o);naht=null}}
 const modell=o=>o.modelle[radArt(o,berg())]||Object.values(o.modelle)[0];
 const leihe=(m,r,d,x,v)=>{const l=bots.filter(o=>!o.own&&!o.weg&&!q.held(o)),fern=o=>Math.abs(o.d-ride.d),b=l.filter(o=>!q.seen(o)).sort((a,z)=>a.d-z.d)[0]||l.filter(o=>o.d>ride.d+150||o.d<ride.d-25).sort((a,z)=>fern(z)-fern(a))[0];if(!b)return false; // am liebsten jemand außer Sicht, sonst wer weit weg ist
  q.plain(b);
  b.own={r:b.r,name:b.name};b.r.g.visible=false;if(b.r.busy)b.r.hush();b.r=r;b.name=m.f.name;b.rival=id(m.f);b.on=b.skip=null;b.kg=m.f.kg;b.w=cp(m,0);b.d=d;b.x=x;b.v=v;m.b=b;return true};
 const nachbar=()=>q.besetzt?.()?1:0; // Trainer Jochen fährt schon links neben dir
 const freierPlatz=()=>{for(let i=nachbar();i<5;i++)if(!da_.some(m=>m.platz===i&&m.phase!=='los'&&m.phase!=='zurueck'))return i;return 4};
 const neuer=(f,o={})=>({f,b:null,p:null,phase:'',t:0,tag:chance(.74,.9),kurz:false,runden:null,kraft:f.ftp*60*f.form.sprint,dauer:chance(100,240)*f.form.ausdauer,dran:Math.random()*f.emotes.length|0,zuletzt:0,platz:0,...o});
 /* Schickt Leute gemeinsam los. o: {gegen, hinten, wende}. Liefert, wer keinen Platz gefunden hat */
 function schicke(l,o){
  const M=l.map(f=>neuer(f)),g=slope(ride.d),v=M.map(m=>tempo(m.f,cp(m,g),g)),lahm=M[v.indexOf(Math.min(...v))],L=q.runde(),allein=!da_.length&&!nachbar();
  let gegen=o.gegen??Math.random()<.4;if(ride.d+SICHT+60>=q.ende())gegen=false;
  const hinten=!gegen&&(o.hinten??Math.max(...v)>ride.v+.2),D=chance(100,200),dauer=gegen?chance(75,150):D,rest=[];if(!gegen&&!hinten&&ride.d+SICHT+60>q.ende())return l;
  const ordnung=(hinten?VON_HINTEN:VON_VORN).filter(i=>i<M.length);if(allein)ruf=chance(8,14);
  M.forEach((m,i)=>{m.platz=allein?ordnung[i]:freierPlatz();m.lahm=lahm;m.trupp=M;if(M.length>1||gegen)m.dauer=dauer*(M.length>1?1:m.f.form.ausdauer);const r=modell(m.f);
   if(gegen){m.phase='entgegen';m.p={r,d:ride.d+SICHT+20+i*4,x:DRUEBEN,v:6,dreh:Math.PI,wende:o.wende??true,gruss:false,rest:L&&L<9000?2:0,L}}
   else{if(!leihe(m,r,hinten?ride.d-45-i*4:ride.d+SICHT+30+i*4,hinten?LINKS:2.4,hinten?ride.v+1.5:Math.min(...v)))return void rest.push(m.f);m.phase='kommt'}
   getroffen.add(m.f.platz);da_.push(m)});
  return rest}
 const los=(m,art,w)=>{const b=m.b;if(art)sag(m,art);b.lane=2.4;b.cool=60;b.on=b.skip=null;b.w=clamp(w,50,380);m.phase='los';m.t=0;m.eilt=art==='davon'};
 /* An den eigenen Platz fahren und dort bleiben. ziel: Meter vor dir, spur: x */
 function neben(m,dt,ziel,spur,mehr){
  const b=m.b,jetzt=b.d-ride.d;if(spur>1&&jetzt<2.4)spur=LINKS;else if(spur<1&&b.x>.9&&jetzt>1)ziel=Math.max(ziel,2.8); // vor dir die Spur wechseln, nie durch dich hindurch
  const gap=b.d+b.v*dt-ride.d,g=slope(b.d);let v=clamp(ride.v+clamp((ziel-gap)*.4,-2,mehr),b.v-3*dt,b.v+2.5*dt),x=spur;
  for(const o of bots)if(o!==b){const a=o.d-b.d;if(a<-1||a>14||o.x>1.3)continue;const crew=String(o.rival).startsWith('crew:');if(crew&&a<=0)continue;if(o.v<ride.v+.5&&!(crew&&ziel<gap+a-1.5))x=Math.min(x,Math.max(-.3,o.x-.75));if(a>0&&a<5&&Math.abs(o.x-b.x)<.6)v=Math.min(v,Math.max(0,o.v+(a-2.6)*.5,b.v-3*dt))}
  let dx=clamp(x-b.x,-.8*dt,.6*dt);if(da_.some(({b:o})=>o&&o!==b&&Math.abs(o.d-b.d)<1.9&&Math.abs(o.x-b.x)<.75+Math.abs(dx)&&(o.x-b.x)*dx>0))dx=0; // nicht zur Seite, solange dort jemand fährt
  b.v=Math.max(0,v);b.d+=b.v*dt;b.x+=dx;
  m.kraft=Math.min(m.f.ftp*60*m.f.form.sprint,m.kraft-(braucht(m.f,b.v,g)-cp(m,g)*1.12)*dt);return gap}
 const allein=()=>da_.filter(m=>m.phase!=='los'&&m.phase!=='zurueck').length<2&&!nachbar();
 const ziel=m=>{const[x,d]=PLAETZE[m.platz];return allein()?[LINKS,ruf<3||zeigt(m)?.5:NAH]:[x,d]}; // allein: fürs Emote auf gleicher Höhe
 /* Freie Plätze links neben dir und davor füllen die, die sonst weiter weg fahren */
 const ruecke=()=>{const l=da_.filter(m=>m.phase==='mit'||m.phase==='kommt'),hat=i=>l.find(m=>m.platz===i);for(const[i,von]of[[0,[3,1,2,4]],[1,[2,4]]])if(!hat(i)&&!(i<nachbar())){const m=von.map(hat).find(m=>m?.phase==='mit');if(m)m.platz=i}
  const r=hat(2),v=hat(1);if(r?.b&&v?.b&&r.b.x<.9&&r.b.d-ride.d<2.9&&v.b.d-ride.d>2.4){r.platz=1;v.platz=2} // rechts vorn ist von links nicht zu erreichen, wenn davor schon jemand fährt: tauschen
  const li=l.filter(m=>m.b&&PLAETZE[m.platz][0]<1&&m.b.x<.9&&Math.abs(m.b.d-ride.d)<9).sort((a,z)=>z.b.d-a.b.d);for(let i=1;i<li.length;i++){const v=li[i-1],h=li[i];if(PLAETZE[h.platz][1]>PLAETZE[v.platz][1]&&v.b.d-h.b.d>1.5){[v.platz,h.platz]=[h.platz,v.platz];break}}}; // links bleibt die Reihenfolge, in der sie ankommen
 const darfGehen=m=>(ride.t-letzter>4||ride.t<letzter)&&(allein()||m.platz===3||!dabei().some(o=>o.platz===3)&&(m.platz===0||m.platz===nachbar()))&&Math.abs(m.b.d-ride.d-ziel(m)[1])<1.6;
 /* Eines nach dem anderen, reihum durch alle, die gerade mitfahren */
 function emotes(dt){
  const l=dabei();if(!l.length||l.some(zeigt))return;if((ruf-=dt)>0||!q.ruhig()||da_.some(m=>m.phase==='kommt'&&Math.abs(m.b.d-ride.d)<60))return;
  const m=l.filter(m=>m.f.emotes.length&&!m.b.r.busy&&m.b.v<12.5&&Math.abs(m.b.d-ride.d)<8).sort((a,z)=>a.zuletzt-z.zuletzt)[0];if(!m)return;
  m.zuletzt=ride.t+1;ruf=l.length>1?chance(18,32):chance(35,65);m.b.r.emote(m.f.emotes[m.dran++%m.f.emotes.length])}
 function tick(dt){
  if(!wer||!figuren.length){alleWeg();return}
  if(ansage&&(ansage.t-=dt)<=0)melde();
  for(const s of[...spaeter]){const m0={f:s.f,tag:.82};s.d-=tempo(s.f,cp(m0,-slope(ride.d)),-slope(ride.d))*dt;const g=s.d-ride.d;if(g<SICHT+20){spaeter.splice(spaeter.indexOf(s),1);if(aktiv(s.f)||q.gesperrt()||q.online().includes(s.f.platz)||g<SICHT-60)continue;
   const m=neuer(s.f,{phase:'entgegen',p:{r:s.r,d:s.d,x:DRUEBEN,v:6,dreh:Math.PI,gruss:false,rest:s.rest-1,L:s.L,wieder:true}});m.lahm=m;da_.push(m)}}
  for(const m of[...da_])if(q.online().includes(m.f.platz)||q.gesperrt()&&m.phase!=='los')weg(m);else schritt(m,dt); // fährt jetzt selbst mit, oder ein Rennen hat die Straße für sich
  ruecke();emotes(dt);
  if(gerufen.length&&ride.v>2.5&&!q.gesperrt())for(const g of gerufen){g.l=g.l.filter(frei);if(g.l.every(modell))g.l=schicke(g.l,g.o)} // ohne freien Platz bleibt der Ruf stehen
  gerufen=gerufen.filter(g=>g.l.length);
  if(da_.length||gerufen.length)return;
  if(ride.v>2)pause-=dt;if(pause>0||ride.v<2.5||!q.frei())return;
  trupp=trupp.filter(darf);if(!trupp.length){plane();if(!trupp.length)pause=60;return}
  if(trupp.every(modell)&&schicke(trupp,{}).length&&!da_.length){pause=30} // sonst wird noch gebaut
 }
 function schritt(m,dt){
  const{f,b}=m;let p=m.p;m.t+=dt;
  if(b&&b.rival!==id(f))return geht(m); // der Platz ist wieder vergeben
  if(m.phase==='kommt'){
   if(b.d>ride.d+12){const g=slope(b.d),o=m.lahm;b.v=q.push(b.v,cp(o,g)*.85,o.f.kg+9,g,o.f.cda,dt);b.d+=b.v*dt;b.x+=clamp(2.4-b.x,-.5*dt,.5*dt);if(b.d-ride.d>SICHT+80){getroffen.delete(f.platz);if(plan.includes(f))plan.push(...plan.splice(plan.indexOf(f),1));return weg(m)}if(m.t>300)return los(m,'',cp(m,g)*.85)} // nie eingeholt, dann vielleicht später
   else{const[x,z]=ziel(m),gap=neben(m,dt,z,x,m.kurz?3.5:2.8);if(gap<(m.kurz?-220:-120))return weg(m);if(m.t>240)return los(m,'',cp(m,slope(b.d))*.8);if(gap>Math.min(z,2)-1.8&&gap<z+5){m.phase='mit';m.t=0;if(m.kurz)m.kraft=Math.max(m.kraft,f.ftp*110);b.r.emote(f.gruss);sag(m,m.kurz?'kurz':'mit')}}
   return}
  if(m.phase==='mit'){
   const g=slope(b.d),[x,z]=ziel(m),gap=neben(m,dt,z,x,2.8);
   if(gap<-70)return weg(m);
   if(zeigt(m)||!darfGehen(m))return; // erst zu Ende zeigen, und immer nur eine Person auf einmal
   if(m.kurz&&m.t>m.dauer){b.r.emote(f.gruss);sag(m,'um');{const x=b.r.quer?.x??b.x;m.p={r:b.r,d:b.d,x,v:b.v,dreh:0,u:0,von:0,neig:0,lang:(x-DRUEBEN)/BOGEN}};m.b=null;b.r=b.own.r;q.release(b);b.d=ride.d-999;m.p.r.g.visible=true;m.phase='zurueck';m.t=0;letzter=ride.t;return}
   if(m.kraft<0&&(!m.kurz&&allein()||m.t>60)){letzter=ride.t;return los(m,g>2.5?'berg':'reisst',cp(m,g)*.8)}
   if(!m.kurz&&m.t>m.dauer){letzter=ride.t;const v=tempo(f,cp(m,g)*1.05,g);if(v>ride.v+.4)return los(m,'davon',cp(m,g)*1.12);b.r.emote(f.gruss);return los(m,'tempo',cp(m,g)*.8)}
   return}
  if(m.phase==='los'){ // rollt mit den anderen Mitfahrern weiter, mit der eigenen Stärke
   const g=slope(b.d),v=b.d-ride.d;b.lane=Math.abs(v)<3.5&&b.x<1.4?LINKS:2.4;if(m.t<3)return;b.w=clamp(cp(m,g)*(m.eilt?1.15:v>0&&m.t<20?1.05:m.t<12?.8:.6),50,380);if(v>SICHT||v<-55)weg(m);return}
  /* frei: Gegenrichtung und Wenden */
  if(m.phase==='entgegen'){ // eine Gruppe bremst und wendet gemeinsam, sobald alle an dir vorbei sind. So behält sie ihre Abstände
   const gap=p.d-ride.d,l=(m.trupp||[m]).filter(o=>o.phase==='entgegen').map(o=>o.p.d-ride.d);if(!p.gruss&&gap<16+(p.v+ride.v)*1.1){p.gruss=true;p.r.emote(f.gruss);sag(m,p.wieder?'wieder':'gegen')}
   const g=-slope(p.d),o=m.lahm,z=p.wende&&Math.min(...l)<34?2.2:tempo(o.f,cp(o,g),g);p.v+=clamp(z-p.v,-3.5*dt,1.5*dt);p.d-=Math.max(1.5,p.v)*dt;
   if(p.wende&&Math.max(...l)<-3){m.phase='wende';m.t=0;Object.assign(p,{u:0,von:Math.PI,neig:0,lang:(LINKS+.3-DRUEBEN)/BOGEN});m.runden={rest:p.rest,L:p.L}}
   else if(gap<-32){p.r.g.visible=false;if(p.r.busy)p.r.hush();if(p.rest>0&&p.L)spaeter.push({f,r:p.r,d:p.d+p.L,rest:p.rest,L:p.L});return geht(m)}
   else if(p.d<2)return weg(m);
   return}
  if(m.phase==='wende'){ // im Bogen auf deine Spur
   if(p.u<1){p.v+=clamp((p.u>.6?3.4:2.4)-p.v,-3.5*dt,1.5*dt);if(!kehre(p,dt))return}else{p.d+=p.v*dt;p.neig*=1-Math.min(1,dt*6)}
   if(!leihe(m,p.r,p.d,p.x,Math.max(2.5,p.v))){if(p.d-ride.d<-120||m.t>40)return weg(m);p.v=Math.min(p.v+2.5*dt,Math.max(3,ride.v));return} // gerade kein Platz frei: hinter dir herfahren, bis einer frei wird
   p.r.g.visible=true;m.p=null;m.kurz=true;m.phase='kommt';m.t=0;return}
  if(m.phase==='zurueck'){
   p.v+=clamp((p.u<1?2.4:7)-p.v,-3.5*dt,1.5*dt);if(p.u<1&&(p.u||p.v<2.9&&m.t>1))kehre(p,dt);else{p.d+=(p.u<1?1:-1)*p.v*dt;p.neig*=1-Math.min(1,dt*6)} // erst bremsen, dann wenden
   if(p.d-ride.d<-70||p.d<2){const s=m.runden?.rest>0&&m.runden.L&&p.d>2&&{f,r:p.r,d:p.d+m.runden.L,...m.runden};weg(m);if(s)spaeter.push(s)}}}
 /* Lage der frei fahrenden Figuren, einmal je Bild */
 function male(dt,rock,zeigen){for(const{p}of da_){if(!p)continue;const r=p.r,on=zeigen&&p.d-ride.d<SICHT&&p.d>0;r.g.visible=on;if(!on)continue;q.stelle(r,p.d,p.x,p.dreh,p.v*rock,p.neig||0);q.treten(r,dt,p.v,Math.cos(p.dreh)<0?-slope(p.d):slope(p.d),.6,p.u>0&&p.u<1?0:undefined)}}
 const lage=m=>m&&({phase:m.phase,wer:m.f.platz,b:m.b,p:m.p,t:m.t,kraft:m.kraft,platz:m.platz});
 return{tick,male,reset,bau,holds:x=>da_.some(m=>m.b===x&&m.phase!=='los'),get da(){return da_.some(m=>m.phase!=='los')},
  get schau(){return da_.find(zeigt)?.b.r||null},get gruppe(){return dabei().filter(m=>Math.abs(m.b.d-ride.d)<9).map(m=>m.b.r)}, // schau: wer gerade ein Emote zeigt. gruppe: alle, die dann mit aufs Bild sollen
  get neben(){const l=da_.filter(m=>m.phase==='mit'||m.phase==='kommt');return(l.find(m=>m.platz===0)||l[0])?.b||null},get freie(){return da_.filter(m=>m.p).map(m=>m.p.r)},get mit(){return dabei().map(m=>({f:m.f,b:m.b}))},
  reroute(d){for(const m of[...da_])if((m.p||m.b).d>d)weg(m);spaeter=[]},
  get stand(){return{phase:'',b:null,p:null,...lage(da_[0]),alle:da_.map(lage),pause,ruf,plan:plan.map(o=>o.platz),trupp:trupp.map(o=>o.platz),gerufen:gerufen.flatMap(g=>g.l.map(f=>f.platz)),getroffen:[...getroffen],spaeter:spaeter.length}},
  /* Holt jemanden herbei, für Tests und testen.js: platz oder eine Liste, die gemeinsam kommt. Wer schon da ist, bleibt. o: {gegen, wende, hinten, selbst}. Liefert true oder einen Satz, warum es nicht geht */
  jetzt(platz,o={}){const l=[];let warum=false;for(const p of[].concat(platz)){const f=figuren.find(x=>x.platz===p);if(!f||p===wer&&!o.selbst)continue;
    if(aktiv(f)&&aktiv(f).phase!=='los'||gerufen.some(g=>g.l.includes(f)))warum=f.name+' ist schon bei dir oder unterwegs zu dir.';else if(q.online().includes(p))warum=f.name+' fährt gerade selbst mit.';
    else{if(aktiv(f))weg(aktiv(f));if(!frei(f))warum=f.name+' fährt gerade schon mit dir.';else l.push(f)}}
   if(!l.length)return warum;spaeter=spaeter.filter(s=>!l.includes(s.f));gerufen.push({l,o:{gegen:false,hinten:true,...o}});return true},
  leer:alleWeg}}
self.crew={stand:'2',PLATZ,auf,lade,kasten,waehle,unterwegs,figur,bauer,figuren,get bereit(){return laden},get offen(){return figuren.length>0},get wer(){return figuren.length?wer:''},get ich(){return figuren.find(f=>f.platz===wer)||null}};
}

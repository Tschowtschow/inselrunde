/* Mit Freunden fahren, zwei bis drei Browser über echtes WebRTC, Vermittlung über ein lokales Relay (mehrspieler-umgebung.mjs).
   Geprüft: Beitritt und Dazukommen während der Fahrt, Ort und Tempo des anderen gegen die Wahrheit, Pause/verdeckter Tab, Startseite, Verstummen und Wiederkehr,
   Schließen und Neuladen, ungültige und böswillige Nachrichten, mehr Teilnehmer als Plätze, Speicher nach vielen Beitritten und Abgängen.
   Nicht geprüft: echte Relays, STUN, NAT, Mobilfunk, echtes Hintergrund-Drosseln des Browsers, die Grenze von trystero bei sieben echten Browsern, Bildqualität. */
import{pruefe,hinweis,ende}from'./hilfe.mjs';
import{browser,spieler,siehtN,warte,namen,los,pause,relay,abweichung,CODE}from'./mehrspieler-umgebung.mjs';
const b=await browser();setTimeout(()=>{console.log('FEHLER  Zeitlimit');process.exit(1)},480000).unref();
const A=await spieler(b,'Anna'),B=await spieler(b,'Ben');
pruefe('zwei Browser finden sich (lokales Relay, echtes WebRTC)',await siehtN(A,1,45000)&&await siehtN(B,1,15000),`${await namen(A)} / ${await namen(B)}`);
pruefe('kein STUN-Server eingestellt',await A.p.evaluate(()=>__ice.length>0&&__ice.every(p=>!p.getConfiguration().iceServers.length)));
await los(A);await los(B);await pause(5000);

/* Dritter kommt während der Fahrt über den Link dazu */
const C=await spieler(b,'Cleo',{code:null});await los(C);await pause(1000);
await C.p.evaluate(c=>{location.hash='gruppe='+c},CODE);await C.p.locator('#dFreunde button.go',{hasText:'Mitfahren'}).click();await C.p.evaluate(()=>document.getElementById('dFreunde').close());
pruefe('Beitritt während der Fahrt: alle sehen alle',await siehtN(C,2,45000)&&await siehtN(A,2,15000)&&await siehtN(B,2,15000),`${await namen(A)} / ${await namen(B)} / ${await namen(C)}`);

const d=await abweichung(A,B,'Anna');pruefe('Ort des anderen längs der Strecke: 95 % unter 2 m',d.n>20&&d.p95<2,JSON.stringify(d));
const werte=await B.p.evaluate(()=>{const f=[...__sim.friends.mates.values()].find(f=>f.name==='Anna');return{v:f.v,w:f.w,cad:f.cad,state:f.state,cadAn:f.r.takt?.cad}}),soll=await A.p.evaluate(()=>({v:__sim.ride.v}));
pruefe('Tempo, Watt und Trittfrequenz kommen an und treiben die Figur',Math.abs(werte.v-soll.v)<1&&werte.w>100&&werte.cad>50&&werte.state===1&&werte.cadAn>50,JSON.stringify(werte));

/* Verdeckter Tab: Anna meldet Pause, steht; danach wieder unterwegs */
const verdeckt=an=>A.p.evaluate(an=>{self.__hold=an;Object.defineProperty(document,'hidden',{configurable:true,get:()=>an});document.dispatchEvent(new Event('visibilitychange'))},an);
const anna=`[...__sim.friends.mates.values()].find(f=>f.name==='Anna')`;
await verdeckt(true);pruefe('verdeckter Tab erscheint beim anderen als Pause',await warte(B,`(${anna})?.state===2&&(${anna}).v===0`,null,5000));
await pause(14000);pruefe('verdeckter Tab fliegt nicht aus der Gruppe (14 s)',(await namen(B)).includes('Anna'));
await verdeckt(false);await A.p.evaluate(()=>{document.querySelector('dialog[open]')?.close()});
pruefe('zurück im Vordergrund: wieder unterwegs',await warte(B,`(${anna})?.state!==0`,null,6000));

/* Verstummen ohne Abschied (Funkloch) und Wiederkehr auf derselben Leitung */
await A.p.evaluate(()=>{for(const l of __sim.friends.links.values()){l.alt=l.send;l.send=()=>{}}});
const tWeg=Date.now(),weg=await warte(B,()=>![...__sim.friends.mates.values()].some(f=>f.name==='Anna'),null,20000);
pruefe('verstummt: nach gut 12 s ausgeblendet',weg,((Date.now()-tWeg)/1000).toFixed(1)+' s');
await A.p.evaluate(()=>{for(const l of __sim.friends.links.values())l.send=l.alt});
pruefe('Wiederkehr nach Funkloch',await siehtN(B,2,8000),`${await namen(B)}`);

/* Ungültige und böswillige Nachrichten von Cleo an Ben, über die echte Leitung. Ein Objekt ohne toString als Name wirft in clean(): trystero fängt das ab, nur diese Nachricht geht verloren */
const ben=await B.p.evaluate(()=>({d:__sim.ride.d}));
const n=await C.p.evaluate(async()=>{const F=__sim.friends,B=[...F.mates.values()].find(f=>f.name==='Ben'),l=[...F.links.values()].find(l=>l.id===B.id),me=[...__sim.friends.mates.values()][0].l;
 self.__anB=l;let q=1e6;const eigen=await new Promise(ok=>{const s=l.send;l.send=m=>{l.send=s;ok(m.i);return s(m)}});self.__ich=eigen;
 const X='__1e999',lang='x'.repeat(20000),html='<img src=x onerror="self.__xss=1">',o={toString:1,valueOf:1},a=[0,0,0,0,0,0,0,0,0];
 const boese=[null,0,'text',[],{},{k:'p'},{i:eigen},{i:eigen,q:'7',k:'p'},{i:'??',q:q++,k:'p'},
  {k:'p',s:1,v:X,w:X,c:X,t:X,g:X,b:X,d:X,a},{k:'p',s:1,v:1e300,w:-1e300,c:'90',t:-5,g:0,a:a.map(()=>1e9)},{k:'p',s:1,a:[X,0,0,0,0,0,0,0,0]},{k:'p',s:1,a:[1,2]},{k:'p',s:9,a:'abc'},{k:'p',s:{},v:null,a:null},
  {k:'p',s:1,v:45,g:60,t:1e12,a:[99999,0,99999,-99999,0,-99999,99999,0,99999]},
  {k:'h',v:1,n:html,f:{cm:X,wide:X,cJersey:'red;background:url(x)',helm:'__proto__',frame:'constructor',kraft:X},l:lang,c:'<b>'},
  {k:'h',v:1,n:lang,f:'nix',l:Array(5000).fill('A'),u:lang},{k:'h',n:o},{k:'h',v:1,n:'Cleo',u:o,c:o},JSON.parse('{"k":"h","v":1,"n":"Cleo","f":{"__proto__":{"polluted":1}},"__proto__":{"polluted":2}}'),
  {k:'e',n:'__proto__'},{k:'e',n:'constructor'},{k:'e',n:lang},{k:'e',n:['jubeln']},{k:'e'},
  {k:'d',s:'x'},{k:'d',s:JSON.parse('{"ftp":"__1e999","kg":"60","p":"x","t":{"__proto__":[1,2]},"z":{"__proto__":1,"constructor":2,"toString":3},"n":{"__proto__":1,"hasOwnProperty":2},"km":-1,"lv":1e300}')},
  {k:'g',n:'__proto__',g:{}},{k:'g',n:o,g:null},{k:'g',n:'x',g:{len:1,t:1}},
  {k:'t',e:null},{k:'t',e:{id:'AAAAAAAA',by:'AAAAAAAA',art:'toString',on:'wein',laps:1},s:1},{k:'t',e:{id:'AAAAAAAA',by:'AAAAAAAA',art:'rennen',on:'__proto__',laps:1e9},s:1},{k:'t',x:'AAAAAAAA'},{k:'t',e:{id:o,by:o}},
  {k:'zz'},{k:'__proto__'},{}];
 for(const m of boese){l.send(m&&typeof m==='object'&&!Array.isArray(m)&&m.k?{i:eigen,q:q++,...m}:m)}
 l.send({i:eigen,q:q++,k:'h',v:1,n:html,f:{},l:[]});self.__q=q;await new Promise(o=>setTimeout(o,1500));return boese.length});
const nach=await B.p.evaluate(()=>{const F=__sim.friends,m=[...F.mates.values()];let krumm=0;__sim.S.traverse(o=>{if(![o.position,o.scale].every(v=>Number.isFinite(v.x+v.y+v.z))||!Number.isFinite(o.rotation.x+o.rotation.y+o.rotation.z))krumm++});
 return{n:m.length,namen:m.map(f=>f.name),zahlen:m.every(f=>[f.v,f.w,f.cad].every(Number.isFinite)&&f.v<=45&&f.w<=2500),krumm,xss:!!self.__xss,bild:document.querySelectorAll('#mates img,#dFreunde img[src="x"]').length,proto:({}).polluted??null,lebt:!!__sim.friends.tick,d:__sim.ride.d,liste:document.getElementById('mates').textContent.length}});
pruefe(`${n} ungültige Nachrichten: kein HTML, kein NaN, keine fremden Schlüssel`,!nach.xss&&!nach.bild&&!nach.krumm&&nach.zahlen&&nach.proto===null&&nach.n===2&&nach.liste<300,JSON.stringify(nach));
pruefe('Fahrt und Freunde laufen danach weiter',nach.d>ben.d&&await warte(B,d=>__sim.ride.d>d&&[...__sim.friends.mates.values()].length===2,nach.d,5000)&&await B.p.evaluate(()=>!document.getElementById('mates').hidden));

/* Mehr Teilnehmer als Plätze: nachgeahmt als über Cleo weitergereichte Vorstellungen */
await C.p.evaluate(()=>{for(let i=0;i<20;i++)__anB.send({i:'ZZZZZZ'+'ABCDEFGHJKMNPQRSTUVWXYZ'[i]+'2',q:1,r:1,k:'h',v:1,n:'Gast '+i,f:{},l:[]})});await pause(1500);
const voll=await B.p.evaluate(()=>({n:__sim.friends.mates.size,spuren:new Set([...__sim.friends.mates.values()].map(f=>f.lane)).size,zeilen:document.querySelectorAll('#mates li').length}));
pruefe('höchstens 5 andere (6 Fahrer), jeder mit eigener Spur',voll.n===5&&voll.spuren===5&&voll.zeilen===5,JSON.stringify(voll));

/* Viele Beitritte und Abgänge: Modelle, Schilder, Texturen, Punkte auf der Karte müssen wieder verschwinden */
await C.p.evaluate(()=>{for(let i=0;i<20;i++)__anB.send({i:'ZZZZZZ'+'ABCDEFGHJKMNPQRSTUVWXYZ'[i]+'2',q:2,r:1,k:'b'})});
await B.p.evaluate(()=>{self.__hold=true});await pause(1500); // Bild anhalten, sonst wächst beim Messen die Welt nach; Freunde per tick()
const runde=async(von,bis)=>{for(let k=von;k<bis;k++){await C.p.evaluate(k=>{const i='YYYYY'+'ABCDEFGH'[k>>3]+'ABCDEFGH'[k&7]+'2',g=__sim.me.g.position,p=[g.x,g.y,g.z];self.__gast=i;
   __anB.send({i,q:1,r:1,k:'h',v:1,n:'Kurz '+k,f:{cm:150+k},l:[]});__anB.send({i,q:2,r:1,k:'p',s:1,t:k,v:5,g:5,a:[...p,p[0]+3,p[1],p[2],p[0]+6,p[1],p[2]]})},k);
  await warte(B,n=>__sim.friends.mates.size===n,3,4000);await pause(100);await B.p.evaluate(()=>__sim.tick(1/30));
  await warte(B,k=>[...__sim.friends.mates.values()].some(f=>f.name==='Kurz '+k&&f.tag),k,4000);await B.p.evaluate(()=>{__zeichne(__sim.S,__sim.C)});
  await C.p.evaluate(()=>__anB.send({i:__gast,q:3,r:1,k:'b'}));await warte(B,()=>__sim.friends.mates.size===2,null,4000)}};
const mess=async()=>(await warte(B,()=>__sim.friends.mates.size===2,null,8000), // Cleos hohe q von oben: bis zu 12 s wird Cleo überhört, dann neu vorgestellt
 B.p.evaluate(()=>{gc();__zeichne(__sim.S,__sim.C);const m=__sim.R.info.memory;let fahrer=0;__sim.S.children.forEach(o=>fahrer++);return{geo:m.geometries,tex:m.textures,szene:fahrer,zeilen:document.querySelectorAll('#mates li').length,punkte:document.querySelectorAll('#dots circle').length,mb:Math.round(performance.memory.usedJSHeapSize/1e6),n:__sim.friends.mates.size,wer:[...__sim.friends.mates.values()].map(f=>f.name+' '+Math.round((performance.now()-f.heard)/1000)+' s')}}));
await runde(0,4);const m1=await mess();await runde(4,20);const m2=await mess();
pruefe('16 weitere Beitritte und Abgänge: kein Zuwachs bei Texturen, Zeilen, Punkten, Fahrern',m2.n===2&&m2.tex<=m1.tex+2&&m2.zeilen===m1.zeilen&&m2.punkte<=m1.punkte+1&&m2.szene<=m1.szene+3&&m2.geo<=m1.geo+12,`vorher ${JSON.stringify(m1)} nachher ${JSON.stringify(m2)}`);

/* Seite schließen: sauberer Abschied. Neuladen: kommt von selbst wieder */
const tZu=Date.now();await C.p.close({runBeforeUnload:true});const raus=await siehtN(A,1,20000)&&await siehtN(B,1,20000);
pruefe('Seite geschlossen: spätestens nach der Funkstille ausgestiegen',raus,((Date.now()-tZu)/1000).toFixed(1)+' s, '+await namen(B));
await A.p.reload();await A.bereit();await A.p.evaluate(()=>{__sim.R.render=()=>{}});
pruefe('Neuladen: von selbst wieder in der Gruppe, nur einmal',await siehtN(B,1,45000)&&(await namen(B))[0]==='Anna'&&await siehtN(A,1,15000),`${await namen(A)} / ${await namen(B)}`);
pruefe('keine Seitenfehler',![A,B].some(s=>s.fehler.filter(x=>!/convert object to primitive/.test(x)).length),[...A.fehler,...B.fehler,...C.fehler].join(' | ').slice(0,300));
hinweis('Relay:',relay.sockets,'Verbindungen,',relay.ereignisse,'Ereignisse; Fehler bei Cleo:',C.fehler.length);
await b.close();ende();process.exit(process.exitCode);

/* Schaltcontroller am Lenker: Zwift Ride, Zwift Click (V1 und V2), Zwift Play. Liest die Tasten und löst dieselben Spielaktionen aus wie die Tastatur.

   Jedes Gerät hat einen Platz (keys, keys2), weil Click V2 und Play aus zwei Controllern mit eigener Verbindung bestehen. Alle Tasten landen in einem Feld aus 32 Bit
   mit der Belegung des Zwift Ride. Was zwei Geräte melden, zählt zusammen: Die linke Seite gibt auch Tasten der rechten weiter, ein Druck schaltet trotzdem nur einmal.
   Den Trainer fasst dieses Skript nicht an. Widerstand und Gänge rechnet allein index.html.

   Meldungen (erstes Byte): 0x23 Ride und Click V2, 0x37 Click V1, 0x07 Play, 0xFF 0x03 Zwift-Sperre. Quellen:
   makinolo.com/blog (Zwift Play, Zwift Ride), github.com/Alexey-Stp/my_ride_control/issues/3 (Click), bikecontrol.app/blog (Sperre von Click V2 und Ride V2).
   Bewusst nicht enthalten: verschlüsselte Verbindungen und alles, was die Sperre umgeht. Entsperren kann nur die Zwift-App. */
self.schalter=api=>{
const{el,cfg,save}=api,ZW=n=>'0000000'+n+'-19ca-4651-86e5-fa29dcdd09d1',FTMS=0x1826;
const NAME=/^zwift (ride|sf2|click|play)/i, PLAETZE=['keys','keys2'];
/* Tasten: Bits im Feld, Beschriftung, Kurzform für den Tastentest */
const TASTEN={minus:[0x700,'Schalttaste links (−)','−'],plus:[0x7000,'Schalttaste rechts (+)','+'],links:[1,'Steuerkreuz links','←'],hoch:[2,'Steuerkreuz hoch','↑'],runter:[8,'Steuerkreuz runter','↓'],rechts:[4,'Steuerkreuz rechts','→'],
  a:[0x10,'Taste A','A'],b:[0x20,'Taste B','B'],y:[0x40,'Taste Y','Y'],z:[0x80,'Taste Z','Z']}, LINKS=0x70f,RECHTS=0x70f0;
const AKTIONEN={shiftUp:'Schwerer schalten',shiftDown:'Leichter schalten',turnLeft:'Links abbiegen',turnRight:'Rechts abbiegen',pause:'Pause und Menü',changeCamera:'Kamera wechseln',activatePowerUp:'Power-up, sonst Emotes',
  emoteWave:'Winken',emoteThumb:'Daumen hoch',emoteNext:'Emotes durchblättern',holdPower:'Watt halten',brake:'Bremsen, solange gedrückt',none:'Nichts'};
const NORMAL={minus:'shiftDown',plus:'shiftUp',links:'turnLeft',rechts:'turnRight',hoch:'emoteWave',runter:'emoteThumb',a:'pause',b:'changeCamera',y:'activatePowerUp',z:'brake'}, NUR_RECHTS={...NORMAL,b:'shiftDown'};
const schaltet=a=>a==='shiftUp'||a==='shiftDown', belegt=t=>{const a=cfg.tasten?.[t];return typeof a==='string'&&Object.hasOwn(AKTIONEN,a)?a:NORMAL[t]};

/* ---- Lesen ---- */
const felder=(v,i=1,end=v.byteLength)=>{const out=[]; // Protobuf: [Feldnummer, Zahl oder [Anfang, Ende]]
  const num=()=>{let m=0;for(let k=0;k<10;k++){if(i>=end)throw 0;const c=v.getUint8(i++);m+=(c&127)*2**(7*k);if(!(c&128))return m}throw 0};
  try{while(i<end){const t=num(),n=num();if((t&7)===0)out.push([t>>>3,n]);else if((t&7)===2&&i+n<=end){out.push([t>>>3,[i,i+n]]);i+=n}else break}}catch{} // abgeschnitten: was bis dahin kam, gilt
  return out};
const zick=n=>n%2?-(n+1)/2:n/2;
const hebel=(v,a,b)=>{let top=0;const geh=(a,b)=>{for(const[f,x]of felder(v,a,b))if(Array.isArray(x))geh(...x);else if(f===2){const q=Math.abs(zick(x));if(q<=100)top=Math.max(top,q)}};geh(a,b);return top};
/* Eine Meldung deuten: {art, m: gedrückte Bits, hebel 0 bis 100}, {sperre:true}, {ruhe:true} oder null, wenn sie fremd ist */
function deute(v){
  const n=v.byteLength,b=i=>v.getUint8(i);if(!n)return{ruhe:true};
  if(b(0)===0xFF)return n>1&&b(1)===3?{sperre:true}:{ruhe:true};
  if(b(0)===0x52&&n>5&&b(1)===0x69)return{hallo:true}; // „RideOn“
  if(b(0)===0x23){if(n<3||b(1)!==8)return{ruhe:true};const f=felder(v),q=f.find(x=>x[0]===1&&!Array.isArray(x[1]));if(!q)return{ruhe:true};
    let h=0;for(const[i,x]of f)if(i!==1&&Array.isArray(x))h=Math.max(h,hebel(v,...x));return{art:'feld',m:~q[1]>>>0,hebel:h}} // 0 heißt gedrückt
  if(b(0)===0x37){const f=new Map(felder(v));if(!f.has(1)&&!f.has(2))return{ruhe:true};return{art:'Click V1',m:(f.get(1)===0?0x1000:0)|(f.get(2)===0?0x100:0),hebel:0}}
  if(b(0)===0x07){const f=new Map(felder(v)),an=k=>f.get(k)===0;if(!f.has(1))return{ruhe:true};const rechts=f.get(1)===0; // die vier Tasten heißen rechts Y, Z, A, B und links hoch, links, rechts, runter
    const tasten=rechts?[0x40,0x80,0x10,0x20,0x1000]:[2,1,4,8,0x100],nr=[2,3,4,5,7];
    return{art:'Play',seite:rechts?'rechts':'links',m:nr.reduce((m,k,i)=>an(k)?m|tasten[i]:m,0),hebel:Math.min(100,Math.max(Math.abs(zick(f.get(8)||0)),(f.get(9)||0)/2))}}
  return b(0)===0x15||b(0)===0x19||b(0)===0x3C||b(0)===0x2A?{ruhe:true}:null}

/* ---- Zustand je Platz ---- */
const leer=()=>({m:0,hebel:0,art:'',seite:'',sperre:false,fremd:0,hallo:false,gut:false,akku:0,fw:'',at:0,seit:performance.now()});
const P={keys:leer(),keys2:leer()};
const zuletzt={}; // je Bit: wann und von welchem Platz es zuletzt gedrückt wurde
let test=false;
const gesamt=()=>PLAETZE.reduce((m,k)=>m|P[k].m,0)>>>0, zug=()=>Math.max(...PLAETZE.map(k=>P[k].hebel));
/* Gleiche Taste kurz darauf vom anderen Gerät: weitergegeben, kein zweiter Druck. Vom selben Gerät in unter 40 ms: Prellen */
const echt=(neu,k)=>{const t=performance.now();let m=0;for(let b=1;b<=0x8000;b*=2)if(neu&b){const z=zuletzt[b];if(!z||t-z.t>=(z.k===k?40:250)){m|=b;zuletzt[b]={t,k}}}return m};
const bremse=()=>{let z=0;const d=gesamt();for(const t in TASTEN)if(d&TASTEN[t][0]&&belegt(t)==='brake')z=1;api.braking(z,'z');const h=zug();api.braking(h<25?0:Math.min(1,Math.max(.3,h/80)),'lever')};
const TUN={shiftUp:()=>api.shift(1),shiftDown:()=>api.shift(-1),turnLeft:()=>self.steer?.(-1),turnRight:()=>self.steer?.(1),pause:api.pause,changeCamera:api.kamera,activatePowerUp:api.powerup,
  emoteWave:()=>api.emote('winken'),emoteThumb:()=>api.emote('daumen'),emoteNext:api.blaettern,holdPower:api.holdOn,brake(){},none(){}};
function lies(v,k='keys'){
  const s=P[k],o=deute(v);notiere(k,v,o);
  if(!o){s.fremd++;if(s.fremd===3&&!s.gut)api.zeige(k);return}
  if(o.hallo||o.art)s.hallo=true;
  if(o.sperre){if(!s.sperre){s.sperre=true;api.zeige(k)}return}
  if(!o.art)return;
  const seite=o.seite||(o.m&LINKS?'links':o.m&RECHTS?'rechts':''),art=o.art==='feld'?/click/i.test(api.name(k))?'Click V2':'Ride':o.art;
  const da=art==='Ride'||!seite||s.seite===seite||s.seite==='beide Seiten'?s.seite:s.seite?'beide Seiten':seite, frei=s.sperre&&o.m&&performance.now()-s.seit>9e4; // Tasten nach über einer Minute: Die Sperre greift nicht
  if(!s.gut||art!==s.art||da!==s.seite||frei){s.gut=true;s.art=art;s.seite=da;if(frei)s.sperre=false;api.zeige(k)}
  const war=gesamt();s.m=o.m;s.hebel=o.hebel;s.at=performance.now();
  const d=gesamt(),neu=echt(d&~war,k);
  if(test){if(neu||d!==war||o.hebel)zeigeTest(neu,k);return}
  const hit=t=>neu&TASTEN[t][0];
  if(api.imMenue()){api.letGo();for(const[t,x,y]of[['hoch',0,-1],['runter',0,1],['links',-1,0],['rechts',1,0]])if(hit(t))api.move(x,y);if(hit('a'))api.press();if(hit('b'))api.goBack();return}
  // Schalten zuerst, alles andere danach
  const drauf=a=>Object.keys(TASTEN).some(t=>belegt(t)===a&&d&TASTEN[t][0]);let geschaltet=false;
  for(const a of['shiftDown','shiftUp'])if(Object.keys(TASTEN).some(t=>hit(t)&&belegt(t)===a)){TUN[a]();geschaltet=true;merke(a)}
  if(geschaltet&&drauf('shiftUp')&&drauf('shiftDown'))api.holdOn(); // beide zugleich: Watt halten, das Schalten davor hebt sich auf
  bremse();
  for(const t in TASTEN)if(hit(t)){const a=belegt(t);if(schaltet(a))continue;if(t==='a'&&api.answer(true)||t==='b'&&api.answer(false))continue;merke(a);TUN[a]()}
}
const los=k=>{P[k]=leer();bremse();zeigeTest(0,k)}; // Verbindung weg: nichts bleibt gedrückt

/* ---- Verbinden ---- */
const pause=ms=>new Promise(o=>setTimeout(o,ms));
async function oeffne(k,srv,ok){
  P[k]=leer();const s=P[k],name=api.name(k);let svc,neu=false;
  for(const id of[0xFC82,ZW(1)])try{svc=await srv.getPrimaryService(id);neu=id===0xFC82;break}catch{}
  if(!NAME.test(name)){let rolle=false;try{rolle=!!await srv.getPrimaryService(FTMS)}catch{}
    if(rolle)throw Error('„'+name+'“ ist ein Trainer. Verbinde ihn oben bei „Trainer“, hier kommt nur der Controller vom Lenker hin.')} // manche Trainer haben denselben Dienst
  if(!svc)throw Error('Dieses Gerät hat keine Zwift-Lenkertasten.');
  log(k,'Dienst '+(neu?'FC82':'19CA'));
  await api.listen(svc,ZW(2),v=>lies(v,k));await api.listen(svc,ZW(4),v=>lies(v,k));
  const c=await svc.getCharacteristic(ZW(3)),schreib=b=>c.properties?.writeWithoutResponse===false?c.writeValueWithResponse(b):c.writeValueWithoutResponse(b);
  const hi=[...new TextEncoder().encode('RideOn')],click=/click/i.test(name),gruss=click?neu?[[...hi,2,3],hi]:[hi,[...hi,2,3]]:[hi]; // Click V2 erwartet zwei Bytes mehr, V1 nicht; der Name ist bei beiden gleich
  for(const b of gruss){if(!ok())return'';log(k,'Gruß mit '+b.length+' Byte');await schreib(new Uint8Array(b));
    if(click)for(let i=0;i<15&&!s.hallo&&ok();i++)await pause(100);if(s.hallo)break}
  log(k,s.hallo?'Controller hat geantwortet':'Noch keine Antwort auf den Gruß');
  s.stumm=click&&!s.hallo;beilage(k,srv,s,ok);return text(k)}
/* Firmware und Akku, wenn der Controller sie nennt. Läuft nach dem Verbinden nebenher, Schalten geht schon */
async function beilage(k,srv,s,ok){const da=()=>P[k]===s&&ok();
  const lesen=async(dienst,merkmal,f,horch)=>{try{if(!da())return;const q=await(await srv.getPrimaryService(dienst)).getCharacteristic(merkmal);if(!da())return;f(await q.readValue());api.zeige(k);
    if(horch&&da()){q.addEventListener('characteristicvaluechanged',e=>{if(da()){f(e.target.value);api.zeige(k)}});await q.startNotifications()}}catch{}};
  await lesen('device_information',0x2A26,v=>{s.fw=new TextDecoder().decode(v).replace(/[^\w.+ -]/g,'').slice(0,16);log(k,'Firmware '+s.fw)});
  await lesen('battery_service',0x2A19,v=>{const n=v.getUint8(0);s.akku=n<=100?n:0;log(k,'Akku '+n+' %')},true)}
function text(k){const s=P[k],info=[s.art&&'Zwift '+s.art+(s.seite?', '+s.seite:''),s.akku&&'Akku '+s.akku+' %',s.fw&&'Firmware '+s.fw].filter(Boolean).join(' · ');
  if(s.sperre)return(info?info+' · ':'')+'Zwift sperrt diesen Controller für andere Apps, die Tasten bleiben aus oder fallen nach etwa einer Minute aus. Öffne kurz die Zwift-App, verbinde ihn dort, schließe Zwift und verbinde ihn hier neu. Beim Click V2 geht die rechte Seite auch ohne das.';
  if(s.gut)return info;
  if(s.fremd>2)return'Verbunden, aber die Daten sind nicht lesbar. Aktualisiere die Firmware in der App „Zwift Companion“ und verbinde neu.'+(info?' · '+info:'');
  if(s.stumm&&!s.hallo)return'Verbunden, aber der Controller antwortet noch nicht. Drück eine Taste. Kommt nichts, schließe Zwift, aktualisiere die Firmware in „Zwift Companion“ und verbinde neu.';
  return'Verbunden. Drück eine Taste, dann siehst du unten, ob sie ankommt.'+(info?' · '+info:'')}

/* ---- Diagnose: nur auf Wunsch, nur im Arbeitsspeicher. Ohne Namen, Gerätekennungen und ohne die Daten der Zwift-Sperre ---- */
let an=false,t0=0,zeilen=[],vorher='';
const log=(k,t)=>{if(!an)return;const z=(k?PLAETZE.indexOf(k)+1+': ':'')+t;if(z===vorher){const l=zeilen.at(-1);l.n++;return}vorher=z;zeilen.push({t:(performance.now()-t0)/1000,z,n:1});if(zeilen.length>400)zeilen.shift()};
const merke=a=>log('','Aktion '+a);
const notiere=(k,v,o)=>{if(!an)return;const n=v.byteLength,b=[...new Uint8Array(v.buffer,v.byteOffset,n)],hex=b=>b.map(x=>x.toString(16).padStart(2,'0')).join(' ');
  log(k,!n?'leere Meldung':o?.art?hex(b.slice(0,24)):o?.sperre?'ff 03 … Sperre ('+n+' Byte)':hex(b.slice(0,1))+' … ('+n+' Byte)'+(o?'':' unbekannt'))}; // unbekannte Meldungen nur mit dem ersten Byte, darin könnten Kennungen stehen
const bericht=()=>{const u=navigator.userAgentData,br=u?.brands?.filter(b=>!/not.?a.?brand/i.test(b.brand)).map(b=>b.brand+' '+b.version).join(', '),s=api.stand();
  return['Inselrunde, Diagnose Schaltcontroller','Browser: '+(br||'unbekannt')+(u?.platform?' auf '+u.platform:''),'Trainer: '+(s.trainer?s.control?'verbunden, steuerbar':'verbunden, nicht steuerbar':'nicht verbunden')+', Gang '+s.gang,
    ...PLAETZE.map((k,i)=>{const p=P[k];return`Controller ${i+1}: ${api.zustand(k)}`+(p.at||p.fw||p.akku?`, Art ${p.art||'?'}, Seite ${p.seite||'?'}, Firmware ${p.fw||'?'}, Akku ${p.akku||'?'}`:'')+(p.sperre?', GESPERRT':'')}),'',...zeilen.map(l=>l.t.toFixed(1).padStart(7)+' s  '+l.z+(l.n>1?'  ×'+l.n:''))].join('\n')};

/* ---- Oberfläche im Fenster „Geräte“ ---- */
let feld,chips={},satz,testKnopf,auswahl={};
function zeigeTest(neu,k){if(!test||!feld)return;const d=gesamt();for(const t in TASTEN)chips[t].classList.toggle('an',!!(d&TASTEN[t][0]));chips.hebel.classList.toggle('an',zug()>=25);
  const t=Object.keys(TASTEN).find(t=>neu&TASTEN[t][0]);if(t)satz.textContent=`${TASTEN[t][1]} erkannt, Controller ${PLAETZE.indexOf(k)+1}. In der Fahrt: ${AKTIONEN[belegt(t)]}.`;else if(zug()>=25)satz.textContent='Hebel erkannt, '+Math.round(zug())+' %. In der Fahrt: Bremsen.'}
const stelle=an_=>{test=an_;if(!feld)return;feld.hidden=!an_;testKnopf.textContent=an_?'Tastentest beenden':'Tastentest';testKnopf.setAttribute('aria-pressed',an_);if(an_){api.letGo();satz.textContent='Drück eine Taste am Controller. Im Test löst sie nichts aus.';zeigeTest(0,'keys')}else bremse()};
const belege=()=>{for(const t in auswahl)auswahl[t].value=belegt(t)};
function baue(ziel){
  const stil=el('style',{textContent:'.ctest{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.ctest[hidden]{display:none}.ctest span{min-width:40px;padding:8px 10px;border-radius:10px;background:#f3dfbd;text-align:center;font-weight:700}.ctest span.an{background:#17693f;color:#fff}.ctest p{flex:1 0 100%;margin:4px 0 0!important}#ctrl details{border-top:2px solid #f3dfbd}#ctrl summary{padding:12px 0;min-height:44px;cursor:pointer;font-weight:700}#ctrl .wahl{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:6px 12px;align-items:center;margin-bottom:8px}#ctrl .wahl label{display:contents}#ctrl select{width:100%;min-height:44px;font:inherit;border:2px solid #f3dfbd;border-radius:10px;background:#fff;color:inherit;padding:0 8px}#ctrl textarea{width:100%;height:150px;box-sizing:border-box;font:13px/1.35 monospace;border:2px solid #f3dfbd;border-radius:10px;padding:8px}#ctrl .bar{margin:8px 0}'});
  feld=el('div',{className:'ctest',hidden:true},...Object.entries(TASTEN).map(([t,[,,z]])=>chips[t]=el('span',{textContent:z,title:TASTEN[t][1]})),chips.hebel=el('span',{textContent:'Hebel'}),satz=el('p',{role:'status'}));
  testKnopf=el('button',{type:'button',onclick:()=>stelle(!test)});
  const wahl=el('div',{className:'wahl'},...Object.entries(TASTEN).map(([t,[,n]])=>el('label',{},el('span',{textContent:n}),auswahl[t]=el('select',{onchange(){cfg.tasten={...cfg.tasten,[t]:this.value};save()}},...Object.entries(AKTIONEN).map(([v,x])=>el('option',{value:v,textContent:x}))))));
  const setze=o=>{if(o)cfg.tasten={...o};else delete cfg.tasten;save();belege()};
  const aus=el('textarea',{readOnly:true,hidden:true});aus.setAttribute('aria-label','Diagnose');const msg=el('p',{className:'fine',role:'status'});
  const haken=el('input',{type:'checkbox',onchange(){an=this.checked;if(an){zeilen=[];vorher='';t0=performance.now();aus.hidden=true;msg.textContent='Läuft. Verbinde jetzt den Controller und drück jede Taste einmal.'}else msg.textContent=zeilen.length?'Angehalten.':''}});
  const box=el('div',{id:'ctrl'},stil,el('div',{className:'bar'},testKnopf),feld,
    el('details',{},el('summary',{textContent:'Tasten belegen'}),el('p',{textContent:'Gilt während der Fahrt. In Menüs bewegt das Steuerkreuz die Auswahl, A wählt und B schließt.'}),wahl,
      el('div',{className:'bar'},el('button',{type:'button',textContent:'Nur rechte Seite: + und B schalten',onclick:()=>setze(NUR_RECHTS)}),el('button',{type:'button',textContent:'Zurücksetzen',onclick:()=>setze(null)}))),
    el('details',{},el('summary',{textContent:'Hilfe zu den Controllern'}),el('p',{textContent:'Schließe zuerst Zwift und Zwift Companion, ein Controller spricht nur mit einer App. Click V2 und Zwift Play bestehen aus zwei Controllern: Verbinde beide nacheinander.'}),
      el('p',{textContent:'Zwift Click V2: Die linke Seite (−, Steuerkreuz) sperrt Zwift für andere Apps, sie verstummt etwa eine Minute nach dem Verbinden. Frei wird sie für rund 24 Stunden, wenn du sie kurz mit der Zwift-App verbindest. Ohne das nimm nur die rechte Seite und „Nur rechte Seite: + und B schalten“. Neuere Zwift Ride (ab Firmware 1.3) sperrt Zwift ebenfalls.'}),
      el('p',{textContent:'Das Zwift Cog selbst ist nur ein Ritzel und wird nicht verbunden.'})),
    el('details',{},el('summary',{textContent:'Diagnose bei Problemen'}),el('p',{textContent:'Schreibt mit, was der Controller sendet. Ohne Namen und Gerätekennungen, nur bis du die Seite schließt. Nichts wird verschickt.'}),
      el('label',{className:'set'},el('span',{},el('b',{textContent:'Mitschreiben'})),haken),el('div',{className:'bar'},el('button',{type:'button',textContent:'Bericht zeigen und kopieren',async onclick(){aus.value=bericht();aus.hidden=false;try{await navigator.clipboard.writeText(aus.value);msg.textContent='Kopiert.'}catch{aus.select();msg.textContent='Markiert, kopiere mit Strg+C.'}}})),msg,aus));
  ziel.append(box);belege();stelle(false);ziel.closest('dialog')?.addEventListener('close',()=>stelle(false));return box}
return{lies,oeffne,los,text,baue,log,NAME,PLAETZE,deute,bericht,get at(){return Math.max(P.keys.at,P.keys2.at)},get test(){return test}}};

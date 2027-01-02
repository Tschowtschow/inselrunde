/* Schaltcontroller (schalter.js) mit nachgebildetem Bluetooth: Zwift Ride, Click V1 und V2, Play. Schalten, doppelte Meldungen, Trennung, ERG, Trainer daneben, Tastentest, Belegung, Diagnose; dazu die Fahrerwerte auf der Startseite.
   Die Meldungen folgen öffentlichen Beschreibungen (Quellen in schalter.js). Nicht geprüft: echte Controller, ihre Sperre, Funk, Schlaf und Aufwachen. */
import{pruefe,ende}from'./hilfe.mjs';
import{spiel,warte,ROLLE}from'./trainer-hilfe.mjs';
const Z=n=>'0000000'+n+'-19ca-4651-86e5-fa29dcdd09d1',ZW=[Z(2),Z(3),Z(4)],g=(name,extra={})=>({name,services:{0xFC82:ZW},...extra});
const s=await spiel([ROLLE,g('Zwift Click'),g('Zwift Click R'),{name:'Zwift Click alt',services:{[Z(1)]:ZW}},g('Zwift Play L'),g('Zwift Play R'),g('Zwift SF2'),{name:'KICKR CORE',services:{0x1826:[0x2AD2,0x2AD9],0xFC82:ZW}}]);
const feld=m=>{const b=[0x23,0x08];let x=(~m)>>>0;for(let i=0;i<5;i++){b.push(x&127|(i<4?128:0));x=Math.floor(x/128)}return b};
const schick=(n,b,c=Z(2))=>s.sende(n,c,b),druck=async(n,m)=>{await schick(n,feld(m));await schick(n,feld(0));await warte(45)};
const gang=()=>s.p.evaluate(()=>__sim.cfg.gang),setz=n=>s.p.evaluate(n=>{__sim.cfg.gang=n},n),waehle=n=>s.p.evaluate(n=>{__bt.choose=n},n);
const diff=async f=>{const a=await gang();await f();return await gang()-a};
try{
  // Startseite: Fahrerwerte
  const zeile=()=>s.p.evaluate(()=>document.getElementById('oRider').textContent),setze=(id,v)=>s.p.evaluate(([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change'))},[id,v]);
  pruefe('Startseite zeigt Name, Gewicht und FTP',/^.+ · 75 kg · FTP 200 W$/.test(await zeile()),await zeile());
  await s.p.evaluate(()=>document.getElementById('bRider').click());await setze('riKg','62.5');await setze('riFtp','225');await setze('riCm','170');
  pruefe('Werte geändert: Anzeige und Speicher',/62,5 kg · FTP 225 W/.test(await zeile())&&await s.p.evaluate(()=>{const c=JSON.parse(localStorage.inselrunde);return c.kg===62.5&&c.ftp===225&&c.fit.cm===170&&+ftp2.value===225}),await zeile());
  pruefe('Das neue Gewicht rechnet sofort mit',await s.p.evaluate(()=>Math.abs(__sim.my.mass-__sim.cfg.bike-62.5)<12&&__sim.my.mass<75),await s.p.evaluate(()=>__sim.my.mass));
  await setze('riKg','');await setze('riKg','999');pruefe('Leer ändert nichts, zu viel wird begrenzt',await s.p.evaluate(()=>__sim.cfg.kg)===160);await setze('riKg','75');await s.p.evaluate(()=>document.getElementById('riGo').click());

  // Auswahl
  await waehle(null);await s.klick('keys','Schaltcontroller verbinden');await s.p.waitForFunction(()=>__bt.last,null,{polling:50});let l=await s.p.evaluate(()=>__bt.last);
  pruefe('Suche zeigt Ride, Click und Play, aber keinen Trainer',['Zwift Click','Zwift Play L','Zwift SF2'].every(n=>l.includes(n))&&!l.includes('KICKR CORE')&&!l.includes('Test Rolle'),l.join(', '));
  await waehle('KICKR CORE');await s.klick('keys','Alle Geräte zeigen');let z=await s.warteText('keys',/ist ein Trainer/);pruefe('Trainer als Controller gewählt: verständliche Meldung',/ist ein Trainer/.test(z.text),z.text);

  // Click V2, rechts und links getrennt
  const gegruesst=n=>s.p.waitForFunction(n=>__bt.writes.some(w=>w.dev===n),n,{polling:20});
  await waehle('Zwift Click R');await s.klick('keys','Andere suchen');await gegruesst('Zwift Click R');await schick('Zwift Click R',[0x52,0x69,0x64,0x65,0x4F,0x6E,2],Z(4));await s.warteAuf('keys','on');
  const gruss=await s.p.evaluate(()=>__bt.writes.filter(w=>w.dev==='Zwift Click R').map(w=>w.b.join()));pruefe('Click V2: ein Gruß, „RideOn“ 02 03',gruss.length===1&&gruss[0]==='82,105,100,101,79,110,2,3',gruss.join(' | '));
  await s.verbinde('trainer','Test Rolle');pruefe('Trainer und Controller zugleich verbunden',(await s.zeile('keys')).state==='on'&&(await s.zeile('trainer')).state==='on');
  await waehle('Zwift Click R');await s.klick('keys2','Suchen');pruefe('Dasselbe Gerät nicht zweimal',/schon als/.test((await s.warteText('keys2',/schon als/)).text));
  await waehle('Zwift Click');await s.klick('keys2','Suchen');await gegruesst('Zwift Click');await schick('Zwift Click',[0x52,0x69,0x64,0x65,0x4F,0x6E,2],Z(4));await s.warteAuf('keys2','on');
  await setz(12);pruefe('Startseite: Schalttaste schaltet nicht',await diff(()=>druck('Zwift Click R',0x1000))===0);
  z=await s.zeile('keys');pruefe('Art und Seite erkannt',/Click V2, rechts/.test(z.text),z.text);

  // Tastentest
  await s.p.evaluate(()=>{document.getElementById('bGear').click();[...document.querySelectorAll('#ctrl button')].find(b=>b.textContent==='Tastentest').click()});await schick('Zwift Click R',feld(0x10));
  let t=await s.p.evaluate(()=>({an:[...document.querySelectorAll('.ctest .an')].map(e=>e.textContent).join(),satz:document.querySelector('.ctest p').textContent,offen:document.getElementById('dTrain').open}));pruefe('Tastentest: A leuchtet, löst nichts aus',t.an==='A'&&/Taste A erkannt/.test(t.satz)&&t.offen,t.satz);
  await schick('Zwift Click R',feld(0));await s.p.evaluate(()=>document.getElementById('dTrain').close());pruefe('Fenster zu: Test ist aus',await s.p.evaluate(()=>document.querySelector('.ctest').hidden));

  const treten=async(n=1)=>{await s.sende('Test Rolle',0x2AD2,[0x44,0,0xB8,0x0B,0xB4,0,0xFA,0]);await s.bild(n,.1)}; // ohne frische Watt gilt der Fahrer als stehend
  await s.fahre();await treten(100);
  pruefe('Rechts + schaltet genau einen Gang schwerer',await diff(()=>druck('Zwift Click R',0x1000))===1);pruefe('Links − schaltet genau einen Gang leichter',await diff(()=>druck('Zwift Click',0x100))===-1);
  pruefe('Anzeige zeigt den Gang',await s.p.evaluate(()=>document.getElementById('gNow').textContent)==='Gang '+await gang());
  pruefe('Gehalten und fünfmal gemeldet: ein Gang',await diff(async()=>{for(let i=0;i<5;i++)await schick('Zwift Click R',feld(0x1000));await schick('Zwift Click R',feld(0));await warte(45)})===1);
  await warte(300);pruefe('Beide Geräte melden denselben Druck, auch versetzt: ein Gang',await diff(async()=>{await schick('Zwift Click R',feld(0x1000));await schick('Zwift Click',feld(0x1000));await schick('Zwift Click R',feld(0));await schick('Zwift Click',feld(0));await schick('Zwift Click',feld(0x1000));await schick('Zwift Click',feld(0))})===1);
  await warte(300);pruefe('Fünf schnelle Drücke: fünf Gänge',await diff(async()=>{for(let i=0;i<5;i++)await druck('Zwift Click',0x100)})===-5);
  const taste=k=>s.p.keyboard.press(k);pruefe('Tastatur ↑ und ↓ schalten weiter',await diff(()=>taste('ArrowUp'))===1&&await diff(()=>taste('ArrowDown'))===-1);
  await setz(24);pruefe('Höchster Gang bleibt Grenze',await diff(()=>druck('Zwift Click R',0x1000))===0);await setz(12);

  // Keine Befehlsflut am Trainer
  await warte(1200);await treten();let n=(await s.writes()).length;const t0=Date.now();while(Date.now()-t0<3000){await druck('Zwift Click R',0x1000);await druck('Zwift Click',0x100);await treten()}
  let w=await s.writes(n);pruefe('Dauerschalten: Trainer bekommt Simulation, höchstens alle 0,2 s, nie zwei zugleich',w.length>1&&w.length<=16&&w.every(x=>x.b[0]===0x11)&&!(await s.p.evaluate(()=>__bt.errors.length)),w.length+' Befehle in 3 s');
  const st=w.map(x=>new DataView(Uint8Array.from(x.b).buffer).getInt16(3,true)/100);pruefe('Steigung bleibt zwischen −10 und 20 %',st.every(x=>x>=-10&&x<=20),Math.min(...st)+' bis '+Math.max(...st));

  // ERG: Watt halten
  const halt=()=>s.p.evaluate(()=>parseInt(document.getElementById('gNow').textContent)),erg=()=>s.p.evaluate(()=>document.getElementById('bHold').getAttribute('aria-pressed')==='true');
  await setz(12);await s.p.evaluate(()=>document.getElementById('bHold').click());const h0=await halt();await druck('Zwift Click R',0x1000);
  pruefe('Watt halten: + erhöht um 5 W wie an der Tastatur, Gang bleibt',await erg()&&await halt()===h0+5&&await gang()===12,h0+' auf '+await halt()+' W');
  await warte(1200);n=(await s.writes()).length;await treten();await warte(150);w=await s.writes(n);pruefe('ERG: nur Zielwatt, keine Steigung dazwischen',w.length&&w.every(x=>x.b[0]===5),w.map(x=>x.b[0]).join());
  await s.p.evaluate(()=>document.getElementById('bHold').click());pruefe('Loslassen: wieder Gang 12',await s.p.evaluate(()=>document.getElementById('gNow').textContent)==='Gang 12');
  await warte(300);await schick('Zwift Click',feld(0x100));await schick('Zwift Click R',feld(0x1000));pruefe('Beide Schalttasten zugleich: Watt halten an, Gang bleibt',await erg()&&await gang()===12);await schick('Zwift Click',feld(0));await schick('Zwift Click R',feld(0));await s.p.evaluate(()=>document.getElementById('bHold').click());

  // Nur rechte Seite
  await s.p.evaluate(()=>[...document.querySelectorAll('#ctrl button')].find(b=>/Nur rechte/.test(b.textContent)).click());await warte(50);
  pruefe('Belegung „nur rechts“: B schaltet leichter und ist gespeichert',await diff(()=>druck('Zwift Click R',0x20))===-1&&await s.p.evaluate(()=>JSON.parse(localStorage.inselrunde).tasten.b)==='shiftDown');
  await s.p.evaluate(()=>{__sim.cfg.tasten={plus:'quatsch',b:5}});pruefe('Kaputte Belegung: Standard gilt',await diff(()=>druck('Zwift Click R',0x1000))===1);
  await s.p.evaluate(()=>[...document.querySelectorAll('#ctrl button')].find(b=>b.textContent==='Zurücksetzen').click());

  // Bremse und Trennung
  await schick('Zwift Click R',feld(0x80));pruefe('Z bremst, solange gedrückt',await s.p.evaluate(()=>__sim.brakes.z)===1);
  await s.p.evaluate(()=>{[...document.querySelectorAll('#ctrl input')].at(-1).click()});
  const verb=await s.p.evaluate(()=>__bt.get('Test Rolle').connects);await s.p.evaluate(()=>__bt.get('Zwift Click R').drop());await warte(50);z=await s.zeile('keys');
  pruefe('Abbruch: Bremse los, Status, Hinweis auf Tastatur',await s.p.evaluate(()=>__sim.brakes.z)===0&&z.state==='lost'&&/Pfeiltasten/.test(await s.nachricht()),z.text);
  pruefe('Trainer und linker Controller bleiben verbunden, links schaltet weiter',(await s.zeile('trainer')).state==='on'&&(await s.zeile('keys2')).state==='on'&&await s.p.evaluate(()=>__bt.get('Test Rolle').connects)===verb&&await diff(()=>druck('Zwift Click',0x100))===-1);
  await s.warteAuf('keys','on',20000);pruefe('Von selbst wieder verbunden, ein Druck ist ein Gang',await diff(()=>druck('Zwift Click R',0x1000))===1);
  pruefe('Nach der Trennung je Merkmal ein Listener',await s.p.evaluate(()=>[...__bt.get('Zwift Click R').chars.values()].every(c=>c.listeners<=1)));

  // Sperre, Diagnose
  await schick('Zwift Click',[0xFF,3,0,0xAB,0xCD,0xEF]);z=await s.zeile('keys2');pruefe('Sperre: verständliche Meldung, Verbindung bleibt',/sperrt diesen Controller/.test(z.text)&&z.state==='on',z.text.slice(0,90));
  await schick('Zwift Click',[0x77,0xAB,0xCD]);
  await s.p.evaluate(()=>[...document.querySelectorAll('#ctrl button')].find(b=>/Bericht/.test(b.textContent)).click());await warte(200);const d=await s.p.evaluate(()=>document.querySelector('#ctrl textarea').value);
  pruefe('Diagnose: Tasten, Abbruch und Aktionen stehen drin',/abgerissen/.test(d)&&/23 08/.test(d)&&/Aktion shiftUp/.test(d)&&/GESPERRT/.test(d));pruefe('Diagnose: keine Gerätenamen, keine Inhalte der Sperre oder fremder Meldungen',!/Zwift Click R|Test Rolle|Fahrer 1|ab cd/i.test(d));

  // Andere Geräte
  await s.klick('keys','Trennen');await s.klick('keys2','Trennen');
  await waehle('Zwift Click alt');await s.klick('keys','Andere suchen');await gegruesst('Zwift Click alt');await schick('Zwift Click alt',[0x52,0x69,0x64,0x65,0x4F,0x6E],Z(4));await s.warteAuf('keys','on');
  const c1=(p,m)=>schick('Zwift Click alt',[0x37,8,p,16,m]);await c1(1,1);pruefe('Click V1: + und − schalten',await diff(async()=>{await c1(0,1);await c1(0,1);await c1(1,1)})===1&&await diff(async()=>{await c1(1,0);await c1(1,1)})===-1);
  pruefe('Click V1 erkannt',/Click V1/.test((await s.zeile('keys')).text));await s.klick('keys','Trennen');
  const ruf=(k,knopf,n)=>waehle(n).then(()=>s.klick(k,knopf)).then(()=>s.warteAuf(k,'on'));await ruf('keys','Andere suchen','Zwift Play L');await ruf('keys2','Andere suchen','Zwift Play R');
  const play=(seite,an)=>schick('Zwift Play '+(seite?'L':'R'),[7,8,seite,...[2,3,4,5,6,7].flatMap(f=>[f<<3,f===an?0:1]),0x40,0,0x48,0]);await play(0);await play(1);await warte(300);
  pruefe('Play: rechts schwerer, links leichter',await diff(async()=>{await play(0,7);await play(0)})===1&&await diff(async()=>{await play(1,7);await play(1)})===-1);
  const kam=()=>s.p.evaluate(()=>document.getElementById('bPause').textContent+document.getElementById('dMenu').open);await play(0,4);await play(0);pruefe('Play: A öffnet das Pausenmenü',/true$/.test(await kam()));await warte(300);await play(0,5);await play(0);pruefe('Play: B schließt es',/false$/.test(await kam()));
  z=await s.zeile('keys');pruefe('Play: Seiten erkannt',/Play, links/.test(z.text)&&/Play, rechts/.test((await s.zeile('keys2')).text),z.text);
  await s.klick('keys','Trennen');await s.klick('keys2','Trennen');await ruf('keys','Andere suchen','Zwift SF2');await warte(300);
  pruefe('Ride (SF2): beide Seiten über eine Verbindung',await diff(()=>druck('Zwift SF2',0x2000))===1&&await diff(()=>druck('Zwift SF2',0x200))===-1);
  await schick('Zwift SF2',[...feld(0),0x1A,7,0x0A,5,8,0,0x10,0xA0,1]);pruefe('Ride: Hebel bremst',await s.p.evaluate(()=>__sim.brakes.lever)>.3);await schick('Zwift SF2',feld(0));
pruefe('Abgeschnittene Meldungen lösen nichts aus',await diff(async()=>{for(const b of[[0x23,8],[],[0x23,8,0xff,0xff],[0x37],[7,8]])await schick('Zwift SF2',b)})===0);
  pruefe('Keine gleichzeitigen GATT-Zugriffe',!(await s.p.evaluate(()=>__bt.errors.length)),(await s.p.evaluate(()=>__bt.errors)).join('; '));
  pruefe('Keine Ausnahmen im Spiel',!s.fehler.length,s.fehler.join(' | '));
}finally{await s.zu();ende()}

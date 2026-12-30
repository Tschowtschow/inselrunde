/* Trainersteuerung (FTMS Control Point 0x2AD9), Verbindungsabbruch in der Fahrt, erneute Verbindung, Fahrtende, ohne Web Bluetooth, eingebettet; mit nachgebildetem Bluetooth.
   Nicht geprüft: was ein echter Trainer mit den Befehlen macht, Funkabrisse, Wartezeiten eines echten Stacks, die acht Versuche bis zum Aufgeben (über eine Minute). */
import{pruefe,ende,hinweis,starte}from'./hilfe.mjs';
import{spiel,warte,hex,ROLLE,WATT,NACHBAU}from'./trainer-hilfe.mjs';
const s=await spiel([ROLLE,WATT]);
const bis=async(f,ms=8000)=>{const t=Date.now();for(;;){await s.bild(1);if(await f())return true;if(Date.now()-t>ms)return false;await warte(120)}};
const nach=async(n,f,ms=6000)=>{let w;await bis(async()=>(w=(await s.writes(n)).find(f)),ms);return w};
// 250 W melden und die Fahrt einige Sekunden rechnen
const treten=async(n=30)=>{await s.sende('Test Rolle',0x2AD2,[0x44,0x00,0xB8,0x0B,0xB4,0x00,0xFA,0x00]);await s.bild(n,.1)};
const zahl=()=>s.p.evaluate(()=>__bt.writes.filter(w=>w.char==='2ad9').length);
try{
  await s.verbinde('trainer','Test Rolle');
  await bis(async()=>(await zahl())>=3);let w=await s.writes();
  pruefe('Anfang: Request Control (00), Start (07), dann Simulation (11)',hex(w[0].b)==='00'&&hex(w[1].b)==='07'&&w[2].b[0]===0x11,w.slice(0,3).map(x=>hex(x.b)).join(' | '));
  // Set Indoor Bike Simulation: 11, Wind sint16 (0,001 m/s), Steigung sint16 (0,01 %), Crr uint8 (0,0001), Cw uint8 (0,01 kg/m)
  let b=w[2].b;pruefe('Auf der Startseite: 7 Byte, kein Wind, flach',b.length===7&&b.slice(1,5).join()==='0,0,0,0'&&b[5]>=25&&b[5]<=80&&b[6]>=20&&b[6]<=80,hex(b));
  await s.fahre();await treten(100);
  // Steigung an drei Stellen gegen die Strecke: ohne Gangwechsel (Gang 12) ist die nachgestellte Steigung die echte mal „Realismus“
  await s.p.evaluate(()=>{__sim.cfg.gang=12;__sim.cfg.real=100});
  await treten(1);await warte(1200);let n=await zahl();await s.p.evaluate(()=>{__sim.ride.d=2000;__sim.setPedal(90);__sim.tick(0.001)});await warte(200);
  const g=await s.p.evaluate(()=>(__sim.gradeAt||(()=>null))(__sim.ride.d));w=(await s.writes(n)).at(-1);const gr=w&&new DataView(Uint8Array.from(w.b).buffer).getInt16(3,true)/100;
  pruefe('In der Fahrt (Gang 12, Realismus 100 %): die Steigung der Straße als sint16 in 0,01 %',w?.b[0]===0x11&&Math.abs(gr-g)<.3&&Math.abs(g)>.5,w&&`${hex(w.b)} = ${gr} %, Straße ${g?.toFixed(2)} %`);
  // Drossel
  n=await zahl();const t0=Date.now();while(Date.now()-t0<3600){await s.bild(3);await warte(100)}w=await s.writes(n);
  const ab=w.slice(1).map((x,i)=>x.t-w[i].t);pruefe('Höchstens ein Befehl je Sekunde',w.length>=2&&w.length<=4&&ab.every(x=>x>=950),`${w.length} in 3,6 s, Abstände ${ab.map(Math.round)}`);
  // Gang wechseln schickt früher
  await bis(async()=>(await zahl())>n+w.length);n=await zahl();await s.p.evaluate(()=>document.getElementById('gUp').click());const t1=await s.p.evaluate(()=>performance.now());
  w=await nach(n,x=>x.b[0]===0x11,2000);pruefe('Gangwechsel geht nach etwa 0,2 s an den Trainer',w&&w.t-t1<600,w&&Math.round(w.t-t1)+' ms');
  // Pause
  await s.p.evaluate(()=>document.getElementById('bPause').click());n=await zahl();w=await nach(n,x=>x.b[0]===0x11);
  pruefe('Pause: Trainer flach',w&&w.b[3]===0&&w.b[4]===0,w&&hex(w.b));
  await s.p.evaluate(()=>document.getElementById('mGo').click());
  // Feste Wattzahl: Set Target Power 05, sint16 Watt
  await s.p.evaluate(()=>document.getElementById('bHold').click());n=await zahl();w=await nach(n,x=>x.b[0]===5);
  let soll=await s.p.evaluate(()=>parseInt(document.getElementById('gNow').textContent));
  pruefe('„Watt halten“: 05 mit Wattzahl little endian',w&&w.b.length===3&&w.b[1]+256*w.b[2]===soll,w&&`${hex(w.b)}, Anzeige ${soll} W`);
  await s.p.evaluate(()=>document.getElementById('gUp').click());n=await zahl();w=await nach(n,x=>x.b[0]===5&&x.b[1]+256*x.b[2]===soll+5);
  pruefe('+ erhöht die Vorgabe um 5 W',!!w);
  // Steuerung verloren (Ergebnis 0x05): neu anfordern
  await s.p.evaluate(()=>{const d=__bt.get('Test Rolle');d.controlled=false});n=await zahl();await bis(async()=>(await s.writes(n)).some(x=>x.b[0]===7));
  w=(await s.writes(n)).map(x=>hex(x.b));pruefe('Steuerung verloren: 00 und 07 neu',w.includes('00')&&w.includes('07'),w.join(' | '));
  // Gleichzeitige und fehlgeschlagene Schreibzugriffe
  await s.p.evaluate(()=>{__bt.get('Test Rolle').opt.writeDelay=1600;__bt.errors.length=0});n=await zahl();const t2=Date.now();while(Date.now()-t2<5000){await s.p.evaluate(()=>document.getElementById('gUp').click());await s.bild(2);await warte(250)}
  pruefe('Langsamer Trainer: Befehle stehen an, nie zwei gleichzeitig',!(await s.p.evaluate(()=>__bt.errors.length))&&await zahl()>n);
  await s.p.evaluate(()=>{const o=__bt.get('Test Rolle').opt;o.writeDelay=20;o.failWrites=2});await warte(2500);n=await zahl();
  await bis(async()=>(await zahl())>=n+3,20000);pruefe('Nach zwei Schreibfehlern kommen weiter Befehle',await zahl()>=n+3);
  // Befehl abgelehnt: feste Wattzahl nicht möglich
  await s.p.evaluate(()=>__bt.get('Test Rolle').opt.results={5:2});n=await zahl();await bis(async()=>(await s.writes(n)).some(x=>x.b[0]===0x11),9000);
  pruefe('Zielwatt abgelehnt: Meldung, weiter Steigung',/nimmt keine feste Wattzahl/.test(await s.nachricht())&&(await s.writes(n)).some(x=>x.b[0]===0x11),await s.nachricht());
  await s.p.evaluate(()=>__bt.get('Test Rolle').opt.results={});

  // Abbruch in der Fahrt, von selbst neu
  const vorher=await s.p.evaluate(()=>__sim.ride.d);
  await s.bild(30);await s.p.evaluate(()=>__bt.get('Test Rolle').drop());let z=await s.zeile('trainer'),l=await s.live();
  pruefe('Abbruch: „wird neu aufgebaut“, kein Trainer mehr',z.state==='lost'&&!l.trainer&&/neu aufgebaut/.test(await s.nachricht()),z.text);
  const d0=await s.p.evaluate(()=>__sim.ride.d);await s.bild(30);pruefe('Fahrt hält beim Abbruch an',await s.p.evaluate(()=>__sim.ride.d)===d0);
  await s.warteAuf('trainer','on');await treten();
  pruefe('Von selbst wieder verbunden, Fahrt läuft weiter',(await s.live()).trainer&&await s.p.evaluate(()=>__sim.ride.d)>d0&&await s.p.evaluate(()=>__sim.ride.d)>vorher);
  // mehrfach: kein doppelter Listener
  for(let i=0;i<2;i++){await s.p.evaluate(()=>__bt.get('Test Rolle').drop());await s.warteAuf('trainer','on')}
  const horcht=await s.p.evaluate(()=>[...__bt.get('Test Rolle').chars.values()].map(c=>c.uuid.slice(4,8)+':'+c.listeners).sort().join(' '));
  pruefe('Nach drei Abbrüchen je Merkmal genau ein Listener',horcht==='2a63:1 2ad2:1 2ad9:1',horcht);
  await s.p.evaluate(()=>{__bt.get('Test Rolle').opt.failConnect=2;__bt.get('Test Rolle').drop()});const t3=Date.now();await s.warteAuf('trainer','on',20000);
  pruefe('Zwei Fehlversuche, der dritte klappt (1, 2, 4 s)',Date.now()-t3>6000,Math.round((Date.now()-t3)/1000)+' s');
  // Abbrechen während der Versuche, dann von Hand
  await s.p.evaluate(()=>{__bt.get('Test Rolle').opt.gone=true;__bt.get('Test Rolle').drop()});await warte(300);await s.klick('trainer','Abbrechen');z=await s.zeile('trainer');
  const c0=await s.p.evaluate(()=>{__bt.get('Test Rolle').opt.gone=false;return __bt.get('Test Rolle').connects});await warte(2500);
  pruefe('„Abbrechen“ beendet die Versuche',z.state==='off'&&await s.p.evaluate(()=>__bt.get('Test Rolle').connects)===c0&&z.knoepfe.includes('Verbinden'),z.knoepfe.join(', '));
  const d1=await s.p.evaluate(()=>__sim.ride.d);await s.klick('trainer','Verbinden');await s.warteAuf('trainer','on');await treten();
  pruefe('Von Hand wieder verbunden: dieselbe Fahrt geht weiter',await s.p.evaluate(()=>__sim.ride.d)>d1);
  // Training über das Menü: Zielwatt aus dem Trainingsplan
  const klick=async f=>{await s.p.evaluate(f);await warte(200)};
  await klick(()=>document.getElementById('bPause').click());await klick(()=>document.getElementById('bWork').click());
  await klick(()=>[...document.querySelectorAll('#woList button')].find(b=>b.textContent.startsWith('Grundlage')).click());
  await klick(()=>document.querySelector('#woList .wo1').click());await klick(()=>document.getElementById('woGo').click());
  await s.p.evaluate(()=>{if(document.getElementById('dMenu').open)document.getElementById('mGo').click()});await warte(1100);n=await zahl();await treten(10);await warte(300);
  w=(await s.writes(n)).find(x=>x.b[0]===5);const ziel=await s.p.evaluate(()=>+(document.getElementById('woNow').textContent.match(/Ziel (\d+) W/)||[])[1]);
  pruefe('Training: Set Target Power mit der Zielwatt des Abschnitts',w&&Math.abs(w.b[1]+256*w.b[2]-ziel)<=2,w&&`${hex(w.b)}, Ziel ${ziel} W`);
  await klick(()=>document.getElementById('woStop').click());await warte(1100);n=await zahl();await treten(5);await warte(300);
  pruefe('Training beendet: wieder Steigung',(await s.writes(n)).some(x=>x.b[0]===0x11));
  // Auf die Startseite: Last weg
  await s.p.evaluate(()=>document.getElementById('bHome').click());await warte(1100);n=await zahl();w=await nach(n,x=>x.b[0]===0x11);
  pruefe('Startseite nach der Fahrt: Trainer flach',w&&w.b[3]===0&&w.b[4]===0,w&&hex(w.b));
  // Stumm: Gerät antwortet nicht auf den Control Point
  await s.klick('trainer','Trennen');await s.p.evaluate(()=>__bt.get('Test Rolle').opt.refuseControl=true);await s.klick('trainer','Verbinden');await s.warteAuf('trainer','on');z=await s.zeile('trainer');
  pruefe('Steuerung verweigert: Watt kommen, Meldung sagt warum',/gibt die Steuerung nicht frei/.test(z.text),z.text);
  pruefe('Keine Ausnahmen im Spiel',!s.fehler.length,s.fehler.join(' | '));
}finally{await s.zu()}
// Browser ohne Web Bluetooth und eingebettete Seite
for(const[name,eingebettet,muster]of[['Ohne Web Bluetooth',false,/kann hier kein Bluetooth/],['Eingebettet',true,/Vorschau ist Bluetooth gesperrt/]]){
  const t=await starte({davor:eingebettet?NACHBAU:()=>{Object.defineProperty(navigator,'bluetooth',{value:undefined})},warte:!eingebettet,ansicht:{viewport:{width:480,height:320}}});
  try{let f=t.p.mainFrame();
    if(eingebettet){await t.p.goto(t.srv.url+'gibtsnicht').catch(()=>{});await t.p.setContent(`<iframe src="${t.srv.url}" style="width:480px;height:320px"></iframe>`);
      await t.p.waitForFunction(()=>frames.length);f=t.p.frames()[1];await f.waitForFunction(()=>self.__sim&&!document.getElementById('sGo').disabled,null,{timeout:200000,polling:300})}
    const r=await f.evaluate(()=>({info:document.getElementById('tInfo').textContent,zeilen:[...document.querySelectorAll('#gear .dev')].filter(e=>!e.hidden).length,pair:document.getElementById('bPairGo').hidden,go:document.getElementById('sGo').textContent}));
    pruefe(name+': Hinweis, keine Geräteknöpfe, Regler',muster.test(r.info)&&!r.zeilen&&r.pair&&r.go==='Ohne Trainer losfahren',r.info.slice(0,60));
  }finally{await t.zu()}
}
ende();

/* Trainer, Wattmesser, Puls, Lenkertasten: Verbinden und Deuten der Daten mit nachgebildetem Web Bluetooth.
   Die Sollwerte sind von Hand aus der Spezifikation gerechnet (FTMS Indoor Bike Data 0x2AD2, Cycling Power 0x2A63, Heart Rate 0x2A37), little endian.
   Nicht geprüft: echte Geräte, Funkstrecke, der Auswahldialog des Browsers. Steuerung und Abbrüche: trainer-steuerung.mjs */
import{pruefe,ende,hinweis}from'./hilfe.mjs';
import{spiel,warte,ROLLE,WATT,PULS,RIDE,CSC}from'./trainer-hilfe.mjs';
const s=await spiel([ROLLE,WATT,PULS,RIDE,CSC,{name:'Zwift Click',services:{}},{name:'Nur Wattanzeige',services:{0x1818:[0x2A63]}},{name:'Ruderer',services:{0x1826:[0x2AD1]}}]);
try{
  // Auswahl abbrechen, falsches Gerät, Bluetooth aus
  await s.p.evaluate(()=>__bt.choose=null);await s.klick('trainer','Suchen');await warte(200);let z=await s.zeile('trainer');
  pruefe('Auswahl abgebrochen: bleibt aus, Hinweis, „Alle Geräte zeigen“',z.state==='off'&&/Nicht in der Liste/.test(z.text)&&z.knoepfe.includes('Alle Geräte zeigen'),z.text);
  const liste=await s.p.evaluate(()=>__bt.last);pruefe('Trainersuche: Zwift-Lenker und Gurt nicht in der Liste',liste.includes('Test Rolle')&&!liste.includes('Zwift Click')&&!liste.includes('Zwift Ride')&&!liste.includes('Test Gurt'),liste.join(', '));
  await s.p.evaluate(()=>__bt.choose='Test Gurt');await s.klick('trainer','Alle Geräte zeigen');await s.warteAuf('trainer','off');await warte(500);z=await s.zeile('trainer');
  pruefe('Gurt als Trainer gewählt: verständliche Meldung',z.state==='off'&&/sendet keine Trainerdaten/.test(z.text),z.text);
  await s.p.evaluate(()=>__bt.choose='Zwift Click');await s.klick('trainer','Alle Geräte zeigen');await warte(200);z=await s.zeile('trainer');
  pruefe('Zwift Click als Trainer: Hinweis auf „Lenkertasten“',z.state==='off'&&/Lenkersteuerung/.test(z.text),z.text);
  await s.p.evaluate(()=>{__bt.setAvailable(false)});await warte(50);
  pruefe('Bluetooth ausgeschaltet: Hinweis',/ausgeschaltet/.test(await s.p.evaluate(()=>document.getElementById('tInfo').textContent)));
  await s.klick('hr','Suchen');await warte(200);pruefe('Suche ohne Adapter: verständlich',/ausgeschaltet/.test((await s.zeile('hr')).text));
  await s.p.evaluate(()=>{__bt.setAvailable(true)});await warte(50);
  pruefe('Bluetooth wieder an: alter Hinweis zurück',/Tritt kurz an/.test(await s.p.evaluate(()=>document.getElementById('tInfo').textContent)));

  // Trainer (FTMS)
  await s.klick('trainer','Andere suchen').catch(()=>{});await s.p.evaluate(()=>__bt.choose='Test Rolle');await s.klick('trainer','Andere suchen').catch(()=>{});await s.warteAuf('trainer','on');
  z=await s.zeile('trainer');pruefe('Trainer verbunden mit Steuerung',/Widerstand folgt/.test(z.text),z.text);
  await warte(200);const err=await s.p.evaluate(()=>__bt.errors);
  pruefe('Beim Verbinden keine GATT-Operationen gleichzeitig',!err.length,err.join('; '));
  await s.fahre();
  const r=b=>s.sende('Test Rolle',0x2AD2,b);
  // Flags 0x0044: Tempo (Bit 0 = 0) 30,00 km/h, Kadenz 90/min (×2 = 180), Leistung 250 W
  await r([0x44,0x00, 0xB8,0x0B, 0xB4,0x00, 0xFA,0x00]);let l=await s.live();
  pruefe('Flags 0x0044: 250 W, 90/min',l.w===250&&l.cad===90,`${l.w} W ${l.cad}/min`);
  await s.bild(40,.2);let h=await s.hud();pruefe('Anzeige zeigt 250 W und 90',h.w==='250'&&h.cad==='90',JSON.stringify(h));
  // Alle Felder (0x1FFE): Tempo, Ø-Tempo, Kadenz 85, Ø-Kadenz, Strecke (24 Bit), Widerstand, Leistung 321, Ø-Leistung, Energie (5), Puls 150, MET, Zeit, Restzeit
  await r([0xFE,0x1F, 0xB8,0x0B, 0x10,0x0B, 0xAA,0x00, 0xA8,0x00, 0xD2,0x04,0x00, 0x07,0x00, 0x41,0x01, 0x2C,0x01, 0x64,0x00,0x90,0x01,0x0A, 0x96, 0x52, 0x3C,0x00, 0x78,0x00]);l=await s.live();
  pruefe('Alle Flags: 321 W, 85/min, Puls 150',l.w===321&&l.cad===85&&l.hr===150,`${l.w} W ${l.cad}/min ${l.hr}`);
  // Geteiltes Paket: 1. More Data (Bit 0, kein Tempo) mit Kadenz 95, 2. More Data mit Leistung 200, 3. nur Tempo
  await r([0x05,0x00, 0xBE,0x00]);await r([0x41,0x00, 0xC8,0x00]);await r([0x00,0x00, 0xB8,0x0B]);l=await s.live();
  pruefe('More Data geteilt: 200 W, 95/min bleiben',l.w===200&&l.cad===95,`${l.w} W ${l.cad}/min`);
  await r([0x41,0x00, 0xFB,0xFF]);pruefe('Negative Leistung (-5 W) wird 0',(await s.live()).w===0);
  await r([0x44,0x00, 0xB8,0x0B, 0x00,0x00, 0x00,0x00]);l=await s.live();pruefe('Stillstand: 0 W, 0/min',l.w===0&&l.cad===0);
  const vorher=s.fehler.length;await r([0x41,0x00, 0xC8,0x00]);await r([0x44,0x00, 0xB8]);await r([]);l=await s.live();
  pruefe('Zu kurze Pakete ändern die Werte nicht',l.w===200,`${l.w} W`);hinweis('Zu kurze Pakete: '+(s.fehler.length-vorher)+' abgefangene Ausnahmen in der Konsole');s.fehler.splice(vorher);
  await r([0x44,0x00, 0xB8,0x0B, 0xB4,0x00, 0xFA,0x00]);await warte(3300);await s.bild(40,.2);h=await s.hud();
  pruefe('Funkstille über 3 s: Watt bleibt nicht hängen',h.w==='0',h.w);hinweis('Kadenz nach Funkstille:',h.cad||'(aus)');

  // Puls
  await s.verbinde('hr','Test Gurt');const g=b=>s.sende('Test Gurt',0x2A37,b);
  await g([0x00,0x8C]);pruefe('Puls 8 Bit: 140',(await s.live()).hr===140);
  await g([0x01,0x96,0x00]);pruefe('Puls 16 Bit: 150',(await s.live()).hr===150);
  await g([0x16,0x48,0x52,0x03]);pruefe('Puls mit Hautkontakt und RR-Intervall: 72',(await s.live()).hr===72);
  await g([0x09,0xA0,0x00,0x10,0x00]);pruefe('Puls 16 Bit mit Energie: 160',(await s.live()).hr===160);
  await r([0x01,0x02, 0x63]);pruefe('Gurt hat Vorrang vor dem Puls des Trainers',(await s.live()).hr===160);
  await s.bild(40,.2);h=await s.hud();pruefe('Anzeige zeigt Puls 160',h.hr==='160',h.hr);

  // Wattmesser zusätzlich: Vorrang
  await s.verbinde('meter','Test Wattmesser');const m=b=>s.sende('Test Wattmesser',0x2A63,b);
  await r([0x44,0x00, 0xB8,0x0B, 0x00,0x00, 0xFA,0x00]);await m([0x00,0x00, 0x2C,0x01]);await r([0x41,0x00, 0x64,0x00]);
  l=await s.live();pruefe('Wattmesser (300 W) hat Vorrang vor dem Trainer (100 W)',l.w===300,`${l.w} W`);
  await s.p.evaluate(()=>document.getElementById('bHome').click());await warte(700);await r([0x41,0x00, 0x64,0x00]);await m([0x00,0x00, 0x2C,0x01]);await warte(600);z=await s.zeile('trainer');pruefe('Geräteliste zeigt je Gerät die eigenen Watt',(await s.zeile('trainer')).wert.startsWith('100 W')&&(await s.zeile('meter')).wert==='300 W',(await s.zeile('trainer')).wert);
  await s.p.evaluate(()=>document.getElementById('sGo').click());await warte(200);
  // Kurbeldaten mit allen Feldern davor (Flags 0x0035): Balance 1 Byte, Drehmoment 2, Rad 4+2, Kurbel 2+2. 3 Umdrehungen in 2048/1024 s = 90/min, beide Zähler laufen über
  const k=(n,t,w=250)=>m([0x35,0x00, w&255,w>>8, 0x64, 0x10,0x00, 0x01,0x02,0x00,0x00, 0x00,0x10, n&255,n>>8, t&255,t>>8]);
  // Die Rolle ist dafür getrennt: Meldet sie selbst eine Trittfrequenz, hat diese Vorrang
  await s.klick('trainer','Trennen');
  await k(65534,64000);await k(1,(64000+2048)%65536);l=await s.live();
  pruefe('Kurbelzähler über den Überlauf: 90/min',Math.round(l.cad)===90,l.cad);
  await k(1,(64000+2048)%65536);pruefe('Gleiches Kurbelereignis kurz darauf: Kadenz bleibt',Math.round((await s.live()).cad)===90);
  await warte(2700);await k(1,(64000+2048)%65536);pruefe('Kurbel steht über 2,5 s: Kadenz 0',(await s.live()).cad===0);
  await s.p.evaluate(()=>__bt.choose='Test Rolle');await s.klick('trainer','Verbinden');await s.warteAuf('trainer','on');
  await s.p.evaluate(()=>__bt.get('Test Wattmesser').opt.gone=true);await s.p.evaluate(()=>__bt.get('Test Wattmesser').drop());await warte(100);
  await r([0x41,0x00, 0x96,0x00]);l=await s.live();pruefe('Wattmesser fällt aus: Trainer liefert weiter (150 W)',l.trainer&&l.w===150,`${l.w} W`);
  pruefe('Fahrt läuft dabei weiter',/Die Fahrt läuft weiter/.test(await s.nachricht()),await s.nachricht());
  await s.klick('meter','Abbrechen');await s.klick('hr','Trennen');l=await s.live();pruefe('Gurt getrennt: Puls 0',l.hr===0);
  await s.klick('trainer','Trennen');l=await s.live();pruefe('Trainer getrennt: zurück auf Regler',!l.trainer);

  // Nur Cycling Power als Trainer, Kadenz aus der Kurbel
  await s.p.evaluate(()=>__bt.choose='Nur Wattanzeige');await s.klick('trainer','Andere suchen');await s.warteAuf('trainer','on');z=await s.zeile('trainer');
  pruefe('Nur Wattanzeige: sagt, dass der Widerstand nicht folgt',/nicht steuern/.test(z.text),z.text);
  const c=b=>s.sende('Nur Wattanzeige',0x2A63,b);await c([0x20,0x00, 0xC8,0x00, 0x0A,0x00, 0x00,0x04]);await c([0x20,0x00, 0xC8,0x00, 0x0B,0x00, 0x00,0x07]); // 1 Umdrehung in 768/1024 s = 80/min
  l=await s.live();pruefe('Cycling Power: 200 W, 80/min',l.w===200&&Math.round(l.cad)===80,`${l.w} W ${l.cad}`);
  await s.klick('trainer','Trennen');

  // FTMS ohne Indoor Bike Data, CSC-Sensor als Wattmesser
  await s.p.evaluate(()=>__bt.choose='Ruderer');await s.klick('trainer','Andere suchen');await warte(800);z=await s.zeile('trainer');
  pruefe('FTMS ohne Bike-Daten: bleibt aus, Meldung',z.state==='off'&&/fehlgeschlagen/.test(z.text),z.text);
  await s.p.evaluate(()=>__bt.choose='Test Kadenz');await s.klick('meter','Andere suchen');await warte(200);pruefe('Reiner CSC-Sensor taucht als Wattmesser nicht auf',(await s.zeile('meter')).state==='off'&&!(await s.p.evaluate(()=>__bt.last.includes('Test Kadenz'))));

  // Zwift Ride: Meldung 0x23, Feld 1 = Tastenfeld, 0 heißt gedrückt. Schalttaste rechts (Bit 12 bis 14)
  await s.verbinde('keys','Zwift Ride');const gang=await s.p.evaluate(()=>__sim.cfg.gang);
  const taste=m=>{const b=[0x23,0x08];let x=(~m)>>>0;for(let i=0;i<5;i++){b.push(x&127|(i<4?128:0));x=Math.floor(x/128)}return s.sende('Zwift Ride','00000002-19ca-4651-86e5-fa29dcdd09d1',b)};
  await taste(0x1000);await taste(0);pruefe('Zwift Ride schaltet einen Gang höher',await s.p.evaluate(()=>__sim.cfg.gang)===gang+1);
  const hallo=await s.p.evaluate(()=>__bt.writes.find(w=>w.dev==='Zwift Ride')?.b);pruefe('Zwift Ride: „RideOn“ gesendet',String.fromCharCode(...(hallo||[]))==='RideOn');
  pruefe('Keine Ausnahmen im Spiel',!s.fehler.length,s.fehler.join(' | '));
}finally{await s.zu();ende()}

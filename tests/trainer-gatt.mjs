/* Verbinden eines Trainers, der Fitness Machine und Cycling Power anbietet: Chrome und Android erlauben je Gerät nur eine GATT-Operation zugleich.
   Die Bildschleife darf deshalb noch keine Steuerbefehle schicken, während die Trittfrequenz über Cycling Power angemeldet wird; sonst fehlt sie still.
   Die Nachbildung ist absichtlich langsam, damit die Überschneidung sicher eintritt. Nicht geprüft: ob ein echter Stack genau so reagiert. */
import{pruefe,ende}from'./hilfe.mjs';
import{spiel,warte,ROLLE}from'./trainer-hilfe.mjs';
const s=await spiel([{...ROLLE,charDelay:700,writeDelay:1500}]);
try{
  await s.verbinde('trainer','Test Rolle');await warte(2500);
  const f=await s.p.evaluate(()=>__bt.errors);pruefe('Keine GATT-Operationen gleichzeitig',!f.length,f.join('; '));
  // Kurbeldaten: 1 Umdrehung in 768/1024 s = 80/min; die Fitness Machine meldet selbst keine Trittfrequenz
  await s.sende('Test Rolle',0x2A63,[0x20,0x00,0xC8,0x00,0x0A,0x00,0x00,0x04]);await s.sende('Test Rolle',0x2A63,[0x20,0x00,0xC8,0x00,0x0B,0x00,0x00,0x07]);
  const l=await s.live();pruefe('Trittfrequenz aus Cycling Power kommt an (80/min)',Math.round(l.cad)===80,l.cad);
  pruefe('Danach wird gesteuert',(await s.writes()).some(w=>w.b[0]===0x11));
}finally{await s.zu();ende()}

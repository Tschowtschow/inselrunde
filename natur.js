/* Der Charakter jeder Landschaft: Wald, Boden, Fels und Dunst. Reine Optik, hier steht nichts, was Straßen, Höhen oder Tempo berührt.
   Farben und Baumsorten einer Landschaft stehen wie bisher in LANDS (index.html, welt.js, beruehmt.js), diese Datei sagt, wie daraus ein Ort wird.
   Der Name beginnt absichtlich nicht mit „welt“, sonst müsste nach jeder Änderung das gespeicherte Gelände neu gerechnet werden.

   wald   klumpen   0 gleichmäßig verstreut, 1 nur Haine und Lichtungen
          weite     Durchmesser eines Hains in Metern
          rand      wie gern Haine bis an den Straßenrand reichen, 0 bis 1 (der Mindestabstand zur Straße gilt immer)
          unterholz Büsche, Jungbäume und Farne am Waldrand und unter den Bäumen, 0 bis 1
          wuchs     Unterschied zwischen kleinen und großen Bäumen, 0 bis 1
   boden  erde, kies  Farben für kahle Stellen und für Schotter, flecken 0 bis 1 wie oft sie vorkommen, moos Farbe im Schatten der Wälder
   fels   schicht   0 massig, 1 deutlich geschichtet; band Dicke einer Schicht in Metern; neigung Gefälle der Schichten; hell, dunkel Farben der Schichten (mit rock malgenommen)
          riss      0 glatt, 1 zerklüftet; geroell Schutt und Blöcke unter steilen Hängen, 0 bis 1
   dunst  farbe     Tönung der Luft, staerke 0 bis 1 wie weit sie die Tagesfarbe ersetzt, tiefe um 1: Dichte der Luft in der Mitteldistanz */
self.NATUR=(()=>{
const GRUND={wald:{klumpen:.65,weite:150,rand:.5,unterholz:.4,wuchs:.5},
 boden:{erde:'#8a7350',kies:'#a39a8a',moos:'#5f6f3a',flecken:.3},
 fels:{schicht:.35,band:9,neigung:.12,hell:'#ffffff',dunkel:'#8f8a84',riss:.5,geroell:.4},
 dunst:{farbe:'#c4d4e0',staerke:0,tiefe:1}};
const wiese={wald:{klumpen:.85,weite:110,rand:.4,unterholz:.5},boden:{flecken:.15},fels:{geroell:.1}},
 berg={wald:{klumpen:.75,weite:190,rand:.45,unterholz:.35,wuchs:.7},boden:{erde:'#7f7058',kies:'#a5a099',flecken:.45},fels:{schicht:.55,band:14,neigung:.22,dunkel:'#858a90',riss:.8,geroell:.8}},
 kueste={wald:{klumpen:.7,weite:100,unterholz:.55},boden:{erde:'#c0a474',kies:'#d8cdb4',flecken:.4},fels:{schicht:.6,band:7,geroell:.35}},
 wueste={wald:{klumpen:.5,weite:80,unterholz:.2},boden:{erde:'#b8794c',kies:'#d0a47c',flecken:.6},fels:{schicht:1,band:6,neigung:.03,hell:'#ffd9b0',dunkel:'#a05a40',riss:.6,geroell:.6}},
 wald={wald:{klumpen:.55,weite:220,rand:.85,unterholz:.8,wuchs:.7},boden:{erde:'#6f5a3c',flecken:.35},fels:{geroell:.25}};
const ARTEN={
 blueten:wiese,kreide:wiese,felder:wiese,flachland:wiese,mainland:wiese,'b-flandern':wiese,'b-paris':wiese,'b-surrey':wiese,gruenberge:wiese,teegarten:wiese,
 tann:wald,herbst:wald,gold:wald,dschungel:wald,'b-arenberg':wald,'b-valtellina':wald,'b-karnien':wald,
 riesenwald:[wald,{wald:{weite:260,unterholz:1,wuchs:1},boden:{moos:'#4a6b34',flecken:.4}}],
 pilzwald:[wald,{wald:{weite:140,unterholz:.9,wuchs:.9},boden:{erde:'#5a5068',moos:'#4a6f74',flecken:.45}}],
 hochland:berg,almen:berg,hochalpen:berg,'b-alpe':berg,'b-glockner':berg,'b-stelvio':berg,'b-galibier':berg,'b-pyrenaeen':berg,'b-asturien':berg,'b-wuling':berg,nebelberge:berg,
 'b-dolomiten':[berg,{fels:{schicht:.9,band:18,neigung:.04,hell:'#fff2e2',dunkel:'#b8a08c'}}],
 fjordland:[berg,{fels:{schicht:.3,band:26,riss:1}}],fjord:[berg,{fels:{schicht:.3,band:26,riss:1}}],'b-troll':[berg,{fels:{schicht:.3,band:26,riss:1}}],
 kegelberge:[wald,{wald:{weite:120,rand:.6},fels:{schicht:.25,band:22,riss:.9,geroell:.3,dunkel:'#6f7f68'}}],
 reben:kueste,duenen:kueste,lavendel:kueste,pinien:kueste,kalkkueste:kueste,lagune:kueste,'b-calobra':kueste,'b-riviera':kueste,weissberg:kueste,'b-ventoux':kueste,heide:kueste,
 canyonland:wueste,duenen_:wueste,rot:wueste,'b-teide':wueste,lavaland:wueste,'b-haleakala':wueste,asche:wueste,salzsee:wueste};
const misch=(...l)=>{const o={};for(const g in GRUND)o[g]=Object.assign({},...[GRUND,...l].map(q=>q[g]));return o},fertig={};
/* Der vollständige Eintrag einer Landschaft. Immer dasselbe Objekt, darf also beim Zeichnen oft gefragt werden */
const von=id=>fertig[id]??=misch(...[ARTEN[id]||{}].flat());
return{von,ARTEN,GRUND}})();

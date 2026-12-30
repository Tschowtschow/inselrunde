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
   wasser flach, tief  Farbe des Wassers am Ufer und weit draußen (lineares RGB); wellen, schaum  1 wie am offenen Meer
          landspiegel  0 nur Himmel, 1 die Berge ringsum spiegeln sich kräftig
   dunst  farbe     Tönung der Luft, staerke 0 bis 1 wie weit sie die Tagesfarbe ersetzt, tiefe um 1: Dichte der Luft in der Mitteldistanz */
/* Palettenbuch: die Farbidee jeder Landschaft. Hauptfarbe trägt den Boden (grass), Nebenfarbe die Bäume und den Fels, die Akzentfarbe kommt sparsam: Blüten, einzelne Bäume, kleine Bauten.
   Sonne und Tonwertkurve sättigen die Wiesenfarben deutlich nach. Grüntöne in grass stehen deshalb gedämpft und zum Oliv hin im Code, alles über etwa 45 % Sättigung wirkt im Spiel giftig.
   Herbst, Goldwald        Ocker, Laub       Rost, Honig, Moosgrün      Beerenrot         Nachmittag im Oktober
   Riesenwald              Moosgold          Flaschengrün, Borkenrot    Fliegenpilzrot    Licht fällt durch hohe Kronen
   Pilzwald                Petrol            Violett, Mauve             Leuchttürkis      Dämmerung mitten am Tag
   Tannicht, Moosland      Tannengrün        Farngrün, Birkengold       Fingerhutlila     kühl, feucht, still
   Kegelberge, Teegärten   Jade              Kalkgrau, Teegrün          Kirschrosa, Lack  Tuschbild nach dem Regen
   Fjordküste, Trollpass   Salbei bis See    Granitblau, Birkengold     Schwedenrot       klare, kalte Luft
   Mittelmeerküsten        Strohgold         Pinie, heller Kalk         Mohn, Ginster     Mittagshitze am Meer
   Wiesen, Ländliches      Heugrün           Laubgrün, Feldgold         Mohnrot, Weiß     Sommer auf dem Land
   Alpen und Pässe         Almgrün, Flechte  kühler Fels, Zirbe         Alpenrose, Enzian dünne Luft, weiter Blick
   Heide, Lavendel         Erika, Lavendel   Silbergrün                 Ginstergelb       Abendwärme
   Canyon, Rote Felsen     Ocker             Ziegelrot, Salbei          Türkishimmel      trockene Weite
   Dünen, Salzsee, Vulkane Sand, Salz, Asche Knochenweiß, Basalt        Glutrot, Gelb     karg, wenig, groß */
self.NATUR=(()=>{
const GRUND={wald:{klumpen:.65,weite:150,rand:.5,unterholz:.4,wuchs:.5},
 boden:{erde:'#8a7350',kies:'#a39a8a',moos:'#5f6f3a',flecken:.3},
 fels:{schicht:.35,band:9,neigung:.12,hell:'#ffffff',dunkel:'#8f8a84',riss:.5,geroell:.4},
 dunst:{farbe:'#c4d4e0',staerke:0,tiefe:1},
 wasser:{flach:[.09,.43,.44],tief:[.012,.14,.25],wellen:1,schaum:1,landspiegel:.3}};
const S=(flach,tief,wellen=1,schaum=1,landspiegel=.3)=>({wasser:{flach,tief,wellen,schaum,landspiegel}}),
 azur=S([.09,.49,.50],[.006,.16,.35]),nordsee=S([.14,.31,.31],[.022,.10,.16],1.3,1.2,.15),fjordw=S([.028,.19,.185],[.003,.052,.068],.65,.6,.9),jade=S([.10,.33,.23],[.014,.11,.095],.6,.5,.75),lava=S([.05,.19,.23],[.006,.05,.095],1.1,.9,.5);
const luft=(farbe,staerke,tiefe=1)=>({dunst:{farbe,staerke,tiefe}}),W=wald=>({wald}),B=boden=>({boden}),F=fels=>({fels});
/* Gemeinsame Grundtypen, darunter überschreibt jede Landschaft nur, was sie anders macht */
const wiese={wald:{klumpen:.88,weite:110,rand:.35,unterholz:.5,wuchs:.45},boden:{erde:'#8f7a52',moos:'#6b7a42',flecken:.15},fels:{geroell:.1},...luft('#ece4c0',.25)},
 berg={...S([.08,.36,.43],[.008,.10,.20],.85,.8,.5),wald:{klumpen:.78,weite:180,rand:.45,unterholz:.4,wuchs:.75},boden:{erde:'#7f7058',kies:'#a5a099',moos:'#66724a',flecken:.45},fels:{schicht:.55,band:14,neigung:.22,dunkel:'#858a90',riss:.8,geroell:.8},...luft('#b4cdec',.32,.82)},
 kueste={wald:{klumpen:.72,weite:100,rand:.45,unterholz:.55,wuchs:.5},boden:{erde:'#c0a474',kies:'#d8cdb4',moos:'#868a50',flecken:.4},fels:{schicht:.6,band:7,geroell:.35,dunkel:'#a89c84'},...luft('#efdcbc',.3)},
 wueste={...S([.13,.46,.42],[.01,.17,.24],.9,.9,.2),wald:{klumpen:.5,weite:70,rand:.3,unterholz:.2,wuchs:.4},boden:{erde:'#b8794c',kies:'#d0a47c',moos:'#9a8a50',flecken:.6},fels:{schicht:1,band:6,neigung:.03,hell:'#ffd9b0',dunkel:'#a05a40',riss:.6,geroell:.6},...luft('#f2c898',.45,1.1)},
wald={...S([.07,.29,.27],[.008,.082,.105],.8,.7,.6),wald:{klumpen:.5,weite:210,rand:.85,unterholz:.8,wuchs:.7},boden:{erde:'#6f5a3c',moos:'#5a6a3a',flecken:.35},fels:{geroell:.25},...luft('#bcd4bc',.3,1.2)};
const fjell=[berg,{fels:{schicht:.3,band:26,riss:1,dunkel:'#76828e'},boden:{kies:'#8f969c',moos:'#56704e'}}],hoch=[berg,W({klumpen:.9,weite:90,rand:.4,unterholz:.6,wuchs:.35}),B({flecken:.6})]; // hoch: über der Baumgrenze, nur noch Nester von Krummholz
const ARTEN={
 /* Hauptinsel und Feuerinsel */
 reben:[kueste,W({klumpen:.75,weite:90}),B({erde:'#b08a5a',flecken:.35}),luft('#f2d8a8',.35,1.05),azur],
 blueten:[wiese,W({klumpen:.8,weite:80,rand:.6,unterholz:.6}),luft('#f2d8dc',.32,1.05)],
 heide:[kueste,W({klumpen:.7,weite:60,rand:.8,unterholz:.9,wuchs:.7}),B({erde:'#a08468',kies:'#cfc2b0',moos:'#7a7450',flecken:.35}),luft('#dcc4dc',.36,1.15)],
 tann:[wald,W({klumpen:.45,weite:240,unterholz:.6,wuchs:.65}),B({erde:'#5f5038',moos:'#4f6238',flecken:.3}),luft('#a8ccbc',.34,1.3)],
 herbst:[wald,W({klumpen:.6,weite:170,rand:.8,unterholz:.75}),B({erde:'#7a5836',moos:'#7a7038',flecken:.4}),luft('#f2cc94',.5,1.2),S([.09,.28,.23],[.012,.078,.095],.8,.7,.65)],
 hochland:[berg,W({weite:120,unterholz:.6}),luft('#c4d0e0',.3,.9)],
 dschungel:[wald,W({klumpen:.35,weite:260,rand:.9,unterholz:1,wuchs:.85}),B({erde:'#6a4a34',moos:'#4a6a34',flecken:.25}),F({riss:.8,dunkel:'#6a7a5a'}),luft('#bcdcac',.45,1.6),jade],
 asche:[wueste,W({klumpen:.8,weite:60}),B({erde:'#3a322e',kies:'#5a504a',moos:'#5a5a3c',flecken:.5}),F({schicht:.4,band:5,hell:'#d8c8bc',dunkel:'#5a4a46',riss:1,geroell:.9}),luft('#c4a498',.45,1.35),lava],
 /* Nordland */
 duenen:[kueste,W({klumpen:.8,weite:70,wuchs:.35}),B({erde:'#d8bf8a',kies:'#e6dcc4',flecken:.55}),luft('#dce0d4',.3,1.1),nordsee],
 felder:[wiese,W({klumpen:.92,weite:70,rand:.3}),B({erde:'#8a6a44'}),luft('#f0e0b0',.3,1.05)],
 fjord:[...fjell,W({klumpen:.55,weite:200,rand:.7,unterholz:.8,wuchs:.6}),B({erde:'#6a5c44',moos:'#4f6a4a',flecken:.35}),F({geroell:.5}),luft('#b0d2d0',.38,1.2),fjordw],
 gold:[wald,W({klumpen:.6,weite:150,rand:.8,unterholz:.65}),B({erde:'#8a6a3e',moos:'#8a8040',flecken:.35}),luft('#f6dc9c',.48,1.15),S([.09,.28,.23],[.012,.078,.095],.8,.7,.65)],
 rot:[wueste,F({band:8,geroell:.7}),luft('#f2c4a0',.4)],
 tundra:[berg,W({klumpen:.7,weite:50,rand:.8,unterholz:.9,wuchs:.3}),B({erde:'#7a604a',kies:'#aaa8a4',moos:'#7a7a4a',flecken:.6}),F({geroell:.5}),luft('#ccd8e8',.32,.95),S([.09,.23,.29],[.01,.065,.125],1.2,1,.35)],
 almen:[berg,W({klumpen:.85,weite:130}),B({flecken:.3}),luft('#b8d0ec',.3,.85)],
 lavendel:[kueste,W({klumpen:.8,weite:70}),luft('#d4c4ec',.42,1.1),azur],
 pinien:[kueste,W({klumpen:.6,weite:150,rand:.75,unterholz:.6}),B({erde:'#b08a58',flecken:.45}),luft('#f0dcb4',.34,1.05),azur],
 /* Weite Welt */
 lagune:[kueste,B({erde:'#e2cf9c',kies:'#f2e8d0'}),luft('#b4e4e8',.36,.9),S([.09,.55,.48],[.004,.18,.33],.85,1,.1)],
 fjordland:[...fjell,W({klumpen:.75,weite:140,rand:.6,unterholz:.55}),luft('#9cc2ec',.5,.95),fjordw],
 eis:[berg,W({klumpen:.85,weite:60,unterholz:.15}),B({erde:'#9aa4a8',kies:'#c4ccd0',moos:'#8a9a90',flecken:.25}),F({schicht:.7,band:8,hell:'#f0faff',dunkel:'#7ea4c4'}),luft('#c8e2f8',.4,.95),S([.11,.30,.41],[.008,.08,.19],.85,.8,.45)],
 riesenwald:[wald,W({klumpen:.42,weite:260,rand:.9,unterholz:1,wuchs:1}),B({erde:'#6a4e34',moos:'#56702e',flecken:.45}),F({dunkel:'#66764c',geroell:.35}),luft('#e2dc88',.52,1.45)],
 pilzwald:[wald,W({klumpen:.45,weite:130,rand:.95,unterholz:1,wuchs:1}),B({erde:'#54486a',kies:'#8a82a0',moos:'#3f6a74',flecken:.45}),F({hell:'#e8dcff',dunkel:'#665a86',geroell:.3}),luft('#b49ce6',.52,1.75),S([.09,.24,.36],[.022,.045,.14],.6,.5,.7)],
 teegarten:[wiese,W({klumpen:.8,weite:80,rand:.5,unterholz:.6}),B({erde:'#9a6a44',moos:'#5a7440',flecken:.25}),luft('#d0e4b8',.38,1.35),jade],
 kegelberge:[wald,W({klumpen:.7,weite:120,rand:.6,unterholz:.65,wuchs:.6}),B({erde:'#8f7a50',kies:'#b8b4a0',moos:'#66804a',flecken:.25}),F({schicht:.25,band:22,riss:.9,geroell:.3,dunkel:'#6f7f68'}),luft('#c0e2cc',.42,1.4),jade],
 canyonland:[wueste,luft('#f2ba84',.52,1.1)],
 duenen_:[wueste,B({erde:'#d8a868',kies:'#e8c890',flecken:.3}),F({band:4}),luft('#f6d8a0',.52,1.2)],
 mainland:[wiese,luft('#ece4c0',0),S([.11,.18,.11],[.026,.07,.052],.45,.15,.85)], // Frankfurt behält seine Luft
 hochalpen:berg,
 gruenberge:[wiese,W({weite:150,rand:.5,unterholz:.65,wuchs:.6}),F({schicht:.4,riss:.7,geroell:.45}),luft('#d0e0c8',.3,1.05)],
 kalkkueste:[kueste,F({hell:'#fffaf0',dunkel:'#c8b898'}),azur],
 flachland:[wiese,W({klumpen:.95,weite:80}),luft('#f0e4bc',.28,1.05)],
 kreide:[wiese,W({klumpen:.86,weite:130,rand:.55,unterholz:.7}),B({erde:'#b4a47c',kies:'#f0e8d8',moos:'#6a7a42',flecken:.22}),F({schicht:.7,band:5,dunkel:'#d8d0bc'})],
 weissberg:[kueste,luft('#e8d4e0',.35),azur],
 lavaland:[wueste,B({erde:'#6a4a3c',kies:'#7a6458',flecken:.6}),F({schicht:.4,hell:'#e8c8b4',dunkel:'#6a4a40',riss:1,geroell:.9}),luft('#e8bca0',.42,1.15),lava],
 nebelberge:[berg,W({klumpen:.6,weite:170,rand:.7,unterholz:.75}),F({dunkel:'#7a8874'}),luft('#d4e0d8',.5,1.8),S([.09,.24,.25],[.012,.07,.085],.6,.6,.8)],
 salzsee:[wueste,W({klumpen:.9}),B({erde:'#d8c8b8',kies:'#f0e8e0',flecken:.35}),luft('#fae6dc',.45,1.05),S([.32,.53,.50],[.11,.29,.32],.5,.5,.7)],
 /* Berühmte Strecken */
 'b-troll':[...fjell,W({klumpen:.8,weite:110}),luft('#a4bee0',.45,1.05),fjordw],
 'b-alpe':berg,'b-glockner':[berg,F({dunkel:'#7a848e'})],'b-stelvio':[...hoch,F({geroell:1}),luft('#bccce4',.32,.85)],'b-galibier':[...hoch,B({erde:'#8a7858',flecken:.75}),F({geroell:1}),luft('#d0d0d8',.32,.9)],
 'b-pyrenaeen':[berg,W({klumpen:.85,weite:130}),luft('#c8dce0',.32,.95)],'b-asturien':[berg,W({weite:140,rand:.6,unterholz:.65}),F({hell:'#fffaf0',dunkel:'#b0aca0'}),luft('#c4dcd0',.36,1.15)],
 'b-wuling':[berg,W({klumpen:.75,unterholz:.7}),luft('#d4dce0',.42,1.35)],
 'b-dolomiten':[berg,F({schicht:.9,band:18,neigung:.04,hell:'#fff2e2',dunkel:'#b8a08c'}),luft('#f0d4d0',.34,.88)],
 'b-valtellina':[wald,luft('#b8d0b8',.34,1.25)],'b-karnien':[wald,W({klumpen:.4}),luft('#b0ccc0',.36,1.3)],'b-arenberg':[wald,W({klumpen:.3,unterholz:.9}),luft('#d4d8a8',.42,1.4)],
 'b-calobra':[kueste,W({klumpen:.75,unterholz:.4}),B({flecken:.6}),F({riss:.9,geroell:.7,hell:'#fffaf0',dunkel:'#b8ac98'}),luft('#e4dcd0',.3,.95),azur],
 'b-riviera':[kueste,luft('#f4dcc4',.36)],'b-ventoux':[kueste,...hoch.slice(1),B({erde:'#d8ccb4',kies:'#f0e8d8',flecken:.7}),F({geroell:1,schicht:.4}),luft('#e0dce8',.32,.85),azur],
 'b-haleakala':[wueste,F({schicht:.5,dunkel:'#6a4438',geroell:.9}),luft('#e8c0b0',.42,.95)],'b-teide':[wueste,F({schicht:.6,geroell:.8}),luft('#f2cca0',.42,.95)],
 'b-flandern':[wiese,W({klumpen:.94}),luft('#dce0d0',.3,1.2)],'b-paris':wiese,'b-surrey':[wiese,W({klumpen:.7,weite:160,rand:.75,unterholz:.75,wuchs:.65}),luft('#d8e0c0',.3,1.15)]};
const misch=(...l)=>{const o={};for(const g in GRUND)o[g]=Object.assign({},...[GRUND,...l].map(q=>q[g]));return o},fertig={};
/* Der vollständige Eintrag einer Landschaft. Immer dasselbe Objekt, darf also beim Zeichnen oft gefragt werden */
const von=id=>fertig[id]??=misch(...[ARTEN[id]||{}].flat());
return{von,ARTEN,GRUND}})();

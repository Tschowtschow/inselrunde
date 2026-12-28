/* Trainings: über 200 fertige Einheiten und das Fenster, in dem man sie aussucht.

   Jede Zeile unten ist eine Einheit: Kennung | Name | Beschreibung | Ablauf.
   Der Ablauf besteht aus Abschnitten Dauer@Prozent der FTP: 10@90 sind 10 Minuten bei 90 %, 30s@120 sind 30 Sekunden bei 120 %,
   8@45-75 steigt gleichmäßig an, 20@frei hat keine Vorgabe. 4(8@100 4@50) wiederholt den Inhalt der Klammer viermal, auch verschachtelt.
   22x1@50+6 sind 22 Stufen zu je 1 Minute ab 50 %, jede 6 % höher. W, w, V, C und c sind fertiges Ein- und Ausfahren, siehe BLOCKS.
   Die Kennung steht in gespeicherten Fahrten und Favoriten. Sie darf sich nie ändern, der Name schon.
   Dauer, Belastung und Härte werden aus dem Ablauf berechnet und stehen deshalb nirgends von Hand. */
(()=>{
const BLOCKS={W:'8@45-75 2@55',w:'5@45-70',V:'8@45-75 3(30s@105 30s@50) 2@50',C:'5@55-40',c:'3@50-40'};
const GOALS=[
['start','Einstieg','Für die ersten Wochen und nach einer Pause',`
e-erste|Die erste Einheit|Ankommen und ein Gefühl für die Wattzahlen bekommen|4@40-55 3(3@60 2@50) 3@50-40
e-zwanzig|Zwanzig ruhige Minuten|Kurz und gleichmäßig, für jeden Tag machbar|4@42-58 13@60 3@50-40
e-stufen|Kleine Stufen|Alle drei Minuten ein bisschen mehr, dann wieder zurück|4@42-55 3@58 3@64 3@70 3@76 3@70 3@64 3@58 3@50-40
e-minuten|Zügige Minuten|Sechsmal eine Minute flott, dazwischen viel Ruhe|w 6(1@88 2@52) c
e-zwei|Zwei und zwei|Zwei Minuten zügig, zwei Minuten locker|w 6(2@80 2@52) c
e-drei|Dreimal fünf|Die ersten längeren Abschnitte|w 3(5@78 3@52) c
e-huegel|Kleine Hügel|Fünf sanfte Anstiege und Abfahrten|w 5(2@70-85 2@50) c
e-halb|Halbe Stunde am Stück|Durchfahren, ohne außer Atem zu kommen|w 24@64 c
e-antritt|Erste Antritte|Kurz beschleunigen, lange ausrollen|w 8(10s@120 110s@55) c
e-leiter|Leiter 1-2-3-4|Jeder Abschnitt eine Minute länger|w 1@84 1@52 2@82 2@52 3@80 3@52 4@78 4@52 c
e-tempo|Der erste Tempoblock|Acht Minuten zügig, einmal wiederholen|W 2(8@80 4@52) C
e-vierzig|Vierzig Minuten Ausdauer|Der Schritt zur längeren Fahrt|w 2(14@65 3@55) c
e-misch|Von allem etwas|Ausdauer, Tempo und zwei kurze Antritte|w 8@65 5@80 3@52 2(15s@125 105s@55) 5@68 c
e-stunde|Die erste ganze Stunde|Ruhige Blöcke, damit die Stunde gut geht|w 4(10@64 2@52) 4@50-40`],
['erholung','Erholung','Locker bleiben, damit die Beine frisch werden',`
locker|Locker rollen|Zum Erholen nach harten Tagen|5@40-50 20@52 5@50-40
r-zwanzig|Kurz ausschütteln|Zwanzig Minuten ohne jeden Druck|4@38-48 12@50 4@48-38
r-dreiviertel|Lange Erholung|45 Minuten bewusst langsam|6@40-52 33@54 6@50-38
r-wellen|Sanfte Wellen|Leicht auf und ab, damit es nicht langweilig wird|5@40-50 5(3@50 2@57) 5@50-38
r-wach|Beine wecken|Locker mit sechs ganz kurzen Beschleunigungen|6@40-52 6(8s@110 172s@52) 5@50-40
r-vortag|Am Tag vor dem Rennen|Wenig fahren, kurz wach machen, fertig|8@45-60 3(1@90 2@52) 2(15s@130 165s@52) 5@50-40
r-danach|Am Tag nach dem Rennen|Ganz ruhig anfangen und nie schwer werden|10@36-46 20@48 5@46-36
r-treppe|Treppe abwärts|Beginnt ruhig und wird immer leichter|4@42-58 6@58 6@55 6@52 6@48 4@45-38
r-stunde|Eine Stunde Kopf frei|Rollen, Musik an, nichts wollen|8@40-54 44@55 8@52-40
r-feierabend|Feierabendrunde|Für Tage, an denen der Kopf müde ist|5@40-52 10@55 1@65 10@55 1@65 5@50 3@48-38
r-mittag|Pause am Mittag|Fünfzehn Minuten Bewegung zwischendurch|3@40-50 9@53 3@48-38`],
['grundlage','Grundlage','Ruhige Ausdauer, die Basis für alles andere',`
grund45|Grundlage kurz|Ruhig, Reden geht noch|7@45-65 33@66 5@60-45
grund75|Grundlage lang|Ruhige Ausdauer mit kleinen Wellen|10@45-65 4(10@65 4@74) 9@60-42
antritte|Grundlage mit Antritten|Ruhig, dazu acht kurze Antritte|10@45-65 8(15s@140 225s@62) 5@55-40
g-dreissig|Grundlage in 30 Minuten|Für volle Tage, trotzdem sinnvoll|w 22@68 c
g-stunde|Grundlage eine Stunde|Gleichmäßig durchfahren|w 50@67 C
g-neunzig|Grundlage 90 Minuten|Die klassische Ausdauerfahrt|10@45-65 72@66 8@58-42
g-zwei|Zwei Stunden Ausdauer|Lang und gleichmäßig, Essen nicht vergessen|10@45-64 3(30@65 4@55) 8@58-42
g-zweieinhalb|Zweieinhalb Stunden Ausdauer|Für das Wochenende bei schlechtem Wetter|12@45-62 4(28@64 4@54) 10@57-42
g-drei|Drei Stunden Ausdauer|Die längste Fahrt der Liste, bewusst ruhig|12@45-60 5(28@62 4@52) 8@56-42
g-steigend|Immer ein bisschen mehr|Vier Blöcke, jeder etwas zügiger|w 12@60 12@64 12@68 12@72 C
g-fallend|Zügig los, ruhig heim|Vier Blöcke, jeder etwas leichter|W 12@74 12@70 12@66 12@62 C
g-berge|Drei lange Wellen|Je zehn Minuten langsam steigern|w 3(10@62-76 5@60) C
g-schluss|Grundlage mit flottem Ende|Ruhig fahren und die letzte Viertelstunde anziehen|w 45@65 15@80 C
g-anfang|Tempo zuerst, dann Ausdauer|Zehn zügige Minuten, danach mit müderen Beinen ruhig weiter|W 10@84 45@65 C
g-sprints|Ausdauer mit sechs Sprints|Alle acht Minuten voll antreten|w 6(12s@170 468s@65) C
g-minute|Jede fünfte Minute|Vier Minuten ruhig, eine Minute zügig|w 10(4@64 1@85) C
g-wellen|Sanfte Dünung|Dauernd leicht wechselnde Vorgabe|w 8(3@62 3@72) C
g-oben|Obere Grundlage 3 × 15|An der Grenze zum Tempo|W 3(15@74 3@58) C
g-obenlang|Obere Grundlage 2 × 30|Zwei lange Blöcke, bei denen du dranbleiben musst|W 2(30@73 5@55) C
g-pyramide|Ausdauerpyramide|Rauf und wieder runter in ruhigen Stufen|w 8@60 8@66 8@72 8@76 8@72 8@66 8@60 C
g-zwanzig|Dreimal zwanzig|Drei ruhige Blöcke mit kurzen Pausen|w 3(20@68 3@52) C
g-schwelle|Ausdauer mit Schwellenminuten|Lange ruhig, dreimal vier Minuten an die Schwelle|W 3(16@65 4@97) 10@62 C
g-leicht|Ganz leichte Stunde|Am unteren Rand der Grundlage|6@42-58 48@60 6@55-42
g-kaffee|Bis zum Café und zurück|Hinweg, Pause zum Trinken, Rückweg|w 25@68 5@45 25@70 C
g-vier|Zwei Tempoeinlagen|Lange ruhig, zweimal zehn Minuten zügig|w 20@65 10@82 20@65 10@82 18@65 C`],
['tempo','Tempo','Zügig fahren, aber gut auszuhalten',`
tempo|Tempo 2 × 15|Zügig, aber gut auszuhalten|W 2(15@80 5@55) C
t-kurz|Tempo in 30 Minuten|Ein Block, wenig Zeit|w 20@82 2@55 c
t-zehn|Tempo 3 × 10|Guter Einstieg in zügiges Fahren|W 3(10@80 4@55) C
t-zwanzig|Tempo 2 × 20|Zwei lange, gleichmäßige Blöcke|W 2(20@80 5@55) C
t-dreimal|Tempo 3 × 15|45 Minuten Tempo, gut verteilt|W 3(15@81 5@55) C
t-dreissig|Tempo 1 × 30|Eine halbe Stunde ohne Pause|W 30@80 C
t-vierzig|Tempo 1 × 45|Lang am Stück, ruhig bleiben|W 45@78 C
t-stunde|Eine Stunde Tempo|Nur mit guter Grundlage|W 60@77 C
t-lang|Tempo 3 × 25|Für lange Tage auf dem Rad|W 3(25@78 5@55) C
t-steigend|Tempo aufwärts|Jeder Block beginnt ruhig und endet zügig|W 3(12@74-88 4@55) C
t-welle|Tempowellen|Alle zwei Minuten zwischen 75 und 87 Prozent|W 2(5(2@75 2@87) 5@55) C
t-antritt|Tempo mit Antritten|Alle vier Minuten kurz aus dem Sattel|W 2(4(230s@80 10s@140) 5@55) C
t-minuten|Tempo mit harten Minuten|Jede fünfte Minute an die Schwelle|W 2(4(4@80 1@100) 5@55) C
t-block|Fünfmal acht|Kurze Pausen, viele Blöcke|W 5(8@83 2@55) C
t-treppe|Tempotreppe|Drei Stufen, zweimal hoch|W 2(6@76 6@82 6@88 5@55) C
t-abwaerts|Tempo abwärts|Schwer beginnen, leichter werden|W 2(6@89 6@83 6@77 5@55) C
t-ausdauer|Tempo in der Ausdauer|Zwei Tempoblöcke in einer langen ruhigen Fahrt|w 15@66 20@80 15@64 20@80 12@62 C
t-ruhe|Tempo mit aktiver Pause|Die Pausen bleiben zügig, das macht es zäh|W 4(8@84 4@68) C
t-gegenwind|Gegen den Wind|Lange Führung, kurz im Windschatten|W 6(5@85 2@62) C
t-dreiklang|Dreiklang|Tempo, obere Grundlage, Tempo ohne Pause|W 12@83 12@72 12@83 C
t-sprintende|Tempo mit Schlusssprint|Jeder Block endet mit 15 Sekunden Vollgas|W 3(9@82 15s@170 285s@52) C`],
['sweet','Sweet Spot','Knapp unter der Schwelle, viel Wirkung in wenig Zeit',`
sweet|Sweet Spot 3 × 10|Knapp unter der Schwelle|W 3(10@90 4@55) C
s-kurz|Sweet Spot 2 × 8|Passt in eine halbe Stunde|w 2(8@90 3@55) c
s-fuenfzehn|Sweet Spot 1 × 15|Ein Block für die Mittagspause|w 15@90 5@55-40
s-sechs|Sweet Spot 4 × 6|Kurze Blöcke zum Herantasten|W 4(6@90 3@55) C
s-acht|Sweet Spot 4 × 8|32 Minuten, sauber aufgeteilt|W 4(8@90 3@55) C
s-zwoelf|Sweet Spot 3 × 12|Der nächste Schritt nach 3 × 10|W 3(12@90 4@55) C
s-vierzehn|Sweet Spot 4 × 10|Vierzig Minuten Arbeit in einer guten Stunde|W 4(10@90 3@55) C
s-drei15|Sweet Spot 3 × 15|Für alle, denen 3 × 12 leicht fällt|W 3(15@90 5@55) C
s-zwei20|Sweet Spot 2 × 20|Der Klassiker für mehr Ausdauer am Berg|W 2(20@89 5@55) C
s-zwei25|Sweet Spot 2 × 25|Lange Blöcke, ruhiger Kopf|W 2(25@88 6@55) C
s-drei20|Sweet Spot 3 × 20|Eine ganze Stunde Sweet Spot|W 3(20@88 5@55) C
s-dreissig|Sweet Spot 1 × 30|Dreißig Minuten durchhalten|W 30@89 C
s-vierzig|Sweet Spot 1 × 40|Ohne Pause, nur gut erholt|W 40@88 C
s-unterueber|Rund um den Sweet Spot|Wechsel zwischen 85 und 95 Prozent|W 3(4(2@85 1@95) 4@55) C
s-antritt|Sweet Spot mit Spitzen|Alle drei Minuten zehn Sekunden hart antreten|W 3(4(170s@88 10s@150) 4@55) C
s-steigend|Sweet Spot aufwärts|Jeder Block wächst von 84 auf 96 Prozent|W 3(10@84-96 4@55) C
s-leiter|Sweet Spot 6-9-12-9|Blöcke wachsen und werden wieder kürzer|W 6@92 3@55 9@90 3@55 12@88 4@55 9@90 3@55 C
s-abnehmend|Sweet Spot 15-12-9-6|Der schwerste Block zuerst|W 15@88 4@55 12@90 4@55 9@92 3@55 6@94 C
s-schnell|Sweet Spot 8 × 4|Viele kurze Blöcke mit Minutenpausen|W 8(4@93 1@55) C
s-start|Harter Start|Jeder Block beginnt mit 30 Sekunden über der Schwelle|W 3(30s@125 570s@88 4@55) C
s-ausdauer|Sweet Spot in langer Fahrt|Drei Blöcke, dazwischen ruhige Ausdauer|w 10@65 3(12@89 12@65) C
s-spaet|Sweet Spot mit müden Beinen|Erst eine Stunde ruhig, dann zwei Blöcke|w 60@66 2(12@90 4@55) C
s-pausen|Sweet Spot ohne echte Pause|Zwischen den Blöcken nur auf Grundlage zurück|W 4(8@91 3@70) C`],
['schwelle','Schwelle','Deine Stundenleistung anheben',`
schwelle|Schwelle 4 × 8|Hart, genau an der Schwelle|W 4(8@100 4@50) C
wechsel|Schwelle im Wechsel 3 × 9|Abwechselnd knapp unter und über der Schwelle|W 3(3(2@95 1@105) 5@50) C
l-kurz|Schwelle 3 × 5|Harte Arbeit in einer guten halben Stunde|w 3(5@100 3@50) c
l-fuenf|Schwelle 5 × 5|Kurze Blöcke, die gut zu schaffen sind|W 5(5@100 3@50) C
l-sechs|Schwelle 4 × 6|Der Einstieg ins Schwellentraining|W 4(6@98 4@50) C
l-zehn|Schwelle 3 × 10|Dreißig Minuten an der Schwelle|W 3(10@99 5@50) C
l-zwoelf|Schwelle 3 × 12|Mehr Zeit an der Grenze|W 3(12@98 6@50) C
l-fuenfzehn|Schwelle 2 × 15|Zwei Blöcke, die Geduld brauchen|W 2(15@98 7@50) C
l-zwanzig|Schwelle 2 × 20|Der große Klassiker|W 2(20@96 8@50) C
l-dreissig|Schwelle 1 × 30|Wie ein langes Zeitfahren|V 30@96 C
l-acht3|Schwelle 8 × 3|Kurze Stücke, kurze Pausen|W 8(3@102 1@50) C
l-zehn2|Schwelle 12 × 2|Zwei Minuten an, 30 Sekunden aus|W 12(2@103 30s@50) C
l-minuten|Eine Minute an, eine halbe aus|Zwei Serien mit je zwölf Wiederholungen|W 2(12(1@106 30s@55) 5@50) C
l-unter|Knapp darunter 3 × 13|Vier Prozent unter der Schwelle, dafür länger|W 3(13@96 4@50) C
l-ueber|Knapp darüber 5 × 4|Etwas mehr als die Schwelle, kurze Blöcke|V 5(4@105 4@50) C
l-wechsel2|Wechsel 4 × 6|Eine Minute drüber, eine Minute drunter|W 4(3(1@92 1@108) 4@50) C
l-wechsel3|Wechsel 2 × 16|Lange Blöcke mit vier Spitzen|W 2(4(3@93 1@107) 7@50) C
l-welle|Wellen an der Schwelle|Alle 30 Sekunden zwischen 90 und 110 Prozent|W 3(8(30s@110 30s@90) 5@50) C
l-spitzen|Schwelle mit Antritten|Jede dritte Minute zehn Sekunden attackieren|W 3(3(170s@96 10s@160) 5@50) C
l-pyramide|Schwelle 4-8-12-8-4|Zur Mitte hin länger, am Ende wieder kurz|W 4@103 2@50 8@99 4@50 12@96 5@50 8@99 4@50 4@103 C
l-abstieg|Schwelle 12-9-6-3|Immer kürzer, immer härter|W 12@96 5@50 9@99 4@50 6@102 3@50 3@108 C
l-steigend|In die Schwelle hinein|Jeder Block steigt von 88 auf 106 Prozent|W 3(9@88-106 5@50) C
l-start|Schnell angehen|Eine harte Minute, dann an der Schwelle bleiben|V 4(1@115 5@97 4@50) C
l-schluss|Hart ins Ziel|An der Schwelle fahren, die letzte Minute voll|V 4(5@97 1@115 4@50) C
l-spaet|Schwelle mit müden Beinen|Nach 45 ruhigen Minuten dreimal acht|w 45@67 3(8@98 4@52) C
l-doppel|Sweet Spot trifft Schwelle|Erst zwei ruhigere, dann zwei harte Blöcke|W 2(9@90 3@55) 2(7@101 4@50) C`],
['vo2','VO₂max','Mehr Sauerstoff: Abschnitte von zwei bis fünf Minuten',`
vo2|VO₂max 5 × 3|Sehr hart, mit langen Pausen|W 3@50 5(3@113 3@50) C
dreissig|30/30 zweimal zehn|30 Sekunden hart, 30 Sekunden locker|W 10(30s@120 30s@50) 5@50 10(30s@120 30s@50) C
v-kurz|VO₂max 4 × 2|Kurz und wirksam, in einer halben Stunde|w 1@90 2@50 4(2@115 2@50) c
v-sechs2|VO₂max 6 × 2|Der Einstieg in harte Intervalle|V 6(2@115 2@50) C
v-acht2|VO₂max 8 × 2|Mehr Wiederholungen, gleiche Härte|V 8(2@114 2@50) C
v-vier3|VO₂max 4 × 3|Vier saubere Wiederholungen|V 4(3@114 3@50) C
v-sechs3|VO₂max 6 × 3|Achtzehn harte Minuten|V 6(3@111 3@50) C
v-vier4|VO₂max 4 × 4|Vier Minuten hart, drei Minuten Pause|V 4(4@109 3@50) C
v-fuenf4|VO₂max 5 × 4|Zwanzig Minuten über der Schwelle|V 5(4@108 4@50) C
v-drei5|VO₂max 3 × 5|Lange Intervalle, lange Pausen|V 3(5@108 5@50) C
v-vier5|VO₂max 4 × 5|Einer der härtesten Klassiker|V 4(5@107 5@50) C
v-drei6|VO₂max 3 × 6|Knapp über der Schwelle, dafür lang|V 3(6@106 5@50) C
v-minuten|VO₂max 10 × 1|Eine Minute an, eine Minute aus|V 10(1@118 1@50) C
v-minuten2|Zwei Serien mit Minuten|Zweimal sieben Minuten, dazwischen Erholung|V 2(7(1@119 1@50) 5@50) C
v-3015|30/15 dreimal acht|Kurze Pausen, der Puls bleibt oben|V 3(8(30s@116 15s@50) 4@50) C
v-3015lang|30/15 dreimal dreizehn|Die lange Fassung für gute Tage|V 3(13(30s@111 15s@50) 4@50) C
v-4020|40/20 dreimal sechs|40 Sekunden hart, 20 Sekunden Luft holen|V 3(6(40s@117 20s@50) 5@50) C
v-3030kurz|30/30 einmal zwölf|Eine Serie für wenig Zeit|w 2@55 12(30s@120 30s@50) c
v-3030lang|30/30 dreimal acht|Drei Serien mit guter Erholung|V 3(8(30s@122 30s@50) 5@50) C
v-pyramide|VO₂max 2-3-4-3-2|Bis zur Mitte länger, dann wieder kürzer|V 2@116 2@50 3@112 3@50 4@108 4@50 3@112 3@50 2@116 C
v-leiter|VO₂max 4-3-2-1|Je kürzer, desto härter|V 4@109 4@50 3@113 3@50 2@118 2@50 1@128 3@50 C
v-start|Schneller Start 5 × 3|30 Sekunden sehr hart, dann zweieinhalb Minuten halten|V 5(30s@135 150s@107 3@50) C
v-steigend|Ansteigende Intervalle|Drei Minuten von 100 auf 125 Prozent|V 5(3@100-125 3@50) C
v-tempo|Erst hart, dann Tempo|Nach vier Intervallen noch ein Tempoblock|V 4(3@112 3@50) 12@80 C
v-ausdauer|VO₂max in der Ausdauer|Fünf harte Intervalle in einer langen ruhigen Fahrt|W 5(3@111 9@64) C
v-zwei3|VO₂max 2 × 3 × 3|Zwei Blöcke, dazwischen zehn ruhige Minuten|V 3(3@113 2@50) 8@55 3(3@113 2@50) C`],
['hart','Kurz und hart','Unter zwei Minuten, weit über der Schwelle',`
tabata|Tabata 2 × 8|Wenig Zeit, volle Anstrengung|W 8(20s@150 10s@45) 6@50 8(20s@150 10s@45) C
pyramide|Pyramide 1-2-3-2-1|Harte Abschnitte, erst länger, dann kürzer|W 1@120 1@50 2@112 2@50 3@106 3@50 2@112 2@50 1@120 1@50 C
h-tabata1|Tabata 1 × 8|Vier Minuten, die lang werden|w 1@90 3@50 8(20s@150 10s@45) 3@50 c
h-minute4|Vier volle Minuten|Je eine Minute sehr hart, vier Minuten Pause|V 4(1@145 4@45) C
h-minute6|Sechs harte Minuten|Etwas weniger hart, kürzere Pausen|V 6(1@135 3@48) C
h-minute8|Acht harte Minuten|Der Umfang macht es schwer|V 8(1@128 3@50) C
h-dreissig6|Sechsmal 30 Sekunden|Fast alles geben, lange erholen|V 6(30s@175 270s@45) C
h-dreissig10|Zehnmal 30 Sekunden|Viele Wiederholungen, mittlere Pausen|V 10(30s@150 90s@48) C
h-vierzig|Achtmal 40 Sekunden|Hart antreten und oben bleiben|V 8(40s@145 140s@48) C
h-neunzig|Fünfmal 90 Sekunden|Lang genug, dass es brennt|V 5(90s@128 270s@48) C
h-fuenf90|Neunzig-Sechzig-Dreißig|Drei Runden, jede Wiederholung kürzer und härter|V 3(90s@120 2@48 1@132 2@48 30s@155 4@48) C
h-leiter|Leiter 15 bis 60 Sekunden|Zweimal hinauf, jede Stufe länger|V 2(15s@190 1@48 30s@160 90s@48 45s@140 2@48 1@128 5@48) C
h-doppel|Doppelschläge|Zweimal kurz hintereinander, dann Pause|V 6(30s@150 30s@50 30s@150 210s@48) C
h-kurz|Hart in 25 Minuten|Fünfmal 45 Sekunden für volle Tage|w 1@95 2@50 5(45s@138 105s@48) c
h-abbau|Eine Minute, dann Schwelle|Hart beginnen und mit schweren Beinen weiterfahren|V 4(1@135 3@92 5@48) C
h-fuenfzehn|15/15 zweimal zwölf|Ganz kurze Wechsel, hoher Puls|V 2(12(15s@132 15s@50) 5@50) C
h-zwanzig40|20/40 zweimal zehn|Kurze harte Stöße mit doppelter Pause|V 2(10(20s@138 40s@50) 5@50) C`],
['sprint','Sprint','Antritt und Spitzenkraft, viel Pause dazwischen',`
p-sechs|Sechs Sprints|Zehn Sekunden alles, danach ganz ruhig|V 6(10s@220 290s@50) C
p-zehn|Zehn kurze Sprints|Acht Sekunden, zwei Minuten Pause|V 10(8s@210 112s@50) C
p-kurz|Sprints in 25 Minuten|Fünf Antritte für wenig Zeit|w 1@90 1@50 5(10s@200 170s@50) c
p-start|Stehender Start|Sehr kurze, schwere Antritte|V 8(6s@240 174s@50) C
p-fuenfzehn|Achtmal 15 Sekunden|Beschleunigen und die Spitze halten|V 8(15s@190 225s@50) C
p-zwanzig|Sechsmal 20 Sekunden|Ein langer Sprint bis zur Linie|V 6(20s@185 280s@48) C
p-serien|Drei Serien zu vier Sprints|Kurze Pausen in der Serie, lange dazwischen|V 3(4(10s@190 50s@50) 6@52) C
p-anfahrt|Mit Anfahrt|Eine Minute schnell heranfahren, dann sprinten|V 6(1@105 12s@195 228s@50) C
p-zug|Im Sprintzug|Das Tempo steigt in drei Stufen bis zum Sprint|V 5(1@90 40s@110 20s@130 12s@200 288s@50) C
p-doppel|Sprint und noch einer|Nach 20 Sekunden Pause gleich noch einmal|V 6(8s@210 20s@50 8s@190 264s@50) C
p-treppe|Sprints werden länger|Von 5 bis 25 Sekunden|V 5s@230 175s@50 10s@215 230s@50 15s@200 285s@50 20s@185 340s@50 25s@170 5@50 C
p-ausdauer|Zwölf Sprints unterwegs|Antritte über eine ruhige Fahrt verteilt|w 12(10s@185 290s@66) C
p-tempo|Sprint aus dem Tempo|Mit warmen, schon müden Beinen antreten|W 3(5@82 10s@190 5@82 10s@190 280s@50) C
p-ermuedet|Sprints am Ende|Erst dreißig Minuten Tempo, dann fünf Sprints|W 30@78 4@50 5(12s@185 168s@50) C`],
['berg','Berge','Lange Anstiege, steile Rampen und Passstraßen',`
berg|Langer Anstieg 2 × 20|Gleichmäßig wie an einem langen Pass|W 20@88-92 5@50 20@88-92 5@50 C
b-kurz|Der Hausberg|Zwei Anstiege zu sieben Minuten|w 2(7@95 4@48) c
b-rampen|Steile Rampen|Acht kurze Wände, dazwischen abrollen|V 8(75s@118 165s@48) C
b-huegel|Hügelland|Zwölf Hügel, keiner lang, alle spürbar|W 12(90s@102 2@55) C
b-pass|Passstraße 1 × 35|Ein einziger langer Anstieg|W 35@86-92 5@45 C
b-drei|Drei Pässe|Drei lange Anstiege, der letzte ist der härteste|W 18@85 6@48 18@88 6@48 18@91 6@48 C
b-serpentinen|Serpentinen|In den Kehren leichter, dazwischen schwerer|W 2(7(90s@98 30s@75) 6@48) C
b-gipfel|Gipfelsturm|Zehn Minuten Anstieg, die letzte Minute voll|V 3(9@92 1@118 6@48) C
b-steiler|Oben wird es steil|Jeder Anstieg wird zum Ende hin härter|W 4(3@86 3@95 2@106 4@48) C
b-flacher|Unten ist es steil|Hart hinein, danach den Rhythmus finden|V 4(2@110 6@92 4@48) C
b-attacke|Attacken am Berg|Am Anstieg dreimal kurz weggehen|V 3(3(150s@90 20s@150 10s@80) 5@48) C
b-mauer|Die Mauer|Fünfmal zwei Minuten sehr steil|V 5(2@118 4@48) C
b-koenig|Königsetappe|Fast zwei Stunden mit vier Anstiegen|W 15@86 8@52 12@90 8@55 20@87 8@50 10@95 14@62 C
b-zeitfahren|Bergzeitfahren|Zwanzig Minuten so gleichmäßig wie möglich|V 20@98 C
b-kraft|Kraft am Anstieg|Sechsmal vier Minuten schwer, möglichst in einem dicken Gang|W 6(4@88 2@50) C
b-abfahrt|Rauf und runter|Fünf Anstiege mit langen Abfahrten|W 5(6@96 5@45) C
b-kette|Bergkette|Ohne echte Erholung von Hügel zu Hügel|W 2(4(2@100 1@65) 2@110 6@50) C
b-schotter|Schotterpass|Unruhiger Anstieg, die Vorgabe springt ständig|W 2(5(40s@108 50s@82 30s@95) 5@48) C
b-morgen|Pass vor dem Frühstück|Ein Anstieg von 18 Minuten und wieder heim|W 18@90 8@50-40
b-finale|Bergankunft|Lange ruhig anrollen, dann zwei harte Anstiege|w 30@68 12@92 6@52 10@98 1@120 C`],
['rennen','Rennen','Wechselnde Härte wie in echten Rennen',`
n-kriterium|Kriterium|Aus jeder Kurve antreten, zwanzigmal|V 2(10(15s@150 45s@78) 5@52) C
n-ausreisser|Der Ausreißer|Attacke, dann lange allein vorn bleiben|V 1@135 15@95 5@52 1@135 10@97 C
n-zeitfahren|Kurzes Zeitfahren|Fünfzehn Minuten etwas über deinem gewohnten Tempo|V 15@101 C
n-prolog|Prolog|Fünf Minuten am Limit, zweimal|V 2(5@110 8@48) C
n-kette|Belgischer Kreisel|Eine Minute im Wind, zwei Minuten dahinter|W 2(6(1@105 2@75) 5@52) C
n-luecke|Die Lücke schließen|Zwei Minuten hart heranfahren, dann mitrollen|V 5(2@114 5@72) C
n-klassiker|Frühjahrsklassiker|Kurze steile Hügel in einer langen Fahrt|W 12@70 4(1@125 4@78) 8@68 4(90s@115 4@78) C
n-pflaster|Kopfsteinpflaster|Sechs Sektoren mit harten Stößen|W 6(2(30s@115 45s@92) 210s@66) C
n-seitenwind|Windkante|Im Wind darf keiner abreißen|V 3(4(40s@120 40s@85) 5@55) C
n-finale|Die letzten zehn Kilometer|Das Tempo steigt bis zum Sprint|W 10@72 5@82 4@92 3@102 2@110 20s@180 5@50 C
n-doppel|Zwei Finals|Zweimal bis zum Zielsprint steigern|W 2(4@80 3@95 2@108 15s@190 465s@50) C
n-attacken|Angriff um Angriff|Sechs Attacken, danach nie ganz ausruhen|V 6(30s@150 90s@95 3@65) C
n-verfolgung|Verfolgungsjagd|Drei Blöcke, jeder schneller als der letzte|V 8@92 3@55 6@100 3@55 4@108 C
n-zwischen|Zwischensprints|Drei Sprints um Punkte in zügiger Fahrt|W 3(8@80 20s@170 2@55) 6@78 C
n-runde|Rundstreckenrennen|Fünf Runden mit Hügel, Ebene und Abfahrt|W 5(1@120 3@85 2@55) C
n-helfer|Der Helfer|Lange Führungsarbeit für andere|W 3(8@90 4@70) 5@92 C
n-gran|Jedermannrennen|Schneller Start, lange Mitte, harter Schluss|V 5@102 25@80 5@95 20@76 6@100 30s@150 C
n-bahn|Punkterennen auf der Bahn|Alle zwei Minuten ein Sprint|V 10(12s@175 108s@82) C
n-einzel|Zeitfahren mit Wende|Zwei Hälften, dazwischen kurz anbremsen und wieder antreten|V 10@99 10s@50 15s@150 10@99 C
n-chaos|Keine Ahnung, was kommt|Unregelmäßige Wechsel, bis zum Schluss offen|V 2@95 30s@140 4@72 3@102 1@55 20s@160 5@80 1@120 2@60 6@90 40s@130 3@55 2@108 15s@180 C`],
['test','Test','Herausfinden, wie stark du gerade bist',`
ramp|Rampentest|Jede Minute schwerer, bis du nicht mehr kannst. Das Ende erkennt die App, danach kennst du deine FTP.|5@45 22x1@50+6 3@40
x-sanft|Rampentest in kleinen Stufen|Steigt langsamer, gut für den ersten Test|5@40 30x1@40+4 3@40
x-zwanzig|20-Minuten-Test|Zwanzig Minuten so viel, wie du gerade durchhältst. Die Leistung bestimmst du selbst.|V 5@60 20@frei 5@50-40
x-acht|Zweimal acht Minuten|Zwei freie Blöcke, der bessere zählt|V 3@55 8@frei 10@50 8@frei 5@50-40`]];

/* Tests, aus denen die App eine FTP berechnet: s Sekunden bestes Mittel, k Anteil davon, least Sekunden, vor denen es für ein Ergebnis zu früh ist */
const TESTS={ramp:{s:60,k:.75,least:420,text:'Rampentest: Deine beste Minute lag bei'},'x-sanft':{s:60,k:.75,least:420,text:'Rampentest: Deine beste Minute lag bei'},
 'x-zwanzig':{s:1200,k:.95,least:2270,text:'20-Minuten-Test: Deine besten zwanzig Minuten lagen bei'},'x-acht':{s:480,k:.9,least:1430,text:'8-Minuten-Test: Deine besten acht Minuten lagen bei'}};

const read=text=>{ // Ablauf in Schritte [Sekunden, Anfang, Ende] übersetzen, null = frei fahren
 const T=text.match(/\d+\(|\)|[^\s()]+/g);let i=0;
 const run=()=>{const out=[];while(i<T.length&&T[i]!==')'){const t=T[i++];let m;
   if(BLOCKS[t])out.push(...read(BLOCKS[t]));
   else if(m=/^(\d+)\($/.exec(t)){const inner=run();i++;for(let k=0;k<+m[1];k++)out.push(...inner.map(s=>[...s]))}
   else if(m=/^(\d+)x(\d+)@(\d+)\+(\d+)$/.exec(t))for(let k=0;k<+m[1];k++){const v=(+m[3]+k*m[4])/100;out.push([m[2]*60,v,v])}
   else if(m=/^(\d+)(s?)@(?:(frei)|(\d+)(?:-(\d+))?)$/.exec(t))out.push([m[1]*(m[2]?1:60),m[3]?null:m[4]/100,m[3]?null:(m[5]||m[4])/100]);
   else throw Error('Unbekannter Abschnitt '+t)}
  return out};
 return run()};

/* Belastung und Härte. load: 100 entspricht einer Stunde an der Schwelle, wie der bekannte Trainingsstress-Wert.
   deep: wie weit die Reserve über der Schwelle geleert wird, 0 bis 1. Die Reserve reicht für 80 Sekunden bei 200 % und füllt sich in Pausen wieder.
   hard: 0 leicht, 1 mittel, 2 hart, 3 sehr hart */
const LEVEL=['Leicht','Mittel','Hart','Sehr hart'],ROOM=80;
const rate=steps=>{
 const roll=[];let bal=ROOM,low=ROOM,sum=0,n=0,avg=0;
 for(const[s,a,b]of steps)for(let t=0;t<s;t++){const v=a===null?.75:a+(b-a)*t/s;
  bal=v>1?bal-(v-1):ROOM-(ROOM-bal)*Math.exp(-1/(546*Math.exp(-2.5*(1-v))+316));low=Math.min(low,bal);
  avg+=(v-avg)/Math.min(++n,30);sum+=avg**4}
 const np=(sum/n)**.25,load=n/3600*np*np*100,deep=Math.min(1,1-low/ROOM),step=(v,cuts)=>cuts.filter(c=>v>=c).length;
 const work=steps.reduce((q,[s,a,b])=>{const v=(a+b)/2;return q+(a!==null&&v>=.76?s/60*Math.min(3,Math.exp((v-1)*7)):0)},0); // Minuten in Tempo und darüber, umgerechnet auf Minuten an der Schwelle
 return{time:n,load:Math.round(load),deep,hard:Math.max(step(work,[5.5,20,36]),step(deep,[.25,.5,.86]),step(load,[52,84,125]))}};
const plain=t=>t.toLowerCase().replace(/₂/g,'2').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/(\d)\s*[x×*]\s*(?=\d)/g,'$1x');
const mark=p=>Object.assign(p,rate(p.steps),{find:plain(p.name+' '+p.info+' '+(GOALS.find(g=>g[0]===p.goal)?.[1]||'Eigene Dateien'))});
const LIST=GOALS.flatMap(([goal,,,text])=>text.trim().split('\n').map(l=>{const[id,name,info,flow]=l.split('|');
 const p={id,goal,name,info,steps:read(flow)};if(TESTS[id])p.test=TESTS[id];mark(p);if(p.test)p.hard=3;return p}));

/* Gleiche Folgen zusammenfassen: liefert [{n, steps}], damit aus 20 Abschnitten „10-mal 30 s, 30 s“ wird */
const fold=steps=>{const key=steps.map(s=>s.join()),out=[];let i=0;
 while(i<steps.length){let L=1,N=1;
  for(let l=1;l<=6;l++){let n=1;while(key.slice(i,i+l).every((k,j)=>k===key[i+n*l+j]))n++;if(n>1&&n*l>L*N)[L,N]=[l,n]}
  out.push({n:N,steps:steps.slice(i,i+L)});i+=L*N}
 return out};

/* ---- Auswahl: links Ziele, Filter und Liste, rechts die gewählte Einheit. Auf schmalen Geräten eins nach dem anderen ---- */
const TIMES=[['bis 30 min',0,1830],['30 bis 45',1830,2730],['45 bis 60',2730,3630],['60 bis 90',3630,5430],['über 90',5430,1/0]];
const COLOR=['#2f9e44','#1c8c96','#e0922e','#ff5a3c'],TINT=v=>v===null?'#9fb3a8':v>1.05?'#ff5a3c':v>.85?'#e0922e':'#1c8c96';
const NS='http://www.w3.org/2000/svg';
const picture=steps=>{ // wie bars() in index.html, aber ein Pfad je Farbe: bei 200 Zeilen zählt jedes Element
 const sum=steps.reduce((a,s)=>a+s[0],0),by={},h=v=>v===null?30:Math.min(1.5,v)/1.5*96;let x=0;
 for(const[s,a,b]of steps){const w=s/sum*1000,c=TINT(a===null?null:Math.max(a,b));by[c]=(by[c]||'')+`M${x.toFixed(1)},100V${(100-h(a)).toFixed(1)}L${(x+w).toFixed(1)},${(100-h(b)).toFixed(1)}V100Z`;x+=w}
 const g=document.createElementNS(NS,'svg');g.setAttribute('viewBox','0 0 1000 100');g.setAttribute('preserveAspectRatio','none');g.setAttribute('aria-hidden','true');
 g.innerHTML=Object.entries(by).map(([c,d])=>`<path d="${d}" fill="${c}"/>`).join('');return g};

/* own(): eigene Dateien, rides(): gespeicherte Fahrten, now(): laufende Einheit, start(p), remove(p), hint(p,redo): Anpassung aus mitwachsen.js, plan() und test(): Karten von Trainingsplan (plan.js) und FTP-Test (ftptest.js) */
const picker=({$,el,cfg,save,own,rides,now,start,remove,plan,test,hint})=>{
 const F={goal:null,time:null,hard:null,state:null,q:''},rows=new Map(),narrow=matchMedia('(max-width:699px)');let mine=[],done=new Map(),begun=new Map(),last=[],shown=null,seen=0,top=0; // top: wo die Liste stand, bevor die Einheit sie auf dem Handy ersetzt hat

 const fav=()=>Array.isArray(cfg.woFav)?cfg.woFav:cfg.woFav=[],goals=()=>[...GOALS,...(mine.length?[['eigen','Eigene Dateien','Aus deinen .zwo-Dateien']]:[])];
 const everything=()=>[...LIST,...mine],min=p=>Math.round(p.time/60)+' min',title=g=>goals().find(q=>q[0]===g)?.[1];
 const tag=p=>el('span',{className:'lv',textContent:LEVEL[p.hard]});
 const STATE=['Neu','Angefangen','Geschafft'],stateOf=p=>done.has(p.id)?2:begun.has(p.id)?1:0;
 const note=p=>{const n=done.get(p.id);return n?'✓ '+(n>1?n+'-mal geschafft':'Geschafft'):begun.has(p.id)?'Angefangen, bisher '+Math.max(1,Math.min(99,Math.floor(begun.get(p.id)*100)))+' %':''};
 const mark_=(e,p)=>{const part=stateOf(p)===1;e.className='bt'+(part?' teil':'');e.textContent=note(p);if(part){const b=el('i',{className:'pb'});b.style.setProperty('--p',Math.max(3,Math.min(100,begun.get(p.id)*100))+'%');e.append(b)}}; // mit Balken, solange die Einheit nicht geschafft ist
 function row(p){let r=rows.get(p.id);if(!r){
   r=el('button',{className:'wo1',onclick:()=>show(p,true),ondblclick:()=>start(p)},el('span',{className:'wn'},el('b',{textContent:p.name}),el('small'),el('small',{className:'bt'})),el('span',{className:'wt'},el('b',{textContent:min(p)}),tag(p)),picture(p.steps));
   r.style.setProperty('--lv',COLOR[p.hard]);rows.set(p.id,r)}
  r.querySelector('small').textContent=(fav().includes(p.id)?'★ ':'')+p.info;mark_(r.querySelector('.bt'),p);r.setAttribute('aria-pressed',p===shown);return r}
 const words=()=>plain(F.q).split(/\s+/).filter(Boolean);
 const fits=(p,skip)=>(skip==='time'||F.time===null||p.time>TIMES[F.time][1]&&p.time<=TIMES[F.time][2])&&(skip==='hard'||F.hard===null||p.hard===F.hard)&&(skip==='state'||F.state===null||stateOf(p)===F.state)&&(!F.goal||(F.goal==='fav'?fav().includes(p.id):p.goal===F.goal))
  &&words().every(w=>p.find.includes(w));
 function chips(){ // Zahl der Treffer je Filter, leere sind gesperrt
  const all=everything(),make=(box,key,names)=>{names.forEach((t,i)=>{const b=$(box).children[i]||$(box).appendChild(el('button',{textContent:t,onclick:()=>{F[key]=F[key]===i?null:i;list()}}));
   b.setAttribute('aria-pressed',F[key]===i);b.disabled=F[key]!==i&&!all.some(p=>fits(p,key)&&(key==='time'?p.time>TIMES[i][1]&&p.time<=TIMES[i][2]:key==='state'?stateOf(p)===i:p.hard===i))})};
  make('woTime','time',TIMES.map(t=>t[0]));make('woHard','hard',LEVEL);make('woState','state',STATE)}
 const head=(t,n)=>el('h4',{},t,...(n===undefined?[]:[el('small',{textContent:' '+n})]));
 function list(){
  chips();const out=[],all=everything(),open=F.goal||F.time!==null||F.hard!==null||F.state!==null||F.q.trim();
  if(!open){
   const c=plan?.(),q=test?.();if(c)out.push(c);if(q)out.push(q);
   const f=all.filter(p=>fav().includes(p.id)),l=last.map(id=>all.find(p=>p.id===id)).filter(Boolean).slice(0,3);
   if(l.length)out.push(head('Zuletzt gefahren'),...l.map(row));
   out.push(head('Was willst du trainieren?'));const box=el('div',{className:'goals'});
   const tile=(id,name,info,n)=>el('button',{onclick:()=>{F.goal=id;list();$('woList').firstChild.focus();$('woLeft').scrollTop=0}},el('b',{textContent:name}),el('small',{textContent:info}),el('span',{textContent:n}));
   if(f.length)box.append(tile('fav','★ Favoriten','Von dir markiert',f.length));
   for(const[id,name,info]of goals())box.append(tile(id,name,info,all.filter(p=>p.goal===id).length));
   out.push(box)}
  else{
   const hit=all.filter(p=>fits(p)).sort((a,b)=>a.time-b.time||a.load-b.load),g=F.goal==='fav'?['fav','Favoriten','Von dir markiert']:goals().find(q=>q[0]===F.goal);
   out.push(el('button',{className:'back',textContent:F.goal?'‹ Alle Ziele':'‹ Filter zurücksetzen',onclick:()=>{if(F.goal)F.goal=null;else{F.time=F.hard=F.state=null;F.q=$('woFind').value=''}list();$('woList').querySelector('button')?.focus()}}));
   if(F.goal==='test'){const q=test?.();if(q)out.push(q)}
   if(g)out.push(head(g[1],hit.length),el('p',{className:'gi',textContent:g[2]}),...hit.map(row));
   else for(const[id,name]of goals()){const h=hit.filter(p=>p.goal===id);if(h.length)out.push(head(name,h.length),...h.map(row))}
   if(!hit.length)out.push(el('p',{textContent:'Dazu gibt es keine Einheit. Nimm einen Filter heraus oder suche nach etwas anderem.'}))}
  $('woList').replaceChildren(...out)}
 const len=s=>s<60?s+' s':s%60?s<120?s+' s':(s/60|0)+':'+String(s%60).padStart(2,'0')+' min':s/60+' min',watt=v=>Math.round(v*cfg.ftp*self.workouts.scale(shown.id));
 const goal=([,a,b])=>a===null?'frei fahren':a===b?watt(a)+' W':watt(a)+' bis '+watt(b)+' W';
 function show(p,go){
  const before=shown;shown=p;for(const q of[before,p])if(q)rows.get(q.id)?.setAttribute('aria-pressed',q===p);
  const on=fav().includes(p.id),star=$('woStar'),big=picture(p.steps);star.textContent=on?'★ Favorit':'☆ Merken';star.setAttribute('aria-pressed',on);
  $('woName').textContent=p.name;$('woInfo').textContent=p.info;mark_($('woDone'),p);$('woWach').replaceChildren(...hint?.(p,()=>show(p))||[]);$('woPic').replaceChildren(big);
  $('woFacts').replaceChildren(...[['Dauer',min(p)],['Härte',LEVEL[p.hard]],['Belastung',p.test?'offen':Math.round(p.load*self.workouts.scale(p.id)**2)],['Ziel',title(p.goal)]].map(([k,v])=>el('div',{},el('dt',{textContent:k}),el('dd',{textContent:v}))));
  $('woFlow').replaceChildren(...fold(p.steps).map(({n,steps})=>{const li=el('li',{});if(n>1)li.append(el('b',{textContent:n+' ×'}));
   li.append(el('span',{},...steps.map(s=>{const i=el('span',{textContent:len(s[0])+' · '+goal(s)});i.style.setProperty('--c',TINT(s[1]===null?null:Math.max(s[1],s[2])));return i})));return li}));
  $('woDel').hidden=p.goal!=='eigen';$('woDel').textContent='Löschen';
  if(go){if(!$('dWork').classList.contains('one'))top=$('woLeft').scrollTop;$('dWork').classList.add('one');$('woRight').scrollTop=0;if(narrow.matches)$('woGo').focus({preventScroll:true})}}
 const toList=()=>{$('dWork').classList.remove('one');$('woLeft').scrollTop=top;rows.get(shown?.id)?.focus()};
 $('woBack').onclick=toList;$('woGo').onclick=()=>shown&&start(shown);$('woFind').oninput=e=>{F.q=e.target.value;list()};
 $('woStar').onclick=()=>{const f=fav(),i=f.indexOf(shown.id);i<0?f.push(shown.id):f.splice(i,1);save();show(shown);list()};
 $('woDel').onclick=async()=>{const b=$('woDel'),p=shown;if(b.textContent==='Löschen')return void(b.textContent='Wirklich löschen?');await remove(p);cfg.woFav=fav().filter(x=>x!==p.id);save();rows.delete(p.id);shown=null;toList();refresh()};
 $('dWork').addEventListener('cancel',e=>{if(narrow.matches&&$('dWork').classList.contains('one')){e.preventDefault();toList()}});
 $('woLuck').onclick=()=>{const l=everything().filter(p=>fits(p)&&p!==shown&&(F.goal==='test'||p.goal!=='test'));if(l.length)show(l[Math.random()*l.length|0],true)};
 async function refresh(pick){ // pick: Kennung, die gleich gezeigt werden soll
  mine=(await own()).map(p=>mark({...p,goal:'eigen',info:p.info||'Eigene Datei'}));if(F.goal==='eigen'&&!mine.length)F.goal=null;
  const all=everything(),id=pick||shown?.id||now()?.id;list();show(all.find(p=>p.id===id)||all.find(p=>p.id===last[0])||LIST.find(p=>p.id==='sweet'),!!pick)}
 async function open(){
  $('dWork').classList.remove('one');if(!$('dWork').open)$('dWork').showModal();const turn=++seen;await refresh();
  const l=(await rides()).flatMap(r=>(r.trainings||[]).map(t=>({id:t.id,ok:t.done&&t.t>=t.full*.9||!!t.ftp,part:t.t/t.full||0,at:r.id}))).sort((a,b)=>b.at-a.at);if(turn!==seen)return;
  // Geschafft heißt bis zum Ende und ohne viel zu überspringen. Ein Test mit Ergebnis gilt auch, wenn er vor dem letzten Schritt endet
  done=new Map();begun=new Map();for(const t of l)if(t.ok)done.set(t.id,(done.get(t.id)||0)+1);else begun.set(t.id,Math.max(begun.get(t.id)||0,t.part));last=[...new Set(l.map(t=>t.id))].filter(i=>everything().some(p=>p.id===i));
  if($('dWork').open){list();if(shown)mark_($('woDone'),shown)}}
 return{open,refresh,ftp:()=>shown&&show(shown)}};

self.workouts={LIST,GOALS,TESTS,LEVEL,read,rate,fold,picture,picker,scale:()=>1}; // scale(id): Faktor für die Wattzahlen, setzt mitwachsen.js
})();

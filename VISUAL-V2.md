# Visual Overhaul V2

Phase 1 „Quick Wins“ steht zuerst, Phase 2 „Natur und Landschaft“ danach. Die späteren Phasen beschreiben `ENGINE-PHASE7.md` und `RELEASE-READINESS.md`.

## Beim Ändern beachten

- `natur.js` hält die Werte je Landschaft (`l.natur`). Der Name beginnt absichtlich nicht mit `welt`, sonst würde das gespeicherte Gelände bei jeder Änderung neu berechnet.
- Nähte `seed=…; // Naht` in `index.html` halten den Bauzufall fest. Zwischen den Nähten darf frei gewürfelt werden, dahinter verrutscht nichts. Nähte nie entfernen.
- Die Baumform steckt in den letzten Bruchteilen der x-Koordinate (`formX`). Baummatrizen nicht runden.
- Teure Shaderteile nur ab `Fein.detail>=2`.

# Phase 1: Quick Wins

Stand auf dem Branch `visual-v2`. `main` und die veröffentlichte Version sind unverändert. Ausgangsstand ist der Commit `98929da`, auf GitHub auch als Branch `backup/vor-grafik-update-2026-12-29`.

## Ausprobieren

[Branch als ZIP laden](https://github.com/Tschowtschow/inselrunde/archive/refs/heads/visual-v2.zip), entpacken und im Ordner `python -m http.server 8000` starten. Am PC `http://localhost:8000` öffnen, am Handy im selben WLAN `http://<Adresse des PCs>:8000`. Dort gelten eigene Spielstände, die echten bleiben unberührt. Am Handy läuft der Trainer über diese Adresse nicht, weil Bluetooth eine gesicherte Verbindung braucht.

## Änderungen und wie man sie zurücknimmt

Jede Änderung ist ein eigener Commit und geht mit `git revert <Commit>` zurück. Zwei Paare bauen aufeinander auf, dort zuerst den genannten zweiten Commit zurücknehmen.

| Commit | Was | Warum und Wirkung | Zurücknehmen |
| --- | --- | --- | --- |
| `a1bb5bf` | Schriften im Projekt | Kein Abruf bei Google mehr, Schrift sofort da | einzeln |
| `332c14c` | Handy-Anzeige | Rangliste, Meldungen und Abzweigkarte geben Fahrer und Straße frei | einzeln |
| `5069150` | Asphalt | Weniger Korn, ruhige Flächen, abgenutzte Markierungen | erst `cc00ca0` |
| `cc00ca0` | Bankett | Kies läuft weich in den Boden aus | einzeln |
| `16e9c9d` | Farbstimmung | Tiefen offener, Lichter wärmer, grelles Rot zahmer. Vergleich mit `?farbe=aus` an der Adresse | einzeln |
| `1b87102` | Herbst und Baumkronen | Natürlichere Laubfarben, Schattenseite nicht mehr fast schwarz | einzeln |
| `0c74311` | Kontaktschatten | Fahrer, Bäume, Laternen, Möbel und Dorfhäuser stehen auf dem Boden | einzeln |
| `5dccaa7` | Luftperspektive | Weicher Dunst ab 60 m, in Tälern und über Wasser dichter | erst `9c74659` und `d30c782` |
| `d30c782` | Nachthimmel und Skyline | Feine Sterne, Mond mit Zeichnung, ruhigere Fenster | erst `9c74659` |
| `9c74659` | Versionsnummer | Damit der Browser das neue `frankfurt.js` lädt | mit `d30c782` |

Alles auf einmal: den Ausgangsstand mit `git switch --detach 98929da` öffnen. Ein Zurücksetzen von `main` ist nicht nötig, dort hat sich nichts geändert.

## Messwerte

Beide Stände liefen gleichzeitig und zeichneten abwechselnd dasselbe Bild bei 1280×720, ohne zufällige Mitfahrer. Passanten und nachladende Dinge schwanken trotzdem etwas.

| Szene | Detailtiefe | Zeichenaufrufe vorher → nachher | Dreiecke vorher → nachher |
| --- | --- | --- | --- |
| Herbst | Sehr hoch | 224 → 222 | 528.000 → 523.000 |
| Frankfurt, Nacht | Sehr hoch | 370 → 374 | 509.000 → 547.000 |
| Osterhaven, Nebel | Sehr hoch | 276 → 279 | 1.025.000 → 1.033.000 |
| Herbst, Schneefall | Sehr hoch | 152 → 155 | 481.000 → 493.000 |
| Große Gruppe | Sehr hoch | 336 → 338 | 2.331.000 → 2.334.000 |
| Große Gruppe | Niedrig | 277 → 282 | 420.000 → 422.000 |
| Osterhaven | Niedrig | 277 → 281 | 609.000 → 610.000 |
| Herbst | Minimal | 117 → 122 | 189.700 → 190.100 |
| Frankfurt, Nacht | Minimal | 172 → 185 | 319.000 → 333.000 |

Bei „Frankfurt, Nacht, Minimal“ stammen nur 2 der 13 zusätzlichen Aufrufe aus den Änderungen (Sterne und Kontaktschatten), der Rest sind zufällig nachgeladene Dinge.

Die Rechenzeit je Bild lag ohne Grafikkarte auf Sehr hoch zwischen −10 und +10 %, auf Minimal und Niedrig zwischen +1 und +11 %. Derselbe Stand gegen sich selbst schwankte um 9 %. Ein kleiner Mehraufwand auf den niedrigen Stufen ist also möglich.

### Auf echten Geräten, 29.12.2026

Bilder pro Sekunde im Schnitt, gemessen mit dem „Gründlichen Test“. Die Tests vor V2 liefen in Chrome, die mit V2 in einer privaten Vorschau in der Claude-App. Die Bildgröße war dort anders, am iPhone 10 % größer, am PC kleiner.

| Gerät und Stufe | vorher | V2 |
| --- | --- | --- |
| PC mit aktueller Grafikkarte, alle Stufen (Grenze 60) | 60 | 60 |
| iPhone, Gering | 58 | 60 |
| iPhone, Mittel (wählt die Automatik) | 60 | 59 |
| iPhone, Hoch | 58 | 55 |
| iPhone, Sehr hoch | 52 | 46 |
| iPhone, Ultra | 35 | App beendet |
| iPhone, Große Gruppe, Hoch | 52 | 41 |
| iPhone, Große Gruppe, Sehr hoch | 34 | 27 |

Im direkten Wechsel am selben iPhone lagen beide Stände auf Mittel und Hoch bei 27 bis 30 Bildern/s. Dieser Lauf war auf 30 begrenzt, vermutlich durch die eingebettete Testseite, dazu war das Gerät sehr warm. Er zeigt also nur, dass beide Stände die 30 halten.

Offen bleibt, ob V2 in der großen Gruppe ab Hoch langsamer ist und warum Ultra in der Claude-App endete. Im Vergleich ohne Grafikkarte war der Speicherbedarf gleich, und keine einzelne Änderung fiel als Bremse auf.

## Geprüft

- 286 Strecken: Länge, Höhen und Steigungen gleich
- Fahrphysik: vier Strecken mit simuliertem Trainer und eine mit Regler, Ergebnisse gleich
- Spielstand: alt gespeichert, in V2 geladen und weitergefahren, wieder im alten Stand geladen, nichts verloren
- Start, Fahrt, Pause, Einstellungen, Garage, Karte, Training und Beenden ohne Skriptfehler
- Bilder: zehn Szenen am Desktop, dazu Nebel, Schneefall und große Gruppe. Handygrößen nur nachgestellt: 390×844, 360×640, 844×390, 667×375

## Nicht geprüft

- Android, V2 direkt in Safari oder Chrome am iPhone, Flimmern in Bewegung
- Echter Bluetooth-Trainer, echte Mehrspieler-Verbindung, GPX-Strecken, Windschatten im Physikvergleich
- Wetterübergänge, liegender Schnee, Goldwald, Shop-Ansicht

## Bekannte Schwächen

- Häuserblocks in Hafenstadt, Osterhaven und Frankfurt haben noch keinen dunkleren Wandfuß
- Das Abnutzungsmuster der Markierungen wiederholt sich alle 16 m
- Schatten auf der Straße und Hochhäuser bei Nacht sind recht blau
- Bei laufendem Training verdeckt die Trainingsanzeige auf sehr kleinen Handys (360×640) den Fahrer
- Beim ersten Start wird das Gelände einmal neu berechnet, das dauert etwas länger

# Phase 2: Natur und Landschaft

Ausgangspunkt ist `4be8312` (`backup/visual-v2-quick-wins-2026-12-29`). Das Ergebnis ist als `backup/visual-v2-phase-2-2026-12-29` gesichert.

## Was sich geändert hat

- **Wälder:** Bäume stehen in Hainen mit Waldrand und Lichtungen, alte innen, junge außen. 31 Formen in neun Sorten. Dazu Unterholz mit Farnen, Büschen und Blumeninseln. Böen ziehen durch Laub und Gras.
- **Boden und Fels:** Gras, Erde, Schotter und Fels greifen ineinander. Felsen haben Schichten, Klüfte und Rinnen, je Landschaft anders. Blockgruppen, Schuttkegel und ferne Bergketten.
- **Landschaften:** Jede hat eine eigene Farbidee, eigene Luft und kleine Szenen am Weg. Das Palettenbuch steht im Kopf von `natur.js`.
- **Leistungstest:** Der Bericht beginnt mit Version, Prüfsumme und Commit. Zwei Orte kamen dazu, die elf alten sind unverändert.
- **Automatische Grafik:** Sie erholt sich nach einer langsamen Stelle wieder und erkennt Drosselung durch Wärme.
- **Behobene Fehler:** Halbfertige Waldstücke blieben liegen, wenn man wegsprang. Nach einem Grafikverlust hatten ferne Bäume dünnere Kronen als vorher.

## Technik

| Verfahren | Umsetzung |
| --- | --- |
| Verteilung | Dichtefunktion `hain()` aus Rauschen, Mindestabstand über ein Raster |
| Baumformen | alle Formen einer Sorte in einer Textur, der Vertex-Shader wählt je Instanz. Ein Zeichenaufruf je Sorte und Material |
| Impostors | gemeinsamer Atlas für ferne Bäume, ein Aufruf je Waldstück |
| Wind, Durchscheinen | Vertex-Shader mit wandernder Böenwelle, Gegenlicht je nach Stufe |
| Boden | Mischung nach Neigung, Höhe und Rauschen in mehreren Maßstäben, triplanarer Fels |
| Atmosphäre | Luftfarbe und Dichte je Landschaft, weicher Übergang beim Fahren |
| Fahrerschatten | gröbere Form nur für die Schattenkarte |

Bewusst weggelassen: SSAO, Tiefenunschärfe und andere Nachbearbeitung (teuer am Handy), Normal Maps als eigene Bilder, echtes Subsurface Scattering, Geländeverformung (Höhen und Steigungen bleiben gleich).

## Messwerte gegen die Quick Wins

Fahrerkamera, 1280×720, ohne Mitfahrer. Zeichenaufrufe und Dreiecke, vorher → nachher.

| Ort | Minimal | Mittel | Sehr hoch |
| --- | --- | --- | --- |
| Herbst | 139 → 128, 202 Tsd. → 205 Tsd. | 212 → 203, 380 Tsd. → 400 Tsd. | 229 → 242, 561 Tsd. → 702 Tsd. |
| Riesenwald | 147 → 129, 228 Tsd. → 181 Tsd. | 240 → 227, 508 Tsd. → 444 Tsd. | 274 → 275, 712 Tsd. → 805 Tsd. |
| Pilzwald | 111 → 88, 250 Tsd. → 183 Tsd. | 194 → 170, 507 Tsd. → 524 Tsd. | 206 → 190, 804 Tsd. → 846 Tsd. |
| Kegelberge | 122 → 106, 175 Tsd. → 160 Tsd. | 250 → 216, 378 Tsd. → 346 Tsd. | 282 → 259, 563 Tsd. → 554 Tsd. |
| Fjordküste | 115 → 102, 161 Tsd. → 142 Tsd. | 173 → 155, 319 Tsd. → 312 Tsd. | 180 → 178, 488 Tsd. → 612 Tsd. |
| Wiesen | 90 → 83, 167 Tsd. → 166 Tsd. | 179 → 164, 346 Tsd. → 379 Tsd. | 221 → 205, 536 Tsd. → 612 Tsd. |
| Gebirgspass | 96 → 95, 173 Tsd. → 159 Tsd. | 134 → 142, 309 Tsd. → 311 Tsd. | 154 → 177, 471 Tsd. → 640 Tsd. |

- Große Gruppe im Handyformat auf Mittel: 1.244.000 → 995.000 Dreiecke, 339 → 320 Aufrufe.
- Drei Runden durch entfernte Regionen: Waldstücke, Herden und Programme wachsen nicht von Runde zu Runde.
- Aufbau der Insel in der Testumgebung ohne Grafikkarte: rund 8,5 s kalt, 6,5 s mit gespeichertem Gelände.

## Geprüft

Strecken, Höhen, Fahrphysik, Spielstände alt → neu → alt und die Bedienwege sind gleich geblieben. Zwölf Orte aus vier Kameras auf Minimal, Mittel und Sehr hoch, dazu Morgen, Abend, Nacht, Regen, Nebel und Schneefall, ohne Shaderfehler. Grafikverlust und Rückkehr in Herbst und Riesenwald.

Alles lief in einer Testumgebung ohne Grafikkarte. Bildraten auf echten Geräten gibt es für Phase 2 noch keine.

## Noch auf echten Geräten zu testen

- iPhone: Bildraten, große Gruppe, Ultra, lange Fahrt mit Wärme. Baumformen aus einer Textur im Vertex-Shader sind dort noch nicht gemessen
- Bewegung: Wind, Flimmern und Übergänge kennen wir nur aus Standbildern
- Android, Firefox, Safari

## Bekannte Schwächen

- Vom hohen Pass aus schweben die fernen Berge über einem Dunstband
- Im Schatten und bei Regen wirken einzelne Herbstkronen sehr dunkel
- Einzelne Bauschritte im Herbst dauern bis 95 ms, schon vor Phase 2

# Phase 3: Architektur und Städte

Ausgangspunkt ist `backup/visual-v2-phase-2-2026-12-29`. Ergebnis gesichert als `backup/visual-v2-phase-3-2026-12-30`.

## Was sich geändert hat

- **Frankfurt:** Schaufenster, Türen und Schilder statt dunkler Platten. Gehwege mit Bordstein. Türme mit eigenen Rastern, Lisenen, Technikgeschossen, Glasglanz, Kronen und Warnlichtern. Simse, Fallrohre, Laibungsschatten. Promenade mit Kübeln, Bänken, Radständern.
- **Osterhaven:** Backstein in richtiger Größe, Rathausplatz mit Bänken, Kübeln, Laternen, Birken und Fahnenmast, ruhigeres Pflaster, Fenstersimse, unterschiedlichere Häuser, Grasdächer, mehr Licht am Abend.
- **Hafenstadt:** abstehende Fensterläden, verschiedene Geschosshöhen, Walmdächer und Dachterrassen, Giebelfenster und gemalte Schilder, Kletterpflanzen, zwei Balkonformen, gealterte Sockel, mehr Abendlicht. Hier ist der Gewinn aus der Fahrerkamera nur mäßig, die Stadt war schon gut.
- **Behoben:** Tiere gaben beim Wegräumen ihre Knochentexturen nicht frei.

## Technik

Canvas-Atlanten mit Nachtbildern, zusätzliche Netze je Stadt, Details erst ab einer Grafikstufe (`ab` in `watch` und `place`), Glasglanz über Rauheits- und Metallkarte des Standardmaterials. Bewusst weggelassen: echte Fensteröffnungen, Parallax, Normal Maps, Bloom, zusätzliche Lichtquellen, Echtzeitspiegelung, durchsichtiges Glas. Grundrisse, Straßen und Streckenelemente sind unverändert.

## Messwerte

Gegen den Stand vor den Städten, Zeichenaufrufe je Kamera höchstens +11 (Sehr hoch), +8 (Mittel), +6 (Minimal). Dreiecke höchstens +22 % auf Sehr hoch. Auf Mittel liegt Frankfurt an den Türmen bei +15 bis +18 % (Ziel war +8 %), auf Minimal bei bis zu +5 % (Ziel +3 %).

## Geprüft

Strecken, Physik, Spielstände und Bedienwege gleich. Frankfurt, Hafenstadt und Osterhaven bei Tag, Frankfurt und Osterhaven bei Nacht, Handyformat auf Mittel ohne Fehler. Grafikverlust und Rückkehr in den drei Städten. Drei Speicherrunden ohne Wachstum.

## Nicht geprüft

Echte Geräte, Regen, Schnee und Nebel in den Städten, Aufploppen der Feinteile während der Fahrt, Gehwege an Kreuzungen und Brücken in Frankfurt.

## Bekannte Schwächen

- Durch den neu verteilten Bauzufall sehen Häuser und Cafés in der Hafenstadt anders aus als vorher, Cafés liegen teils an anderen Stellen
- Büsche in Frankfurt erst ab Mittel, Gassenschaufenster erst ab Niedrig
- Kletterpflanzen wirken aus der Nähe flach
- Simse in Frankfurt könnten erst ab Hoch erscheinen, falls das iPhone auf Mittel zu knapp ist

# Phase 4: Wasser und Unterwasserwelt

Ausgangspunkt ist `backup/visual-v2-phase-3-2026-12-30`. Ergebnis gesichert als `backup/visual-v2-final-2026-12-30` (`…-phase-4-…` ist derselbe Stand noch ohne neue ?v=).

## Was sich geändert hat

- **Wasser:** weniger Flimmern in der Ferne, eigene Farbe und Wellen je Landschaft (Main graugrün, Fjord tiefblau, Lagune türkis), schmaler Uferschaum, klares Flachwasser, Spiegelung der Berge, Sonnenglitzern, matte Fläche mit Tropfenringen bei Regen.
- **Unterwasser:** Sandrippeln und weiche Lichtnetze statt heller Linien, Plattenboden in den Kuppeln, ruhigeres Lichtband, Lichtstrahlen und Schwebeteilchen ab Mittel, Lampen in der Röhre, klarer Nahbereich.
- **Riff und Tiere:** Korallen in Farbflecken, hellerer Tang, Riffbänke und Seegraswiesen, ein Felsbogen über der Röhre etwa alle 1,2 km, Schildkröten, Napoleonfische und zwei neue Korallenarten.

## Technik

Ein gemeinsamer Wassershader mit Werten je Landschaft (`wasser` in `natur.js`), Zelltextur für Kaustik, zugewandte additive Streifen als Lichtstrahlen, Punktwolke als Teilchen, Instancing mit einfacher Fernform. Bewusst weggelassen: Wellengeometrie, ebene Spiegelung, Lichtbrechung, Weichzeichner, zusätzliche Lichter.

## Messwerte

Gegen den Stand vor Phase 4, Fahrerkamera. Sehr hoch: höchstens +12 Aufrufe und +13 % Dreiecke (Riff). Mittel: höchstens +6 Aufrufe und +5 %. Minimal: keine Zunahme über 1 %. Die Wasserfläche selbst kostet keine Aufrufe und Dreiecke, aber etwas Rechenzeit je Bildpunkt.

## Geprüft

Strecken, Physik, Spielstände und Bedienwege gleich. Küste, Hafen, Fjord, Main und vier Unterwasserorte am Tag, Handyformat, Regen und Nacht ohne Fehler. Grafikverlust und Rückkehr in Riff, Tunnel und Fjord. Sieben Speicherrunden durch entfernte Regionen ohne Wachstum der Szene.

## Nicht geprüft

Echte Geräte (Lichtstrahlen, Teilchen und Wassershader auf dem iPhone), Bewegung (nur Standbilder), Nebel und Schnee am Wasser, Wrack- und Grabenstrecke nach dem Zusammenführen, wie oft der Felsbogen auf den anderen Strecken entsteht.

## Bekannte Schwächen

- Aus der Fahrerkamera ist an Land wenig Wasser zu sehen, der Gewinn zeigt sich an Ufern und von oben
- Fernes Wasser hat die Farbe der Gegend, in der die Kamera steht
- Der Main wirkt von oben flach und abends bräunlich
- Schildkröten und Fische fallen beim Fahren wenig auf

# Phase 5: Fahrer, Räder, Bewegung und Kamera

## Was sich geändert hat
- Modelle: Lenker, Vorbau, Kurbel dunkel, Antrieb metallisch, matte Reifen; Kassette mit fünf Scheiben, flache Kette, Schaltwerk, Hinterradbremse; schmalere Taille, Saum und Rückentaschen, schlankere Waden und Fesseln, Basishelm mit Schlitzen
- Tretbewegung: Knöchel arbeiten am Pedal, Becken und Rumpf bewegen sich gegenläufig, Wiegetritt am Berg und im Sprint, beim Rollen Pedale waagrecht und in Kurven außen unten, gebeugte Haltung in Abfahrten
- Mitfahrer treten mit eigenem Takt; die Kadenz wird geglättet
- Kurvenlage weicher und vorausschauend, Kamera mit bildratenunabhängiger Dämpfung und leichtem Mitneigen, im Stand ein Fuß am Boden
- Nur Darstellung: Physik, Wattrechnung, Multiplayer-Protokoll, Spielstände und Freischaltungen unverändert

## Messwerte (Software-Rendering, große Gruppe, vorher → nachher)
| Stufe | Aufrufe | Dreiecke |
|---|---|---|
| Minimal | 210 → 210 | 284418 → 286506 |
| Mittel | 453 → 453 | 1140155 → 1154152 |
| Sehr hoch | 455 → 456 | 1885840 → 1901226 |

## Geprüft
Vergleich mit dem Original (Strecken, Physik, Spielstände, Bedienwege): alles gleich. Speicher über vier Runden: nichts wächst. Grafikverlust: Hirschrunde in Ordnung; Stelvio einmal mit 5,7 % Abweichung (Leitplanke bläulicher), in sechs weiteren Läufen ohne Abweichung.

## Nicht geprüft
Echte Geräte, Bewegung als Video, Mitfahrer der Crew, Freunde über echte Verbindung.

## Bekannte Schwächen
Am linken Schuh scheint hinten etwas Haut durch (bestand schon vorher). Verbesserungen an Modellen sind aus der Spielkamera dezent.

# Phase 6: Feinschliff und Leistung

## Was sich geändert hat
- Hafenstadt: Häuser, Läden und Cafés stehen wieder wie im ersten Stand (eigener Zufall für Neues), Fassaden geerdet, Schaufenster mit Raumtiefe und Laibung
- Frankfurt: kleinere Kacheln und Lisenen ohne unsichtbare Seiten, Balkongeländer, Gehweg bis an die Häuser, grüne Uferwiese
- Wasser: Tiefenwirkung unter Wasser, Rippeln und Kies am Grund, Sockel an Tunnelbögen, Windfelder, Main gedämpfter, Nordhafen kälter
- Licht: ab Stufe Niedrig tags etwas weniger blaue Schatten (kleine Wirkung)

## Messwerte (Software-Rendering)
| Große Gruppe | Aufrufe | Dreiecke |
|---|---|---|
| Minimal | 210 | 287376 |
| Mittel | 454 | 1153678 |
| Sehr hoch | 456 | 1910901 |

Frankfurt (nur Stadtnetze, Mittel, gegen Stand vor Phase 3): Dreiecke 0 bis +6,5 % (vorher +5 bis +25 %), dafür +13 bis +18 Zeichenaufrufe.
Ladezeit am Desktop ohne Grafikkarte: erster Start 17,2→17,7 s und 15,8→20,8 s gegen das Original (zwei Läufe, Streuung bis 3 s), Stand vor Zusammenführung aller Pakete. Kein risikoloser Hebel gefunden.

## Geprüft
Vergleich mit dem Original: alles gleich. Speicher über vier Runden: nichts wächst. Grafikverlust an Hirschrunde, Stelvio, Fjord, Riff, Tunnel in Ordnung (Abweichungen am Stelvio in Einzelläufen: das Vorher-Bild zeigte die Leitplanke noch ohne aktualisierte Spiegelung).

## Nicht geprüft
Echte Geräte, Bildraten, Schaufenstertiefe in Bewegung, LOD-Aufploppen in Bewegung.

## Bekannte Schwächen
Ferner Fjord abends mauve-grau. Riffrücken und Lichtschäfte dezent. Mit Tageszeit „Uhr“ springt das Licht an Stundengrenzen (aus dem Code gelesen).

# Release Candidate RC1

Sicherung `backup/visual-v2-rc1` (a662a16).

Abschlussprüfung: Fehler beim Wechsel der Grafikstufe und Springen der Kurbel beim Anhalten behoben. Ladezeit in der Testumgebung gegen das Original: Desktop 15,2 → 17,7 s, Handyformat 14,3 → 16,6 s (Median aus drei Läufen). Offen: Abnahme und Tests auf echten Geräten.

# RC2: Speicher und Aufbauzeit (nach dem PC-Test von RC1)

- Speicher: Die Zahlenlisten der Frankfurter Fassaden blieben nach dem Aufbau im Speicher. JS-Heap beim Laden von Frankfurt (niedrigste Stufe, Software-Rendering) 615 → 370 MB, Original 347 MB. Auf Ultra liegt RC2 noch etwa 55 MB JS-Heap und 15 MB Grafikspeicher über dem Original. Geometrie der Stadt unverändert.
- Aufbauzeit: Ab Sehr hoch ist die Landschaft beim Messen noch nicht fertig gebaut (Bepflanzen gut doppelt so viel Arbeit wie im Original), das erklärt „Rechnen“ 13 bis 16 ms. Schilder und Hausplätze werden jetzt über ein Raster gesucht: 15 bis 30 % schneller, gleiche Ergebnisse.
- Auf dem iPhone lief RC2 im Leistungstest nicht durch, das behob erst Phase 7.

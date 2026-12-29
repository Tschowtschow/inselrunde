# Visual Overhaul V2: Quick Wins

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

Die Rechenzeit je Bild lag ohne Grafikkarte auf Sehr hoch zwischen −10 und +10 %, auf Minimal und Niedrig zwischen +1 und +11 %. Derselbe Stand gegen sich selbst schwankte um 9 %. Ein kleiner Mehraufwand auf den niedrigen Stufen ist also möglich. **Bildraten auf echten Geräten sind mit V2 noch nicht gemessen.** Vergleichswerte vor V2 vom 29.12.2026: PC mit RTX 5070 überall 60, iPhone im Schnitt Gering 58, Mittel 60, Hoch 58, Sehr hoch 52, Ultra 35 Bilder/s.

## Geprüft

- 286 Strecken: Länge, Höhen und Steigungen gleich
- Fahrphysik: vier Strecken mit simuliertem Trainer und eine mit Regler, Ergebnisse gleich
- Spielstand: alt gespeichert, in V2 geladen und weitergefahren, wieder im alten Stand geladen, nichts verloren
- Start, Fahrt, Pause, Einstellungen, Garage, Karte, Training und Beenden ohne Skriptfehler
- Bilder: zehn Szenen am Desktop, dazu Nebel, Schneefall und große Gruppe. Handygrößen nur nachgestellt: 390×844, 360×640, 844×390, 667×375

## Nicht geprüft

- Echte Smartphones, Safari, echte Bildraten, Flimmern in Bewegung
- Echter Bluetooth-Trainer, echte Mehrspieler-Verbindung, GPX-Strecken, Windschatten im Physikvergleich
- Wetterübergänge, liegender Schnee, Goldwald, Shop-Ansicht

## Bekannte Schwächen

- Häuserblocks in Hafenstadt, Osterhaven und Frankfurt haben noch keinen dunkleren Wandfuß
- Das Abnutzungsmuster der Markierungen wiederholt sich alle 16 m
- Schatten auf der Straße und Hochhäuser bei Nacht sind recht blau
- Bei laufendem Training verdeckt die Trainingsanzeige auf sehr kleinen Handys (360×640) den Fahrer
- Beim ersten Start wird das Gelände einmal neu berechnet, das dauert etwas länger

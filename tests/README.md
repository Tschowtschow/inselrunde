# Automatische Tests

Die Tests starten das Spiel in einem echten Browser und prüfen, was man dort sieht und was es speichert. Das Spiel selbst braucht davon nichts.

## Ausführen

```sh
cd tests
npm install                  # einmalig: Playwright
npx playwright install chromium
node alle.mjs schnell        # die wichtigsten, etwa 10 Minuten
node alle.mjs                # alles, etwa 45 Minuten
node trainer.mjs             # eine einzelne Datei
```

`npm install` legt `tests/node_modules` an, Git übergeht ihn. `ORDNER=/pfad/zum/anderen/stand` prüft einen anderen Stand des Spiels, zum Beispiel eine ältere Version.

Ende 0 heißt bestanden. Jede Zeile beginnt mit `OK` oder `FEHLER`. Die Tests erreichen keine fremden Adressen, also weder das veröffentlichte Spiel noch Strava oder andere Spieler, und verwenden nur erfundene Daten.

## Was geprüft wird

| Datei | Bereich |
| --- | --- |
| `spiel-werte` | Strecken, Höhen, Physik, Tempo und Höhenmeter gegen Sollwerte in `soll/`, erzeugt aus `98929da` |
| `spiel-raeder` | Räder drehen sich beim Aufsteigen, Losfahren und Fahren |
| `spiel-ablauf`, `spiel-fenster`, `spiel-welt` | Fahrtende, Training, FTP-Tests, Shop, GPX, Sprints, Bergwertungen, Power-ups, Wetter, Gruppe, Rundfahrt |
| `trainer`, `trainer-steuerung`, `trainer-gatt` | Bluetooth mit nachgebauten Geräten (`bluetooth-nachbau.js`): Werte, Steuerung, Abbrüche |
| `controller` | Schaltcontroller mit nachgebauten Geräten: Schalten, doppelte Meldungen, Trennung, ERG, Tastentest, Diagnose; Fahrerwerte auf der Startseite |
| `fit` | FIT-Datei für Garmin: Aufbau, Werte, Indoor-Radfahren. `FITSDK=Ordner` prüft zusätzlich mit dem offiziellen Paket `@garmin/fitsdk` |
| `mehrspieler`, `mehrspieler-netz` | Mehrere Browsersitzungen mit echtem WebRTC über ein lokales Relay, Verzögerung, Verlust, bösartige Nachrichten |
| `daten-*` | Spielstände zwischen alter und neuer Version (die alte holt der Test aus Git, `ORIGINAL=commit` wählt eine andere), beschädigte Daten, voller und gesperrter Speicher, zwei Tabs |
| `sicherheit-relay` | Strava-Relay mit Attrappen |
| `browser-chromium`, `browser-engines` | Start, Fahrt, Menüs, Speichern, Grafikverlust in Chromium, Firefox und WebKitGTK |
| `ansicht`, `ansicht-verhalten` | Elf Fenstergrößen, Drehen, Tastatur, Hintergrund |
| `dauer`, `dauer-welt`, `dauer-verlust` | Lange Fahrten, Leckprüfung, Grafikverlust |
| `laden` | Übertragene Daten, Anfragen, Startzeit |
| `ortswechsel` | Ladeansicht nach einem Sprung: erscheint, endet, Fahrzeit und Trainer laufen weiter |
| `bildrate` | 30 bis 240 Bilder je Sekunde durch die echte Bildschleife: gleiche Strecke, gleiches Tempo, Automatik |

Die Ladeansicht ist in allen anderen Tests aus (`LADEANSICHT=false`, `hilfe.mjs` setzt das), weil sie die Zeitschritte selbst vorgeben. `starte({reise:true})` schaltet sie ein.

Firefox und WebKit überspringt der Test mit einem Hinweis, wenn sie fehlen. Andere Pfade setzen `FIREFOX`, `GECKODRIVER` und `XVFB`, siehe `browser-wd.mjs`.

## Grenzen

- Ohne Grafikkarte sagen Bildrate und Bildzeiten nichts aus. Safari, iOS, echte Trainer und echte Internetverbindungen ersetzt kein Test.
- `dauer` erlaubt je Runde etwas Wachstum, weil Vorräte sich erst füllen. Kleine Lecks fände er nicht.
- `dauer-welt` füllt die Vorräte vorher und misst deshalb enger. Warum, steht in `DAUERTEST.md`.
- Kampagne, Liga, Rennen bis ins Ziel und der Abschnittsgeist sind nicht abgedeckt.
- Bekannte kleine Mängel der Bedienung stehen in `BEKANNT` in `ansicht.mjs` und lassen den Test nicht scheitern.
- Bei vielen gleichzeitigen Läufen können Zeitgrenzen reißen. Dann den Test einzeln wiederholen.
- Ändert sich die Physik oder eine Strecke absichtlich, sind die Sollwerte neu zu erzeugen, siehe Kopf von `spiel-werte.mjs`.

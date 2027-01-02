# Inselrunde

Rennradfahren im Browser: Rolle per Bluetooth verbinden und losfahren, allein, gegen Rivalen oder mit Freunden.

**[App öffnen](https://tschowtschow.github.io/inselrunde/)**

## Was ist zu tun?

| Ich will … | Hier entlang |
| --- | --- |
| eine freie Aufgabe finden | [Offene Aufgaben ohne Zuständige](https://github.com/Tschowtschow/inselrunde/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) |
| sehen, woran gerade jemand sitzt | [Vergebene Aufgaben](https://github.com/Tschowtschow/inselrunde/issues?q=is%3Aissue+is%3Aopen+assignee%3A*) und [offene Pull Requests](https://github.com/Tschowtschow/inselrunde/pulls) |
| sehen, was zuletzt fertig wurde | [Übernommene Pull Requests](https://github.com/Tschowtschow/inselrunde/pulls?q=is%3Apr+is%3Amerged) |
| eine alte Arbeit wiederfinden | [Archiv der alten Branches](ARCHIV.md) |
| einen Fehler oder eine Idee festhalten | [Neue Aufgabe anlegen](https://github.com/Tschowtschow/inselrunde/issues/new/choose) |

Wie wir zusammenarbeiten, steht in [CONTRIBUTING.md](CONTRIBUTING.md).

## Lokal starten

Es gibt keinen Build-Schritt. Im Hauptordner einen kleinen Webserver starten und http://localhost:8000 öffnen:

```sh
python3 -m http.server 8000
```

Die Verbindung zur Rolle braucht einen Browser mit Web Bluetooth, zum Beispiel Chrome oder Edge.

## Wo liegt was?

Jede Datei beginnt mit einem Kommentar, der erklärt, was sie tut und wie `index.html` sie aufruft.

| Bereich | Dateien |
| --- | --- |
| Oberfläche, Fahrphysik, Bluetooth, Hauptschleife | `index.html` |
| Welt und Städte | `welt.js`, `welt-strassen.js`, `welt-deko.js`, `natur.js`, `beruehmt.js`, `beruehmt-daten.js`, `nordstadt.js`, `frankfurt.js`, `unterwasser.js`, `meerestiere.js`, `riff.js`, `publikum.js` |
| Tasten, Wischgesten, Karten zum Zoomen | `bedienung.js` |
| Schaltcontroller am Lenker (Zwift Click, Play, Ride), Tastentest, Diagnose | `schalter.js` |
| Fahrt als FIT-Datei für Garmin | `fit.js` |
| Fahrer, Räder, Trikots, Emotes | `fahrer.js`, `raeder.js`, `trikots.js`, `emotes.js` |
| Ladebildschirm, Shop-Kulisse | `ladebild.js`, `radladen.js` |
| Ladeansicht beim Ortswechsel, weiches Ein- und Ausblenden | `ortswechsel.js`, `weich.js` |
| Tiere | `tiere.js`, `tiere/` |
| Karriere und Rennen | `karriere.js`, `kampagne.js`, `kapitel.js`, `faehigkeiten.js`, `jochen.js`, `liga.js`, `rundfahrt.js`, `rennen.js` |
| Strecken und Streckenauswahl | `strecken.js`, `auswahl.js` |
| Trainings | `workouts.js`, Trainingsplan in `plan.js`, FTP-Tests in `ftptest.js`, Anpassung nach Rückmeldung in `mitwachsen.js`, Formkurve in `formkurve.js`, Leistungskurve und Fahrertyp in `leistungskurve.js` |
| Sammeln und Aufgaben | `album.js`, `aufgaben.js`, `stammfahrer.js`, `bergwertung.js`, `eastereggs.js`, `ereignisse.js`, `insel.js` |
| Crew: Anmeldung, feste Figuren, Begegnungen | `crew.js`, verschlüsselte Figuren in `crew/`, Werkzeug und Vorschau in `werkzeug/crew/` |
| Profi-Teams als seltene Begegnung | `profis.js`, Trikots in `trikots.js` |
| Testmenü: Zufallsereignisse von Hand auslösen (nur Crew) | `testen.js` |
| Freunde und Geist | `freunde.js`, `geist.js`, `abschnittsgeist.js`, `trystero.js` |
| Wetter je Gegend, Hitze, Trinken | `wetter.js` |
| Power-ups an Torbögen | `powerups.js` |
| Accounts und Fahrten löschen | `accounts.js`, `loeschen.js` |
| Grafikstufen und Leistung | `leistung.js` |
| Speicher zurückgeben: ferne Geometrie, Canvas nach dem Hochladen | `ressourcen.js` |
| Leistungstest: Orte, Grafikstufen, Auswertung | `leistungstest.js` |
| Automatische Tests: ausführen und was sie prüfen | [`tests/`](tests/README.md) |
| Stand für den Bericht des Leistungstests: Commit und Prüfsumme | `stand.js`, siehe unten |
| Weglassen, was hinter Hügeln liegt | `sicht.js` |
| Schriften Saira Semi Condensed und Yesteryear, frei nach OFL-1.1 | `schriften/` |
| Strava | [`strava-relay/`](strava-relay/README.md) |
| Skripte, die Dateien erzeugen | `werkzeug/` |

`tiere/`, `welt-strassen.js` und `beruehmt-daten.js` werden von Skripten in `werkzeug/` erzeugt. Bitte nicht von Hand ändern.

## Welcher Stand wurde gemessen?

Der Bericht des Leistungstests beginnt mit einer Kennung, zum Beispiel „Visual V2, Phase 2, Prüfsumme 1a2b3c4d, Commit abc123456 vom 2026-12-29 (visual-v2)“.

- Der Name steht als `VERSION` in `leistung.js`.
- Die Prüfsumme entsteht im Browser aus der geladenen Seite und den `?v=`-Nummern ihrer Skripte. Wer eine `.js`-Datei ändert, ohne die Nummer zu erhöhen, ändert auch die Prüfsumme nicht. Zu einem Commit nennt sie `node werkzeug/stand.mjs --pruef <Commit>`.
- Den Commit liefert `stand.js`. Vor dem Veröffentlichen, nach dem Erhöhen der `?v=`-Nummern und dem Einchecken, `node werkzeug/stand.mjs [Name]` aufrufen und die Datei als eigenen Commit nachreichen. Passt sie nicht mehr zur Seite, steht im Bericht „seitdem geändert“. Fehlt sie, steht dort „Commit unbekannt“, sonst ändert sich nichts.

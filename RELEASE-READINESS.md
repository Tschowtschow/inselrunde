# Phase 8: Release-Reife

Branch `release-readiness`, Grundlage Phase 7 (`86ecc76`, gesichert als `backup/engine-optimization-phase7`). `main`, `visual-v2` und `engine-optimization` sind unverändert. Die Tests stehen in [`tests/`](tests/README.md).

## Behoben

Alle Fehler gab es auch schon in der Version auf `main`.

| Schwere | Fehler | Commit |
| --- | --- | --- |
| P1 | Ein einzelner beschädigter Wert in Einstellungen, Plan oder Aufgaben verhinderte den Start | `bb4321c` |
| P1 | Ohne Speichererlaubnis des Browsers startete das Spiel nicht | `fd2c796` |
| P1 | HTML aus einer fremden Spielstand-Datei wurde in der Rangliste ausgeführt | `967bdef` |
| P1 | „Spielstand laden“ hinterließ bei vollem Speicher ein Gemisch aus zwei Ständen | `ff8ee15` |
| P1 | Ein zweiter offener Tab löschte Bestzeiten | `4b36afa` |
| P1 | WebKit (Engine von Safari) verschluckte Klicks auf der Startseite | `3688213` |
| P2 | Karte zum Springen war im niedrigen Querformat nur ein Streifen | `8b7ec93` |
| P2 | Trittfrequenz konnte beim Verbinden still fehlen, wenn Steuerbefehle dazwischenkamen | `7119d44` |
| P2 | Nach einem Grafikverlust blieb das Spiel stehen, ohne das Pausenmenü zu öffnen | `7083235` |

## Offen, alles P3

**Trainer** (Steuerung und Deutung der Daten ändert das, deshalb nur gemeldet)
- „Trennen“ schickt keinen flachen Befehl, ein Trainer könnte die Last behalten.
- Eine einzelne Ablehnung schaltet „Watt halten“ bis zum nächsten Verbinden ab.
- Ein verbundener, aber stummer Wattmesser zeigt 0 W, obwohl der Trainer Watt sendet.
- Leistung 0x7FFF gilt als 32767 W. Zu kurze Pakete erzeugen Konsolenfehler. Nach Funkstille bleibt die Trittfrequenz stehen.
- Verbindungsfehler zeigen teils englischen Browsertext.

**Mehrspieler** (Protokoll)
- Beim Losfahren sehen andere dich bis zu 10 m zu weit vorn, 10 bis 20 s lang.
- Wer die Seite schließt, bleibt für andere bis zu 12 s sichtbar.
- Überhöhte laufende Nummern in einer Nachricht lassen echte bis zu 12 s überhören.

**Daten**
- Ein Tab mit der alten Version, der noch offen ist, kann beim Update eine frische Bestzeit überschreiben. Alte Tabs vorher schließen.
- Einen vollen Speicher meldet das normale Speichern nirgends.
- Nach einer beschädigten Accountliste ist der zweite Account nicht mehr erreichbar, seine Daten bleiben.
- Der Strava-Relay wirft bei der Anfrage `null` einen Fehler, ohne Daten preiszugeben.

**Bedienung und Technik**
- Einige Tippziele sind kleiner als 40 px, bei 320×568 überlappen Teile.
- Reine Tastaturbedienung hält den Bildschirm nicht wach.
- Je Grafikverlust bleiben etwa 3,5 MB liegen.
- Offenes aus Phase 7 steht in `ENGINE-PHASE7.md`.

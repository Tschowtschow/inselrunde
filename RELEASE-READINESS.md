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

Erst in V2 entstanden und vor dem Merge behoben: Beim Losfahren und Anhalten drehten sich die Räder nicht mit (P3, nur Optik).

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
- Wer beim Update noch eine zwischengespeicherte alte Seite hat, kann höchstens etwa 10 Minuten lang einen Startfehler sehen. Neu laden hilft.

## Merge

- Jeder Merge in `main` geht über GitHub Pages von selbst live, erfahrungsgemäß nach etwa einer Minute. Browser behalten alte Dateien bis zu 10 Minuten.
- Als **Merge-Commit** übernehmen („Create a merge commit“), nicht als Squash oder Rebase. Nur so bleiben die Phasen in der Geschichte von `main` sichtbar und der Rückweg ist ein einziger Schritt.

## Rückweg

Ausgangsversion ist `98929da`, auf GitHub auch als `backup/vor-grafik-update-2026-12-29`.

1. Im gemergten Pull Request auf **Revert** klicken und den neuen Pull Request mergen. Oder im Terminal:
   ```sh
   git switch main && git pull
   git log --merges -1            # Merge-Commit von V2 nachsehen
   git revert -m 1 <Merge-Commit>
   git push origin main
   ```
2. Etwa eine Minute warten, Seite neu laden und einen Start prüfen.
3. Spielstände bleiben. Die alte Version liest alles, was die neue gespeichert hat, das ist getestet. Das Gelände wird einmal neu berechnet.
4. Für einen zweiten Anlauf zuerst den Revert zurücknehmen (`git revert <Revert-Commit>`), sonst übernimmt Git die alten Änderungen nicht noch einmal.

Kein Force-Push, kein Zurücksetzen von `main`. Ein einzelner Fehler lässt sich meist besser mit einem kleinen Pull Request beheben.

## Stände der Phasen

| Stand | Branch | Commit |
| --- | --- | --- |
| Öffentlich vor V2 | `backup/vor-grafik-update-2026-12-29` | `98929da` |
| Phase 1 Quick Wins | `backup/visual-v2-quick-wins-2026-12-29` | `4be8312` |
| Phase 2 Natur | `backup/visual-v2-phase-2-2026-12-29` | `703ea23` |
| Phase 3 Städte | `backup/visual-v2-phase-3-2026-12-30` | `7b17eb0` |
| Phase 4 Wasser | `backup/visual-v2-phase-4-2026-12-30` | `609cb8d` |
| Phase 4 samt Nachbesserung | `backup/visual-v2-final-2026-12-30` | `ae9ad4c` |
| Phase 5 Fahrer | `backup/visual-v2-phase-5-2026-12-30` | `e92e4d8` |
| Phase 6 Feinschliff | `backup/visual-v2-phase-6-2026-12-30` | `1cf9cd2` |
| RC1 | `backup/visual-v2-rc1` | `a662a16` |
| RC2 | `backup/visual-v2-rc2`, `visual-v2` | `4e6b840` |
| Phase 7 Engine | `backup/engine-optimization-phase7` | `86ecc76` |
| Phase 8 Release-Reife | `backup/release-readiness-phase8` | `c0a1db0` |
| Finaler Release-Kandidat | `backup/v2-release-candidate-2026-12-31` | Spitze dieses Branches |

## Kurze Testliste

- **PC:** Starten, fünf Minuten durch Stadt, Wald und unter Wasser fahren, Grafikstufe wechseln, Fahrt beenden. Bilder, Ton und Auswertung stimmen.
- **iPad:** „Losfahren“ und „Einstellungen“ antippen, in der Fahrt drehen, drei Minuten ohne Berührung fahren, App wechseln und zurück. Trainer geht dort im Browser nicht.
- **Bluetooth-Trainer** (Chrome oder Edge am PC): Dreimal verbinden, Watt und Trittfrequenz ablesen, Steigung spüren, „Watt halten“, ein Training, Trainer kurz stromlos machen, Last nach „Trennen“ notieren.
- **Mehrspieler** (zwei Haushalte): Gruppe über Link, Abstand vergleichen, gemeinsames Rennen, WLAN 30 Sekunden aus und wieder ein.

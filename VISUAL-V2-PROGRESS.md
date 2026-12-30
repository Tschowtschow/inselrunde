# Visual Overhaul: Arbeitsstand

Für die Wiederaufnahme nach einer Unterbrechung. Zuerst `git status`, die Branches `visual-v2-p*` und diese Datei ansehen. Ergebnisse und Messwerte stehen in `VISUAL-V2.md`.

## Stand

- **Branch:** `visual-v2`. `main` (`98929da`) und die öffentliche Version bleiben unberührt, kein Merge, kein Deployment
- **Phase 1 Quick Wins:** fertig, `4be8312`, Sicherung `backup/visual-v2-quick-wins-2026-12-29`
- **Phase 2 Natur und Landschaft:** fertig, Sicherung `backup/visual-v2-phase-2-2026-12-29`
- **Phase 3 Architektur und Städte:** fertig, Sicherung `backup/visual-v2-phase-3-2026-12-30`
- **Phase 4 Wasser und Unterwasserwelt:** fertig, Sicherung `backup/visual-v2-final-2026-12-30`
- **Phase 5 Fahrer und Animation:** freigegeben, in Arbeit
- **Phase 6 Feinschliff und Performance:** freigegeben, nach Phase 5

## Aktueller Auftrag: Phase 5 und 6 (freigegeben 2026-12-30)

Voller Wortlaut: Nachricht `cmsg_01DpHjgdGx23XZfEmSYQrkayXJ36fg7pB9tfVwQjEpQYGr` (Auftrag samt Ergänzung am Ende, die Vorrang hat). Kein Merge mit `main`, kein öffentliches Deployment, bestehende Sicherungen unverändert lassen. Am Ende Bericht mit 15 Punkten, dann auf Tims Abnahme warten.

- **Phase 5:** Fahrer- und Radmodelle, Tretbewegung an echter Kadenz, Haltungen und Wiegetritt, Kurvenneigung, Raddrehung, Mitfahrer nicht im Gleichtakt (günstig, große Gruppe am iPhone), Kamera ruhig, Kontaktschatten. Nur Darstellung, keine Physik, kein Multiplayer-Protokoll
- **Phase 6:** Opus-Prüfung der Phasen 2 bis 4. Licht und räumliche Tiefe (Schwerpunkt), Hafenstadt (Fassadentiefe, Sockel, charakteristische Stellen wie früher), Frankfurt-Dreiecke auf Mittel zurück auf etwa +8 %, Unterwasser-Tiefenwirkung, Main (auch abends nicht braun, nicht tropisch), Wasserfarben je Region, Ladezeit, Mobilstabilität, Grafikstufen, UI nur Lesbarkeit
- **Abschluss:** Regressionstests, Vergleich Original / Quick Wins / Final, Release Candidate `visual-v2-rc1`, private Vorschau davon als eigene Seite, Testanleitung PC und iPhone
- **Private Vorschau Phase 2 bis 4:** https://claude.ai/artifact/CEp4MJ8gQX9yWRxwtauDrS (Stand ae9ad4c), nicht überschreiben
- Riesenwald ist der Qualitätsmaßstab, Vegetationssystem nicht neu bauen

## Nächste Schritte

1. Vorher-Bilder der Fahrer, Opus-Analyse Animation und Opus-Review 2 bis 4
2. Sonnet-Umsetzung Phase 5 in Worktrees, Tests, Sicherung
3. Phase 6, Abschlussprüfung, Release Candidate

Phase 5 ist fertig (Sicherung `backup/visual-v2-phase-5-2026-12-30`). Phase 6 ist fertig (Sicherung `backup/visual-v2-phase-6-2026-12-30`). RC1 ist gesichert (`backup/visual-v2-rc1`), Bericht geschrieben. Offen: Abnahme durch Tim und Hardwaretests.

## Modelle

- Phase 1 und 2: Leitung und alle Agenten mit Opus
- Ab Phase 3: Leitung und Umsetzung Sonnet, Opus für Plan, schwierige Shader und Prüfung

## Entscheidungen

- `natur.js` hält die Werte je Landschaft (`l.natur`). Der Name beginnt absichtlich nicht mit `welt`, sonst würde das gespeicherte Gelände bei jeder Änderung neu berechnet
- Nähte `seed=…; // Naht` in `index.html` halten den Bauzufall fest. Zwischen den Nähten darf frei gewürfelt werden, dahinter verrutscht nichts. Nähte nie entfernen
- Die Baumform steckt in den letzten Bruchteilen der x-Koordinate (`formX`), Baummatrizen nicht runden
- Teure Shaderteile nur ab `Fein.detail>=2`
- `stand.js` nach dem letzten Commit mit `node werkzeug/stand.mjs visual-v2` neu schreiben

## Werkzeuge

Außerhalb des Repos im Projektordner `visual-v2/messung`: `natur.mjs` (feste Orte und Kameras), `vergleich.mjs` (Budget), `pruefen.mjs` (Strecken, Physik, Spielstände, Bedienung), `speicher.mjs`, `kontext.mjs`, `gruppe.mjs`, `schritte.mjs`, `start.mjs`. Städte: `stadt.mjs` mit `orte-stadt.json`.

## Offene Punkte

- Frankfurt auf Mittel über dem Dreiecksziel (Simse erst ab Hoch wäre die Stellschraube)
- Herbst: einzelne Bauschritte bis 95 ms
- Große Gruppe am Handy: Fahrer im Feld früher vereinfachen brächte auf Mittel weitere 20 % Dreiecke, das Aussehen muss jemand abnehmen (Phase 5)

## Ausstehende Hardwaretests

iPhone (Leistungstest, Frankfurt, Unterwasser, große Gruppe, Ultra, lange Fahrt), PC, Android, Safari, Firefox, echter Trainer.

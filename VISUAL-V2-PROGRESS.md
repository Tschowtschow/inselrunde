# Visual Overhaul: Arbeitsstand

Für die Wiederaufnahme nach einer Unterbrechung. Zuerst `git status`, die Branches `visual-v2-p*` und diese Datei ansehen. Ergebnisse und Messwerte stehen in `VISUAL-V2.md`.

## Stand

- **Branch:** `visual-v2`. `main` (`98929da`) und die öffentliche Version bleiben unberührt, kein Merge, kein Deployment
- **Phase 1 Quick Wins:** fertig, `4be8312`, Sicherung `backup/visual-v2-quick-wins-2026-12-29`
- **Phase 2 Natur und Landschaft:** fertig, Sicherung `backup/visual-v2-phase-2-2026-12-29`
- **Phase 3 Architektur und Städte:** fertig, Sicherung `backup/visual-v2-phase-3-2026-12-30`
- **Phase 4 Wasser und Unterwasserwelt:** freigegeben, nach Phase 3
- **Phase 5 Fahrer und Animation:** nicht freigegeben

## Nächste Schritte

1. Phase 4: Vorher-Bilder Wasser (Küste, Hafen, Fjord, Abend, Unterwasserstraße, Riff)
2. Opus: Plan für Wasser-Shader und Unterwasserwelt
3. Sonnet: Umsetzung in getrennten Worktrees, Prüfung, Sicherung
4. Abschlussbericht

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

iPhone (Leistungstest, große Gruppe, Ultra, lange Fahrt), PC, Android, Safari, Firefox, echter Trainer.

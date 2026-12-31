# Visual Overhaul V3 (Phase 9)

Stand: drei Pilotlandschaften auf dem Branch `visual-v3`, Ausgangspunkt ist die veröffentlichte V2 (`2b840a3`, gesichert als `backup/visual-v3-start-2026-12-31`). `main` ist unverändert. Der Stil wird erst nach Freigabe auf weitere Landschaften übertragen.

| Datei | Inhalt |
| --- | --- |
| `ART-DIRECTION.md` | Stilregeln, Paletten, Licht, Abnahme |
| `V3-TECHNIK.md` | Pilotanteil, Lader, Rückfall, Schalter `?v3=` |
| `v3.js` | Licht, Luft, Himmel, Straße der Piloten |
| `v3-assets.js`, `v3/` | Lader und übernommene Assets |
| `v3-stelvio.js`, `v3-hafen.js`, `v3-herbst.js` | die drei Piloten |
| `werkzeug/assets/` | Übernahme aus dem Asset-Repository, `liste-<gruppe>.json` nennt jedes Asset |

## Assets und Lizenzen

Alle Dateien liegen im Spiel, zur Laufzeit wird nichts von fremden Servern geladen. `v3/verzeichnis.json` nennt je Datei Quelle, Prüfsumme und Commit.

| Quelle | Umfang | Lizenz |
| --- | --- | --- |
| Asset Studio, [inselrunde-assets](https://github.com/TiTan0n/inselrunde-assets), Commit `b145ac7` | 111 Modelldateien, 33 Bildquellen | Eigenproduktion, KI-gestützt, laut `QUELLEN.txt` ohne Fremdassets, keine allgemeine Nutzungslizenz (`LicenseRef-Inselrunde-No-General-Grant`) |
| Poly Haven: `rocky_trail`, `forrest_ground_01`, `leafy_grass` | 6 Bilder | CC0 1.0 |

Verwendet sind aus der Wunschliste ST-002, HA-012, HA-013, HA-014, HA-015, HA-022, HE-001, GE-001, GE-012 und die drei ersten Pakete.

Neue Lieferung übernehmen: Asset-Repository klonen, `werkzeug/assets/liste-<gruppe>.json` ergänzen, `python3 -I werkzeug/assets/uebernehmen.py <Klon> <CC0-Ordner> [Gruppe]`.

## Änderungswünsche an das Asset Studio

| ID | Wunsch |
| --- | --- |
| ST-003 | Felswand als lange Module, etwa 20 × 10 m, flache Rückseite für 45°-Hänge, Bänder und tiefe Klüfte. Dazu ein Wandfuß mit Schutt |
| ST-002 | mehr Kontrast, senkrechte Klüfte |
| ST-001 | klarere, schneebedeckte Gipfel |
| ST-007 | grauer Kalkschutt (Platzhalter: `rocky_trail`) |
| ST-020 | buschige Latschenkiefer |
| ST-040 | Schneeoberfläche |
| GE-010 | dichte Fichte in drei Formen für den Nahbereich |
| GE-012 | niedrige, dichte Almpolster, trockene Halme weniger orange, feine Wiesenblumen |
| HE-001 | rundere, kompakte Zweigbüschel für Eiche und Ahorn in Gold, Braun, Gelbgrün |
| HE-010 | Eichenstamm mit Wurzelanlauf, Astpunkte entlang der Äste |
| HE-020, HE-021 | Farn und Strauch als räumliche Form statt Rosette |
| HE-022, HE-024 | Laubstreu als Atlas |
| HA-006, HA-007 | Ladenfront mit Innenraum und warmem Glas |
| HA-008 | Markise in Blauweiß oder einfärbbar |
| HA-030, HA-032 | knorrige Stämme, dichtere Oliven- und Zitruskronen |
| HA-033 | dichte, hängende Bougainvillea |
| HA-040 | Oleander rund, mit echten Blüten |
| HA-060 | Segelboot mit gewölbtem oder gerafftem Segel |
| HA-016, HA-017, HA-021, HA-046 | Bordstein, Baumscheibe, Kaikante, gelber Sonnenschirm |

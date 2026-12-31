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
| Asset-Repository [inselrunde-assets](https://github.com/TiTan0n/inselrunde-assets), Commit `5895793` | 302 Modelldateien, 99 Bildquellen | Eigenproduktion (ChatGPT Asset Studio und Claude), KI-gestützt, laut `QUELLEN.txt` ohne Fremdassets, keine allgemeine Nutzungslizenz (`LicenseRef-Inselrunde-No-General-Grant`) |
| Poly Haven: `rocky_trail`, `forrest_ground_01`, `leafy_grass` | 6 Bilder | CC0 1.0 |

Die Wunschliste umfasst 107 Assets, alle sind geliefert. Im Spiel sind 86 davon (Liste je Gruppe: `werkzeug/assets/liste-<gruppe>.json`). Nicht im Spiel:

| ID | Grund |
| --- | --- |
| ST-001 v2 | Gipfel blasser und weicher als die Bergkette des Spiels |
| ST-003 | im Hang entstehen schräge Platten und offene Enden, die Felsbänke des Spiels wirken plastischer. ST-002 dient dort nur als Nahdetail |
| ST-041, ST-046 | Aufwand zu groß für den Nutzen, am Pass gibt es kein Wasser |
| ST-052, HE-032, HE-034 | Gämse schwebte am Steilhang, Reh und Fuchs gibt es im Spiel schon, Eichhörnchen aus Fahrhöhe nicht zu sehen |
| HA-016 | Kante ging im Pflaster unter, der helle Bordstein bleibt |
| HA-031 | kahl, Blattkarten zu teuer |
| HE-015, HE-027, HE-028 | aus Fahrhöhe nicht erkennbar oder wie ein grauer Pfahl |
| HE-026 | nicht gebraucht |
| GE-011, GE-020 bis GE-024, GE-030, GE-031 | allgemeine Teile, in den Piloten von eigenen Formen abgedeckt; Reserve für weitere Landschaften |

Neue Lieferung übernehmen: Asset-Repository klonen, `werkzeug/assets/liste-<gruppe>.json` ergänzen, `python3 -I werkzeug/assets/uebernehmen.py <Klon> <CC0-Ordner> [Gruppe]`.

## Änderungswünsche an die Assets

| ID | Wunsch |
| --- | --- |
| ST-003 | ohne flache Platte am Fuß, geschlossene Enden, tiefe Klüfte und Bänke |
| ST-001 | kräftiger, blauer, schärfer, klarer Schnee |
| ST-002 | weniger warm, senkrechte Klüfte statt Rissnetz |
| ST-032 | niedriges Endstück |
| GE-012 | höhere, dichtere Büschel, auch von oben dicht |
| GE-010 | dichtere Zweigkarten |
| HA-020 | `COLOR_0` enthält Windwerte, Materialien ohne Namen |
| HA-009 | Ortgang in zwei Dachneigungen |
| HA-016 | hellere, klar abgesetzte Kante |
| HA-024 | größere Brocken |
| HA-033 | pinker (im Spiel umgefärbt) |
| HE-020 | dunklere, feinere Wedel (im Spiel umgefärbt) |
| HE-024 | größere, kräftigere Blätter |
| HE-030 | dunkleres Moos, mehr Struktur im Fels |
| HE-010 bis HE-013 | kleinere, rundere Blattbüschel für nahe Kronen |

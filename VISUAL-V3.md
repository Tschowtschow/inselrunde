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

Alle Dateien liegen im Spiel, zur Laufzeit wird nichts von fremden Servern geladen. `v3/verzeichnis.json` nennt je Datei Quelle, Prüfsumme und Commit (das Spiel lädt stattdessen die kleinen `v3/<gruppe>.json`).

| Quelle | Umfang | Lizenz |
| --- | --- | --- |
| Asset-Repository [inselrunde-assets](https://github.com/TiTan0n/inselrunde-assets), Commit `5895793` | 302 Modelldateien, 99 Bildquellen | Eigenproduktion (ChatGPT Asset Studio und Claude), KI-gestützt, laut `QUELLEN.txt` ohne Fremdassets, keine allgemeine Nutzungslizenz (`LicenseRef-Inselrunde-No-General-Grant`) |
| Poly Haven: `rocky_trail`, `forrest_ground_01`, `leafy_grass` | 6 Bilder | CC0 1.0 |

Die Wunschliste umfasst 107 Assets, alle sind geliefert. Im Spiel sind 87 davon (Liste je Gruppe: `werkzeug/assets/liste-<gruppe>.json`). Nicht im Spiel:

| ID | Grund |
| --- | --- |
| ST-001 v2 | Gipfel blasser und weicher als die Bergkette des Spiels |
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
| ST-003 | rundum geschlossene Stücke, dazu ein flaches Böschungsrelief (etwa 12 × 5 × 1,5 m, Ränder laufen flach aus) für steile Wände direkt an der Straße |
| ST-001 | kräftiger, blauer, schärfer, klarer Schnee |
| ST-002 | weniger warm, senkrechte Klüfte statt Rissnetz |
| ST-032 | niedriges Endstück |
| GE-012 | höhere, dichtere Büschel, auch von oben dicht |
| GE-010 | dichtere Zweigkarten |
| HA-020 | `COLOR_0` enthält Windwerte, Materialien ohne Namen |
| HA-009 | Ortgang in zwei Dachneigungen |
| HA-016 | hellere, klar abgesetzte Kante |
| HA-024 | größere Brocken |
| HA-033 | pinker (im Spiel umgefärbt), zwei bis drei weitere Rankenformen |
| HE-020 | dunklere, feinere Wedel (im Spiel umgefärbt) |
| HE-024 | größere, kräftigere Blätter |
| HE-030 | dunkleres Moos, mehr Struktur im Fels |
| HE-010 bis HE-013 | kleinere, rundere Blattbüschel für nahe Kronen |

Noch nicht in der Wunschliste, für das Asset-Studio gesammelt: Eiskiosk oder Imbisswagen für die Hafenpromenade.

## Phase 9A (Feinschliff nach Tims Rückmeldung)

Ausgangspunkt `9caff70`, gesichert als `backup/visual-v3-phase9a-start`.

- Stelvio: Die einfachen Bauten am Pass kamen aus `beruehmt.js` (`huette`, `chalet`) und wurden nie ersetzt. Jetzt steht dort ST-043 mit Scheune; fehlt die Asset-Gruppe, bleibt der Altbau. Felsbänder aus ST-003, Türme aus ST-005, Fichten in Gruppen, aufgelöster Schneerand.
- Hafenstadt: Palmen, Bougainvillea, Fassadenschatten, Promenade in Abschnitten.
- Herbstwald: Mischung und Farben der Bäume, abgesenkte Steine und Stämme.
- Offen: glatte Felswand direkt neben der Straße (Kilometer 7), Schneeflächen aus der Nähe, knapp verfehlter Dauertest (`dauer.mjs`). Die volle Testreihe folgt nach Tims Abnahme.

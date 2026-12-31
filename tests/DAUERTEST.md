# Dauertest `dauer-welt`: warum er in Phase 8 fehlschlug

**Ursache: Messmethode, kein nachgewiesenes Leck.** Das Spiel legt manche Dinge erst beim ersten Gebrauch an und behält sie. Wann, entscheidet der Zufall. Der Test legte ab Runde 2 eine Gerade durch vier Messpunkte und las Sprünge als Wachstum.

## Belege

Stand 2b840a3, 12 Runden, Erzeugungsorte mitgeschrieben. Die ersten fünf Runden wären durchgefallen: Texturen 6,2 je Runde (Grenze 3), Objekte 202 (Grenze 100).

| Was wächst | Ort | Verlauf |
|---|---|---|
| Texturen, 13 auf einmal in Runde 4 | Schafherde, `eastereggs.js` `flock`, je Schaf eine Knochentextur | einmalig |
| Objekte: 182 durch die Herde, 318 an Mitfahrern (Runde 2 bis 6) | Hände, Trinkflasche, Gel, Riegel: `fahrer.js` `wakeUp` und `act` | einmal je Körper |
| Formen | dieselben Teile und ihre gröberen Stufen, `leistung.js` | Essensteile wuchsen noch in Runde 12 |
| Objekte, auf und ab | wie viele Mitfahrer gerade in der Szene sind | Schwankung |

Mit 12 Runden waren die Vorräte nicht voll, die Steigung verteilte sich nur auf mehr Runden.

Deckel: Alles einmal ausgelöst, ergibt 32 Körper mit zusammen 2752 Objekten, 7 Begegnungen, 5 Profi-Teams und rund 2600 neue Formen. Ein zweites Auslösen legt 0 Formen, 0 Objekte und 0 Texturen an.

## Änderung

Nur Tests, nicht das Spiel.

- `fuelle()` in `dauer-mess.mjs` füllt die Vorräte vor der ersten Runde, zweimal. Das zweite Mal darf nichts Neues entstehen.
- Statt aller Objekte zählen `umgebung` (ohne Mitfahrer, Gegenverkehr) und `jeFahrer`.
- Grenzen je Runde enger: Formen 120 → 10, Texturen 3 → 2, Objekte 100 → `umgebung` 15 und `jeFahrer` 1.

## Gegenprobe

Lecks in Kopien des Spiels, alle drei fallen durch:

| Leck | Gemessen |
|---|---|
| Gelände wird beim Entfernen nicht freigegeben | Formen +743, Puffer +26 MB je Runde |
| je Ortswechsel ein Objekt mit Textur | Texturen +9 je Runde, zweites Füllen +8 |
| Essensteile werden immer neu gebaut | 2752 → 4352 Objekte beim zweiten Füllen |

Ohne Leck, zwei Standardläufe mit den endgültigen Grenzen: je 24 von 24, Formen 1,8 und 3,2, Texturen 0 und 0,3 je Runde.

## Grenzen

- Lecks unter den Grenzen, etwa ein bis zwei Texturen je Runde, bleiben unentdeckt.
- Neue Vorräte im Spiel gehören in `fuelle()`, sonst kann der Test wieder zufällig scheitern.
- Nicht geprüft: echte Grafikkarte, Safari, Stufe 0, 1, 3 und 4, Neubau von Mitfahrern in der Lobby.

# V3-Technik: gemeinsame Grundlage der Pilotlandschaften

`v3.js` stellt das globale Objekt `PILOT` bereit (nicht `V3`, so heißt in index.html schon `THREE.Vector3`). Es sagt, welche der drei Pilotlandschaften wo und wie stark gilt. Außerhalb sind alle Anteile 0, dann bleibt das Bild wie in V2.

## Für andere Module

| Aufruf | Bedeutung |
| --- | --- |
| `PILOT.bei(x, z)` | Anteile an einem festen Ort: `[stelvio, hafen, herbst, zusammen]`, je 0 bis 1. Für alles, was gebaut wird. Erst nach `PILOT.start` (gleich hinter `lands` in index.html), vorher 0. Überschreibt wie `lands` das gemeinsame `mixed` |
| `PILOT.hier` | dieselben vier Werte am Ort des Fahrers, weich nachgeführt. Für Dinge, die das ganze Bild betreffen |
| `PILOT.an`, `PILOT.mit('name')` | Schalter. Eigene Teile mit eigenem Namen abfragen, dann lassen sie sich einzeln abschalten |
| `PILOT.uniforms` | geteilte Uniforms: `v3P` (vec4, `hier`), `v3N` (vec4, Bodennebel: Höhe, Dichte je Meter, 1/Schichtdicke, Uhr), `v3W` (float, Straßennässe), `v3D` (Körnung 256², rg Neigung, b Korn, a Flecken) |
| `PILOT.ZEITEN` | Licht je Tageszeit und Pilot, dieselben Schlüssel wie `TIMES` |

In einem Material: `m.onBeforeCompile=s=>{s.uniforms.v3P=PILOT.uniforms.v3P; …}` und im Shader `uniform vec4 v3P;`. Das Objekt übergeben, nicht kopieren. `v3N` ist in Materialien mit Nebel im Vertexshader schon deklariert.
Feste Dinge richten sich nach `bei`, sonst ändern sie sich beim Vorbeifahren.

## Adresse
`?v3=aus` schaltet alles ab. `?v3=-strasse,-stimmung,-luft,-licht,-schatten,-strahlen` schaltet einzelne Teile ab.

## Was dahinter steckt
- **Farbstimmung** im Tonemapping-Baustein. Die Stärke steckt in `toneMappingExposure` (Belichtung + 8 × Stärke in 64steln), deshalb `R.toneMappingExposure` nur über `PILOT.belichtung(e)` setzen. Ein einfacher Wert unter 8 heißt: ohne V3-Stimmung (Porträts, Garage).
- **Licht**: `PILOT.licht` mischt `TIMES` und das Wetter. Beim Hineinfahren ruft `luftzug` dafür `light()` in kleinen Schritten auf.
- **Bodennebel**: im Nebel-Baustein, je Punkt gerechnet. Gilt für alle Materialien aus `THREE.ShaderLib` mit `fog`. Eigene ShaderMaterials bekommen ihn nur mit den Uniforms `v3N` und `luft`.
- **Bergketten** und Nebel am Horizont: im Material der Himmelskugel, nur im Streifen über dem Horizont.
- **Straße**: Attribut `pilot` (4 Byte je Punkt) an Straßenstücken in Pilotlandschaften. Fehlt es, liest der Shader (0,0,0,1), das zählt als 0.
- **Bankett**: die Randstreifen bekommen in den Piloten dasselbe Attribut `pilot`; `PILOT.bankett` macht daraus ein schmales, unregelmäßiges Band aus Kies und Grasbüscheln.
- **Himmel**: Die Uniform `pk` (nur tagsüber und bei klarem Wetter in den Piloten) zieht das Blau tiefer herunter und zeichnet klarere Wolken in die Himmelstextur.
- **Hafenwasser**: mit `v3P.y` kräftiger blau, zum Horizont heller.
- **Lichtbahnen**: ein Zeichenaufruf, nur bei Bodennebel im Herbstwald, ab Grafikstufe 2.

Keine zusätzlichen Vollbildpässe.

## Assets
Formen (`.bin.gz`) lädt das Spiel gepackt, ohne `DecompressionStream` die ungepackte `.bin`. Neben den Hauptgruppen gibt es `hafen2`, `stelvio2` und `herbst2`: sie folgen nach dem Aufbau und dürfen fehlen.

`v3-assets.js` stellt `ASSETS` bereit, die Benutzung steht im Kopf der Datei. Bilder und Formen liegen in `v3/`, je Pilot eine Gruppe, geladen erst beim Bedarf. Das Spiel liest je Gruppe `v3/<gruppe>.json` (ohne Herkunft, Fassung in `hole.v`). Quelle, Commit und Prüfsumme jedes Assets stehen in `v3/verzeichnis.json`, die das Spiel nicht lädt; `uebernehmen.py` schreibt beides.

Zweite Welle (kleinerer erster Download): Die Normalkarten der Hafenstadt beginnen als flacher 1×1-Platzhalter (gleiches Shaderprogramm). Ist das Spiel bedienbar und steht die Stadt 4 s, kommen sie nach (`ASSETS.welle()`), danach `hafen2`. Fehlt eine, bleibt der Platzhalter. `ASSETS.ruhig()` löst die Welle sofort aus und wartet sie ab.

Die Tierformen (`tiere/<art>.js`) lädt `tiere.js` erst, wenn ein Tier der Art näher als 480 m kommt (Herden: `zoo.laden` ab 480 m).

Neue Fassung übernehmen: Asset-Repository klonen, in `werkzeug/assets/liste-<gruppe>.json` den Pfad eintragen, dann
`python3 -I werkzeug/assets/uebernehmen.py <Klon> <CC0-Ordner> [Gruppe]`. Das Spiel braucht den Schritt nicht.
Boote, Schirme, Markisen und Karten mit `side: DoubleSide` zeichnen.

## Speicher und Reihenfolge beim Zeichnen

- Jede Landschaft gibt beim Verlassen frei, was nur sie braucht. Hafenstadt: Bilder, und die gebackenen Netze liegen ab 4200 m gepackt im Speicher (`lager` in `ressourcen.js`), unter 3900 m packt sie das Spiel wieder aus. Herbstwald: Bilder ab 2500 m, zurück unter 1500 m. Stelvio: Bilder, sobald im Umkreis von 5 km kein Stelvio liegt. Die Uniforms zeigen dann auf einfarbige Ersatzbilder. Neue Landschaften sollen es ebenso halten.
- `strassenNetz()` in `v3-hafen.js` darf nur die Straßen um die Stadt aufnehmen; die ganze Insel kostete rund 120 MB.
- Deckende Flächen zeichnet `reihe` in `index.html`: alles andere zuerst, dann der Boden, je Material von vorn nach hinten nach dem Mittelpunkt der Form. Teure Materialien können mit `material.userData.boden=1` ebenfalls ans Ende rücken.
- Im Kalkfels liest der Shader nur Richtungen mit Gewicht über 0,02; unter reinem Fels rechnet er weder Wiese und Schutt noch den alten Fels.

## Ladeverhalten und Rückfall

- Jede Datei aus `v3/` hat 30 s. `gruppe.bereit()` liefert erst `true`, wenn alle verlangten Bilder da sind, sonst verfällt die Gruppe und ein späteres `ASSETS.hole` lädt neu.
- Herbstwald: Beim Start werden nur `v3/herbst.json` und `v3/natur.json` gelesen (Astpunkte, daraus die Maße der fernen Bilder; höchstens 8 s, sonst bleibt der alte Wald). Formen und Bilder (Gruppen `herbst`, `gemeinsam`, `natur` (Fichten)) laden erst näher als 1500 m am Kasten des Herbstwalds, dann entstehen Nahbäume, Fernbilder, Steine und Unterwuchs; bis dahin fehlen die Herbstbäume in der Ferne. Scheitert das Laden, stehen für die Sitzung die Kugelbäume der übrigen Insel als Ersatz (ohne Unterwuchs und Gras im Herbstwald). Die Gruppe `herbst2` (Holzstapel, Hochsitz, Pilze) folgt danach und darf fehlen.
- Hafenstadt: erst alle Bilder, dann Aufbau in Schritten (noch unsichtbar), zuletzt auf einmal umschalten. Bei Fehlern bleibt die alte Stadt (Bildfehler: neuer Versuch nach 60 s).
- Stelvio: Alte Planken, Pfosten, Brocken und Gras stehen, bis alles geladen ist (`STELVIO.teile`, `STELVIO.vorlaeufig`). Fels-Shader, Bergketten und Schneewälle hängen an `stDa`.
- Unabhängig von den Assets bleiben auch beim Rückfall: Licht, Stimmung, Himmel, Straße und die Geländeformen.
- Hafenbecken: `ground()` behält bis 10 m neben der Straße die alte Höhe (`HAFEN.zurueck`), `HAFEN.tiefer` ist der Rest zur alten Höhe.
- Prüfen: `node robust.mjs <Spielordner> <Ausgabe> 404|einzeln|haengt|gut|hoehen` (Arbeitsordner, nicht im Repository).

## Ruhige Fahrt: Einblenden, Ladeansicht, Uploads, Bildrate

- **Weiches Erscheinen** (`weich.js`): Was im Bild auftaucht, verschwindet oder die Stufe wechselt, blendet über ein Punktmuster im Shader, auch im Schatten. Es gibt keine Transparenz und keinen Zusatzpass. Jedes Material bekommt dafür einen Zwilling, `vorrat()` übersetzt ihn vorab.
- **Vorausladen:** `wegVor` in `index.html` ordnet die Bauaufträge nach dem Abstand zum Auge und zu den Punkten, an denen der Fahrer in 5, 10 und 20 s ist. Was gebaut und entfernt wird, hängt weiter nur am Auge, der Speicher wächst also nicht.
- **Ladeansicht** (`ortswechsel.js`): erscheint nach einem Sprung über 250 m. Sie geht nach Umgebung, Assets, Shadern, Texturen und Probebildern von selbst, spätestens nach 30 s. Simulation und Trainer laufen weiter, nur der Leistungsregler pausiert. `LADEANSICHT=false` schaltet sie ab.
- **Uploads:** Bewegte Instanzpuffer laden nur ihren benutzten Teil hoch, `teilweise(puffer, bis, von)` in `leistung.js`. Passanten ab 16 m bekommen 30 (gehend) oder 10 (sitzend, stehend) neue Haltungen je Sekunde.
- **Straße in Kehren:** `bogen_` in `index.html` setzt Zwischenpunkte, wo die Linie stark knickt. Das gilt nur für das Bild. Die Streckenlinie (`at`, `dirAt`) mit Länge, Höhen und Bestzeiten bleibt ein Vieleck. Fahrer, Mitfahrer, Kamera und alles, was sichtbar auf der Straße steht, nehmen `bahn` und `bahnDir`, dieselbe Linie wie `bogen_`. Für Linien neben der Straße gibt `bogen_` als fünften Wert die Krümmung mit, `innen(o, k)` macht daraus den Abstand, bei dem sich innen nichts überschlägt. Innen stehen bei weniger als rund 8 m Halbmesser keine Planken.
- **Bildrate:** `leistung.teiler(hz, soll)` bestimmt, jedes wievielte Bild des Bildschirms gezeichnet wird. Glättungen im Spiel rechnen mit `dt`, nie mit festen Anteilen je Bild. `tests/bildrate.mjs` prüft das.
- **Kamera in Kehren:** `hinterher` zieht den Blickpunkt in engen Kehren näher heran und mittelt die Richtung. `freieSicht` hebt die Kamera über Hänge zwischen ihr und dem Fahrer.
- **Einblenden über die Entfernung:** Große Netze blenden in `weich.js` zwischen 70 und 97 % ihrer Reichweite ein. Verteilte Stücke (Planken, Felsen, Büsche) tragen das Attribut `weit` und wachsen heran. Reichen die Plätze einer Sorte nicht, rückt ihre Grenze als `kappe` nach innen, statt dass beliebige Stücke fehlen.
- **Sichtweite:** `fernrohr()` gibt Geräten ab Stufe 3, die kein Handy oder Tablet sind, 1,7-fache Reichweite für kleine und mittlere Dinge.
- **Arbeit je Bild:** Was alle halbe Sekunde neu bestimmt wird, läuft über `halbe` in Schritten von höchstens 1,5 ms je Bild. Vor dem Losfahren zeichnet `sanft.vormalen()` jedes Material einmal, denn das erste Zeichnen eines Shaders kostet bis zu 100 ms.
- **Messen ohne Grafikkarte:** `node werkzeug/lokal/trocken.mjs <Ordner> <Orte> <Sekunden> <Stufe>` zählt Sprünge, Uploads, Shader und Speicher. Bildzeiten sagt es nicht voraus.

## Boden, Brücken und Plätze: damit nichts ineinander hängt

Alles in `index.html`, es gilt für die Welt außerhalb der Hauptinsel (Felder von 450 m, Raster 9 m).

- `ground(x,z)` liefert die Höhe der gezeichneten Dreiecke (`flach_`), nicht mehr den Mittelwert der vier Ecken. An Steilhängen lagen beide bis 8 m auseinander, Felsen und Büsche schwebten oder steckten im Boden.
- In engen Kehren bekommen die Zellen ein Raster von 2,25 m (`e.f`, gebaut in `detailG`). Der Boden folgt dort der sichtbaren Straßenlinie aus `bogen_` und bleibt 12 cm unter dem Asphalt. Felder mit solchen Zellen haben einen eigenen Index, der für alle Entfernungen gilt (`g.userData.eng`).
- `UEBER` nennt die Stellen, an denen eine Straße über eine andere führt, `ueber` baut dort Platte, Brüstung und Widerlager. Sa Calobra hat seine eigene Brücke in `beruehmt.js`.
- `KREUZ` nennt neun Stellen, an denen sich Straßen ohne Abzweig auf fast gleicher Höhe kreuzen (0,3 bis 0,9 m Unterschied). Dort stehen keine Pfosten und Planken auf der anderen Fahrbahn. Die Stufe selbst bleibt, weil sie nur mit einem anderen Höhenprofil verschwindet.
- Häuser in `MARKEN` stehen mit ihrer Mitte auf dem Boden und haben nur 0,6 bis 1 m Sockel. Neue Plätze brauchen ebenen Boden: unter der Grundfläche höchstens 1,5 m Unterschied.

# Phase 7: Engine-Architektur und Leistung

Branch `engine-optimization`, Grundlage RC2 (`4e6b840`, gesichert als `backup/visual-v2-rc2`). `main` und `visual-v2` sind unverändert.

## Warum das iPhone abstürzte

iOS beendete den Prozess der Webseite an seiner Speichergrenze von rund 1,5 GB. Es war kein Fehler der Grafik. Der User-Agent nennt auf neuen iPhones eine alte iOS-Version, er ist eingefroren.

Mit Phase 7 lief der Leistungstest auf einem iPhone von Gering bis Hoch vollständig durch. Sehr hoch und Ultra sind dort nicht geprüft.

## Was sich geändert hat

- **Speicher:** Bildquellen von Texturen werden nach dem Hochladen verkleinert oder freigegeben und nach einem Grafikverlust wiederhergestellt (`fluechtig`, `schone`). Quellgeometrien der Städte, die Tabelle der Orte sowie überflüssige Stencil-, Tiefen- und Zwischenpuffer werden freigegeben. Der Baumatlas hat 8 statt 16 Bit.
- **Obergrenze für Geometrie:** `ressourcen.js` lädt lange nicht gezeichnete Formen aus der Grafikkarte (32 MB Handy, 64 MB Tablet, 160 MB PC). Beim nächsten Zeichnen kommen sie von selbst zurück.
- **Landschaftsaufbau:** Wald, Straßen und Frankfurt entstehen in feineren Schritten und mit weniger Rechenarbeit. Ein Straßenstück, das noch entsteht, wird nicht weggeräumt.
- **Zeichnen:** Straße zuerst, Himmel zuletzt. Neue Objekte außer Reichweite beginnen unsichtbar.
- **Automatik (`leistung.js`):** pendelt bei kurzen Stockungen nicht mehr und bleibt nach kurzer Last nicht ganz unten hängen.
- **Fehler:** Ein Fehler in einem Modul oder Bauschritt hält das Bild nicht an. Er steht in der Konsole und im Bericht des Leistungstests.
- **Diagnose:** Nach einem Abbruch nennt die Startseite, wie weit der Leistungstest kam. Zum Eingrenzen: `?ohne=schatten,wasser,unterholz,fernwald,stadtdetails,glatt` und `?stufen=hoch`.

## Gut zu wissen

- Wie viele Bäume, Büsche und Tiere wo stehen, hängt seit jeher leicht davon ab, in wie vielen Schritten gebaut wird. Gegen RC2 weichen Zählung und Bilder deshalb minimal ab (unter 1 % der Bäume, mittlere Bildabweichung höchstens 0,52 von 255). Strecken, Höhen, Felder und Netze sind gleich.
- Der Schlüssel des gespeicherten Geländes ändert sich. Der erste Start rechnet das Gelände einmal neu. Spielstände betrifft das nicht.
- `verschweissen` in `leistung.js` liest bei drei Steinformen die Normalen mit falscher Schrittweite. Die Korrektur änderte das Bild gegenüber RC2 und ist deshalb nicht enthalten.
- Städte werden nie entladen. Das ist die größte Reserve, falls der Speicher am Handy noch nicht reicht.
- three.js bleibt bei r160 mit WebGL 2. Ein Wechsel zu WebGPU oder Babylon.js hilft gegen den Speicherabsturz nicht, und die eigenen Shader-Anpassungen wären neu zu schreiben.

# So arbeiten wir zusammen

Zwei Orte zählen: **Issues** sagen, was zu tun ist, und **`main`** ist der Stand der App. Jeder Merge in `main` geht nach kurzer Zeit live.

## Ablauf

1. **Aufgabe nehmen.** Such dir ein [freies Issue](https://github.com/Tschowtschow/inselrunde/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) oder leg eins an und trag dich unter „Assignees“ ein. So sehen die anderen, dass du dran bist.
2. **Branch von `main` abzweigen.** Eine Aufgabe, ein Branch. Der Name sagt, worum es geht, zum Beispiel `strava-upload`.
3. **Pull Request gegen `main` öffnen**, gern früh als Entwurf. Mit `Closes #12` in der Beschreibung schließt sich das Issue beim Merge von selbst.
4. **Nach dem Merge den Branch löschen.** Über den Pull Request lässt er sich jederzeit wiederherstellen.

## Damit wir uns nicht in die Quere kommen

- **Kleine Pull Requests, bald gemergt.** Fast alles berührt `index.html`. Je länger ein Branch offen bleibt, desto mehr Konflikte gibt es dort.
- **Vor größeren Umbauten Bescheid geben**, am besten im Issue. Das gilt vor allem für `index.html` und `fahrer.js`.
- **Versionsnummern:** Wer eine `.js`-Datei ändert, erhöht in `index.html` die Nummer hinter `?v=`, sonst zeigt der Browser die alte Datei. Diese Zeilen geraten oft in Konflikt. Dann alle Skriptzeilen beider Seiten behalten und eine neue, höhere Nummer setzen.
- **Neue Skripte:** Fehlt ihre Zeile in `index.html` nach einem Konflikt, kommt oft keine Fehlermeldung, es fehlt nur die Funktion.

## Labels

| Label | Bedeutung |
| --- | --- |
| `bug` | etwas ist kaputt |
| `enhancement` | neue Funktion oder Verbesserung |
| `testen` | ist gebaut, muss aber am echten Gerät geprüft werden |
| `technik` | Aufräumen am Code, in der App nicht sichtbar |
| `wichtig` | als Nächstes dran |

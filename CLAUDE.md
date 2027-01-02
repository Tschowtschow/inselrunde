# Hinweise für Claude

- Der aktuelle Stand liegt auf `main`. Branches von `main` abzweigen, Pull Requests gegen `main` öffnen.
- Zusammenarbeit, Labels und typische Konflikte: `CONTRIBUTING.md`. Welche Datei wofür da ist: `README.md`.
- Vor neuer Arbeit die offenen Issues und Pull Requests ansehen, ob schon jemand daran sitzt. Gibt es ein passendes Issue, im Pull Request mit `Closes #…` verknüpfen.
- Texte in der App, Commits und Pull Requests sind auf Deutsch.
- Lokal messen ohne Vorschau: `werkzeug/lokal/` (`paket.sh` baut das Testpaket für Windows, Anleitung darin). Neue Messungen zur Flüssigkeit mit dem Fahrbenchmark machen, der alte Leistungstest wartet nach jedem Sprung, bis alles gebaut ist, und sieht Ruckler beim Nachladen darum nicht.

## Übergabepaket am Ende jedes größeren Arbeitsauftrags

Eine ZIP-Datei `inselrunde_phase-[Phase]_[Datum]_handover.zip` mit:

1. `01_BERICHT.md`: Zusammenfassung, Auftrag und Ziele, Änderungen, Ergebnisse, Architekturentscheidungen mit Begründung, verworfene Ansätze, bekannte Probleme, offene Entscheidungen, nächste Schritte
2. `02_TECHNIK.md`: technische Einzelheiten, geänderte Dateien und Funktionen, Abhängigkeiten, Risiken, wichtige Codeausschnitte
3. `03_TESTS/`: Ergebnisse und Rohdaten, Leistung und Speicher, Vorher und Nachher, fehlgeschlagene und ausstehende Tests, jeweils als gemessen, simuliert oder geschätzt gekennzeichnet
4. `04_BILDER/`: vorhandene Vergleichsbilder
5. `05_GITHUB.md`: Branch, Ausgangs- und Endcommit, Zwischencommits, Sicherungen, Rückweg, Pull Requests, Stand von Merge und Veröffentlichung
6. `06_OFFENE_AUFGABEN.md`: priorisiert, mit fehlenden Assets, Gerätetests, Fehlern und Entscheidungen
7. `07_TESTANLEITUNG.md`: konkrete Schritte, Geräte, Einstellungen, erwartete Ergebnisse
8. `08_CHATGPT_KONTEXT.md`: eigenständige kurze Übergabe für einen anderen KI-Assistenten, mit Punkten für eine Zweitmeinung

Vorhandenes wiederverwenden, nichts nur für das Paket neu testen oder rendern, kein ganzer Export des Repositorys. Keine Zugangsdaten, privaten Adressen oder personenbezogenen Daten. Das Paket kommt nicht ins Repository. Die Abschlussmeldung nennt nur: kurze Zusammenfassung, Link zum Paket, nächste Schritte, nötige Entscheidungen.

# Strava verbinden

Die Inselrunde ist eine öffentliche Seite ohne eigenen Server. Strava verlangt beim Anmelden aber ein geheimes
Kennwort, das Client Secret. Deshalb steht es in einem kleinen Vermittler bei Cloudflare und nie in diesem Repo.

Voraussetzung ist ein bezahltes Strava-Abo, denn Strava gibt den API-Zugang seit Juni 2026 nur noch damit frei.
Ohne Abo geht es auch: Der Knopf „Zu Strava“ an der Fahrt speichert die Datei und öffnet https://www.strava.com/upload/select.

1. **Strava-App anlegen** auf https://www.strava.com/settings/api. Bei „Authorization Callback Domain“
   `tschowtschow.github.io` eintragen, ohne https und ohne Pfad. Client-ID und Client Secret offen lassen.
2. **Vermittler anlegen** auf https://dash.cloudflare.com unter Workers & Pages > Create application. Das
   Repo `inselrunde` importieren, als Branch `main` und als Root Directory `strava-relay` angeben, dann Deploy.
3. **Zugang eintragen**: im neuen Worker unter Settings > Variables and Secrets zwei Einträge vom Typ Secret
   anlegen, `STRAVA_CLIENT_ID` und `STRAVA_CLIENT_SECRET`, und speichern.
4. **In der App verbinden**: Fahrten > Adresse des Vermittlers (`https://inselrunde-strava.….workers.dev`)
   eintragen und auf „Mit Strava verbinden“ tippen.

Strava stellt 2027 die Adresse seiner Schnittstelle um. Dafür gibt es im Worker die optionalen Einstellungen
`STRAVA_API` und `STRAVA_TOKEN_URL`, am Code muss sich dann nichts ändern.

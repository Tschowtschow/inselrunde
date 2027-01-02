#!/bin/sh
# Baut das Testpaket für Windows: sh werkzeug/lokal/paket.sh <Commit Ausgangsstand> <Commit verbessert> <Ziel.zip>
set -e
hier=$(cd "$(dirname "$0")" && pwd); wurzel=$(cd "$hier/../.." && pwd); t=$(mktemp -d); o="$t/inselrunde-lokaltest"
mkdir -p "$o/ausgang" "$o/verbessert"
git -C "$wurzel" archive "$1" | tar -x -C "$o/ausgang"; git -C "$wurzel" archive "$2" | tar -x -C "$o/verbessert"
for d in ausgang verbessert; do rm -rf "$o/$d/tests" "$o/$d/werkzeug" "$o/$d/strava-relay" "$o/$d"/*.md "$o/$d"/.git*; done
cp "$hier/start.bat" "$hier/server.ps1" "$hier/messung.js" "$hier/LIESMICH.txt" "$o/"
z=$(realpath -m "$3"); rm -f "$z"; (cd "$t" && zip -qr9 "$z" inselrunde-lokaltest); rm -rf "$t"; ls -l "$z"

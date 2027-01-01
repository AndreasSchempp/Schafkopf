# Schafkopf-Tabelle

Abrechnungs-Web-App für einen Schafkopf-Stammtisch (Patrick, Thomas, Alex, Andi; fast immer 4 Spieler).
Oberfläche und Commit-Texte auf Deutsch. Details zu Ordnern, Build und Tests: `dev/README.md`.

## Regeln für Änderungen

- Nur `dev/src/app.html` bearbeiten. `index.html` entsteht ausschließlich über `python3 dev/build.py --release`.
- Vanilla JS, eine Datei, keine Frameworks, keine Build-Abhängigkeiten außer Python 3.
- Alle gemeinsamen Daten gehören in Firestore (`rooms/<raum>/games|rounds|meta/settings|trash|backups|log|feedback`). Auf dem Gerät nur persönliche Einstellungen.
- Jede Version: `APP_V` erhöhen, `RELNOTES` ergänzen, Test `dev/tests/test_vNN.js` schreiben, `node dev/run-tests.js` muss komplett grün sein.
- Gestaltung ruhig und minimalistisch; Schriftgrößen aus den vorhandenen CSS-Variablen (`--fs-*`), Hell- und Dunkelmodus prüfen, 390 px Handybreite.
- Reiter: Spielen (Eingabe) · Abend (heutiger Stand, Spielzettel, Abrechnung) · Historie (frühere Abende) · Auswertung (Statistik über alle Abende) · Mehr (Einstellungen).

## Spielregeln, die die App abbildet

Tarife je Spielart, Laufende, Schneider/Schwarz (auch angesagt), Tout ×2, Sie ×4, Klopfen (einmal), Stoß und Retour je ×2,
Ramsch und Durchmarsch, „Über Kreuz“, Strafen. Abrechnung je Runde: Saldo, auf volle Euro aufrunden, Platz-Zuschlag
(Letzter 4 €, Vorletzter 3 €, davor 2 €, Erster 0 €), bei Gleichstand zählt der schlechtere Platz.

## Release

`python3 dev/build.py --release`, dann committen und auf `main` pushen (GitHub Pages).

## Mitentwickeln

- `main` ist sofort live: Jeder Push erscheint nach etwa einer Minute auf allen Handys. Mitentwickler arbeiten deshalb auf einem eigenen Branch (`name/thema`) und stellen einen Pull Request. Andi prüft und führt zusammen.
- Vor dem Pull Request: `node dev/run-tests.js` komplett grün, im Pull Request kurz beschreiben, was sich ändert und wie man es ausprobiert.
- Versionsnummer: `APP_V` erst kurz vor dem Zusammenführen festlegen, auf die nächste freie Nummer nach dem aktuellen `main`. Haben zwei Branches dieselbe Nummer, zählt der spätere hoch und benennt RELNOTES-Eintrag und Test `test_vNN.js` passend um.
- `index.html` und `sw.js` im Branch nicht mitbauen. Das Release (`build.py --release`) entsteht erst nach dem Zusammenführen auf `main`, sonst gibt es Konflikte in der erzeugten Datei.
- Vor Arbeitsbeginn den Branch auf den neuesten `main` bringen, damit sich Änderungen an der einen großen `app.html` nicht überschneiden.
- Firebase-Zugangsdaten und Kalender-Lösungen gehören nie ins Repo, auch nicht in Pull Requests oder Kommentare. Die Tests laufen ohne Firebase. Änderungen an `firestore.rules` überträgt Andi von Hand in die Firebase-Konsole.

## Schafkopf-Kalender (`kalender/`)

- 31 Türchen für Januar 2027, Spieler Alex, Patrick, Thomas, Andi. Die Rätsel steigen von mittel (1 bis 10) über schwer (bis 21) bis sehr schwer. Je Rätsel zählt die erste Antwort, verpasste Türchen bleiben offen.
- `raetsel.js` ist verpackt. **Andi spielt selbst mit: Lösungen nie im Chat, in Commits oder in anderen Dateien nennen.**
- Ablauf: `suchen.js` (Funde) → `nachzaehlen.js` (frisch gezählt) → Auswahl mit Erklärungen → `packen.js`. Zwischendateien enthalten Lösungen und gehören nicht ins Repo.
- `baue.py ZIEL` legt die Vorschau samt Dateien aus `bots/` in einen Ordner. Tests: `node --test kalender/kalender.test.js`.
- Login mit Name und PIN, gemeinsame Antworten im Firebase-Raum der Tabellen-App (`speicher.js`, Regeln in `firestore.rules`, Bereiche `kal...`). Vorschau ohne Netzspeicher: `?vorschau` oder als Artefakt.
- Am Tisch sitzen Alex, Patrick, Thomas, Andi. Wer eingeloggt ist, ist "Du". In Erklärungen stehen die Mitspieler als {1}, {2}, {3} und ohne er/sie.
- Zwei Proberätsel bleiben dauerhaft und zählen nicht.
- Noch offen: Challenge in der Seite (die Regeln dafür stehen schon in `firestore.rules`).

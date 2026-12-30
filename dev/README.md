# Schafkopf-Tabelle – Entwicklung

Die App ist eine einzige HTML-Datei ohne Framework. Online läuft sie unter
https://andreasschempp.github.io/Schafkopf/ und speichert alle Daten in Firebase
Firestore (Projekt „Schafkopf-Liste“, Bereich `rooms/<Raumcode>/`).

## Ordner

| Pfad | Inhalt |
|---|---|
| `dev/src/app.html` | **Quellcode** – hier wird geändert |
| `dev/src/head.html` | Kopf der Einzeldatei (Meta, Icons) |
| `dev/build.py` | baut beide Varianten nach `dev/build/` |
| `dev/tests/` | Playwright-Tests (je ein Skript, Ausgabe „BESTANDEN n FEHLER m“) |
| `dev/run-tests.js` | baut und startet alle oder einzelne Tests |
| `index.html` | **ausgelieferte Online-Version** (wird von `build.py --release` erzeugt, nie von Hand ändern) |
| `sw.js` | Service Worker; Cache-Name wird bei jedem Release hochgezählt |
| `firestore.rules` | Sicherheitsregeln, von Hand in die Firebase-Konsole kopieren |
| `erklaert/` | Präsentation: wie die App entstand und funktioniert (eigene Seite, unabhängig vom Build) |

## Einrichten

```bash
cd dev
npm install
npx playwright install chromium
```

## Arbeiten

```bash
cd dev
python3 build.py              # bauen
node run-tests.js             # alle Tests (dauert einige Minuten)
node run-tests.js v65 round   # nur Tests, deren Dateiname das enthält
python3 build.py --release    # index.html + sw.js für die Veröffentlichung erzeugen
```

## Ein Release

1. In `dev/src/app.html` die Versionsnummer `APP_V` um eins erhöhen.
2. Ganz oben in `RELNOTES` einen Eintrag für die neue Version anlegen (wird einmalig als „Neu in Version …“ gezeigt).
3. Für neue Funktionen einen Test `dev/tests/test_vNN.js` anlegen.
4. `node run-tests.js` – alles muss grün sein.
5. `python3 build.py --release`, dann committen und pushen. GitHub Pages ist nach etwa einer Minute aktuell, die Handys zeigen den Update-Hinweis.

## Testmodus

Tests setzen vor dem Laden `window.__SK_TEST=true` (lokaler Speicher, keine Pop-ups) und bei Bedarf
`window.__SK_NAV=true` (Reiter aktiv). Über `window.__SK.get('games')`, `get('rounds')`, `get('settings')`
lässt sich der Zustand prüfen.

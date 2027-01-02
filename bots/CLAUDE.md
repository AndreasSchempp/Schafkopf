# Schafkopf-Bots

Vier Bots spielen Schafkopf nach den Hausregeln des Stammtischs. Dieser Ordner ist unabhängig von der
Tabellen-App: Hier gelten die Regeln dieser Datei, die App-Dateien (`index.html`, `dev/`) bleiben unverändert.
Aus `dev/src/app.html` lesen nur die Tests, um Tarife und Rechnung abzugleichen.

## Zusammenarbeit

- Andi will dabei lernen und arbeitet nur am Handy: einfache Sprache, kurze Texte, nichts verlangen, was einen PC braucht.
- Immer nur **eine Etappe** umsetzen. Danach in höchstens 5 Sätzen erklären, was warum gebaut wurde, und auf das Okay warten.
- Offene Regelfragen vor dem Bauen klären, nicht raten.
- Code, Kommentare und Commits auf Deutsch. Vanilla JS (ES-Module), keine Abhängigkeiten.
- Tests: `cd bots && npm test`. Alles muss grün sein.

## Eisernes Gesetz: Bots sehen nie fremde Karten

- Ein Bot ist eine Funktion `(sicht, optionen) => aktion`. Er bekommt **nie** das `Spiel`-Objekt, nur `spiel.sicht(eigenerPlatz)`.
- `sicht` enthält die eigene Hand und was offen am Tisch liegt. Neue Felder dort nur mit Test in `tests/spiel.test.js`.
- Auch indirekt nichts verraten: Der Partner im Sauspiel bleibt geheim, bis die Rufsau liegt; Bots tauschen untereinander nichts aus.
- Auch die Oberfläche verrät nichts: Ein „Weiter“ auf die Stoßfrage wird nie angezeigt (`Partie.schritt`), sonst sähe man, wer Gegner ist.
- Der Löser (`src/loeser.js`) rechnet mit offenen Karten, aber nur als Gegenprobe in `raetsel-suchen.js`. Bots, Spieltisch und Handy-Seite benutzen ihn nie (Test in `tests/loeser.test.js`). Die Rätselseite zeigt vor der Antwort nur `spiel.sicht(0)` (Test in `tests/raetsel.test.js`).
- Die Startzahl des Mischens gehört nicht in die Sicht (daraus ließen sich alle Karten berechnen).

## Etappen

1. **Regelwerk mit Tests** – fertig
2. **Zufalls-Bot** – fertig; würfelt unter den erlaubten Aktionen, dient als Vergleich
3. **Regel-Bot** – fertig; spielt nach Faustregeln, Spielweise je Bot einstellbar (`REGEL_SPIELWEISE`, `CHARAKTERE`)
4. **Solo-Auswertung** – fertig; misst, ab wann Solo, Wenz und Geier mehr bringen als Sauspiel oder weiter, mit Grafikseite
5. **Handy-Seite** (`index.html`), in vier Schritten, nach jedem auf das Okay warten:
   a. **Blatt-Prüfer** – fertig, auch mit Foto (`src/ui/foto.js`)
   b. **Gegen drei Bots spielen** – umgesetzt, wartet auf Okay; der Mensch bekommt wie die Bots nur `sicht`. Auf seinem Platz kann jederzeit ein Bot übernehmen (`src/bots/auswahl.js`, `Partie.botZug`)
   c. **Rätsel** – umgesetzt, wartet auf Okay; nur verdeckt und nur aus der ersten Runde, drei Kapitel: Was sagst du an?, Du spielst, Du spielst dagegen. Offene Endspiele und ganze Spiele hat Andi verworfen (bis Commit 486bfa7 vorhanden)
   d. Regeln und Spielweisen einstellen

6. **Trainer** – erster Schritt umgesetzt, wartet auf Okay: der **Rückblick** nach jedem Spiel. Andi spielt etwa 20 Spiele und tippt „Sehe ich anders“, wenn er anderer Meinung ist. Danach, mit Andis Okay, umgesetzt: **Deine Fehler** im Reiter Rätsel. Mitzählen und Selbstspiel sind offen. Ansagen beurteilt er nicht: Dort war kein Vorteil messbar. Seit der vierten Prüfung mit den starken Bots (206 Testspiele, unabhängig nachgerechnet): 42 statt 61 Hinweise, alle 42 hielten stand, vorher 47 von 61.

7. **Stärkere Bots** – jeder Schritt braucht ein Okay:
   a. **Denk-Bot** – umgesetzt, wartet auf Okay; gemessen +4,5 Cent je Spiel und Bot (±1,5) gegen Regel-Bots, +4,3 (±3,3) gegen schlampige Gegner. Verteilt vor jeder Karte die unbekannten Karten viele Male neu, spielt jede Möglichkeit durch und nimmt die beste. Sieht wie alle nur seine `sicht`. Einstellung „Mitspieler: normal/stark“, Standard normal
   b. **Varianten** – umgesetzt, wartet auf Okay. Einstellung „Mitspieler: verschieden“: Resi vorsichtig, Xaver mutig, Vroni schmiert gern (`RUNDE`). Rückblick und „Wie gut ist mein Blatt?“ kennen ihre Art (`partie.stile`). Die Zucht (`npm run zucht`) fand nach acht Generationen nur +0,5 Cent (±0,2): Mit Stellschrauben ist der Regel-Bot fast ausgereizt, mehr bringt das Vorausdenken. Der normale Bot bleibt unverändert, sonst müssten alle Rätsel neu gezählt werden
   c. **Selbstspiel**: lernt aus Partien des Denk-Bots gegen sich und die Varianten. Trainiert wird nicht am Handy
   d. **Prüfung** für alles: gleiche Karten zweimal, neue Blätter, verschiedene Gegner. Nur was messbar besser ist, kommt rein

**Merkliste (von Andi zurückgestellt):** Über Kreuz wieder ins Spiel nehmen. Das Regelwerk kann es noch (`erlaubt.kreuz: true`), es fehlen Knopf und `Partie`.

Ideen für später: Tarif-Labor, Vergleich mit echten Stammtisch-Quoten.

## Konfigurierbar

Hausregeln stehen nur in `src/konfig.js` (`STANDARD_REGELN`); Abweichungen je Spiel: `new Spiel({ regeln: { tarife: { solo: 50 } } })`.
Regelwerte nie im übrigen Code fest eintragen. Spielweisen sind davon getrennt und gehören zum einzelnen Bot: `regelBot({ spielweise: { mut: 1, schwellen: { solo: 12 } } })`.
Neue Faustregeln und Schwellen immer mit `vergleich` messen (gegen die bisherige Fassung, mehrere Tausend Spiele), nicht schätzen.

## Foto einlesen

Claude liest das Foto über `claude.use('sample')`. Das gibt es nur auf der Claude-Seite (Artefakt, dort mit `sample: {images: true}` freigegeben),
nicht bei GitHub Pages; dort bleibt der Knopf verborgen. Antworten immer durch `auswerteAntwort` prüfen und dem Nutzer zum Vergleichen zeigen.

## Dateien

| Datei | Aufgabe |
|---|---|
| `src/konfig.js` | Hausregeln und Tarife |
| `src/karten.js` | Karten, Augen, Mischen mit Startzahl |
| `src/regeln.js` | Trümpfe, Bedienen, Stich, Rufen, Rangfolge |
| `src/abrechnung.js` | Laufende, Gewinner, Geld |
| `src/spiel.js` | Der Tisch: Ablauf, `sicht`, `optionen`, `zug` |
| `src/bots/zufall.js` | Zufalls-Bot mit Spielweise (Wahrscheinlichkeiten) |
| `src/bots/blatt.js` | Blattpunkte: Wie gut ist meine Hand für ein Spiel? |
| `src/bots/regel.js` | Regel-Bot mit Spielweise und Charakteren |
| `src/bots/denk.js`, `src/ui/denken.js` | Denk-Bot und sein Überlegen im Hintergrund. Ansagen und Stoß macht er wie der Regel-Bot. `zuEnde` spielt ohne den echten Tisch nach, weil es schnell gehen muss: Ändert sich das Regelwerk, muss der Vergleichstest grün bleiben |
| `zucht.js` | `npm run zucht`: verändert Spielweisen, behält die besten, prüft sie mit neuen Blättern (etwa 15 Minuten) |
| `src/turnier.js` | Viele Spiele mit vier Bots; `vergleich` misst Sorte A gegen B fair |
| `src/auswertung.js` | Solo-Auswertung: jedes Blatt mit und ohne Solo gespielt; einzelnes Blatt prüfen |
| `auswerten.js` | `npm run auswerten` (neue Daten), `npm run blatt "EO GO …"` |
| `auswertung/` | Ergebnisse als JSON und Grafikseite `index.html` |
| `src/partie.js` | Ein Abend: Mensch gegen drei Bots, Punktestand, Speichern und Laden. Merkt sich je Spiel die Karten der Bots, damit sie nach „Zurück“ und Neuladen dasselbe spielen |
| `src/ui/fehler.js`, `src/ui/ueben.js` | „Deine Fehler“: Jeder Hinweis des Rückblicks wird auf dem Gerät gemerkt (`sk-fehler`, höchstens 60) und nach 1, 3 und 7 Tagen wieder gefragt, viermal richtig ist gelernt. Gespeichert ist nur die eigene Sicht bis zu dieser Karte. Karten, die der Hinweis nicht nennt, zählt `nachzaehlen()` beim Üben mit denselben starken Bots nach; fast gleich gute gelten als richtig |
| `src/rueckblick.js`, `src/ui/rueckblick.js` | Rückblick nach dem Spiel: Rechnung und Anzeige. Kennt nur `partie.protokoll()` (was Platz 0 sah und hörte), nie die echten Karten der anderen. Lieber schweigen als falsch kritisieren: Ein Hinweis braucht vier Prüfungen, die letzte mit Denk-Bots auf allen Plätzen (höchstens etwa 18 Sekunden je Spiel). Zwei Sorten: Gewinnchance verschenkt, oder Augen verschenkt in einem Spiel, das eher verloren geht (nach einem Spiel von Andi ergänzt). Der Löser bleibt draußen |
| `src/ui/kartenbild.js` | Selbst gezeichnetes Blatt als SVG (keine fremden Bilder verwenden) |
| `src/ui/abgleich.js` | Ändert am Tisch nur, was sich wirklich geändert hat (sonst ruckelt es am Handy). Keine CSS-Filter auf Karten verwenden |
| `src/bieten.js` | Ablauf beim Ansagen: Wer wird gefragt, was darf er sagen? Tisch, Bots, Rückblick und Blatt-Frage benutzen alle dieselben Funktionen |
| `src/altformat.js` | Übersetzt Spielstände und Kalender-Rätsel aus der Zeit, als jeder sein Spiel sofort nannte. Die Zahlen der Kalender-Rätsel zum Ansagen sind noch nicht neu gezählt: vor dem Start des Kalenders nachholen |
| `src/chancen.js` | "Wie gut ist mein Blatt?" beim Ansagen: nur eigene Sicht, zählt nur Verteilungen, die zu den gehörten Ansagen passen |
| `src/ui/text.js`: `seiten`, `teams` | Wer spielt mit wem, nur aus der eigenen Sicht |
| `src/ui/szene.js`, `src/ui/figuren.js`, `schrift/` | Wirtsstube und die drei Mitspieler (werden nur bei neuem Look neu gezeichnet; der Tisch liegt vor den Figuren), mitgelieferte Schriften (gehen auch ohne Netz) |
| `src/ui/looks.js`, `figuren-fasching.js`, `figurenteile.js` | Looks zu Festen (nach Datum oder von Hand), Faschingskostüme, gemeinsame Bausteine |
| `src/loeser.js` | Rechnet Spiele mit offenen Karten vollständig durch, Gegenprobe für `raetsel-suchen.js` |
| `raetsel-suchen.js`, `src/raetsel-daten.js` | Sucht und zählt Rätsel aus der ersten Runde; Auswahl und Erklärung (`merke`) sind von Hand. Kennungen behalten, daran hängt der Fortschritt am Handy. Wenn sich die Bots ändern, neu zählen |
| `src/faustregeln.js` | Faustregeln in eigenen Worten mit Quelle; jedes Rätsel nennt eine (`regel`), was sie dort heißt (`dazu`) und ob sie dort ausnahmsweise nicht gilt (`ausnahme`). Nur öffentliche Leseproben und Seiten benutzt, nichts wörtlich übernehmen. Alleinspiele, die gegen die Regeln verstoßen, kommen nicht als richtig in die Rätsel (Test) |
| `src/ui/aufgabe.js`, `src/ui/verdeckt.js` | Text im Fenster vor dem Rätsel; Anzeige und Auswertung |
| `src/ui/raetsel.js`, `src/ui/tempo.js`, `tisch.css` | Reiter Rätsel, gemeinsames Tempo, Aussehen von Tisch und Rätseln |
| `src/ui/sprueche.js` | Stammtisch-Sprüche der Bots, reagieren nur auf offen Sichtbares |
| `src/ui/tisch.js`, `pruefer.js`, `seite.js`, `text.js` | Spieltisch, Blatt-Prüfer, Reiter, Namen und Sätze |
| `src/ui/rechnung.js` | Blatt-Prüfer im Hintergrund: ein Worker je Platz, alle vier gleichzeitig, Start nur auf Knopfdruck |
| `index.html`, `stil.css` | Handy-Seite; läuft im Browser direkt mit `src/`, ohne Build. Prüfen bei 360 px Breite, hell und dunkel |
| `zeigen.js` | Ein Spiel als Text (`npm run zeigen 7`) und Turnier (`npm run turnier`) |

Karten: `EO` = Eichel-Ober, `GA` = Gras-Sau, `HZ` = Herz-Zehn. Plätze 0–3 im Code = Platz 1–4 am Tisch.

## Spielregeln (von Andi bestätigt)

**Tarife in Cent:** Sauspiel, Ramsch, Über Kreuz 10; Solo, Wenz, Geier 30; Schneider, Schwarz (2 Stufen) und Laufende je 10.
Laufende zahlen ab dem 3. (Sauspiel, Solo, Über Kreuz) bzw. ab dem 2. (Wenz, Geier). Farbwenz ist aus.
Tout ×2, Sie ×4 (8 Laufende), beide ohne Schneider/Schwarz. Ein Tout endet mit dem ersten verlorenen Stich. Klopfen, Stoß und Retour je ×2.

**Ablauf**
- Klopfen: nach 4 Karten, ab Vorhand reihum; der Erste zählt, danach keiner mehr.
- Passen alle, muss der Klopfer spielen (freie Wahl). Hat niemand geklopft: Ramsch.
- Rangfolge: Sie > Tout > Solo > Wenz > Geier > Sauspiel; Touts untereinander gleich geordnet. Bei gleichem Spiel zählt der frühere Platz.
- Stoß (Gegner) und Retour (Spielerseite) nur, solange man selbst noch keine Karte gelegt hat. Nicht bei Ramsch und Über Kreuz.
- Schneider/Schwarz werden nicht angesagt.

**Sauspiel**
- Rufen: Eichel, Gras oder Schellen, ohne eigene Sau, mit mindestens einer anderen Karte der Farbe.
- Wird die Ruffarbe angespielt, muss die Rufsau fallen. Abwerfen darf man sie nicht.
- Davonlaufen: mit mindestens 4 Karten der Ruffarbe (Sau mitgezählt). Danach ist die Sau frei.

**Ramsch:** Meiste Augen verliert. Gleichstand: mehr Stiche, dann mehr Trümpfe, dann der höchste Trumpf verliert.
Jungfrau je ×2. Durchmarsch (alle Stiche) gewinnt doppelt.

**Über Kreuz:** zurzeit ausgeschaltet (`erlaubt.kreuz: false`, siehe Merkliste). Regeln: nur auf Vereinbarung (`ueberKreuz: true`), Platz 1+3 gegen 2+4, Herz ist Trumpf, kein Klopfen.
Mehr Augen gewinnt; bei 60:60 entscheidet dieselbe Reihenfolge wie beim Ramsch-Gleichstand.

**Übliche Regeln (Vorschlag von Claude, von Andi bestätigt)**
- Spielerseite gewinnt ab 61. Schneiderfrei: Spielerseite ab 31, Gegner ab 30, bei Über Kreuz beide Paare ab 30 Augen.
- Ansagen wie im Regelwerk der Schafkopfschule (Abschnitt 4), von Andi bestätigt: Reihum sagt jeder nur „I dad spuin“ oder „weiter“; wer nach einem anderen auch will („I a“), braucht mindestens ein Alleinspiel. Wollen mehrere, bleibt der Vordere („I spui selber“) oder gibt auf, dann nennt der Hintere eine höhere Spielart („I hätt an Wenz“). Gleich hoch: Der Vordere hat Vorrang. Sein Spiel mit Farbe oder Sau sagt man erst ganz am Ende an. Der Ablauf steht nur in `src/bieten.js`.
- Ein Sie wird sofort abgerechnet und nicht ausgespielt, daher auch kein Stoß.
- Ramsch-Gleichstand ganz ohne Trümpfe: Wer von ihnen den letzten Stich machte, verliert.

## Erkenntnisse aus der Solo-Auswertung

Gelten für Regel-Bots mit diesen Tarifen. Ändern sich Bot oder Tarife: `npm run auswerten` und die Texte der Grafikseite prüfen.
- Wenz und Geier lohnen sich, wenn Unter (Ober) plus Sauen mindestens 5 ergeben, aber nicht mit nur einem Unter (Ober).
- Solo lohnt sich ab 7 Trümpfen mit 2 Obern. 6 Trümpfe mit 3 Obern stehen auf null.
- Gruppen nie nur aus vorsortierten Blättern bilden: Das ließ schwache Kombinationen besser aussehen, als sie sind.

## Erkenntnisse aus dem Vergleich mit 20 Buchaufgaben (Dillig, Leseproben)

Die Aufgaben selbst kommen nicht ins Projekt, nur Regeln in eigenen Worten. Jeder neue Kniff steht einzeln schaltbar in `REGEL_SPIELWEISE.kniffe` und bleibt nur, wenn er in den Spielen, in denen er greift, messbar hilft.
- Partner davongelaufen: Der Rufer spielt ihm eine Farbe an, die er frei sein kann (+3 Cent, wenn es vorkommt).
- Spatz zuerst im Alleinspiel: nur mit mindestens fünf sicheren Trümpfen. Mit drei oder vier kostet es 20 bis 60 Cent.
- Höchsten Trumpf zurückhalten: im Solo nur direkt hinter dem Spieler. Immer auszuweichen kostet 10 Cent.
- Verworfen: als Gegner ohne Ruffarbe eine Farbe ohne eigene Sau anspielen (0,1 Cent bei ±0,7).

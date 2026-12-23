// Sucht Blätter für ganze Rätselspiele (acht Karten) und schreibt sie nach src/raetsel-daten.js.
// Aufruf: node raetsel-bauen.js [Sekunden]. Sucht auf mehreren Prozessorkernen zugleich. Achtung: Neue Rätsel bekommen dieselben Nummern, der Fortschritt am Handy passt dann nicht mehr.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { geben, zufall } from './src/karten.js';
import { regelBot } from './src/bots/regel.js';
import { blattpunkte } from './src/bots/blatt.js';
import { bestesSpiel, ohneAnsage } from './src/auswertung.js';
import { Spiel } from './src/spiel.js';
import { amZug, erlaubt, lege, loeser, zuEnde } from './src/loeser.js';

const SEKUNDEN = Number(process.argv[2] ?? 60);
const RECHENZEIT = 160;                 // Millisekunden je Schritt; das Handy braucht ein Mehrfaches
// Knackpunkt = eigener Zug, bei dem mindestens die Hälfte der erlaubten Karten das Ziel verschenkt
const STUFEN = [{ name: 'leicht', von: 1, bis: 2 }, { name: 'mittel', von: 3, bis: 4 }, { name: 'schwer', von: 5, bis: 8 }];
const PLAN = { 'solo/spieler': 4, 'solo/gegner': 3, 'wenz/spieler': 2, 'wenz/gegner': 1, 'geier/spieler': 2, 'geier/gegner': 1, 'sau/spieler': 4, 'sau/gegner': 3 };
const bot = regelBot();
const gefunden = STUFEN.map(() => Object.fromEntries(Object.keys(PLAN).map((k) => [k, []])));
const ende = Date.now() + SEKUNDEN * 1000;

/** Zahl der Knackpunkte auf dem Lösungsweg; 0 = als Rätsel ungeeignet (nicht zu schaffen, zu leicht oder zu langsam zu rechnen). */
function pruefe(lage, ziel) {
  const l = loeser(lage);
  let langsam = 0;
  const messe = (f) => { const t = performance.now(); const x = f(); langsam = Math.max(langsam, performance.now() - t); return x; };
  if (!messe(() => l.schafft(lage, ziel))) return 0;
  const richtig = (x) => erlaubt(x).filter((k) => langsam <= RECHENZEIT && messe(() => l.schafft(lege(x, k), ziel)));
  if (langsam > RECHENZEIT) return 0;
  let knack = 0;
  for (let x = lage; !zuEnde(x);) {
    if (langsam > RECHENZEIT) return 0;
    if (amZug(x) === 0) {
      if (richtig(x).length * 2 <= erlaubt(x).length) knack++;
      const k = messe(() => l.zuege(x))[0].karte;
      x = lege(x, k);
    } else { const y = x; x = lege(y, messe(() => l.antwort(y, ziel))); }
    if (langsam > RECHENZEIT) return 0;
  }
  for (const k of erlaubt(lage)) {                                      // auch nach falschen Karten muss es flott gehen
    const x = lege(lage, k);
    if (langsam > RECHENZEIT) return 0;
    if (amZug(x) !== 0) messe(() => l.antwort(x, ziel));
  }
  return langsam > RECHENZEIT ? 0 : knack;
}

let gesehen = 0;
const reste = () => STUFEN.some((_, i) => Object.entries(PLAN).some(([k, n]) => gefunden[i][k].length < n));
const kerne = isMainThread ? 0 : workerData.kerne;
if (!isMainThread) for (let start = 100000 + workerData.nr; Date.now() < ende && reste(); start += kerne) {
  const haende = geben(zufall(start));
  const dreher = start % 4;
  const art = ['solo', 'wenz', 'geier', 'sau'][Math.floor(start / 4) % 4];
  const hand = haende[dreher];
  const spiel = art === 'sau' ? ohneAnsage(hand) : bestesSpiel(hand, art);
  if (!spiel || (art !== 'sau' && blattpunkte(hand, spiel) < { solo: 10, wenz: 7.5, geier: 7.5 }[art])) continue;
  const partei = [dreher];
  if (art === 'sau') partei.push(haende.findIndex((h) => h.includes(`${spiel.farbe}A`)));
  const tisch = new Spiel({ haende, geber: 3, regeln: { klopfen: { an: false } } });
  const gelegt = [];
  while (gelegt.length < 4 && !tisch.fertig) {
    const p = tisch.amZug;
    const s = tisch.sicht(p);
    const opt = tisch.optionen();
    if (s.phase === 'ansage') { tisch.zug(p, p === dreher ? { art: 'spiel', spiel } : opt.find((o) => o.art === 'weiter')); continue; }
    if (s.phase === 'stoss') { tisch.zug(p, { art: 'weiter' }); continue; }
    const wirAbs = partei.includes(p) ? partei : [0, 1, 2, 3].filter((x) => !partei.includes(x));
    const topf = `${art}/${partei.includes(p) ? 'spieler' : 'gegner'}`;
    const k = bot(s, opt).karte;
    if (opt.length > 2 && STUFEN.some((_, i) => gefunden[i][topf].length < PLAN[topf])) {
      const dreh = (x) => (x - p + 4) % 4;
      const lage = {
        spiel: { art: spiel.art, farbe: spiel.farbe, zusatz: '' },
        haende: [0, 1, 2, 3].map((i) => haende[(p + i) % 4].filter((x) => !gelegt.includes(x))),
        stich: { von: dreh(0), karten: [...gelegt] }, wir: wirAbs.map(dreh).sort(), punkte: 0,
      };
      const ziel = partei.includes(p) ? 61 : 60;
      gesehen++;
      const knack = pruefe(lage, ziel);
      const stufe = STUFEN.findIndex((x) => knack >= x.von && knack <= x.bis);
      if (stufe >= 0 && gefunden[stufe][topf].length < PLAN[topf]) { gefunden[stufe][topf].push({ ...lage, ziel, spieler: dreh(dreher) }); break; }
    }
    gelegt.push(k);
    tisch.zug(p, { art: 'karte', karte: k });
  }
}

if (!isMainThread) parentPort.postMessage({ gefunden, gesehen });
else {
  const n = availableParallelism();
  const teile = await Promise.all(Array.from({ length: n }, (_, nr) => new Promise((ok, nein) => {
    const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { nr, kerne: n } });
    w.on('message', ok); w.on('error', nein);
  })));
  const aus = STUFEN.flatMap(({ name }, i) => {
    const toepfe = Object.entries(PLAN).map(([k, soll]) => teile.flatMap((t) => t.gefunden[i][k]).slice(0, soll));
    console.log(name, toepfe.flat().length, Object.keys(PLAN).map((k, j) => `${k} ${toepfe[j].length}`).join(', '));
    const gemischt = [];
    while (toepfe.some((t) => t.length)) for (const t of toepfe) if (t.length) gemischt.push(t.shift());
    return gemischt.map((r, j) => ({ id: `ganz-${name}-${j + 1}`, stufe: name, ...r }));
  });
  console.log(`${teile.reduce((a, t) => a + t.gesehen, 0)} Lagen geprüft`);
  writeFileSync(new URL('./src/raetsel-daten.js', import.meta.url), `// Erzeugt von raetsel-bauen.js, nicht von Hand ändern. Platz 0 bist du.\nimport { ENDSPIELE } from './raetsel-endspiele.js';\n\nexport const RAETSEL = [\n${aus.map((r) => `  ${JSON.stringify(r)},`).join('\n')}\n  ...ENDSPIELE,\n];\n`);
}

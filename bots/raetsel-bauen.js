// Sucht Blätter für ganze Rätselspiele (acht Karten) und schreibt sie nach src/raetsel-daten.js.
// Aufruf: node raetsel-bauen.js [Sekunden] [Startzahl]. Sucht auf mehreren Prozessorkernen zugleich. Was schon in der Datei steht, bleibt mit seiner Nummer drin (sonst passt der Fortschritt am Handy nicht mehr); neue kommen dazu, bis der Plan voll ist.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { DECK } from './src/karten.js';
import { RAETSEL } from './src/raetsel-daten.js';
import { regelBot } from './src/bots/regel.js';
import { Spiel } from './src/spiel.js';
import { amZug, erlaubt, lege, loeser, zuEnde } from './src/loeser.js';

const SEKUNDEN = Number(process.argv[2] ?? 60);
const RECHENZEIT = 160;                 // Millisekunden je Schritt; das Handy braucht ein Mehrfaches
// Knackpunkt = eigener Zug, bei dem mindestens die Hälfte der erlaubten Karten das Ziel verschenkt
const STUFEN = [{ name: 'leicht', von: 1, bis: 2 }, { name: 'mittel', von: 3, bis: 4 }, { name: 'schwer', von: 5, bis: 8 }];
// Angesagt wird nur, was die Bots mit diesen Blättern wirklich spielen würden, und niemand hätte überboten.
const PLAN = { 'solo/spieler': 4, 'solo/gegner': 3, 'wenz/spieler': 2, 'wenz/gegner': 1, 'geier/spieler': 2, 'geier/gegner': 1, 'sau/spieler': 4, 'sau/gegner': 3 };
const bot = regelBot();
const alte = RAETSEL.filter((r) => r.stufe !== 'endspiel');
const topfVon = (r) => `${r.spiel.art}/${r.wir.includes(r.spieler) ? 'spieler' : 'gegner'}`;
const gefunden = STUFEN.map(({ name }) => Object.fromEntries(Object.keys(PLAN).map((k) => [k, alte.filter((r) => r.stufe === name && topfVon(r) === k)])));
const ende = Date.now() + SEKUNDEN * 1000;

/** Schafft es schon der Regel-Bot, der nur sein eigenes Blatt kennt? Dann ist das Rätsel zu leicht. */
function faustregelReicht(lage, ziel, l) {
  const partei = lage.wir.includes(lage.spieler) ? lage.wir : [0, 1, 2, 3].filter((p) => !lage.wir.includes(p));
  const ruf = lage.spiel.art === 'sau' ? `${lage.spiel.farbe}A` : '';
  let x = lage;
  let weg = DECK.filter((k) => !lage.haende.flat().includes(k) && !lage.stich.karten.includes(k));
  while (!zuEnde(x)) {
    if (amZug(x) === 0) {
      const o = erlaubt(x).map((karte) => ({ art: 'karte', karte }));
      const sicht = {
        platz: 0, phase: 'karte', hand: x.haende[0], spiel: x.spiel, spieler: lage.spieler, partei: ruf && x.haende.some((h) => h.includes(ruf)) ? null : partei,
        binPartei: partei.includes(0), stoss: null, retour: null, stich: x.stich, stiche: weg.length ? [{ karten: weg }] : [],
      };
      x = lege(x, bot(sicht, o).karte);
    } else x = lege(x, l.antwort(x, ziel));
    if (x.fertig) weg = [...weg, ...x.fertig.karten];
  }
  return x.punkte >= ziel;
}

/**
 * Zahl der Knackpunkte auf dem Lösungsweg; 0 = als Rätsel ungeeignet: nicht zu schaffen, zu langsam zu rechnen,
 * die erste Karte ist noch egal oder schon eine Faustregel reicht.
 */
function pruefe(lage, ziel) {
  const l = loeser(lage);
  let langsam = 0;
  const messe = (f) => { const t = performance.now(); const x = f(); langsam = Math.max(langsam, performance.now() - t); return x; };
  if (!messe(() => l.schafft(lage, ziel))) return 0;
  const richtig = (x) => erlaubt(x).filter((k) => langsam <= RECHENZEIT && messe(() => l.schafft(lege(x, k), ziel)));
  if (richtig(lage).length * 2 > erlaubt(lage).length || langsam > RECHENZEIT) return 0;
  let knack = 0;
  for (let x = lage; !zuEnde(x);) {
    if (langsam > RECHENZEIT) return 0;
    if (amZug(x) === 0) {
      if (richtig(x).length * 2 <= erlaubt(x).length) knack++;
      x = lege(x, messe(() => l.zuege(x))[0].karte);
    } else { const y = x; x = lege(y, messe(() => l.antwort(y, ziel))); }
  }
  for (const k of erlaubt(lage)) {                                      // auch nach falschen Karten muss es flott gehen
    const x = lege(lage, k);
    if (langsam > RECHENZEIT) return 0;
    if (amZug(x) !== 0) messe(() => l.antwort(x, ziel));
  }
  return langsam > RECHENZEIT || faustregelReicht(lage, ziel, l) ? 0 : knack;
}

let gesehen = 0;
const reste = () => STUFEN.some((_, i) => Object.entries(PLAN).some(([k, n]) => gefunden[i][k].length < n));
const kerne = isMainThread ? 0 : workerData.kerne;
if (!isMainThread) for (let start = Number(process.argv[3] ?? 5000000) + workerData.nr; Date.now() < ende && reste(); start += kerne) {
  const tisch = new Spiel({ start, geber: 3, regeln: { klopfen: { an: false }, stoss: { an: false } } });
  const haende = [0, 1, 2, 3].map((p) => [...tisch.sicht(p).hand]);
  while (tisch.sicht(0).phase === 'ansage') { const p = tisch.amZug; tisch.zug(p, bot(tisch.sicht(p), tisch.optionen())); }
  const { spiel, spieler: dreher } = tisch.sicht(0);
  if (dreher === null || spiel.zusatz) continue;
  const { art } = spiel;
  const partei = [dreher];
  if (art === 'sau') partei.push(haende.findIndex((h) => h.includes(`${spiel.farbe}A`)));
  const gelegt = [];
  while (gelegt.length < 4 && !tisch.fertig) {
    const p = tisch.amZug;
    const s = tisch.sicht(p);
    const opt = tisch.optionen();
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
      lage.spieler = dreh(dreher);
      const ziel = partei.includes(p) ? 61 : 60;
      gesehen++;
      const knack = pruefe(lage, ziel);
      const stufe = STUFEN.findIndex((x) => knack >= x.von && knack <= x.bis);
      if (stufe >= 0 && gefunden[stufe][topf].length < PLAN[topf]) { gefunden[stufe][topf].push({ ...lage, ziel }); break; }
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
    const toepfe = Object.entries(PLAN).map(([k, soll]) => [...gefunden[i][k], ...teile.flatMap((t) => t.gefunden[i][k].filter((r) => !r.id))].slice(0, soll));
    console.log(name, toepfe.flat().length, Object.keys(PLAN).map((k, j) => `${k} ${toepfe[j].length}`).join(', '));
    const gemischt = [];
    while (toepfe.some((t) => t.length)) for (const t of toepfe) if (t.length) gemischt.push(t.shift());
    let nr = Math.max(0, ...alte.filter((r) => r.id.startsWith(`spiel-${name}-`)).map((r) => Number(r.id.split('-')[2])));
    return gemischt.map((r) => (r.id ? r : { id: `spiel-${name}-${++nr}`, stufe: name, ...r })).sort((a, b) => alte.includes(b) - alte.includes(a));
  });
  console.log(`${teile.reduce((a, t) => a + t.gesehen, 0)} Lagen geprüft`);
  writeFileSync(new URL('./src/raetsel-daten.js', import.meta.url), `// Erzeugt von raetsel-bauen.js, nicht von Hand ändern. Platz 0 bist du.\nimport { ENDSPIELE } from './raetsel-endspiele.js';\n\nexport const RAETSEL = [\n${aus.map((r) => `  ${JSON.stringify(r)},`).join('\n')}\n  ...ENDSPIELE,\n];\n`);
}

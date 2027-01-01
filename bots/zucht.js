// Zucht: verändert die Spielweise des Regel-Bots zufällig, lässt alle dieselben Blätter spielen und behält die Besten.
// npm run zucht [Generationen] [Startzahl]. Am Ende zählt nur die Prüfung mit ganz neuen Blättern.
// Verglichen wird immer mit dem normalen Bot auf demselben Platz, gegen verschiedene Gegner: sonst züchtet man Marotten.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Spiel, spieleDurch } from './src/spiel.js';
import { zufall } from './src/karten.js';
import { CHARAKTERE, REGEL_SPIELWEISE, regelBot } from './src/bots/regel.js';

const normal = regelBot();
/** Gegner i: normal, vorsichtig/mutig gemischt oder jemand, der jede fünfte Karte würfelt. */
function gegner(i) {
  if (i % 3 === 0) return [normal, normal];
  if (i % 3 === 1) return [regelBot({ spielweise: CHARAKTERE.vorsichtig }), regelBot({ spielweise: CHARAKTERE.mutig })];
  const w = zufall(i * 3 + 1);
  const s = (x, o) => (x.phase === 'karte' && w() < 0.2 ? o[Math.floor(w() * o.length)] : normal(x, o));
  return [s, s];
}
/** Cent je Spiel und Bot, die zwei Bots dieser Spielweise mehr holen als zwei normale auf denselben Plätzen. */
function messe({ weise, von, n }) {
  const b = regelBot({ spielweise: weise });
  let s = 0; let q = 0;
  for (let i = von; i < von + n; i++) {
    const lauf = (x) => { const [g, h] = gegner(i); const e = spieleDurch(new Spiel({ start: i, geber: i % 4 }), [x, g, x, h]).betraege; return (e[0] + e[2]) / 2; };
    const d = lauf(b) - lauf(normal);
    s += d; q += d * d;
  }
  return { s, q, n };
}

if (!isMainThread) parentPort.on('message', (a) => parentPort.postMessage({ id: a.id, ...messe(a) }));
else {
  const [gen = 10, start = 1] = process.argv.slice(2).map(Number);
  const helfer = Array.from({ length: Math.max(1, availableParallelism()) }, () => new Worker(new URL(import.meta.url)));
  const wartet = new Map(); let id = 0;
  helfer.forEach((h) => h.on('message', (m) => { wartet.get(m.id)(m); wartet.delete(m.id); }));
  const auftrag = (a) => new Promise((ok) => { id++; wartet.set(id, ok); helfer[id % helfer.length].postMessage({ ...a, id }); });
  /** Viele Blätter auf alle Kerne verteilt: { cent, fehler } */
  const pruefe = async (weise, von, n) => {
    const t = await Promise.all(helfer.map((_, i) => auftrag({ weise, von: von + i * Math.ceil(n / helfer.length), n: Math.ceil(n / helfer.length) })));
    const [s, q, m] = ['s', 'q', 'n'].map((k) => t.reduce((a, x) => a + x[k], 0));
    return { cent: s / m, fehler: Math.sqrt((q / m - (s / m) ** 2) / m) };
  };
  const rnd = zufall(start);
  const KNOEPFE = {      // Name: [kleinster, größter Wert, Schritt]
    'schwellen.sau': [5, 8, 0.5], 'schwellen.geier': [7, 11, 0.5], 'schwellen.wenz': [7, 11, 0.5], 'schwellen.solo': [9, 13, 0.5], 'schwellen.stoss': [8, 12, 0.5], 'schwellen.retour': [10, 14, 0.5],
    'legen.vertrauen': [0, 4, 1], 'legen.wagen': [4, 20, 2], 'legen.sparen': [0, 12, 2], 'legen.farbeAb': [1, 6, 1], 'legen.zehnAngst': [0, 12, 2], 'legen.trumpfAb': [1, 4, 1], 'legen.gegnerTrumpf': [4, 9, 1],
  };
  const veraendere = (w) => {
    const neu = structuredClone(w);
    for (let i = 0; i < 1 + Math.floor(rnd() * 3); i++) {
      const [name, [min, max, schritt]] = Object.entries(KNOEPFE)[Math.floor(rnd() * 13)];
      const [a, b] = name.split('.');
      const jetzt = neu[a]?.[b] ?? REGEL_SPIELWEISE[a][b];
      (neu[a] ??= {})[b] = Math.min(max, Math.max(min, jetzt + (rnd() < 0.5 ? -1 : 1) * schritt * (1 + Math.floor(rnd() * 2))));
    }
    return neu;
  };
  let eltern = [{}, CHARAKTERE.mutig, CHARAKTERE.vorsichtig].map((w) => structuredClone(w));
  const ruhm = [];
  for (let g = 1; g <= gen; g++) {
    const alle = [...new Map([...eltern, ...Array.from({ length: 18 }, () => veraendere(eltern[Math.floor(rnd() * eltern.length)]))].map((w) => [JSON.stringify(w), w])).values()];
    const erg = [];
    for (const w of alle) erg.push({ w, ...(await pruefe(w, 1e8 + start * 1e7 + g * 20000, 6000)) });      // jede Generation neue Blätter
    erg.sort((a, b) => b.cent - a.cent);
    eltern = erg.slice(0, 5).map((x) => x.w);
    ruhm.push(...eltern.slice(0, 2));
    console.log(`Generation ${g}: ${erg.slice(0, 3).map((x) => `${x.cent.toFixed(2)}±${(2 * x.fehler).toFixed(2)}`).join('  ')}  ${JSON.stringify(erg[0].w)}`);
  }
  console.log('\nPrüfung mit neuen Blättern:');
  const letzte = [...new Map([...eltern, ...ruhm].map((w) => [JSON.stringify(w), w])).values()].slice(0, 8);
  for (const w of letzte) { const e = await pruefe(w, 9e8 + start * 1e6, 24000); console.log(`${e.cent.toFixed(2)} ±${(2 * e.fehler).toFixed(2)}  ${JSON.stringify(w)}`); }
  process.exit();
}

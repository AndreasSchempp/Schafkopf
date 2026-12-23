// npm run auswerten                      -> alle drei Soloarten, Ergebnis in auswertung/*.json
// npm run blatt "EO GO HU EU EA EZ EK GA" -> lohnt sich dieses Blatt?
import { mkdirSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { SOLOARTEN, blattPruefen, soloAuswertung } from './src/auswertung.js';

const NAME = { solo: 'Solo', wenz: 'Wenz', geier: 'Geier' };
const FARBE = { E: 'Eichel', G: 'Gras', H: 'Herz', S: 'Schellen' };

if (!isMainThread) {
  parentPort.postMessage(soloAuswertung(workerData.art, workerData));
} else if (process.argv[2] === 'blatt') {
  const hand = (process.argv[3] ?? '').trim().split(/\s+/);
  const e = blattPruefen(hand, { sitz: Number(process.argv[4] ?? 0) });
  console.log(`Ohne Solo (Sauspiel oder weiter): ${e[0].ohne.toFixed(0)} Cent`);
  for (const x of e) {
    console.log(`${NAME[x.spiel.art]} ${FARBE[x.spiel.farbe] ?? ''}: gewinnt ${Math.round(100 * x.quote)} %, ${x.cent.toFixed(0)} Cent, Vorteil ${x.vorteil.toFixed(0)} (±${(2 * x.fehler).toFixed(0)})`);
  }
} else {
  const gegeben = Number(process.argv[2] ?? 200000);
  mkdirSync(new URL('./auswertung/', import.meta.url), { recursive: true });
  // Je Soloart ein eigener Arbeiter, damit alle gleichzeitig rechnen.
  for (const art of SOLOARTEN) {
    const w = new Worker(new URL(import.meta.url), { workerData: { art, gegeben } });
    w.on('message', (e) => {
      writeFileSync(new URL(`./auswertung/${art}.json`, import.meta.url), `${JSON.stringify(e, null, 1)}\n`);
      console.log(`${NAME[art]}: ${e.gegeben} Blätter gegeben, ${e.ansagewuerdig} davon ansagewürdig`);
    });
    w.on('error', (err) => { console.error(err); process.exitCode = 1; });
  }
}

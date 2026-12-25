// Zählt Funde aus suchen.js mit neuen Zufallszahlen nach und macht daraus fertige Rätsel ohne Erklärung.
// Aufruf: node kalender/nachzaehlen.js funde.json ausgabe.json [Verteilungen]. Beide Dateien nicht einchecken, sie enthalten Lösungen.
import { readFileSync, writeFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { regelBot } from '../bots/src/bots/regel.js';
import { Spiel } from '../bots/src/spiel.js';
import { bewerte, bewerteAnsage, probe, urteil, urteilAnsage } from '../bots/raetsel-suchen.js';
import { stossWert, zieher } from './suchen.js';

const REGELN = { klopfen: { an: false }, stoss: { an: false } };
const bot = regelBot();

export function nachzaehlen(f, n) {
  const dreh = (q) => (q - f.platz + 4) % 4;
  // Die Ansagen noch einmal nachspielen: Was wusste jeder, als er dran war?
  const s = new Spiel({ start: f.start, geber: f.geber, regeln: REGELN });
  const gesagt = [];
  for (const [p, a] of f.zuege) { if (s.sicht(p).phase === 'ansage') gesagt.push([p, s.sicht(p), a]); s.zug(p, a); }
  const l = { ...f, gesagt };
  const fertig = (haende, wahl, u) => ({ id: `${f.start}`, art: f.spiel?.art ?? '', stichNr: f.stichNr ?? 0, kapitel: f.kapitel, bot: f.bot, geber: dreh(f.geber), zuege: f.zuege.map(([p, a]) => [dreh(p), a]), haende: [0, 1, 2, 3].map((i) => haende[(f.platz + i) % 4]), runden: n, wahl, gut: u.gut, abstand: u.abstand });
  if (f.kapitel === 'ansage') {
    const w = bewerteAnsage({ platz: f.platz, hand: f.hand, vorhand: (f.geber + 1) % 4, klopfer: null, ansagen: f.ansagen, regeln: REGELN }, n, 4711);
    const u = urteilAnsage(w);
    return u.gut.includes(f.bot) || u.abstand < 3 ? null : fertig(f.haende, w, u);
  }
  if (f.kapitel === 'stoss') {
    const w = stossWert(l, n, 4711);
    if (!w) return null;
    const gut = w.stoss.cent > w.weiter.cent ? 'stoss' : 'weiter';
    const abstand = Math.abs(w.stoss.cent - w.weiter.cent);
    return gut === f.bot || abstand < 4 ? null : fertig(f.haende, w, { gut: [gut], abstand });
  }
  const karten = Object.keys(f.w);
  const w = bewerte(l, karten, n, 0, 4711, zieher(l, 4711, false));
  const streng = bewerte(l, karten, 400, 0, 815, zieher(l, 815, true));
  if (!w || !streng) return null;
  const u = urteil(w);
  // Klar muss es auf beiden Wegen sein: Keine Karte darf auf dem einen richtig und auf dem anderen falsch aussehen.
  const spitze = Math.max(...karten.map((k) => streng[k].sieg));
  const sauber = u.abstand >= 0.05 && !u.gut.includes(f.bot) && karten.every((k) => (u.gut.includes(k) ? streng[k].sieg >= spitze - 0.05 : streng[k].sieg <= spitze - 0.035));
  if (!sauber) return null;
  // Ein Beispiel, in dem die richtige Karte gewinnt und die naheliegende verliert
  const zieh = zieher(l, 5, true);
  for (let i = 0; i < 400; i++) {
    const h = zieh();
    if (h && probe(h, f.geber, f.zuege, f.platz, u.gut[0]).sieg && !probe(h, f.geber, f.zuege, f.platz, f.bot).sieg) return { ...fertig(h, Object.fromEntries(karten.map((k) => [k, w[k].sieg])), u), streng: Object.fromEntries(karten.map((k) => [k, streng[k].sieg])) };
  }
  return null;
}

if (process.send && process.argv[2] === 'kind') {
  process.on('disconnect', () => process.exit());
  process.on('message', ({ f, n, i }) => process.send({ i, r: nachzaehlen(f, n) }));
} else if (process.argv[1]?.endsWith('nachzaehlen.js')) {
  const funde = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  let fertig = [];
  try { fertig = JSON.parse(readFileSync(process.argv[3], 'utf8')); } catch { /* erster Lauf */ }
  const kenn = (f) => `${f.start}`;
  const offen = funde.filter((f) => !fertig.some((x) => x.id === kenn(f)));
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, () => new Promise((ok) => {
    const k = fork(fileURLToPath(import.meta.url), ['kind']);
    const naechster = () => { if (i < offen.length) k.send({ f: offen[i], n: Number(process.argv[4] ?? 2000), i: i++ }); else { k.kill(); ok(); } };
    k.on('message', ({ i: j, r }) => { fertig.push(r ?? { id: kenn(offen[j]), weg: true }); writeFileSync(process.argv[3], JSON.stringify(fertig)); naechster(); });
    naechster();
  })));
  console.log(fertig.length, 'geprüft,', fertig.filter((x) => !x.weg).length, 'sauber');
}

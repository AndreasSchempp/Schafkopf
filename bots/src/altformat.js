// Bis Januar 2027 nannte jeder sein Spiel sofort. Spielstände, Rätsel und der Kalender von damals werden hier in den
// heutigen Ablauf (bieten.js) übersetzt: Wer damals ein Spiel nannte, will genau dieses spielen.
import { fuerSpiel } from './bieten.js';
import { Spiel } from './spiel.js';

/** Was wollte dieser Platz am Ende spielen? null = nichts. */
export const wunschVon = (zuege, platz) => zuege.filter(([p, a]) => p === platz && a.art === 'spiel').at(-1)?.[1].spiel ?? null;

/** Züge eines Rätsels [[platz, aktion]] übersetzen. bisMich: Es endet, sobald Platz 0 zum ersten Mal gefragt wird. */
export function neueZuege({ haende, geber, zuege }, bisMich = false) {
  const s = new Spiel({ haende, geber, regeln: { klopfen: { an: false }, stoss: { an: false } } });
  const neu = [];
  while (s.sicht(0).phase === 'ansage' && !(bisMich && s.amZug === 0)) {
    const p = s.amZug;
    const { art, spiel } = fuerSpiel(wunschVon(zuege, p), s.optionen(), s.sicht(p).regeln);
    const a = { art, ...(spiel && { spiel: { ...spiel } }) };
    neu.push([p, a]);
    s.zug(p, a);
  }
  return [...neu, ...zuege.filter(([, a]) => a.art === 'karte')];
}

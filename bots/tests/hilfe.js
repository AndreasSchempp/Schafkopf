import { DECK, zufall } from '../src/karten.js';
import { fuerSpiel } from '../src/bieten.js';
import { Spiel, spieleDurch } from '../src/spiel.js';

/** Testhilfe (kein Bot): wählt irgendeine erlaubte Aktion. */
export function wuerfler(start) {
  const rnd = zufall(start);
  return (sicht, optionen) => optionen[Math.floor(rnd() * optionen.length)];
}

/** Vier Blätter, die ersten vorgegeben ("EO GO ..."), der Rest aufgefüllt. */
export function blaetter(...texte) {
  const h = [0, 1, 2, 3].map((i) => (texte[i] ? texte[i].split(' ') : []));
  const rest = DECK.filter((k) => !h.flat().includes(k));
  for (const b of h) while (b.length < 8) b.push(rest.shift());
  return h;
}

/** Führt Aktionen aus; alles, was nicht genannt ist (Klopfen, Stoß), wird mit "weiter" beantwortet. */
export function bisKarte(sp, ansagen = {}) {
  while (!sp.fertig && sp.sicht(sp.amZug).phase !== 'karte') {
    const p = sp.amZug;
    const s = sp.sicht(p);
    sp.zug(p, s.phase === 'ansage' ? fuerSpiel(ansagen[p] ?? null, sp.optionen(), s.regeln) : { art: 'weiter' });
  }
  return sp;
}
export const neu = (o) => new Spiel({ geber: 3, ...o });
export const karten = (sp) => sp.optionen().map((o) => o.karte);
export { Spiel, spieleDurch };

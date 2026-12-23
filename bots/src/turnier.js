// Viele Spiele hintereinander, der Geber wandert reihum.
import { Spiel, spieleDurch } from './spiel.js';

/** bots: vier Bots nach Platz. Liefert Cent-Saldo je Platz und Zahlen je Spielart. */
export function turnier(bots, { spiele = 1000, start = 1, regeln = {} } = {}) {
  const saldo = [0, 0, 0, 0];
  const arten = {};
  for (let i = 0; i < spiele; i++) {
    const sp = new Spiel({ start: start + i, geber: (i + 3) % 4, regeln });
    const e = spieleDurch(sp, bots);
    e.betraege.forEach((b, p) => { saldo[p] += b; });
    const s = sp.sicht(0);
    const a = arten[s.spiel?.art ?? 'neuGeben'] ??= { anzahl: 0, gewonnen: 0 };
    a.anzahl++;
    if (s.spieler !== null && e.gewinner.includes(s.spieler)) a.gewonnen++;
  }
  return { spiele, saldo, arten };
}

/**
 * Fairer Vergleich zweier Botsorten: Jedes Blatt wird zweimal gespielt, dabei tauschen A und B die Plätze.
 * machA(i) und machB(i) bauen je einen Bot. Liefert Cent je Spiel und Bot für A (B hat das Gegenteil).
 */
export function vergleich(machA, machB, { spiele = 1000, start = 1, regeln = {} } = {}) {
  const bots = [machA(0), machB(1), machA(2), machB(3)];
  const andersrum = [bots[1], bots[0], bots[3], bots[2]];
  let summe = 0;
  for (let i = 0; i < spiele; i++) {
    const tisch = () => new Spiel({ start: start + i, geber: i % 4, regeln });
    const eins = spieleDurch(tisch(), bots).betraege;
    const zwei = spieleDurch(tisch(), andersrum).betraege;
    summe += eins[0] + eins[2] + zwei[1] + zwei[3];
  }
  return summe / (4 * spiele);
}

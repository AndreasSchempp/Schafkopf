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

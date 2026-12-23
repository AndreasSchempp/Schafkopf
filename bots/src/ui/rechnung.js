// Eine Rechnung für einen Platz. Läuft auf zwei Arten:
// als Hintergrundprozess (Worker), einer je Platz und alle gleichzeitig, oder direkt in der Seite, wenn das nicht geht.
import { blattPruefer, ohneAnsage } from '../auswertung.js';

export function rechnung(hand, sitz, runden) {
  const p = blattPruefer(hand, { sitz, start: 1, kurz: true });
  const ruf = ohneAnsage(hand);
  let n = 0;
  return {
    /** Spielt etwa ms Millisekunden lang. true, wenn alle Runden gespielt sind. */
    schritt(ms) {
      const ende = performance.now() + ms;
      while (n < runden && performance.now() < ende) { p.runde(); n++; }
      return n >= runden;
    },
    stand: () => ({ sitz, n, ruf, e: p.ergebnis().filter((x) => x.n > 1), sauspiel: p.sauspiel(), rufen: p.rufen(), gesamt: p.gesamt() }),
  };
}

if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = ({ data: { hand, sitz, runden } }) => {
    const r = rechnung(hand, sitz, runden);
    let fertig = false;
    while (!fertig) { fertig = r.schritt(250); self.postMessage(r.stand()); }
  };
}

// Eine Karte ist ein kurzer Text: Farbe + Wert, z. B. "EO" = Eichel-Ober, "HZ" = Herz-Zehn.
export const FARBEN = ['E', 'G', 'H', 'S'];                       // Eichel, Gras, Herz, Schellen (stark -> schwach)
export const WERTE = ['A', 'Z', 'K', 'O', 'U', '9', '8', '7'];    // A = Sau, Z = Zehn
export const AUGEN = { A: 11, Z: 10, K: 4, O: 3, U: 2, 9: 0, 8: 0, 7: 0 };
export const DECK = FARBEN.flatMap((f) => WERTE.map((w) => f + w));

export const augen = (karten) => karten.reduce((s, k) => s + AUGEN[k[1]], 0);

/** Zufall mit Startzahl: gleiche Startzahl = gleiche Karten. So sind Fehler wiederholbar. */
export function zufall(start) {
  let a = start >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mischen und je 8 Karten an 4 Plätze geben. */
export function geben(rnd) {
  const d = [...DECK];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return [0, 1, 2, 3].map((p) => d.slice(p * 8, p * 8 + 8));
}

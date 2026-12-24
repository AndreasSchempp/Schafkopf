// Alle Hausregeln an einer Stelle. Tarife (in Cent) stammen aus dev/src/app.html.
// Über Kreuz kann das Regelwerk, es ist aber vorerst ausgeschaltet (Merkliste in CLAUDE.md).
export const STANDARD_REGELN = {
  erlaubt: { sau: true, wenz: true, geier: true, fwenz: false, solo: true, ramsch: true, kreuz: false },
  tarife: { sau: 10, wenz: 30, geier: 30, fwenz: 30, solo: 30, ramsch: 10, kreuz: 10, step: 10, lauf: 10 },
  freieLaufende: { std: 2, wg: 1 },              // std: Sauspiel/Solo/Über Kreuz, wg: Wenz/Geier/Farbwenz
  faktoren: { tout: 2, sie: 4 },
  rangfolge: ['sau', 'fwenz', 'geier', 'wenz', 'solo'], // hinten sticht vorne; Tout und Sie immer darüber
  klopfen: { an: true, nachKarten: 4 },
  stoss: { an: true },                           // Stoß und Retour, jeweils vor der eigenen 1. Karte
  davonlaufen: { an: true, abKarten: 4 },        // Karten der Ruffarbe, Sau mitgezählt
};

/** Standardregeln plus Änderungen. Tippfehler und falsche Werte werden sofort gemeldet. */
export function regelnMit(aenderungen = {}) {
  const misch = (std, neu, pfad) => {
    const aus = structuredClone(std);
    for (const [k, v] of Object.entries(neu)) {
      if (!Object.hasOwn(std, k)) throw new Error(`Unbekannte Regel: ${pfad}${k}`);
      const alt = std[k];
      if (Array.isArray(alt)) {
        if (!Array.isArray(v) || [...v].sort().join() !== [...alt].sort().join()) {
          throw new Error(`${pfad}${k} muss genau diese Werte enthalten: ${alt.join(', ')}`);
        }
        aus[k] = [...v];
      } else if (typeof alt === 'object') {
        if (v === null || typeof v !== 'object') throw new Error(`${pfad}${k} muss ein Objekt sein`);
        aus[k] = misch(alt, v, `${pfad}${k}.`);
      } else {
        if (typeof v !== typeof alt || (typeof v === 'number' && !(Number.isInteger(v) && v >= 0))) {
          throw new Error(`Ungültiger Wert für ${pfad}${k}: ${v}`);
        }
        aus[k] = v;
      }
    }
    return aus;
  };
  const r = misch(STANDARD_REGELN, aenderungen, '');
  if (r.klopfen.nachKarten < 1 || r.klopfen.nachKarten > 8) throw new Error('klopfen.nachKarten muss 1 bis 8 sein');
  return r;
}

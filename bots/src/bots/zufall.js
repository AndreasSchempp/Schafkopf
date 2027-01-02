// Der Zufalls-Bot denkt nicht: Er würfelt unter dem, was erlaubt ist. Er ist die Messlatte für bessere Bots.
import { zufall } from '../karten.js';

/** Wahrscheinlichkeiten von 0 (nie) bis 1 (immer). */
export const ZUFALL_SPIELWEISE = { klopfen: 0.05, spielen: 0.2, tout: 0, stoss: 0.05, retour: 0.05 };

/** Baut einen Bot. start = Startzahl seiner Würfel, spielweise = Änderungen am Standard. */
export function zufallsBot({ start = 1, spielweise = {} } = {}) {
  for (const [k, v] of Object.entries(spielweise)) {
    if (!Object.hasOwn(ZUFALL_SPIELWEISE, k)) throw new Error(`Unbekannte Spielweise: ${k}`);
    if (typeof v !== 'number' || !(v >= 0 && v <= 1)) throw new Error(`${k} muss zwischen 0 und 1 liegen`);
  }
  const w = { ...ZUFALL_SPIELWEISE, ...spielweise };
  const rnd = zufall(start);
  const eins = (liste) => liste[Math.floor(rnd() * liste.length)];

  return (sicht, optionen) => {
    if (sicht.phase === 'karte') return eins(optionen);
    const weiter = optionen.find((o) => o.art === 'weiter');
    const aktiv = optionen.filter((o) => o.art !== 'weiter');
    if (sicht.phase !== 'ansage') return rnd() < w[aktiv[0].art] ? aktiv[0] : weiter;

    if (!aktiv.length || (weiter && rnd() >= w.spielen)) return weiter;
    if (!aktiv[0].spiel) return aktiv[0];                          // "will" oder "selber"
    // Erst Tout oder nicht, dann die Spielart, dann die Farbe. Sonst käme Solo viermal so oft wie Wenz.
    const touts = aktiv.filter((o) => o.spiel.zusatz === 'tout');
    const normale = aktiv.filter((o) => o.spiel.zusatz !== 'tout');
    if (!normale.length && weiter && w.tout === 0) return weiter;
    const topf = !normale.length || (touts.length && rnd() < w.tout) ? touts : normale;
    const art = eins([...new Set(topf.map((o) => o.spiel.art))]);
    return eins(topf.filter((o) => o.spiel.art === art));
  };
}

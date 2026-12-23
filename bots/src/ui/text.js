// Namen und Sätze für die Oberfläche.
import { FARBEN } from '../karten.js';
import { truempfe } from '../regeln.js';

export const FN = { E: 'Eichel', G: 'Gras', H: 'Herz', S: 'Schellen' };
export const WN = { O: 'Ober', U: 'Unter', A: 'Sau', Z: 'Zehn', K: 'König', 9: 'Neun', 8: 'Acht', 7: 'Sieben' };
export const REIHE = ['O', 'U', 'A', 'Z', 'K', '9', '8', '7'];
export const SPIELER = ['Du', 'Resi', 'Xaver', 'Vroni'];
const ARTEN = { wenz: 'Wenz', geier: 'Geier', ramsch: 'Ramsch', kreuz: 'Über Kreuz' };

export const kartenName = (k) => `${FN[k[0]]}-${WN[k[1]]}`;
/** Cent mit Vorzeichen und echtem Minuszeichen. */
export const sg = (v) => { const r = Math.round(v); return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r)}`; };

/** "Eichel-Solo", "Wenz-Tout", "Sauspiel auf die Gras-Sau"; ohne Farbe allgemeiner. */
export function spielName({ art, farbe = '', zusatz = '' }) {
  if (zusatz === 'sie') return 'Sie';
  const tout = zusatz === 'tout' ? '-Tout' : '';
  if (art === 'sau') return farbe ? `Sauspiel auf die ${FN[farbe]}-Sau` : 'Sauspiel';
  if (art === 'solo') return `${farbe ? `${FN[farbe]}-` : ''}Solo${tout}`;
  if (art === 'fwenz') return `${farbe ? `${FN[farbe]}-` : ''}Farbwenz${tout}`;
  return ARTEN[art] + tout;
}

/** Trümpfe zuerst, dann die Farben. Ohne Spiel gilt Herz als Trumpf. */
export function ordneHand(hand, spiel) {
  const tr = truempfe(spiel ?? { art: 'ramsch' });
  const reihe = ['A', 'Z', 'K', 'O', 'U', '9', '8', '7'];
  const rang = (k) => (tr.includes(k) ? tr.indexOf(k) : 100 + FARBEN.indexOf(k[0]) * 10 + reihe.indexOf(k[1]));
  return [...hand].sort((a, b) => rang(a) - rang(b));
}

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);

/** Ergebnis in zwei Teilen: Überschrift und Begründung. */
export function ergebnisText(sicht) {
  const { ergebnis: e, spiel, spieler } = sicht;
  if (e.neuGeben) return { titel: 'Neu geben', text: 'Alle haben gepasst.' };
  const namen = e.gewinner.map((p) => SPIELER[p]);
  const gewinnt = e.gewinner.includes(0);
  const titel = `Du ${gewinnt ? 'gewinnst' : 'verlierst'} ${Math.abs(e.betraege[0])} Cent`;
  if (spiel.art === 'ramsch') {
    if (e.durchmarsch) return { titel, text: `Durchmarsch: ${namen[0]} ${e.gewinner[0] === 0 ? 'hast' : 'hat'} alle Stiche gemacht.` };
    const p = [0, 1, 2, 3].find((i) => !e.gewinner.includes(i));
    const jf = e.jungfrauen ? ` Jungfrauen: ${e.jungfrauen}, das verdoppelt ${e.jungfrauen === 2 ? 'zweimal' : 'einmal'}.` : '';
    return { titel, text: `Ramsch: ${SPIELER[p]} ${p === 0 ? 'hast' : 'hat'} mit ${e.augen[p]} Augen am meisten.${jf}` };
  }
  if (spiel.zusatz === 'sie') return { titel, text: `${SPIELER[spieler]} ${spieler === 0 ? 'hast' : 'hat'} alle Ober und Unter: ein Sie!` };
  const seite = e.gewinner.includes(e.partei[0]) ? e.augenPartei : 120 - e.augenPartei;
  const extra = [];
  if (e.stufen) extra.push(e.stufen === 2 ? 'schwarz' : 'Schneider');
  if (e.laufende) extra.push(`${e.laufende} ${e.laufende === 1 ? 'Laufender' : 'Laufende'}`);
  if (e.geklopft) extra.push('geklopft');
  if (e.stoss) extra.push(e.retour ? 'Stoß und Retour' : 'Stoß');
  const wer = namen.length === 1 && gewinnt ? 'Du gewinnst' : `${und(namen)} ${namen.length === 1 ? 'gewinnt' : gewinnt ? 'gewinnt zusammen' : 'gewinnen'}`;
  return { titel, text: `${spielName(spiel)}: ${wer} mit ${seite} Augen.${extra.length ? ` Dazu: ${und(extra)}.` : ''}` };
}

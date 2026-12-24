// Texte für das Fenster vor jedem Rätsel: Was ist die Lage, was ist zu tun, wie geht es?
// Nur Sätze aus den Daten, keine Bedienung (die steht in raetsel.js).
import { FN, SPIELER, kartenName, spielName } from './text.js';

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const namen = (l) => und(l.map((p) => SPIELER[p]));

export function trumpfText({ art, farbe }) {
  if (art === 'wenz') return 'Trumpf sind nur die vier Unter.';
  if (art === 'geier') return 'Trumpf sind nur die vier Ober.';
  return `Trumpf sind alle Ober, alle Unter und alle ${art === 'solo' ? FN[farbe] : 'Herz'}-Karten.`;
}

/** Wer spielt was, und zu wem gehöre ich? Verdeckt steht da nur, was Platz 0 wissen kann. */
function lagerText(r) {
  const { spiel, spieler } = r;
  const gegen = [1, 2, 3].filter((p) => !r.wir.includes(p));
  if (spiel.art !== 'sau') {
    const was = `${spiel.art === 'solo' ? 'ein' : 'einen'} ${spielName(spiel)}`;
    return spieler === 0 ? `Du spielst ${was}, allein gegen die drei anderen.` : `${SPIELER[spieler]} spielt ${was}. Du hältst mit ${namen(r.wir.filter((p) => p))} dagegen.`;
  }
  const sau = `${FN[spiel.farbe]}-Sau`;
  const rufer = spieler === 0 ? `Du hast die ${sau} gerufen.` : `${SPIELER[spieler]} hat die ${sau} gerufen.`;
  const mit = r.wir.find((p) => p);
  if (!r.verdeckt || offenbar(r)) return `${rufer} ${spieler === 0 || r.wir.includes(spieler) ? `Du spielst mit ${SPIELER[mit]} zusammen` : `Du hältst mit ${SPIELER[mit]} dagegen`}, die Gegner sind ${namen(gegen)}.`;
  if (spieler === 0) return `${rufer} Wer sie hat, weißt du noch nicht.`;
  if (r.wir.includes(spieler)) return `${rufer} Du hast sie, spielst also mit. Die anderen wissen das noch nicht.`;
  return `${rufer} Du hast sie nicht und spielst dagegen. Wer dein Partner ist, weißt du noch nicht.`;
}

/** Ist die Rufsau schon gefallen? Dann wissen alle, wer zusammenspielt. */
export function offenbar({ spiel, stiche = [], stich }) {
  return spiel.art !== 'sau' || [...stiche.flatMap((s) => s.karten), ...stich.karten].includes(`${spiel.farbe}A`);
}

function stichText({ stich }) {
  if (!stich.karten.length) return 'Du spielst aus.';
  const teile = stich.karten.map((k, i) => `${SPIELER[(stich.von + i) % 4]} ${i ? 'legt' : 'spielt'} ${kartenName(k)}${i ? '' : ' aus'}`);
  return `${und(teile)}. Jetzt bist du dran.`;
}

/** { titel, lage: [Sätze], aufgabe, so } */
export function aufgabeText(r) {
  const n = (r.verdeckt ? r.hand : r.haende[0]).length;
  const dabei = r.wir.includes(r.spieler);
  const allein = r.wir.length === 1;
  const lage = [lagerText(r), trumpfText(r.spiel)];
  const gehoert = (r.ansagen ?? []).filter((a) => a.platz !== r.spieler && a.art !== 'weiter');
  if (gehoert.length) lage.push(`Vorher angesagt, aber überboten: ${gehoert.map((a) => `${a.platz ? SPIELER[a.platz] : 'du'} mit ${spielName({ art: a.art })}`).join(', ')}.`);
  if (n < 8) lage.push(`Noch ${n} Stiche sind zu spielen. ${allein ? 'Du hast' : r.verdeckt && !offenbar(r) ? 'In deinen eigenen Stichen liegen' : 'Ihr habt'} bisher ${r.verdeckt && !offenbar(r) ? r.eigene : r.punkte} Augen.`);
  lage.push(stichText(r));
  if (r.verdeckt) {
    return {
      lage, aufgabe: `Welche Karte legst du, damit ${allein ? 'du möglichst oft gewinnst' : 'deine Seite möglichst oft gewinnt'}?`,
      so: 'Die Karten der anderen sind verdeckt, wie am Stammtisch. Du legst nur diese eine Karte. Danach siehst du, wie oft du damit gewinnst und welche Karte die beste war.',
    };
  }
  const ziel = dabei ? `${allein ? 'Hol' : 'Holt zusammen'} mindestens 61 Augen.`
    : `Verhindert, dass ${r.spiel.art === 'sau' ? `${SPIELER[r.spieler]} und ${SPIELER[[1, 2, 3].find((p) => p !== r.spieler && !r.wir.includes(p))]} gewinnen` : `${SPIELER[r.spieler]} gewinnt`}. Dafür braucht ihr 60 Augen.`;
  return {
    lage, aufgabe: `${ziel}${r.punkte ? ` Es fehlen noch ${r.ziel - r.punkte}.` : ''}`,
    so: `Alle Karten liegen offen. Du spielst ${n === 8 ? 'das ganze Spiel' : `die letzten ${n} Karten`} zu Ende, die anderen drei machen keinen Fehler. Tipp und „Zug zurück“ helfen dir.`,
  };
}

// Texte für das Fenster vor jedem Rätsel: Was ist los, was ist zu tun? Alle Rätsel spielen in der ersten Runde.
// Nur Sätze aus den Daten, keine Bedienung (die steht in raetsel.js). Es steht nur da, was Platz 0 wissen kann.
import { FN, SPIELER, kartenName, spielName } from './text.js';

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const namen = (l) => und(l.map((p) => SPIELER[p]));

function trumpfText({ art, farbe }) {
  if (art === 'wenz') return 'Trumpf sind nur die vier Unter.';
  if (art === 'geier') return 'Trumpf sind nur die vier Ober.';
  return `Trumpf sind alle Ober, alle Unter und alle ${art === 'solo' ? FN[farbe] : 'Herz'}-Karten.`;
}

/** Wer spielt was, und zu wem gehöre ich? */
function lagerText({ spiel, spieler, wir, stich }) {
  if (spiel.art !== 'sau') {
    const was = `${spiel.art === 'solo' ? 'ein' : 'einen'} ${spielName(spiel)}`;
    return spieler === 0 ? `Du spielst ${was}, allein gegen die drei anderen.` : `${SPIELER[spieler]} spielt ${was}. Du hältst mit ${namen(wir.filter((p) => p))} dagegen.`;
  }
  const sau = `${FN[spiel.farbe]}-Sau`;
  const rufer = spieler === 0 ? `Du hast die ${sau} gerufen.` : `${SPIELER[spieler]} hat die ${sau} gerufen.`;
  const i = stich.karten.indexOf(`${spiel.farbe}A`);
  if (i >= 0) {
    const p = (stich.von + i) % 4;
    return `${rufer} ${SPIELER[p]} hat sie gerade gelegt und ${spieler === 0 ? 'ist dein Partner' : `gehört zu ${SPIELER[spieler]}. Du spielst dagegen`}.`;
  }
  if (spieler === 0) return `${rufer} Wer sie hat, weißt du noch nicht.`;
  if (wir.includes(spieler)) return `${rufer} Du hast sie, spielst also mit. Die anderen wissen das noch nicht.`;
  return `${rufer} Du hast sie nicht und spielst dagegen. Wer dein Partner ist, weißt du noch nicht.`;
}

function stichText({ stich }) {
  if (!stich.karten.length) return 'Du spielst als Erster aus.';
  const teile = stich.karten.map((k, i) => `${SPIELER[(stich.von + i) % 4]} ${i ? 'legt' : 'spielt'} ${kartenName(k)}${i ? '' : ' aus'}`);
  const nach = [1, 2, 3].slice(0, 3 - stich.karten.length);
  return `${und(teile)}. Jetzt bist du dran${nach.length ? `, nach dir ${nach.length === 1 ? 'kommt' : 'kommen'} noch ${namen(nach)}` : ', als Letzter'}.`;
}

/** { lage: [Sätze], aufgabe, so } */
export function aufgabeText(r) {
  if (r.kapitel === 'ansage') {
    const gesagt = r.ansagen.map((a) => `${SPIELER[a.platz]} ${a.art === 'weiter' ? 'sagt weiter' : 'will spielen'}`);
    const nach = [1, 2, 3].slice(0, 3 - gesagt.length);
    return {
      lage: ['Die Karten sind frisch gegeben.', gesagt.length ? `${und(gesagt)}. Jetzt bist du dran.` : 'Du bist Vorhand: Du sagst als Erster an und spielst nachher aus.', nach.length ? `Nach dir ${nach.length === 1 ? 'kommt' : 'kommen'} noch ${namen(nach)}.` : 'Nach dir kommt niemand mehr.'],
      aufgabe: `Was spielst du, damit auf Dauer am meisten Geld hereinkommt?${r.ansagen.some((a) => a.art === 'will') ? ' Mit einem Sauspiel kommst du nicht mehr dran.' : ''}`,
      so: 'Schau dein Blatt an und tippe auf deine Ansage. Danach siehst du, wie oft du damit gewinnst und was sie im Schnitt bringt.',
    };
  }
  return {
    lage: [lagerText(r), trumpfText(r.spiel), `Es ist der erste Stich, vorher ist nichts gefallen. ${stichText(r)}`],
    aufgabe: `Welche Karte legst du, damit ${r.wir.length === 1 ? 'du möglichst oft gewinnst' : 'deine Seite möglichst oft gewinnt'}?`,
    so: 'Du legst nur diese eine Karte. Danach siehst du, wie oft du damit gewinnst und welche die beste war.',
  };
}

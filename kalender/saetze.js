// Überschrift, Lage und Aufgabe zu einem Rätsel. Es steht nur da, was Platz 0 aus seiner Sicht wissen kann.
import { FN, SPIELER, kartenName, spielName } from '../bots/src/ui/text.js';
import { ansageName } from '../bots/src/ui/verdeckt.js';

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const namen = (l) => und(l.map((p) => SPIELER[p]));
const ein = (spiel) => `${spiel.art === 'solo' ? 'ein' : 'einen'} ${spielName(spiel)}`;

export function titel(r) {
  const { spiel, spieler } = r.sicht;
  if (r.kapitel === 'ansage') return 'Was sagst du an?';
  if (r.kapitel === 'stoss') return 'Stoß oder kein Stoß?';
  if (spiel.art === 'ramsch') return 'Ramsch: bloß nicht verlieren';
  return `${spieler === 0 ? 'Du spielst' : `${SPIELER[spieler]} spielt`} ${spiel.art === 'sau' ? spielName(spiel).replace('Sauspiel', '') .trim() : ein(spiel)}`;
}

const trumpf = ({ art, farbe }) => (art === 'wenz' ? 'Trumpf sind nur die vier Unter.' : art === 'geier' ? 'Trumpf sind nur die vier Ober.'
  : art === 'fwenz' ? `Trumpf sind die vier Unter und alle ${FN[farbe]}-Karten.` : `Trumpf sind alle Ober, alle Unter und ${art === 'solo' ? FN[farbe] : 'Herz'}.`);

function lager(r) {
  const { spiel, spieler, stiche, stich, binPartei } = r.sicht;
  if (spiel.art === 'ramsch') return 'Alle haben gepasst. Jeder spielt für sich, und wer am Ende die meisten Augen hat, verliert.';
  if (spiel.art !== 'sau') return spieler === 0 ? 'Du spielst allein gegen die drei anderen.' : `${SPIELER[spieler]} spielt allein. Du hältst mit ${namen([1, 2, 3].filter((p) => p !== spieler))} dagegen.`;
  const sau = `${FN[spiel.farbe]}-Sau`;
  const rufer = spieler === 0 ? `Du hast die ${sau} gerufen.` : `${SPIELER[spieler]} hat die ${sau} gerufen.`;
  const wo = [...stiche, stich].filter(Boolean).flatMap((s) => s.karten.map((k, i) => [k, (s.von + i) % 4])).find(([k]) => k === `${spiel.farbe}A`);
  if (wo) return wo[1] === 0 ? `${rufer} Du hattest sie und gehörst zu ${SPIELER[spieler]}.` : `${rufer} ${SPIELER[wo[1]]} hat sie gelegt und ${spieler === 0 ? 'ist dein Partner' : `gehört zu ${SPIELER[spieler]}, du spielst dagegen`}.`;
  if (spieler === 0) return `${rufer} Sie ist noch nicht gefallen.`;
  return binPartei ? `${rufer} Du hast sie und spielst heimlich mit.` : `${rufer} Du hast sie nicht und spielst dagegen.`;
}

export function lage(r) {
  const { spiel, stiche, stich, ansagen, vorhand } = r.sicht;
  if (r.kapitel === 'ansage') {
    const nach = 3 - ansagen.length;
    return [
      ansagen.length ? `${und(ansagen.map((a) => `${SPIELER[a.platz]} ${a.art === 'weiter' ? 'sagt weiter' : a.art === 'sau' ? 'will eine Sau rufen' : `will ${ein({ art: a.art })} spielen`}`))}. Jetzt bist du dran.` : 'Du sitzt vorne: Du sagst als Erster an und spielst nachher aus.',
      nach > 0 ? `Nach dir ${nach === 1 ? 'kommt' : 'kommen'} noch ${namen([1, 2, 3].slice(0, nach))}.` : 'Nach dir kommt niemand mehr.',
      ...(vorhand === 0 ? [] : [`${SPIELER[vorhand]} spielt nachher aus.`]),
    ];
  }
  const dran = stich?.karten.length ?? 0;
  const nr = (stiche?.length ?? 0) + 1;
  const nach = [1, 2, 3].slice(0, 3 - dran);
  const jetzt = !dran ? `Es beginnt der ${nr}. Stich, du spielst aus.`
    : `${nr}. Stich: ${und(stich.karten.map((k, i) => `${SPIELER[(stich.von + i) % 4]} ${i ? 'legt' : 'spielt'} ${kartenName(k)}${i ? '' : ' aus'}`))}. ${nach.length ? `Nach dir ${nach.length === 1 ? 'kommt' : 'kommen'} noch ${namen(nach)}.` : 'Du legst als Letzter.'}`;
  if (r.kapitel === 'stoss') return [lager(r), trumpf(spiel), dran ? `Im ersten Stich liegt schon: ${und(stich.karten.map((k, i) => `${kartenName(k)} von ${(stich.von + i) % 4 ? SPIELER[(stich.von + i) % 4] : 'dir'}`))}.` : `${SPIELER[vorhand]} ${vorhand === 0 ? 'spielst' : 'spielt'} aus, noch liegt nichts.`, 'Ein Stoß verdoppelt, egal wer gewinnt. Bisher hat niemand gestoßen.'];
  return [lager(r), trumpf(spiel), jetzt, ...(nr > 1 ? [`Schon gefallen: ${nr === 2 ? 'ein Stich' : `${nr - 1} Stiche`}, zu sehen unter dem Tisch.`] : [])];
}

export function aufgabe(r) {
  if (r.kapitel === 'ansage') return 'Was bringt auf Dauer das meiste Geld?';
  if (r.kapitel === 'stoss') return 'Gibst du Stoß?';
  return 'Welche Karte legst du?';
}

export const frage = (r, w) => (r.kapitel === 'ansage' ? `Ansagen: ${ansageName(w)}` : r.kapitel === 'stoss' ? (w === 'stoss' ? 'Ja, Stoß geben' : 'Nein, kein Stoß') : `${kartenName(w)} legen`);

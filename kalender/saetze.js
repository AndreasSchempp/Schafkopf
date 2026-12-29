// Überschrift, Seite, bisheriges Geschehen und Aufgabe zu einem Rätsel. Alle Rätsel sind aus der ersten Runde.
// Es steht nur da, was Platz 0 aus seiner Sicht wissen kann.
import { gruppe, stichGewinner } from '../bots/src/regeln.js';
import { FN, SPIELER, kartenName, spielName } from '../bots/src/ui/text.js';
import { ansageName } from '../bots/src/ui/verdeckt.js';

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const gross = (t) => t[0].toUpperCase() + t.slice(1);
const wer = (p) => (p ? SPIELER[p] : 'du');
const tut = (p, ich, er) => `${wer(p)} ${p ? er : ich}`;
const namen = (l) => und(l.map(wer));
const maennlich = (k) => 'OUK'.includes(k[1]);
const den = (k) => `${maennlich(k) ? 'den' : 'die'} ${kartenName(k)}`;
const dem = (k) => `${maennlich(k) ? 'dem' : 'der'} ${kartenName(k)}`;
const einSpiel = (s) => (s.art === 'sau' ? `auf die ${FN[s.farbe]}-Sau` : `${s.art === 'solo' ? 'ein' : 'einen'} ${spielName(s)}`);

export function titel({ kapitel, sicht: { spiel, spieler } }) {
  if (kapitel === 'ansage') return 'Was sagst du an?';
  if (spiel.art === 'ramsch') return 'Ramsch: bloß nicht verlieren';
  return gross(`${tut(spieler, 'spielst', 'spielt')} ${einSpiel(spiel)}`);
}

/** Auf welcher Seite stehst du? */
export function rolle({ kapitel, sicht: { spiel, spieler, stich, binPartei } }) {
  if (kapitel === 'ansage') return '';
  if (spiel.art === 'ramsch') return 'Jeder spielt für sich';
  if (spiel.art !== 'sau') return spieler ? `Du hältst mit ${namen([1, 2, 3].filter((p) => p !== spieler))} dagegen` : 'Du allein gegen die anderen drei';
  const i = stich ? stich.karten.indexOf(`${spiel.farbe}A`) : -1;
  if (i >= 0) return `${wer((stich.von + i) % 4)} hat die Sau gelegt ${spieler ? 'und gehört dazu, du spielst dagegen' : 'und spielt mit dir'}`;
  if (!spieler) return 'Wer die Sau hat, weißt du noch nicht';
  return binPartei ? 'Du hast die Sau und spielst heimlich mit' : 'Du spielst dagegen';
}

/** Wer spielen wollte und wer darüber ging. Wer sofort gepasst hat, wird zusammengefasst. Das Spiel selbst steht schon in der Überschrift. */
function ansage({ ansagen, spiel, spieler }) {
  if (spiel.art === 'ramsch') return ['Alle vier sagen weiter'];
  const will = ansagen.filter((a) => a.art !== 'weiter');
  const nur = [...new Set(ansagen.map((a) => a.platz))].filter((p) => !will.some((a) => a.platz === p));
  const andere = nur.filter((p) => p);
  const vorher = will.slice(0, -1).map(({ platz, art }) => tut(platz, 'willst', 'will') + (art === 'sau' ? ' eine Sau rufen' : ` ${einSpiel({ art })} spielen`));
  return [
    ...(vorher.length ? [`${gross(vorher.join(', '))}, ${tut(spieler, 'gehst', 'geht')} mit einem ${spielName(spiel)} darüber`] : []),
    ...(nur.length === 3 ? ['Alle anderen sagen weiter'] : !nur.length ? [] : !andere.length ? ['Du sagst weiter']
      : [`${namen(andere)} ${andere.length > 1 ? 'sagen' : 'sagt'} weiter${nur.includes(0) ? ', du auch' : ''}`]),
  ];
}

/** Je Karte ein Satz: ausspielen, zugeben, stechen, drübergehen, abwerfen. */
function gelegt({ von, karten }, spiel) {
  const vor = karten.length ? gruppe(karten[0], spiel) : '';
  return karten.map((k, i) => {
    const p = (von + i) % 4;
    if (!i) return tut(p, `spielst ${den(k)} aus`, `spielt ${den(k)} aus`);
    const g = gruppe(k, spiel);
    const vorn = stichGewinner(karten.slice(0, i + 1), spiel) === i;
    if (g === 'T' && vor !== 'T') {
      if (!vorn) return tut(p, `legst ${den(k)}`, `legt ${den(k)}`);
      return karten.slice(1, i).some((x) => gruppe(x, spiel) === 'T') ? tut(p, `überstichst mit ${dem(k)}`, `übersticht mit ${dem(k)}`) : tut(p, `stichst mit ${dem(k)}`, `sticht mit ${dem(k)}`);
    }
    if (g !== vor) return tut(p, `wirfst ${den(k)} ab`, `wirft ${den(k)} ab`);
    return vorn ? tut(p, `gehst mit ${dem(k)} drüber`, `geht mit ${dem(k)} drüber`) : tut(p, `gibst ${den(k)} zu`, `gibt ${den(k)} zu`);
  });
}

/** Was bisher geschah: { vorweg: die Ansage in Kurzform, nacheinander: je Ansage oder Karte ein Satz, jetzt: wie es weitergeht } */
export function geschehen({ kapitel, sicht }) {
  const { ansagen, spiel, stich, vorhand } = sicht;
  const nachDir = (n) => (n > 0 ? `Nach dir ${n === 1 ? 'kommt' : 'kommen'} noch ${namen([1, 2, 3].slice(0, n))}.` : 'Nach dir kommt niemand mehr.');
  if (kapitel === 'ansage') {
    return {
      vorweg: ansagen.length ? [] : ['Noch hat niemand etwas angesagt'],
      nacheinander: ansagen.map((a) => `${wer(a.platz)} ${a.art === 'weiter' ? 'sagt weiter' : a.art === 'sau' ? 'will eine Sau rufen' : `will ${einSpiel({ art: a.art })} spielen`}`),
      jetzt: `Jetzt du. ${nachDir(3 - ansagen.length)} ${gross(tut(vorhand, 'spielst', 'spielt'))} nachher aus.`,
    };
  }
  const karten = gelegt(stich ?? { von: 0, karten: [] }, spiel);
  return {
    vorweg: ansage(sicht),
    nacheinander: karten.length || kapitel !== 'stoss' ? karten : [`${tut(vorhand, 'spielst', 'spielt')} gleich aus, noch liegt keine Karte`],
    jetzt: kapitel === 'stoss' ? 'Bisher hat niemand gestoßen.' : !karten.length ? 'Du spielst aus.' : `Jetzt du. ${nachDir(3 - karten.length)}`,
  };
}

export function aufgabe(r) {
  if (r.kapitel === 'ansage') return 'Was bringt auf Dauer das meiste Geld?';
  if (r.kapitel === 'stoss') return 'Gibst du Stoß?';
  return 'Welche Karte legst du?';
}

export const frage = (r, w) => (r.kapitel === 'ansage' ? `Ansagen: ${ansageName(w)}` : r.kapitel === 'stoss' ? (w === 'stoss' ? 'Ja, Stoß geben' : 'Nein, kein Stoß') : `${kartenName(w)} legen`);

// Was bisher geschah, in Worten: erst die Ansage, dann jeder gefallene Stich. Nur, was am Tisch jeder gesehen hat.
import { augen } from '../bots/src/karten.js';
import { gruppe, stichGewinner } from '../bots/src/regeln.js';
import { FN, SPIELER, WN, kartenName, spielName } from '../bots/src/ui/text.js';

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const gross = (t) => t[0].toUpperCase() + t.slice(1);
const wer = (p) => (p ? SPIELER[p] : 'du');
const tut = (p, ich, er) => `${wer(p)} ${p ? er : ich}`;
const maennlich = (k) => 'OUK'.includes(k[1]);
const den = (k) => `${maennlich(k) ? 'den' : 'die'} ${kartenName(k)}`;
const dem = (k) => `${maennlich(k) ? 'dem' : 'der'} ${kartenName(k)}`;
const einSpiel = (s) => (s.art === 'sau' ? `auf die ${FN[s.farbe]}-Sau` : `${s.art === 'solo' ? 'ein' : 'einen'} ${spielName(s)}`);

/** Die Ansage und was daraus wurde. */
export function ansageText({ ansagen, spiel, spieler, vorhand }) {
  const vorne = `${gross(tut(vorhand, 'spielst', 'spielt'))} aus.`;
  if (spiel.art === 'ramsch') return `Alle vier sagen weiter. Also wird geramscht. ${vorne}`;
  // Nur das Wesentliche: wer spielen wollte, wer darüber ging. Wer sofort gepasst hat, wird zusammengefasst.
  const will = ansagen.filter((a) => a.art !== 'weiter');
  const nur = [...new Set(ansagen.map((a) => a.platz))].filter((p) => !will.some((a) => a.platz === p));
  const andere = nur.filter((p) => p).map(wer);
  const gepasst = nur.length === 3 ? 'Alle anderen sagen weiter. ' : !nur.length ? '' : !andere.length ? 'Du sagst weiter. '
    : `${und(andere)} ${andere.length > 1 ? 'sagen' : 'sagt'} weiter${nur.includes(0) ? ', du auch' : ''}. `;
  const vorher = will.slice(0, -1).map(({ platz, art }, i) => `${i ? 'dann' : 'zuerst'} ${platz ? 'will' : 'willst'} ${wer(platz)} ${art === 'sau' ? 'eine Sau rufen' : `${einSpiel({ art })} spielen`}`);
  const am = vorher.length ? `${gross(und(vorher))}, aber ${wer(spieler)} ${spieler ? 'geht' : 'gehst'} mit einem ${spielName(spiel)} darüber. ` : `${gross(tut(spieler, 'spielst', 'spielt'))} ${einSpiel(spiel)}. `;
  return `${am}${gepasst}${vorne}`;
}

/** Ein Stich in Teilen: { zeilen (je Karte eine), ergebnis, klar (wenn die gerufene Sau fällt) } */
export function stichTeile({ von, karten, gewinner }, spiel, spieler) {
  const vor = gruppe(karten[0], spiel);
  const l = karten.map((k, i) => {
    const p = (von + i) % 4;
    if (!i) return tut(p, `spielst ${den(k)} aus`, `spielt ${den(k)} aus`);
    const g = gruppe(k, spiel);
    const vorn = stichGewinner(karten.slice(0, i + 1), spiel) === i;
    const schonGestochen = vor !== 'T' && karten.slice(1, i).some((x) => gruppe(x, spiel) === 'T');
    if (g === 'T' && vor !== 'T') return !vorn ? tut(p, `legst ${den(k)}`, `legt ${den(k)}`) : schonGestochen ? tut(p, `überstichst mit ${dem(k)}`, `übersticht mit ${dem(k)}`) : tut(p, `stichst mit ${dem(k)}`, `sticht mit ${dem(k)}`);
    if (g !== vor) return tut(p, `wirfst ${den(k)} ab`, `wirft ${den(k)} ab`);
    return vorn ? tut(p, `gehst mit ${dem(k)} drüber`, `geht mit ${dem(k)} drüber`) : tut(p, `gibst ${den(k)} zu`, `gibt ${den(k)} zu`);
  });
  const i = spiel.art === 'sau' ? karten.indexOf(`${spiel.farbe}A`) : -1;
  const hat = (von + i) % 4;
  const klar = i < 0 ? '' : `Die gerufene Sau ist gefallen: ${spieler && hat ? `${wer(hat)} spielt mit ${wer(spieler)}` : `${wer(hat || spieler)} spielt mit dir`}.`;
  const a = augen(karten);
  return { zeilen: l, ergebnis: `geht an ${gewinner ? SPIELER[gewinner] : 'dich'}, ${a ? `${a} Augen` : 'ohne Augen'}`, klar };
}
/** Derselbe Stich als Satz. */
export function stichText(stich, spiel, spieler) {
  const { zeilen, ergebnis, klar } = stichTeile(stich, spiel, spieler);
  return `${gross(und(zeilen))}. Der Stich ${ergebnis}.${klar && ` ${klar}`}`;
}

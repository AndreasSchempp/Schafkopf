// Wer darf spielen? Ablauf nach den Regeln der Schafkopfschule (Stand April 2024, Abschnitt 4), bestätigt von Andi:
// 1. Reihum sagt jeder nur "I dad spuin" (will) oder "weiter". Wer nach einem anderen auch will, braucht mindestens ein
//    Alleinspiel, der Dritte das nächsthöhere und so fort.
// 2. Wollen mehrere, sagt der Vordere "I spui selber" (selber) oder "weiter". Bleibt er dabei, muss der Hintere etwas
//    Höheres nennen (hoeher), nur die Spielart. Das geht so lange, bis einer aufgibt. Gleich hoch: Der Vordere hat Vorrang.
// 3. Erst ganz am Ende sagt der, der übrig bleibt, sein Spiel an, jetzt mit Farbe oder Sau (spiel).
//
// Alles hier rechnet nur mit dem, was alle gehört haben: ansagen = [{ platz, art, spiel? }] der Reihe nach.
import { ansagbar, rang } from './regeln.js';

const WEITER = { art: 'weiter' };
const reihum = (start) => [0, 1, 2, 3].map((i) => (start + i) % 4);

const gemerkt = new WeakMap();
/** Alle Höhen von unten nach oben: [{ art, zusatz }] */
function stufen(regeln) {
  if (gemerkt.has(regeln)) return gemerkt.get(regeln);
  const arten = regeln.rangfolge.filter((a) => regeln.erlaubt[a]);
  const l = [...arten.map((art) => ({ art, zusatz: '' })), ...arten.filter((a) => a !== 'sau').map((art) => ({ art, zusatz: 'tout' })), ...(regeln.erlaubt.solo ? [{ art: 'solo', zusatz: 'sie' }] : [])];
  if (Object.isFrozen(regeln)) gemerkt.set(regeln, l);
  return l;
}

/**
 * Wie steht es gerade? { schritt, platz, ab, gegen, muss }
 * schritt: 'frage' (willst du spielen?), 'vorne' (spielst du selber?), 'hinten' (hast du etwas Höheres?), 'nennen' (was spielst du?), 'niemand'
 * ab: So hoch muss das Spiel mindestens sein. gegen: der andere, mit dem verhandelt wird. muss: Passen geht nicht mehr.
 */
export function bietstand(ansagen, { vorhand, klopfer, regeln }) {
  const hoehen = stufen(regeln);
  const runde = ansagen.slice(0, 4);
  const will = runde.filter((a) => a.art === 'will').map((a) => a.platz);
  // Alle anderen haben gepasst: Dann muss der Klopfer spielen, auch wenn er selbst schon gepasst hat.
  const pflicht = klopfer !== null && !will.length && runde.filter((a) => a.platz !== klopfer).length === 3;
  if (pflicht) return { schritt: 'nennen', platz: klopfer, ab: hoehen[0], gegen: null, muss: true, pflicht };
  if (runde.length < 4) return { schritt: 'frage', platz: (vorhand + runde.length) % 4, ab: hoehen[will.length] ?? null, gegen: will.at(-1) ?? null, muss: false };
  if (!will.length) return { schritt: 'niemand', platz: null, ab: null, gegen: null, muss: false };
  let halter = will[0];
  let hoch = 0;                                          // so hoch ist das Spiel des Halters mindestens (Nummer in hoehen)
  let i = 4;
  for (let n = 1; n < will.length; n++) {
    const neuer = will[n];
    let bietet = n === 1 ? 1 : null;                     // Der Zweite hat mit "I a" schon mindestens ein Alleinspiel versprochen
    for (;;) {
      const a = ansagen[i];
      if (bietet !== null) {
        if (!a) return { schritt: 'vorne', platz: halter, ab: hoehen[bietet], gegen: neuer, muss: false };
        i++;
        hoch = bietet;
        if (a.art !== 'selber') { halter = neuer; break; }
        bietet = null;
      } else {
        const ab = Math.max(n, hoch + 1);
        if (!a) return { schritt: 'hinten', platz: neuer, ab: hoehen[ab] ?? null, gegen: halter, muss: n > hoch && !ansagen.slice(4).some((x) => x.platz === neuer) };
        i++;
        if (a.art !== 'hoeher') break;
        bietet = hoehen.findIndex((h) => h.art === a.spiel.art && h.zusatz === a.spiel.zusatz);
      }
    }
  }
  return { schritt: 'nennen', platz: halter, ab: hoehen[hoch], gegen: null, muss: true };
}

const gleichesSpiel = (a, b) => a?.art === b?.art && a?.farbe === b?.farbe && a?.zusatz === b?.zusatz;
/** Dieselbe Ansage? Beim Nennen eines höheren Spiels zählen nur Spielart und Tout. */
export const gleicheAnsage = (a, b) => a.art === b.art && gleichesSpiel(a.spiel, b.spiel);

/** Was darf dieser Platz mit diesem Blatt sagen? stand kommt aus bietstand(). */
export function bietOptionen(stand, hand, regeln) {
  const { schritt, ab } = stand;
  if (!ab) return [WEITER];
  const geht = ansagbar(hand, regeln).filter((s) => rang(s, regeln) >= rang(ab, regeln));
  if (schritt === 'nennen') return geht.map((spiel) => ({ art: 'spiel', spiel }));
  if (schritt === 'hinten') {
    const l = stufen(regeln).filter((h) => geht.some((s) => s.art === h.art && s.zusatz === h.zusatz)).map(({ art, zusatz }) => ({ art: 'hoeher', spiel: { art, farbe: '', zusatz } }));
    return stand.muss && l.length ? l : [WEITER, ...l];
  }
  return geht.length ? [WEITER, { art: schritt === 'frage' ? 'will' : 'selber', ab }] : [WEITER];
}

/**
 * Die passende Ansage, wenn jemand genau dieses Spiel spielen will (null = gar keins). So bleibt er bei seinem Wunsch und
 * steigt aus, wenn es nicht mehr reicht. undefined, wenn er muss und der Wunsch nicht erlaubt ist.
 */
export function fuerSpiel(spiel, optionen, regeln) {
  const weiter = optionen.find((o) => o.art === 'weiter');
  const a = optionen.find((o) => o.art !== 'weiter');
  if (!spiel || !a) return weiter;
  if (a.art === 'spiel') return optionen.find((o) => gleichesSpiel(o.spiel, spiel)) ?? weiter;
  if (a.art === 'hoeher') return optionen.find((o) => o.spiel?.art === spiel.art && o.spiel.zusatz === spiel.zusatz) ?? weiter;
  return rang(spiel, regeln) >= rang(a.ab, regeln) ? a : weiter;
}

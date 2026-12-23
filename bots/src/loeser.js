// Löser für Endspiele mit OFFENEN Karten: rechnet alle Verläufe durch. Nur für Rätsel, bei denen auch der Mensch
// alle Karten sieht. Die Bots am Spieltisch dürfen ihn nie benutzen (Eisernes Gesetz).
//
// Eine Lage ist { spiel, haende: 4 Listen, stich: { von, karten }, wir: [Plätze], punkte: Augen von uns bisher }.
// Beide Mannschaften spielen perfekt: wir auf möglichst viele Augen, die anderen auf möglichst wenige für uns.
import { AUGEN, DECK, augen } from './karten.js';
import { stichGewinner, truempfe } from './regeln.js';

const REIHE = ['7', '8', '9', 'U', 'O', 'K', 'Z', 'A'];

/** Bedienen: hat man die verlangte Gruppe, muss man. (Endspiele im Sauspiel beginnen erst nach der Rufsau.) */
export function erlaubt(lage, platz = amZug(lage)) {
  const hand = lage.haende[platz];
  if (!lage.stich.karten.length) return [...hand];
  const tr = truempfe(lage.spiel);
  const gr = (k) => (tr.includes(k) ? 'T' : k[0]);
  const passend = hand.filter((k) => gr(k) === gr(lage.stich.karten[0]));
  return passend.length ? passend : [...hand];
}

export const amZug = ({ stich }) => (stich.von + stich.karten.length) % 4;
export const zuEnde = ({ haende }) => haende.every((h) => !h.length);

/** Neue Lage nach einer Karte. Ist der Stich voll, steht er in "fertig": { von, karten, gewinner }. */
export function lege(lage, karte) {
  const p = amZug(lage);
  if (!erlaubt(lage).includes(karte)) throw new Error(`Nicht erlaubt: ${karte}`);
  const haende = lage.haende.map((h, i) => (i === p ? h.filter((k) => k !== karte) : h));
  const karten = [...lage.stich.karten, karte];
  if (karten.length < 4) return { ...lage, haende, stich: { von: lage.stich.von, karten }, fertig: null };
  const gewinner = (lage.stich.von + stichGewinner(karten, lage.spiel)) % 4;
  return {
    ...lage, haende, stich: { von: gewinner, karten: [] }, fertig: { von: lage.stich.von, karten, gewinner },
    punkte: lage.punkte + (lage.wir.includes(gewinner) ? augen(karten) : 0),
  };
}

/**
 * Baut einen Rechner für ein Endspiel. Karten werden darin zu Bits, und jede Lage zwischen zwei Stichen
 * wird nur einmal gerechnet: So bleibt es auch mit fünf Karten je Hand schnell genug fürs Handy.
 */
export function loeser({ spiel, haende, stich, wir }) {
  const tr = truempfe(spiel);
  const karten = [...haende.flat(), ...stich.karten];
  const nr = new Map(karten.map((k, i) => [k, i]));
  const punkte = karten.map((k) => AUGEN[k[1]]);
  const grp = karten.map((k) => (tr.includes(k) ? 4 : 'EGHS'.indexOf(k[0])));
  const kraft = karten.map((k) => (tr.includes(k) ? 100 - tr.indexOf(k) : REIHE.indexOf(k[1])));
  const inGruppe = [0, 1, 2, 3, 4].map((g) => karten.reduce((m, _, i) => (grp[i] === g ? m | (1 << i) : m), 0));
  const unser = [0, 1, 2, 3].map((p) => wir.includes(p));
  const bits = (liste) => liste.reduce((m, k) => m | (1 << nr.get(k)), 0);
  const merk = [new Map(), new Map(), new Map(), new Map()];

  /** Augen, die wir ab hier noch holen. h = eigene Bits je Platz (wird verändert und zurückgesetzt). */
  function stichAuf(h, von) {
    const alle = h[0] | h[1] | h[2] | h[3];
    if (!alle) return 0;
    const m = merk[von];
    let w = m.get(alle);                       // wem eine Karte gehört, ändert sich nie: alle Bits reichen
    if (w === undefined) { w = weiter(h, von, 0, -1, von, -1, 0); m.set(alle, w); }
    return w;
  }

  function weiter(h, von, anzahl, g, vorn, vornKraft, summe) {
    if (anzahl === 4) return (unser[vorn] ? summe : 0) + stichAuf(h, vorn);
    const p = (von + anzahl) % 4;
    let wahl = h[p];
    if (anzahl && (wahl & inGruppe[g])) wahl &= inGruppe[g];
    let best = unser[p] ? -1 : 999;
    while (wahl) {
      const bit = wahl & -wahl;
      wahl ^= bit;
      const i = 31 - Math.clz32(bit);
      const zaehlt = !anzahl || grp[i] === 4 || grp[i] === g;
      const sticht = !anzahl || (zaehlt && kraft[i] > vornKraft);
      h[p] ^= bit;
      const w = weiter(h, von, anzahl + 1, anzahl ? g : grp[i], sticht ? p : vorn, sticht ? kraft[i] : vornKraft, summe + punkte[i]);
      h[p] ^= bit;
      if (unser[p] ? w > best : w < best) best = w;
    }
    return best;
  }

  /** Augen für uns am Ende (samt der schon gemachten), wenn ab hier alle perfekt spielen. */
  function wert(lage) {
    const h = lage.haende.map(bits);
    const { von, karten: k } = lage.stich;
    if (!k.length) return lage.punkte + stichAuf(h, von);
    const v = stichGewinner(k, spiel);
    return lage.punkte + weiter(h, von, k.length, grp[nr.get(k[0])], (von + v) % 4, kraft[nr.get(k[v])], augen(k));
  }

  /** Jede erlaubte Karte mit ihrem Endergebnis, beste (für uns) zuerst. */
  const zuege = (lage) => erlaubt(lage).map((karte) => ({ karte, wert: wert(lege(lage, karte)) })).sort((a, b) => b.wert - a.wert);

  /** Karte für einen Mitspieler: perfekt; bei gleichem Ergebnis die, nach der es für dich am schwersten wird. */
  function antwort(lage, ziel) {
    const z = zuege(lage);
    const p = amZug(lage);
    const best = unser[p] ? z[0].wert : z.at(-1).wert;
    const gut = z.filter((x) => x.wert === best || (!unser[p] && best >= ziel && x.wert < best + 1));
    if (gut.length === 1) return gut[0].karte;
    const auswege = (karte) => {               // Anteil der Karten, mit denen Platz 0 bei seinem nächsten Zug noch gewinnt
      let l = lege(lage, karte);
      for (let i = 0; i < 3 && !zuEnde(l) && amZug(l) !== 0; i++) l = lege(l, zuege(l).at(unser[amZug(l)] ? 0 : -1).karte);
      if (zuEnde(l)) return 1;
      const m = zuege(l);
      return m.filter((x) => x.wert >= ziel).length / m.length;
    };
    return gut.map((x) => [x.karte, auswege(x.karte)]).reduce((a, b) => ((unser[p] ? b[1] > a[1] : b[1] < a[1]) ? b : a))[0];
  }

  return { wert, zuege, antwort };
}

/** Der ganze Lösungsweg: Platz 0 spielt immer die beste Karte, alle anderen perfekt. Liefert die Stiche. */
export function loesungsweg(lage, ziel, l = loeser(lage)) {
  const stiche = [];
  let x = lage;
  while (!zuEnde(x)) {
    x = lege(x, amZug(x) === 0 ? l.zuege(x)[0].karte : l.antwort(x, ziel));
    if (x.fertig) stiche.push(x.fertig);
  }
  return { stiche, punkte: x.punkte };
}

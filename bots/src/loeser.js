// Löser für Endspiele mit OFFENEN Karten: rechnet alle Verläufe durch. Nur für Rätsel, bei denen auch der Mensch
// alle Karten sieht. Die Bots am Spieltisch dürfen ihn nie benutzen (Eisernes Gesetz).
//
// Eine Lage ist { spiel, haende: 4 Listen, stich: { von, karten }, wir: [Plätze], punkte: Augen von uns bisher }.
// Beide Mannschaften spielen perfekt: wir auf möglichst viele Augen, die anderen auf möglichst wenige für uns.
import { AUGEN, DECK, augen } from './karten.js';
import { STANDARD_REGELN } from './konfig.js';
import { erlaubteKarten, gruppe, stichGewinner, truempfe } from './regeln.js';

const REIHE = ['7', '8', '9', 'U', 'O', 'K', 'Z', 'A'];

const AB_KARTEN = STANDARD_REGELN.davonlaufen.an ? STANDARD_REGELN.davonlaufen.abKarten : 99;

/** Erlaubte Karten nach den Hausregeln. lage.davon: Die Rufsau ist schon davongelaufen und nicht mehr gebunden. */
export const erlaubt = (lage, platz = amZug(lage)) => erlaubteKarten(lage.haende[platz], lage.stich.karten, lage.spiel, STANDARD_REGELN, !!lage.davon);

/** Läuft der Rufsau-Besitzer mit dieser Karte davon (spielt die Ruffarbe an, aber nicht die Sau)? */
const laeuftDavon = ({ spiel, haende, stich }, karte, p) => spiel.art === 'sau' && !stich.karten.length
  && haende[p].includes(`${spiel.farbe}A`) && karte !== `${spiel.farbe}A` && gruppe(karte, spiel) === spiel.farbe;

export const amZug = ({ stich }) => (stich.von + stich.karten.length) % 4;
export const zuEnde = ({ haende }) => haende.every((h) => !h.length);

/** Neue Lage nach einer Karte. Ist der Stich voll, steht er in "fertig": { von, karten, gewinner }. */
export function lege(lage, karte) {
  const p = amZug(lage);
  if (!erlaubt(lage).includes(karte)) throw new Error(`Nicht erlaubt: ${karte}`);
  const davon = !!lage.davon || laeuftDavon(lage, karte, p);
  const haende = lage.haende.map((h, i) => (i === p ? h.filter((k) => k !== karte) : h));
  const karten = [...lage.stich.karten, karte];
  if (karten.length < 4) return { ...lage, haende, davon, stich: { von: lage.stich.von, karten }, fertig: null };
  const gewinner = (lage.stich.von + stichGewinner(karten, lage.spiel)) % 4;
  return {
    ...lage, haende, davon, stich: { von: gewinner, karten: [] }, fertig: { von: lage.stich.von, karten, gewinner },
    punkte: lage.punkte + (lage.wir.includes(gewinner) ? augen(karten) : 0),
  };
}

/**
 * Baut einen Rechner für eine Lage, bis zu acht Karten je Hand. Damit das schnell genug fürs Handy ist:
 * - Karten sind Bits, und jede Lage zwischen zwei Stichen wird gemerkt.
 * - Gefragt wird immer nur "Schaffen wir mindestens z Augen?". Steht die Antwort fest, wird der Rest übersprungen.
 * - Gleichwertige Karten einer Hand (etwa Acht und Sieben, wenn nichts dazwischen liegt) werden nur einmal probiert.
 */
export function loeser({ spiel, haende, stich, wir }) {
  const tr = truempfe(spiel);
  // Nach Gruppe und Stärke sortiert: Nachbarn im Bitmuster sind Nachbarn in der Stärke.
  const staerke = (k) => (tr.includes(k) ? 100 - tr.indexOf(k) : REIHE.indexOf(k[1]));
  const grpVon = (k) => (tr.includes(k) ? 4 : 'EGHS'.indexOf(k[0]));
  const karten = [...haende.flat(), ...stich.karten].sort((a, b) => grpVon(a) - grpVon(b) || staerke(a) - staerke(b));
  const nr = new Map(karten.map((k, i) => [k, i]));
  const punkte = karten.map((k) => AUGEN[k[1]]);
  const grp = karten.map(grpVon);
  const kraft = karten.map(staerke);
  const inGruppe = [0, 1, 2, 3, 4].map((g) => karten.reduce((m, _, i) => (grp[i] === g ? m | (1 << i) : m), 0));
  const unser = [0, 1, 2, 3].map((p) => wir.includes(p));
  const bits = (liste) => liste.reduce((m, k) => m | (1 << nr.get(k)), 0);
  // Sauspiel: Rufsau und ihre Farbe, solange sie gebunden ist
  const ruf = spiel.art === 'sau' ? spiel.farbe + 'A' : '';
  const rufBit = nr.has(ruf) ? 1 << nr.get(ruf) : 0;
  const rufGruppe = ruf ? 'EGHS'.indexOf(spiel.farbe) : -1;
  // Je Ausspieler (und ob davongelaufen): Kartenrest -> untere und obere Schranke, zusammen in einer Zahl
  const merk = Array.from({ length: 8 }, () => new Map());
  const h = [0, 0, 0, 0];

  const zahl = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const summeVon = (m) => { let n = 0; for (; m; m &= m - 1) n += punkte[31 - Math.clz32(m & -m)]; return n; };

  /** Untere oder obere Schranke für unsere Augen ab hier; sie entscheidet immer, ob es mindestens z sind. */
  function stichAuf(von, davon, z, rest) {
    if (z <= 0) return 0;
    if (z > rest) return rest;
    const alle = h[0] | h[1] | h[2] | h[3];
    if (!alle) return 0;
    const m = merk[von + (davon ? 4 : 0)];
    const alt = m.get(alle);
    let lo = 0;
    let hi = rest;
    if (alt !== undefined) {
      lo = alt >> 7; hi = alt & 127;
      if (lo >= z) return lo;
      if (hi < z) return hi;
    }
    const w = weiter(von, 0, -1, von, -1, 0, davon, z, rest, alle, 0);
    if (w >= z) lo = Math.max(lo, w); else hi = Math.min(hi, w);
    m.set(alle, (lo << 7) | hi);
    return w;
  }

  /** alle = Karten auf den Händen zu Beginn des Stichs, gelegt = Bits im Stich. */
  function weiter(von, anzahl, g, vorn, vornKraft, summe, davon, z, rest, alle, gelegt) {
    if (anzahl === 4) {
      const mein = unser[vorn] ? summe : 0;
      return mein + stichAuf(vorn, davon, z - mein, rest - summe);
    }
    const p = (von + anzahl) % 4;
    const hand = h[p];
    const gebunden = rufBit && !davon && (hand & rufBit);
    let wahl = hand;
    if (anzahl) {
      const passend = hand & inGruppe[g];
      if (passend) wahl = gebunden && g === rufGruppe ? rufBit : passend;
      else if (gebunden && hand !== rufBit) wahl = hand & ~rufBit;
    } else if (gebunden && zahl(hand & inGruppe[rufGruppe]) < AB_KARTEN) wahl = hand & (~inGruppe[rufGruppe] | rufBit);

    // Züge sammeln, Gleichwertiges weglassen, Vielversprechendes zuerst
    const zuege = [];
    let vorige = -1;
    for (let i = 0; i < karten.length; i++) {
      const bit = 1 << i;
      if (!(alle & bit) && !(gelegt & bit)) continue;       // schon in früheren Stichen gefallen
      if (!(wahl & bit)) { vorige = -1; continue; }
      if (vorige >= 0 && grp[vorige] === grp[i] && punkte[vorige] === punkte[i] && bit !== rufBit) { vorige = i; continue; }
      vorige = i;
      const sticht = !anzahl || ((grp[i] === 4 || grp[i] === g) && kraft[i] > vornKraft);
      const bleibt = sticht ? p : vorn;
      const gut = unser[bleibt] === unser[p];
      let rang;
      if (!anzahl) rang = (grp[i] === 4 ? kraft[i] - 80 : 0) + (karten[i][1] === 'A' && grp[i] !== 4 ? 15 : 0) - (kraft[i] < 50 ? punkte[i] / 4 : 0);
      else if (gut) rang = 50 + punkte[i] * 2 - (grp[i] === 4 ? kraft[i] / 10 - 5 : 0) + (sticht && anzahl < 3 ? kraft[i] / 8 : 0);
      else rang = -punkte[i] * 2 - (grp[i] === 4 ? 5 : 0);
      zuege.push(i + Math.round((rang + 200) * 4) * 32);
    }
    zuege.sort((a, b) => b - a);

    let best = unser[p] ? -1 : 999;
    for (const x of zuege) {
      const i = x & 31;
      const bit = 1 << i;
      const sticht = !anzahl || ((grp[i] === 4 || grp[i] === g) && kraft[i] > vornKraft);
      const los = davon || !!(gebunden && !anzahl && grp[i] === rufGruppe && bit !== rufBit);
      h[p] ^= bit;
      const w = weiter(von, anzahl + 1, anzahl ? g : grp[i], sticht ? p : vorn, sticht ? kraft[i] : vornKraft, summe + punkte[i], los, z, rest, alle, gelegt | bit);
      h[p] ^= bit;
      if (unser[p]) { if (w > best) best = w; if (best >= z) return best; }
      else { if (w < best) best = w; if (best < z) return best; }
    }
    return best;
  }

  /** Schranke für unsere Augen am Ende (samt der schon gemachten): entscheidet, ob es mindestens z sind. */
  function schranke(lage, z) {
    lage.haende.forEach((x, p) => { h[p] = bits(x); });
    const { von, karten: k } = lage.stich;
    const alle = h[0] | h[1] | h[2] | h[3];
    const fehlt = z - lage.punkte;
    if (!k.length) return lage.punkte + stichAuf(von, !!lage.davon, fehlt, summeVon(alle));
    const v = stichGewinner(k, spiel);
    return lage.punkte + weiter(von, k.length, grp[nr.get(k[0])], (von + v) % 4, kraft[nr.get(k[v])], augen(k), !!lage.davon, fehlt, summeVon(alle) + augen(k), alle | bits(k), bits(k));
  }
  const schafft = (lage, z) => schranke(lage, z) >= z;

  /** Genaue Augen am Ende, wenn ab hier alle perfekt spielen: so oft "mindestens z?" fragen, bis nichts offen ist. */
  function wert(lage, vermutung = 60) {
    let lo = lage.punkte;
    let hi = lage.punkte + augen([...lage.haende.flat(), ...lage.stich.karten]);
    let z = Math.min(hi, Math.max(lo + 1, vermutung));
    while (lo < hi) {
      const w = schranke(lage, z);
      if (w >= z) { lo = w; z = w + 1; } else { hi = w; z = w; }
      if (z <= lo) z = lo + 1;
    }
    return lo;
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

  return { wert, schafft, zuege, antwort };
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

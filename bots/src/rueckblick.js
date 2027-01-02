// Rückblick nach dem Spiel: Gab es eine Karte, bei der eine andere klar besser gewesen wäre?
// Grundlage ist nur, was Platz 0 in diesem Moment wissen konnte (partie.protokoll()). Die echten Karten der anderen
// kommen hier nie an: Sie werden immer wieder neu verteilt, passend zu Ansagen, Stoß und gelegten Karten.
//
// Lieber schweigen als falsch kritisieren. Ein Hinweis muss vier Prüfungen bestehen:
// 1. grob zählen, 2. mit neuen Verteilungen nachzählen, 3. noch einmal gegen Mitspieler, die anders spielen als unsere
// Bots, 4. mit Denk-Bots auf allen Plätzen, auch auf dem eigenen. Die Zahlen der letzten Prüfung stehen im Hinweis.
import { DECK, augen, zufall } from './karten.js';
import { bietOptionen, bietstand, gleicheAnsage } from './bieten.js';
import { gruppe, stichGewinner } from './regeln.js';
import { denkBot } from './bots/denk.js';
import { regelBot } from './bots/regel.js';
import { Spiel } from './spiel.js';

const WEITER = { art: 'weiter' };
const selten = (a) => ({ spiel: 0, weiter: 2 }[a.art] ?? 1);
const normal = regelBot();
/** Ein Regel-Bot je Platz, jeder in seiner Spielweise (stile aus dem Protokoll). Auf dem eigenen Platz der normale. */
const botsAus = (stile) => [0, 1, 2, 3].map((p) => (stile?.[p] && p ? regelBot({ spielweise: stile[p] }) : normal));
export const STUFEN = { grob: 60, genau: 200, fremd: 160, stark: 100, starkMin: 40 };
/** Ab wann ist es ein Hinweis? sieg = so viel öfter gewonnen, sicher = Vielfaches des Zufallsfehlers. */
const KLAR = { sieg: 0.1, sicher: 2.5, fremd: 0.05, stark: 0.06 };
/** Auch in einem verlorenen Spiel kann man Augen verschenken. Zählt nur, wo sie etwas wert sind (siehe augenKlar). */
const VERSCHENKT = { augen: 5, sicher: 2.5, fremd: 3 };
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;

/** Die Lage vor dem eigenen Zug Nummer i im Protokoll. */
function lageVor({ geber, regeln, hand, zuege, spiel, spieler }, i, bots) {
  const davor = zuege.slice(0, i);
  const gelegt = [[], [], [], []];
  const leer = [0, 1, 2, 3].map(() => new Set());          // Farben (oder Trumpf), die jemand sicher nicht mehr hat
  let stich = [];
  for (const { p, a } of davor) {
    if (a.art !== 'karte') continue;
    gelegt[p].push(a.karte);
    if (stich.length && gruppe(a.karte, spiel) !== gruppe(stich[0], spiel)) leer[p].add(gruppe(stich[0], spiel));
    stich = stich.length === 3 ? [] : [...stich, a.karte];
  }
  return { geber, regeln, hand, spiel, spieler, bots, davor, gelegt, leer, stich };
}

/** Hätte der Bot mit diesem Blatt genauso angesagt? */
function sagtSo({ p, a, frage: { sicht } }, hand, { bots }) {
  const o = bietOptionen(bietstand(sicht.ansagen, sicht), hand, sicht.regeln);
  return gleicheAnsage(o.length === 1 ? o[0] : bots[p]({ ...sicht, hand }, o), a);
}

/** Liefert bei jedem Aufruf eine passende Verteilung der Blätter oder null, wenn sich in max Versuchen keine findet. */
function zieher(lage, start) {
  const rnd = zufall(start);
  const { gelegt, leer, hand, davor } = lage;
  const fremd = DECK.filter((k) => !hand.includes(k) && !gelegt.flat().includes(k));
  const grp = new Map(fremd.map((k) => [k, gruppe(k, lage.spiel)]));
  // Die seltensten Ansagen zuerst prüfen: Dann scheitern unpassende Verteilungen früh.
  const ansagen = davor.filter((z) => z.p !== 0 && z.frage).sort((x, y) => selten(x.a) - selten(y.a));
  return (max = 15000) => {
    versuch: for (let v = 0; v < max; v++) {
      for (let i = fremd.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fremd[i], fremd[j]] = [fremd[j], fremd[i]]; }
      const haende = [[...hand]];
      let von = 0;
      for (let p = 1; p < 4; p++) {
        const teil = fremd.slice(von, von += 8 - gelegt[p].length);
        if (leer[p].size && teil.some((k) => leer[p].has(grp.get(k)))) continue versuch;
        haende.push([...gelegt[p], ...teil]);
      }
      for (const z of ansagen) if (!sagtSo(z, haende[z.p], lage)) continue versuch;
      if (stelle(lage, haende, true)) return haende;
    }
    return null;
  };
}

/** Spielt eine ausgedachte Verteilung bis vor meinen Zug nach. null, wenn sie nicht zum Gesehenen passt. */
function stelle(lage, haende, pruefen = false) {
  const s = new Spiel({ haende, geber: lage.geber, regeln: lage.regeln });
  /** Wer gefragt wurde und nicht gestoßen hat, hätte es mit diesem Blatt auch nicht getan. */
  const schweigen = (bis) => {
    while (!s.fertig && s.sicht(s.amZug).phase === 'stoss') {
      const q = s.amZug;
      if (bis && ['stoss', 'retour'].includes(bis.a.art) && bis.p === q) return !pruefen || q === 0 || lage.bots[q](s.sicht(q), s.optionen()).art === bis.a.art;
      if (pruefen && q !== 0 && lage.bots[q](s.sicht(q), s.optionen()).art !== 'weiter') return false;
      s.zug(q, WEITER);
    }
    return true;
  };
  try {
    for (let i = 0; i < lage.davor.length; i++) {
      const z = lage.davor[i];
      if (!schweigen(z)) return null;
      s.zug(z.p, z.a);
    }
    if (!schweigen(null) || s.amZug !== 0) return null;
  } catch { return null; }                              // Zug wäre mit diesen Karten nicht erlaubt gewesen
  return s;
}

/** Legt eine Karte, spielt zu Ende und merkt sich, was sie gebracht hat. */
function ausspielen(lage, verteilung, karte, andere, ich = normal) {
  const s = stelle(lage, verteilung);
  const nr = s.sicht(0).stiche.length;
  s.zug(0, { art: 'karte', karte });
  while (!s.fertig) { const p = s.amZug; const x = s.sicht(p); s.zug(p, p === 0 ? ich(x, s.optionen()) : (andere ?? lage.bots[p])(x, s.optionen())); }
  const { ergebnis: e, stiche, spiel } = s.sicht(0);
  const sieg = spiel.art === 'ramsch' ? e.betraege[0] > 0 : e.gewinner.includes(0);
  const wir = spiel.art === 'ramsch' ? [0] : sieg ? e.gewinner : [0, 1, 2, 3].filter((p) => !e.gewinner.includes(p));
  const spaeter = {};                                   // Karten, mit denen ich danach selbst noch gestochen habe
  stiche.slice(nr + 1).forEach((t) => { if (t.gewinner === 0) spaeter[t.karten[(4 - t.von) % 4]] = augen(t.karten); });
  return {
    cent: e.betraege[0], sieg, schneider: !sieg && !!e.stufen, spaeter, stich: wir.includes(stiche[nr].gewinner), stichAugen: augen(stiche[nr].karten),
    ende: stiche.filter((t) => wir.includes(t.gewinner)).reduce((a, t) => a + augen(t.karten), 0),
  };
}

/** Wie viel besser ist a als b in denselben Verteilungen? { cent, fehler, sieg } */
function vergleiche(a, b) {
  const paar = (f) => {
    const d = a.map((x, i) => f(x) - f(b[i]));
    const m = mittel(d);
    return [m, Math.sqrt(d.reduce((q, x) => q + (x - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length)];
  };
  const [cent, fehler] = paar((x) => x.cent);
  const [ende, endeFehler] = paar((x) => x.ende);
  return { cent, fehler, ende, endeFehler, quote: mittel(b.map((x) => +x.sieg)), sieg: mittel(a.map((x) => +x.sieg)) - mittel(b.map((x) => +x.sieg)) };
}

/** Augen verschenkt in einem Spiel, das eher verloren geht (Schneider!). Wer ohnehin gewinnt, hört nichts: Das wäre kleinlich. */
const augenKlar = (d, spiel, sicher) => spiel.art !== 'ramsch' && !spiel.zusatz && d.ende >= VERSCHENKT.augen && d.ende > sicher * d.endeFehler
  && d.sieg > -0.02 && d.quote < 0.5 && d.cent >= 0;

/** Was sich über eine Karte sagen lässt. behalten = die andere Karte, die ich dafür noch in der Hand habe. */
function bild(l, behalten) {
  const spaeter = l.map((x) => x.spaeter[behalten]).filter((x) => x !== undefined);
  const mit = l.filter((x) => x.stich);
  return {
    sieg: mittel(l.map((x) => +x.sieg)), stich: mit.length / l.length, stichAugen: mit.length ? mittel(mit.map((x) => x.stichAugen)) : 0,
    ende: mittel(l.map((x) => x.ende)), schneider: mittel(l.map((x) => +x.schneider)), spaeter: spaeter.length / l.length, spaeterAugen: spaeter.length ? mittel(spaeter) : 0,
  };
}

/**
 * Augen, die ohne Rechnen feststehen: Lege ich als Letzter und weiß, wer zu mir gehört, kann ich mitzählen.
 * { nachher: unsere Augen mit diesem Stich, noetig } oder null.
 */
function gezaehlt(lage, karte, sicht) {
  if (lage.stich.length !== 3 || !sicht.partei || sicht.spiel.art === 'ramsch') return null;
  const t = [...sicht.stich.karten, karte];
  if (stichGewinner(t, sicht.spiel) !== 3) return null;
  const wir = [0, 1, 2, 3].filter((p) => sicht.partei.includes(p) === sicht.binPartei);
  return { nachher: sicht.stiche.filter((x) => wir.includes(x.gewinner)).reduce((a, x) => a + augen(x.karten), 0) + augen(t), noetig: sicht.binPartei ? 61 : 60 };
}

/** Die Mitspieler der vierten Prüfung und ihre Verteilungen: gleich für Hinweis und Nachzählen. */
const starke = (lage) => denkBot({ runden: 10, sieben: 99, bots: lage.bots, frei: [0] });
const saatStark = (start, i) => start + 5003 + i * 101;

/**
 * Was hätten die übrigen Karten gebracht, die der Hinweis nicht nennt? Dieselben Verteilungen, dieselben starken Bots.
 * stand() = { fertig, andere: { karte: bild } | null }. Nach geduld ms zählt, was bis dahin fertig ist, ab starkMin Runden.
 */
export function nachzaehlen(protokoll, hinweis, { start = 1, geduld = Infinity } = {}) {
  const i = protokoll.zuege.findIndex((z) => z.p === 0 && z.nr === hinweis.nr);
  const lage = lageVor(protokoll, i, botsAus(protokoll.stile));
  const karten = hinweis.darf.filter((k) => k !== hinweis.best && k !== hinweis.wahl);
  const zieh = zieher(lage, saatStark(start, i));
  const denker = starke(lage);
  const l = Object.fromEntries(karten.map((k) => [k, []]));
  let n = 0;
  let fertig = !karten.length;
  let schluss = null;
  return {
    schritt(ms) {
      const ende = performance.now() + ms;
      schluss ??= performance.now() + geduld;
      while (!fertig && performance.now() < ende) {
        const v = zieh();
        if (!v) { fertig = true; break; }
        for (const k of karten) l[k].push(ausspielen(lage, v, k, denker, denker));
        n++;
        fertig = n >= hinweis.runden || performance.now() > schluss;
      }
      return fertig;
    },
    stand: () => ({ fertig, andere: fertig && (!karten.length || n >= Math.min(STUFEN.starkMin, hinweis.runden)) ? Object.fromEntries(karten.map((k) => [k, bild(l[k], hinweis.best)])) : null }),
  };
}

/**
 * Prüft alle eigenen Karten eines fertigen Spiels. schritt(ms) rechnet etwa so lange, stand() zeigt { fertig, anteil, hinweis }.
 * hinweis = null oder die eine Stelle, an der am meisten drin war.
 */
export function rueckblick(protokoll, { start = 1, geduld = Infinity } = {}) {      // geduld: etwa so viele ms für die vierte Prüfung einer Stelle, doppelt so viele für alle zusammen
  const arbeit = ablauf();
  let fertig = false;
  let hinweis = null;
  let anteil = 0;
  let geprueft = 0;
  let schluss = null;                                   // dann ist die Geduld für die vierte Prüfung zu Ende
  let chance = null;                                    // Gewinnchance der besten Karte bei der ersten eigenen Wahl

  function* ablauf() {
    const stellen = protokoll.zuege.map((z, i) => ({ ...z, i })).filter((z) => z.p === 0 && z.a.art === 'karte' && !z.bot && z.darf.length > 1);
    const verdacht = [];
    const bots = botsAus(protokoll.stile);
    for (const [n, z] of stellen.entries()) {
      const lage = lageVor(protokoll, z.i, bots);
      const zieh = zieher(lage, start + z.i * 101);
      const l = Object.fromEntries(z.darf.map((k) => [k, []]));
      let v = null;
      for (let r = 0; r < STUFEN.grob; r++) {
        v = zieh();
        if (!v) break;
        for (const k of z.darf) l[k].push(ausspielen(lage, v, k));
        yield;
      }
      anteil = 0.6 * (n + 1) / stellen.length;
      if (!v) continue;                                 // zu ungewöhnlich gelaufen, um etwas zu behaupten
      geprueft++;
      const wert = (k) => mittel(l[k].map((x) => x.cent));
      const best = z.darf.reduce((a, b) => (wert(b) > wert(a) ? b : a), z.a.karte);
      chance ??= Math.max(...z.darf.map((k) => mittel(l[k].map((x) => +x.sieg))));
      if (best !== z.a.karte) {
        const d = vergleiche(l[best], l[z.a.karte]);
        if (d.sieg >= 0.07 && d.cent > 1.5 * d.fehler) { verdacht.push({ z, lage, best, d, art: 'sieg' }); continue; }
      }
      const ende = (k) => mittel(l[k].map((x) => x.ende));
      const mehr = z.darf.reduce((a, b) => (ende(b) > ende(a) ? b : a), z.a.karte);
      const d = vergleiche(l[mehr], l[z.a.karte]);
      if (mehr !== z.a.karte && augenKlar(d, lage.spiel, 1.5)) verdacht.push({ z, lage, best: mehr, d, art: 'augen' });
    }
    // Das Größte zuerst: Der erste Verdacht, der alle Prüfungen besteht, wird der Hinweis.
    verdacht.sort((a, b) => (a.art === 'augen') - (b.art === 'augen') || (a.art === 'sieg' ? b.d.cent - a.d.cent : b.d.ende - a.d.ende));
    for (const [n, x] of verdacht.entries()) {
      const h = yield* nachpruefen(x);
      anteil = 0.6 + 0.4 * (n + 1) / verdacht.length;
      if (h) { hinweis = h; break; }
    }
    anteil = 1;
  }

  function* zaehle({ z, lage, best }, n, saat, andere, ich, genug = () => false) {
    const zieh = zieher(lage, saat);
    const l = { gut: [], wahl: [] };
    for (let r = 0; r < n && !genug(l); r++) {
      const v = zieh();
      if (!v) return null;
      l.gut.push(ausspielen(lage, v, best, andere, ich));
      l.wahl.push(ausspielen(lage, v, z.a.karte, andere, ich));
      yield;
    }
    return l;
  }

  function* nachpruefen(x) {
    const { z, lage, best, art } = x;
    const saat = start + 5000 + z.i * 101;
    const l = yield* zaehle(x, STUFEN.genau, saat);
    if (!l) return null;
    const d = vergleiche(l.gut, l.wahl);
    if (art === 'sieg' ? d.sieg < KLAR.sieg || d.cent < KLAR.sicher * d.fehler : !augenKlar(d, lage.spiel, VERSCHENKT.sicher)) return null;
    const rnd = zufall(saat + 1);
    const anders = (sicht, o) => (rnd() < 0.2 ? o[Math.floor(rnd() * o.length)] : lage.bots[sicht.platz](sicht, o));
    const f = yield* zaehle(x, STUFEN.fremd, saat + 2, anders);
    if (!f) return null;
    const g = vergleiche(f.gut, f.wahl);
    if (art === 'sieg' ? g.sieg < KLAR.fremd : g.ende < VERSCHENKT.fremd || g.cent < 0) return null;
    // Jetzt denken alle mit. Aus meinen Ansagen schließen sie nichts: Menschen sagen anders an als Bots.
    const denker = starke(lage);
    const ende = performance.now() + geduld;
    schluss ??= ende + geduld;
    const klar = (v, faktor) => (art === 'sieg' ? v.sieg >= KLAR.stark * faktor && v.cent > faktor * v.fehler : v.ende >= VERSCHENKT.fremd * faktor && v.cent >= 0);
    const k = yield* zaehle(x, STUFEN.stark, saatStark(start, z.i), denker, denker, ({ gut, wahl }) => performance.now() > schluss || gut.length >= STUFEN.starkMin && (performance.now() > ende || (gut.length === STUFEN.starkMin && !klar(vergleiche(gut, wahl), 0.5))));
    if (!k || k.gut.length < STUFEN.starkMin) return null;       // nicht fertig geworden: lieber schweigen
    const s = vergleiche(k.gut, k.wahl);
    if (!klar(s, 1)) return null;
    const { regeln, ...sicht } = stelle(lage, zieher(lage, saat)()).sicht(0);      // nur das eigene Blatt und was offen lag
    return {
      art, nr: z.nr, stich: sicht.stiche.length + 1, spiel: lage.spiel, spieler: lage.spieler, binPartei: sicht.binPartei, tisch: { von: sicht.stich.von, karten: [...sicht.stich.karten] },
      hand: [...sicht.hand], wahl: z.a.karte, best, cent: s.cent, bild: { wahl: bild(k.wahl, best), best: bild(k.gut, z.a.karte) },
      zaehlen: gezaehlt(lage, z.a.karte, sicht), sicht: structuredClone(sicht), darf: [...z.darf], runden: k.gut.length,
    };
  }

  return {
    schritt(ms) {
      const ende = performance.now() + ms;
      while (!fertig && performance.now() < ende) fertig = arbeit.next().done;
      return fertig;
    },
    stand: () => ({ fertig, anteil, geprueft, chance, hinweis }),
  };
}

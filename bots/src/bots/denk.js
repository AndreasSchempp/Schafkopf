// Denk-Bot: überlegt vor jeder Karte. Er verteilt alles, was er nicht sieht, viele Male neu (passend zu Ansagen, Stoß
// und gelegten Karten), spielt jede erlaubte Karte mit Regel-Bots zu Ende und legt die, die im Schnitt am meisten bringt.
// Ansagen, Klopfen und Stoß macht er wie der Regel-Bot: Dort brachte das Durchrechnen keinen messbaren Vorteil.
// Eisernes Gesetz: Auch er kennt nur seine sicht. Alle Verteilungen hier sind ausgedacht.
import { DECK, zufall } from '../karten.js';
import { ansagbar, erlaubteKarten, gruppe, rang, stichGewinner } from '../regeln.js';
import { auswerten } from '../abrechnung.js';
import { regelBot } from './regel.js';

const WEITER = { art: 'weiter' };
const regel = regelBot();
const ALLE = [regel, regel, regel, regel];
const reihum = (von) => [0, 1, 2, 3].map((i) => (von + i) % 4);
export const DENK = { runden: 60, ms: Infinity, sieben: 15 };

/**
 * Alles Feste aus der eigenen Sicht: wer was gelegt hat, wem welche Farbe fehlt, wie die Ansagen liefen.
 * bots: wie die anderen vermutlich spielen, je Platz. frei: Plätze, aus deren Ansagen und Stößen nichts geschlossen wird (Menschen).
 */
function lageAus(sicht, bots, frei) {
  const { platz, hand, spiel, stiche, stich, ansagen, klopfer, vorhand, regeln } = sicht;
  const gelegt = [[], [], [], []];
  const leer = [0, 1, 2, 3].map(() => new Set());
  for (const { von, karten } of [...stiche, stich]) {
    karten.forEach((k, i) => {
      const p = (von + i) % 4;
      gelegt[p].push(k);
      if (i && gruppe(k, spiel) !== gruppe(karten[0], spiel)) leer[p].add(gruppe(karten[0], spiel));
    });
  }
  const weg = new Set([...hand, ...gelegt.flat()]);
  const fremd = DECK.filter((k) => !weg.has(k));
  // Jede fremde Ansage noch einmal als Frage stellen: Hätte der Regel-Bot mit diesem Blatt genauso angesagt?
  const fragen = ansagen.map((a, i) => {
    const davor = ansagen.slice(0, i);
    const gespielt = davor.filter((x) => x.art !== 'weiter');
    return {
      a, p: a.platz, letzte: !ansagen.slice(i + 1).some((x) => x.platz === a.platz && x.art !== 'weiter'),
      hoch: Math.max(-1, ...gespielt.map((x) => rang({ art: x.art, farbe: 'E', zusatz: x.zusatz }, regeln))),
      muss: klopfer === a.platz && !gespielt.length && davor.filter((x) => x.platz !== a.platz).length === 3,
      sicht: { platz: a.platz, vorhand, regeln, phase: 'ansage', klopfer, ansagen: davor, spiel: null, spieler: null, binPartei: false, partei: null, stoss: null, retour: null, stiche: [], stich: null, ergebnis: null },
    };
  }).filter((f) => f.p !== platz && !frei.includes(f.p)).sort((x, y) => (x.a.art === 'weiter') - (y.a.art === 'weiter'));      // Seltenes zuerst: scheitert früh
  return { sicht, bots, frei, gelegt, leer, fremd, grp: new Map(fremd.map((k) => [k, gruppe(k, spiel)])), fragen };
}

function sagtSo({ a, p, letzte, hoch, muss, sicht }, hand, { spiel, spieler }, bots) {
  const spiele = ansagbar(hand, sicht.regeln).filter((y) => rang(y, sicht.regeln) > hoch).map((x) => ({ art: 'spiel', spiel: x }));
  const b = bots[p]({ ...sicht, hand }, muss && spiele.length ? spiele : [WEITER, ...spiele]);
  if (b.art === 'weiter' || a.art === 'weiter') return b.art === a.art;
  if (b.spiel.art !== a.art || b.spiel.zusatz !== a.zusatz) return false;
  return !(p === spieler && letzte) || b.spiel.farbe === spiel.farbe;
}

/** Hätten alle mit diesen Blättern genauso gestoßen oder geschwiegen? Gefragt wird reihum vor der ersten Karte. */
function stoesstSo({ platz, spiel, spieler, regeln, stoss, retour, vorhand }, haende, partei, bots, frei) {
  if (!regeln.stoss.an || spieler === null) return true;
  const passt = (wer, art, gegeben) => {
    for (const p of reihum(vorhand)) {
      if (!wer(p)) continue;
      if (p !== platz && !frei.includes(p) && (bots[p]({ phase: 'stoss', platz: p, hand: haende[p], spiel }, [WEITER, { art }]).art === art) !== (p === gegeben)) return false;
      if (p === gegeben) return true;
    }
    return gegeben === null;
  };
  return passt((p) => !partei.includes(p), 'stoss', stoss) && (stoss === null || passt((p) => partei.includes(p), 'retour', retour));
}

const parteiVon = ({ spiel, spieler }, haende) => (spieler === null ? [] : spiel.art === 'sau' ? [spieler, haende.findIndex((h) => h.includes(`${spiel.farbe}A`))] : [spieler]);

/** Waren alle gelegten Karten mit diesen Blättern erlaubt? Liefert auch, ob jemand mit der Rufsau davongelaufen ist. */
function nachgelegt({ spiel, stiche, stich, regeln }, haende) {
  const rest = haende.map((h) => h);
  const ruf = `${spiel.farbe}A`;
  let davon = false;
  for (const { von, karten } of [...stiche, stich]) {
    for (let i = 0; i < karten.length; i++) {
      const p = (von + i) % 4;
      if (!erlaubteKarten(rest[p], karten.slice(0, i), spiel, regeln, davon).includes(karten[i])) return null;
      if (spiel.art === 'sau' && !i && karten[0] !== ruf && rest[p].includes(ruf) && gruppe(karten[0], spiel) === spiel.farbe) davon = true;
      rest[p] = rest[p].filter((k) => k !== karten[i]);
    }
  }
  return { rest, davon };
}

/**
 * Liefert bei jedem Aufruf eine passende Verteilung. Findet sich keine, weil jemand anders ansagt als ein Regel-Bot
 * (Menschen!), zählen erst die Stöße und das Passen nicht mehr, dann auch die Ansagen nicht.
 */
function verteiler(lage, rnd) {
  const { sicht, bots, frei, gelegt, leer, fremd, grp, fragen } = lage;
  let stufe = 0;
  const versuch = () => {
    for (let i = fremd.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fremd[i], fremd[j]] = [fremd[j], fremd[i]]; }
    const haende = [];
    let von = 0;
    for (let p = 0; p < 4; p++) {
      if (p === sicht.platz) { haende.push([...gelegt[p], ...sicht.hand]); continue; }
      const teil = fremd.slice(von, von += 8 - gelegt[p].length);
      if (leer[p].size && teil.some((k) => leer[p].has(grp.get(k)))) return null;
      haende.push([...gelegt[p], ...teil]);
    }
    for (const f of fragen) if ((stufe === 0 || (stufe === 1 && f.a.art !== 'weiter')) && !sagtSo(f, haende[f.p], sicht, bots)) return null;
    const partei = parteiVon(sicht, haende);
    if (sicht.spiel.art === 'sau' && (new Set(partei).size < 2 || !rufbarVon(haende[sicht.spieler], sicht.spiel))) return null;
    // Ob ich zur Partei gehöre und wer sonst, weiß ich teils sicher
    if (sicht.binPartei !== partei.includes(sicht.platz) || (sicht.partei && !partei.every((p) => sicht.partei.includes(p)))) return null;
    if (stufe === 0 && !stoesstSo(sicht, haende, partei, bots, frei)) return null;
    const n = nachgelegt(sicht, haende);
    return n && { haende, partei, ...n };
  };
  return () => {
    for (; stufe < 3; stufe++) for (let v = 0; v < 6000; v++) { const x = versuch(); if (x) return x; }
    return null;
  };
}
const rufbarVon = (hand, { farbe }) => !hand.includes(`${farbe}A`) && hand.some((k) => k[0] === farbe && !['O', 'U'].includes(k[1]));

/** Legt karte und spielt mit Regel-Bots zu Ende. Ohne den echten Tisch, damit es schnell geht (Test vergleicht beide). */
export function zuEnde(sicht, { haende, partei, rest, davon }, karte, bots = ALLE) {
  const { spiel, regeln, spieler } = sicht;
  const ruf = spiel.art === 'sau' ? `${spiel.farbe}A` : null;
  const hand = [...rest];
  const stiche = [...sicht.stiche];
  let stich = { von: sicht.stich.von, karten: [...sicht.stich.karten] };
  let lief = davon;
  let offen = !!sicht.partei;
  let naechste = karte;
  while (stiche.length < 8) {
    const p = (stich.von + stich.karten.length) % 4;
    let k = naechste;
    naechste = null;
    if (!k) {
      const darf = erlaubteKarten(hand[p], stich.karten, spiel, regeln, lief);
      k = darf.length === 1 ? darf[0] : bots[p]({
        platz: p, vorhand: sicht.vorhand, regeln, phase: 'karte', hand: hand[p], klopfer: sicht.klopfer, ansagen: sicht.ansagen, spiel, spieler,
        binPartei: partei.includes(p), partei: offen ? partei : null, stoss: sicht.stoss, retour: sicht.retour, stiche, stich, ergebnis: null,
      }, darf.map((x) => ({ art: 'karte', karte: x }))).karte;
    }
    if (k === ruf) offen = true;
    else if (ruf && !stich.karten.length && hand[p].includes(ruf) && gruppe(k, spiel) === spiel.farbe) lief = true;
    hand[p] = hand[p].filter((x) => x !== k);
    stich.karten.push(k);
    if (stich.karten.length < 4) continue;
    const gewinner = (stich.von + stichGewinner(stich.karten, spiel)) % 4;
    stiche.push({ ...stich, gewinner });
    if (spiel.zusatz === 'tout' && !partei.includes(gewinner)) break;
    stich = { von: gewinner, karten: [] };
  }
  return auswerten({ spiel, partei, haende, stiche, geklopft: sicht.klopfer !== null, stoss: sicht.stoss !== null, retour: sicht.retour !== null }, regeln);
}

/** Eine Zahl aus der Sicht: Dieselbe Lage denkt immer dasselbe (wichtig für "Zurück" und Tests). */
function saatAus({ platz, hand, stiche, stich }) {
  let h = 2166136261 + platz;
  for (const c of [hand, ...stiche.map((s) => s.karten), stich.karten].flat().join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Überlegt eine Karte. Liefert { karte, n, werte: { Karte: Cent im Schnitt } }. */
export function ueberlege(sicht, karten, { runden = DENK.runden, ms = DENK.ms, sieben = DENK.sieben, start = 0, bots = ALLE, frei = [] } = {}) {
  const vorgabe = regel(sicht, karten.map((karte) => ({ art: 'karte', karte }))).karte;
  if (karten.length === 1) return { karte: karten[0], n: 0, werte: {} };
  const ende = performance.now() + ms;
  const zieh = verteiler(lageAus(sicht, bots, frei), zufall((saatAus(sicht) + start) >>> 0));
  const liste = Object.fromEntries(karten.map((k) => [k, []]));
  let drin = [...karten];
  let n = 0;
  const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  while (n < runden && drin.length > 1 && (n < 8 || performance.now() < ende)) {
    const v = zieh();
    if (!v) break;
    for (const k of drin) liste[k].push(zuEnde(sicht, v, k, bots).betraege[sicht.platz]);
    n++;
    // Was klar schlechter ist, nicht weiter mitrechnen. Die gesparte Zeit fehlt am Handy sonst.
    if (n % sieben) continue;
    const best = drin.reduce((a, b) => (mittel(liste[b]) > mittel(liste[a]) ? b : a));
    drin = drin.filter((k) => {
      if (k === best) return true;
      const d = liste[best].map((x, i) => x - liste[k][i]);
      const m = mittel(d);
      const fehler = Math.sqrt(d.reduce((q, x) => q + (x - m) ** 2, 0) / (n - 1) / n);
      return m <= 2.5 * fehler || (k === vorgabe && m === 0);
    });
  }
  const werte = Object.fromEntries(drin.filter((k) => liste[k].length).map((k) => [k, mittel(liste[k])]));
  if (n < 8 && drin.length > 1) return { karte: vorgabe, n, werte };
  // Bei Gleichstand wie der Regel-Bot
  const karte = drin.reduce((a, b) => (werte[b] > werte[a] ? b : a), drin.includes(vorgabe) ? vorgabe : drin[0]);
  return { karte, n, werte };
}

export function denkBot(einstellung = {}) {
  return (sicht, optionen) => {
    if (sicht.phase !== 'karte' || optionen.length === 1) return regel(sicht, optionen);
    const { karte } = ueberlege(sicht, optionen.map((o) => o.karte), einstellung);
    return optionen.find((o) => o.karte === karte);
  };
}

// Sucht schwere Rätsel für den Kalender, alle aus der ersten Runde: Stellen, an denen die naheliegende Karte (die unser Regel-Bot legt) falsch ist.
// Aufruf: node kalender/suchen.js Sekunden Ausgabedatei [Startzahl] [karten|dagegen|ansage|stoss]. Die Funde NICHT ins öffentliche Repo legen, sie enthalten die Lösungen.
//
// Jede Stelle muss mehrere Prüfungen bestehen: viele Kartenverteilungen, die zu den Ansagen passen; dasselbe noch einmal nur mit
// Verteilungen, in denen die anderen auch genau so gelegt hätten; und der Löser mit offenen Karten.
import { writeFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DECK, zufall } from '../bots/src/karten.js';
import { ansagbar, gruppe, rang } from '../bots/src/regeln.js';
import { regelBot } from '../bots/src/bots/regel.js';
import { Spiel } from '../bots/src/spiel.js';
import { bewerte, bewerteAnsage, spielKennung, urteil, urteilAnsage } from '../bots/raetsel-suchen.js';

const REGELN = { klopfen: { an: false }, stoss: { an: false } };
const bot = regelBot();
const kopie = structuredClone;
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Wie verteiler() in raetsel-suchen.js, nur viel schneller: Was jemand ansagt, hängt allein an seinem eigenen Blatt.
 * Darum wird jede Ansage einzeln geprüft, die seltenste (Solo, Wenz) zuerst, ohne das ganze Spiel nachzuspielen.
 * lage.gesagt: [[platz, sicht, aktion]] aus dem echten Spiel; das Blatt darin wird immer durch das neue ersetzt.
 * streng: Auch jede gelegte Karte der anderen muss die sein, die der Bot mit diesem Blatt gelegt hätte.
 */
export function zieher(lage, start, streng) {
  const rnd = zufall(start);
  const gelegt = [[], [], [], []];
  const leer = [0, 1, 2, 3].map(() => new Set());
  let stich = [];
  for (const [p, a] of lage.zuege) {
    if (a.art !== 'karte') continue;
    gelegt[p].push(a.karte);
    if (stich.length && gruppe(a.karte, lage.spiel) !== gruppe(stich[0], lage.spiel)) leer[p].add(gruppe(stich[0], lage.spiel));
    stich = stich.length === 3 ? [] : [...stich, a.karte];
  }
  const fremd = DECK.filter((k) => !lage.hand.includes(k) && !gelegt.flat().includes(k));
  const grp = new Map(fremd.map((k) => [k, gruppe(k, lage.spiel)]));
  const hoch = (sicht) => Math.max(-1, ...sicht.ansagen.filter((y) => y.art !== 'weiter').map((y) => rang({ art: y.art, farbe: 'E', zusatz: y.zusatz }, sicht.regeln)));
  const fragen = lage.gesagt.filter(([p]) => p !== lage.platz).map(([p, sicht, a]) => ({ p, sicht, a, hoch: hoch(sicht) })).sort((a, b) => (a.a.art === 'weiter') - (b.a.art === 'weiter'));
  return (max = 60000) => {
    versuch: for (let v = 0; v < max; v++) {
      for (let i = fremd.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fremd[i], fremd[j]] = [fremd[j], fremd[i]]; }
      let von = 0;
      const haende = [];
      for (let p = 0; p < 4; p++) {
        if (p === lage.platz) { haende.push([...gelegt[p], ...lage.hand]); continue; }
        const teil = fremd.slice(von, von += 8 - gelegt[p].length);
        if (leer[p].size && teil.some((k) => leer[p].has(grp.get(k)))) continue versuch;
        haende.push([...gelegt[p], ...teil]);
      }
      for (const f of fragen) {
        const spiele = ansagbar(haende[f.p], f.sicht.regeln).filter((y) => rang(y, f.sicht.regeln) > f.hoch).map((spiel) => ({ art: 'spiel', spiel }));
        if (!gleich(bot({ ...f.sicht, hand: haende[f.p] }, [{ art: 'weiter' }, ...spiele]), f.a)) continue versuch;
      }
      if (!erlaubtSo(haende, lage, streng)) continue;
      return haende;
    }
    return null;
  };
}
/** War jede gelegte Karte erlaubt, und (streng) hätte der Bot sie auch gelegt? */
function erlaubtSo(haende, lage, streng) {
  if (!lage.zuege.some(([, a]) => a.art === 'karte')) return true;
  const s = new Spiel({ haende, geber: lage.geber, regeln: REGELN });
  for (const [p, a] of lage.zuege) {
    if (streng && a.art === 'karte' && p !== lage.platz && !gleich(bot(s.sicht(p), s.optionen()), a)) return false;
    try { s.zug(p, a); } catch { return false; }
  }
  return true;
}

/** Karten im ersten Stich, an jeder der vier Stellen. Sauspiele sind häufig und werden darum seltener genommen. ohneSolo: nur Sauspiel und Gegenspiel. */
function karten(start, melde, ohneSolo = false) {
  const s = new Spiel({ start, geber: start % 4, regeln: REGELN });
  const zuege = [];
  const gesagt = [];
  const rnd = zufall(start);
  while (!s.fertig) {
    const p = s.amZug;
    const x = s.sicht(p);
    const o = s.optionen();
    const a = bot(x, o);
    if (x.phase === 'karte') {
      if (x.stiche.length) return;
      const art = x.spiel.art;
      if (o.length >= 3 && (ohneSolo ? art === 'sau' || (art !== 'ramsch' && x.spieler !== p) : rnd() < (art === 'sau' ? 0.6 : 1))) {
        const lage = { geber: start % 4, zuege: kopie(zuege), platz: p, hand: [...x.hand], spiel: x.spiel, gesagt };
        const k = o.map((y) => y.karte);
        const w = pruefe(lage, k, a.karte, art);
        delete lage.gesagt;
        if (w) { melde({ kapitel: art === 'ramsch' ? 'ramsch' : x.binPartei ? 'spielen' : 'dagegen', start, ...lage, spieler: x.spieler, bot: a.karte, stichNr: x.stiche.length + 1, ...w }); return; }
      }
    }
    if (x.phase === 'ansage') gesagt.push([p, x, a]);
    zuege.push([p, kopie(a)]);
    s.zug(p, a);
  }
}

/** null oder { w, gut, abstand, streng, offen }: Der Bot liegt klar daneben, und alle Rechnungen sind sich einig. */
function pruefe(lage, k, wahl, art) {
  const stufe = (n, start, luecke, streng = false, offen = 0) => {
    const w = bewerte(lage, k, n, offen, start, zieher(lage, start, streng));
    if (!w) return null;
    const u = urteil(w);
    return !u.gut.includes(wahl) && u.best - w[wahl].sieg >= luecke && u.best >= 0.15 && u.best <= 0.97 && u.gut.length * 2 <= k.length + 1 ? { w, u } : null;
  };
  const kurz = bewerte(lage, k, 10, 0, 9, zieher(lage, 9, false));          // schnell aussortieren, wo der Bot vorn liegt
  if (!kurz || Math.max(...k.map((c) => kurz[c].sieg)) - kurz[wahl].sieg < 0.1) return null;
  if (!stufe(24, 1, 0.12) || !stufe(120, 2, 0.08)) return null;
  const locker = stufe(300, 3, 0.06, false, art === 'ramsch' ? 0 : 24);
  if (!locker || locker.u.abstand < 0.05) return null;
  const streng = stufe(120, 4, 0.05, true);
  if (!streng || !streng.u.gut.some((c) => locker.u.gut.includes(c))) return null;
  if (art !== 'ramsch') {
    const off = (l) => Math.max(...l.map((c) => locker.w[c].perfekt));
    const falsch = k.filter((c) => !locker.u.gut.includes(c));
    if (off(locker.u.gut) < off(falsch) - 0.05 || off(locker.u.gut) <= off([wahl])) return null;
  }
  return { w: locker.w, ws: streng.w, gut: locker.u.gut, gutStreng: streng.u.gut, abstand: locker.u.abstand, falle: locker.u.best - locker.w[wahl].sieg };
}

/** Ansagen, bei denen der Bot danebenliegt. */
function ansagen(start, melde) {
  const s = new Spiel({ start, geber: start % 4, regeln: REGELN });
  const zuege = [];
  while (s.sicht(0).phase === 'ansage') {
    const p = s.amZug;
    const x = s.sicht(p);
    const o = s.optionen();
    const a = bot(x, o);
    if (o.length > 2) {
      const sicht = { platz: p, hand: x.hand, vorhand: x.vorhand, klopfer: null, ansagen: x.ansagen, regeln: REGELN };
      const daneben = (n, st, luecke) => { const w = bewerteAnsage(sicht, n, st); if (!w) return null; const u = urteilAnsage(w); const b = w[spielKennung(a)]; return b && !u.gut.includes(spielKennung(a)) && Math.max(...Object.values(w).map((y) => y.cent)) - b.cent >= luecke ? { w, u } : null; };
      const r = daneben(30, 1, 6) && daneben(150, 2, 5) && daneben(400, 3, 4);
      if (r && r.u.abstand >= 3) { melde({ kapitel: 'ansage', start, geber: start % 4, zuege: kopie(zuege), platz: p, hand: [...x.hand], ansagen: x.ansagen, bot: spielKennung(a), w: r.w, ...r.u, haende: [0, 1, 2, 3].map((q) => [...s.sicht(q).hand]) }); return; }
    }
    zuege.push([p, kopie(a)]);
    s.zug(p, a);
  }
}

/** Stoß geben oder nicht? Verglichen wird in denselben Verteilungen, einmal mit und einmal ohne Stoß. */
export function stossWert(lage, n, start) {
  const zieh = zieher(lage, start, false);
  const z = { stoss: 0, weiter: 0, sieg: 0, q: 0, n: 0 };
  for (let v = 0; z.n < n && v < n * 30; v++) {
    const haende = zieh();
    if (!haende) return null;
    const nach = (art) => {
      const s = new Spiel({ haende, geber: lage.geber, regeln: { klopfen: { an: false } } });
      // Wer nach einem Stoß gefragt wird, hängt von den Karten ab. Darum nicht nachspielen, sondern jeden fragen: Niemand hat bisher gestoßen.
      const frage = (bis) => {
        while (!s.fertig && s.sicht(s.amZug).phase === 'stoss' && !(bis && s.amZug === lage.platz)) {
          if (s.amZug !== lage.platz && bot(s.sicht(s.amZug), s.optionen()).art !== 'weiter') return false;
          s.zug(s.amZug, { art: 'weiter' });
        }
        return true;
      };
      for (const [p, a] of lage.zuege) {
        if (!frage(false) || s.amZug !== p) return null;
        if (p !== lage.platz && JSON.stringify(bot(s.sicht(p), s.optionen())) !== JSON.stringify(a)) return null;
        try { s.zug(p, a); } catch { return null; }
      }
      if (!frage(true) || s.amZug !== lage.platz || s.sicht(lage.platz).phase !== 'stoss') return null;
      s.zug(lage.platz, { art });
      while (!s.fertig) { const p = s.amZug; s.zug(p, bot(s.sicht(p), s.optionen())); }
      return s.ergebnis;
    };
    const mit = nach('stoss');
    if (!mit) continue;
    const ohne = nach('weiter');
    const d = mit.betraege[lage.platz] - ohne.betraege[lage.platz];
    z.n++; z.stoss += mit.betraege[lage.platz]; z.weiter += ohne.betraege[lage.platz]; z.sieg += mit.gewinner.includes(lage.platz); z.q += d * d;
  }
  return z.n < n ? null : { stoss: { cent: z.stoss / n, quote: z.sieg / n }, weiter: { cent: z.weiter / n } };
}
function stoesse(start, melde) {
  const s = new Spiel({ start, geber: start % 4, regeln: { klopfen: { an: false } } });
  const zuege = [];
  const gesagt = [];
  const gelegt = [[], [], [], []];
  while (!s.fertig) {
    const p = s.amZug;
    const x = s.sicht(p);
    const a = bot(x, s.optionen());
    if (x.stiche.length) return;
    if (x.phase === 'stoss' && x.stoss === null) {
      const lage = { geber: start % 4, zuege: kopie(zuege), platz: p, hand: [...x.hand], spiel: x.spiel, gesagt };
      const f = (n, st, l) => { const w = stossWert(lage, n, st); return w && Math.abs(w.stoss.cent - w.weiter.cent) >= l && (w.stoss.cent > w.weiter.cent) !== (a.art === 'stoss') ? w : null; };
      const w = f(30, 1, 5) && f(150, 2, 4) && f(400, 3, 4);
      delete lage.gesagt;
      if (w) { melde({ kapitel: 'stoss', start, ...lage, spieler: x.spieler, bin: x.binPartei, bot: a.art, w, gut: [w.stoss.cent > w.weiter.cent ? 'stoss' : 'weiter'], abstand: Math.abs(w.stoss.cent - w.weiter.cent), haende: [0, 1, 2, 3].map((q) => [...gelegt[q], ...s.sicht(q).hand]) }); return; }
    }
    if (a.art === 'karte') gelegt[p].push(a.karte);
    if (x.phase === 'ansage') gesagt.push([p, x, a]);
    if (x.phase !== 'stoss') zuege.push([p, kopie(a)]);
    s.zug(p, a);
  }
}

if (process.send && process.argv[1]?.endsWith('kalender/suchen.js')) {
  process.on('disconnect', () => process.exit());
  process.on('message', ({ nr, kerne, ende, start, nur }) => {
    let gesehen = 0;
    const melde = (f) => process.send({ f });
    for (let i = start + nr; Date.now() < ende; i += kerne, gesehen++) {
      const wahl = nur ?? ['karten', 'karten', 'karten', 'karten', 'stoss', 'ansage'][gesehen % 6];
      ({ karten, dagegen: (a, b) => karten(a, b, true), ansage: ansagen, stoss: stoesse })[wahl](i, melde);
    }
    process.send({ gesehen });
  });
} else if (process.argv[1]?.endsWith('kalender/suchen.js')) {
  const kerne = availableParallelism();
  const funde = [];
  const ende = Date.now() + Number(process.argv[2] ?? 60) * 1000;
  const datei = process.argv[3] ?? 'funde.json';
  let gesehen = 0;
  await Promise.all(Array.from({ length: kerne }, (_, nr) => new Promise((ok) => {
    const k = fork(fileURLToPath(import.meta.url));
    k.on('message', (m) => { if (m.f) { funde.push(m.f); writeFileSync(datei, JSON.stringify(funde)); } else { gesehen += m.gesehen; k.kill(); ok(); } });
    k.send({ nr, kerne, ende, start: Number(process.argv[4] ?? 20270101), nur: process.argv[5] });
  })));
  const zahl = {};
  for (const f of funde) { const n = `${f.kapitel} ${f.spiel?.art ?? ''} ${f.stichNr ?? ''}`; zahl[n] = (zahl[n] ?? 0) + 1; }
  console.log(gesehen, 'Spiele', funde.length, 'Funde', zahl);
}

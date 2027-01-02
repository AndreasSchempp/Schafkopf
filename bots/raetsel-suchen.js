// Sucht Rätsel aus der ersten Runde in Bot-Spielen: Was ansagen, welche Karte legen? Bewertet jede Möglichkeit.
// Aufruf: node raetsel-suchen.js [Sekunden] [Ausgabedatei]. Aus den Funden sind die Rätsel in
// src/raetsel-daten.js von Hand ausgewählt und erklärt.
//
// So wird bewertet: Die fremden Karten werden immer neu verteilt. Es zählen nur Verteilungen, die zu allem passen, was
// Platz 0 gehört und gesehen hat (Ansagen, gefallene Karten, wer nicht bedienen konnte). In jeder Verteilung wird jede
// Karte einmal gelegt, danach spielen alle vier wie der Regel-Bot weiter, jeder nur mit seiner eigenen Sicht.
// Als Gegenprobe rechnet der Löser dieselben Verteilungen mit offenen Karten durch. Nur wenn beide Wege dieselbe Karte
// vorn sehen, taugt die Stelle als Rätsel.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { DECK, augen, zufall } from './src/karten.js';
import { bietstand, gleicheAnsage } from './src/bieten.js';
import { ansagbar, gruppe, rang } from './src/regeln.js';
import { blattpunkte } from './src/bots/blatt.js';
import { REGEL_SPIELWEISE, regelBot } from './src/bots/regel.js';
import { chancen } from './src/chancen.js';
import { Spiel } from './src/spiel.js';
import { lege, loeser } from './src/loeser.js';

const REGELN = { klopfen: { an: false }, stoss: { an: false } };
const bot = regelBot();

/** Lage aus Sicht von platz: { geber, zuege: [[platz, aktion]], platz, hand (Rest), spiel }. Liefert passende Verteilungen. */
export function verteiler({ geber, zuege, platz, hand, spiel }, start = 1) {
  const rnd = zufall(start);
  const gelegt = [[], [], [], []];
  const frei = [0, 1, 2, 3].map(() => new Set());                  // Farben (oder Trumpf), die jemand sicher nicht mehr hat
  let stich = [];
  for (const [p, a] of zuege) {
    if (a.art !== 'karte') continue;
    gelegt[p].push(a.karte);
    if (stich.length && gruppe(a.karte, spiel) !== gruppe(stich[0], spiel)) frei[p].add(gruppe(stich[0], spiel));
    stich = stich.length === 3 ? [] : [...stich, a.karte];
  }
  const fremd = DECK.filter((k) => !hand.includes(k) && !gelegt.flat().includes(k));
  const grp = new Map(fremd.map((k) => [k, gruppe(k, spiel)]));
  /** Eine Verteilung als Startkarten je Platz oder null, wenn in max Versuchen keine passt. */
  return (max = 4000) => {
    for (let v = 0; v < max; v++) {
      for (let i = fremd.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [fremd[i], fremd[j]] = [fremd[j], fremd[i]]; }
      let von = 0;
      let geht = true;
      const haende = [0, 1, 2, 3].map((p) => {
        if (p === platz) return [...gelegt[p], ...hand];
        const teil = fremd.slice(von, von += 8 - gelegt[p].length);
        if (frei[p].size && teil.some((k) => frei[p].has(grp.get(k)))) geht = false;
        return [...gelegt[p], ...teil];
      });
      if (geht && passt(haende, geber, zuege, platz)) return haende;
    }
    return null;
  };
}

/** Hätten die anderen mit diesen Karten genauso angesagt, und war jede gelegte Karte erlaubt? */
function passt(haende, geber, zuege, platz) {
  const s = new Spiel({ haende, geber, regeln: REGELN });
  for (const [p, a] of zuege) {
    if (a.art !== 'karte' && p !== platz && !gleicheAnsage(bot(s.sicht(p), s.optionen()), a)) return false;
    try { s.zug(p, a); } catch { return false; }
  }
  return true;
}

export function stelle(haende, geber, zuege) {
  const s = new Spiel({ haende, geber, regeln: REGELN });
  for (const [p, a] of zuege) s.zug(p, a);
  return s;
}

/** Platz p sieht die Lage als Platz 0, wie der Löser sie will. */
export function alsLage(haende, geber, zuege, p) {
  const s = stelle(haende, geber, zuege);
  const x = s.sicht(p);
  const dreh = (q) => (q - p + 4) % 4;
  const partei = x.spieler === null ? null : [x.spieler];
  if (x.spiel.art === 'sau') partei.push(haende.findIndex((h) => h.includes(`${x.spiel.farbe}A`)));
  const wir = partei.includes(p) ? partei : [0, 1, 2, 3].filter((q) => !partei.includes(q));
  const weg = x.stiche.flatMap((t) => t.karten).concat(x.stich.karten);
  const ruf = `${x.spiel.farbe}A`;
  const davon = x.spiel.art === 'sau' && x.stiche.concat(x.stich).some((t) => t.karten.length && gruppe(t.karten[0], x.spiel) === x.spiel.farbe
    && t.karten[0] !== ruf && haende[t.von].includes(ruf));
  return {
    spiel: x.spiel, haende: [0, 1, 2, 3].map((i) => haende[(p + i) % 4].filter((k) => !weg.includes(k))),
    stich: { von: dreh(x.stich.von), karten: [...x.stich.karten] }, wir: wir.map(dreh).sort(), davon,
    punkte: x.stiche.filter((t) => wir.includes(t.gewinner)).reduce((a, t) => a + augen(t.karten), 0), spieler: dreh(x.spieler),
  };
}

/** Eine Karte legen und alle wie die Bots zu Ende spielen lassen: { sieg, stich (bekommen wir ihn?), augen im Stich }. */
export function probe(haende, geber, zuege, platz, karte) {
  const s = stelle(haende, geber, zuege);
  s.zug(platz, { art: 'karte', karte });
  const nr = s.sicht(platz).stiche.length - (s.sicht(platz).stich?.karten.length === 0 ? 1 : 0);
  while (!s.fertig) { const p = s.amZug; s.zug(p, bot(s.sicht(p), s.optionen())); }
  const e = s.ergebnis;
  const wir = e.gewinner.includes(platz) ? e.gewinner : [0, 1, 2, 3].filter((q) => !e.gewinner.includes(q));
  const t = s.sicht(platz).stiche[nr];
  return { sieg: e.gewinner.includes(platz), stich: wir.includes(t.gewinner), augen: augen(t.karten) };
}

/** Bewertet jede Karte über n Verteilungen; offen = zusätzlich so viele davon mit dem Löser. null, wenn zu wenige passen. */
export function bewerte(lage, karten, n, offen = 0, start = 1, zieh = verteiler(lage, start)) {
  const z = Object.fromEntries(karten.map((k) => [k, { sieg: 0, stich: 0, augen: 0, perfekt: 0 }]));
  for (let i = 0; i < n; i++) {
    const h = zieh();
    if (!h) return null;
    for (const k of karten) {
      const e = probe(h, lage.geber, lage.zuege, lage.platz, k);
      z[k].sieg += e.sieg; z[k].stich += e.stich; z[k].augen += e.stich ? e.augen : -e.augen;
    }
    if (i < offen) {
      const l = alsLage(h, lage.geber, lage.zuege, lage.platz);
      const r = loeser(l);
      const ziel = l.wir.includes(l.spieler) ? 61 : 60;
      for (const k of karten) z[k].perfekt += r.schafft(lege(l, k), ziel);
    }
  }
  return Object.fromEntries(karten.map((k) => [k, {
    sieg: z[k].sieg / n, stich: z[k].stich / n, augen: z[k].augen / n, ...(offen ? { perfekt: z[k].perfekt / offen } : {}),
  }]));
}

/** Richtig ist, was höchstens zwei Punkte hinter der besten Karte liegt. abstand = Lücke zur nächsten Karte. */
export function urteil(w) {
  const l = Object.entries(w).sort((a, b) => b[1].sieg - a[1].sieg);
  const gut = l.filter(([, x]) => x.sieg >= l[0][1].sieg - 0.02).map(([k]) => k);
  const naechste = l[gut.length];
  return { gut, abstand: naechste ? l[0][1].sieg - naechste[1].sieg : 0, best: l[0][1].sieg };
}

/** Aus der gespeicherten Form { karte: quote } die Form, die urteil() will. */
export const alsWerte = (wahl) => Object.fromEntries(Object.entries(wahl).map(([k, sieg]) => [k, { sieg }]));

/**
 * Macht aus einem Fund ein Rätsel: alles so gedreht, dass du Platz 0 bist, und frisch gezählt (mit neuen Zufallszahlen,
 * damit kein Glückstreffer der Suche übrig bleibt). Die gespeicherten Blätter sind nicht die echten, sondern ein
 * Beispiel, in dem die richtige Wahl gewinnt und bei Karten die beste falsche verliert.
 */
export function alsRaetsel(f, n = 2000) {
  const dreh = (q) => (q - f.platz + 4) % 4;
  const fertig = (haende, wahl, u) => ({
    kapitel: f.kapitel, geber: dreh(f.geber), haende: [0, 1, 2, 3].map((i) => haende[(f.platz + i) % 4]), zuege: f.zuege.map(([p, x]) => [dreh(p), x]), runden: n, wahl, gut: u.gut, abstand: u.abstand,
  });
  if (f.kapitel === 'ansage') {
    const wahl = bewerteAnsage({ platz: f.platz, hand: f.hand, vorhand: (f.geber + 1) % 4, klopfer: null, ansagen: f.ansagen, regeln: REGELN }, n, 77);
    return wahl && fertig(f.haende, wahl, urteilAnsage(wahl));
  }
  const karten = Object.keys(f.w);
  const w = bewerte(f, karten, n, 0, 77);
  const u = urteil(w);
  const falsch = karten.filter((k) => !u.gut.includes(k)).sort((x, y) => w[y].sieg - w[x].sieg)[0];
  const zieh = verteiler(f, 78);
  for (let i = 0; i < 400; i++) {
    const h = zieh();
    if (u.gut.every((k) => probe(h, f.geber, f.zuege, f.platz, k).sieg) && !probe(h, f.geber, f.zuege, f.platz, falsch).sieg) return fertig(h, Object.fromEntries(karten.map((k) => [k, w[k].sieg])), u);
  }
  return null;
}

/** Erster Stich: jede Entscheidung mit mindestens drei erlaubten Karten prüfen, höchstens ein Fund je Spiel. */
function sucheKarten(start, funde) {
  const s = new Spiel({ start, geber: start % 4, regeln: REGELN });
  const zuege = [];
  let gesehen = 0;
  while (!s.fertig) {
    const p = s.amZug;
    const x = s.sicht(p);
    if (x.stiche.length || (x.phase === 'karte' && x.spieler === null)) break;
    const o = s.optionen();
    const a = bot(x, o);
    // Sauspiele sind häufig: seltener nehmen, damit alle Spielarten vorkommen
    if (x.phase === 'karte' && o.length >= 3 && (x.spiel.art !== 'sau' || (start + zuege.length) % 3 === 0)) {
      const lage = { geber: start % 4, zuege: structuredClone(zuege), platz: p, hand: [...x.hand], spiel: x.spiel };
      const karten = o.map((y) => y.karte);
      gesehen++;
      const brauchbar = (w, luecke) => { if (!w) return false; const u = urteil(w); return u.abstand >= luecke && u.best >= 0.2 && u.best <= 0.98 && u.gut.length * 2 <= karten.length; };
      if (brauchbar(bewerte(lage, karten, 40), 0.1) && brauchbar(bewerte(lage, karten, 200, 0, 2), 0.08)) {
        const w = bewerte(lage, karten, 500, 30, 3);
        if (brauchbar(w, 0.075)) {
          const { gut, abstand, best } = urteil(w);
          const off = (l) => Math.max(...l.map((k) => w[k].perfekt));
          if (off(gut) >= off(karten.filter((k) => !gut.includes(k)))) {
            funde.push({ kapitel: x.binPartei ? 'spielen' : 'dagegen', start, ...lage, spieler: x.spieler, bot: a.karte, w, gut, abstand, best, stich: x.stich });
            return gesehen;
          }
        }
      }
    }
    zuege.push([p, structuredClone(a)]);
    s.zug(p, a);
  }
  return gesehen;
}

/** Welches Spiel hat der Bot im Sinn, wenn er erst nur "I dad spuin" sagt? Als Aktion mit spiel oder "weiter". */
export function botWunsch(sicht) {
  const { ab } = bietstand(sicht.ansagen, sicht);
  const spiele = ab ? ansagbar(sicht.hand, sicht.regeln).filter((s) => rang(s, sicht.regeln) >= rang(ab, sicht.regeln)) : [];
  return bot({ ...sicht, phase: 'ansage' }, [{ art: 'weiter' }, ...spiele.map((spiel) => ({ art: 'spiel', spiel }))]);
}
export const spielKennung = (a) => (a.art === 'weiter' ? 'weiter' : a.spiel.art + a.spiel.farbe);
/** Ansage bewerten: { kennung: { cent, quote, ich } }, gezählt wie beim Knopf "Wie gut ist mein Blatt?". */
export function bewerteAnsage(sicht, runden, start = 1) {
  const c = chancen(sicht, { start, gruendlich: true });
  for (let i = 0; c.stand().n < runden; i++) { if (i > runden * 60) return null; c.runde(); }
  const st = c.stand();
  return st.streng ? Object.fromEntries(st.zeilen.map((z) => [spielKennung(z.aktion), { cent: z.cent, quote: z.quote, ich: z.ich }])) : null;
}
/** Richtig ist, was höchstens einen Cent hinter der besten Ansage liegt. */
export function urteilAnsage(w) {
  const l = Object.entries(w).sort((a, b) => b[1].cent - a[1].cent);
  const gut = l.filter(([, x]) => x.cent >= l[0][1].cent - 1).map(([k]) => k);
  return { gut, abstand: l[gut.length] ? l[0][1].cent - l[gut.length][1].cent : 0 };
}
function sucheAnsagen(start, funde) {
  const s = new Spiel({ start, geber: start % 4, regeln: REGELN });
  const zuege = [];
  let gesehen = 0;
  while (s.sicht(0).phase === 'ansage') {
    const p = s.amZug;
    const x = s.sicht(p);
    const o = s.optionen();
    const a = bot(x, o);
    // Nur Blätter, bei denen man überlegen muss: mindestens ein Spiel ist nah an der Schwelle oder darüber
    const nah = ansagbar(x.hand, x.regeln).filter((y) => !y.zusatz && blattpunkte(x.hand, y) >= REGEL_SPIELWEISE.schwellen[y.art] - 1.5);
    if (bietstand(x.ansagen, x).schritt === 'frage' && nah.length && (nah.some((y) => y.art !== 'sau') || start % 5 === 0)) {
      gesehen++;
      const sicht = { platz: p, hand: x.hand, vorhand: x.vorhand, klopfer: null, ansagen: x.ansagen, regeln: REGELN };
      const w = bewerteAnsage(sicht, 150) && bewerteAnsage(sicht, 600, 2);
      if (w && urteilAnsage(w).abstand >= 2.5) {
        funde.push({ kapitel: 'ansage', start, geber: start % 4, zuege: structuredClone(zuege), platz: p, hand: [...x.hand], ansagen: x.ansagen, bot: spielKennung(botWunsch(x)), w, ...urteilAnsage(w), haende: [0, 1, 2, 3].map((q) => [...s.sicht(q).hand]) });
        return gesehen;
      }
    }
    zuege.push([p, structuredClone(a)]);
    s.zug(p, a);
  }
  return gesehen;
}

function suche(nr, kerne, ende) {
  const funde = [];
  let gesehen = 0;
  for (let start = 7000000 + nr; Date.now() < ende; start += kerne) gesehen += (nr % 4 === 3 ? sucheAnsagen : sucheKarten)(start, funde);
  return { funde, gesehen };
}

if (!isMainThread) parentPort.postMessage(suche(workerData.nr, workerData.kerne, workerData.ende));
else if (process.argv[1]?.endsWith('raetsel-suchen.js')) {
  const n = availableParallelism();
  const ende = Date.now() + Number(process.argv[2] ?? 60) * 1000;
  const teile = await Promise.all(Array.from({ length: n }, (_, nr) => new Promise((ok, nein) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { nr, kerne: n, ende } });
    w.on('message', ok); w.on('error', nein);
  })));
  const funde = teile.flatMap((t) => t.funde);
  console.log(`${teile.reduce((a, t) => a + t.gesehen, 0)} Stellen geprüft, ${funde.length} taugen`);
  writeFileSync(process.argv[3] ?? 'funde.json', JSON.stringify(funde));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STANDARD_REGELN as R } from '../src/konfig.js';
import { auswerten, laufende, spielwert } from '../src/abrechnung.js';
import { augen } from '../src/karten.js';

const w = (s) => s.split(' ');
const sp = (art, farbe = '', zusatz = '') => ({ art, farbe, zusatz });

// Rechnet mit dem echten Code der Tabellen-App. Ändert sich dort ein Tarif, wird dieser Test rot.
const app = (() => {
  const html = readFileSync(new URL('../../dev/src/app.html', import.meta.url), 'utf8');
  const hole = (von, bis) => {
    const i = html.indexOf(von); const j = html.indexOf(bis, i);
    assert.ok(i >= 0 && j > i, `In app.html nicht gefunden: ${von}`);
    return html.slice(i, j);
  };
  const code = hole('var TOUTX=', '/*') + hole('var DEFAULTS=', 'var settings=')
    + hole('function lfree(', 'function lmin(') + hole('function lcount(', 'function evDeltas(');
  return new Function(`${code}; return {DEFAULTS,TOUTX,SIEX,gameValue,gameDeltas};`)();
})();

test('Tarife stimmen mit den Standardwerten der App überein', () => {
  for (const k of Object.keys(R.tarife)) assert.equal(R.tarife[k], app.DEFAULTS.t[k], k);
  assert.deepEqual(R.erlaubt, { ...app.DEFAULTS.forms, kreuz: false });      // Über Kreuz ist vorerst ausgeschaltet
  assert.deepEqual(R.freieLaufende, app.DEFAULTS.free);
  assert.deepEqual(R.faktoren, { tout: app.TOUTX, sie: app.SIEX });
});

test('Spielwert: jede Kombination ergibt denselben Betrag wie in der App', () => {
  let n = 0;
  for (const art of ['sau', 'wenz', 'geier', 'fwenz', 'solo', 'kreuz'])
    for (const zusatz of ['', 'tout', 'sie'])
      for (let stufen = 0; stufen < 3; stufen++)
        for (let lauf = 0; lauf < 9; lauf++)
          for (const [geklopft, stoss, retour] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]]) {
            const f = { type: art, add: zusatz, sch: stufen, ans: 0, lauf, kl: geklopft, ko: !!stoss, re: !!retour };
            assert.equal(spielwert(sp(art, 'E', zusatz), { stufen, laufende: lauf, geklopft, stoss, retour }, R), app.gameValue(f, app.DEFAULTS));
            n++;
          }
  for (const jf of [0, 1, 2]) assert.equal(spielwert(sp('ramsch'), { jungfrauen: jf }, R), app.gameValue({ type: 'ramsch', jf, kl: 0 }, app.DEFAULTS));
  assert.equal(spielwert(sp('ramsch'), { durchmarsch: true }, R), app.gameValue({ type: 'ramsch', dm: true, kl: 0 }, app.DEFAULTS));
  assert.equal(n, 2430);
});

test('Laufende: mit, ohne und Obergrenze', () => {
  assert.equal(laufende(w('EO GO HO EU'), sp('sau', 'E')), 3);
  assert.equal(laufende(w('SO EU'), sp('sau', 'E')), 3);      // ohne drei
  assert.equal(laufende(w('EU GU HU SU'), sp('wenz')), 4);
  assert.equal(laufende(w('EO GO HO SO EU GU HU SU HA'), sp('sau', 'E')), 8);
});

// Stiche von Hand: [Gewinner, "vier Karten"]
const st = (...x) => x.map(([gewinner, k]) => ({ gewinner, karten: w(k) }));
// Acht feste Stiche mit 15, 15, 15, 15, 14, 14, 13, 19 Augen
const S = ['EA EK G7 G8 ', 'GA GK E7 E8', 'HA HK S7 S8', 'SA SK H7 H8', 'EZ EU GU E9', 'GZ HU SU G9', 'HZ EO H9 S9', 'SZ GO HO SO'].map((s) => s.trim());
const rechne = (spiel, partei, gewinner, haende = [[], [], [], []], mehr = {}) => auswerten({ spiel, partei, haende, stiche: st(...gewinner.map((g, i) => [g, S[i]])), ...mehr }, R);

test('Solo: 61 Augen gewinnen, 60 verlieren; Alleinspieler zahlt dreifach', () => {
  const punkte = S.map((s) => augen(w(s)));
  assert.equal(punkte.reduce((a, b) => a + b), 120);
  for (let m = 0; m < 256; m++) {
    const g = S.map((_, i) => (m >> i & 1 ? 0 : 1));
    const a = punkte.reduce((s, p, i) => s + (g[i] === 0 ? p : 0), 0);
    const e = rechne(sp('solo', 'E'), [0], g);
    assert.deepEqual(e.gewinner, a >= 61 ? [0] : [1, 2, 3]);
    const stiche = g.filter((x) => x === 0).length;
    assert.equal(e.stufen, stiche % 8 === 0 ? 2 : (a <= 30 || a >= 91) ? 1 : 0);
    assert.equal(e.betraege.reduce((x, y) => x + y), 0);
    assert.equal(Math.abs(e.betraege[0]), 3 * Math.abs(e.betraege[1]));
  }
});

test('Schneidergrenzen: Spieler braucht 31, Gegner brauchen 30', () => {
  const paar = (art, partei, x) => {          // Platz 0 macht genau x Augen, Platz 1 den Rest
    const a = { 30: ['EA EZ HK HU H7 SU S7 S8'], 31: ['EA EZ HK HO H7 SU S7 S8'] }[x][0].split(' ');
    const rest = S.join(' ').split(' ').filter((k) => !a.includes(k));
    const stiche = [];
    for (const [p, ks] of [[0, a], [1, rest]]) for (let i = 0; i < ks.length; i += 4) stiche.push({ gewinner: p, karten: ks.slice(i, i + 4) });
    return auswerten({ spiel: sp(art, 'G'), partei, haende: [[], [], [], []], stiche }, R).stufen;
  };
  assert.equal(augen(w('EA EZ HK HU H7 SU S7 S8')), 29);
  assert.equal(augen(w('EA EZ HK HO H7 SU S7 S8')), 30);
  assert.equal(paar('solo', [1], 30), 1);     // Gegner mit 29: Schneider
  assert.equal(paar('solo', [1], 31), 0);     // Gegner mit 30: frei
  assert.equal(paar('solo', [0], 31), 1);     // Spieler mit 30: Schneider
  assert.equal(paar('kreuz', [], 31), 0);     // Über Kreuz: 30 ist frei
});

test('Tout: ein verlorener Stich kostet das doppelte Spiel, ohne Schneider', () => {
  const alle = rechne(sp('wenz', '', 'tout'), [0], Array(8).fill(0), [w('EU'), [], [], []]);
  assert.deepEqual([alle.betraege, alle.stufen], [[180, -60, -60, -60], 0]);
  assert.deepEqual(rechne(sp('wenz', '', 'tout'), [0], [0, 0, 0, 0, 0, 0, 0, 1], [w('EU'), [], [], []]).betraege, [-180, 60, 60, 60]);
});

test('Ramsch: meiste Augen verliert, Jungfrauen verdoppeln, Durchmarsch gewinnt doppelt', () => {
  assert.deepEqual(rechne(sp('ramsch'), [], [0, 0, 0, 1, 1, 2, 2, 3]).betraege, [-30, 10, 10, 10]);
  assert.deepEqual(rechne(sp('ramsch'), [], [0, 0, 0, 0, 0, 1, 1, 2]).betraege, [-60, 20, 20, 20]);
  assert.deepEqual(rechne(sp('ramsch'), [], [0, 0, 0, 0, 0, 1, 1, 1]).betraege, [-120, 40, 40, 40]);
  assert.deepEqual(rechne(sp('ramsch'), [], Array(8).fill(2)).betraege, [-20, -20, 60, -20]);
});

test('Ramsch-Gleichstand: Stiche, dann Trümpfe, dann höchster Trumpf', () => {
  const r = (...x) => auswerten({ spiel: sp('ramsch'), partei: [], haende: [], stiche: st(...x) }, R).betraege.findIndex((b) => b < 0);
  // gleiche Augen (28:28), mehr Stiche verliert
  assert.equal(r([0, 'EA EZ G7 G8'], [0, 'GK GU E9 E8'], [1, 'GA GZ SK S7'], [2, 'S8 S9 E7 G9']), 0);
  // je 1 Stich und 21 Augen, mehr Trümpfe verliert
  assert.equal(r([0, 'EA EZ G7 G8'], [1, 'GA GZ H7 H8']), 1);
  // je 1 Stich, 24 Augen, 1 Trumpf: höchster Trumpf verliert
  assert.equal(r([0, 'EA EZ EO G8'], [1, 'GA GZ GO E8']), 0);
});

test('Über Kreuz: Plätze 1+3 gegen 2+4; bei 60:60 gewinnt das Paar mit weniger Stichen', () => {
  const klar = rechne(sp('kreuz'), [], [0, 2, 0, 2, 0, 1, 3, 1], [w('EO'), [], [], []]);
  assert.deepEqual(klar.betraege, [10, -10, 10, -10]);
  // 60 Augen in 3 Stichen gegen 60 in 5
  const extra = w('EA EZ GA E7 GZ HK HU SU HZ S8 S7 H7');
  assert.equal(augen(extra), 60);
  const rest = S.join(' ').split(' ').filter((k) => !extra.includes(k));
  const stiche = [];
  for (let i = 0; i < 12; i += 4) stiche.push({ gewinner: 1, karten: extra.slice(i, i + 4) });
  for (let i = 0; i < 20; i += 4) stiche.push({ gewinner: 0, karten: rest.slice(i, i + 4) });
  const e = auswerten({ spiel: sp('kreuz'), partei: [], haende: [w('EO'), [], [], []], stiche }, R);
  assert.deepEqual([e.augenPartei, e.gewinner], [60, [1, 3]]);
});

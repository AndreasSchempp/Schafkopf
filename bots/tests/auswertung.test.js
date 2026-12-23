import test from 'node:test';
import assert from 'node:assert/strict';
import { bestesSpiel, blattPruefen, blattPruefer, merkmale, mittel, ohneAnsage, soloAuswertung } from '../src/auswertung.js';

const w = (s) => s.split(' ');

test('Bestes Solo nimmt die starke Farbe, Merkmale zählen richtig', () => {
  const hand = w('EO GO HU EU EA EZ EK GA');
  assert.equal(bestesSpiel(hand, 'solo').farbe, 'E');
  assert.deepEqual(merkmale(hand, { art: 'solo', farbe: 'E' }), { x: 7, y: 2 });
  assert.deepEqual(merkmale(hand, { art: 'wenz' }), { x: 2, y: 2 });
  assert.deepEqual(merkmale(hand, { art: 'geier' }), { x: 2, y: 2 });
});

test('Starkes Blatt lohnt sich, schwaches nicht', () => {
  const stark = blattPruefen(w('EU GU HU EA EZ GA GZ HA'), { runden: 60 }).find((x) => x.spiel.art === 'wenz');
  assert.ok(stark.quote > 0.9 && stark.vorteil > 50);
  const schwach = blattPruefen(w('E7 E8 G7 G8 S7 S8 H7 H8'), { runden: 60 });
  assert.ok(schwach.every((x) => x.quote < 0.05 && x.vorteil < -50));
});

test('Auswertung ist wiederholbar und hält die Gruppengröße ein', () => {
  const opt = { gegeben: 3000, proGruppe: 20 };
  const a = soloAuswertung('wenz', opt);
  assert.deepEqual(a, soloAuswertung('wenz', opt));
  const alle = [a.punkte, a.merkmale, a.sitz].flatMap((g) => Object.values(g));
  assert.ok(alle.length > 10 && alle.every((g) => g.n > 0 && g.n <= 20 && g.gewonnen <= g.n));
});

test('Mittelwerte und Fehler: von Hand nachgerechnet', () => {
  const m = mittel({ n: 2, gewonnen: 1, cent: 40, ohne: 20, quadrat: 30 ** 2 + 10 ** 2 });   // Unterschiede 30 und -10
  assert.deepEqual([m.quote, m.cent, m.ohne, m.vorteil], [0.5, 20, 10, 10]);
  assert.equal(m.fehler, 20);
});

test('Falsche Blätter werden gemeldet', () => {
  assert.throws(() => blattPruefen(w('EO EO HU EU EA EZ EK GA')), /8 verschiedene/);
  assert.throws(() => blattPruefen(w('EO')), /8 verschiedene/);
});

test('Schrittweise geprüft ergibt dasselbe wie in einem Rutsch', () => {
  const hand = w('EU GU HA EA EZ GA S7 S8');
  const p = blattPruefer(hand, { sitz: 2, start: 9 });
  for (let i = 0; i < 25; i++) p.runde();
  assert.deepEqual(p.ergebnis(), blattPruefen(hand, { sitz: 2, start: 9, runden: 25 }));
  assert.equal(p.ergebnis()[0].n, 25);
});

test('Ohne Solo: gutes Blatt ruft eine Sau, schwaches sagt weiter', () => {
  assert.equal(ohneAnsage(w('EO HU HA HK H7 G9 S7 S8')).art, 'sau');
  assert.equal(ohneAnsage(w('E7 E8 G7 G8 S7 S8 H7 H8')), null);
  assert.equal(ohneAnsage(w('EO GO HO SO EU GU HU SU')), null);   // nichts rufbar
});

test('Ausgänge: Sieg, Schneider und schwarz ergeben zusammen 100 %', () => {
  const p = blattPruefer(w('EO HU HA HK H7 G9 S7 S8'));
  for (let i = 0; i < 60; i++) p.runde();
  const summe = (l) => l.reduce((a, b) => a + b, 0);
  for (const x of p.ergebnis()) {
    assert.ok(Math.abs(summe(x.ausgang.sieg) - x.quote) < 1e-9);
    assert.ok(Math.abs(summe(x.ausgang.sieg) + summe(x.ausgang.niederlage) - 1) < 1e-9);
  }
  const s = p.sauspiel();
  assert.ok(s.n > 0 && s.n <= 60 && Math.abs(summe(s.sieg) + summe(s.niederlage) - 1) < 1e-9);
});

test('Ausgänge: Acht höchste Trümpfe machen den Gegner immer schwarz, ein Nichts verliert schwarz', () => {
  const solo = (hand) => blattPruefen(w(hand), { runden: 30 }).find((x) => x.spiel.art === 'solo').ausgang;
  assert.equal(solo('EO GO HO SO EU GU HU EA').sieg[2], 1);
  assert.ok(solo('E7 E8 G7 G8 S7 S8 H7 H8').niederlage[2] > 0.5);
  assert.equal(blattPruefer(w('E7 E8 G7 G8 S7 S8 H7 H8')).sauspiel(), null);
});

test('Rufen gegen weiter: Runden mit fremdem Spiel zählen extra', () => {
  const p = blattPruefer(w('HO SU HZ HK H9 GZ GK S9'));             // fünf Trümpfe aus Vorhand
  for (let i = 0; i < 300; i++) p.runde();
  const r = p.rufen();
  assert.equal(r.ruf.art, 'sau');
  assert.ok(r.n < 300 && r.n + Math.round(r.fremd.anteil * 300) === 300);
  const gesamt = r.cent * (1 - r.fremd.anteil) + r.fremd.cent * r.fremd.anteil;
  assert.ok(Math.abs(gesamt - p.ergebnis()[0].ohne) < 1e-9);
  assert.ok(r.cent > 0 && r.fremd.cent < 0);
  const nichts = blattPruefer(w('E7 E8 G7 G8 S7 S8 H7 H8'));
  nichts.runde();
  assert.equal(nichts.rufen(), null);
});

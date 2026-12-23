import test from 'node:test';
import assert from 'node:assert/strict';
import { regelBot } from '../src/bots/regel.js';
import { Spiel } from '../src/spiel.js';
import { ansagerunde, bestesSpiel, blattPruefen, blattPruefer, merkmale, mittel, ohneAnsage, soloAuswertung } from '../src/auswertung.js';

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
  assert.equal(p.gesamt().n, 25);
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
});

test('Rufen gegen weiter: Runden mit fremdem Spiel zählen extra', () => {
  const p = blattPruefer(w('HO SU HZ HK H9 GZ GK S9'));             // fünf Trümpfe aus Vorhand
  for (let i = 0; i < 300; i++) p.runde();
  const r = p.rufen();
  assert.equal(r.ruf.art, 'sau');
  assert.ok(r.n < 300 && r.n + Math.round(r.fremd.anteil * 300) === 300);
  const gesamt = r.cent * (1 - r.fremd.anteil) + r.fremd.cent * r.fremd.anteil;
  assert.ok(Math.abs(gesamt - p.gesamt().ohne) < 1e-9);
  assert.ok(r.cent > 0 && r.fremd.cent < 0);
  const nichts = blattPruefer(w('E7 E8 G7 G8 S7 S8 H7 H8'));
  nichts.runde();
  assert.equal(nichts.rufen(), null);
});

test('Ansagerunde: vorher belegt, überboten, bekommen, Ramsch', () => {
  const nix = [w('E7 E8 G7 G8 S7 S8 H7 E9'), w('EZ EK GZ GK SZ SK H8 G9')];
  const mitte = w('HO SU HZ HK H9 GA S9 SA');
  const wenz = w('EU GU HU EA HA EO GO SO');
  const wer = (s) => ansagerunde(s.haende, s.platz, s.spiel);
  const geier = { art: 'geier', farbe: '', zusatz: '' };
  const wz = { art: 'wenz', farbe: '', zusatz: '' };
  assert.equal(wer({ haende: [wenz, nix[0], nix[1], mitte], platz: 0, spiel: wz }), 'ich');
  const stark = [wenz, mitte, nix[0], nix[1]];                       // Vorhand sagt selbst etwas Hohes an
  const ansage = regelBot()(new Spiel({ haende: stark, regeln: { klopfen: { an: false } } }).sicht(0), new Spiel({ haende: stark, regeln: { klopfen: { an: false } } }).optionen()).spiel.art;
  assert.ok(['wenz', 'geier', 'solo'].includes(ansage));
  assert.equal(wer({ haende: stark, platz: 1, spiel: geier }), 'vorher');
  assert.equal(wer({ haende: [mitte, wenz, nix[0], nix[1]], platz: 0, spiel: { art: 'sau', farbe: 'E', zusatz: '' } }), 'vorher');   // nicht rufbar, also nie gesagt
  assert.equal(wer({ haende: [nix[0], wenz, mitte, nix[1]], platz: 0, spiel: { art: 'sau', farbe: 'E', zusatz: '' } }), 'nachher');
  assert.equal(wer({ haende: [nix[0], wenz, mitte, nix[1]], platz: 0 }), 'nachher');
  assert.equal(wer({ haende: [nix[0], wenz, mitte, nix[1]], platz: 3 }), 'vorher');
});

test('Ans Spiel kommen: Die Position zählt', () => {
  const hand = w('HO SU HZ HK H9 GZ GK S9');
  const weg = [0, 1, 2, 3].map((sitz) => {
    const p = blattPruefer(hand, { sitz });
    for (let i = 0; i < 150; i++) p.runde();
    for (const x of p.ergebnis()) assert.ok(Math.abs(x.weg.ich + x.weg.vorher + x.weg.nachher - 1) < 1e-9 && x.weg.ich * 150 - x.n < 1e-9);
    const r = p.rufen();
    assert.ok(Math.abs(r.weg.ich * 150 - r.n) < 1e-9, 'Ansagerunde und ausgespielte Runden passen zusammen');
    return r.weg;
  });
  assert.equal(weg[0].vorher, 0);
  assert.equal(weg[3].nachher, 0);                                    // Geber: Wer vorher passt, ist raus
  assert.ok(weg[0].ich > weg[1].ich && weg[1].ich > weg[2].ich && weg[2].ich > weg[3].ich);
});

test('Auch ein Blatt zum Passen zeigt, was ein Sauspiel brächte', () => {
  const p = blattPruefer(w('SO GU H9 H8 EZ E7 G9 SZ'), { sitz: 0 });
  for (let i = 0; i < 300; i++) p.runde();
  const r = p.rufen();
  assert.equal(r.freiwillig, false);
  assert.ok(r.n > 50 && r.quote > 0.05 && r.quote < 0.6 && Number.isFinite(r.vorteil));
  assert.equal(blattPruefer(w('EO GO HO SO EU GU HU SU')).rufen(), null);      // nichts rufbar
});

test('Klopfen und Stoß bleiben selten', () => {
  const bot = regelBot(); const z = { klopfen: 0, stoss: 0 }; const n = 1500;
  for (let i = 0; i < n; i++) {
    const s = new Spiel({ start: 70000 + i, geber: i % 4 });
    while (!s.fertig) { const p = s.amZug; s.zug(p, bot(s.sicht(p), s.optionen())); }
    const x = s.sicht(0);
    if (x.klopfer !== null) z.klopfen++;
    if (x.stoss !== null) z.stoss++;
  }
  assert.ok(z.klopfen / n > 0.05 && z.klopfen / n < 0.22, `geklopft ${z.klopfen}`);
  assert.ok(z.stoss / n > 0.005 && z.stoss / n < 0.07, `Stoß ${z.stoss}`);
});

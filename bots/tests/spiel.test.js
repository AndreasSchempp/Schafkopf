import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK, geben, zufall } from '../src/karten.js';
import { zufallsBot } from '../src/bots/zufall.js';
import { ansagbar } from '../src/regeln.js';
import { bisKarte, blaetter, karten, neu, Spiel, spieleDurch, wuerfler } from './hilfe.js';

const solo = (farbe, zusatz = '') => ({ art: 'solo', farbe, zusatz });
const sau = (farbe) => ({ art: 'sau', farbe, zusatz: '' });
const wenz = { art: 'wenz', farbe: '', zusatz: '' };
const geier = { art: 'geier', farbe: '', zusatz: '' };
const W = { art: 'weiter' };
const WILL = { art: 'will' };
const spiel = (s) => ({ art: 'spiel', spiel: s });
const zuege = (sp, ...z) => { for (const [p, a] of z) sp.zug(p, a); return sp; };
const mitKreuz = { erlaubt: { kreuz: true } };
const keinKlopfen = { klopfen: { an: false } };

test('Alle weiter: Ramsch, ohne Stoß', () => {
  const sp = bisKarte(neu({ start: 1 }));
  const s = sp.sicht(0);
  assert.equal(s.spiel.art, 'ramsch');
  assert.throws(() => sp.zug(0, { art: 'stoss' }), /Nicht erlaubt/);
});

test('Klopfen: nur 4 Karten sichtbar, der Erste zählt', () => {
  const sp = neu({ start: 2 });
  assert.equal(sp.sicht(0).hand.length, 4);
  zuege(sp, [0, W], [1, { art: 'klopfen' }]);
  const s = sp.sicht(0);
  assert.deepEqual([s.klopfer, s.phase, s.hand.length], [1, 'ansage', 8]);
});

test('Klopfer muss spielen, wenn sonst keiner spielt', () => {
  const sp = zuege(neu({ start: 2 }), [0, { art: 'klopfen' }], [0, W], [1, W], [2, W], [3, W]);
  assert.equal(sp.amZug, 0);                                 // wird sofort gefragt, was er spielt
  assert.ok(sp.optionen().every((o) => o.art === 'spiel'));
  assert.throws(() => sp.zug(0, W), /Nicht erlaubt/);
  sp.zug(0, spiel(wenz));
  assert.equal(sp.sicht(0).spieler, 0);
});

test('Klopfer hat gepasst und ein anderer spielt: Klopfer ist raus', () => {
  const sp = zuege(neu({ start: 2 }), [0, { art: 'klopfen' }], [0, W], [1, W], [2, WILL], [3, W], [2, spiel(wenz)]);
  assert.equal(sp.sicht(0).spieler, 2);
});

test('Stoß und Retour: nur vor der eigenen ersten Karte und von der richtigen Seite', () => {
  const sp = zuege(neu({ start: 3, regeln: keinKlopfen }), [0, W], [1, WILL], [2, W], [3, W], [1, spiel(wenz)]);
  assert.deepEqual([sp.amZug, sp.sicht(0).phase], [0, 'stoss']);
  zuege(sp, [0, W], [2, W], [3, W]);                          // Spieler 1 wird nicht gefragt
  sp.zug(0, sp.optionen()[0]);
  assert.equal(sp.amZug, 2);                                 // 0 hat gelegt und darf nicht mehr
  zuege(sp, [2, { art: 'stoss' }]);
  assert.equal(sp.amZug, 1);
  zuege(sp, [1, { art: 'retour' }]);
  const s = sp.sicht(1);
  assert.deepEqual([s.stoss, s.retour, s.phase], [2, 1, 'karte']);
});

test('Sauspiel: Partner bleibt geheim, bis die Rufsau liegt', () => {
  const sp = bisKarte(neu({ regeln: { ...keinKlopfen, stoss: { an: false } }, haende: blaetter('E7 EO GO HO SO G7 S7 S8', 'E8 E9 G8 G9 GK S9 SK H7', 'EA EK GA SA H8 H9 HK HZ') }), { 0: sau('E') });
  assert.equal(sp.sicht(1).partei, null);
  assert.equal(sp.sicht(3).binPartei, false);
  assert.equal(sp.sicht(2).binPartei, true);
  sp.zug(0, { art: 'karte', karte: 'E7' });
  sp.zug(1, { art: 'karte', karte: 'E8' });
  assert.deepEqual(karten(sp), ['EA']);
  sp.zug(2, { art: 'karte', karte: 'EA' });
  assert.deepEqual(sp.sicht(1).partei, [0, 2]);
});

test('Davonlaufen im Spiel: danach muss die Sau nicht mehr fallen', () => {
  const sp = bisKarte(neu({ regeln: { ...keinKlopfen, stoss: { an: false } }, haende: blaetter('EA E9 E8 EK SO S7 S8 G7', 'E7 EO GO HO EU GU HU SU', 'EZ GA GK G8 G9 SA SK S9') }), { 1: sau('E') });
  for (const [p, k] of [[0, 'E9'], [1, 'E7'], [2, 'EZ']]) sp.zug(p, { art: 'karte', karte: k });
  sp.zug(3, sp.optionen()[0]);
  assert.equal(sp.sicht(1).partei, null);
});

test('Sie wird sofort abgerechnet: 360 Cent je Gegner', () => {
  const sp = zuege(neu({ regeln: keinKlopfen, haende: blaetter('EO GO HO SO EU GU HU SU') }), [0, WILL], [1, W], [2, W], [3, W], [0, spiel(solo('', 'sie'))]);
  assert.ok(sp.fertig);
  assert.deepEqual(sp.ergebnis.betraege, [1080, -360, -360, -360]);
});

test('Über Kreuz: ohne Klopfen, Ansage und Stoß', () => {
  const sp = neu({ start: 5, ueberKreuz: true, regeln: mitKreuz });
  assert.throws(() => neu({ start: 5, ueberKreuz: true }), /nicht erlaubt/);      // vorerst ausgeschaltet
  assert.deepEqual([sp.sicht(0).phase, sp.sicht(0).spiel.art], ['karte', 'kreuz']);
});

test('Bots sehen nie fremde Karten: Sicht enthält nur eigene und offen gelegte Karten', () => {
  let geprueft = 0;
  for (let i = 0; i < 300; i++) {
    const blatt = geben(zufall(i));
    const sp = new Spiel({ haende: blatt, geber: i % 4, ueberKreuz: i % 10 === 0, regeln: mitKreuz });
    const wahl = wuerfler(i);
    while (!sp.fertig) {
      for (let p = 0; p < 4; p++) {
        const s = sp.sicht(p);
        const offen = [...s.stiche.flatMap((x) => x.karten), ...(s.stich?.karten ?? [])];
        const erlaubt = new Set([...blatt[p].slice(0, s.phase === 'klopfen' ? 4 : 8), ...offen]);
        const { regeln, ...rest } = s;
        const drin = JSON.stringify(rest).match(/"[EGHS][AZKOU987]"/g)?.map((x) => x.slice(1, 3)) ?? [];
        for (const k of drin) assert.ok(erlaubt.has(k), `Platz ${p} sieht ${k}`);
        geprueft++;
      }
      sp.zug(sp.amZug, wahl(null, sp.optionen()));
    }
  }
  assert.ok(geprueft > 10000);
});

test('Auch indirekt verrät die Sicht nichts: fremde Karten vertauscht, Sicht bleibt gleich', () => {
  for (let i = 0; i < 200; i++) {
    const a = geben(zufall(i));
    const b = [a[0], a[2], a[3], a[1]];
    const regeln = { ...keinKlopfen };
    const [x, y] = [a, b].map((haende) => new Spiel({ haende, regeln }));
    const eigenes = ansagbar(a[0], x.sicht(0).regeln).at(i % 3);
    for (const sp of [x, y]) {
      zuege(sp, [0, WILL], [1, W], [2, W], [3, W], [0, { art: 'spiel', spiel: eigenes }]);
    }
    if (x.fertig) continue;
    assert.deepEqual(x.sicht(0), y.sicht(0));
  }
});

test('Die Sicht ist eine eingefrorene Kopie, der Tisch hat keine offenen Karten-Felder', () => {
  const sp = neu({ start: 4 });
  assert.throws(() => sp.sicht(0).hand.push('EO'), TypeError);
  assert.deepEqual(Object.keys(sp), []);
  assert.ok(!DECK.some((k) => JSON.stringify(sp).includes(k)));
});

test('Falsche Züge werden abgelehnt', () => {
  const sp = bisKarte(neu({ start: 1 }));
  const fremd = DECK.find((k) => !sp.sicht(0).hand.includes(k));
  assert.throws(() => sp.zug(1, { art: 'karte', karte: fremd }), /nicht dran/);
  assert.throws(() => sp.zug(0, { art: 'karte', karte: fremd }), /Nicht erlaubt/);
  assert.throws(() => sp.zug(0, null), /Nicht erlaubt/);
});

test('20.000 Zufallsspiele: laufen durch, Geld geht immer auf null auf', () => {
  const arten = {};
  for (let i = 0; i < 20000; i++) {
    const wahl = wuerfler(i);
    // Würfler passt meist, damit auch Sauspiel und Ramsch vorkommen
    const bot = (s, o) => (s.phase === 'ansage' && o[0].art === 'weiter' && i % 3 ? o[i % 3 === 1 ? 0 : Math.min(1, o.length - 1)] : wahl(s, o));
    const sp = new Spiel({ start: i, geber: i % 4, ueberKreuz: i % 20 === 0, regeln: mitKreuz });
    const e = spieleDurch(sp, [bot, bot, bot, bot]);
    assert.equal(e.betraege.reduce((a, b) => a + b), 0);
    assert.ok(e.betraege.every((b) => Number.isInteger(b) && b % 10 === 0 && b !== 0));
    const s = sp.sicht(0);
    const abbruch = s.spiel.zusatz === 'tout' && s.stiche.at(-1).gewinner !== s.spieler;      // Tout endet mit dem ersten verlorenen Stich
    if (s.spiel.zusatz !== 'sie' && !abbruch) assert.equal(new Set(s.stiche.flatMap((x) => x.karten)).size, 32);
    arten[s.spiel.art] = (arten[s.spiel.art] ?? 0) + 1;
  }
  assert.deepEqual(Object.keys(arten).sort(), ['geier', 'kreuz', 'ramsch', 'sau', 'solo', 'wenz']);
});

test('Tout: Der erste verlorene Stich beendet das Spiel, abgerechnet wird wie zu Ende gespielt', () => {
  const haende = [['EO', 'GO', 'HO', 'EU', 'EA', 'EZ', 'S9', 'S8'], ['SA', 'SZ', 'SK', 'S7', 'GA', 'GZ', 'GK', 'G9'], ['HA', 'HZ', 'HK', 'H9', 'H8', 'H7', 'G8', 'G7'], ['SO', 'GU', 'HU', 'SU', 'EK', 'E9', 'E8', 'E7']];
  const tisch = () => zuege(new Spiel({ haende, geber: 3, regeln: { ...keinKlopfen, stoss: { an: false } } }), [0, WILL], [1, W], [2, W], [3, W], [0, spiel(solo('E', 'tout'))]);
  const legen = (sp, ...k) => zuege(sp, ...k.map((x) => [sp.amZug, x]).map(([, x], i) => [i % 4, { art: 'karte', karte: x }]));
  const sp = legen(tisch(), 'EO', 'G9', 'G8', 'E7');
  assert.ok(!sp.fertig);                                    // gewonnener Stich: es geht weiter
  legen(sp, 'S9', 'SA', 'G7', 'SU');
  assert.ok(sp.fertig);
  assert.equal(sp.sicht(0).stiche.length, 2);
  assert.deepEqual(sp.ergebnis.betraege, [-240, 80, 80, 80]);     // (30 + 1 Laufender) x 2, allein gegen drei
  assert.equal(sp.amZug, null);
});

test('Die Blätter der anderen gibt es erst nach dem Spiel, und dann so, wie sie gegeben wurden', () => {
  for (let start = 0; start < 60; start++) {
    const sp = new Spiel({ start });
    const anfang = [];
    const bot = zufallsBot({ start });
    while (!sp.fertig) {
      assert.throws(() => sp.blaetter(), /erst nach dem Spiel/);
      if (sp.sicht(0).phase === 'ansage') [0, 1, 2, 3].forEach((p) => { anfang[p] = sp.sicht(p).hand; });
      sp.zug(sp.amZug, bot(sp.sicht(sp.amZug), sp.optionen()));
    }
    assert.deepEqual(sp.blaetter(), anfang);
    assert.ok(!('blaetter' in sp.sicht(0)) && !('haende' in sp.sicht(0)));
  }
});

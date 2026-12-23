import test from 'node:test';
import assert from 'node:assert/strict';
import { Spiel, spieleDurch } from '../src/spiel.js';
import { zufallsBot } from '../src/bots/zufall.js';
import { turnier } from '../src/turnier.js';

const vier = (spielweise, s = 100) => [0, 1, 2, 3].map((i) => zufallsBot({ start: s + i, spielweise }));

test('Gleiche Startzahlen ergeben dasselbe Turnier, andere ein anderes', () => {
  const lauf = (s) => turnier(vier({}, s), { spiele: 200 });
  assert.deepEqual(lauf(5), lauf(5));
  assert.notDeepEqual(lauf(5).saldo, lauf(50).saldo);
});

test('Turnier: Spiele gezählt, Geld geht auf null auf, alle üblichen Spielarten kommen vor', () => {
  const t = turnier(vier(), { spiele: 3000 });
  assert.equal(t.saldo.reduce((a, b) => a + b), 0);
  assert.equal(Object.values(t.arten).reduce((s, a) => s + a.anzahl, 0), 3000);
  assert.deepEqual(Object.keys(t.arten).sort(), ['geier', 'ramsch', 'sau', 'solo', 'wenz']);
});

test('Spielweise wirkt: nie spielen gibt nur Ramsch, immer klopfen gibt nie Ramsch', () => {
  assert.deepEqual(Object.keys(turnier(vier({ spielen: 0, klopfen: 0 }), { spiele: 100 }).arten), ['ramsch']);
  assert.ok(!('ramsch' in turnier(vier({ spielen: 0, klopfen: 1 }), { spiele: 100 }).arten));
  const sp = new Spiel({ start: 1 });
  spieleDurch(sp, vier({ spielen: 1, stoss: 1, retour: 1, tout: 1 }));
  assert.equal(sp.sicht(0).spiel.zusatz, 'tout');
  assert.notEqual(sp.sicht(0).stoss, null);
});

test('Tout 0 heißt: nie Tout, auch nicht zum Überbieten', () => {
  for (let i = 0; i < 300; i++) {
    const sp = new Spiel({ start: i });
    spieleDurch(sp, vier({ spielen: 1 }, i));
    assert.notEqual(sp.sicht(0).spiel.zusatz, 'tout');
  }
});

test('Falsche Spielweise wird gemeldet', () => {
  assert.throws(() => zufallsBot({ spielweise: { mut: 1 } }), /Unbekannte Spielweise/);
  assert.throws(() => zufallsBot({ spielweise: { stoss: 2 } }), /zwischen 0 und 1/);
});

test('Der Bot bekommt nur Sicht und Optionen, nie den Tisch', () => {
  const bot = zufallsBot();
  spieleDurch(new Spiel({ start: 3 }), [0, 1, 2, 3].map((platz) => (...args) => {
    assert.equal(args.length, 2);
    assert.ok(!args.some((a) => a instanceof Spiel));
    assert.equal(args[0].platz, platz);
    return bot(...args);
  }));
});

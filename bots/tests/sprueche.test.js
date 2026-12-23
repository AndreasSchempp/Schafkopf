import test from 'node:test';
import assert from 'node:assert/strict';
import { SPRUECHE, anlaesse, oeffentlich, satz, spruch } from '../src/ui/sprueche.js';
import { Partie } from '../src/partie.js';
import { zufall } from '../src/karten.js';

const arten = (x) => anlaesse(x).map((a) => a.art);
const solo = { art: 'solo', farbe: 'E', zusatz: '' };
const sau = { art: 'sau', farbe: 'G', zusatz: '' };
const stich = (von, ...karten) => ({ von, karten });
const fertig = (e, spiel = solo) => ({ spiel, spieler: 1, ergebnis: { gewinner: [1], partei: [1], betraege: [-30, 90, -30, -30], stufen: 0, augenPartei: 80, ...e } });

test('Sprüche: auf die Dörfer geht nur der Spieler, der Farbe ausspielt', () => {
  const l = (von, k, spiel = solo) => ({ spiel, spieler: 1, partei: null, stiche: [], stich: stich(von, k) });
  assert.deepEqual(arten(l(1, 'GA')), ['dorf']);
  assert.ok(!anlaesse(l(1, 'GA'))[0].sprecher.includes(1), 'niemand redet so über sich selbst');
  assert.deepEqual(arten({ ...l(0, 'GA'), spieler: 0 }), ['dorfDu']);
  assert.deepEqual(arten(l(1, 'EO')), ['trumpf']);
  assert.deepEqual(arten(l(2, 'GA')), []);
  assert.deepEqual(arten(l(2, 'H7', sau)), ['fremdTrumpf']);
  assert.deepEqual(arten(l(1, 'GA', { art: 'wenz', farbe: '', zusatz: '' })), []);
});

test('Sprüche: Stiche', () => {
  const l = (spiel, von, gewinner, ...karten) => ({ spiel, spieler: 1, partei: null, stiche: [{ von, gewinner, karten }], stich: stich(gewinner) });
  assert.deepEqual(arten(l(solo, 0, 1, 'GA', 'E7', 'G9', 'G8')), ['gestochen']);
  assert.deepEqual(arten(l(sau, 0, 1, 'G7', 'GA', 'GZ', 'GK')), ['rufsau', 'fett']);
  assert.deepEqual(arten(l(solo, 2, 2, 'EO', 'E7', 'E8', 'E9')), ['alter']);
  assert.deepEqual(arten(l(solo, 2, 2, 'S9', 'S8', 'S7', 'G7')), ['leer']);
});

test('Sprüche: nach dem Spiel', () => {
  assert.deepEqual(arten(fertig({ stufen: 2 })), ['schwarz', 'gewonnen']);
  assert.deepEqual(arten(fertig({ stufen: 1 })), ['schneider', 'gewonnen']);
  assert.equal(arten(fertig({ augenPartei: 60, gewinner: [0, 2, 3] }))[0], 'sechzig');
  assert.equal(arten(fertig({ augenPartei: 63 }))[0], 'knapp');
  assert.equal(arten(fertig({ betraege: [-100, 300, -100, -100] }))[0], 'teuer');
  assert.deepEqual(arten(fertig({ gewinner: [0], betraege: [90, -30, -30, -30] })), ['verloren']);
  assert.deepEqual(anlaesse({ ergebnis: { neuGeben: true } }), []);
  for (let i = 0; i < 20; i++) assert.ok([1, undefined].includes(spruch(fertig({ stufen: 2 }), { zufall: zufall(i) })?.platz));
});

test('Sprüche: Handkarten und geheime Partei kommen nie an', () => {
  const s = new Partie({ start: 5 }).stand().sicht;
  const o = oeffentlich(s);
  for (const x of ['hand', 'binPartei', 'platz']) assert.ok(x in s && !(x in o));
  // Gleiche offene Lage, andere Hand: gleicher Spruch
  const lage = { spiel: solo, spieler: 1, partei: null, stiche: [], stich: stich(1, 'GA') };
  for (let i = 0; i < 30; i++) {
    assert.deepEqual(spruch({ ...lage, hand: ['EO'], binPartei: true }, { zufall: zufall(i) }), spruch({ ...lage, hand: ['G7'], binPartei: false }, { zufall: zufall(i) }));
  }
});

test('Sprüche: kurz, vollständig eingesetzt, erst einmal ohne Wiederholung', () => {
  for (const [art, liste] of Object.entries(SPRUECHE)) {
    for (let ueber = 1; ueber < 4; ueber++) for (let i = 0; i < 10; i++) {
      const t = satz(art, { ueber, zufall: zufall(i) });
      assert.ok(t.length <= 40 && !/[{}]|undefined/.test(t), t);
    }
    const schon = [];
    const n = new Set(liste).size;
    assert.equal(new Set(Array.from({ length: n }, () => satz(art, { ueber: 1, schon }))).size, n);
  }
});

test('Sprüche: 200 Spiele ohne Fehler, weder stumm noch geschwätzig', () => {
  const z = zufall(7);
  const p = new Partie({ start: 9 });
  let gesagt = 0;
  for (let n = 0; n < 200; n++) {
    while (!p.fertig) {
      if (p.dran) { const o = p.stand(); p.zug(o.karten.length ? { art: 'karte', karte: o.karten[0] } : o.optionen[0]); } else p.schritt();
      const s = p.stand().sicht;
      if (s.spiel && spruch(s, { zufall: z })) gesagt++;
    }
    p.naechstes();
  }
  assert.ok(gesagt / 200 > 0.7 && gesagt / 200 < 2.5, `${gesagt / 200} je Spiel`);
});

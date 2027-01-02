import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK } from '../src/karten.js';
import { STANDARD_REGELN } from '../src/konfig.js';
import { Spiel, spieleDurch } from '../src/spiel.js';
import { CHARAKTERE, davongelaufen, freund, regelBot } from '../src/bots/regel.js';
import { blattpunkte } from '../src/bots/blatt.js';
import { zufallsBot } from '../src/bots/zufall.js';
import { turnier, vergleich } from '../src/turnier.js';

const w = (s) => s.split(' ');
const bot = regelBot();
const st = (von, k) => ({ von, karten: k ? w(k) : [] });
/** Baut eine Sicht im Kartenspiel; Standard: Platz 0 ist Gegner, Platz 1 spielt. */
const sicht = (o) => ({
  platz: 0, vorhand: 0, regeln: STANDARD_REGELN, phase: 'karte', klopfer: null, ansagen: [],
  spieler: 1, binPartei: false, partei: o.spiel.art === 'solo' ? [o.spieler ?? 1] : null, stoss: null, retour: null, stiche: [], ergebnis: null, ...o, hand: w(o.hand),
});
const legt = (o, erlaubt = o.hand) => bot(sicht(o), w(erlaubt).map((karte) => ({ art: 'karte', karte }))).karte;
const solo = { art: 'solo', farbe: 'E', zusatz: '' };
const sau = { art: 'sau', farbe: 'G', zusatz: '' };
const ramsch = { art: 'ramsch', farbe: '', zusatz: '' };

test('Blattpunkte: starke Blätter zählen mehr als schwache', () => {
  assert.ok(blattpunkte(w('EO GO HO EU EA EZ EK GA'), solo) > 11);
  assert.ok(blattpunkte(w('G7 G8 S7 S8 H7 H8 E7 GK'), solo) < 5);
});

test('Ansage: starkes Blatt spielt, schwaches passt', () => {
  const sagtAn = (karten) => {
    const uebrig = DECK.filter((k) => !w(karten).includes(k));
    const sp = new Spiel({ haende: [w(karten), uebrig.slice(0, 8), uebrig.slice(8, 16), uebrig.slice(16)], regeln: { klopfen: { an: false } } });
    const a = bot(sp.sicht(0), sp.optionen());
    if (a.art === 'weiter') return a;
    sp.zug(0, a);
    for (const p of [1, 2, 3]) sp.zug(p, { art: 'weiter' });
    return bot(sp.sicht(0), sp.optionen());
  };
  assert.deepEqual(sagtAn('EO GO HU EU EA EZ EK GA').spiel, solo);
  assert.equal(sagtAn('EU GU HU GA GZ SA SZ E9').spiel.art, 'wenz');
  assert.equal(sagtAn('EO HU HA HK H7 G9 S7 S8').spiel.art, 'sau');
  assert.equal(sagtAn('G7 G8 S7 S8 H7 H8 E7 EA').art, 'weiter');
});

test('Schmieren: Partner sticht sicher, Bot gibt die Zehn', () => {
  assert.equal(legt({ spiel: solo, hand: 'GZ G7 S8', stich: st(1, 'G9 GK GA') }, 'GZ G7'), 'GZ');
  const geizig = regelBot({ spielweise: { schmieren: false } });
  const o = [{ art: 'karte', karte: 'GZ' }, { art: 'karte', karte: 'G7' }];
  assert.equal(geizig(sicht({ spiel: solo, hand: 'GZ G7 S8', stich: st(1, 'G9 GK GA') }), o).karte, 'G7');
});

test('Gegner führt sicher: keine Augen herschenken', () => {
  assert.equal(legt({ spiel: solo, hand: 'GZ G7 S8', stich: st(1, 'GA G8 G9') }, 'GZ G7'), 'G7');
});

test('Als Letzter viele Augen: Bot sticht, aber nicht teurer als nötig', () => {
  assert.equal(legt({ spiel: sau, spieler: 3, hand: 'EO H9 S7', stich: st(1, 'EA EZ EK'), stoss: 1 }, 'EO H9 S7'), 'H9');
});

test('Spielerseite zieht Trumpf, Gegner sucht die Rufsau', () => {
  assert.equal(legt({ spiel: solo, spieler: 0, binPartei: true, hand: 'EO GO EU GA G7', stich: st(0) }), 'GO');  // sticht genauso sicher wie der Alte
  assert.equal(legt({ spiel: sau, hand: 'EU GK G8 S7', stich: st(0) }), 'G8');
});

test('Ramsch: unter dem Stich bleiben und dabei Augen loswerden', () => {
  assert.equal(legt({ spiel: ramsch, spieler: null, hand: 'EZ E7 S8', stich: st(1, 'EK EA E9') }, 'EZ E7'), 'EZ');
  assert.equal(legt({ spiel: ramsch, spieler: null, hand: 'EA E8 S8', stich: st(1, 'EK E9') }, 'EA E8'), 'E8');
});

test('Der Bot weiß nur, was er wissen darf: Partner unbekannt, bis Hinweise da sind', () => {
  const s = (o) => sicht({ spiel: sau, hand: 'E7', stich: st(0), ...o });
  assert.equal(freund(s({}), 2), null);                                          // Gegner, noch unklar
  assert.equal(freund(s({}), 1), false);                                         // der Spieler
  assert.equal(freund(s({ stoss: 2 }), 2), true);                                // wer stößt, ist Gegner wie ich
  assert.equal(freund(s({ binPartei: true }), 1), true);                         // ich habe die Rufsau
  assert.equal(freund(s({ binPartei: true, spieler: 0 }), 2), null);             // ich habe gerufen, wer ist es?
  assert.equal(freund(s({ partei: [1, 2] }), 3), true);
});

test('Spielweise: Charaktere wirken, Tippfehler fallen auf', () => {
  const ramschAnteil = (spielweise) => turnier([0, 1, 2, 3].map(() => regelBot({ spielweise })), { spiele: 400 }).arten.ramsch?.anzahl ?? 0;
  const [v, n, m] = ['vorsichtig', 'normal', 'mutig'].map((c) => ramschAnteil(CHARAKTERE[c]));
  assert.ok(v > n && n > m, `Ramsch: ${v} ${n} ${m}`);
  assert.throws(() => regelBot({ spielweise: { schwellen: { sollo: 1 } } }), /schwellen.sollo/);
  assert.throws(() => regelBot({ spielweise: { mut: '1' } }), /Ungültiger Wert/);
});

test('Regel-Bot schlägt Zufalls-Bot deutlich', () => {
  const cent = vergleich(() => regelBot(), (i) => zufallsBot({ start: 50 + i }), { spiele: 600 });
  assert.ok(cent > 15, `nur ${cent} Cent je Spiel`);
});

test('Regel-Bots spielen auch Über Kreuz und geänderte Hausregeln fehlerfrei', () => {
  const vier = [0, 1, 2, 3].map(() => regelBot());
  for (let i = 0; i < 200; i++) {
    spieleDurch(new Spiel({ start: i, ueberKreuz: true, regeln: { erlaubt: { kreuz: true } } }), vier);
    spieleDurch(new Spiel({ start: i, regeln: { erlaubt: { fwenz: true, sau: false }, klopfen: { nachKarten: 8 } } }), vier);
  }
});

test('Sauspiel: Der Rufer spielt klein Trumpf an, sein Partner hoch', () => {
  const h = 'HO SU HZ HK H9 GZ GK S9';
  const ruf = { art: 'sau', farbe: 'S', zusatz: '' };
  assert.equal(legt({ spiel: ruf, spieler: 0, binPartei: true, hand: h, stich: st(0) }), 'H9');
  assert.equal(legt({ spiel: ruf, spieler: 2, binPartei: true, hand: 'HO SU H9 SA GK', stich: st(0) }), 'HO');
});

test('Davongelaufen: Wer die Ruffarbe ohne die Rufsau anspielt, ist der Partner', () => {
  const o = { spiel: sau, spieler: 0, binPartei: true, vorhand: 1, hand: 'HO SU H9 H8 SK S8', stich: st(0, '') };
  const weg = sicht({ ...o, stiche: [{ ...st(1, 'GK HA G9 G7'), gewinner: 2 }] });
  assert.equal(davongelaufen(weg), 1);
  assert.deepEqual([0, 1, 2, 3].map((p) => freund(weg, p)), [true, true, false, false]);
  assert.equal(davongelaufen(sicht({ ...o, stiche: [{ ...st(1, 'GK GA G9 G7'), gewinner: 2 }] })), null);      // gesucht, nicht davongelaufen
  assert.equal(davongelaufen(sicht({ ...o, stiche: [{ ...st(1, 'E7 E8 E9 HK'), gewinner: 0 }] })), null);
});

test('Davongelaufen: Der Rufer spielt eine Farbe, die der Partner frei sein kann, sonst Trumpf', () => {
  const o = { spiel: sau, spieler: 0, binPartei: true, hand: 'HO SU H9 H8 SK S8', stich: st(0, '') };
  const erster = { ...st(1, 'GK HA G9 G7'), gewinner: 2 };
  assert.equal(legt({ ...o, stiche: [erster, { ...st(2, 'EA EZ HK EK'), gewinner: 0 }] }), 'S8');
  assert.equal(legt({ ...o, stiche: [erster, { ...st(2, 'SA S9 HK S7'), gewinner: 0 }] })[0], 'H');          // Partner hat Schellen bedient
  assert.equal(legt({ ...o, stiche: [erster, { ...st(2, 'HU H7 HK EK'), gewinner: 2 }] })[0], 'H');          // Partner hat keinen Trumpf mehr
});

test('Gegner macht sich bei einem billigen Stich eine Farbe frei', () => {
  const o = { spiel: sau, hand: 'EO SO GU H9 GZ G9 G7 SZ', vorhand: 1 };
  assert.equal(legt({ ...o, stich: st(1, 'E9 EK E7') }), 'SZ');
  assert.notEqual(legt({ ...o, stich: st(1, 'EZ EA E7') }), 'SZ');                                           // hier liegen viele Augen
});

test('Sehr starkes Alleinspiel: den einzigen Spatz sofort anbieten', () => {
  const o = { spiel: solo, spieler: 0, binPartei: true, partei: [0], stich: st(0, '') };
  assert.equal(legt({ ...o, hand: 'EO GO HO SO EU GU EA S7' }), 'S7');
  assert.notEqual(legt({ ...o, hand: 'EO GO HO EU EA EZ E9 S7' }), 'S7');                                    // drei sichere Trümpfe reichen nicht
});

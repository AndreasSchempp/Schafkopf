import test from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/partie.js';
import { regelBot } from '../src/bots/regel.js';
import { nachzaehlen, rueckblick } from '../src/rueckblick.js';
import { antworte, aufnehmen, entferne, heute, uebersicht, wann } from '../src/ui/fehler.js';
import { aufgabe, auswertung, kasten, lage, urteil } from '../src/ui/ueben.js';
import { filz, hand } from '../src/ui/verdeckt.js';
import { DECK } from '../src/karten.js';

const roh = (i) => ({ schluessel: `s${i}`, hinweis: { nr: 3 }, protokoll: { zuege: [{ p: 1 }, { p: 0, nr: 3 }, { p: 2 }] } });

test('Abstände: richtig kommt immer seltener, viermal richtig ist gelernt, falsch beginnt morgen von vorn', () => {
  let l = aufnehmen([], roh(1), 100);
  assert.equal(l[0].protokoll.zuege.length, 2);                        // was danach kam, wird nicht gebraucht
  assert.equal(aufnehmen(l, roh(1), 105), l);
  for (const [tag, naechster] of [[100, 101], [101, 104], [104, 111]]) {
    l = antworte(l, 's1', true, tag);
    assert.equal(l[0].dran, naechster);
    assert.deepEqual(antworte(l, 's1', true, tag), l);                 // zweimal am selben Tag zählt einmal
    assert.equal(uebersicht(l, tag).dran.length, 0);
  }
  assert.match(wann(l[0], 104), /in 7 Tagen/);
  assert.deepEqual(antworte(l, 's1', false, 111).map((f) => [f.stufe, f.dran]), [[0, 112]]);
  l = antworte(l, 's1', true, 111);
  assert.deepEqual([uebersicht(l, 999).offen.length, uebersicht(l, 999).gelernt.length], [0, 1]);
  assert.match(wann(l[0], 111), /sitzt/);
  assert.deepEqual(entferne(l, 's1'), []);
});

test('Höchstens 60: Gelerntes geht zuerst, dann das Älteste', () => {
  let l = [];
  for (let i = 0; i < 60; i++) l = aufnehmen(l, roh(i), 1);
  l[7].stufe = 4;
  l = aufnehmen(l, roh(60), 1);
  assert.ok(l.length === 60 && !l.some((f) => f.schluessel === 's7'));
  l = aufnehmen(l, roh(61), 1);
  assert.ok(l.length === 60 && !l.some((f) => f.schluessel === 's0'));
  assert.equal(heute(new Date(2027, 0, 2, 0, 5)), heute(new Date(2027, 0, 2, 23, 55)));
  assert.equal(heute(new Date(2027, 0, 3, 0, 5)), heute(new Date(2027, 0, 2, 23, 55)) + 1);
});

test('Vom Hinweis zur Übung: gleiche Stelle, nur eigene Sicht, jede Antwort bekommt ein Urteil', () => {
  const ich = regelBot();
  const p = new Partie({ start: 3009 });                               // ab dem 4. Stich immer die letzte erlaubte Karte: das geht schief
  while (!p.fertig) {
    if (p.schritt()) continue;
    if (p.fertig) break;
    const s = p.stand();
    p.zug(s.sicht.phase === 'stoss' ? { art: 'karte', karte: s.karten.at(-1) } : s.sicht.phase === 'karte' && s.sicht.stiche.length >= 3 ? s.optionen.at(-1) : ich(s.sicht, s.optionen));
  }
  const protokoll = p.protokoll();
  const rb = rueckblick(protokoll);
  while (!rb.schritt(1000));
  const fund = { hinweis: rb.stand().hinweis, protokoll };
  const { blaetter } = p.stand();
  assert.ok(fund.hinweis?.darf.length > 2);
  const [f] = JSON.parse(JSON.stringify(aufnehmen([], { schluessel: 'x', ...fund })));      // wie aus dem Speicher
  const { hinweis: h } = f;
  const x = lage(f);
  const offen = [...h.sicht.stiche.flatMap((s) => s.karten), ...h.sicht.stich.karten, ...h.sicht.hand];
  assert.deepEqual(h.sicht.hand.filter((k) => !blaetter[0].includes(k)), []);
  assert.equal(h.sicht.hand.length, 8 - h.sicht.stiche.length);
  // Keine Karte, die an dieser Stelle noch verdeckt war
  const text = JSON.stringify(f);
  for (const k of DECK) if (!offen.includes(k)) assert.ok(!text.includes(`"${k}"`), k);
  for (const html of [filz(x), hand(x), aufgabe(x)]) assert.doesNotMatch(html, /undefined|NaN|null/);
  assert.equal(hand(x).split('class="nein"').length - 1, h.sicht.hand.length - h.darf.length);
  assert.deepEqual([urteil(h, h.best), urteil(h, h.wahl)], [true, false]);
  const dritte = h.darf.find((k) => k !== h.best && k !== h.wahl);
  assert.equal(urteil(h, dritte), null);
  assert.match(auswertung(x, dritte, true), /zähle nach/);
  const r = nachzaehlen(f.protokoll, h);
  while (!r.schritt(1000));
  h.andere = r.stand().andere;
  assert.deepEqual(Object.keys(h.andere).sort(), h.darf.filter((k) => k !== h.best && k !== h.wahl).sort());
  for (const k of h.darf) { assert.equal(typeof urteil(h, k), 'boolean'); assert.doesNotMatch(auswertung(x, k, false), /undefined|NaN|null|…/); }
  // Gegenprobe: Auf demselben Weg gezählt kommen für die beiden bekannten Karten genau die Zahlen des Hinweises heraus
  const g = nachzaehlen(f.protokoll, { ...h, best: dritte, wahl: dritte });
  while (!g.schritt(1000));
  for (const [k, b] of [[h.best, h.bild.best], [h.wahl, h.bild.wahl]]) assert.deepEqual([g.stand().andere[k].sieg, g.stand().andere[k].ende], [b.sieg, b.ende]);
  assert.match(kasten([f]), /Eine Stelle ist heute dran/);
  assert.match(kasten([]), /Rückblick/);
});

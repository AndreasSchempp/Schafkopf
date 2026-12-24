import test from 'node:test';
import assert from 'node:assert/strict';
import { RAETSEL } from '../src/raetsel-daten.js';
import { DECK } from '../src/karten.js';
import { aufgabeText } from '../src/ui/aufgabe.js';
import { ansageName, ansagen, auswertung, filz, hand, stelle } from '../src/ui/verdeckt.js';
import { kartenName } from '../src/ui/text.js';
import { alsWerte, bewerte, bewerteAnsage, urteil, urteilAnsage, verteiler } from '../raetsel-suchen.js';

const ANSAGE = RAETSEL.filter((r) => r.kapitel === 'ansage');
const KARTE = RAETSEL.filter((r) => r.kapitel !== 'ansage');
const lageVon = (r) => { const x = stelle(r); return { geber: r.geber, zuege: r.zuege, platz: 0, hand: [...x.hand], spiel: x.spiel }; };

test('Rätsel: drei Kapitel, eindeutige Kennungen, alles spielt in der ersten Runde', () => {
  assert.equal(new Set(RAETSEL.map((r) => r.id)).size, RAETSEL.length);
  for (const k of ['ansage', 'spielen', 'dagegen']) assert.ok(RAETSEL.filter((r) => r.kapitel === k).length >= 10, k);
  for (const r of RAETSEL) {
    const x = stelle(r);
    assert.deepEqual([...r.haende.flat()].sort(), [...DECK].sort(), r.id);
    assert.ok(x.hand.length === 8 && !x.sicht.stiche.length && r.merke.length > 40, r.id);
    assert.equal(x.sicht.phase, r.kapitel === 'ansage' ? 'ansage' : 'karte', r.id);
    if (r.kapitel !== 'ansage') assert.equal(r.kapitel === 'spielen', x.sicht.binPartei, r.id);
  }
});

test('Rätsel: Richtig ist nur, was klar vorn liegt', () => {
  for (const r of RAETSEL) {
    const u = r.kapitel === 'ansage' ? urteilAnsage(r.wahl) : urteil(alsWerte(r.wahl));
    assert.deepEqual([...u.gut].sort(), [...r.gut].sort(), r.id);
    assert.ok(u.abstand >= (r.kapitel === 'ansage' ? 2 : 0.06), `${r.id} ${u.abstand}`);
    assert.ok(r.gut.length < Object.keys(r.wahl).length, r.id);
  }
});

test('Rätsel: Die Seite verrät vor der Antwort nichts, was man am Tisch nicht wüsste', () => {
  const alles = (x) => { const t = aufgabeText(x); return [filz(x), hand(x), ansagen(x), t.lage.join(' '), t.aufgabe, t.so].join(' '); };
  for (const r of RAETSEL) {
    const x = stelle(r);
    const text = alles(x);
    assert.ok(!/undefined|NaN|null/.test(text), r.id);
    const bekannt = [...x.hand, ...x.stich.karten, ...(x.spiel ? [`${x.spiel.farbe}A`] : ['EA', 'GA', 'SA'])];   // Rufbare und gerufene Sauen dürfen genannt werden
    for (const k of DECK.filter((c) => !bekannt.includes(c))) assert.ok(!text.includes(kartenName(k)), `${r.id}: ${k}`);
    // Mit anders verteilten fremden Karten muss genau dasselbe dastehen
    if (r.kapitel !== 'ansage') assert.equal(alles(stelle({ ...r, haende: verteiler(lageVon(r), 5)() })), text, r.id);
  }
});

test('Rätsel: Nachzählen mit anderen Zufallszahlen bestätigt die Karten', () => {
  for (const r of KARTE.filter((_, i) => i % 6 === 0)) {
    const w = bewerte(lageVon(r), Object.keys(r.wahl), 150, 0, 4711);
    for (const [k, q] of Object.entries(r.wahl)) assert.ok(Math.abs(w[k].sieg - q) < 0.17, `${r.id} ${k}: ${q} und ${w[k].sieg}`);
  }
});

test('Rätsel: Nachzählen mit anderen Zufallszahlen bestätigt die Ansagen', () => {
  for (const r of ANSAGE.filter((_, i) => i % 6 === 0)) {
    const w = bewerteAnsage(stelle(r).sicht, 150, 4711);
    for (const [k, { quote }] of Object.entries(r.wahl)) if (w[k].ich > 0.5) assert.ok(Math.abs(w[k].quote - quote) < 0.2, `${r.id} ${k}: ${quote} und ${w[k].quote}`);
  }
});

test('Rätsel: Die Auswertung passt zu jeder möglichen Antwort', () => {
  for (const r of RAETSEL) {
    const x = stelle(r);
    for (const k of x.darf) {
      const h = auswertung(x, k);
      assert.ok(h.includes(r.gut.includes(k) ? 'Richtig!' : 'war besser') && !/undefined|NaN/.test(h), r.id);
      if (r.kapitel === 'ansage') assert.ok(ansagen(x).includes(`data-v="${k}"`) && ansageName(k), r.id);
      else assert.ok(hand(x).includes(`data-v="${k}" class=""`), `${r.id} ${k}`);
    }
  }
});

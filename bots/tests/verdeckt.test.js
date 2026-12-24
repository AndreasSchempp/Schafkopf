import test from 'node:test';
import assert from 'node:assert/strict';
import { VERDECKT } from '../src/raetsel-verdeckt.js';
import { RAETSEL } from '../src/raetsel-daten.js';
import { aufgabeText } from '../src/ui/aufgabe.js';
import { auswertung, filz, hand, stelle } from '../src/ui/verdeckt.js';
import { kartenName } from '../src/ui/text.js';
import { bewerte, urteil, verteiler } from '../raetsel-verdeckt-bauen.js';

const lageVon = (r) => { const x = stelle(r); return { geber: r.geber, zuege: r.zuege, platz: 0, hand: [...x.hand], spiel: x.spiel }; };

test('Verdeckt: jede Stufe hat Rätsel, Kennungen sind eindeutig, richtig ist nur, was klar vorn liegt', () => {
  assert.equal(new Set([...VERDECKT, ...RAETSEL].map((r) => r.id)).size, VERDECKT.length + RAETSEL.length);
  for (const s of ['leicht', 'mittel', 'schwer']) assert.ok(VERDECKT.filter((r) => r.stufe === s).length >= 5, s);
  for (const r of VERDECKT) {
    const x = stelle(r);
    assert.equal(x.sicht.phase, 'karte', r.id);
    assert.deepEqual(Object.keys(r.wahl).sort(), [...x.darf].sort(), r.id);
    const u = urteil(Object.fromEntries(Object.entries(r.wahl).map(([k, sieg]) => [k, { sieg }])));
    assert.deepEqual([...u.gut].sort(), [...r.gut].sort(), r.id);
    assert.ok(u.abstand >= 0.07 && r.gut.length * 2 <= x.darf.length, r.id);
    assert.ok(r.merke.length > 40, r.id);
  }
});

test('Verdeckt: Die Seite verrät vor der Antwort keine fremde Karte', () => {
  for (const r of VERDECKT) {
    const x = stelle(r);
    const bekannt = [...x.hand, ...x.stiche.flatMap((t) => t.karten), ...x.stich.karten];
    const t = aufgabeText(x);                       // die gerufene Sau darf genannt werden, die kennt jeder
    const alles = [filz(x), hand(x), t.lage.join(' '), t.aufgabe, t.so].join(' ');
    for (const k of r.haende.flat().filter((c) => !bekannt.includes(c) && c !== `${x.spiel.farbe}A`)) assert.ok(!alles.includes(kartenName(k)), `${r.id}: ${k}`);
    // Mit anders verteilten fremden Karten muss genau dasselbe dastehen, sonst wüsste man, wer der Partner ist
    const anders = stelle({ ...r, haende: verteiler(lageVon(r), 5)() });
    const u = aufgabeText(anders);
    assert.equal([filz(anders), hand(anders), u.lage.join(' '), u.aufgabe, u.so].join(' '), alles, r.id);
  }
});

test('Verdeckt: Nachzählen mit anderen Zufallszahlen bestätigt die gespeicherten Prozente', () => {
  for (const r of VERDECKT.filter((_, i) => i % 6 === 0)) {
    const w = bewerte(lageVon(r), Object.keys(r.wahl), 150, 0, 4711);
    for (const [k, q] of Object.entries(r.wahl)) assert.ok(Math.abs(w[k].sieg - q) < 0.17, `${r.id} ${k}: ${q} und ${w[k].sieg}`);
  }
});

test('Verdeckt: Die Auswertung zeigt nach jeder Antwort die Karten der anderen', () => {
  for (const r of VERDECKT) {
    const x = stelle(r);
    for (const k of x.darf) {
      const h = auswertung(x, k);
      assert.ok(h.includes(r.gut.includes(k) ? 'Richtig!' : 'war besser') && !/undefined|NaN/.test(h), r.id);
    }
  }
});

test('Fenster vor dem Rätsel: Lage, Aufgabe und Ablauf sind bei jedem vollständig', () => {
  for (const r of [...VERDECKT.map(stelle), ...RAETSEL]) {
    const t = aufgabeText(r);
    assert.ok(t.lage.length >= 3 && t.aufgabe.length > 20 && t.so.length > 40, r.id);
    assert.ok(!/undefined|NaN|null/.test(JSON.stringify(t)), r.id);
    if (!r.verdeckt && r.punkte) assert.ok(t.aufgabe.includes(`${r.ziel - r.punkte}`), r.id);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { RAETSEL } from '../src/raetsel-daten.js';
import { DECK, augen, geben, zufall } from '../src/karten.js';
import { erlaubteKarten } from '../src/regeln.js';
import { regelnMit } from '../src/konfig.js';
import { amZug, erlaubt, lege, loeser, loesungsweg, zuEnde } from '../src/loeser.js';

const SPIELE = [{ art: 'solo', farbe: 'G' }, { art: 'wenz', farbe: '' }, { art: 'geier', farbe: '' }, { art: 'sau', farbe: 'E' }].map((s) => ({ ...s, zusatz: '' }));

/** Absichtlich simpel und langsam: der Vergleich für den schnellen Löser. */
function langsam(lage) {
  if (zuEnde(lage)) return lage.punkte;
  const w = erlaubt(lage).map((k) => langsam(lege(lage, k)));
  return lage.wir.includes(amZug(lage)) ? Math.max(...w) : Math.min(...w);
}

test('Löser: stimmt mit stumpfem Durchprobieren überein, auch mitten im Stich', () => {
  for (let i = 0; i < 60; i++) {
    const rnd = zufall(i);
    let lage = {
      spiel: SPIELE[i % 4], haende: geben(rnd).map((h) => h.slice(0, 3)), stich: { von: i % 4, karten: [] },
      wir: [[0], [0, 2], [1, 2, 3], [0, 1]][Math.floor(i / 4) % 4], punkte: 20,
    };
    for (let j = 0; j < i % 4; j++) { const o = erlaubt(lage); lage = lege(lage, o[Math.floor(rnd() * o.length)]); }
    assert.equal(loeser(lage).wert(lage), langsam(lage), `Lage ${i}`);
  }
});

test('Löser: erlaubte Karten wie am echten Tisch, wenn die Rufsau weg ist', () => {
  for (let i = 0; i < 200; i++) {
    const h = geben(zufall(i)).map((x) => x.filter((k) => k !== 'EA'));
    const lage = { spiel: SPIELE[i % 4], haende: h, stich: { von: 3, karten: [h[3][0]] }, wir: [0], punkte: 0 };
    assert.deepEqual(erlaubt(lage), erlaubteKarten(h[0], [h[3][0]], lage.spiel, regelnMit()));
  }
});

test('Rätsel: 20 je Stufe, saubere Karten, du bist dran', () => {
  assert.equal(new Set(RAETSEL.map((r) => r.id)).size, 60);
  for (const [stufe, n] of [['leicht', 3], ['mittel', 4], ['schwer', 5]]) {
    const l = RAETSEL.filter((r) => r.stufe === stufe);
    assert.equal(l.length, 20);
    for (const r of l) {
      assert.equal(r.haende[0].length, n);
      assert.equal(amZug(r), 0);
      const alle = [...r.haende.flat(), ...r.stich.karten];
      assert.ok(alle.length === n * 4 && new Set(alle).size === n * 4 && alle.every((k) => DECK.includes(k)), r.id);
      assert.ok(r.punkte + augen(alle) <= 120);
      if (r.spiel.art === 'sau') assert.ok(!alle.includes(`${r.spiel.farbe}A`), 'Rufsau ist schon gefallen');
      assert.equal(r.ziel, r.wir.includes(r.spieler) ? 61 : 60);
    }
  }
});

test('Rätsel: jedes hat genau eine richtige Karte, und der Lösungsweg erreicht das Ziel', () => {
  for (const r of RAETSEL) {
    const l = loeser(r);
    const z = l.zuege(r);
    assert.equal(z.filter((x) => x.wert >= r.ziel).length, 1, r.id);
    const w = loesungsweg(r, r.ziel, l);
    assert.ok(w.punkte >= r.ziel && w.punkte === z[0].wert, r.id);
  }
});

test('Rätsel: Nach einer falschen Karte bestrafen die anderen den Fehler immer', () => {
  for (const r of RAETSEL) {
    const l = loeser(r);
    for (const { karte, wert } of l.zuege(r).slice(1)) {
      let x = lege(r, karte);
      while (!zuEnde(x)) x = lege(x, amZug(x) === 0 ? l.zuege(x)[0].karte : l.antwort(x, r.ziel));
      assert.ok(x.punkte < r.ziel && x.punkte === wert, `${r.id} ${karte}`);
    }
  }
});

test('Eisernes Gesetz: Kein Bot und nicht der Spieltisch benutzen den Löser', () => {
  const dateien = [...readdirSync(new URL('../src/bots/', import.meta.url)).map((f) => `../src/bots/${f}`), '../src/partie.js', '../src/spiel.js', '../src/auswertung.js', '../src/ui/tisch.js'];
  for (const f of dateien) assert.ok(!/loeser|raetsel/.test(readFileSync(new URL(f, import.meta.url), 'utf8')), f);
});

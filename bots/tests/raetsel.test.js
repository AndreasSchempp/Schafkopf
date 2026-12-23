import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { RAETSEL } from '../src/raetsel-daten.js';
import { ENDSPIELE } from '../src/raetsel-endspiele.js';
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

test('Löser: gebundene Rufsau und Davonlaufen wie beim stumpfen Durchprobieren', () => {
  const spiel = { art: 'sau', farbe: 'E', zusatz: '' };
  const farbe = ['EZ', 'EK', 'E9', 'E8', 'E7'];
  for (let i = 0; i < 60; i++) {
    const rnd = zufall(1000 + i);
    const rest = geben(rnd).flat().filter((k) => k[0] !== 'E' || 'OU'.includes(k[1]));
    const eigene = i % 2 ? ['EA', ...farbe.slice(0, 3)] : ['EA', farbe[i % 5], rest.pop(), rest.pop()];   // ungerade: darf davonlaufen
    const haende = [eigene, rest.splice(0, 4), rest.splice(0, 4), rest.splice(0, 4)];
    const uebrig = farbe.filter((k) => !eigene.includes(k));
    haende[1][0] = uebrig[0]; haende[2][0] = uebrig[1];
    const lage = { spiel, haende, stich: { von: i % 4, karten: [] }, wir: [[0], [0, 2], [1, 3]][i % 3], punkte: 0 };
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

const GANZE = RAETSEL.filter((r) => r.stufe !== 'endspiel');

test('Rätsel: ganze Spiele mit acht Karten, dazu 60 Endspiele, saubere Karten, du bist dran', () => {
  assert.equal(new Set(RAETSEL.map((r) => r.id)).size, RAETSEL.length);
  assert.equal(ENDSPIELE.length, 60);
  assert.equal(GANZE.length + 60, RAETSEL.length);
  for (const stufe of ['leicht', 'mittel', 'schwer']) assert.ok(GANZE.filter((r) => r.stufe === stufe).length >= 5, stufe);
  for (const r of RAETSEL) {
    const n = r.haende[0].length;
    if (r.stufe === 'endspiel') assert.ok(n >= 3 && n <= 5); else assert.ok(n === 8 && r.punkte === 0, r.id);
    assert.equal(amZug(r), 0);
    const alle = [...r.haende.flat(), ...r.stich.karten];
    assert.ok(alle.length === n * 4 && new Set(alle).size === n * 4 && alle.every((k) => DECK.includes(k)), r.id);
    assert.ok(r.punkte + augen(alle) <= 120);
    if (r.spiel.art === 'sau' && n < 8) assert.ok(!alle.includes(`${r.spiel.farbe}A`), 'Rufsau ist schon gefallen');
    if (r.spiel.art === 'sau' && n === 8) assert.ok(!r.haende[r.spieler].includes(`${r.spiel.farbe}A`), 'Wer ruft, hat die Sau nicht selbst');
    assert.equal(r.ziel, r.wir.includes(r.spieler) ? 61 : 60);
  }
});

/** Geht den Lösungsweg und sammelt die eigenen Züge, bei denen mindestens eine Karte das Ziel verschenkt. */
function heikel(r, l) {
  const orte = [];
  let x = r;
  while (!zuEnde(x)) {
    if (amZug(x) !== 0) { x = lege(x, l.antwort(x, r.ziel)); continue; }
    const y = x;
    const falsch = erlaubt(y).filter((k) => !l.schafft(lege(y, k), r.ziel));
    if (falsch.length) orte.push({ lage: y, falsch: falsch[0], anteil: falsch.length / erlaubt(y).length });
    x = lege(y, l.zuege(y)[0].karte);
  }
  return { orte, punkte: x.punkte };
}

test('Ganze Spiele: Ziel ist erreichbar, und die Stufe passt zur Zahl der entscheidenden Stellen', () => {
  for (const r of GANZE) {
    const { orte, punkte } = heikel(r, loeser(r));
    assert.ok(punkte >= r.ziel, r.id);
    const n = orte.filter((o) => o.anteil >= 0.5).length;
    const [von, bis] = { leicht: [1, 2], mittel: [3, 4], schwer: [5, 8] }[r.stufe];
    assert.ok(n >= von && n <= bis, `${r.id}: ${n}`);
  }
});

test('Ganze Spiele: Nach dem ersten Fehler reicht es nie mehr', () => {
  for (const r of GANZE) {
    const l = loeser(r);
    const { lage, falsch } = heikel(r, l).orte[0];
    let x = lege(lage, falsch);
    while (!zuEnde(x)) x = lege(x, amZug(x) === 0 ? l.zuege(x)[0].karte : l.antwort(x, r.ziel));
    assert.ok(x.punkte < r.ziel, r.id);
  }
});

test('Endspiele: jedes hat genau eine richtige Karte, und der Lösungsweg erreicht das Ziel', () => {
  for (const r of ENDSPIELE) {
    const l = loeser(r);
    const z = l.zuege(r);
    assert.equal(z.filter((x) => x.wert >= r.ziel).length, 1, r.id);
    const w = loesungsweg(r, r.ziel, l);
    assert.ok(w.punkte >= r.ziel && w.punkte === z[0].wert, r.id);
  }
});

test('Endspiele: Nach einer falschen Karte bestrafen die anderen den Fehler immer', () => {
  for (const r of ENDSPIELE) {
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

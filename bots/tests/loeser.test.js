import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { geben, zufall } from '../src/karten.js';
import { erlaubteKarten } from '../src/regeln.js';
import { regelnMit } from '../src/konfig.js';
import { amZug, erlaubt, lege, loeser, zuEnde } from '../src/loeser.js';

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

test('Eisernes Gesetz: Kein Bot und nicht der Spieltisch benutzen den Löser', () => {
  const dateien = [...readdirSync(new URL('../src/bots/', import.meta.url)).map((f) => `../src/bots/${f}`), '../src/partie.js', '../src/spiel.js', '../src/auswertung.js', '../src/rueckblick.js', '../src/ui/rueckblick.js', '../src/ui/rechnung.js', '../src/ui/tisch.js', '../src/ui/fehler.js', '../src/ui/ueben.js'];
  for (const f of dateien) assert.ok(!/loeser|raetsel/.test(readFileSync(new URL(f, import.meta.url), 'utf8')), f);
});

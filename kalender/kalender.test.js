// Prüft die verpackten Rätsel, ohne eine Lösung zu verraten. Aufruf: node --test kalender/
import { ansageText, stichText } from './rueckblick.js';
import { SPIELER, kartenName } from '../bots/src/ui/text.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Spiel } from '../bots/src/spiel.js';
import { PAKET } from './raetsel.js';
import { lage, titel } from './saetze.js';

const auspacken = (v) => JSON.parse(Buffer.from(Buffer.from(v, 'base64').map((x, i) => x ^ ((i * 7 + 45) & 255))).toString());
const ALLE = Object.entries(PAKET).map(([nr, v]) => [Number(nr), auspacken(v)]);

test('31 Türchen und 8 Proberätsel, keines doppelt', () => {
  assert.deepEqual(ALLE.map(([n]) => n).sort((a, b) => a - b), [-8, -7, -6, -5, -4, -3, -2, -1, ...Array.from({ length: 31 }, (_, i) => i + 1)]);
  assert.equal(new Set(ALLE.map(([, x]) => JSON.stringify([x.haende[0], x.zuege]))).size, 39);
});

test('Jede Lage lässt sich nachspielen, und genau die erlaubten Möglichkeiten stehen zur Wahl', () => {
  for (const [nr, x] of ALLE) {
    const s = new Spiel({ haende: x.haende, geber: x.geber, regeln: { klopfen: { an: false }, stoss: { an: x.kapitel === 'stoss' } } });
    // Gefragt wird vor der ersten eigenen Karte; vorher hat noch niemand gestoßen, du auch nicht.
    const weiter = (bisDu) => { while (x.kapitel === 'stoss' && s.sicht(s.amZug).phase === 'stoss' && !(bisDu && s.amZug === 0)) s.zug(s.amZug, { art: 'weiter' }); };
    for (const [p, a] of x.zuege) { weiter(); s.zug(p, a); }
    weiter(true);
    assert.equal(s.amZug, 0, `Nr. ${nr}: Du bist nicht dran`);
    const o = s.optionen();
    const wahl = Object.keys(x.wahl).sort();
    if (x.kapitel === 'stoss') assert.deepEqual(wahl, o.map((a) => a.art).sort(), `Nr. ${nr}`);
    else if (x.kapitel === 'ansage') { const k = o.map((a) => (a.art === 'weiter' ? 'weiter' : a.spiel.art + a.spiel.farbe)); assert.ok(wahl.every((w) => k.includes(w)), `Nr. ${nr}`); }
    else assert.deepEqual(wahl, o.map((a) => a.karte).sort(), `Nr. ${nr}`);
    const satz = [titel({ ...x, sicht: s.sicht(0) }), ...lage({ ...x, sicht: s.sicht(0) })].join(' ');
    assert.ok(!/undefined|null|NaN|  /.test(satz), `Nr. ${nr}: ${satz}`);
  }
});

test('Die Reihenfolge der Knöpfe verrät nichts: immer erst Sauspiel, dann Solo, Geier, Wenz, zuletzt weiter', () => {
  const reihe = ['sau', 'solo', 'geier', 'wenz', 'stoss', 'weiter'];
  for (const [nr, x] of ALLE) {
    if (x.kapitel !== 'ansage' && x.kapitel !== 'stoss') continue;
    const i = Object.keys(x.wahl).map((w) => reihe.findIndex((y) => w.startsWith(y)));
    assert.deepEqual(i, [...i].sort((a, b) => a - b), `Nr. ${nr}`);
  }
});

test('Richtig ist, was beim Zählen vorn liegt, mit klarem Abstand', () => {
  for (const [nr, { wahl, gut, kapitel, warum }] of ALLE) {
    const geld = kapitel === 'ansage' || kapitel === 'stoss';
    const wert = (w) => (geld ? wahl[w].cent : wahl[w]);
    const falsch = Object.keys(wahl).filter((w) => !gut.includes(w));
    assert.ok(falsch.length && gut.length, `Nr. ${nr}`);
    const abstand = Math.max(...gut.map(wert)) - Math.max(...falsch.map(wert));
    assert.ok(abstand >= (geld ? 3 : 0.05), `Nr. ${nr}: Abstand ${abstand}`);
    assert.ok(!/Resi|Xaver|Vroni/.test(warum), `Nr. ${nr}: fester Name statt {1}, {2}, {3}`);
    assert.ok(warum.length > 60 && !warum.includes('Platzhalter'), `Nr. ${nr}: Erklärung fehlt`);
  }
});

test('Der Rückblick nennt jede gelegte Karte und den richtigen Gewinner', () => {
  for (const [nr, x] of ALLE) {
    if (x.kapitel === 'ansage') continue;
    const s = new Spiel({ haende: x.haende, geber: x.geber, regeln: { klopfen: { an: false }, stoss: { an: false } } });
    for (const [p, a] of x.zuege) s.zug(p, a);
    const v = s.sicht(0);
    assert.match(ansageText(v), /aus\.$/, `Nr. ${nr}`);
    for (const t of v.stiche) {
      const satz = stichText(t, v.spiel, v.spieler);
      for (const k of t.karten) assert.ok(satz.includes(kartenName(k)), `Nr. ${nr}: ${kartenName(k)} fehlt`);
      assert.ok(satz.includes(`geht an ${t.gewinner ? SPIELER[t.gewinner] : 'dich'}`), `Nr. ${nr}`);
      assert.doesNotMatch(satz, /undefined|null/);
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { chancen } from '../src/chancen.js';
import { fuerSpiel } from '../src/bieten.js';
import { regelnMit } from '../src/konfig.js';
import { Partie } from '../src/partie.js';

const w = (s) => s.split(' ');
const sicht = (o) => ({ platz: 0, vorhand: 0, klopfer: null, ansagen: [], regeln: regelnMit(), ...o, hand: w(o.hand) });
const rechne = (s, n = 150) => { const c = chancen(s); for (let i = 0; i < n;) if (c.runde()) i++; return c.stand(); };
const art = (z) => z.aktion.spiel?.art ?? 'weiter';

test('Starkes Blatt soll spielen, schwaches weiter sagen', () => {
  const stark = rechne(sicht({ hand: 'EO GO HO EU GU HU EA E9' })).zeilen[0];
  assert.ok(art(stark) === 'solo' && stark.quote > 0.9);
  const schwach = rechne(sicht({ hand: 'E7 E8 G7 G8 S7 S8 H7 H8' }));
  assert.equal(art(schwach.zeilen[0]), 'weiter');
  assert.ok(schwach.zeilen.filter((z) => z.weg).length >= 2);
});

test('Gehörte Ansagen zählen: will vor mir schon jemand spielen, ist kein Sauspiel mehr erlaubt', () => {
  const st = rechne(sicht({ hand: 'EO HU HA HK H7 G9 S7 S8', vorhand: 2, ansagen: [{ platz: 2, art: 'will' }, { platz: 3, art: 'weiter' }] }), 40);
  assert.ok(st.streng && !st.zeilen.some((z) => art(z) === 'sau') && st.zeilen.some((z) => art(z) === 'weiter'));
});

test('Geht an jeder Stelle, an der die Seite fragen kann, und braucht nur die eigene Sicht', () => {
  let gefragt = 0; let pflicht = 0;
  for (let start = 0; start < 80; start++) {
    const p = new Partie({ start });
    while (!p.fertig) {
      if (p.schritt()) continue;
      if (p.fertig) break;
      const s = p.stand();
      if (s.sicht.phase === 'ansage') {
        gefragt++;
        const { platz, hand, vorhand, klopfer, ansagen, regeln } = s.sicht;
        const st = rechne(structuredClone({ platz, hand, vorhand, klopfer, ansagen, regeln }), 6);
        assert.ok(st.zeilen.length >= 1);
        for (const z of st.zeilen) assert.ok(s.optionen.includes(fuerSpiel(z.aktion.spiel ?? null, s.optionen, regeln)));
        if (!s.optionen.some((o) => o.art === 'weiter')) { pflicht++; assert.ok(!st.zeilen.some((z) => art(z) === 'weiter')); }
      }
      // Auch einmal klopfen, damit die Pflicht vorkommt
      p.zug(s.sicht.phase === 'klopfen' ? { art: 'klopfen' } : s.karten.length ? { art: 'karte', karte: s.karten[0] } : s.optionen.find((o) => o.art === 'weiter') ?? s.optionen[0]);
    }
  }
  assert.ok(gefragt >= 60 && pflicht >= 1, `${gefragt} ${pflicht}`);
});

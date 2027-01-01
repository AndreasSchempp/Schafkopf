import test from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/partie.js';
import { Spiel, spieleDurch } from '../src/spiel.js';
import { regelBot } from '../src/bots/regel.js';
import { RUNDE, runde } from '../src/bots/auswahl.js';
import { rueckblick } from '../src/rueckblick.js';
import { chancen } from '../src/chancen.js';

const normal = regelBot();
const spiele = (p) => { while (!p.fertig) if (!p.schritt() && !p.fertig) p.botZug(normal); return p; };

test('Runde: drei Arten, die sich auch beim Kartenlegen unterscheiden', () => {
  assert.deepEqual(RUNDE.map((b) => b.name), ['Resi', 'Xaver', 'Vroni']);
  const anders = [0, 0, 0];
  const bots = runde();
  for (let start = 0; start < 250; start++) {
    const s = new Spiel({ start, geber: start % 4 });
    while (!s.fertig) {
      const p = s.amZug; const x = s.sicht(p); const o = s.optionen(); const a = normal(x, o);
      if (x.phase === 'karte') bots.forEach((b, i) => { anders[i] += b(x, o).karte !== a.karte; });
      s.zug(p, a);
    }
  }
  assert.ok(anders.every((n) => n > 100), anders.join());
});

test('Spielweise: legen lässt sich einzeln ändern, Tippfehler fallen auf', () => {
  assert.ok(spieleDurch(new Spiel({ start: 5 }), [1, 2, 3, 4].map((wagen) => regelBot({ spielweise: { legen: { wagen } } }))).betraege);
  assert.throws(() => regelBot({ spielweise: { legen: { wagne: 3 } } }), /legen\.wagne/);
});

test('Wechsel der Mitspieler mitten im Spiel: Laden und Zurück zeigen dasselbe Spiel', () => {
  for (let start = 0; start < 40; start++) {
    const p = spiele(new Partie({ start, bots: runde() }));
    const q = Partie.laden(JSON.parse(JSON.stringify(p.speichern())), { bots: [normal, normal, normal] });
    assert.deepEqual(q.stand(), p.stand());
    p.setzeBots([normal, normal, normal]);
    const vorher = p.stand();
    p.zurueck();
    assert.deepEqual(spiele(p).stand(), vorher);
  }
});

test('Rückblick und Blatt-Frage kennen die Art der Mitspieler', () => {
  const p = new Partie({ start: 4, bots: runde() });
  let geprueft = 0;
  for (let i = 0; i < 6; i++) {
    spiele(p);
    const pr = p.protokoll();
    if (pr) {
      assert.deepEqual(pr.stile, [null, ...RUNDE.map((b) => b.spielweise)]);
      // Eigene Karten kamen vom Bot: für den Test als eigene Entscheidung werten
      const r = rueckblick({ ...pr, zuege: pr.zuege.map((z) => ({ ...z, bot: false })) });
      while (!r.schritt(1000));
      geprueft += r.stand().geprueft;
    }
    p.naechstes();
  }
  assert.ok(geprueft >= 15, `${geprueft}`);
  const { platz, hand, vorhand, klopfer, regeln } = new Spiel({ start: 8, geber: 3, regeln: { klopfen: { an: false } } }).sicht(0);
  const quote = (stile) => { const c = chancen({ platz, hand, vorhand, klopfer, ansagen: [], regeln, stile }); for (let i = 0; i < 300; i++) c.runde(); return c.stand().zeilen.map((z) => z.cent); };
  assert.notDeepEqual(quote([]), quote([null, ...RUNDE.map((b) => b.spielweise)]));
});

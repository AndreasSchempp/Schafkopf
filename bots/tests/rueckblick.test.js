import test from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/partie.js';
import { regelBot } from '../src/bots/regel.js';
import { rueckblick } from '../src/rueckblick.js';
import { Spiel } from '../src/spiel.js';
import { STANDARD_REGELN } from '../src/konfig.js';
import { rueckblickHtml, warum } from '../src/ui/rueckblick.js';

const ich = regelBot();
function spiele(p) {
  while (!p.fertig) {
    if (p.schritt()) continue;
    if (p.fertig) break;
    const s = p.stand();
    p.zug(s.sicht.phase === 'stoss' ? ich({ ...s.sicht, phase: 'karte' }, s.karten.map((karte) => ({ art: 'karte', karte }))) : ich(s.sicht, s.optionen));
  }
  return p;
}
const rechne = (p) => { const r = rueckblick(p.protokoll()); while (!r.schritt(1000)); return r.stand(); };
/** Erster Hinweis ab diesem Abend. */
const fund = (() => {
  const p = new Partie({ start: 28000 });
  for (let i = 0; i < 20; i++) { spiele(p); const st = p.protokoll() && rechne(p); if (st?.hinweis) return { p, h: st.hinweis, st }; p.naechstes(); }
  throw new Error('kein Hinweis gefunden');
})();

test('Protokoll: nur was am Tisch zu sehen und zu hören war', () => {
  let ansagen = 0;
  for (let start = 0; start < 60; start++) {
    const p = new Partie({ start });
    assert.equal(p.protokoll(), null);
    spiele(p);
    const pr = p.protokoll();
    if (!pr) continue;
    assert.equal(pr.hand.length, 8);
    const s = p.stand().sicht;
    assert.deepEqual(pr.zuege.filter((z) => z.a.art === 'karte').map((z) => z.a.karte), s.stiche.flatMap((t) => t.karten));
    for (const z of pr.zuege) {
      if (z.p === 0) continue;
      assert.deepEqual(Object.keys(z).filter((k) => !['p', 'a', 'frage'].includes(k)), []);
      if (!z.frage) continue;
      ansagen++;
      // Weder ein Blatt noch die Farbe einer Ansage: erst recht keine einzelne Karte
      assert.doesNotMatch(JSON.stringify([z.frage.sicht, z.a]), /"hand"|"farbe":"[EGHS]"|"[EGHS][OUAZK987]"/);
    }
  }
  assert.ok(ansagen > 50);
});

test('Rückblick: Was nach dem Zug kam, ändert das Urteil über den Zug nicht', () => {
  const pr = fund.p.protokoll();
  const i = pr.zuege.findIndex((z) => z.p === 0 && z.nr === fund.h.nr);
  // Spätere eigene Züge gelten als Bot-Züge, spätere fremde Karten werden vertauscht: gleiche Zahlen
  const nur = (zuege) => { const r = rueckblick({ ...pr, zuege: zuege.map((z, j) => (z.p === 0 && j !== i ? { ...z, bot: true } : z)) }); while (!r.schritt(1000)); return r.stand().hinweis; };
  const a = nur(pr.zuege);
  assert.deepEqual(a, fund.h);
  assert.deepEqual(nur(pr.zuege.slice(0, i + 1)), a);
});

test('Rückblick: Hinweis nennt eine erlaubte, andere Karte und passt zur echten Lage', () => {
  const { h, p } = fund;
  const z = p.protokoll().zuege.find((x) => x.p === 0 && x.nr === h.nr);
  assert.equal(z.a.karte, h.wahl);
  assert.ok(z.darf.includes(h.best) && h.best !== h.wahl);
  assert.ok(h.bild.best.sieg - h.bild.wahl.sieg >= 0.1 && h.cent > 0);
});

test('Rückblick: Züge vom Bot werden nicht beurteilt', () => {
  const p = new Partie({ start: 28000 });
  while (!p.fertig) if (!p.schritt() && !p.fertig) p.botZug(ich);
  const st = p.protokoll() ? rechne(p) : { hinweis: null, geprueft: 0 };
  assert.deepEqual([st.hinweis, st.geprueft], [null, 0]);
});

test('Nochmal ab hier: gleiche Lage, und auf dem Zettel zählt der erste Versuch', () => {
  const { h } = fund;
  const p = Partie.laden(fund.p.speichern());
  const vorher = p.stand();
  p.wiederhole(h.nr);
  let s = p.stand();
  assert.equal(s.zettel.length, vorher.zettel.length - 1);
  assert.deepEqual([[...s.sicht.hand].sort(), s.sicht.stich.karten, s.wiederholung], [[...h.hand].sort(), h.tisch.karten, vorher.zettel.at(-1).betraege[0]]);
  p.zug({ art: 'karte', karte: h.best });
  const q = spiele(Partie.laden(JSON.parse(JSON.stringify(p.speichern()))));
  s = q.stand();
  assert.deepEqual([s.saldo, s.zettel], [vorher.saldo, vorher.zettel]);
  q.wiederhole(h.nr);
  spiele(q);
  assert.deepEqual(q.stand().saldo, vorher.saldo);
  q.naechstes();
  assert.equal(q.stand().wiederholung, null);
  assert.throws(() => q.wiederhole(0));
});

test('Rückblick: Texte', () => {
  const { h, st } = fund;
  assert.ok(warum(h).length >= 1 && warum(h).length <= 2);
  assert.match(rueckblickHtml({ stand: st, offen: false }), /war eine andere Karte besser/);
  const auf = rueckblickHtml({ stand: st, offen: true, summe: { spiele: 3, hinweise: 1, anders: 0 } });
  assert.match(auf, /Ab hier nochmal spielen/);
  assert.doesNotMatch(auf, /undefined|NaN|null/);
  assert.match(rueckblickHtml({ stand: { fertig: true, geprueft: 5, hinweis: null }, verloren: true }), /kein klarer Fehler, trotz der Niederlage/);
  assert.match(rueckblickHtml({ stand: { fertig: true, geprueft: 0, hinweis: null } }), /lieber nichts/);
  assert.match(rueckblickHtml({ stand: null, zweiter: -40 }), /Zweiter Versuch.*−40 Cent/);
});

/** Andis Spiel vom 31.12.: kaum zu gewinnen, aber im 4. Stich eine leere Karte auf den Stich des Partners. */
test('Rückblick: verschenkte Augen fallen auch in einem verlorenen Spiel auf', () => {
  const stiche = [[2, 'S7 S8 SZ SA'], [1, 'EO H7 HZ HA'], [1, 'HO HK H9 GA'], [1, 'H8 SO SU E9'], [2, 'E8 E7 EZ HU'], [1, 'EU GK GO GZ'], [3, 'EA G9 G7 EK'], [3, 'GU G8 S9 SK']].map(([von, k]) => [von, k.split(' ')]);
  const haende = [[], [], [], []];
  stiche.forEach(([von, k]) => k.forEach((c, i) => haende[(von + i) % 4].push(c)));
  const s = new Spiel({ haende, geber: 1, regeln: STANDARD_REGELN });
  const karten = stiche.flatMap((x) => x[1]);
  const zuege = [];
  while (!s.fertig) {
    const p = s.amZug; const x = s.sicht(p); const o = s.optionen();
    const a = x.phase === 'karte' ? { art: 'karte', karte: karten.shift() } : p === 0 ? { art: 'weiter' } : ich(x, o);
    const { hand, ...sicht } = x;
    if (x.phase !== 'stoss') zuege.push({ p, a: { ...a, ...(a.spiel && { spiel: { ...a.spiel, farbe: undefined } }) }, ...(p === 0 ? { nr: zuege.length, darf: x.phase === 'karte' ? o.map((y) => y.karte) : undefined } : x.phase === 'ansage' ? { frage: { sicht, muss: !o.some((y) => y.art === 'weiter') } } : {}) });
    s.zug(p, a);
  }
  const { spiel, spieler, regeln, ergebnis } = s.sicht(0);
  assert.deepEqual([spiel.art, spiel.farbe, spieler, ergebnis.augenPartei], ['sau', 'S', 3, 115]);
  const r = rueckblick({ geber: 1, regeln, hand: haende[0], spiel, spieler, zuege });
  while (!r.schritt(1000));
  const { hinweis: h } = r.stand();
  assert.deepEqual([h.art, h.stich, h.wahl, h.best], ['augen', 4, 'E9', 'GZ']);
  const html = rueckblickHtml({ stand: r.stand(), offen: true });
  assert.match(html, /Augen, die ihr am Ende im Schnitt habt/);
  assert.doesNotMatch(html, /undefined|NaN|null/);
});

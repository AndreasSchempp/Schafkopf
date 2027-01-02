import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK } from '../src/karten.js';
import { Partie } from '../src/partie.js';
import { regelBot } from '../src/bots/regel.js';
import { BOTS } from '../src/bots/auswahl.js';
import { karte, kleineKarte, symbole } from '../src/ui/kartenbild.js';
import { endstand, ergebnisText, ordneHand, rechenweg, spielName } from '../src/ui/text.js';

const ich = regelBot();
/** Spielt als Mensch wie der Regel-Bot. beobachte bekommt jedes sichtbare Ereignis. */
function spiele(p, beobachte = () => {}, bis = Infinity) {
  let n = 0;
  while (!p.fertig && n < bis) {
    const e = p.schritt();
    if (e) { beobachte(e, p.stand()); continue; }
    if (p.fertig) break;
    const s = p.stand();
    const o = s.sicht.phase === 'stoss' ? s.karten.map((k) => ({ art: 'karte', karte: k })) : s.optionen;
    const a = s.sicht.phase === 'stoss' ? ich({ ...s.sicht, phase: 'karte' }, o) : ich(s.sicht, o);
    p.zug(a).forEach((x) => beobachte(x, p.stand()));
    n++;
  }
}

test('Ein Abend: Geber wandert, Saldo und Zettel stimmen überein', () => {
  const p = new Partie({ start: 11 });
  for (let i = 0; i < 40; i++) {
    assert.deepEqual([p.stand().nr, p.stand().geber], [i + 1, (3 + i) % 4]);
    spiele(p);
    if (i < 39) p.naechstes();
  }
  const { saldo, zettel } = p.stand();
  assert.equal(zettel.length, 40);
  assert.deepEqual(saldo, [0, 1, 2, 3].map((i) => zettel.reduce((s, z) => s + z.betraege[i], 0)));
  assert.equal(saldo.reduce((a, b) => a + b), 0);
  assert.ok(zettel.every((z) => z.art !== 'kreuz' && z.bot === false));
});

test('Ereignisse verraten nichts: kein Weiter auf die Stoßfrage, keine Farbe beim Bieten', () => {
  for (let start = 0; start < 150; start++) {
    const p = new Partie({ start });
    spiele(p, (e, s) => {
      if (e.aktion.art === 'weiter') assert.ok(!s.sicht.stich?.karten.length && !s.sicht.stiche.length);
      if (e.aktion.art === 'will' || e.aktion.art === 'selber') assert.ok(!e.aktion.spiel);
      if (e.aktion.art === 'hoeher') assert.equal(e.aktion.spiel.farbe, '');
      if (!s.fertig && s.sicht.spiel?.art === 'sau' && s.sicht.partei) assert.ok(JSON.stringify([s.sicht.stiche, s.sicht.stich]).includes(`${s.sicht.spiel.farbe}A`));
    });
  }
});

test('Mensch wird nach Stoß oder Retour nur direkt vor seiner eigenen Karte gefragt', () => {
  let gefragt = 0;
  for (let start = 0; start < 200; start++) {
    const p = new Partie({ start });
    while (!p.fertig) {
      if (p.schritt()) continue;
      if (p.fertig) break;
      const s = p.stand();
      if (s.sicht.phase === 'stoss') {
        gefragt++;
        assert.equal((s.sicht.stich.von + s.sicht.stich.karten.length) % 4, 0);
        assert.equal(s.sicht.stiche.length, 0);
        assert.ok(s.karten.length);
        p.zug(s.optionen.find((o) => o.art !== 'weiter'));       // immer stoßen
      } else p.zug(ich(s.sicht, s.optionen));
    }
  }
  assert.ok(gefragt > 50);
});

test('Speichern und Laden setzt an jeder Stelle genau dort fort', () => {
  for (let start = 0; start < 25; start++) {
    for (const bis of [1, 3, 6, 99]) {
      const p = new Partie({ start });
      spiele(p); p.naechstes();
      spiele(p, undefined, bis);
      const q = Partie.laden(JSON.parse(JSON.stringify(p.speichern())));
      while (p.schritt()); while (q.schritt());
      assert.deepEqual(q.stand(), p.stand());
    }
  }
});

test('Kaputte Spielstände werden erkannt, unpassende Aktionen führen zum Neugeben', () => {
  for (const d of [null, {}, { v: 2 }, { v: 1, start: 1, nr: 0, zettel: [{}], aktionen: [] }]) assert.throws(() => Partie.laden(d));
  const p = Partie.laden({ v: 1, start: 1, nr: 3, zettel: [], aktionen: [{ art: 'karte', karte: 'XX' }] });
  assert.deepEqual([p.stand().nr, p.stand().sicht.stiche.length, p.stand().saldo], [4, 0, [0, 0, 0, 0]]);
});

test('Unerlaubte Karte beim Stoßen wird abgelehnt, ohne etwas zu verändern', () => {
  for (let start = 0; start < 100; start++) {
    const p = new Partie({ start });
    while (p.schritt() || (p.dran && !['stoss', 'karte'].includes(p.stand().sicht.phase) && (p.zug(p.stand().optionen[0]), true)));
    if (p.fertig || p.stand().sicht.phase !== 'stoss') continue;
    const vorher = p.stand();
    const falsch = DECK.find((k) => !vorher.karten.includes(k));
    assert.throws(() => p.zug({ art: 'karte', karte: falsch }), /Nicht erlaubt/);
    assert.deepEqual(p.stand(), vorher);
    return;
  }
  assert.fail('kein passendes Spiel gefunden');
});

test('Kartenbilder: 32 verschiedene, alle Farbzeichen vorhanden', () => {
  assert.equal(new Set(DECK.map(karte)).size, 32);
  assert.equal(new Set(DECK.map(kleineKarte)).size, 32);
  for (const f of 'EGHS') assert.ok(symbole().includes(`id="z${f}"`));
  assert.ok(!DECK.some((k) => /undefined|NaN/.test(karte(k) + kleineKarte(k))));
});

test('Texte: Spielnamen, Sortierung und Ergebnis', () => {
  assert.equal(spielName({ art: 'solo', farbe: 'E', zusatz: 'tout' }), 'Eichel-Solo-Tout');
  assert.equal(spielName({ art: 'sau', farbe: 'G' }), 'Sauspiel auf die Gras-Sau');
  assert.deepEqual(ordneHand(['E7', 'EU', 'EA', 'HO'], { art: 'wenz' }), ['EU', 'EA', 'E7', 'HO']);
  for (let start = 0; start < 60; start++) {
    const p = new Partie({ start });
    spiele(p);
    const ende = p.stand().sicht;
    if (!ende.ergebnis.neuGeben) {
      const cent = rechenweg(ende).reduce((x, z) => (z.mal ? x * z.wert : x + z.wert), 0);
      assert.equal(cent, Math.abs(ende.ergebnis.betraege[0]));                 // Der gezeigte Rechenweg stimmt mit dem Geld überein
      const st = endstand(ende);
      if (st.length) assert.equal(st.reduce((x, z) => x + z.augen, 0), 120);
    }
    const t = ergebnisText(ende);
    assert.ok(/^Du (gewinnst|verlierst) \d+ Cent$/.test(t.titel) && !/undefined|NaN/.test(t.text), t.text);
  }
});

test('Zug zurück: Tisch und Saldo stehen wieder genau so da wie vor der Entscheidung', () => {
  for (let start = 0; start < 60; start++) {
    const p = new Partie({ start });
    spiele(p); p.naechstes();                       // schon ein Spiel auf dem Zettel
    assert.equal(p.kannZurueck, false);
    assert.throws(() => p.zurueck());
    const vorher = [];
    while (!p.fertig) {
      if (p.schritt()) continue;
      if (p.fertig) break;
      vorher.push(JSON.stringify(p.stand()));
      const s = p.stand();
      p.zug(s.sicht.phase === 'stoss' ? { art: 'karte', karte: s.karten[0] } : s.optionen.at(-1));
    }
    const ende = JSON.stringify(p.stand());
    p.zurueck();                                    // erst einmal zurück und dieselbe Karte nochmal: gleiches Ende
    const s = p.stand();
    p.zug(s.sicht.phase === 'stoss' ? { art: 'karte', karte: s.karten[0] } : s.optionen.at(-1));
    while (p.schritt()) { /* Rest der Bots */ }
    assert.equal(JSON.stringify(p.stand()), ende);
    while (vorher.length) { p.zurueck(); assert.equal(JSON.stringify(p.stand()), vorher.pop()); }
    assert.equal(p.kannZurueck, false);
  }
});

test('Bot auf deinem Platz: sieht nur deine Sicht, spielt jedes Spiel fertig, du kannst jederzeit übernehmen', () => {
  assert.equal(new Set(BOTS.map((b) => b.id)).size, 4);
  for (const { bau } of BOTS) {
    for (let start = 0; start < 60; start++) {
      const p = new Partie({ start });
      const bot = bau();
      const horcher = (sicht, optionen) => {
        assert.deepEqual({ ...sicht, phase: '' }, { ...p.stand().sicht, phase: '' });
        assert.ok(optionen.length);
        return bot(sicht, optionen);
      };
      let n = 0;
      while (!p.fertig) {
        if (p.schritt()) continue;
        if (p.fertig) break;
        if (start % 3 === 0 && n++ % 2) {                    // abwechselnd Mensch und Bot
          const s = p.stand();
          p.zug(s.sicht.phase === 'stoss' ? { art: 'karte', karte: s.karten[0] } : s.optionen[0]);
        } else p.botZug(horcher);
      }
      assert.throws(() => p.botZug(horcher));
      assert.equal(p.stand().zettel[0].bot, true);
      const q = Partie.laden(JSON.parse(JSON.stringify(p.speichern())));      // auch gewürfelte Züge kommen genau so wieder
      while (q.schritt());
      assert.deepEqual(q.stand(), p.stand());
      p.zurueck();
      assert.ok(p.dran);
    }
  }
});

test('Alter Spielstand mit Über Kreuz: Das Spiel wird neu gegeben, der Punktestand bleibt', () => {
  const zettel = [{ nr: 1, art: 'kreuz', farbe: '', zusatz: '', spieler: null, betraege: [10, -10, 10, -10] }];
  const p = Partie.laden({ v: 1, start: 5, nr: 1, kreuz: true, zettel, aktionen: [{ art: 'karte', karte: 'EO' }] });
  const s = p.stand();
  assert.deepEqual([s.saldo, s.sicht.stiche.length, s.sicht.phase], [[10, -10, 10, -10], 0, 'klopfen']);
});

test('Speichern nach jedem Bot-Zug: Nach dem Öffnen liegt genau dasselbe auf dem Tisch', () => {
  let mitten = 0;
  for (let start = 1; start <= 12; start++) {
    const p = new Partie({ start });
    const bot = regelBot();
    const pruefe = () => {
      const q = Partie.laden(JSON.parse(JSON.stringify(p.speichern())));
      assert.deepEqual(q.stand().sicht, p.stand().sicht, `Start ${start}`);
      assert.deepEqual(q.stand().saldo, p.stand().saldo);
      assert.deepEqual(q.speichern(), p.speichern());
    };
    for (let spiel = 0; spiel < 2; spiel++) {
      pruefe();
      while (!p.fertig) {
        if (p.dran) p.botZug(bot); else { p.schritt(); mitten++; }
        pruefe();
      }
      p.naechstes();
    }
  }
  assert.ok(mitten > 100);
});

test('Ein alter Spielstand ohne Zähler öffnet beim nächsten eigenen Zug', () => {
  const p = new Partie({ start: 4 });
  while (!p.dran) p.schritt();
  p.botZug(regelBot());
  const { seit, ...alt } = p.speichern();
  const q = Partie.laden(alt);
  assert.ok(seit === 0 && (q.dran || q.fertig));
});

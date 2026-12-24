import test from 'node:test';
import assert from 'node:assert/strict';
import { seiten, teams } from '../src/ui/text.js';
import { Spiel } from '../src/spiel.js';
import { regelBot } from '../src/bots/regel.js';

const basis = { platz: 0, partei: null, stoss: null, retour: null };
const sau = { art: 'sau', farbe: 'G', zusatz: '' };
const s = (x) => ({ ...basis, spiel: sau, ...x });

test('Mannschaften im Sauspiel, vor und nach der Rufsau', () => {
  const gegner = s({ spieler: 1, binPartei: false });
  assert.deepEqual(seiten(gegner), [true, false, null, null]);
  assert.deepEqual(teams(gegner), { wir: 'Du + Partner', die: 'Resi + ?', notiz: '? hat die Gras-Sau' });
  const partner = s({ spieler: 1, binPartei: true });
  assert.deepEqual(seiten(partner), [true, true, false, false]);
  assert.deepEqual(teams(partner), { wir: 'Du + Resi', die: 'Xaver + Vroni', notiz: 'Nur du weißt es: Du hast die Gras-Sau.' });
  const spieler = s({ spieler: 0, binPartei: true });
  assert.deepEqual(seiten(spieler), [true, null, null, null]);
  assert.equal(teams(spieler).wir, 'Du + ?');
  assert.deepEqual(teams(s({ spieler: 1, binPartei: false, partei: [1, 3] })), { wir: 'Du + Xaver', die: 'Resi + Vroni', notiz: '' });
});

test('Wer Stoß gibt, ist Gegner des Spielers: Dann steht der Rest fest', () => {
  assert.deepEqual(seiten(s({ spieler: 1, binPartei: false, stoss: 2 })), [true, false, true, false]);
});

test('Andere Spielarten', () => {
  const x = (art, spieler, binPartei, partei) => teams({ ...basis, spiel: { art, farbe: '', zusatz: '' }, spieler, binPartei, partei });
  assert.deepEqual(x('wenz', 0, true, [0]), { wir: 'Du allein', die: 'Resi, Xaver, Vroni', notiz: '' });
  assert.equal(x('wenz', 2, false, [2]).die, 'Xaver allein');
  assert.equal(x('kreuz', null, true, [0, 2]).wir, 'Du + Xaver');
  assert.equal(x('ramsch', null, false, []), null);
});

test('Angezeigte Mannschaften stimmen in 400 echten Spielen immer', () => {
  const bot = regelBot();
  let gesehen = 0;
  for (let i = 1; i <= 400; i++) {
    const sp = new Spiel({ start: i, geber: i % 4 });
    const bilder = [];
    while (!sp.fertig) {
      const p = sp.amZug;
      sp.zug(p, bot(sp.sicht(p), sp.optionen()));
      const x = sp.sicht(0);
      if (x.spiel && !x.ergebnis) { bilder.push(seiten(x)); teams(x); }
    }
    const { spiel, partei } = sp.sicht(0);
    if (!spiel || spiel.art === 'ramsch' || spiel.zusatz === 'sie') continue;
    const wahr = [0, 1, 2, 3].map((p) => partei.includes(p) === partei.includes(0));
    for (const b of bilder) b.forEach((v, p) => { if (v !== null) { assert.equal(v, wahr[p], `Spiel ${i}`); gesehen++; } });
  }
  assert.ok(gesehen > 5000);
});

test('Empfehlung: Gleichauf mit Weiter wird nur geraten, was mindestens jedes zweite Mal gewinnt', async () => {
  const { empfehlung } = await import('../src/ui/text.js');
  const w = (cent, knapp = false) => ({ aktion: { art: 'weiter' }, cent, quote: null, knapp });
  const s = (cent, quote, knapp = false, weg = false) => ({ aktion: { art: 'spiel', spiel: { art: 'sau', farbe: 'E' } }, cent, quote, knapp, weg });
  const rat = (...z) => { const { top, knapp } = empfehlung(z); return [top.aktion.art, knapp?.aktion.art ?? null]; };
  assert.deepEqual(rat(w(-12), s(-14, 0.288, true)), ['weiter', null]);      // Andis Blatt vom 24.12.
  assert.deepEqual(rat(s(-11, 0.3), w(-12, true)), ['weiter', null]);
  assert.deepEqual(rat(s(5, 0.6), w(4, true)), ['spiel', 'weiter']);
  assert.deepEqual(rat(w(5), s(4, 0.6, true)), ['weiter', 'spiel']);
  assert.deepEqual(rat(s(9, 0.45), w(-5)), ['spiel', null]);                 // klar besser als Weiter bleibt ein Rat
  assert.deepEqual(rat(w(3), s(-40, 0.1, false, true)), ['weiter', null]);
  assert.deepEqual(rat(s(20, 0.8), s(18, 0.7, true)), ['spiel', 'spiel']);
});

test('Gewinnquote: Aus wenigen Runden wird keine falsche Genauigkeit', async () => {
  const { quoteText } = await import('../src/ui/text.js');
  assert.equal(quoteText(0, 100), 'unter 3 %');        // Geier mit drei Obern ohne Sau: Andis Blatt vom 24.12.
  assert.equal(quoteText(0, 2000), 'unter 1 %');
  assert.equal(quoteText(0.034, 100), 'etwa 3 %');
  assert.equal(quoteText(0.674, 2000), '67,4 %');
});

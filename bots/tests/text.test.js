import test from 'node:test';
import assert from 'node:assert/strict';
import { seiten, teamText } from '../src/ui/text.js';
import { Spiel } from '../src/spiel.js';
import { regelBot } from '../src/bots/regel.js';

const basis = { platz: 0, partei: null, stoss: null, retour: null };
const sau = { art: 'sau', farbe: 'G', zusatz: '' };
const s = (x) => ({ ...basis, spiel: sau, ...x });

test('Mannschaften im Sauspiel, vor und nach der Rufsau', () => {
  const gegner = s({ spieler: 1, binPartei: false });
  assert.deepEqual(seiten(gegner), [true, false, null, null]);
  assert.equal(teamText(gegner), 'Du gegen Resi und wer die Gras-Sau hat');
  const partner = s({ spieler: 1, binPartei: true });
  assert.deepEqual(seiten(partner), [true, true, false, false]);
  assert.equal(teamText(partner), 'Heimlich: du und Resi gegen Xaver und Vroni');
  const spieler = s({ spieler: 0, binPartei: true });
  assert.deepEqual(seiten(spieler), [true, null, null, null]);
  assert.equal(teamText(spieler), 'Du und wer die Gras-Sau hat');
  assert.equal(teamText(s({ spieler: 1, binPartei: false, partei: [1, 3] })), 'Du und Xaver gegen Resi und Vroni');
});

test('Wer Stoß gibt, ist Gegner des Spielers: Dann steht der Rest fest', () => {
  assert.deepEqual(seiten(s({ spieler: 1, binPartei: false, stoss: 2 })), [true, false, true, false]);
});

test('Andere Spielarten', () => {
  const x = (art, spieler, binPartei, partei) => teamText({ ...basis, spiel: { art, farbe: '', zusatz: '' }, spieler, binPartei, partei });
  assert.equal(x('wenz', 0, true, [0]), 'Du allein gegen alle');
  assert.equal(x('wenz', 2, false, [2]), 'Xaver allein gegen euch drei');
  assert.equal(x('kreuz', null, true, [0, 2]), 'Du und Xaver gegen Resi und Vroni');
  assert.match(x('ramsch', null, false, []), /Jeder gegen jeden/);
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
      if (x.spiel && !x.ergebnis) { bilder.push(seiten(x)); teamText(x); }
    }
    const { spiel, partei } = sp.sicht(0);
    if (!spiel || spiel.art === 'ramsch' || spiel.zusatz === 'sie') continue;
    const wahr = [0, 1, 2, 3].map((p) => partei.includes(p) === partei.includes(0));
    for (const b of bilder) b.forEach((v, p) => { if (v !== null) { assert.equal(v, wahr[p], `Spiel ${i}`); gesehen++; } });
  }
  assert.ok(gesehen > 5000);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Spiel, spieleDurch } from '../src/spiel.js';
import { Partie } from '../src/partie.js';
import { regelBot } from '../src/bots/regel.js';
import { zufallsBot } from '../src/bots/zufall.js';
import { neueZuege } from '../src/altformat.js';
import { ansageText } from '../src/ui/text.js';

const W = { art: 'weiter' };
const WILL = { art: 'will' };
const SELBER = { art: 'selber' };
const das = (art, zusatz = '', farbe = '') => ({ art, farbe, zusatz });
const hoeher = (...x) => ({ art: 'hoeher', spiel: das(...x) });
const spiel = (...x) => ({ art: 'spiel', spiel: das(...x) });
/** Platz 0 ist Vorhand und heißt im Regelwerk "Spieler 1". */
const tisch = (regeln = {}) => new Spiel({ start: 3, geber: 3, regeln: { klopfen: { an: false }, ...regeln } });
const sagt = (s, ...zuege) => { for (const [p, a] of zuege) { assert.equal(s.amZug, p); s.zug(p, a); } return s; };
const arten = (s) => s.optionen().map((o) => (o.spiel ? `${o.spiel.art}${o.spiel.zusatz}` : o.art));
const fertig = (s) => { const x = s.sicht(0); return [x.spieler, x.spiel.art + x.spiel.zusatz]; };

test('Nur einer will: Was er spielt, sagt er erst, wenn alle gefragt sind', () => {
  const s = sagt(tisch(), [0, WILL]);
  assert.deepEqual(s.sicht(1).ansagen, [{ platz: 0, art: 'will' }]);
  sagt(s, [1, W], [2, W]);
  assert.equal(s.sicht(1).spiel, null);
  sagt(s, [3, W]);
  assert.ok(s.amZug === 0 && s.optionen().every((o) => o.art === 'spiel'));
  sagt(s, [0, spiel('solo', '', 'H')]);
  assert.deepEqual(fertig(s), [0, 'solo']);
});

test('Beispiel 8.1.1: Sauspiel gegen Solo', () => {
  const s = sagt(tisch(), [0, WILL], [1, WILL], [2, W], [3, W], [0, W]);
  assert.ok(!arten(s).includes('sau'));                      // Wer "I a" sagt, hat ein Alleinspiel versprochen
  assert.deepEqual(fertig(sagt(s, [1, spiel('solo', '', 'H')])), [1, 'solo']);
});

test('Beispiel 8.1.2: Solo gegen Wenz, der Vordere bleibt dabei', () => {
  const s = sagt(tisch(), [0, WILL], [1, WILL], [2, W], [3, W], [0, SELBER]);
  assert.deepEqual([...new Set(arten(s))], ['weiter', 'wenz', 'solo', 'geiertout', 'wenztout', 'solotout']);
  sagt(s, [1, hoeher('wenz')], [0, SELBER], [1, W]);
  assert.ok(!arten(s).includes('geier') && arten(s).includes('wenz'));      // gleich hoch reicht dem Vorderen
  assert.deepEqual(fertig(sagt(s, [0, spiel('solo', '', 'H')])), [0, 'solo']);
});

test('Beispiel 8.1.3: bis zum Tout hochgetrieben', () => {
  const s = sagt(tisch(), [0, WILL], [1, WILL], [2, W], [3, W], [0, SELBER], [1, hoeher('wenz')], [0, SELBER], [1, hoeher('wenz', 'tout')], [0, SELBER], [1, W]);
  assert.ok(arten(s).every((a) => a.endsWith('tout')));
  assert.deepEqual(fertig(sagt(s, [0, spiel('solo', 'tout', 'H')])), [0, 'solotout']);
});

test('Beispiel 8.1.4: drei wollen, der Dritte muss gleich etwas Höheres nennen', () => {
  const s = sagt(tisch(), [0, WILL], [1, WILL], [2, WILL], [3, W], [0, SELBER], [1, W]);
  assert.ok(s.amZug === 2 && !arten(s).includes('weiter'));
  assert.deepEqual(fertig(sagt(s, [2, hoeher('solo')], [0, W], [2, spiel('solo', '', 'E')])), [2, 'solo']);
});

test('Klopfer: muss ran, wenn alle anderen passen, auch wenn er selbst schon gepasst hat', () => {
  for (const erst of [W, null]) {
    const s = new Spiel({ start: 3, geber: erst ? 3 : 0, regeln: {} });
    while (s.amZug !== 0) s.zug(s.amZug, W);
    s.zug(0, { art: 'klopfen' });
    while (s.sicht(0).phase === 'ansage' && s.optionen().some((o) => o.art === 'weiter')) s.zug(s.amZug, W);
    assert.ok(s.amZug === 0 && s.optionen().every((o) => o.art === 'spiel'));
  }
});

test('Immer fertig, auch wenn alle wild durcheinander bieten', () => {
  const geboten = new Set();
  for (let start = 0; start < 1500; start++) {
    const s = new Spiel({ start, geber: start % 4, ...(start % 3 === 0 && { regeln: { erlaubt: { fwenz: true, sau: start % 2 === 0 } } }) });
    spieleDurch(s, [0, 1, 2, 3].map((i) => zufallsBot({ start: start * 4 + i, spielweise: { spielen: 0.75, tout: 0.4 } })));
    s.sicht(0).ansagen.forEach((a) => geboten.add(a.art));
  }
  assert.deepEqual([...geboten].sort(), ['hoeher', 'selber', 'spiel', 'weiter', 'will']);
});

test('Regel-Bots: Was zuerst nur "I dad spuin" heißt, halten sie auch', () => {
  const bot = regelBot({ spielweise: { mut: 2 } });
  let verhandelt = 0;
  for (let start = 0; start < 400; start++) {
    const s = new Spiel({ start, geber: start % 4, regeln: { klopfen: { an: false } } });
    while (s.sicht(0).phase === 'ansage') { const p = s.amZug; const a = bot(s.sicht(p), s.optionen()); if (['selber', 'hoeher'].includes(a.art)) verhandelt++; s.zug(p, a); }
    const { spieler, ansagen } = s.sicht(0);
    if (spieler !== null) assert.ok(ansagen.some((a) => a.platz === spieler && a.art === 'will'));
  }
  assert.ok(verhandelt > 20, `${verhandelt}`);
});

test('Gesprochen wird wie am Tisch', () => {
  assert.equal(ansageText(WILL), 'I dad spuin');
  assert.equal(ansageText(WILL, [WILL]), 'I a!');
  assert.equal(ansageText(hoeher('wenz')), 'I hätt an Wenz!');
  assert.equal(ansageText(hoeher('solo')), 'I hätt a Solo!');
  assert.equal(ansageText(spiel('sau', '', 'G')), 'Auf die Gras-Sau!');
});

test('Alte Spielstände und Rätsel: Das Spiel bleibt dasselbe, nur der Ablauf ist neu', () => {
  const haende = [0, 1, 2, 3].map((p) => [...new Spiel({ start: 3, regeln: { klopfen: { an: false } } }).sicht(p).hand]);
  const neu = neueZuege({ haende, geber: 3, zuege: [[0, spiel('geier')], [1, spiel('wenz')], [2, W], [3, W], [0, W]] });
  assert.deepEqual(neu.map(([p, a]) => [p, a.art]), [[0, 'will'], [1, 'will'], [2, 'weiter'], [3, 'weiter'], [0, 'selber'], [1, 'hoeher'], [0, 'weiter'], [1, 'spiel']]);
  // Ein Stand von früher, mitten im Spiel: Ansage und gelegte Karte bleiben
  const p = new Partie({ start: 4 });
  while (!p.fertig && !p.stand().sicht.stiche.length) if (!p.schritt() && !p.fertig) p.botZug(regelBot());
  const d = p.speichern();
  const wollte = d.aktionen.findLast((a) => a.art === 'spiel');
  const alt = { ...d, v: 1, gedacht: [0, 1, 2, 3].flatMap((i) => ['-', 0, 1, 2, 3].map((k) => [`${i} ansage ${k}`, spiel('solo', '', 'E')])), aktionen: [...d.aktionen.filter((a) => a.art === 'klopfen'), ...(p.stand().sicht.klopfer === null ? [W] : []), wollte ?? W, ...d.aktionen.filter((a) => a.karte)].map(({ bot, ...a }) => a) };
  assert.deepEqual(Partie.laden(alt).stand().sicht, p.stand().sicht);
});

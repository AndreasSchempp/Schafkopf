import test from 'node:test';
import assert from 'node:assert/strict';
import { auswerteAntwort, fehlerText, fotoLeser } from '../src/ui/foto.js';

const k = (farbe, wert, sicher = true) => ({ farbe, wert, sicher });

test('Foto: Karten werden übersetzt, unsichere markiert', () => {
  const e = auswerteAntwort({ karten: [k('eichel', 'ober'), k('Herz', '10', false), k('schellen', 'König'), k('gras', 7), k('gras', 'sau')] });
  assert.deepEqual(e, { karten: ['EO', 'HZ', 'SK', 'G7', 'GA'], unsicher: ['HZ'], zuViele: false });
});

test('Foto: Unsinn und Doppeltes kommt nicht durch', () => {
  assert.deepEqual(auswerteAntwort({ karten: [k('pik', 'ass'), k('eichel', '6'), null, k('herz', 'sau'), k('herz', 'sau')] }), { karten: ['HA'], unsicher: ['HA'], zuViele: false });
  for (const x of [null, [], 'nein', {}, { karten: 'EO' }]) assert.deepEqual(auswerteAntwort(x).karten, []);
});

test('Foto: mehr als acht Karten werden gemeldet und gekürzt', () => {
  const e = auswerteAntwort({ karten: ['7', '8', '9', '10', 'könig', 'ober', 'unter', 'sau'].map((w) => k('gras', w)).concat(k('herz', '7', false)) });
  assert.deepEqual([e.karten.length, e.zuViele, e.unsicher], [8, true, []]);
});

test('Foto: außerhalb von Claude gibt es keinen Leser, Fehler haben immer einen Text', async () => {
  assert.equal(await fotoLeser(), null);
  assert.ok(fehlerText('rate_limited') && fehlerText('ganz_neu'));
});

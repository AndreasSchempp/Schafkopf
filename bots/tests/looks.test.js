import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, lookFuer, ostern } from '../src/ui/looks.js';
import { szene } from '../src/ui/szene.js';

const am = (j, m, t) => lookFuer(new Date(j, m - 1, t, 15));

test('Ostersonntag stimmt', () => {
  for (const [j, m, t] of [[2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2038, 4, 25]]) assert.deepEqual([ostern(j).getMonth() + 1, ostern(j).getDate()], [m, t]);
});

test('Looks kommen zur richtigen Zeit und gehen wieder', () => {
  for (const [d, soll] of [
    [[2026, 11, 30], 'klassisch'], [[2026, 12, 1], 'weihnachten'], [[2026, 12, 23], 'weihnachten'], [[2026, 12, 31], 'silvester'], [[2027, 1, 1], 'silvester'], [[2027, 1, 6], 'weihnachten'], [[2027, 1, 7], 'klassisch'],
    [[2027, 2, 3], 'klassisch'], [[2027, 2, 4], 'fasching'], [[2027, 2, 9], 'fasching'], [[2027, 2, 10], 'klassisch'],
    [[2027, 3, 25], 'ostern'], [[2027, 3, 29], 'ostern'], [[2027, 3, 30], 'klassisch'],
    [[2026, 9, 18], 'klassisch'], [[2026, 9, 19], 'wiesn'], [[2026, 10, 4], 'wiesn'], [[2026, 10, 5], 'klassisch'], [[2025, 9, 20], 'wiesn'], [[2025, 10, 5], 'wiesn'], [[2025, 10, 6], 'klassisch'],
  ]) assert.equal(am(...d), soll, d.join('-'));
});

test('Jeder Look lässt sich zeichnen, ohne Lücken im Bild', () => {
  for (const l of Object.values(LOOKS)) assert.doesNotMatch(szene(l), /undefined|NaN|\[object/);
});

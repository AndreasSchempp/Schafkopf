import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK, augen, geben, zufall } from '../src/karten.js';
import { STANDARD_REGELN as R, regelnMit } from '../src/konfig.js';
import { ansagbar, erlaubteKarten, rang, rufbar, stichGewinner, truempfe } from '../src/regeln.js';

const solo = (farbe) => ({ art: 'solo', farbe, zusatz: '' });
const sau = (farbe) => ({ art: 'sau', farbe, zusatz: '' });
const wenz = { art: 'wenz', farbe: '', zusatz: '' };
const geier = { art: 'geier', farbe: '', zusatz: '' };
const w = (s) => s.split(' ');
const darf = (hand, stich, spiel, weg, r = R) => erlaubteKarten(w(hand), stich ? w(stich) : [], spiel, r, weg).sort().join(' ');

test('Deck: 32 Karten, 120 Augen; gleiche Startzahl gibt gleiche Karten', () => {
  assert.equal(new Set(DECK).size, 32);
  assert.equal(augen(DECK), 120);
  assert.deepEqual(geben(zufall(7)), geben(zufall(7)));
  assert.notDeepEqual(geben(zufall(7)), geben(zufall(8)));
  assert.equal(new Set(geben(zufall(7)).flat()).size, 32);
});

test('Trümpfe: Anzahl und Reihenfolge je Spielart', () => {
  assert.equal(truempfe(sau('E')).join(' '), 'EO GO HO SO EU GU HU SU HA HZ HK H9 H8 H7');
  assert.equal(truempfe(solo('S')).length, 14);
  assert.equal(truempfe(wenz).join(' '), 'EU GU HU SU');
  assert.equal(truempfe(geier).join(' '), 'EO GO HO SO');
  assert.equal(truempfe({ art: 'fwenz', farbe: 'G' }).length, 11);
});

test('Stich: Trumpf sticht Farbe, falsche Farbe sticht nie', () => {
  assert.equal(stichGewinner(w('E7 EA H7 EZ'), sau('G')), 2);
  assert.equal(stichGewinner(w('E7 GA SA E8'), sau('G')), 3);
  assert.equal(stichGewinner(w('SU HO EO GO'), solo('E')), 2);
  assert.equal(stichGewinner(w('EO EK EA EU'), wenz), 3);
  assert.equal(stichGewinner(w('EO EK E9 E8'), wenz), 1);   // im Wenz: König vor Ober
  assert.equal(stichGewinner(w('EU E9 E8 GO'), geier), 3);
});

test('Bedienen: Trumpf und Farbe', () => {
  assert.equal(darf('EO H7 EA G9', 'HU', sau('S')), 'EO H7');
  assert.equal(darf('EO H7 EA G9', 'E7', sau('S')), 'EA');
  assert.equal(darf('EO H7 G9', 'E7', sau('S')), 'EO G9 H7');
  assert.equal(darf('EO E7 G9', 'EA', wenz), 'E7 EO');       // im Wenz ist der Ober eine Farbkarte
});

test('Rufen: nicht Herz, nicht die eigene Sau, eine Karte der Farbe nötig', () => {
  assert.deepEqual(rufbar(w('EA E7 G9 HO HK SO SU H7')), ['G']);
  assert.deepEqual(rufbar(w('GO GU SO SU EO EU HO HU')), []); // Ober und Unter zählen nicht als Farbe
});

test('Rufsau: muss bei Suche fallen und darf nicht abgeworfen werden', () => {
  assert.equal(darf('EA E7 G9 H7', 'E8', sau('E')), 'EA');
  assert.equal(darf('EA E7 G9', 'S8', sau('E')), 'E7 G9');
  assert.equal(darf('EA', 'S8', sau('E')), 'EA');            // letzte Karte
});

test('Davonlaufen: erst ab vier Karten der Ruffarbe, danach ist die Sau frei', () => {
  assert.equal(darf('EA E7 E8 G9', '', sau('E')), 'EA G9');
  assert.equal(darf('EA E7 E8 E9', '', sau('E')), 'E7 E8 E9 EA');
  assert.equal(darf('EA EO E8 E9', '', sau('E')), 'EA EO');  // Ober zählt nicht zur Ruffarbe
  assert.equal(darf('EA E8 G9', 'EZ', sau('E'), true), 'E8 EA');
  const ohne = regelnMit({ davonlaufen: { an: false } });
  assert.equal(darf('EA E7 E8 E9', '', sau('E'), false, ohne), 'EA');
});

test('Rangfolge: Sauspiel < Geier < Wenz < Solo < Touts (gleiche Folge) < Sie', () => {
  const z = (art, zusatz = '') => rang({ art, zusatz }, R);
  const folge = [z('sau'), z('geier'), z('wenz'), z('solo'), z('geier', 'tout'), z('wenz', 'tout'), z('solo', 'tout'), z('solo', 'sie')];
  assert.deepEqual(folge, [...folge].sort((a, b) => a - b));
  assert.equal(new Set(folge).size, folge.length);
});

test('Ansagbar: kein Farbwenz im Standard, Sie nur mit allen Obern und Untern', () => {
  const normal = ansagbar(w('EA E7 G9 HO HK SO SU H7'), R);
  assert.ok(!normal.some((s) => s.art === 'fwenz' || s.zusatz === 'sie'));
  assert.ok(ansagbar(w('GO GU SO SU EO EU HO HU'), R).some((s) => s.zusatz === 'sie'));
  assert.ok(ansagbar(w('EA E7 G9 HO HK SO SU H7'), regelnMit({ erlaubt: { fwenz: true } })).some((s) => s.art === 'fwenz'));
});

test('Konfiguration: Änderungen greifen, Tippfehler fallen auf, Standard bleibt unverändert', () => {
  assert.equal(regelnMit({ tarife: { solo: 50 } }).tarife.solo, 50);
  assert.equal(R.tarife.solo, 30);
  assert.throws(() => regelnMit({ tarife: { sollo: 50 } }), /Unbekannte Regel: tarife.sollo/);
  assert.throws(() => regelnMit({ tarife: { solo: '50' } }), /Ungültiger Wert/);
  assert.throws(() => regelnMit({ rangfolge: ['solo'] }), /rangfolge/);
});

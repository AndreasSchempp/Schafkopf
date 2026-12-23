// Start der Handy-Seite: Farbzeichen laden und zwischen den Reitern wechseln.
import { symbole } from './kartenbild.js';
import * as tisch from './tisch.js';
import * as pruefer from './pruefer.js';
import * as raetsel from './raetsel.js';

const REITER = { spielen: tisch, raetsel, blatt: pruefer };
let offen = null;

function wechsle() {
  const name = REITER[location.hash.slice(1)] ? location.hash.slice(1) : 'spielen';
  if (name === offen) return;
  if (offen) REITER[offen].schliesse();
  offen = name;
  for (const n of Object.keys(REITER)) {
    document.getElementById(n).hidden = n !== name;
    document.getElementById(`r-${n}`).setAttribute('aria-pressed', n === name);
  }
  scrollTo(0, 0);
  REITER[name].oeffne();
}

document.getElementById('symbole').innerHTML = symbole();
for (const n of Object.keys(REITER)) document.getElementById(`r-${n}`).onclick = () => { location.hash = n; };
addEventListener('hashchange', wechsle);
wechsle();

// Reiter "Rätsel": Übersicht, dann ein Fenster mit Lage und Aufgabe, dann eine Entscheidung und ihre Auswertung.
// Alle Rätsel spielen in der ersten Runde, die fremden Karten sind verdeckt. Gezeichnet wird in verdeckt.js.
import { FAUSTREGELN, GRUPPEN, QUELLEN } from '../faustregeln.js';
import { RAETSEL } from '../raetsel-daten.js';
import { aufgabeText } from './aufgabe.js';
import { antworte, entferne, lies, schreibe, uebersicht } from './fehler.js';
import { rechneLos } from './rechnung.js';
import * as ueben from './ueben.js';
import * as bild from './verdeckt.js';

const $ = (i) => document.getElementById(i);
const KAPITEL = [
  { id: 'ansage', name: 'Was sagst du an?', text: 'Du bekommst acht Karten. Rufst du, spielst du Solo, Wenz oder Geier, oder sagst du weiter?' },
  { id: 'spielen', name: 'Du spielst', text: 'Du hast angesagt oder hast die gerufene Sau. Welche Karte legst du im ersten Stich?' },
  { id: 'dagegen', name: 'Du spielst dagegen', text: 'Jemand anderes hat angesagt. Welche Karte legst du im ersten Stich?' },
].map((k) => ({ ...k, alle: RAETSEL.filter((x) => x.kapitel === k.id) }));
const ALLE = KAPITEL.flatMap((k) => k.alle);
const SPEICHER = 'sk-raetsel';
let merk = { ok: {}, letztes: '' };
try {
  const g = JSON.parse(localStorage.getItem(SPEICHER));
  if (g?.ok && typeof g.ok === 'object') merk = { ok: g.ok, letztes: String(g.letztes ?? '') };
} catch { /* ohne Speicher von vorn */ }
const sichere = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch { /* gilt dann nur bis zum Schließen */ } };

let x = null;            // die Lage aus bild.stelle(), null = Übersicht
let antwort = null;      // meine Karte oder Ansage
let halt = null;         // hält das Nachzählen der übrigen Karten an
let gewertet = false;    // Jede Runde zählt nur die erste Antwort
let geuebt = [];         // heute schon gezeigte eigene Fehler, damit jeder einmal drankommt

/** "Du spielst, Nummer 3" */
const titel = (r) => { const k = KAPITEL.find((y) => y.id === r.kapitel); return `${k.name} Nr. ${k.alle.findIndex((y) => y.id === r.id) + 1}`; };

function starte(r) {
  x = bild.stelle(r);
  antwort = null;
  merk.letztes = r.id;
  sichere();
  zeige();
  erklaere('Los geht’s');
}
/* ---------- Eigene Fehler ---------- */

function uebe() {
  halt?.();
  const u = uebersicht(lies());
  const frisch = (l) => l.find((f) => !geuebt.includes(f.schluessel));
  let f = frisch(u.dran) ?? frisch(u.offen);
  if (!f) { geuebt = []; f = u.dran[0] ?? u.offen[0]; }
  if (!f) { raus(); return; }
  geuebt.push(f.schluessel);
  x = ueben.lage(f);
  antwort = null;
  gewertet = false;
  zaehleNach();
  zeige();
  erklaere('Los geht’s');
}
/** Während du überlegst, werden die Karten durchgespielt, die der Rückblick noch nicht verglichen hat. */
function zaehleNach() {
  const { fehler: f, id } = x;
  halt = null;
  if (f.hinweis.andere) return;
  const los = rechneLos({ protokoll: f.protokoll, hinweis: f.hinweis }, (st) => {
    if (!st.fertig || halt !== los) return;
    halt = null;
    los();
    if (st.andere) schreibe(lies().map((y) => (y.schluessel === id ? { ...y, hinweis: { ...y.hinweis, andere: st.andere } } : y)));
    frische();
    if (antwort) { werte(); zeige(); }
  });
  halt = los;
}
const frische = () => { const f = lies().find((y) => y.schluessel === x.id); if (f) x = ueben.lage(f); };
function werte() {
  const gut = ueben.urteil(x.fehler.hinweis, antwort);
  if (gewertet || gut === null) return;
  gewertet = true;
  schreibe(antworte(lies(), x.id, gut));
  frische();
}
function raus() { halt?.(); halt = null; x = null; antwort = null; zeige(); }

/** Das nächste ungelöste Rätsel nach dem zuletzt gespielten, sonst einfach das nächste. */
function naechstes() {
  const i = ALLE.findIndex((r) => r.id === merk.letztes);
  const reihe = [...ALLE.slice(i + 1), ...ALLE.slice(0, i + 1)];
  return reihe.find((r) => !merk.ok[r.id]) ?? reihe[0];
}

/** Das Fenster vor jedem Rätsel; über den Knopf "Aufgabe" jederzeit wieder da. */
function erklaere(knopf) {
  const t = x.fehler ? null : aufgabeText(x);
  $('rfenster').innerHTML = x.fehler ? `<p class="nr">Aus deinem eigenen Spiel</p><h2>${bild.ueberschrift(x)}</h2>${ueben.aufgabe(x)}<button id="r-ab" class="haupt breit">${knopf}</button>` : `<p class="nr">${titel(x)}</p><h2>${bild.ueberschrift(x)}</h2>
<ul>${t.lage.map((s) => `<li>${s}</li>`).join('')}</ul>
<div class="tafel"><h3>Deine Aufgabe</h3><p>${t.aufgabe}</p></div>
<p class="so">${t.so}</p><button id="r-ab" class="haupt breit">${knopf}</button>`;
  if (!$('rfenster').open) $('rfenster').showModal();
  $('rfenster').scrollTop = 0;
}

function zeige() {
  $('rstart').hidden = !!x;
  $('vspiel').hidden = !x || !!antwort;
  $('raetsel').classList.toggle('stube', !!x && !antwort);
  $('rloesung').hidden = !antwort;
  $('rloesung').innerHTML = !antwort ? '' : x.fehler ? ueben.auswertung(x, antwort, !!halt) : bild.auswertung(x, antwort);
  if (!x) zeigeStart();
  else if (!antwort) {
    $('vspiel').prepend($('szene'));               // Es gibt nur eine Wirtsstube; der Spieltisch holt sie sich wieder
    $('vfilz').innerHTML = bild.filz(x);
    $('vaktion').innerHTML = bild.ansagen(x);
    $('vmeldung').innerHTML = `<b>${bild.ueberschrift(x)}</b>`;
    $('vhand').innerHTML = bild.hand(x);
  }
  scrollTo(0, 0);
}

/** Alle Faustregeln zum Nachlesen, nach Lage geordnet und eingeklappt. */
const regelBuch = `<details class="kapitel buch"><summary><span><b>Faustregeln</b><small>Wann spielt man was?</small></span></summary>
${Object.entries(GRUPPEN).map(([g, name]) => `<details><summary>${name}</summary><div>${Object.values(FAUSTREGELN).filter((r) => r.gruppe === g).map((r) => `<h3>${r.kurz}</h3><p>${r.text}</p>`).join('')}</div></details>`).join('')}
<p class="mut">In eigenen Worten zusammengefasst aus: ${Object.values(QUELLEN).filter((q) => q.url).map((q) => `<a href="${q.url}" target="_blank" rel="noopener">${q.name}</a>`).join(', ')}. Von den Büchern nur aus den Leseproben.</p></details>`;

function zeigeStart() {
  const n = naechstes();
  $('rstart').innerHTML = `<header><h1>Schafkopfrätsel</h1>
<p>Echte Situationen aus der ersten Runde. Du siehst nur dein Blatt, wie am Stammtisch.</p>
<button id="r-los" class="haupt breit">${merk.ok[merk.letztes] ? 'Weiter' : 'Los geht’s'}: ${titel(n)}</button></header>
${ueben.kasten(lies())}
${KAPITEL.map((k) => `<details class="kapitel"${k.id === n.kapitel ? ' open' : ''}><summary><span><b>${k.name}</b><small>${k.alle.filter((r) => merk.ok[r.id]).length} von ${k.alle.length} gelöst</small></span></summary><p>${k.text}</p>
<div class="nummern">${k.alle.map((r, i) => `<button data-r="${r.id}" class="${merk.ok[r.id] ? 'ok' : ''}" aria-label="${k.name} Nummer ${i + 1}${merk.ok[r.id] ? ', gelöst' : ''}">${i + 1}</button>`).join('')}</div></details>`).join('')}${regelBuch}`;
}

$('raetsel').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const { r, v } = b.dataset;
  if (r) starte(ALLE.find((y) => y.id === r));
  else if (v && x.darf.includes(v)) {
    antwort = v;
    if (x.fehler) werte();
    else if (x.gut.includes(v)) { merk.ok[x.id] = 1; sichere(); }
    zeige();
  } else if (b.id === 'r-fehler' || (b.id === 'r-naechstes' && x?.fehler)) uebe();
  else if (b.id === 'r-weg') { schreibe(entferne(lies(), x.id)); raus(); }
  else if (b.id === 'r-los' || b.id === 'r-naechstes') starte(naechstes());
  else if (b.id === 'r-start' || b.id === 'r-raus') raus();
  else if (b.id === 'r-ab') $('rfenster').close();
  else if (b.id === 'r-frage') erklaere('Weiter');
  else if (b.id === 'r-nochmal') { antwort = null; zeige(); }
});

export function oeffne() { zeige(); }
export function schliesse() { $('rfenster').close(); if (x?.fehler) raus(); }

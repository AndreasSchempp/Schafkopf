// Reiter "Rätsel": Endspiele mit offenen Karten. Du spielst Platz 0, die anderen spielen perfekt (src/loeser.js).
import { RAETSEL } from '../raetsel-daten.js';
import { augen } from '../karten.js';
import { truempfe } from '../regeln.js';
import { amZug, erlaubt, lege, loeser, loesungsweg, zuEnde } from '../loeser.js';
import { karte, kleineKarte } from './kartenbild.js';
import { KOEPFE } from './koepfe.js';
import { SPIELER, kartenName, ordneHand, spielName } from './text.js';
import { tempo } from './tempo.js';

const $ = (i) => document.getElementById(i);
const STUFEN = ['leicht', 'mittel', 'schwer'];
const SPEICHER = 'sk-raetsel';
let merk = { stufe: 'leicht', nr: { leicht: 0, mittel: 0, schwer: 0 }, ok: {} };
try {
  const g = JSON.parse(localStorage.getItem(SPEICHER));
  if (STUFEN.includes(g?.stufe) && STUFEN.every((s) => Number.isInteger(g.nr?.[s])) && g.ok) merk = g;
} catch { /* ohne Speicher von vorn */ }

let r; let l; let lage; let verlauf; let halt; let fehler; let tipps; let hinweis; let loesung; let hilfe;
let uhr = null;
let offen = false;

const liste = () => RAETSEL.filter((x) => x.stufe === merk.stufe);

function starte() {
  clearTimeout(uhr);
  const alle = liste();
  merk.nr[merk.stufe] = ((merk.nr[merk.stufe] % alle.length) + alle.length) % alle.length;
  r = alle[merk.nr[merk.stufe]];
  l = loeser(r);
  hilfe = false;
  vonVorn();
}
function vonVorn() { setze({ ...r, fertig: null }, []); }
function setze(neu, weg) {
  clearTimeout(uhr);
  lage = neu; verlauf = weg; halt = null; fehler = null; tipps = 0; hinweis = ''; loesung = false;
  try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch { /* egal */ }
  weiter();
}

/* ---------- Ablauf ---------- */

function weiter() {
  clearTimeout(uhr);
  if (halt === null && zuEnde(lage) && lage.punkte >= r.ziel && !hilfe) {
    merk.ok[r.id] = 1;
    try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch { /* egal */ }
  }
  zeige();
  if (!offen || loesung) return;
  if (halt) { uhr = setTimeout(() => { halt = null; weiter(); }, tempo().stich); return; }
  if (zuEnde(lage) || amZug(lage) === 0) return;
  uhr = setTimeout(() => { spiele(l.antwort(lage, r.ziel)); }, tempo().bot);
}
function spiele(k) {
  lage = lege(lage, k);
  halt = lage.fertig;
  weiter();
}
function meineKarte(k) {
  const z = l.zuege(lage);
  const w = z.find((x) => x.karte === k).wert;
  if (w < r.ziel && !fehler) fehler = { lage, weg: [...verlauf], karte: k, stich: r.haende[0].length - lage.haende[0].length + 1 };
  verlauf.push(lage);
  hinweis = ''; tipps = 0;
  spiele(k);
}

/* ---------- Texte ---------- */

const wer = (p, du, er) => `${SPIELER[p]} ${p === 0 ? du : er}`;
const allein = () => r.wir.length === 1;

function aufgabe() {
  const wirText = `${allein() ? 'Du hast' : 'Ihr habt'} <b>${lage.punkte}</b> Augen und ${allein() ? 'brauchst' : 'braucht'} <b>${r.ziel}</b>`;
  return `<b>${spielName(r.spiel)}, ${r.spieler === 0 ? 'du spielst' : `${SPIELER[r.spieler]} spielt`}</b><span>${wirText}</span>`;
}

function tipp() {
  const z = l.zuege(lage);
  const gut = z.filter((x) => x.wert >= r.ziel);
  const schlecht = z.filter((x) => x.wert < r.ziel);
  if (!gut.length) return 'Ab hier ist es nicht mehr zu schaffen. Geh einen Zug zurück.';
  if (!schlecht.length) return 'Hier führt jede Karte zum Ziel.';
  const t = (k) => truempfe(r.spiel).includes(k);
  const saetze = [`Nicht ${kartenName(schlecht[0].karte)}: Damit sind höchstens ${schlecht[0].wert} Augen drin.`];
  if (z.some((x) => t(x.karte)) && z.some((x) => !t(x.karte)) && new Set(gut.map((x) => t(x.karte))).size === 1) saetze.push(t(gut[0].karte) ? 'Spiel einen Trumpf.' : 'Spiel eine Farbe, keinen Trumpf.');
  saetze.push(`Spiel ${kartenName(gut[0].karte)}.`);
  return saetze[Math.min(tipps++, saetze.length - 1)];
}

/** Was passiert im Stich, wenn ich diese Karte lege? */
function folge(x, k) {
  let y = lege(x, k);
  while (!y.fertig) y = lege(y, l.antwort(y, r.ziel));
  const g = y.fertig.gewinner;
  return `Stich: ${SPIELER[g]}, ${augen(y.fertig.karten)} Augen`;
}

/* ---------- Anzeige ---------- */

function zeige() {
  const alle = liste();
  const fertig = !halt && zuEnde(lage);
  $('rstufe').innerHTML = STUFEN.map((s) => `<button id="rs-${s}" data-s="${s}" aria-pressed="${s === merk.stufe}">${s[0].toUpperCase() + s.slice(1)} <small>${RAETSEL.filter((x) => x.stufe === s && merk.ok[x.id]).length}/${RAETSEL.filter((x) => x.stufe === s).length}</small></button>`).join('');
  $('rspiel').hidden = loesung;
  $('rloesung').hidden = !loesung;
  if (loesung) { zeigeLoesung(); return; }
  const stich = halt ?? lage.stich;
  const am = halt || fertig ? null : amZug(lage);
  const farbe = (p) => (r.wir.includes(p) ? ' mit' : ' gegen');
  $('rfilz').innerHTML = [0, 1, 2, 3].map((p) => `<div class="platz p${p}${farbe(p)}${am === p ? ' am' : ''}"><span class="kw">${KOEPFE[p]}${r.spieler === p ? '<span class="sp">spielt</span>' : ''}</span><span class="pt"><b>${SPIELER[p]}</b>${p ? `<span class="mini">${ordneHand(lage.haende[p], r.spiel).map((k) => `<span role="img" aria-label="${kartenName(k)}">${kleineKarte(k)}</span>`).join('')}</span>` : ''}</span></div>`).join('')
    + (am === 0 ? '<div class="lage l0 frei" aria-hidden="true">Du bist dran</div>' : '')
    + stich.karten.map((k, i) => {
      const p = (stich.von + i) % 4;
      return `<div class="lage l${p}${farbe(p)}${halt?.gewinner === p ? ' gewinnt' : ''}" role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}</div>`;
    }).join('')
    + `<button id="rzur" class="pfeil" aria-label="Voriges Rätsel">‹</button><button id="rvor" class="pfeil" aria-label="Nächstes Rätsel">›</button><span class="rnr">${merk.nr[merk.stufe] + 1} von ${alle.length}${merk.ok[r.id] ? '<br><b>gelöst</b>' : ''}</span>`;
  $('rfilz').parentElement.classList.toggle('stich', !!halt);
  $('rmeldung').innerHTML = fertig ? ergebnis()
    : halt ? `<b>${wer(halt.gewinner, 'machst', 'macht')} den Stich: ${augen(halt.karten)} Augen</b><span>${allein() ? 'Du hast' : 'Ihr habt'} jetzt ${lage.punkte} von ${r.ziel}</span>`
      : `${aufgabe()}${hinweis ? `<b class="kunde">${hinweis}</b>` : verlauf.length ? '' : '<small>Alle spielen perfekt. Nur eine Karte ist jetzt richtig.</small>'}`;
  const knopf = (id, text, haupt = false, aus = false) => `<button id="r-${id}" class="${haupt ? 'haupt' : ''}"${aus ? ' disabled' : ''}>${text}</button>`;
  $('raktion').innerHTML = !fertig ? knopf('tipp', 'Tipp', false, am !== 0) + knopf('undo', 'Zug zurück', false, !verlauf.length) + knopf('loes', 'Lösung')
    : fehler ? knopf('fehler', 'Zurück zum Fehler', true) + knopf('loes', 'Lösung')
      : knopf('naechstes', 'Nächstes Rätsel', true) + knopf('loes', 'Warum?');
  const darf = am === 0 ? erlaubt(lage) : [];
  $('rhand').innerHTML = ordneHand(lage.haende[0], r.spiel).map((k) => {
    const nein = am === 0 && !darf.includes(k);
    return `<button id="rh-${k}" data-k="${k}" class="${nein ? 'nein' : ''}" aria-label="${kartenName(k)}${nein ? ', nicht erlaubt' : ''}">${karte(k)}</button>`;
  }).join('');
}

function ergebnis() {
  if (lage.punkte >= r.ziel) return `<b class="kunde">Gelöst! ${lage.punkte} Augen, gebraucht: ${r.ziel}</b><span>${hilfe ? 'Mit Blick in die Lösung. Beim nächsten Mal allein!' : 'Sauber gespielt.'}</span>`;
  return `<b>Nur ${lage.punkte} von ${r.ziel} Augen</b><span>Der Fehler war im ${fehler.stich}. Stich: ${kartenName(fehler.karte)}.</span>`;
}

function zeigeLoesung() {
  const x = fehler ? fehler.lage : { ...r };
  const z = l.zuege(x);
  const weg = loesungsweg(x, r.ziel, l);
  let summe = x.punkte;
  $('rloesung').innerHTML = `<h2>${kartenName(z[0].karte)} ist richtig</h2>
<p>${fehler ? `Im ${fehler.stich}. Stich` : 'Im ersten Stich'} hast du ${z.length} Möglichkeiten. So viele Augen ${allein() ? 'schaffst du' : 'schafft ihr'} damit höchstens, gebraucht werden ${r.ziel}:</p>
<div class="wahl">${z.map((m) => `<div class="${m.wert >= r.ziel ? 'gut' : ''}"><span class="mk">${kleineKarte(m.karte)}</span><span>${kartenName(m.karte)}<small>${folge(x, m.karte)}</small></span><strong>${m.wert}<small>${m.wert >= r.ziel ? 'reicht' : 'zu wenig'}</small></strong></div>`).join('')}</div>
<h2>So geht es zum Ziel</h2>
<div class="stiche">${weg.stiche.map((s) => {
    if (r.wir.includes(s.gewinner)) summe += augen(s.karten);
    return `<div>${s.karten.map((k, i) => `<span class="${(s.von + i) % 4 === s.gewinner ? 'g' : ''}">${karte(k)}</span>`).join('')}<span>${wer(s.von, 'spielst', 'spielt')} aus, Stich: ${SPIELER[s.gewinner]}<br><b>${summe} Augen</b></span></div>`;
  }).join('')}</div>
<div class="akt"><button id="r-probier" class="haupt">Selbst spielen</button><button id="r-naechstes">Nächstes Rätsel</button></div>`;
}

/* ---------- Eingaben ---------- */

const gehe = (n) => { merk.nr[merk.stufe] += n; starte(); scrollTo(0, 0); };

$('rstufe').onclick = (ev) => {
  const s = ev.target.closest('[data-s]')?.dataset.s;
  if (s) { merk.stufe = s; starte(); }
};
$('rfilz').onclick = (ev) => {
  const id = ev.target.closest('button')?.id;
  if (id === 'rzur') gehe(-1);
  else if (id === 'rvor') gehe(1);
  else if (halt) { halt = null; weiter(); }
};
$('rhand').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (k && !halt && !zuEnde(lage) && amZug(lage) === 0 && erlaubt(lage).includes(k)) meineKarte(k);
};
$('raetsel').addEventListener('click', (ev) => {
  const id = ev.target.closest('button')?.id;
  if (id === 'r-tipp') { hinweis = tipp(); zeige(); }
  else if (id === 'r-undo') { const v = verlauf.pop(); const f = fehler; setze(v, verlauf); if (f && f.weg.length < verlauf.length) fehler = f; }
  else if (id === 'r-fehler') setze(fehler.lage, fehler.weg);
  else if (id === 'r-loes') { loesung = true; if (!(zuEnde(lage) && !fehler)) hilfe = true; weiter(); scrollTo(0, 0); }
  else if (id === 'r-probier') { if (fehler) setze(fehler.lage, fehler.weg); else vonVorn(); scrollTo(0, 0); }
  else if (id === 'r-naechstes') gehe(1);
});

export function oeffne() { offen = true; if (r) weiter(); else starte(); }
export function schliesse() { offen = false; clearTimeout(uhr); }

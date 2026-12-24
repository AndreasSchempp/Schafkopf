// Reiter "Rätsel": Übersicht, vor jedem Rätsel ein Fenster mit Lage und Aufgabe, dann eine von zwei Arten:
// verdeckt = eine Karte wählen (gezeichnet in verdeckt.js), offen = zu Ende spielen gegen perfekte Gegner (src/loeser.js).
import { RAETSEL } from '../raetsel-daten.js';
import { VERDECKT } from '../raetsel-verdeckt.js';
import { augen } from '../karten.js';
import { truempfe } from '../regeln.js';
import { amZug, erlaubt, lege, loeser, loesungsweg, zuEnde } from '../loeser.js';
import { aufgabeText } from './aufgabe.js';
import * as zu from './verdeckt.js';
import { karte, kleineKarte } from './kartenbild.js';
import { SPIELER, kartenName, ordneHand, spielName } from './text.js';
import { tempo } from './tempo.js';

const $ = (i) => document.getElementById(i);
const teil = (stufe, liste) => ({ name: { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }[stufe], alle: liste });
const nach = (liste, passt) => ['leicht', 'mittel', 'schwer'].map((s) => teil(s, liste.filter((x) => passt(x, s)))).filter((t) => t.alle.length);
const KAPITEL = [
  { id: 'verdeckt', name: 'Welche Karte?', text: 'Wie am Stammtisch: Du siehst nur dein Blatt und legst eine Karte.', teile: nach(VERDECKT, (x, s) => x.stufe === s) },
  { id: 'endspiel', name: 'Endspiele', text: 'Zum Knobeln: Alle Karten liegen offen, noch drei bis fünf Stiche.', teile: nach(RAETSEL, (x, s) => x.stufe === 'endspiel' && x.id.startsWith(s)) },
  { id: 'ganz', name: 'Ganze Spiele', text: 'Zum Knobeln: Alle Karten liegen offen, du spielst alle acht Stiche.', teile: nach(RAETSEL, (x, s) => x.stufe === s) },
];
const ALLE = KAPITEL.flatMap((k) => k.teile.flatMap((t) => t.alle));
const SPEICHER = 'sk-raetsel';
let merk = { ok: {}, letztes: '' };
try {
  const g = JSON.parse(localStorage.getItem(SPEICHER));
  if (g?.ok && typeof g.ok === 'object') merk = { ok: g.ok, letztes: String(g.letztes ?? '') };
} catch { /* ohne Speicher von vorn */ }
const sichere = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch { /* gilt dann nur bis zum Schließen */ } };

let r = null; let l; let lage; let verlauf; let halt; let fehler; let tipps; let hinweis; let loesung; let hilfe;
let rechnet = false;     // Lösung wird gerade ausgerechnet
let pruefung = null;     // steht noch aus: War meine letzte Karte ein Fehler?
let uhr = null;
let offen = false;
let v = null;            // verdecktes Rätsel: die Lage aus zu.stelle()
let gelegt = null;       // verdeckt: meine Antwort

/** "Endspiele, leicht 3" */
function titel(x) {
  for (const k of KAPITEL) for (const t of k.teile) if (t.alle.includes(x)) return `${k.name.replace('?', '')}, ${t.name.toLowerCase()} ${t.alle.indexOf(x) + 1}`;
  return '';
}

function starte(neu) {
  clearTimeout(uhr);
  r = neu;
  v = r.zuege ? zu.stelle(r) : null;
  gelegt = null;
  merk.letztes = r.id;
  hilfe = false;
  sichere();
  if (v) zeige(); else { l = loeser(r); vonVorn(); }
  scrollTo(0, 0);
  erklaere(true);
}

/** Das Fenster vor jedem Rätsel; über den Knopf "Aufgabe" jederzeit wieder da. */
function erklaere(anfang = false) {
  const x = v ?? r;
  const t = aufgabeText(x);
  const stiche = v?.stiche ?? [];
  $('rfenster').innerHTML = `<p class="nr">${titel(r)}</p><h2>${zu.ueberschrift(x)}</h2>
<h3>Die Lage</h3><ul>${t.lage.map((s) => `<li>${s}</li>`).join('')}</ul>
${stiche.length ? `<details><summary>${stiche.length === 1 ? 'Der erste Stich' : `Die ersten ${stiche.length} Stiche`}</summary><div class="stiche">${stiche.map((s) => `<div>${s.karten.map((k, i) => `<span class="${(s.von + i) % 4 === s.gewinner ? 'g' : ''}">${karte(k)}</span>`).join('')}<span>${wer(s.von, 'spielst', 'spielt')} aus, Stich: ${SPIELER[s.gewinner]}</span></div>`).join('')}</div></details>` : ''}
<div class="tafel"><h3>Deine Aufgabe</h3><p>${t.aufgabe}</p></div>
<p class="so">${t.so}</p><button id="r-ab" class="haupt breit">${anfang ? 'Los geht’s' : 'Weiter'}</button>`;
  if (!$('rfenster').open) $('rfenster').showModal();
  $('rfenster').scrollTop = 0;
}
function vonVorn() { setze({ ...r, fertig: null }, []); }
function setze(neu, weg) {
  clearTimeout(uhr);
  lage = neu; verlauf = weg; halt = null; fehler = null; tipps = 0; hinweis = ''; loesung = false; rechnet = false; pruefung = null;
  weiter();
}
/** Das nächste ungelöste Rätsel nach dem zuletzt gespielten, sonst einfach das nächste. */
function naechstes() {
  const i = ALLE.findIndex((x) => x.id === merk.letztes);
  const reihe = [...ALLE.slice(i + 1), ...ALLE.slice(0, i + 1)];
  return reihe.find((x) => !merk.ok[x.id]) ?? reihe[0];
}
/** Erst zeichnen, dann rechnen: So reagiert die Seite sofort, auch wenn die Rechnung etwas dauert. */
const gleich = (f) => { clearTimeout(uhr); uhr = setTimeout(f, 40); };

/* ---------- Ablauf ---------- */

function weiter() {
  clearTimeout(uhr);
  pruefung?.();
  pruefung = null;
  if (halt === null && zuEnde(lage) && lage.punkte >= r.ziel && !hilfe) {
    merk.ok[r.id] = 1;
    sichere();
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
  const vorher = lage;
  const weg = [...verlauf];
  verlauf.push(lage);
  hinweis = ''; tipps = 0;
  lage = lege(lage, k);
  halt = lage.fertig;
  const danach = lage;
  pruefung = () => {
    if (!fehler && !l.schafft(danach, r.ziel)) fehler = { lage: vorher, weg, karte: k, stich: r.haende[0].length - vorher.haende[0].length + 1 };
  };
  zeige();
  gleich(weiter);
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
  $('rstart').hidden = !!r;
  const blatt = !!r && (v ? !!gelegt : loesung);
  $('rspiel').hidden = !r || !!v || blatt;
  $('vspiel').hidden = !v || blatt;
  $('raetsel').classList.toggle('stube', !!v && !blatt);
  $('rloesung').hidden = !blatt;
  if (!blatt) $('rloesung').innerHTML = '';
  if (!r) { zeigeStart(); return; }
  if (v) { zeigeVerdeckt(); return; }
  if (loesung) { zeigeLoesung(); return; }
  const fertig = !halt && zuEnde(lage);
  const stich = halt ?? lage.stich;
  const am = halt || fertig ? null : amZug(lage);
  $('rnr').textContent = `${titel(r)}${merk.ok[r.id] ? ' ✓' : ''}`;
  $('rhaende').innerHTML = [1, 2, 3].map((p) => `<div class="${r.wir.includes(p) ? 'mit' : 'gegen'}"><b><u>${SPIELER[p]}</u><small>${r.spieler === p ? 'spielt' : r.wir.includes(p) ? 'mit dir' : ''}</small></b><div class="mini">${ordneHand(lage.haende[p], r.spiel).map((k) => `<span role="img" aria-label="${kartenName(k)}">${kleineKarte(k)}</span>`).join('')}</div></div>`).join('');
  $('rstich').innerHTML = [0, 1, 2, 3].map((i) => {
    const p = (stich.von + i) % 4;
    const k = stich.karten[i];
    return `<div class="${halt?.gewinner === p ? 'gewinnt' : ''}">${k ? `<span role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}</span>` : '<div class="leer"></div>'}${fertig ? '' : SPIELER[p]}</div>`;
  }).join('');
  $('rstich').style.visibility = $('rhaende').style.visibility = fertig ? 'hidden' : '';
  $('rmeldung').innerHTML = fertig ? ergebnis()
    : halt ? `<b>${wer(halt.gewinner, 'machst', 'macht')} den Stich: ${augen(halt.karten)} Augen</b><span>${allein() ? 'Du hast' : 'Ihr habt'} jetzt ${lage.punkte} von ${r.ziel}</span>`
      : hinweis ? `<b class="kunde">${hinweis}</b>` : aufgabe();
  const knopf = (id, text, haupt = false, aus = false) => `<button id="r-${id}" class="${haupt ? 'haupt' : ''}"${aus ? ' disabled' : ''}>${text}</button>`;
  $('raktion').innerHTML = !fertig ? knopf('tipp', 'Tipp', false, am !== 0) + knopf('undo', 'Zug zurück', false, !verlauf.length) + knopf('loes', 'Lösung')
    : fehler ? knopf('fehler', 'Zurück zum Fehler', true) + knopf('loes', 'Lösung')
      : knopf('naechstes', 'Nächstes Rätsel', true) + knopf('loes', 'Warum?');
  const darf = am === 0 ? erlaubt(lage) : [];
  $('rhand').innerHTML = ordneHand(lage.haende[0], r.spiel).map((k, i, alle) => {
    const nein = am === 0 && !darf.includes(k);
    return `<button id="rh-${k}" data-k="${k}" class="${nein ? 'nein' : ''}" style="--d:${i - (alle.length - 1) / 2}" aria-label="${kartenName(k)}${nein ? ', nicht erlaubt' : ''}">${karte(k)}</button>`;
  }).join('');
}

function zeigeVerdeckt() {
  if (gelegt) { $('rloesung').innerHTML = zu.auswertung(v, gelegt); return; }
  $('vspiel').prepend($('szene'));                 // Es gibt nur eine Wirtsstube; der Spieltisch holt sie sich wieder
  $('vfilz').innerHTML = zu.filz(v);
  $('vmeldung').innerHTML = `<b>${zu.ueberschrift(v)}</b>`;
  $('vhand').innerHTML = zu.hand(v);
}

function zeigeStart() {
  const n = naechstes();
  const jetzt = KAPITEL.find((k) => k.teile.some((t) => t.alle.includes(n)));
  const ok = (l2) => l2.filter((x) => merk.ok[x.id]).length;
  $('rstart').innerHTML = `<header><h1>Schafkopfrätsel</h1>
<button id="r-los" class="haupt breit">${merk.letztes ? 'Weiter' : 'Los geht’s'}: ${titel(n)}</button></header>
${KAPITEL.map((k) => { const alle = k.teile.flatMap((t) => t.alle); return `<details class="kapitel"${k === jetzt ? ' open' : ''}><summary><span><b>${k.name}</b><small>${ok(alle)} von ${alle.length} gelöst</small></span></summary><p>${k.text}</p>
${k.teile.map((t) => `<h3>${t.name}</h3><div class="nummern">${t.alle.map((x, i) => `<button data-r="${x.id}" class="${merk.ok[x.id] ? 'ok' : ''}" aria-label="${k.name} ${t.name} ${i + 1}${merk.ok[x.id] ? ', gelöst' : ''}">${i + 1}</button>`).join('')}</div>`).join('')}</details>`; }).join('')}`;
}

function ergebnis() {
  if (lage.punkte >= r.ziel) return `<b class="kunde">Gelöst! ${lage.punkte} Augen, gebraucht: ${r.ziel}</b><span>${hilfe ? 'Mit Blick in die Lösung. Beim nächsten Mal allein!' : 'Sauber gespielt.'}</span>`;
  return `<b>Nur ${lage.punkte} von ${r.ziel} Augen</b><span>Der Fehler war im ${fehler.stich}. Stich: ${kartenName(fehler.karte)}.</span>`;
}

function zeigeLoesung() {
  if (rechnet) { $('rloesung').innerHTML = '<p>Ich rechne die Lösung aus …</p>'; return; }
  const x = fehler ? fehler.lage : { ...r };
  const z = l.zuege(x);
  const weg = loesungsweg(x, r.ziel, l);
  let summe = x.punkte;
  const gut = z.filter((m) => m.wert >= r.ziel).map((m) => kartenName(m.karte));
  const titel = gut.length === 1 ? `${gut[0]} ist richtig` : gut.length === z.length ? 'Hier geht noch jede Karte' : gut.length === 2 ? `${gut.join(' und ')} sind richtig` : `${gut.length} von ${z.length} Karten sind richtig`;
  $('rloesung').innerHTML = `<h2>${titel}</h2>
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

$('rhand').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (k && !halt && !zuEnde(lage) && amZug(lage) === 0 && erlaubt(lage).includes(k)) meineKarte(k);
};
$('rstich').onclick = () => { if (halt) { halt = null; weiter(); } };
$('raetsel').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  const id = b?.id;
  if (b?.dataset.r) starte(ALLE.find((x) => x.id === b.dataset.r));
  else if (id === 'r-los' || id === 'r-naechstes') starte(naechstes());
  else if (id === 'r-start' || id === 'r-raus' || id === 'r-raus2') { clearTimeout(uhr); r = null; v = null; zeige(); scrollTo(0, 0); }
  else if (id === 'r-ab') $('rfenster').close();
  else if (id === 'r-frage' || id === 'v-frage') erklaere();
  else if (id === 'r-nochmal') { gelegt = null; zeige(); scrollTo(0, 0); }
  else if (b?.dataset.v && v.darf.includes(b.dataset.v)) {
    gelegt = b.dataset.v;
    if (v.gut.includes(gelegt)) { merk.ok[r.id] = 1; sichere(); }
    zeige(); scrollTo(0, 0);
  }
  else if (id === 'r-tipp') { hinweis = 'Moment, ich rechne …'; zeige(); gleich(() => { hinweis = tipp(); zeige(); }); }
  else if (id === 'r-undo') { const v = verlauf.pop(); const f = fehler; setze(v, verlauf); if (f && f.weg.length < verlauf.length) fehler = f; }
  else if (id === 'r-fehler') setze(fehler.lage, fehler.weg);
  else if (id === 'r-loes') {
    pruefung?.(); pruefung = null;
    if (!(zuEnde(lage) && !fehler)) hilfe = true;
    loesung = true; rechnet = true; zeige(); scrollTo(0, 0);
    gleich(() => { rechnet = false; zeige(); });
  } else if (id === 'r-probier') { if (fehler) setze(fehler.lage, fehler.weg); else vonVorn(); scrollTo(0, 0); }
});

export function oeffne() { offen = true; if (r && !v) { if (rechnet) { rechnet = false; } weiter(); } else zeige(); }
export function schliesse() { offen = false; clearTimeout(uhr); $('rfenster').close(); }

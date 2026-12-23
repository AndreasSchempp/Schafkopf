// Reiter "Spielen": du gegen drei Regel-Bots. Zeigt nur an, was partie.stand() hergibt.
import { FARBEN } from '../karten.js';
import { Partie } from '../partie.js';
import { karte } from './kartenbild.js';
import { KOEPFE } from './koepfe.js';
import { naechstesTempo, tempo, tempoName } from './tempo.js';
import { satz, spruch } from './sprueche.js';
import { FN, SPIELER, ergebnisText, kartenName, ordneHand, seiten, sg, spielName, teams } from './text.js';

const $ = (i) => document.getElementById(i);
const RUHE = 6;                                 // so viele Karten lang redet danach niemand
const SPEICHER = 'sk-partie';
const TIPPEN = 'sk-tippen';

let partie = lade();
let offen = false;
let uhr = null;
let sagt = {};          // Sprechblasen: Platz -> Text
let blase = null;       // Stammtisch-Spruch: { platz, text, rest }, bleibt für "rest" weitere Karten stehen
const schon = [];       // zuletzt gesagte Sprüche, damit sich nichts gleich wiederholt
let pause = 0;          // einmalige Lesepause nach einem neuen Spruch
let kunde = null;       // eben klar geworden, wer zusammenspielt: { text, rest }
let ruhe = 0;           // Karten, bis wieder jemand reden darf
let halt = null;        // eben fertiger Stich, der noch kurz liegen bleibt
let gewaehlt = null;    // angetippte Karte (nur bei 2x tippen)
let zweimal = false;    // Karte legen: 1x tippen (Standard) oder 2x tippen
try { zweimal = localStorage.getItem(TIPPEN) === '2'; } catch { /* ohne Speicher gilt der Standard */ }
let ansage = { art: null, tout: false };
let sichtTeil = '';     // im Ergebnis aufgeklappt: '' | 'zettel' | 'stiche'
let neuGefragt = false;

// Als function, nicht const: lade() braucht sie schon beim allerersten Öffnen weiter oben.
function frisch() { return new Partie({ start: Math.floor(Math.random() * 2 ** 32) }); }
function lade() {
  try { return Partie.laden(JSON.parse(localStorage.getItem(SPEICHER))); } catch { return frisch(); }
}
function sichere() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(partie.speichern())); } catch { /* ohne Speicher geht es auch */ }
}

export function oeffne() { offen = true; weiter(); }
export function schliesse() { offen = false; clearTimeout(uhr); }

/* ---------- Ablauf ---------- */

function weiter() {
  clearTimeout(uhr);
  zeige();
  if (!offen) return;
  const extra = pause;
  pause = 0;
  if (halt) { uhr = setTimeout(() => { halt = null; weiter(); }, tempo().stich + extra); return; }
  if (partie.fertig || partie.dran) return;
  uhr = setTimeout(() => {
    const davor = partie.stand().sicht;
    const vorher = davor.stiche.length;
    const e = partie.schritt();
    if (e) melde(e);
    merkeStich(vorher);
    if (e?.aktion.art === 'karte') rede();
    merkeTeams(davor);
    weiter();
  }, tempo().bot + extra);
}

function merkeStich(vorher) {
  const { stiche } = partie.stand().sicht;
  if (stiche.length > vorher) halt = stiche.at(-1);
}

/** Vergleicht vorher und nachher: Steht das Spiel jetzt fest oder ist der Partner aufgeflogen? Dann kurz innehalten. */
function merkeTeams(vorher) {
  const { sicht } = partie.stand();
  if (kunde && --kunde.rest <= 0) kunde = null;
  if (!sicht.spiel || sicht.ergebnis) return;
  if (!vorher.spiel) { pause = tempo().lesen; return; }
  const jetzt = seiten(sicht);
  if (!seiten(vorher).includes(null) || jetzt.includes(null)) return;
  const partner = [0, 1, 2, 3].find((p) => p !== sicht.spieler && jetzt[p] === jetzt[sicht.spieler]);
  const [a, b] = [sicht.spieler, partner].sort();
  kunde = { text: a === 0 ? `Aufgedeckt: Du und ${SPIELER[b]} gehört zusammen!` : `Aufgedeckt: ${SPIELER[a]} und ${SPIELER[b]} gehören zusammen!`, rest: 3 };
  pause = tempo().lesen;
}

/** Nach jeder Karte: alten Spruch ablaufen lassen, vielleicht fällt jemandem ein neuer ein. */
function rede() {
  if (blase && --blase.rest <= 0) blase = null;
  const { sicht } = partie.stand();
  if (--ruhe > 0 && !sicht.ergebnis) return;
  const neu = spruch(sicht, { schon });
  if (neu) { blase = { ...neu, rest: 4 }; pause = tempo().lesen; ruhe = RUHE; }
}

function melde({ platz, aktion }) {
  const { sicht } = partie.stand();
  if (aktion.art === 'karte') { sagt = {}; return; }
  if (sicht.phase === 'ansage' && aktion.art !== 'spiel' && !sicht.ansagen.length) sagt = {};   // Klopfrunde vorbei
  const bunt = (art, schlicht) => (platz === 0 ? schlicht : satz(art, { schon }));
  sagt[platz] = { weiter: () => bunt('weiter', 'Weiter'), klopfen: () => bunt('klopfen', 'Ich klopfe!'), stoss: () => 'Stoß!', retour: () => 'Retour!', spiel: () => '' }[aktion.art]()
    || `${spielName(aktion.spiel)}!`;
}

function handle(aktion) {
  const davor = partie.stand().sicht;
  const vorher = davor.stiche.length;
  gewaehlt = null;
  ansage = { art: null, tout: false };
  partie.zug(aktion).forEach(melde);
  const stossVonBot = Object.values(sagt).some((t) => t === 'Stoß!' || t === 'Retour!');
  if (aktion.art !== 'karte' || !stossVonBot) melde({ platz: 0, aktion });
  merkeStich(vorher);
  if (aktion.art === 'karte') rede();
  merkeTeams(davor);
  sichere();
  weiter();
}

/* ---------- Anzeige ---------- */

function zeige() {
  const s = partie.stand();
  const fertig = s.fertig && !halt;
  zeigeFilz(s);
  $('tuch').hidden = fertig;
  $('fertig').hidden = !fertig;
  $('faecher').hidden = fertig;
  $('wie').hidden = fertig || ['klopfen', 'ansage'].includes(s.sicht.phase);
  $('tippen').innerHTML = `Legen: <b>${zweimal ? '2x' : '1x'} tippen</b>`;
  $('tempo').innerHTML = `Tempo: <b>${tempoName()}</b>`;
  $('aktion').innerHTML = s.dran && !halt ? aktionen(s) : '';
  if (fertig) { zeigeErgebnis(s); return; }
  $('meldung').innerHTML = meldung(s);
  zeigeHand(s);
}

function zeigeFilz(s) {
  const { sicht } = s;
  const stich = halt ?? sicht.stich ?? { von: 0, karten: [] };
  const voll = stich.karten.length === 4;
  const am = halt || s.fertig ? null : s.dran ? 0 : sicht.phase === 'karte' ? (stich.von + stich.karten.length) % 4 : null;
  const team = seiten(sicht);
  const farbe = (p) => (!sicht.spiel || sicht.spiel.art === 'ramsch' ? '' : { true: ' mit', false: ' gegen', null: ' offen' }[team[p]]);
  const frei = s.dran && !halt && !!sicht.spiel;      // Platzhalter für meine Karte
  const saldo = halt && s.fertig ? s.saldo.map((x, i) => x - sicht.ergebnis.betraege[i]) : s.saldo;
  $('filz').parentElement.classList.toggle('stich', !!halt);
  $('filz').className = ['klopfen', 'ansage'].includes(sicht.phase) ? 'filz flach' : 'filz';
  $('filz').innerHTML = SPIELER.map((n, p) => {
    const rolle = sicht.spiel ? (p === 0 || sicht.spiel.art === 'ramsch' ? '' : { true: 'mit dir', false: 'gegen dich', null: 'noch offen' }[team[p]])
      : sicht.klopfer === p ? 'klopft' : p === s.geber ? 'Geber' : p === sicht.vorhand ? 'Vorhand' : '';
    const st = sicht.stiche.filter((x) => x.gewinner === p).length;
    return `<div class="platz p${p}${farbe(p)}${am === p ? ' am' : ''}"><span class="kw">${KOEPFE[p]}${sicht.spieler === p ? '<span class="sp">spielt</span>' : ''}${st ? `<span class="st" role="img" aria-label="${st} ${st === 1 ? 'Stich' : 'Stiche'}">${st}</span>` : ''}</span><span class="pt"><b>${n}</b>${sg(saldo[p])} Cent${rolle ? `<small>${rolle}</small>` : ''}</span></div>`;
  }).join('')
    + (frei ? `<div class="lage l0 frei" aria-hidden="true">${gewaehlt ? 'Nochmal tippen' : 'Du bist dran'}</div>` : '')
    + stich.karten.map((k, i) => {
      const p = (stich.von + i) % 4;
      return `<div class="lage l${p}${farbe(p)}${voll && stich.gewinner === p ? ' gewinnt' : ''}" role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}</div>`;
    }).join('')
    + Object.entries(sagt).filter(([p]) => !(frei && p === '0')).map(([p, t]) => `<div class="sagt l${p}" style="z-index:3;--p:${p}">${t}</div>`).join('')
    + (blase && !s.sicht.ergebnis?.neuGeben ? `<div class="spruch s${blase.platz}"><small>${SPIELER[blase.platz]}</small>${blase.text}</div>` : '')
    + `<div id="nr">Spiel ${s.nr}</div>`;
}

function meldung(s) {
  const { sicht } = s;
  const t = teams(sicht);
  const team = t ? `<span class="teams"><span class="wir">${t.wir}</span>gegen<span class="die">${t.die}</span></span>${t.notiz ? `<small>${t.notiz}</small>` : ''}`
    : sicht.spiel ? '<span>Jeder gegen jeden: wenig Augen gewinnen</span>' : '';
  const dran = !s.dran ? '' : gewaehlt ? `Nochmal tippen legt ${kartenName(gewaehlt)}.` : 'Du bist dran.';
  if (kunde) return `<b class="kunde">${kunde.text}</b>${team}<span class="nurvor"> ${dran}</span>`;
  if (halt) return `<b>${SPIELER[halt.gewinner]} ${halt.gewinner === 0 ? 'machst' : 'macht'} den Stich</b>${team}`;
  if (sicht.phase === 'klopfen') return s.dran ? 'Du siehst erst vier Karten. Klopfen verdoppelt, aber dann musst du spielen, wenn alle passen.' : 'Wer klopft?';
  if (sicht.phase === 'ansage') {
    if (!s.dran) return 'Die anderen überlegen …';
    return s.optionen.some((o) => o.art === 'weiter') ? 'Was spielst du?' : 'Du hast geklopft und alle haben gepasst: Du musst spielen.';
  }
  const zusatz = [sicht.klopfer !== null && 'geklopft', sicht.stoss !== null && 'Stoß', sicht.retour !== null && 'Retour'].filter(Boolean);
  return `<b>${spielName(sicht.spiel)}${zusatz.length ? ` (${zusatz.join(', ')})` : ''}</b>${team}<span class="nurvor"> ${dran}</span>`;
}

function zeigeHand(s) {
  $('faecher').innerHTML = ordneHand(s.sicht.hand, s.sicht.spiel).map((k) => {
    const darf = s.karten.includes(k) && !halt;
    const matt = s.dran && !halt && s.karten.length && !darf;
    return `<button id="h-${k}" data-k="${k}" class="${matt ? 'nein' : ''}${gewaehlt === k ? ' hoch' : ''}" aria-label="${kartenName(k)}${matt ? ', nicht erlaubt' : ''}" aria-pressed="${gewaehlt === k}">${karte(k)}</button>`;
  }).join('');
}

const knopf = (id, text, { an = null, haupt = false, aus = false, klasse = '' } = {}) => `<button id="a-${id}" data-a="${id}" class="${haupt ? 'haupt' : ''} ${klasse}"${an === null ? '' : ` aria-pressed="${an}"`}${aus ? ' disabled' : ''}>${text}</button>`;

function aktionen(s) {
  const { phase } = s.sicht;
  if (phase === 'klopfen') return knopf('klopfen', 'Klopfen') + knopf('weiter', 'Weiter', { haupt: true });
  if (phase === 'stoss') {
    return s.optionen.some((o) => o.art === 'retour') ? knopf('retour', 'Retour geben') : knopf('stoss', 'Stoß geben');
  }
  if (phase !== 'ansage') return '';
  const spiele = s.optionen.filter((o) => o.spiel).map((o) => o.spiel);
  const arten = ['sau', 'wenz', 'geier', 'fwenz', 'solo'].filter((a) => spiele.some((x) => x.art === a && x.zusatz !== 'sie'));
  let h = `<div class="zeile">${arten.map((a) => knopf(`art-${a}`, spielName({ art: a }), { an: ansage.art === a })).join('')}${spiele.some((x) => x.zusatz === 'sie') ? knopf('sie', 'Sie', { haupt: true }) : ''}${s.optionen.some((o) => o.art === 'weiter') ? knopf('weiter', 'Weiter', { haupt: !ansage.art }) : ''}</div>`;
  if (ansage.art) {
    const passend = spiele.filter((x) => x.art === ansage.art && x.zusatz !== 'sie');
    const normal = passend.some((x) => !x.zusatz);
    const tout = passend.some((x) => x.zusatz === 'tout');
    if (!normal) ansage.tout = true;
    const jetzt = passend.filter((x) => (x.zusatz === 'tout') === ansage.tout);
    if (tout) h += `<div class="zeile">${knopf('tout', 'Als Tout: alle Stiche, zählt doppelt', { an: ansage.tout, aus: !normal })}</div>`;
    h += `<div class="zeile${jetzt[0].farbe ? ' farben' : ''}">${jetzt[0].farbe
      ? FARBEN.filter((f) => jetzt.some((x) => x.farbe === f)).map((f) => knopf(`farbe-${f}`, `<svg aria-hidden="true"><use href="#z${f}"/></svg>${FN[f]}`, { klasse: 'farbe' })).join('')
      : knopf('ansagen', `${spielName(jetzt[0])} ansagen`, { haupt: true })}</div>`;
  }
  return h;
}

function zeigeErgebnis(s) {
  const t = ergebnisText(s.sicht);
  let h = `<h2>${t.titel}</h2><p>${t.text}</p>${blase ? `<div class="spruch"><small>${SPIELER[blase.platz]}</small>${blase.text}</div>` : ''}<div class="akt"><button id="f-naechstes" class="haupt">Nächstes Spiel</button></div>
<div class="akt" style="margin-block:8px 14px"><button id="f-stiche" aria-pressed="${sichtTeil === 'stiche'}">Alle Stiche</button><button id="f-kreuz">Über Kreuz</button></div>`;
  if (sichtTeil === 'stiche') {
    h += `<div class="stiche">${s.sicht.stiche.map((x) => `<div>${x.karten.map((k, i) => `<span class="${(x.von + i) % 4 === x.gewinner ? 'g' : ''}">${karte(k)}</span>`).join('')}<span>${SPIELER[x.von]} ${x.von === 0 ? 'spielst' : 'spielt'} aus, Stich: ${SPIELER[x.gewinner]}</span></div>`).join('') || '<p>Dieses Spiel wurde nicht ausgespielt.</p>'}</div>`;
  }
  const letzte = s.zettel.slice(-8).reverse();
  h += `<table><thead><tr><th>Spiel</th>${SPIELER.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${letzte.map((z) => `<tr><td>${z.nr}. ${z.art ? spielName({ ...z, farbe: '' }) : 'Neu geben'}</td>${z.betraege.map((b) => `<td>${sg(b)}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr><td>Stand</td>${s.saldo.map((b) => `<td>${sg(b)}</td>`).join('')}</tr></tfoot></table>${s.zettel.length > 8 ? '<p class="mut">Gezeigt sind die letzten acht Spiele.</p>' : ''}
<div class="akt" style="margin-top:14px"><button id="f-neu">${neuGefragt ? 'Wirklich alles auf null?' : 'Neuer Abend'}</button></div>`;
  $('fertig').innerHTML = h;
}

/* ---------- Eingaben ---------- */

$('filz').onclick = () => { if (halt) { halt = null; weiter(); } };       // Stich schneller wegräumen

$('faecher').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (!k || halt || !partie.dran || !partie.stand().karten.includes(k)) return;
  if (!zweimal || gewaehlt === k) { handle({ art: 'karte', karte: k }); return; }
  gewaehlt = k;
  zeige();
  $(`h-${k}`).focus({ preventScroll: true });
};

$('tempo').onclick = () => { naechstesTempo(); zeige(); };

$('tippen').onclick = () => {
  zweimal = !zweimal;
  gewaehlt = null;
  try { localStorage.setItem(TIPPEN, zweimal ? '2' : '1'); } catch { /* gilt dann nur bis zum Schließen */ }
  zeige();
};

$('aktion').onclick = (ev) => {
  const a = ev.target.closest('[data-a]')?.dataset.a;
  if (!a || !partie.dran) return;
  const spiele = partie.stand().optionen.filter((o) => o.spiel).map((o) => o.spiel);
  const suche = (farbe) => spiele.find((x) => x.art === ansage.art && x.farbe === farbe && x.zusatz === (ansage.tout ? 'tout' : ''));
  if (a.startsWith('art-')) { ansage = { art: a.slice(4) === ansage.art ? null : a.slice(4), tout: false }; zeige(); }
  else if (a === 'tout') { ansage.tout = !ansage.tout; zeige(); }
  else if (a === 'sie') handle({ art: 'spiel', spiel: spiele.find((x) => x.zusatz === 'sie') });
  else if (a === 'ansagen') handle({ art: 'spiel', spiel: suche('') });
  else if (a.startsWith('farbe-')) handle({ art: 'spiel', spiel: suche(a.slice(6)) });
  else handle({ art: a });
};

$('fertig').onclick = (ev) => {
  const id = ev.target.closest('button')?.id;
  if (!id) return;
  if (id !== 'f-neu') neuGefragt = false;
  if (id === 'f-stiche') { sichtTeil = sichtTeil === 'stiche' ? '' : 'stiche'; zeige(); return; }
  if (id === 'f-neu' && !neuGefragt) { neuGefragt = true; zeige(); return; }
  if (id === 'f-neu') { partie = frisch(); neuGefragt = false; } else partie.naechstes({ ueberKreuz: id === 'f-kreuz' });
  sagt = {}; blase = null; kunde = null; pause = 0; ruhe = 0; halt = null; gewaehlt = null; sichtTeil = '';
  sichere();
  weiter();
  scrollTo(0, 0);
};

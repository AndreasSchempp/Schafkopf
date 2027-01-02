// Reiter "Spielen": du gegen drei Regel-Bots. Zeigt nur an, was partie.stand() hergibt.
import { FARBEN } from '../karten.js';
import { BOTS, RUNDE, runde } from '../bots/auswahl.js';
import { Partie } from '../partie.js';
import { abgleich, setze } from './abgleich.js';
import { karte } from './kartenbild.js';
import { szene } from './szene.js';
import { lookName, naechsterLook } from './looks.js';
import { bietstand } from '../bieten.js';
import { regelBot } from '../bots/regel.js';
import { starkerBot } from './denken.js';
import { aufnehmen, entferne, lies, schreibe } from './fehler.js';
import { rechneLos } from './rechnung.js';
import { rueckblickHtml } from './rueckblick.js';
import { naechstesTempo, tempo, tempoName } from './tempo.js';
import { satz, spruch } from './sprueche.js';
import { ansageText, einSpiel, FN, SPIELER, empfehlung, endstand, ergebnisText, kartenName, ordneHand, prozent, rechenweg, seiten, sg, spielName, teams } from './text.js';

const $ = (i) => document.getElementById(i);
const RUHE = 6;                                 // so viele Karten lang redet danach niemand
const SPEICHER = 'sk-partie';
const TIPPEN = 'sk-tippen';

const STAERKEN = ['normal', 'verschieden', 'stark'];      // stark: Die Mitspieler denken vor jeder Karte nach
let staerke = 'normal';
try {
  const alt = localStorage.getItem('sk-stark') === '1' ? 'stark' : 'normal';
  const neu = localStorage.getItem('sk-mitspieler') ?? alt;
  if (STAERKEN.includes(neu)) staerke = neu;
} catch { /* dann normal */ }
let wieder = false;     // Es gab schon einen Spielstand
let partie = lade();
let auto = null;        // Bot auf deinem Platz: { id, name, bot } oder null, wenn du selbst spielst
try { nimmBot(localStorage.getItem('sk-bot')); } catch { /* dann spielst du selbst */ }
let offen = false;
let pausiert = false;   // Seite verlassen: Die Bots warten, bis du auf "Weiterspielen" tippst
let uhr = null;
let gang = 0;           // zählt bei jedem Anhalten hoch: Ein Bot, der noch nachdenkt, merkt so, dass er nicht mehr gefragt ist
let sagt = {};          // Sprechblasen: Platz -> Text
let ton = {};           // dazu: 'spielt' (golden), 'passt' (klein und blass) oder '' (Klopfen, Stoß)
let blase = null;       // Stammtisch-Spruch: { platz, text, rest }, bleibt für "rest" weitere Karten stehen
const schon = [];       // zuletzt gesagte Sprüche, damit sich nichts gleich wiederholt
let pause = 0;          // einmalige Lesepause nach einem neuen Spruch
const deckel = ['', '', '', ''];   // Farbe der Bierdeckel beim letzten Zeichnen
let kunde = null;       // eben klar geworden, wer zusammenspielt: { text, rest }
let ruhe = 0;           // Karten, bis wieder jemand reden darf
let halt = null;        // eben fertiger Stich, der noch kurz liegen bleibt
let gewaehlt = null;    // angetippte Karte (nur bei 2x tippen)
let zweimal = false;    // Karte legen: 1x tippen (Standard) oder 2x tippen
let stumm = false;      // Sprüche ausgeschaltet
try { zweimal = localStorage.getItem(TIPPEN) === '2'; stumm = localStorage.getItem('sk-stumm') === '1'; } catch { /* ohne Speicher gilt der Standard */ }
let ansage = { art: null, tout: false, farbe: null };
let sichtTeil = '';     // im Ergebnis aufgeklappt: '' | 'zettel' | 'stiche'
let neuGefragt = false;
const CHECK_RUNDEN = 600;
let rueck = null;       // Rückblick zum fertigen Spiel: { schluessel, stand, offen, halt }
let check = null;       // "Blatt prüfen" beim Ansagen: { stand, halt }
{
  pausiert = wieder;
  // Wieder geöffnet mitten in der Ansage: Die Sprechblasen sagen, was schon gefallen ist
  const { sicht } = partie.stand();
  if (sicht.phase === 'ansage') sicht.ansagen.forEach((a, i) => {
    sagt[a.platz] = ansageText(a, sicht.ansagen.slice(0, i));
    ton[a.platz] = a.art === 'weiter' ? 'passt' : 'spielt';
  });
}

// Als function, nicht const: lade() braucht sie schon beim allerersten Öffnen weiter oben.
function mitspieler() { return staerke === 'verschieden' ? runde() : [1, 2, 3].map(() => (staerke === 'stark' ? starkerBot() : regelBot())); }
function frisch() { return new Partie({ start: Math.floor(Math.random() * 2 ** 32), bots: mitspieler() }); }
function lade() {
  try { const p = Partie.laden(JSON.parse(localStorage.getItem(SPEICHER)), { bots: mitspieler() }); wieder = true; return p; } catch { return frisch(); }
}
function sichere() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(partie.speichern())); } catch { /* ohne Speicher geht es auch */ }
}

function nimmBot(id) {
  const b = BOTS.find((x) => x.id === id);
  auto = b ? { ...b, bot: b.bau() } : null;
}
/** Bot übernehmen lassen (id) oder selbst weiterspielen (null). */
function setzeBot(id) {
  nimmBot(id);
  pausiert = false;
  try { if (id) localStorage.setItem('sk-bot', id); else localStorage.removeItem('sk-bot'); } catch { /* gilt dann nur bis zum Schließen */ }
  checkZu();
  gewaehlt = null;
  ansage = { art: null, tout: false, farbe: null };
}
/** Spielt ein Bot für dich, gibt es für dich nichts zu tun. */
function stand() {
  const s = partie.stand();
  return auto ? { ...s, dran: false, karten: [], optionen: [] } : s;
}

export function oeffne() { offen = true; sichere(); $('raum').prepend($('szene')); weiter(); }
export function schliesse() { offen = false; pausiert = true; halteAn(); checkZu(); }
document.addEventListener('visibilitychange', () => {
  if (!offen) return;
  if (document.hidden) { pausiert = true; halteAn(); } else weiter();
});

/* ---------- Ablauf ---------- */

function halteAn() { clearTimeout(uhr); gang++; }

function weiter() {
  halteAn();
  delete $('raum').dataset.weg;
  if (partie.fertig || (partie.dran && !auto)) pausiert = false;      // Du bist selbst dran: kein Knopf nötig
  zeige();
  if (!offen || pausiert) return;
  const extra = pause;
  pause = 0;
  if (halt) partie.denke();                                 // schon überlegen, während der Stich noch liegt
  if (halt) { uhr = setTimeout(raeumeStich, tempo().stich + extra); return; }
  if (partie.fertig || (partie.dran && !auto)) return;
  const meiner = gang;
  const gedanke = partie.dran ? null : partie.denke();      // überlegt, während die letzte Karte noch wirkt
  uhr = setTimeout(async () => {
    if (partie.dran) { handle(); return; }
    if (gedanke) { await gedanke; if (gang !== meiner) return; }
    const davor = partie.stand().sicht;
    const vorher = davor.stiche.length;
    const e = partie.schritt();
    sichere();                                     // nach jedem Zug: Schließen und Öffnen ändert nichts am Tisch
    if (e) melde(e);
    merkeStich(vorher);
    if (e?.aktion.art === 'karte') rede();
    merkeTeams(davor);
    weiter();
  }, (partie.stand().sicht.phase === 'klopfen' ? Math.min(250, tempo().bot) : tempo().bot) + extra);      // Schweigen braucht keine Lesezeit
}

/** Der Stich rutscht zu dem, der ihn bekommt. So sieht man auch ohne Lesen, wer ihn hat. */
function raeumeStich() {
  $('raum').dataset.weg = halt.gewinner;
  uhr = setTimeout(() => { halt = null; weiter(); }, 240);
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
  kunde = { text: a === 0 ? `${SPIELER[b]} spielt mit dir!` : `${SPIELER[a]} und ${SPIELER[b]} spielen zusammen!`, rest: 3 };
  pause = tempo().lesen;
}

/** Nach jeder Karte: alten Spruch ablaufen lassen, vielleicht fällt jemandem ein neuer ein. */
function rede() {
  if (blase && --blase.rest <= 0) blase = null;
  const { sicht } = partie.stand();
  if (stumm || (--ruhe > 0 && !sicht.ergebnis)) return;
  const neu = spruch(sicht, { schon });
  if (neu) { blase = { ...neu, rest: 4 }; pause = tempo().lesen; ruhe = RUHE; }
}

function melde({ platz, aktion }) {
  const { sicht } = partie.stand();
  if (aktion.art === 'karte') { sagt = {}; return; }
  const klopfrunde = sicht.phase === 'klopfen' || (sicht.phase === 'ansage' && !sicht.ansagen.length);
  // Wer nicht klopft, schweigt: "Weiter" klänge sonst, als hätte er schon beim Ansagen gepasst
  if (klopfrunde) sagt = {};
  if (klopfrunde && aktion.art === 'weiter') return;
  const bunt = (art, schlicht) => (platz === 0 ? schlicht : satz(art, { schon }));
  ton[platz] = { weiter: 'passt', klopfen: '', stoss: '', retour: '' }[aktion.art] ?? 'spielt';
  sagt[platz] = { weiter: () => bunt('weiter', 'Weiter'), klopfen: () => bunt('klopfen', 'Ich klopfe!'), stoss: () => 'Stoß!', retour: () => 'Retour!' }[aktion.art]?.()
    ?? ansageText(aktion, sicht.ansagen.slice(0, -1));
}

/** Deine Aktion. Ohne Angabe entscheidet der Bot auf deinem Platz. */
function handle(meine) {
  const davor = partie.stand().sicht;
  const vorher = davor.stiche.length;
  gewaehlt = null;
  checkZu();
  ansage = { art: null, tout: false, farbe: null };
  const { aktion, ereignisse } = meine ? { aktion: meine, ereignisse: partie.zug(meine) } : partie.botZug(auto.bot);
  ereignisse.forEach(melde);
  const stossVonBot = Object.values(sagt).some((t) => t === 'Stoß!' || t === 'Retour!');
  if (aktion.art !== 'karte' || !stossVonBot) melde({ platz: 0, aktion });
  merkeStich(vorher);
  if (aktion.art === 'karte') rede();
  merkeTeams(davor);
  sichere();
  weiter();
}

/** Letzten eigenen Zug zurücknehmen: Der Tisch steht wieder so da wie vor deiner Entscheidung. */
function zurueck() {
  if (!partie.kannZurueck) return;
  halteAn();
  setzeBot(null);                                // Wer zurückgeht, will selbst entscheiden
  aufraeumen();
  partie.zurueck((e) => { if (e.aktion.art !== 'karte' || Object.keys(sagt).length) melde(e); });
  sichere();
  weiter();
  scrollTo(0, 0);
}
function aufraeumen() {
  checkZu();
  rueckZu();
  sagt = {}; blase = null; kunde = null; pause = 0; ruhe = 0; halt = null; gewaehlt = null; sichtTeil = ''; neuGefragt = false;
  ansage = { art: null, tout: false, farbe: null };
}

/* ---------- Blatt prüfen beim Ansagen ---------- */

/** Rechnet nur mit deiner eigenen Sicht: dein Blatt, dein Platz und was schon angesagt wurde. */
function checkAuf() {
  checkZu();
  const { platz, hand, vorhand, klopfer, ansagen, regeln } = partie.stand().sicht;
  check = { stand: null, halt: null };
  const meiner = check;
  check.halt = rechneLos({ sicht: { platz, hand, vorhand, klopfer, ansagen, regeln, stile: partie.stile }, runden: CHECK_RUNDEN }, (stand) => {
    if (check !== meiner) return;
    check.stand = stand;
    if (stand.fertig) check.halt();
    zeigeCheck();
  });
  zeige();
}
function checkZu() { check?.halt?.(); check = null; $('check').hidden = true; }

const kurz = ({ aktion: { spiel } }) => (!spiel ? 'Weiter' : spiel.zusatz === 'sie' ? 'Sie' : spiel.art === 'sau' ? `${FN[spiel.farbe]}-Sau` : spielName(spiel));
const mitSpielName = (z) => `${z.aktion.spiel.art === 'sau' ? 'der' : 'dem'} ${kurz(z)}`;

function zeigeCheck() {
  $('check').hidden = !check;
  if (!check) return;
  const zu = '<button id="checkzu" aria-label="Schließen">✕</button>';
  const st = check.stand;
  if (!st?.fertig) {
    setze($('check'), `${zu}<div class="gross"><b id="checklive">…</b><span id="checktext">Die Bots spielen dein Blatt durch</span></div><progress id="checklauf" max="${CHECK_RUNDEN}" value="0" aria-label="Gespielte Runden"></progress>`);
    $('checklauf').value = st?.n ?? 0;
    const z = st?.n >= 40 && st.zeilen.find((x) => x.aktion.spiel && x.quote !== null);      // Nur die Gewinnwahrscheinlichkeit läuft mit
    if (z) { $('checklive').textContent = prozent(z.quote); $('checktext').textContent = `gewinnst du mit ${mitSpielName(z)}`; }
    return;
  }
  const da = st.zeilen.filter((z) => !z.weg);
  const { top, knapp } = empfehlung(st.zeilen);
  const titel = knapp ? `Fast gleich: ${kurz(top)} oder ${kurz(knapp)}` : !top.aktion.spiel ? 'Sag lieber weiter' : top.aktion.spiel.art === 'sau' ? `Ruf die ${kurz(top)}` : `Spiel ${kurz(top)}`;
  const spiel = da.find((z) => z.aktion.spiel);             // auch bei "weiter" die Zahlen vom besten eigenen Spiel zeigen
  const schlecht = st.zeilen.filter((z) => z.weg).map(kurz);
  const weiter = da.find((z) => !z.aktion.spiel);
  const vergleich = weiter && spiel ? `<p class="klein">Im Schnitt: Weiter ${sg(weiter.cent)} Cent, ${kurz(spiel)} ${sg(spiel.cent)} Cent${knapp ? '. Der Unterschied ist kleiner als das, was der Zufall ausmacht.' : ''}</p>` : '';
  const minus = weiter?.cent < 0 ? '<p class="klein">Auch Weiter kann im Schnitt Geld kosten: Dann spielt meist ein anderer, und du zahlst mit, wenn er gewinnt.</p>' : '';
  setze($('check'), `${zu}<h2>${titel}</h2>${spiel?.ich ? `<div class="gross"><b>${prozent(spiel.quote)}</b><span>${top.aktion.spiel ? 'gewinnst' : 'würdest'} du mit ${mitSpielName(spiel)}${top.aktion.spiel ? '' : ' gewinnen'}</span></div>` : ''}${vergleich}
<details><summary>Mehr Zahlen</summary>${minus}${spiel?.ich ? `<p class="klein">Ans Spiel kommst du damit in ${prozent(spiel.ich)}.</p>` : ''}<table><tbody>${da.map((z) => `<tr class="${z === top ? 'rat' : ''}"><td>${kurz(z)}</td><td>${z.aktion.spiel && z !== spiel && z.quote !== null ? `gewinnt ${prozent(z.quote)}` : ''}</td><td>${sg(z.cent)} Cent</td></tr>`).join('')}</tbody></table>${schlecht.length ? `<p class="klein">Lohnt sich nicht: ${schlecht.join(', ')}</p>` : ''}${st.streng ? '' : '<p class="klein">Nur grob: So eine Ansage kommt selten vor.</p>'}</details>`);
}

/* ---------- Rückblick nach dem Spiel ---------- */

const MERKZETTEL = 'sk-rueckblick';
/** { spiele, hinweise, letztes, anders: [{ schluessel, hinweis }] }. Bleibt nur auf diesem Gerät. */
function merkzettel() {
  const leer = { spiele: 0, hinweise: 0, letztes: '', anders: [] };
  try { const m = { ...leer, ...JSON.parse(localStorage.getItem(MERKZETTEL)) }; return Array.isArray(m.anders) ? m : leer; } catch { return leer; }
}
function merke(m) { try { localStorage.setItem(MERKZETTEL, JSON.stringify(m)); } catch { /* gilt dann nur bis zum Schließen */ } }
function rueckZu() { rueck?.halt?.(); rueck = null; }

/** Startet die Rechnung einmal je Spiel. Ohne eigene Entscheidung (Bot, nicht ausgespielt) gibt es nichts zu sagen. */
function rueckAuf(s) {
  if (rueck || s.wiederholung !== null) return;
  const protokoll = partie.protokoll();
  if (!protokoll?.zuege.some((z) => z.p === 0 && !z.bot && z.darf?.length > 1)) return;
  rueck = { schluessel: `${partie.speichern().start}-${s.nr}`, stand: null, offen: false, halt: null };
  const meiner = rueck;
  rueck.halt = rechneLos({ protokoll }, (stand) => {
    if (rueck !== meiner || rueck.stand?.fertig) return;
    rueck.stand = stand;
    if (!stand.fertig) { zeigeRueck(partie.stand()); return; }
    rueck.halt();
    const m = merkzettel();
    if (stand.geprueft && m.letztes !== rueck.schluessel) merke({ ...m, spiele: m.spiele + 1, hinweise: m.hinweise + (stand.hinweis ? 1 : 0), letztes: rueck.schluessel });
    rueck.protokoll = protokoll;
    if (stand.hinweis && !m.anders.some((x) => x.schluessel === rueck.schluessel)) lerne();
    zeigeRueck(partie.stand());
  });
}
function zeigeRueck(s) {
  const el = $('rueck');
  if (!el) return;
  el.hidden = !rueck && s.wiederholung === null;
  if (el.hidden) return;
  const m = merkzettel();
  setze(el, rueckblickHtml({
    stand: rueck?.stand, offen: rueck?.offen, anders: m.anders.some((x) => x.schluessel === rueck?.schluessel), verloren: s.sicht.ergebnis.betraege[0] < 0,
    zweiter: s.wiederholung, summe: { spiele: m.spiele, hinweise: m.hinweise, anders: m.anders.length },
  }));
}
/** Den Hinweis zum Üben merken (Reiter Rätsel, "Deine Fehler"). */
const lerne = () => schreibe(aufnehmen(lies(), { schluessel: rueck.schluessel, hinweis: rueck.stand.hinweis, protokoll: rueck.protokoll }));
/** "Sehe ich anders" an- und ausschalten. Was du anders siehst, musst du auch nicht üben. */
function widersprich() {
  const m = merkzettel();
  const ohne = m.anders.filter((x) => x.schluessel !== rueck.schluessel);
  if (ohne.length < m.anders.length) lerne(); else schreibe(entferne(lies(), rueck.schluessel));
  merke({ ...m, anders: ohne.length < m.anders.length ? ohne : [...ohne, { schluessel: rueck.schluessel, hinweis: rueck.stand.hinweis }].slice(-60) });
  zeigeRueck(partie.stand());
}
function abHier() {
  const { nr } = rueck.stand.hinweis;
  halteAn();
  setzeBot(null);
  aufraeumen();
  partie.wiederhole(nr, (e) => { if (e.aktion.art !== 'karte' || Object.keys(sagt).length) melde(e); });
  sichere();
  weiter();
  scrollTo(0, 0);
}

/* ---------- Anzeige ---------- */

function zeige() {
  const s = stand();
  const fertig = s.fertig && !halt;
  zeigeFilz(s);
  if (fertig && $('fertig').hidden) scrollTo(0, 0);      // Das Ergebnis immer von oben zeigen
  $('spielen').classList.toggle('ende', fertig);           // Die Stube bleibt stehen, davor liegt der Zettel
  $('fertig').hidden = !fertig;
  if (fertig) $('menue').hidden = true;
  $('zurueck').hidden = !partie.kannZurueck || !!auto;
  $('autopilot').classList.toggle('an', !!auto);
  $('autopilot').lastElementChild.textContent = auto ? 'Selbst weiterspielen' : 'Bot spielen lassen';
  setze($('stand'), SPIELER.map((n, p) => `<span>${n}<b>${sg(s.saldo[p])}</b></span>`).join(''));
  setze($('sprueche'), `Sprüche: <b>${stumm ? 'aus' : 'an'}</b>`);
  setze($('tippen'), `Legen: <b>${zweimal ? '2x' : '1x'} tippen</b>`);
  setze($('look'), `Look: <b>${lookName()}</b>`);
  setze($('staerke'), `Mitspieler: <b>${staerke}</b>${staerke === 'verschieden' ? `<small>${RUNDE.map((b) => `${b.name} ${b.art}`).join(', ')}</small>` : ''}`);
  setze($('tempo'), `Tempo: <b>${tempoName()}</b>`);
  $('raum').classList.toggle('pause', pausiert);           // Der Knopf ersetzt solange die Meldung, die Karten bleiben frei
  $('aktion').dataset.phase = s.sicht.phase;
  setze($('aktion'), pausiert ? knopf('los', 'Weiterspielen', { haupt: true, klasse: 'los' }) : s.dran && !halt ? aktionen(s) : '');
  if (fertig) { zeigeErgebnis(s); return; }
  const mal2 = s.sicht.phase === 'ansage' && s.sicht.klopfer !== null && !pausiert;      // Geklopft: das ×2 steht vom ersten Wort an da
  setze($('meldung'), !mal2 ? meldung(s) : `<span>${meldung(s)} <b class="mal" aria-label="${s.sicht.klopfer === 0 ? 'Du hast' : `${SPIELER[s.sicht.klopfer]} hat`} geklopft, doppelt">×2</b></span>`);
  zeigeCheck();
  zeigeHand(s);
}

function zeigeFilz(s) {
  const { sicht } = s;
  const stich = halt ?? sicht.stich ?? { von: 0, karten: [] };
  const voll = stich.karten.length === 4;
  const am = halt || s.fertig ? null : s.dran ? 0 : sicht.phase === 'karte' ? (stich.von + stich.karten.length) % 4 : null;
  const team = seiten(sicht);
  const farbe = (p) => (!sicht.spiel || sicht.spiel.art === 'ramsch' || team[p] === null ? '' : team[p] ? ' mit' : ' gegen');
  $('raum').classList.toggle('stich', !!halt);
  const teile = [];
  SPIELER.forEach((n, p) => {
    if (p === 0 && !sicht.spiel) return;
    const f = farbe(p);
    const neu = f && deckel[p] === '' ? ' dreh' : '';      // Der Deckel wird umgedreht, sobald klar ist, zu wem jemand gehört
    deckel[p] = f;
    const sagen = f === ' mit' ? (p ? 'spielt mit dir' : '') : f ? 'spielt gegen dich' : '';
    teile.push({ id: `d${p}`, attr: { class: `deckel d${p}${f}${neu}${am === p ? ' am' : ''}` }, innen: `<svg viewBox="0 0 76 40" aria-hidden="true"><ellipse class="kante" cx="38" cy="22" rx="37" ry="17.500"/><ellipse class="pappe" cx="38" cy="19" rx="37" ry="17.500"/><ellipse class="rand" cx="38" cy="19" rx="32.500" ry="14"/></svg><b>${p === 0 && auto ? 'Bot' : n}</b><span class="nurvor">${sagen}</span>${!sicht.spiel && p === s.geber ? '<small>gibt</small>' : ''}${!sicht.spiel && p === sicht.klopfer ? '<small class="klopft">klopft ×2</small>' : ''}` });
  });
  stich.karten.forEach((k, i) => {
    const p = (stich.von + i) % 4;
    teile.push({ id: k, attr: { class: `lage l${p}${voll && stich.gewinner === p ? ' gewinnt' : ''}`, role: 'img', 'aria-label': `${SPIELER[p]}: ${kartenName(k)}` }, innen: karte(k) });
  });
  for (const [p, t] of Object.entries(sagt)) {
    if (p !== '0' && Number(p) !== blase?.platz) teile.push({ id: `b${p}`, attr: { class: `blase b${p} ${ton[p] ?? ''}` }, innen: t });
  }
  if (blase && !sicht.ergebnis?.neuGeben) teile.push({ id: `b${blase.platz}`, attr: { class: `blase b${blase.platz}` }, innen: blase.text });
  abgleich($('filz'), teile);
}

function meldung(s) {
  const { sicht } = s;
  if (pausiert && ['klopfen', 'ansage'].includes(sicht.phase)) return 'Pause';
  const dran = !s.dran ? '' : gewaehlt ? `Nochmal tippen legt ${kartenName(gewaehlt)}.` : 'Du bist dran.';
  if (auto && ['klopfen', 'ansage'].includes(sicht.phase)) return sagt[0] ? `Dein Bot: ${sagt[0]}` : `${auto.name} spielt für dich.`;
  if (sicht.phase === 'klopfen') return s.dran ? 'Klopfen verdoppelt. Passen alle, musst du ran.' : 'Wer klopft?';
  if (sicht.phase === 'ansage') {
    if (partie.kannZurueck && sicht.klopfer === null && !sicht.ansagen.length && !ansage.art) return s.dran ? 'Keiner klopft. Magst du spielen?' : 'Keiner klopft.';
    if (!s.dran) return 'Die anderen überlegen …';
    const b = bietstand(sicht.ansagen, sicht);
    const gegen = SPIELER[b.gegen];
    const genannt = sicht.ansagen.at(-1);
    if (b.schritt === 'frage') return b.gegen === null ? 'Magst du spielen?' : `${gegen} will spielen. Du auch? Ab ${spielName(b.ab)}.`;
    if (b.schritt === 'vorne') return genannt.art === 'hoeher' ? `${gegen} hätte ${einSpiel(genannt.spiel)}. Spielst du selber?` : `${gegen} will auch, ab ${spielName(b.ab)}. Spielst du selber?`;
    if (b.schritt === 'hinten') return b.muss ? `${gegen} spielt noch. Was hast du?` : `${gegen} spielt selber. Hast du mehr?`;
    if (ansage.art) return ansage.art === 'sau' ? 'Welche Sau rufst du?' : ansage.art === 'solo' ? 'Welche Farbe ist Trumpf?' : `${spielName({ art: ansage.art })}?`;
    return b.pflicht ? 'Du hast geklopft: Jetzt musst du spielen.' : 'Du spielst! Was sagst du an?';
  }
  // Wer mit wem spielt, zeigen die Bierdeckel. Für Vorleseprogramme steht es unsichtbar dabei.
  const t = teams(sicht);
  const zusatz = [sicht.klopfer !== null && 'geklopft', sicht.stoss !== null && 'Stoß', sicht.retour !== null && 'Retour'].filter(Boolean);
  const wer = sicht.spieler === null || sicht.spieler === undefined ? '' : `${SPIELER[sicht.spieler]}: `;
  return `<b>${wer}${spielName(sicht.spiel)}${zusatz.length ? ` <span class="mal" aria-label="${zusatz.join(', ')}">×${2 ** zusatz.length}</span>` : ''}</b><span class="nurvor"> ${kunde?.text ?? ''} ${t ? `${t.wir} gegen ${t.die}. ` : ''}${dran}</span>`;
}

function zeigeHand(s) {
  abgleich($('faecher'), ordneHand(s.sicht.hand, s.sicht.spiel).map((k, i, alle) => {
    const darf = s.karten.includes(k) && !halt;
    const matt = s.dran && !halt && s.karten.length && !darf;
    return {
      id: k, tag: 'button', innen: karte(k),
      attr: {
        id: `h-${k}`, 'data-k': k, class: `${matt ? 'nein' : ''}${gewaehlt === k ? ' hoch' : ''}`, style: `--d:${i - (alle.length - 1) / 2}`,
        'aria-label': `${kartenName(k)}${matt ? ', nicht erlaubt' : ''}`, 'aria-pressed': gewaehlt === k,
      },
    };
  }));
}

const knopf = (id, text, { an = null, haupt = false, aus = false, klasse = '' } = {}) => `<button id="a-${id}" data-a="${id}" class="${haupt ? 'haupt' : ''} ${klasse}"${an === null ? '' : ` aria-pressed="${an}"`}${aus ? ' disabled' : ''}>${text}</button>`;

function aktionen(s) {
  const { sicht } = s;
  const { phase } = sicht;
  if (phase === 'klopfen') return `<div class="zeile gleich">${knopf('klopfen', 'Klopfen')}${knopf('weiter', 'Weiter', { haupt: true })}</div>`;
  if (phase === 'stoss') {
    return s.optionen.some((o) => o.art === 'retour') ? knopf('retour', 'Retour geben') : knopf('stoss', 'Stoß geben');
  }
  if (phase !== 'ansage') return '';
  const pruefen = check ? '' : knopf('pruefen', 'Wie gut ist mein Blatt?', { klasse: 'frage' });
  const erst = s.optionen.find((o) => o.art !== 'weiter');
  if (erst?.art !== 'spiel') {
    const passe = s.optionen.some((o) => o.art === 'weiter') ? knopf('weiter', 'Weiter', { haupt: true }) : '';
    const reihe = (l) => (l.length ? `<div class="zeile gleich">${l.join('')}</div>` : '');
    if (erst?.art !== 'hoeher') return reihe([...(erst ? [knopf(erst.art, erst.art === 'selber' ? 'Ich spiele selber' : sicht.ansagen.some((a) => a.art === 'will') ? 'Ich auch' : 'Ich spiele')] : []), passe]) + reihe(pruefen ? [pruefen] : []);
    const nenne = (tout) => s.optionen.filter((o) => o.spiel && (o.spiel.zusatz !== '') === tout).map((o) => knopf(`hoeher-${o.spiel.art}-${o.spiel.zusatz}`, spielName(o.spiel)));
    return reihe(nenne(false)) + reihe(nenne(true)) + reihe([pruefen, passe].filter(Boolean));
  }
  const spiele = s.optionen.filter((o) => o.spiel).map((o) => o.spiel);
  const arten = ['sau', 'wenz', 'geier', 'fwenz', 'solo'].filter((a) => spiele.some((x) => x.art === a && x.zusatz !== 'sie'));
  if (!ansage.art) {
    const sie = spiele.some((x) => x.zusatz === 'sie');
    return `<div class="zeile gleich">${arten.map((a) => knopf(`art-${a}`, spielName({ art: a }))).join('')}${sie ? knopf('sie', 'Sie', { haupt: true }) : ''}</div>${pruefen ? `<div class="zeile gleich">${pruefen}</div>` : ''}`;
  }
  // Zweiter Schritt: nur noch das gewählte Spiel, mit einem Weg zurück
  const passend = spiele.filter((x) => x.art === ansage.art && x.zusatz !== 'sie');
  const normal = passend.some((x) => !x.zusatz);
  const tout = passend.some((x) => x.zusatz === 'tout');
  if (!normal) ansage.tout = true;
  const jetzt = passend.filter((x) => (x.zusatz === 'tout') === ansage.tout);
  // Farbe antippen wählt nur aus. Angesagt wird immer erst mit dem gelben Knopf.
  const farbig = !!jetzt[0].farbe;
  if (farbig && jetzt.length === 1) ansage.farbe = jetzt[0].farbe;
  const wahl = jetzt.find((x) => !farbig || x.farbe === ansage.farbe);
  const fertig = knopf('ansagen', wahl ? (wahl.art === 'sau' ? `${FN[wahl.farbe]}-Sau rufen` : `${spielName(wahl)} ansagen`) : ansage.art === 'sau' ? 'Erst Sau wählen' : 'Erst Farbe wählen', { haupt: true, aus: !wahl, klasse: 'fest' });
  return `${farbig ? `<div class="zeile farben">${FARBEN.filter((f) => jetzt.some((x) => x.farbe === f)).map((f) => knopf(`farbe-${f}`, `<svg aria-hidden="true"><use href="#z${f}"/></svg>${FN[f]}`, { klasse: 'farbe', an: ansage.farbe === f })).join('')}</div>` : ''}<div class="zeile gleich">${knopf('auswahl', '<span aria-label="Zurück zur Auswahl">‹</span>', { klasse: 'eng' })}${fertig}${tout ? knopf('tout', 'Tout ×2', { an: ansage.tout, aus: !normal, klasse: 'eng' }) : ''}</div>`;
}

function zeigeErgebnis(s) {
  const t = ergebnisText(s.sicht);
  const stand = endstand(s.sicht);
  const weg = rechenweg(s.sicht);
  const [a, b] = stand;
  const augen = stand.length === 2
    ? `<div class="waage"><div class="${a.sieg ? 'sieg' : ''}"><span>${a.name}</span><b>${a.augen}</b></div><div class="${b.sieg ? 'sieg' : ''}"><span>${b.name}</span><b>${b.augen}</b></div><i style="--a:${a.augen / 1.2}%"></i></div>`
    : stand.length ? `<div class="endstand">${stand.map((z) => `<div class="${z.wir ? 'wir' : ''}${z.sieg ? ' sieg' : ''}"><span>${z.name}</span><i style="--a:${z.augen / 1.2}%"></i><b>${z.augen}</b></div>`).join('')}</div>` : '';
  let h = `${blase ? `<div class="blase e${blase.platz}">${blase.text}</div>` : ''}<h2 class="${s.sicht.ergebnis.betraege[0] > 0 ? 'plus' : s.sicht.ergebnis.betraege[0] < 0 ? 'minus' : ''}">${t.titel}</h2><p>${t.text}</p>${augen}
${weg.length > 1 ? `<p class="weg">${weg.map((z, i) => `<span>${z.mal ? '×' : i ? '+' : ''} <b>${z.wert}</b> ${z.name}</span>`).join('')}<span>= <b>${Math.abs(s.sicht.ergebnis.betraege[0])} Cent</b></span></p>` : ''}<div id="rueck" class="rueck" aria-live="polite" hidden></div><div class="akt"><button id="f-naechstes" class="haupt">Nächstes Spiel</button></div>
<div class="akt zweite"><button id="f-stiche" aria-pressed="${sichtTeil === 'stiche'}">Alle Karten</button><button id="f-bot">${auto ? 'Selbst spielen' : 'Bot spielen lassen'}</button></div>`;
  if (sichtTeil === 'stiche') {
    h += `<div class="blaetter">${[0, 1, 2, 3].map((i) => `<div><b>${i === 0 ? 'Dein Blatt' : SPIELER[i]}${i === s.sicht.spieler ? ` <small>${i === 0 ? 'du hast gespielt' : 'hat gespielt'}</small>` : ''}</b><p>${ordneHand(s.blaetter[i], s.sicht.spiel).map((k) => `<span>${karte(k)}</span>`).join('')}</p></div>`).join('')}</div>
<b>Die Stiche</b><div class="stiche">${s.sicht.stiche.map((x) => `<div>${x.karten.map((k, i) => `<span class="${(x.von + i) % 4 === x.gewinner ? 'g' : ''}">${karte(k)}</span>`).join('')}<span>${SPIELER[x.von]} ${x.von === 0 ? 'spielst' : 'spielt'} aus, Stich: ${SPIELER[x.gewinner]}</span></div>`).join('') || '<p>Dieses Spiel wurde nicht ausgespielt.</p>'}</div>`;
  }
  const letzte = s.zettel.slice(-8).reverse();
  h += `<table><thead><tr><th>Spiel</th>${SPIELER.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${letzte.map((z) => `<tr><td>${z.nr}. ${z.art ? spielName({ ...z, farbe: '' }) : 'Neu geben'}${z.bot ? ' <small>Bot</small>' : ''}</td>${z.betraege.map((b) => `<td>${sg(b)}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr><td>Stand</td>${s.saldo.map((b) => `<td>${sg(b)}</td>`).join('')}</tr></tfoot></table>${s.zettel.length > 8 ? '<p class="mut">Gezeigt sind die letzten acht Spiele.</p>' : ''}
<div class="akt still">${partie.kannZurueck ? '<button id="f-zurueck">‹ Zug zurück</button>' : ''}<button id="f-neu">${neuGefragt ? 'Wirklich alles auf null?' : 'Neuer Abend'}</button></div>`;
  $('fertig').innerHTML = h;
  rueckAuf(s);
  zeigeRueck(s);
}

/* ---------- Eingaben ---------- */

$('filz').onclick = () => { if (!$('menue').hidden) { menue(false); return; } if (halt) { halt = null; weiter(); } };       // Stich schneller wegräumen

$('faecher').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (!k || halt || auto || !partie.dran || !partie.stand().karten.includes(k)) return;
  if (!zweimal || gewaehlt === k) { handle({ art: 'karte', karte: k }); return; }
  gewaehlt = k;
  zeige();
  $(`h-${k}`).focus({ preventScroll: true });
};

$('szene').innerHTML = szene();
const menue = (auf) => { $('menue').hidden = !auf; $('zahnrad').setAttribute('aria-expanded', auf); };
$('zahnrad').onclick = () => menue($('menue').hidden);
$('menuezu').onclick = () => menue(false);
$('zurueck').onclick = zurueck;
$('check').onclick = (ev) => { if (ev.target.closest('#checkzu')) { checkZu(); zeige(); } };
$('sprueche').onclick = () => {
  stumm = !stumm;
  blase = null;
  try { localStorage.setItem('sk-stumm', stumm ? '1' : '0'); } catch { /* gilt dann nur bis zum Schließen */ }
  zeige();
};
$('look').onclick = () => { naechsterLook(); $('szene').innerHTML = szene(); zeige(); };
$('staerke').onclick = () => {
  staerke = STAERKEN[(STAERKEN.indexOf(staerke) + 1) % 3];
  try { localStorage.setItem('sk-mitspieler', staerke); localStorage.removeItem('sk-stark'); } catch { /* gilt dann nur bis zum Schließen */ }
  partie.setzeBots(mitspieler());
  zeige();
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
  if (a === 'los') { pausiert = false; weiter(); return; }
  if (!a || auto || !partie.dran) return;
  const spiele = partie.stand().optionen.filter((o) => o.spiel).map((o) => o.spiel);
  const suche = (farbe) => spiele.find((x) => x.art === ansage.art && x.farbe === farbe && x.zusatz === (ansage.tout ? 'tout' : ''));
  if (a.startsWith('art-')) { ansage = { art: a.slice(4), tout: false, farbe: null }; zeige(); }
  else if (a.startsWith('hoeher-')) { const [, art, zusatz] = a.split('-'); handle(partie.stand().optionen.find((o) => o.art === 'hoeher' && o.spiel.art === art && o.spiel.zusatz === zusatz)); }
  else if (a === 'pruefen') checkAuf();
  else if (a === 'auswahl') { ansage = { art: null, tout: false, farbe: null }; zeige(); }
  else if (a === 'tout') { ansage.tout = !ansage.tout; zeige(); }
  else if (a === 'sie') handle({ art: 'spiel', spiel: spiele.find((x) => x.zusatz === 'sie') });
  else if (a === 'ansagen') handle({ art: 'spiel', spiel: suche(ansage.farbe ?? '') });
  else if (a.startsWith('farbe-')) { ansage.farbe = a.slice(6); zeige(); }
  else handle({ art: a });
};

$('fertig').onclick = (ev) => {
  const id = ev.target.closest('button')?.id;
  if (!id) return;
  if (id !== 'f-neu') neuGefragt = false;
  if (id === 'f-zurueck') { zurueck(); return; }
  if (id === 'f-rueck') { rueck.offen = true; zeigeRueck(partie.stand()); return; }
  if (id === 'f-anders') { widersprich(); return; }
  if (id === 'f-nochmal') { abHier(); return; }
  if (id === 'f-stiche') { sichtTeil = sichtTeil === 'stiche' ? '' : 'stiche'; zeige(); return; }
  if (id === 'f-neu' && !neuGefragt) { neuGefragt = true; zeige(); return; }
  if (id === 'f-bot') { if (auto) { setzeBot(null); zeige(); } else $('botwahl').showModal(); return; }
  neuesSpiel(id === 'f-neu');
};

function neuesSpiel(neuerAbend = false) {
  if (neuerAbend) partie = frisch(); else partie.naechstes();
  pausiert = false;
  aufraeumen();
  sichere();
  weiter();
  scrollTo(0, 0);
}

/* ---------- Bot auf deinem Platz ---------- */

$('botwahl').innerHTML = `<h2>Bot spielen lassen</h2><p>Er sieht nur deine Karten und spielt auf deine Rechnung, bis du wieder übernimmst.</p>
${BOTS.map((b) => `<button data-b="${b.id}"><b>${b.name}</b><span>${b.text}</span></button>`).join('')}<button class="leise" data-b="">Abbrechen</button>`;
$('autopilot').onclick = () => { menue(false); if (auto) { setzeBot(null); weiter(); } else $('botwahl').showModal(); };
$('botwahl').onclick = (ev) => {
  if (ev.target === $('botwahl')) { $('botwahl').close(); return; }      // daneben getippt
  const id = ev.target.closest('[data-b]')?.dataset.b;
  if (id === undefined) return;
  $('botwahl').close();
  if (!id) return;
  setzeBot(id);
  if (partie.fertig && !halt) neuesSpiel(); else weiter();
};

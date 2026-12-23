// Reiter "Blatt prüfen": acht Karten antippen und sehen, was sich lohnt.
import { DECK, FARBEN, geben, zufall } from '../karten.js';
import { blattPruefer, merkmale, ohneAnsage } from '../auswertung.js';
import { karte, kleineKarte } from './kartenbild.js';
import { fehlerText, fotoLeser } from './foto.js';
import { FN, REIHE, kartenName, ordneHand, sg, spielName } from './text.js';

const $ = (i) => document.getElementById(i);
const RUNDEN = 500;
const SITZ = ['Vorhand', 'Zweiter', 'Dritter', 'Geber'];
let hand = ['EU', 'GU', 'EA', 'EZ', 'GA', 'HA', 'S9', 'S7'];
let sitz = 0;
let lauf = 0;
let unsicher = [];       // vom Foto gelesen, aber nicht ganz sicher
let notiz = '';          // Hinweis nach dem Foto
let lesen = null;        // läuft gerade ein Foto? Dann zum Abbrechen
try {
  const g = JSON.parse(localStorage.getItem('sk-blatt'));
  if (Array.isArray(g?.hand) && g.hand.length <= 8 && new Set(g.hand).size === g.hand.length
    && g.hand.every((k) => DECK.includes(k))) hand = g.hand;
  if ([0, 1, 2, 3].includes(g?.sitz)) sitz = g.sitz;
} catch { /* ohne Speicher geht es auch */ }

function zeige() {
  try { localStorage.setItem('sk-blatt', JSON.stringify({ hand, sitz })); } catch { /* egal */ }
  hand = ordneHand(hand);
  const voll = hand.length === 8;
  $('hand').className = voll ? 'voll' : '';
  $('hand').innerHTML = hand.map((k) => `<button class="k${voll ? '' : ' klein'}${unsicher.includes(k) ? ' unsicher' : ''}" data-k="${k}" aria-label="${kartenName(k)} entfernen">${voll ? karte(k) : kleineKarte(k)}</button>`).join('') + '<i></i>'.repeat(8 - hand.length);
  const rest = voll ? 'Zum Tauschen eine Karte antippen.'
    : hand.length ? `Noch ${8 - hand.length} ${hand.length === 7 ? 'Karte' : 'Karten'} antippen.` : 'Tippe deine acht Karten an.';
  $('hinweis').textContent = lesen ? 'Claude liest dein Foto. Das dauert meist unter einer Minute …' : `${notiz}${notiz ? ' ' : ''}${rest}`;
  $('foto').lastElementChild.textContent = lesen ? 'Abbrechen' : 'Karten fotografieren';
  $('wahl').hidden = voll || !!lesen;
  $('ergebnis').hidden = !voll || !!lesen;
  $('wahl').innerHTML = FARBEN.map((f) => `<p class="name">${FN[f]}</p><div class="reihe">${REIHE.map((w) => {
    const k = f + w;
    return `<button class="k" id="w-${k}" data-k="${k}" aria-pressed="${hand.includes(k)}" aria-label="${kartenName(k)}">${kleineKarte(k)}</button>`;
  }).join('')}</div>`).join('');
  $('sitz').innerHTML = SITZ.map((n, i) => `<button id="s-${i}" data-s="${i}" aria-pressed="${i === sitz}">${n}</button>`).join('');
  lauf++;
  if (voll && !lesen) rechne(lauf);
}

const zahl = (n, ein, viele) => `${n} ${n === 1 ? ein : viele}`;

function rechne(nr) {
  const p = blattPruefer(hand, { sitz, start: 1 });
  const ruf = ohneAnsage(hand);
  let n = 0;
  const schritt = () => {
    if (nr !== lauf) return;                       // inzwischen wurde etwas geändert
    const ende = performance.now() + 30;
    do { p.runde(); n++; } while (n < RUNDEN && performance.now() < ende);
    if (n % 5 === 0 || n >= 30) male(p.ergebnis().filter((x) => x.n > 1), ruf, n, p.sauspiel(), p.rufen(), p.gesamt());
    if (n < RUNDEN) setTimeout(schritt);
  };
  $('urteil').textContent = 'Die Bots spielen …';
  $('warum').textContent = '';
  $('zeilen').innerHTML = '';
  $('bestes').innerHTML = '';
  $('lauf').value = 0;
  setTimeout(schritt, 30);
}

function zaehlung(s) {
  const m = merkmale(hand, s);
  if (s.art === 'solo') return `${zahl(m.x, 'Trumpf', 'Trümpfe')}, davon ${m.y} Ober`;
  return `${m.x} ${s.art === 'wenz' ? 'Unter' : 'Ober'} und ${zahl(m.y, 'Sau', 'Sauen')}`;
}

const prozent = (x) => `${Math.round(100 * x)} %`;
/** Balken und Zahlen: wie oft einfach gewonnen, mit Schneider, schwarz oder verloren. */
function ausgangBild(a) {
  if (!a || a.n < 10) return '';
  const [v0, v1, v2] = a.niederlage;
  const teile = [['schwarz', a.sieg[2], 's2'], ['Schneider', a.sieg[1], 's1'], ['einfach', a.sieg[0], 's0'], ['verloren', v0 + v1 + v2, 'v']];
  const schlimm = [v1 >= 0.005 && `in ${prozent(v1)} mit Schneider`, v2 >= 0.005 && `in ${prozent(v2)} schwarz`].filter(Boolean).join(' und ');
  return `<div class="aus" aria-hidden="true">${teile.map(([, x, c]) => (x > 0 ? `<i class="${c}" style="flex-grow:${x}"></i>` : '')).join('')}</div>
<dl>${teile.map(([name, x, c]) => `<div class="${c}"><dt>${name}</dt><dd>${prozent(x)}</dd></div>`).join('')}</dl>
${schlimm ? `<p class="mut">Du verlierst ${schlimm}.</p>` : ''}`;
}

const VOR = ['', 'Vor dir sitzt einer', 'Vor dir sitzen zwei', 'Vor dir sitzen alle drei anderen'];
const NACH = ['nach dir kommen noch drei', 'nach dir kommen noch zwei', 'nach dir kommt noch einer', ''];
/** Ansagerunde als Balken: Wie oft bekomme ich das Spiel, wie oft war einer vorher dran oder überbietet mich? */
function wegBild(w) {
  const teile = [['du spielst', w.ich, 'w0'], ['vorher belegt', w.vorher, 'w1'], ['überboten', w.nachher, 'w2']];
  const platz = sitz === 0 ? 'Du sagst als Erster an, nach dir kommen noch drei.' : `${VOR[sitz]}${NACH[sitz] ? `, ${NACH[sitz]}` : ', nach dir kommt keiner'}.`;
  return `<h3>So oft kommst du ans Spiel</h3><div class="aus" aria-hidden="true">${teile.map(([, x, c]) => (x > 0 ? `<i class="${c}" style="flex-grow:${x}"></i>` : '')).join('')}</div>
<dl class="drei">${teile.map(([name, x, c]) => `<div class="${c}"><dt>${name}</dt><dd>${prozent(x)}</dd></div>`).join('')}</dl><p class="mut">${platz}</p><h3>Wenn du spielst</h3>`;
}
function wegText(w) {
  const warum = [w.vorher >= 0.005 && `vorher belegt ${prozent(w.vorher)}`, w.nachher >= 0.005 && `überboten ${prozent(w.nachher)}`].filter(Boolean).join(', ');
  return `Ans Spiel kommst du in ${prozent(w.ich)}${warum ? ` (${warum})` : ''}.`;
}
function weiterText(w) {
  const wer = [w.vorher >= 0.005 && `in ${prozent(w.vorher)} einer vor dir`, w.nachher >= 0.005 && `in ${prozent(w.nachher)} einer nach dir`].filter(Boolean).join(', ');
  return `${wer ? `Dann spielt ${wer}. ` : ''}In ${prozent(w.ramsch)} gibt es Ramsch.`;
}

function male(e, ruf, n, sauspiel, rufen, gesamt) {
  $('lauf').value = n;
  if (!e.length) return;                           // noch kein Solospiel ausprobiert
  const sicherName = ruf ? `Sauspiel auf die ${FN[ruf.farbe]}-Sau` : 'Weiter';
  const alleOU = hand.every((k) => 'OU'.includes(k[1]));
  const beste = e.reduce((a, b) => (b.vorteil > a.vorteil ? b : a));
  if (n >= 60) {
    const grenze = 2 * beste.fehler;
    if (alleOU) {
      $('urteil').textContent = 'Du hast einen Sie!';
      $('warum').textContent = 'Alle Ober und Unter: Ansagen, hinlegen, kassieren. Der Sie zählt vierfach.';
    } else if (beste.vorteil > grenze) {
      $('urteil').textContent = `Spiel ${beste.spiel.art === 'solo' ? 'das' : 'den'} ${spielName(beste.spiel)}`;
      $('warum').textContent = `Er bringt im Schnitt ${Math.round(beste.vorteil)} Cent mehr als ${ruf ? 'ein Sauspiel' : 'weiter zu sagen'}.`.replace(/^Er/, beste.spiel.art === 'solo' ? 'Es' : 'Er');
    } else if (beste.vorteil < -grenze) {
      const passen = ruf && rufen && rufen.n >= 60 && rufen.vorteil < -2 * rufen.fehler;    // Rufen ist messbar schlechter
      $('urteil').textContent = ruf && !passen ? `Ruf die ${FN[ruf.farbe]}-Sau` : 'Sag lieber weiter';
      $('warum').textContent = `${passen ? 'Rufen bringt mit diesem Blatt weniger als zuschauen. ' : ''}Vom Alleinspiel lieber die Finger lassen, auch vom ${spielName(beste.spiel)}.`;
    } else {
      $('urteil').textContent = `Knappe Sache: ${spielName(beste.spiel)} oder ${ruf ? 'Sauspiel' : 'weiter'}`;
      $('warum').textContent = 'Der Unterschied ist zu klein für ein klares Urteil. Hier zählt dein Gefühl für die Mitspieler.';
    }
  }
  // Den Sie sagt der Bot immer an, darum steckt sein Gewinn hier in "ohne".
  const zeilen = alleOU ? [{ name: 'Sie', cent: gesamt.ohne, text: 'Unverlierbar, wird nicht ausgespielt.', a: null }] : [
    ...e.map((x) => ({ name: spielName(x.spiel), cent: x.cent, weg: x.weg, text: `Gewinnt ${prozent(x.quote)}. ${zaehlung(x.spiel)}.`, a: x.ausgang })),
    ...(ruf && rufen ? [
      { name: sicherName, cent: rufen.cent, a: sauspiel, weg: rufen.weg, text: `Gewinnt ${prozent(rufen.quote)}.${rufen.fremd.anteil >= 0.005 ? ` Spielt ein anderer, bringt dir die Runde im Schnitt ${sg(rufen.fremd.cent)} Cent.` : ''}${n >= RUNDEN && rufen.n < 150 ? ` Nur ${rufen.n} der ${RUNDEN} Runden zählen hier, die Zahlen sind also grob.` : ''}` },
      { name: 'Weiter', cent: rufen.ohne, a: null, text: 'Dann ruft meist ein anderer, oder es gibt Ramsch.' },
    ] : [{ name: sicherName, cent: gesamt.ohne, a: null, text: ruf ? 'Bisher war jedes Mal ein anderer schneller oder höher.' : weiterText(gesamt.weg) }]),
  ].sort((a, b) => b.cent - a.cent);
  const zeile = (z, i) => `<div class="z"><div class="zk"><b>${z.name}</b><strong class="${z.cent < 0 ? 'minus' : 'plus'}">${sg(z.cent)} Cent</strong></div>
${z.weg && i === 0 ? wegBild(z.weg) : ''}<p>${z.text}${z.weg && i !== 0 ? ` ${wegText(z.weg)}` : ''}</p>${ausgangBild(z.a)}</div>`;
  $('bestes').innerHTML = zeile(zeilen[0], 0);
  $('zeilen').innerHTML = `${zeilen.length > 1 ? '<h2>Zum Vergleich</h2>' : ''}${zeilen.slice(1).map((z) => zeile(z, 1)).join('')}<p class="mut">${n < RUNDEN ? `${n} von ${RUNDEN} Runden gespielt` : `${RUNDEN} Runden gespielt, Unterschiede auf etwa ±${Math.max(1, Math.round(2 * beste.fehler))} Cent genau`}</p>`;
}

/** Jede Eingabe von Hand geht vor: laufendes Foto abbrechen, Hinweis weg. */
function vonHand() { lesen?.abort(); lesen = null; notiz = ''; }

$('wahl').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (!k) return;
  vonHand();
  hand = hand.includes(k) ? hand.filter((x) => x !== k) : [...hand, k];
  zeige();
  if (hand.length < 8) $(`w-${k}`).focus({ preventScroll: true }); else scrollTo({ top: 0 });
};
$('hand').onclick = (ev) => {
  const k = ev.target.closest('[data-k]')?.dataset.k;
  if (k) { vonHand(); unsicher = unsicher.filter((x) => x !== k); hand = hand.filter((x) => x !== k); zeige(); }
};
$('sitz').onclick = (ev) => {
  const s = ev.target.closest('[data-s]')?.dataset.s;
  if (s) { sitz = Number(s); zeige(); $(`s-${s}`).focus({ preventScroll: true }); }
};
$('leer').onclick = () => { vonHand(); unsicher = []; hand = []; zeige(); };
$('wuerfeln').onclick = () => { vonHand(); unsicher = []; [hand] = geben(zufall(Math.floor(Math.random() * 2 ** 32))); zeige(); };

/* ---------- Foto ---------- */

let leser = null;
fotoLeser().then((l) => {
  if (!l) return;                                  // außerhalb von Claude bleibt der Knopf verborgen
  leser = l;
  $('bild').accept = l.typen;
  $('fotozeile').hidden = false;
});

$('foto').onclick = () => { if (lesen) { vonHand(); zeige(); } else $('bild').click(); };

$('bild').onchange = async () => {
  const [bild] = $('bild').files;
  $('bild').value = '';                            // sonst löst dasselbe Foto kein zweites Mal aus
  if (!bild || !leser) return;
  vonHand();
  const abbruch = new AbortController();
  lesen = abbruch;
  zeige();
  try {
    const e = await leser.lies(bild, abbruch.signal);
    if (lesen !== abbruch) return;                 // inzwischen abgebrochen oder von Hand geändert
    if (e.karten.length) {
      hand = e.karten;
      unsicher = e.unsicher;
      notiz = e.zuViele ? 'Ich habe mehr als acht Karten gesehen und die ersten acht genommen. Bitte genau vergleichen.'
        : e.unsicher.length ? 'Bitte vergleichen: Bei den orange umrandeten Karten bin ich unsicher.'
          : `${e.karten.length === 1 ? 'Eine Karte' : `${e.karten.length} Karten`} erkannt. Bitte kurz vergleichen.`;
    } else notiz = 'Ich habe keine Karten erkannt. Mehr Licht hilft, und alle Ecken sollten zu sehen sein.';
  } catch (f) {
    if (lesen !== abbruch) return;
    notiz = fehlerText(f?.code);
  }
  lesen = null;
  zeige();
};

/** Beim Öffnen des Reiters. Vorher wird nicht gerechnet, das spart Akku. */
export function oeffne() { zeige(); }
/** Beim Verlassen des Reiters: laufende Rechnung stoppen. */
export function schliesse() { vonHand(); lauf++; }

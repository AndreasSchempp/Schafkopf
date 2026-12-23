// Reiter "Blatt prüfen": acht Karten antippen und sehen, was sich lohnt.
import { DECK, FARBEN, geben, zufall } from '../karten.js';
import { rechnung } from './rechnung.js';
import { karte, kleineKarte } from './kartenbild.js';
import { fehlerText, fotoLeser } from './foto.js';
import { FN, REIHE, kartenName, ordneHand, sg, spielName } from './text.js';

const $ = (i) => document.getElementById(i);
const RUNDEN = 2000;
const SITZ = ['Vorhand', 'Zweiter', 'Dritter', 'Geber'];
let hand = ['EU', 'GU', 'EA', 'EZ', 'GA', 'HA', 'S9', 'S7'];
let sitz = 0;
let staende = [null, null, null, null];   // Zwischenstand je Platz
let gerechnet = '';      // Blatt, zu dem die Stände gehören
let stoppen = null;      // läuft gerade eine Rechnung? Dann zum Anhalten
let unsicher = [];       // vom Foto gelesen, aber nicht ganz sicher
let notiz = '';          // Hinweis nach dem Foto
let lesen = null;        // läuft gerade ein Foto? Dann zum Abbrechen
try {
  const g = JSON.parse(localStorage.getItem('sk-blatt'));
  if (Array.isArray(g?.hand) && g.hand.length <= 8 && new Set(g.hand).size === g.hand.length
    && g.hand.every((k) => DECK.includes(k))) hand = g.hand;
  if ([0, 1, 2, 3].includes(g?.sitz)) sitz = g.sitz;
} catch { /* ohne Speicher geht es auch */ }

function merke() { try { localStorage.setItem('sk-blatt', JSON.stringify({ hand, sitz })); } catch { /* egal */ } }

function zeige() {
  merke();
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
  if (hand.join() !== gerechnet) { halt(); staende = [null, null, null, null]; gerechnet = hand.join(); }
  if (voll) maleAlles();
}

/* ---------- Rechnen: alle vier Plätze gleichzeitig, erst auf Knopfdruck ---------- */

function halt() { stoppen?.(); stoppen = null; }
const fertig = () => staende.every((s) => s?.n >= RUNDEN);

function starte() {
  halt();
  staende = [null, null, null, null];
  const meins = [...hand];
  let aktiv = true;
  const helfer = [];
  const melde = (stand) => {
    if (!aktiv) return;
    staende[stand.sitz] = stand;
    if (fertig()) halt();
    maleAlles();
  };
  /** Ohne Hintergrundprozess: in kleinen Häppchen in der Seite rechnen, damit sie bedienbar bleibt. */
  const inDerSeite = (platz) => {
    const r = rechnung(meins, platz, RUNDEN);
    let gemeldet = 0;
    const weiter = () => {
      if (!aktiv) return;
      const ende = r.schritt(12);
      if (ende || performance.now() - gemeldet > 400) { gemeldet = performance.now(); melde(r.stand()); }
      if (!ende) setTimeout(weiter);
    };
    setTimeout(weiter);
  };
  stoppen = () => { aktiv = false; helfer.forEach((h) => h.terminate()); };
  for (const platz of [0, 1, 2, 3]) {
    let ersatz = false;
    const ausweichen = () => { if (!ersatz && aktiv && !staende[platz]) { ersatz = true; h?.terminate(); inDerSeite(platz); } };
    let h = null;
    try {
      h = new Worker(new URL('./rechnung.js', import.meta.url), { type: 'module' });
      helfer.push(h);
      h.onmessage = (ev) => melde(ev.data);
      h.onerror = ausweichen;
      h.postMessage({ hand: meins, sitz: platz, runden: RUNDEN });
      setTimeout(ausweichen, 5000);                // meldet sich nicht: lieber selbst rechnen
    } catch { ausweichen(); }
  }
  maleAlles();
}

$('sitz').innerHTML = SITZ.map((n, i) => `<button id="s-${i}" data-s="${i}"><b>${n}</b><span></span><span></span><span></span></button>`).join('');

/** Knopf, Übersicht der vier Plätze und darunter die Tafel für den gewählten Platz. */
function maleAlles() {
  const urteile = staende.map((s) => s && urteil(s));
  const da = urteile.some(Boolean);
  $('start').hidden = fertig();
  $('start').textContent = stoppen ? 'Anhalten' : da ? 'Neu berechnen' : 'Berechnen';
  $('start').className = stoppen ? '' : 'haupt';
  $('startinfo').hidden = !!stoppen || da;
  $('lauf').hidden = !stoppen;
  $('lauf').value = staende.reduce((x, s) => x + (s?.n ?? 0), 0);
  $('plaetze').hidden = !stoppen && !da;
  urteile.forEach((u, i) => {
    const b = $(`s-${i}`);
    b.setAttribute('aria-pressed', i === sitz);
    const [was, oft, cent] = b.querySelectorAll('span');
    was.textContent = u ? u.kurz : '…';
    oft.textContent = u ? (u.top.weg ? prozent(u.top.weg.ich) : '–') : '';
    cent.textContent = u ? sg(u.top.cent) : '';
    cent.className = u && u.top.cent < 0 ? 'minus' : '';
  });
  $('tafel').hidden = !urteile[sitz];
  $('mehr').hidden = !urteile[sitz] || urteile[sitz].sie;
  if (urteile[sitz]) male(staende[sitz], urteile[sitz]);
}

const prozent = (x) => `${(100 * x).toFixed(1).replace('.', ',')} %`;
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
<dl class="drei">${teile.map(([name, x, c]) => `<div class="${c}"><dt>${name}</dt><dd>${prozent(x)}</dd></div>`).join('')}</dl><p class="mut">${platz}</p>`;
}

/** Aus den Zahlen eines Platzes wird eine Empfehlung. null, solange die Zahlen noch zu stark wackeln. */
function urteil({ e, ruf, n, sauspiel, rufen, gesamt }) {
  if (n < 60 || !e.length) return null;
  if (hand.every((k) => 'OU'.includes(k[1]))) {
    // Den Sie sagt der Bot immer an, darum steckt sein Gewinn hier in "ohne".
    return { sie: true, kurz: 'Sie', titel: 'Du hast einen Sie!', warum: 'Alle Ober und Unter: Ansagen, hinlegen, kassieren. Der Sie zählt vierfach.', top: { weg: { ich: 1 }, quote: 1, cent: gesamt.ohne } };
  }
  const beste = e.reduce((x, y) => (y.vorteil > x.vorteil ? y : x));
  const grenze = 2 * beste.fehler;
  const passen = !ruf || !rufen || (rufen.n >= 60 && rufen.vorteil < -2 * rufen.fehler);    // Rufen ist messbar schlechter
  const name = spielName(beste.spiel);
  const den = beste.spiel.art === 'solo' ? 'das' : 'den';
  let rat = passen ? 'weiter' : 'sau';             // welche Zeile empfohlen wird
  let titel = passen ? 'Sag lieber weiter' : `Ruf die ${FN[ruf.farbe]}-Sau`;
  let warum = passen && ruf && rufen ? 'Eine Sau zu rufen bringt mit diesem Blatt weniger als zuschauen.' : '';
  let knapp = false;
  if (beste.vorteil > grenze) {
    rat = beste.spiel.art;
    titel = `Spiel ${den} ${name}`;
    warum = `${rat === 'solo' ? 'Es' : 'Er'} bringt im Schnitt ${Math.round(beste.vorteil)} Cent mehr als ${ruf ? 'ein Sauspiel' : 'weiter zu sagen'}.`;
  } else if (beste.vorteil >= -grenze) {
    rat = beste.spiel.art;
    knapp = true;
    titel = `Knapp: ${name} oder ${passen ? 'weiter' : 'Sauspiel'}`;
    warum = `Hier zählt dein Gefühl für die Mitspieler. Die Zahlen gelten für ${den} ${name}.`;
  }
  const zeilen = [
    ...e.map((x) => ({ art: x.spiel.art, name: spielName(x.spiel), kurz: spielName(x.spiel), n: x.n, cent: x.cent, quote: x.quote, weg: x.weg, a: x.ausgang })),
    ...(ruf && rufen ? [{ art: 'sau', name: `Sauspiel auf die ${FN[ruf.farbe]}-Sau`, kurz: `${FN[ruf.farbe]}-Sau`, n: rufen.n, cent: rufen.cent, quote: rufen.quote, weg: rufen.weg, a: sauspiel }] : []),
    { art: 'weiter', name: 'Weiter', kurz: 'Weiter', n, cent: ruf && rufen ? rufen.ohne : gesamt.ohne },
  ].sort((x, y) => (y.art === rat) - (x.art === rat) || y.cent - x.cent);
  return { titel, warum, zeilen, top: zeilen[0], kurz: `${zeilen[0].kurz}${knapp ? '?' : ''}` };
}

/** Die Tafel und der Vergleich für den gewählten Platz. */
function male({ n, rufen, gesamt }, { sie, titel, warum, zeilen, top }) {
  $('platz').textContent = `Dein Platz: ${SITZ[sitz]}`;
  if ($('urteil').textContent !== titel) $('urteil').textContent = titel;
  $('warum').textContent = warum;
  $('kern').innerHTML = kern(top.weg
    ? [['ans Spiel', prozent(top.weg.ich)], ['gewonnen', prozent(top.quote)], ['Cent im Schnitt', sg(top.cent), top.cent]]
    : [['spielt vor dir', prozent(gesamt.weg.vorher)], ['spielt nach dir', prozent(gesamt.weg.nachher)], ['Cent im Schnitt', sg(top.cent), top.cent]]);
  if (sie) { $('bestes').innerHTML = ''; return; }
  const weiter = zeilen.find((z) => z.art === 'weiter');
  const sinnlos = zeilen.filter((z) => z !== top && z.weg && z.cent <= weiter.cent);    // bringt weniger als zuschauen
  const sinnvoll = zeilen.filter((z) => !sinnlos.includes(z));
  const sonst = top.art === 'sau' && rufen.fremd.anteil >= 0.005 ? `<p class="mut">Spielt ein anderer, bringt dir die Runde im Schnitt ${sg(rufen.fremd.cent)} Cent.</p>` : '';
  const grob = n >= RUNDEN && top.n < 400 ? `<p class="mut">Du kommst selten ans Spiel. Nur ${top.n} der ${RUNDEN} Runden zählen hier, die Zahlen sind also grob.</p>` : '';
  $('bestes').innerHTML = top.weg
    ? `${wegBild(top.weg)}<h3>So geht es aus, wenn du spielst</h3>${ausgangBild(top.a)}${sonst}${grob}`
    : `<p class="mut">In ${prozent(gesamt.weg.ramsch)} der Runden spielt keiner, dann gibt es Ramsch.</p>`;
  const tabelle = (l) => `<table><thead><tr><th>Spiel</th><th>ans Spiel</th><th>gewonnen</th><th>Cent</th></tr></thead><tbody>${l.map((z) => `<tr class="${z === top ? 'rat' : ''}"><td>${z.kurz}</td><td>${z.weg ? prozent(z.weg.ich) : '–'}</td><td>${z.weg ? prozent(z.quote) : '–'}</td><td class="${z.cent < 0 ? 'minus' : ''}">${sg(z.cent)}</td></tr>`).join('')}</tbody></table>`;
  $('vergleich').innerHTML = sinnvoll.length < 2 && !top.weg ? '<p>Kein eigenes Spiel lohnt sich mit diesem Blatt.</p>' : `${tabelle(sinnvoll)}${sinnvoll.filter((z) => z !== top && z.a).map((z) => `<h3>${z.name}</h3>${ausgangBild(z.a)}`).join('')}
<p class="mut">„Gewonnen“ und „Cent“ zählen nur Runden, in denen du ans Spiel kommst. ${n < RUNDEN ? `${n} von ${RUNDEN} Runden gespielt.` : `${RUNDEN} Runden gespielt.`}</p>`;
  $('sinnlos').hidden = !sinnlos.length;
  $('zeilen').innerHTML = tabelle(sinnlos);
}
/** Die drei Zahlen neben der Empfehlung. */
const kern = (l) => l.map(([name, wert, cent = 0]) => `<div><dd class="${cent < 0 ? 'minus' : ''}">${wert}</dd><dt>${name}</dt></div>`).join('');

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
  if (s) { sitz = Number(s); merke(); maleAlles(); }
};
$('start').onclick = () => { if (stoppen) { halt(); maleAlles(); } else starte(); };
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

/** Beim Öffnen des Reiters. Gerechnet wird erst auf Knopfdruck. */
export function oeffne() { zeige(); }
/** Beim Verlassen des Reiters: laufende Rechnung stoppen. */
export function schliesse() { vonHand(); halt(); }

// Der Kalender: 31 Türchen, dahinter je ein Rätsel mit genau einem Versuch, darunter die Rangliste.
import { augen } from '../bots/src/karten.js';
import { Spiel } from '../bots/src/spiel.js';
import { karte, kleineKarte, symbole } from '../bots/src/ui/kartenbild.js';
import { LOOKS } from '../bots/src/ui/looks.js';
import { szene } from '../bots/src/ui/szene.js';
import { SPIELER, kartenName, ordneHand, prozent, seiten, sg, spielName } from '../bots/src/ui/text.js';
import { ansageName } from '../bots/src/ui/verdeckt.js';
import { bild } from './bild.js';
import { PAKET } from './raetsel.js';
import { ansageText, stichTeile, stichText } from './rueckblick.js';
import { FIGUR } from './figuren.js';
import { aufgabe, frage, lage, titel } from './saetze.js';
import * as speicher from './speicher.js';

const $ = (i) => document.getElementById(i);
const SPIELENDE = ['Alex', 'Patrick', 'Thomas', 'Andi'];
const JAHR = 2027;

/** Rätsel auspacken. Das ist kein Schloss, nur ein Umschlag: Niemand soll die Lösungen aus Versehen lesen. */
function auspacken(nr) {
  const roh = atob(PAKET[nr]);
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(roh, (c, i) => c.charCodeAt(0) ^ ((i * 7 + 45) & 255))));
}

/** Heute in Bayern, egal wo das Handy gerade ist: "2027-01-05". */
const heute = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
const tag = (nr) => `${JAHR}-01-${String(nr).padStart(2, '0')}`;
const offen = (nr) => nr < 0 || heute() >= tag(nr);
const datum = (nr) => new Date(`${tag(nr)}T12:00:00Z`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

// Wo welches Türchen sitzt: [Spalte, Zeile, breit, hoch] auf 5 mal 7 Feldern. Die 31 ist das größte, die 1 das Glücksschwein.
const SITZ = {
  31: [3, 1, 2, 2], 1: [2, 7, 2, 1],
  17: [1, 1], 9: [2, 1], 24: [5, 1], 4: [1, 2], 28: [2, 2], 13: [5, 2],
  21: [1, 3], 6: [2, 3], 15: [3, 3], 30: [4, 3], 10: [5, 3],
  12: [1, 4], 26: [2, 4], 3: [3, 4], 19: [4, 4], 7: [5, 4],
  29: [1, 5], 8: [2, 5], 22: [3, 5], 14: [4, 5], 2: [5, 5],
  5: [1, 6], 18: [2, 6], 25: [3, 6], 11: [4, 6], 23: [5, 6],
  20: [1, 7], 16: [4, 7], 27: [5, 7],
};

let ich = speicher.wer();
let wartet = '';             // Name angetippt, bevor die Ergebnisse da waren
const { stand } = speicher;   // stand.antworten: { Name: { Nummer: { wahl, ok } } }
let r = null;                // das offene Rätsel
let wahl = null;             // angetippt, noch nicht bestätigt
const meine = () => stand.antworten[ich] ?? {};

/** Am Tisch sitzen immer die anderen drei. Wer eingeloggt ist, sitzt vorne und heißt "Du". */
function setzeRunde() {
  const i = Math.max(0, SPIELENDE.indexOf(ich));
  SPIELER.splice(1, 3, ...[1, 2, 3].map((n) => SPIELENDE[(i + n) % 4]));
  stube = '';
}
const mitNamen = (t) => t.replace(/\{([123])\}/g, (_, p) => SPIELER[p]);

function wahlBild(w) {
  if (/^[EGHS][OUAZK987]$/.test(w)) return `<span class="mk">${kleineKarte(w)}</span>`;
  return `<span class="wort">${w === 'stoss' ? 'Stoß' : ansageName(w).replace('Schellen', 'Schell.').replace('-', '- ')}</span>`;
}

/* ---------- Kalender ---------- */

function baueTueren() {
  document.documentElement.style.setProperty('--bild', `url("data:image/svg+xml,${encodeURIComponent(bild.replace(/\n/g, ' '))}")`);
  const ort = (p, b, n) => (n === b ? 0 : (100 * (p - 1)) / (n - b));
  $('tueren').innerHTML = Array.from({ length: 31 }, (_, i) => i + 1).map((nr) => {
    const [x, y, b = 1, h = 1] = SITZ[nr];
    return `<button class="tuer${b > 1 && h > 1 ? ' gross' : ''}" data-nr="${nr}" style="grid-area:${y}/${x}/span ${h}/span ${b};--g:${500 / b}% ${700 / h}%;--p:${ort(x, b, 5)}% ${ort(y, h, 7)}%"><span class="blatt"><span class="vorn"><b>${nr}</b></span><span class="innen"></span></span></button>`;
  }).join('');
}

/** Unten umschalten: Es ist immer genau ein Bereich zu sehen. */
function zeigeBereich(id) {
  for (const b of $('sprung').children) {
    const an = b.dataset.zu === id;
    $(b.dataset.zu).hidden = !an;
    if (an) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
}

function zeigeKalender() {
  const h = heute();
  const m = meine();
  for (const t of $('tueren').children) {
    const nr = Number(t.dataset.nr);
    const a = m[nr];
    const auf = !!a || speicher.auf(nr);
    t.classList.toggle('auf', auf);
    t.classList.toggle('heute', tag(nr) === h && !auf);
    t.querySelector('.innen').innerHTML = a ? `${wahlBild(a.wahl)}<i class="${a.ok ? 'ok' : ''}">${a.ok ? 'gelöst' : 'daneben'}</i>` : `<span class="z">${nr}</span>offen`;
    t.setAttribute('aria-label', `Türchen ${nr}, ${a ? (a.ok ? 'gelöst' : 'nicht gelöst') : auf ? 'offen, noch keine Antwort' : offen(nr) ? 'kann geöffnet werden' : `geht am ${datum(nr)} auf`}`);
  }
  const tage = Math.round((Date.parse(tag(1)) - Date.parse(h)) / 864e5);
  const frei = SPIELENDE.length && Array.from({ length: 31 }, (_, i) => i + 1).filter((n) => offen(n) && !m[n]).length;
  $('stand').textContent = tage > 0 ? `${tage === 1 ? 'Morgen geht' : `Noch ${tage} Tage, dann geht`} das erste Türchen auf.`
    : frei ? `${frei === 1 ? 'Ein Türchen wartet' : `${frei} Türchen warten`} auf dich.` : h < tag(31) ? 'Alles gelöst, was offen ist. Morgen geht es weiter.' : 'Alle 31 Türchen sind offen. Danke fürs Mitspielen!';
  $('ich').textContent = ich ? `${ich} · wechseln` : 'Wer bist du?';
  $('ueben').querySelector('div').innerHTML = PROBEN.map(([name, ...l], i) => `<h3>${name[0].toUpperCase()}${name.slice(1)} <span aria-hidden="true">${'●'.repeat(i + 1)}<i>${'●'.repeat(3 - i)}</i></span></h3>${l.map((n) => `<button class="leise" data-nr="${n}">Probe ${-n}</button>`).join('')}`).join('');
  zeigeRang();
}

function zeigeRang() {
  const l = SPIELENDE.map((name) => { const a = Object.entries(stand.antworten[name] ?? {}).filter(([n]) => n > 0).map(([, x]) => x); return { name, alle: a.length, ok: a.filter((x) => x.ok).length }; }).sort((a, b) => b.ok - a.ok || a.alle - b.alle);
  $('rang').innerHTML = `<h2>Rangliste</h2>${l.map((p) => `<div class="platz"><b>${p.name}</b><span class="bahn" role="img" aria-label="${p.ok} gelöst, ${p.alle - p.ok} daneben"><i style="width:${(p.ok / 31) * 100}%"></i><u style="width:${((p.alle - p.ok) / 31) * 100}%"></u></span><strong>${p.ok}</strong></div>`).join('')}<p class="klein">Gold: gelöst. Grau: daneben. ${speicher.art === 'vorschau' ? 'Vorschau: Gezählt wird nur, was auf diesem Handy gespielt wurde.' : ''}</p>${stand.fehler ? `<p class="warnung">${stand.fehler}</p>` : ''}${speicher.art === 'online' && ich === 'Andi' ? '<button class="leise" id="einladen">Link für die Runde kopieren</button>' : ''}`;
}

const ruhig = matchMedia('(prefers-reduced-motion:reduce)');
function tippeTuer(t, nr) {
  if (!ich) { frageWer(); return; }
  if (!stand.geladen && nr > 0) { $('hinweis').textContent = stand.fehler || 'Einen Moment, die Ergebnisse werden geladen.'; return; }
  if (!offen(nr)) {
    t.classList.remove('nein'); void t.offsetWidth; t.classList.add('nein');
    $('hinweis').textContent = `Türchen ${nr} geht am ${datum(nr)} auf.`;
    return;
  }
  $('hinweis').textContent = '';
  if (nr < 0 || t.classList.contains('auf')) { oeffne(nr); return; }
  speicher.merkeAuf(nr);
  t.classList.add('auf');
  setTimeout(() => oeffne(nr), ruhig.matches ? 0 : 950);
}

function frageWer() {
  $('wer').innerHTML = speicher.art === 'einladung' ? `<h2>Einladung nötig</h2><form id="einladung"><p>Öffne den Link, den du von Andi bekommen hast. Oder füge ihn hier ein:</p><input id="e-link" aria-label="Einladungslink" autocomplete="off"><p class="falsch" role="alert"></p><button class="haupt">Weiter</button></form>`
    : `<h2>Wer bist du?</h2><div>${SPIELENDE.map((n) => `<button data-name="${n}">${n}</button>`).join('')}</div>`;
  if (!$('wer').open) $('wer').showModal();
}

/** Beim ersten Mal legt jeder seine PIN fest, danach wird sie geprüft. */
function fragePin(name) {
  const neu = !stand.personen[name];
  $('wer').innerHTML = `<h2>Hallo ${name}!</h2><form id="login" data-name="${name}"><p>${neu ? 'Denk dir eine PIN mit vier Ziffern aus. Merk sie dir gut.' : 'Gib deine PIN ein.'}</p>
<input id="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off" aria-label="PIN, vier Ziffern"><p class="falsch" role="alert"></p>
<button class="haupt">${neu ? 'PIN festlegen' : 'Anmelden'}</button><button type="button" class="leise" id="andere">Jemand anderes</button>${!neu && ich === 'Andi' && name !== 'Andi' ? `<button type="button" class="leise" id="vergessen">PIN von ${name} zurücksetzen</button>` : ''}</form>`;
  $('pin').focus();
}
const PANNE = { pin: 'Das hat nicht geklappt. Stimmt die PIN?', netz: 'Keine Verbindung. Versuch es gleich noch einmal.' };
const panne = (e) => PANNE[e.message] ?? PANNE.netz;
function angemeldet() { ich = speicher.wer(); setzeRunde(); $('wer').close(); zeigeKalender(); }

/* ---------- Rätsel ---------- */

/** Spielt die Züge nach. Angezeigt wird nur, was Platz 0 aus seiner Sicht wissen kann. */
function stelle(nr) {
  const x = auspacken(nr);
  const s = new Spiel({ haende: x.haende, geber: x.geber, regeln: { klopfen: { an: false }, stoss: { an: x.kapitel === 'stoss' } } });
  // Gefragt wird vor der ersten eigenen Karte; vorher hat noch niemand gestoßen, du auch nicht.
    const weiter = (bisDu) => { while (x.kapitel === 'stoss' && s.sicht(s.amZug).phase === 'stoss' && !(bisDu && s.amZug === 0)) s.zug(s.amZug, { art: 'weiter' }); };
  for (const [p, a] of x.zuege) { weiter(); s.zug(p, a); }
  weiter(true);
  const sicht = s.sicht(0);
  return { ...x, nr, sicht, darf: Object.keys(x.wahl), team: seiten(sicht) };
}

let schritt = null;          // Rückblick: 0 = Ansage, 1 = erster Stich ... null = die Frage

function oeffne(nr) {
  r = stelle(nr);
  wahl = null;
  schritt = r.kapitel === 'ansage' ? null : 0;
  zeige();
}

/** Die Rätsel sind nach Schwierigkeit geordnet. */
const PROBEN = [['einfach', -1, -2], ['mittel', -3, -4], ['schwer', -5, -6], ['sehr schwer', -7, -8]];
const stufe = (nr) => (nr < 0 ? PROBEN.find((z) => z.includes(nr))[0] : nr <= 10 ? 'mittel' : nr <= 21 ? 'schwer' : 'sehr schwer');

function zeige() {
  $('kalender').hidden = !!r;
  $('raetsel').hidden = !r;
  $('sprung').hidden = !!r;
  if (!r) zeigeKalender();
  else {
    const a = r.nr > 0 ? meine()[r.nr] : r.geantwortet;
    $('raetsel').classList.toggle('frage', !a);
    $('raetsel').classList.remove('gewaehlt');
    $('raetsel').innerHTML = `<div class="kopf"><button class="leise" id="zurueck">‹ Kalender</button><span>${r.nr > 0 ? `${r.nr}. Januar, ${stufe(r.nr)}` : `Probe ${-r.nr}, ${stufe(r.nr)}`}</span></div>${a ? aufloesung(a) : schritt === null ? raetselBild() : rueckblick()}`;
  }
  scrollTo(0, 0);
}

const PLATZ = [[50, 81, 50, 95.5], [15, 66, 17, 49], [50, 57, 50, 41], [85, 66, 83, 49]];   // Karte x y, Schild x y in Prozent
let stube = '';
/** ohne Angabe die Lage bei der Frage, im Rückblick ein früherer Stich */
function tisch({ stich = r.sicht.stich, frage = true, rufe = r.kapitel === 'ansage' } = {}) {
  stube ||= szene({ wer: () => SPIELER.slice(1).map((n) => FIGUR[n]), wand: LOOKS.silvester.wand }).replace(/viewBox="[^"]*" width="\d+" height="\d+"/, 'viewBox="0 46 360 318"');
  const st = stich ?? { von: 0, karten: [] };
  const da = Object.fromEntries(st.karten.map((k, i) => [(st.von + i) % 4, k]));
  return `<div class="tisch">${stube}${PLATZ.map(([x, y, sx, sy], p) => {
    const ort = (a, b) => `style="left:${a}%;top:${b}%"`;
    const gesagt = rufe ? r.sicht.ansagen.filter((a) => a.platz === p).slice(0, 1).map((a) => (a.art === 'weiter' ? ': weiter' : `: ${spielName({ art: a.art })}`)).join('') : '';
    const seite = rufe || r.team[p] === null || r.sicht.spiel.art === 'ramsch' ? '' : r.team[p] ? ' mit' : ' gegen';
    const k = da[p] ? `<div class="lage${stich && !frage ? ' kommt' : ''}${!frage && stich?.gewinner === p ? ' sieger' : ''}" style="left:${x}%;top:${y}%;--n:${(p - st.von + 4) % 4}" role="img" aria-label="${SPIELER[p]}: ${kartenName(da[p])}">${karte(da[p])}</div>` : p === 0 && frage && istKarte() ? `<div class="lage frei" ${ort(x, y)}>?</div>` : '';
    return `${k}<div class="schild${seite}" ${ort(sx, sy)}>${SPIELER[p]}${gesagt}</div>`;
  }).join('')}</div>`;
}
const istKarte = () => r.kapitel !== 'ansage' && r.kapitel !== 'stoss';

const stiche = () => r.sicht.stiche.map((s, i) => `<div class="stich"><p><b>${i + 1}. Stich</b>, ${augen(s.karten)} Augen ${s.gewinner === 0 ? 'für dich' : `für ${SPIELER[s.gewinner]}`}</p>${s.karten.map((k, j) => { const p = (s.von + j) % 4; return `<div class="${p === s.gewinner ? 'sieger' : ''}" role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}${SPIELER[p]}</div>`; }).join('')}<p class="satz">${stichText(s, r.sicht.spiel, r.sicht.spieler)}</p></div>`).join('');

/** Über dem Tisch: der wievielte Stich läuft und was schon gefallen ist. Antippen zeigt groß, wer was gelegt hat. */
function verlauf() {
  const l = r.sicht.stiche ?? [];
  if (r.kapitel === 'ansage' || !l.length) return '';
  return `<button class="verlauf" id="zeigstiche" aria-label="Es läuft der ${l.length + 1}. Stich. Schon gefallene Stiche groß zeigen"><span class="nun"><b>${l.length + 1}. Stich</b><small>Schon gefallen: ${l.length} · groß zeigen ›</small></span>${l.map((s, i) => `<span class="alt"><small>${i + 1}. an ${s.gewinner === 0 ? 'dich' : SPIELER[s.gewinner]}</small><span>${s.karten.map((k, j) => `<i class="${(s.von + j) % 4 === s.gewinner ? 'sieger' : ''}">${kleineKarte(k)}</i>`).join('')}</span></span>`).join('')}</button>`;
}

/** Vor der Frage: Ansage und jeder gefallene Stich am Tisch, mit den Karten, die du damals noch hattest. */
function rueckblick() {
  const { stiche: alt, hand, spiel, stich, spieler } = r.sicht;
  const s = schritt ? alt[schritt - 1] : null;
  const meine = [...alt.slice(Math.max(0, schritt - 1)), ...(stich ? [stich] : [])].flatMap((x) => x.karten.filter((_, i) => (x.von + i) % 4 === 0));
  const noch = alt.length + 1 - schritt;                 // so oft tippen bis zur Frage
  const t = s && stichTeile(s, spiel, spieler);
  const zeile = (z, n, klasse = '') => `<p class="${klasse}" style="--n:${n}">${z[0].toUpperCase()}${z.slice(1)}</p>`;
  const was = s ? `<h3>${schritt}. Stich<b>${t.ergebnis}</b></h3>${t.zeilen.map((z, n) => zeile(z, n)).join('')}${t.klar && zeile(t.klar, 4, 'klar')}`
    : `<h3>Die Ansage</h3>${ansageText(r.sicht).split(/(?<=\D\.) /).map((z, n) => zeile(z, n)).join('')}`;
  return `<ol class="punkte" aria-label="Schritt ${schritt + 1} von ${alt.length + 2}, am Ende kommt die Frage">${['Ansage', ...alt.map((_, n) => `${n + 1}. Stich`), 'Frage'].map((x, n) => `<li class="${n === schritt ? 'da' : n < schritt ? 'war' : ''}">${x}</li>`).join('')}</ol>
<h2 class="spiel">${titel(r)}</h2><div class="was" role="status">${was}</div>
<div class="platzhalter">${tisch({ stich: s, frage: false, rufe: !s })}</div>
<div class="leiste"><div class="hand schau">${ordneHand([...hand, ...meine], spiel).map((k) => `<div class="${s?.karten.includes(k) ? 'gelegt' : ''}" role="img" aria-label="${kartenName(k)}">${karte(k)}</div>`).join('')}</div>
<div class="zwei">${alt.length ? `<button class="leise" id="ruck">${schritt ? 'Zurück' : 'Überspringen'}</button>` : ''}<button class="haupt" id="vor">${noch > 1 ? `Weiter<small>noch ${noch}-mal bis zur Frage</small>` : 'Zur Frage'}</button></div></div>`;
}

function raetselBild() {
  const h = ordneHand(r.sicht.hand, r.sicht.spiel);
  const knopf = (w, t) => `<button data-w="${w}" aria-pressed="${w === wahl}" class="${w === wahl ? 'an' : ''}">${t}</button>`;
  return `<h2 class="${r.kapitel === 'ansage' ? '' : 'spiel'}">${titel(r)}</h2><div class="lagetext">${lage(r).map((s) => `<p>${s}</p>`).join('')}</div>
${verlauf()}<div class="platzhalter">${tisch()}</div>
<div class="leiste">${r.kapitel === 'ansage' ? `<div class="knoepfe">${r.darf.map((w) => knopf(w, ansageName(w))).join('')}</div>` : r.kapitel === 'stoss' ? `<div class="knoepfe">${knopf('stoss', 'Stoß')}${knopf('weiter', 'Kein Stoß')}</div>` : ''}
${istKarte() ? `<div class="hand">${h.map((k) => `<button data-w="${k}" aria-pressed="${k === wahl}" class="${k === wahl ? 'an' : ''}" aria-label="${kartenName(k)}"${r.darf.includes(k) ? '' : ' disabled'}>${karte(k)}</button>`).join('')}</div>` : `<div class="hand schau">${h.map((k) => `<div role="img" aria-label="${kartenName(k)}">${karte(k)}</div>`).join('')}</div>`}
<button class="haupt" id="fertig"${wahl ? '' : ' disabled'}>${wahl ? frage(r, wahl) : aufgabe(r)}</button></div>`;
}

/* ---------- Auflösung ---------- */

const wahlName = (w) => (istKarte() ? kartenName(w) : r.kapitel === 'stoss' ? (w === 'stoss' ? 'Stoß' : 'Kein Stoß') : ansageName(w));

function aufloesung(a) {
  const geld = !istKarte();
  const wert = (w) => (geld ? r.wahl[w].cent : r.wahl[w]);
  const liste = Object.keys(r.wahl).sort((x, y) => wert(y) - wert(x));
  const zahl = (w) => (geld ? `${sg(wert(w))} Cent` : prozent(wert(w)));
  const max = Math.max(...liste.map((w) => Math.abs(wert(w)))) || 1;
  const zeile = (w) => `<div class="wahl${geld ? ' ohne' : ''}${r.gut.includes(w) ? ' gut' : ''}">${geld ? '' : `<span class="mk">${kleineKarte(w)}</span>`}<span>${wahlName(w)}${w === a.wahl ? '<small>deine Wahl</small>' : ''}${geld ? '' : `<span class="bahn" style="display:block"><i style="width:${(100 * wert(w)) / max}%"></i></span>`}</span><strong>${zahl(w)}</strong></div>`;
  const weg = (r.sicht.stiche ?? []).flatMap((s) => s.karten).concat(r.sicht.stich?.karten ?? []);
  const was = geld ? 'So viel bringt es im Schnitt:' : r.kapitel === 'ramsch' ? 'So oft verlierst du den Ramsch damit nicht:' : `So oft ${allein() ? 'gewinnst du' : 'gewinnt deine Seite'} damit:`;
  return `<div class="urteil${a.ok ? ' ok' : ''}"><h2>${a.ok ? 'Richtig!' : 'Leider daneben'}</h2><p>${a.ok ? `${wahlName(a.wahl)}: ${zahl(a.wahl)}` : `Besser: <b>${r.gut.map(wahlName).join(' oder ')}</b>. Das sind ${zahl(liste[0])} statt ${zahl(a.wahl)}.`}</p></div>
<h2>Warum?</h2><p>${mitNamen(r.warum)}</p>
<h2>Alles im Vergleich</h2><p>${was}</p>${liste.map(zeile).join('')}
<section><h2>So könnten die Karten liegen</h2><p>Ein Beispiel von vielen, das zu allem passt.${weg.length ? ' Blass ist, was schon gefallen war.' : ''}</p>${r.haende.map((h, p) => `<div class="rest"><b>${SPIELER[p]}</b><div class="mini">${ordneHand(h, r.sicht.spiel).map((k) => `<span class="${weg.includes(k) ? 'weg' : ''}" role="img" aria-label="${kartenName(k)}">${kleineKarte(k)}</span>`).join('')}</div></div>`).join('')}</section>
<section><h2>Die Lage nochmal</h2>${tisch()}${stiche()}</section>
<p class="klein">Gezählt über ${r.runden.toLocaleString('de-DE')} Kartenverteilungen, die zu allem passen, was du wissen konntest. Zu Ende gespielt haben unsere Bots, jeder nur mit seinen eigenen Karten.</p>
<div class="ende">${r.nr < 0 ? '<button class="leise" id="nochmal">Nochmal versuchen</button>' : ''}<button class="haupt" id="heim">Zum Kalender</button></div>`;
}
const allein = () => r.sicht.spieler === 0 && r.sicht.spiel.art !== 'sau';

/* ---------- Bedienung ---------- */

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const { nr, w, name } = b.dataset;
  if (nr) tippeTuer(b, Number(nr));
  else if (name) {
    if (speicher.art === 'online') { if (stand.geladen) fragePin(name); else { wartet = name; $('wer').querySelector('h2').textContent = stand.fehler || 'Einen Moment …'; } }
    else { await speicher.anmelden(name); angemeldet(); }
  }
  else if (w) {
    wahl = w;
    const y = scrollY;
    $('raetsel').innerHTML = $('raetsel').querySelector('.kopf').outerHTML + raetselBild();
    $('raetsel').classList.add('gewaehlt');
    scrollTo(0, y);
    $('raetsel').querySelector(`[data-w="${w}"]`)?.focus({ preventScroll: true });
  } else if (b.id === 'ich' || b.id === 'andere') frageWer();
  else if (b.id === 'einladen') navigator.clipboard.writeText(speicher.einladungsLink()).then(() => { b.textContent = 'Kopiert, jetzt in die Gruppe einfügen'; }, () => { b.textContent = 'Kopieren ging nicht'; });
  else if (b.id === 'vergessen') {
    const n = b.closest('form').dataset.name;
    try { await speicher.vergiss(n); $('wer').querySelector('.falsch').textContent = `Erledigt. ${n} legt beim nächsten Anmelden eine neue PIN fest.`; b.remove(); } catch (e) { $('wer').querySelector('.falsch').textContent = panne(e); }
  }
  else if (b.dataset.zu) zeigeBereich(b.dataset.zu);
  else if (b.id === 'zeigstiche') { $('stiche').innerHTML = `<h2>Schon gefallen</h2>${stiche()}<button class="leise" id="nochmalsehen">Am Tisch nochmal ansehen</button><button class="haupt" id="zu">Zurück zum Rätsel</button>`; $('stiche').showModal(); $('stiche').scrollTop = 0; }
  else if (b.id === 'zu') $('stiche').close();
  else if (b.id === 'nochmalsehen') { $('stiche').close(); schritt = 0; zeige(); }
  else if (b.id === 'vor') { schritt = schritt < r.sicht.stiche.length ? schritt + 1 : null; zeige(); $('raetsel').querySelector('#vor, #zurueck').focus({ preventScroll: true }); }
  else if (b.id === 'ruck') { schritt = schritt ? schritt - 1 : null; zeige(); }
  else if (b.id === 'zurueck' || b.id === 'heim') { r = null; zeige(); }
  else if (b.id === 'nochmal') oeffne(r.nr);
  else if (b.id === 'fertig' && wahl) {
    const a = { wahl, ok: r.gut.includes(wahl) };
    if (r.nr < 0) r.geantwortet = a;
    else {
      b.disabled = true; b.textContent = 'Wird gespeichert …';
      try { await speicher.antworte(r.nr, a); } catch (e) { if ($('fertig')) { b.disabled = false; b.textContent = e.message === 'netz' ? 'Keine Verbindung, nochmal tippen' : 'Nicht gespeichert, bitte neu anmelden'; } return; }
    }
    zeige();
  }
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const sage = (t) => { f.querySelector('.falsch').textContent = t; };
  if (f.id === 'einladung') { if (speicher.merkeEinladung($('e-link').value)) location.reload(); else sage('Dieser Link passt nicht. Bitte den ganzen Link einfügen.'); return; }
  const knopf = f.querySelector('.haupt');
  knopf.disabled = true;
  try { await speicher.anmelden(f.dataset.name, $('pin').value); angemeldet(); } catch (e) { sage(panne(e)); knopf.disabled = false; }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !r) zeigeKalender(); });   // über Nacht offen geblieben

$('symbole').innerHTML = symbole();
setzeRunde();
baueTueren();
zeigeBereich('tuerchen');
zeigeKalender();
if (speicher.art === 'einladung') frageWer();
speicher.starte(() => {
  if (!r) zeigeKalender();
  if (wartet && $('wer').open && (stand.geladen || stand.fehler)) { if (stand.geladen) { fragePin(wartet); wartet = ''; } else $('wer').querySelector('h2').textContent = stand.fehler; }
});

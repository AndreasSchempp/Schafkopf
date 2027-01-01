// Zeichnet ein Rätsel in der Wirtsstube (Ansage oder Karte im ersten Stich) und danach die Auswertung.
// Vor der Antwort kommt alles aus spiel.sicht(0), also genau das, was du am echten Tisch wüsstest.
import { Spiel } from '../spiel.js';
import { FAUSTREGELN, quellenText } from '../faustregeln.js';
import { karte, kleineKarte } from './kartenbild.js';
import { FN, SPIELER, kartenName, ordneHand, prozent, seiten, sg, spielName } from './text.js';

const OHNE = { klopfen: { an: false }, stoss: { an: false } };

/** Spielt die Züge eines Rätsels nach und macht daraus die Lage, wie Platz 0 sie sieht. */
export function stelle(r) {
  const s = new Spiel({ haende: r.haende, geber: r.geber, regeln: OHNE });
  for (const [p, a] of r.zuege) s.zug(p, a);
  const sicht = s.sicht(0);
  const x = { ...r, sicht, hand: sicht.hand, ansagen: sicht.ansagen, spiel: sicht.spiel, spieler: sicht.spieler, stich: sicht.stich ?? { von: 0, karten: [] }, wir: [0], darf: Object.keys(r.wahl) };
  if (r.kapitel === 'ansage') return x;
  const partei = [sicht.spieler];
  if (sicht.spiel.art === 'sau') partei.push(r.haende.findIndex((h) => h.includes(`${sicht.spiel.farbe}A`)));
  return { ...x, wir: [0, 1, 2, 3].filter((p) => partei.includes(p) === partei.includes(0)) };
}

/** Aus 'sauE', 'soloH', 'wenz', 'weiter' wird ein Name; kurz für Knöpfe und Tabelle. */
export const ansageName = (a) => {
  const [, art, farbe] = /^(sau|solo|wenz|geier|weiter)([EGHS]?)$/.exec(a);
  return art === 'weiter' ? 'Weiter' : art === 'sau' ? `${FN[farbe]}-Sau` : spielName({ art, farbe });
};

/** Bierdeckel und liegende Karten, gleiche Klassen wie am Spieltisch. */
export function filz(x) {
  const team = seiten(x.sicht);
  const gesagt = x.kapitel === 'ansage' ? x.ansagen.map((a) => `<div class="blase b${a.platz} ${a.art === 'weiter' ? 'passt' : 'spielt'}">${a.art === 'weiter' ? 'Weiter' : spielName({ art: a.art })}</div>`).join('') : '';
  const deckel = SPIELER.map((n, p) => {
    const f = team[p] === null ? '' : team[p] ? ' mit' : ' gegen';
    return `<div class="deckel d${p}${f}${p === 0 ? ' am' : ''}"><svg viewBox="0 0 76 40" aria-hidden="true"><ellipse class="kante" cx="38" cy="22" rx="37" ry="17.500"/><ellipse class="pappe" cx="38" cy="19" rx="37" ry="17.500"/><ellipse class="rand" cx="38" cy="19" rx="32.500" ry="14"/></svg><b>${n}</b></div>`;
  }).join('');
  return gesagt + deckel + x.stich.karten.map((k, i) => {
    const p = (x.stich.von + i) % 4;
    return `<div class="lage l${p}" role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}</div>`;
  }).join('');
}

export const ueberschrift = (x) => (x.kapitel === 'ansage' ? 'Was sagst du an?' : `${spielName(x.spiel)}, ${x.spieler === 0 ? 'du spielst' : `${SPIELER[x.spieler]} spielt`}`);

export function hand(x) {
  return ordneHand(x.hand, x.spiel).map((k, i, alle) => {
    const nein = x.kapitel !== 'ansage' && !x.darf.includes(k);
    return `<button${x.kapitel === 'ansage' ? '' : ` data-v="${k}"`} class="${nein ? 'nein' : ''}" style="--d:${i - (alle.length - 1) / 2}" aria-label="${kartenName(k)}${nein ? ', nicht erlaubt' : ''}">${karte(k)}</button>`;
  }).join('');
}

/** Die Ansagen als Knöpfe: oben die Sauspiele, dann Solo, Wenz und Geier, unten "Weiter". */
export function ansagen(x) {
  if (x.kapitel !== 'ansage') return '';
  const zeile = (l) => (l.length ? `<div class="zeile gleich">${l.map((a) => `<button data-v="${a}" class="${a === 'weiter' ? 'haupt' : ''}">${ansageName(a)}</button>`).join('')}</div>` : '');
  const sau = x.darf.filter((a) => a.startsWith('sau'));
  return zeile(sau) + zeile(x.darf.filter((a) => !sau.includes(a) && a !== 'weiter')) + zeile(['weiter']);
}

/** Die passende Faustregel vom Stammtisch, und was sie in genau dieser Lage heißt. */
function regelTafel({ regel, dazu, ausnahme }) {
  const r = FAUSTREGELN[regel];
  return `<section class="regel"><h3>${ausnahme ? 'Faustregel, hier mit Ausnahme' : 'Faustregel'}</h3><b>${r.kurz}</b><p>${r.text}</p><p><strong>${ausnahme ? 'Warum hier nicht:' : 'Hier:'}</strong> ${dazu}</p><small>${quellenText(r)}</small></section>`;
}

/** Auswertung: deine Wahl, der Gedanke dahinter, alle Möglichkeiten im Vergleich und ein Beispiel mit offenen Karten. */
export function auswertung(x, k) {
  const ansage = x.kapitel === 'ansage';
  const liste = Object.entries(x.wahl).sort((a, b) => (ansage ? b[1].cent - a[1].cent : b[1] - a[1]));
  const [best] = liste[0];
  const richtig = x.gut.includes(k);
  const name = ansage ? ansageName : kartenName;
  const cent = (c) => `${sg(c)} Cent`;
  const wer = x.wir.length === 1 ? 'gewinnst du' : 'gewinnt deine Seite';
  const gross = !ansage ? `<b>${prozent(x.wahl[k])}</b><span>${wer} mit ${kartenName(k)}</span>${richtig ? '' : `<span>Mit ${kartenName(best)} sind es <strong>${prozent(x.wahl[best])}</strong></span>`}`
    : k === 'weiter' ? `<b>${cent(x.wahl[k].cent)}</b><span>im Schnitt, wenn du weiter sagst</span>${richtig ? '' : `<span>${ansageName(best)} bringt <strong>${cent(x.wahl[best].cent)}</strong></span>`}`
      : `<b>${prozent(x.wahl[k].quote)}</b><span>gewinnst du, wenn du ${/^sau/.test(k) ? `die ${name(k)} rufst` : `${name(k)} spielst`}</span><span>Im Schnitt <strong>${cent(x.wahl[k].cent)}</strong>${richtig ? '' : `, ${ansageName(best)} bringt <strong>${cent(x.wahl[best].cent)}</strong>`}</span>`;
  const zeile = ([c, q]) => `<div class="${x.gut.includes(c) ? 'gut' : ''}${ansage ? ' ohne' : ''}">${ansage ? '' : `<span class="mk">${kleineKarte(c)}</span>`}<span>${name(c)}${c === k ? '<small>deine Wahl</small>' : ''}${ansage ? (c === 'weiter' ? '' : `<small>gewinnt ${prozent(q.quote)}</small>`) : `<i class="balken" style="--a:${100 * q}%"></i>`}</span><strong>${ansage ? cent(q.cent) : prozent(q)}</strong></div>`;
  const rest = x.haende.map((h) => h.filter((c) => !x.stich.karten.includes(c)));
  const seite = (p) => (ansage ? 'offen' : x.wir.includes(p) ? 'mit' : 'gegen');
  return `<h2 class="${richtig ? 'plus' : ''}">${richtig ? 'Richtig!' : `${name(best)} war besser`}</h2>
<div class="gross">${gross}</div>
<p class="merke">${x.merke}</p>
${regelTafel(x)}
<details class="mehr"><summary>Alles im Vergleich</summary><div class="wahl">${liste.map(zeile).join('')}</div></details>
<details class="mehr" open><summary>So könnten die Karten liegen</summary><p>Ein Beispiel von vielen, das zu allem passt, was du gehört und gesehen hast.</p>
${[1, 2, 3].map((p) => `<div class="rest"><b class="${seite(p)}">${SPIELER[p]}</b><div class="mini">${ordneHand(rest[p], x.spiel).map((c) => `<span role="img" aria-label="${kartenName(c)}">${kleineKarte(c)}</span>`).join('')}</div></div>`).join('')}</details>
<p class="mut">Gezählt sind ${x.runden} Kartenverteilungen, zu Ende gespielt von unseren Bots, jeder nur mit seinen eigenen Karten.</p>
<div class="akt"><button id="r-naechstes" class="haupt">Nächstes Rätsel</button></div><div class="akt zweite"><button id="r-nochmal">Nochmal ansehen</button><button id="r-start">Übersicht</button></div>`;
}

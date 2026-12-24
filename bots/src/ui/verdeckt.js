// Verdeckte Rätsel: zeichnet die Stelle in der Wirtsstube und danach die Auswertung.
// Vor der Antwort kommt alles aus spiel.sicht(0), also genau das, was du am echten Tisch wüsstest.
import { augen } from '../karten.js';
import { Spiel } from '../spiel.js';
import { karte, kleineKarte } from './kartenbild.js';
import { SPIELER, kartenName, ordneHand, prozent, seiten, spielName } from './text.js';

const OHNE = { klopfen: { an: false }, stoss: { an: false } };

/** Spielt die Züge eines verdeckten Rätsels nach und macht daraus die Lage, wie Platz 0 sie sieht. */
export function stelle(r) {
  const s = new Spiel({ haende: r.haende, geber: r.geber, regeln: OHNE });
  for (const [p, a] of r.zuege) s.zug(p, a);
  const sicht = s.sicht(0);
  const partei = [sicht.spieler];
  if (sicht.spiel.art === 'sau') partei.push(r.haende.findIndex((h) => h.includes(`${sicht.spiel.farbe}A`)));
  const wir = [0, 1, 2, 3].filter((p) => partei.includes(p) === partei.includes(0));
  const summe = (wer) => sicht.stiche.filter((t) => wer.includes(t.gewinner)).reduce((a, t) => a + augen(t.karten), 0);
  return {
    ...r, verdeckt: true, sicht, darf: s.optionen().map((o) => o.karte), spiel: sicht.spiel, spieler: sicht.spieler, hand: sicht.hand,
    stiche: sicht.stiche, stich: sicht.stich, ansagen: sicht.ansagen, wir, punkte: summe(wir), eigene: summe([0]),
  };
}

/** Bierdeckel und liegende Karten, gleiche Klassen wie am Spieltisch. */
export function filz(x) {
  const team = seiten(x.sicht);
  const deckel = SPIELER.map((n, p) => {
    const f = team[p] === null ? '' : team[p] ? ' mit' : ' gegen';
    return `<div class="deckel d${p}${f}${p === 0 ? ' am' : ''}"><svg viewBox="0 0 76 40" aria-hidden="true"><ellipse class="kante" cx="38" cy="22" rx="37" ry="17.500"/><ellipse class="pappe" cx="38" cy="19" rx="37" ry="17.500"/><ellipse class="rand" cx="38" cy="19" rx="32.500" ry="14"/></svg><b>${n}</b></div>`;
  }).join('');
  return deckel + x.stich.karten.map((k, i) => {
    const p = (x.stich.von + i) % 4;
    return `<div class="lage l${p}" role="img" aria-label="${SPIELER[p]}: ${kartenName(k)}">${karte(k)}</div>`;
  }).join('');
}

export const ueberschrift = (x) => `${spielName(x.spiel)}, ${x.spieler === 0 ? 'du spielst' : `${SPIELER[x.spieler]} spielt`}`;

export function hand(x) {
  return ordneHand(x.hand, x.spiel).map((k, i, alle) => {
    const nein = !x.darf.includes(k);
    return `<button data-v="${k}" class="${nein ? 'nein' : ''}" style="--d:${i - (alle.length - 1) / 2}" aria-label="${kartenName(k)}${nein ? ', nicht erlaubt' : ''}">${karte(k)}</button>`;
  }).join('');
}

/** Auswertung: deine Karte, alle Karten im Vergleich, der Gedanke dahinter und ein Beispiel mit offenen Karten. */
export function auswertung(x, k) {
  const liste = Object.entries(x.wahl).sort((a, b) => b[1] - a[1]);
  const [best, quote] = liste[0];
  const richtig = x.gut.includes(k);
  const wer = x.wir.length === 1 ? 'gewinnst du' : 'gewinnt deine Seite';
  const weg = [...x.stiche.flatMap((t) => t.karten), ...x.stich.karten];
  const rest = x.haende.map((h) => h.filter((c) => !weg.includes(c)));
  return `<h2 class="${richtig ? 'plus' : ''}">${richtig ? 'Richtig!' : `${kartenName(best)} war besser`}</h2>
<div class="gross"><b>${prozent(x.wahl[k])}</b><span>${wer} mit ${kartenName(k)}</span>${richtig ? '' : `<span>Mit ${kartenName(best)} sind es <strong>${prozent(quote)}</strong></span>`}</div>
<p class="merke">${x.merke}</p>
<details class="mehr"><summary>Alle Karten im Vergleich</summary><div class="wahl">${liste.map(([c, q]) => `<div class="${x.gut.includes(c) ? 'gut' : ''}"><span class="mk">${kleineKarte(c)}</span><span>${kartenName(c)}${c === k ? '<small>deine Wahl</small>' : ''}<i class="balken" style="--a:${100 * q}%"></i></span><strong>${prozent(q)}</strong></div>`).join('')}</div></details>
<details class="mehr" open><summary>So könnten die Karten liegen</summary><p>Eine von vielen Verteilungen, die zu allem passen, was du gesehen hast.</p>
${[1, 2, 3].map((p) => `<div class="rest"><b class="${x.wir.includes(p) ? 'mit' : 'gegen'}">${SPIELER[p]}</b><div class="mini">${ordneHand(rest[p], x.spiel).map((c) => `<span role="img" aria-label="${kartenName(c)}">${kleineKarte(c)}</span>`).join('')}</div></div>`).join('')}</details>
<p class="mut">Gezählt sind ${x.runden} Verteilungen. Danach spielen alle vier wie unsere Bots weiter, jeder nur mit seinen eigenen Karten.</p>
<div class="akt"><button id="r-naechstes" class="haupt">Nächstes Rätsel</button></div><div class="akt zweite"><button id="r-nochmal">Nochmal ansehen</button><button id="r-start">Übersicht</button></div>`;
}

// "Deine Fehler": eine Stelle aus einem eigenen Spiel noch einmal entscheiden. Nur Texte und HTML, bedient wird im Reiter Rätsel.
// Gezeigt wird, was man am Tisch sehen konnte. Die echten Karten der anderen sind hier gar nicht gespeichert.
import { karte, kleineKarte } from './kartenbild.js';
import { uebersicht, wann } from './fehler.js';
import { warum } from './rueckblick.js';
import { SPIELER, kartenName, spielName, teams } from './text.js';

/** Aus einem gemerkten Fehler wird eine Lage, wie sie verdeckt.js zeichnet. */
export function lage(f) {
  const { hinweis: h } = f;
  const { sicht } = h;
  return { kapitel: 'fehler', id: f.schluessel, fehler: f, sicht, hand: sicht.hand, ansagen: sicht.ansagen, spiel: sicht.spiel, spieler: sicht.spieler, stich: sicht.stich, darf: h.darf };
}

const allein = (h) => h.binPartei && h.spiel.art !== 'sau';
/** Das Fenster davor: wer spielt, was schon gefallen ist, und die Aufgabe. */
export function aufgabe(x) {
  const { sicht, hinweis: h } = { sicht: x.sicht, hinweis: x.fehler.hinweis };
  const t = teams(sicht);
  const da = sicht.stich.karten.length;
  const stich = (s, i) => `<div class="fstich"><b>${i + 1}.</b>${s.karten.map((k, j) => { const p = (s.von + j) % 4; return `<figure class="${p === s.gewinner ? 'g' : ''}">${kleineKarte(k)}<figcaption>${SPIELER[p]}</figcaption></figure>`; }).join('')}</div>`;
  return `<ul><li>${sicht.spieler === null ? spielName(sicht.spiel) : `${SPIELER[sicht.spieler]} ${sicht.spieler === 0 ? 'spielst' : 'spielt'}: ${spielName(sicht.spiel)}`}.${t ? ` ${t.wir} gegen ${t.die}.` : ''}</li>
<li>Der ${h.stich}. Stich läuft. ${da ? `${da === 1 ? 'Eine Karte liegt' : `${da === 2 ? 'Zwei' : 'Drei'} Karten liegen`} schon.` : 'Du spielst aus.'}</li></ul>
<div class="tafel"><h3>Deine Aufgabe</h3><p>${h.art === 'augen' ? `Welche Karte bringt ${allein(h) ? 'dir' : 'euch'} die meisten Augen?` : 'Mit welcher Karte gewinnst du am öftesten?'}</p></div>
${sicht.stiche.length ? `<h3>Das ist schon gefallen</h3>${sicht.stiche.map(stich).join('')}` : ''}`;
}

const wertVon = (h, b) => (h.art === 'augen' ? b.ende : b.sieg);
/** Steht schon fest, ob k gut war? true, false oder null (erst nachzählen). Fast gleich gut zählt auch als richtig. */
export function urteil(h, k) {
  if (k === h.best) return true;
  if (k === h.wahl) return false;
  const b = h.andere?.[k];
  return b ? wertVon(h, b) >= wertVon(h, h.bild.best) - (h.art === 'augen' ? 2 : 0.04) : null;
}

export function auswertung(x, k, warten) {
  const { fehler: f } = x;
  const h = f.hinweis;
  const gut = urteil(h, k);
  const zahl = (b) => (b ? (h.art === 'augen' ? Math.round(b.ende) : `${Math.round(100 * b.sieg)} %`) : '…');
  const zeile = (c, text, b, klasse) => `<div class="rwahl ${klasse}">${karte(c)}<span><small>${text}</small>${kartenName(c)}</span><strong>${zahl(b)}</strong></div>`;
  const zeilen = [zeile(h.best, k === h.best ? 'Deine Wahl' : 'Am besten', h.bild.best, 'gut')];
  if (k !== h.best && k !== h.wahl) zeilen.push(zeile(k, 'Deine Wahl', h.andere?.[k], gut === null ? '' : gut ? 'gut' : 'schlecht'));
  zeilen.push(zeile(h.wahl, k === h.wahl ? 'Deine Wahl, wie damals' : 'Im Spiel gelegt', h.bild.wahl, 'schlecht'));
  const kopf = gut === null ? (warten ? 'Ich zähle nach …' : 'Nicht zu Ende gezählt') : gut ? (k === h.best ? 'Richtig!' : 'Auch gut!') : `${kartenName(h.best)} war besser`;
  return `<h2 class="${gut ? 'plus' : ''}">${kopf}</h2><div class="rueck"><h4>${h.art === 'augen' ? `Augen, die ${allein(h) ? 'du' : 'ihr'} am Ende im Schnitt ${allein(h) ? 'hast' : 'habt'}` : 'So oft gewinnst du'}</h4>${zeilen.join('')}
<p>${warum(h).join(' ')}</p>${gut === null ? (warten ? '<p class="mut">Diese Karte hat im Rückblick noch niemand durchgespielt. Das dauert ein paar Sekunden, im ersten Stich auch mal eine halbe Minute.</p>' : '<p class="mut">Das hat zu lange gedauert. Diese Antwort zählt nicht.</p>') : `<p class="mut">${wann(f)}</p>`}</div>
<div class="akt"><button id="r-naechstes" class="haupt">Nächster Fehler</button></div><div class="akt zweite"><button id="r-nochmal">Nochmal ansehen</button><button id="r-start">Übersicht</button></div>
<div class="akt still"><button id="r-weg">Sehe ich anders, nicht mehr fragen</button></div>`;
}

/** Der Kasten in der Übersicht. */
export function kasten(liste) {
  const u = uebersicht(liste);
  const n = u.dran.length;
  const text = !liste.length ? 'Hier landen die Stellen, die der Rückblick nach deinen Spielen findet. Ab dem nächsten Hinweis kannst du üben.'
    : !u.offen.length ? 'Alles gelernt. Neue Stellen kommen aus deinen nächsten Spielen.'
      : n ? `${n === 1 ? 'Eine Stelle ist' : `${n} Stellen sind`} heute dran. Was sitzt, kommt immer seltener wieder.`
        : `Für heute fertig. Die nächste Stelle kommt ${u.naechste === 1 ? 'morgen' : `in ${u.naechste} Tagen`}.`;
  return `<section class="kapitel fehler"><h2>Deine Fehler</h2>${liste.length ? `<small>${u.offen.length} zum Üben, ${u.gelernt.length} gelernt</small>` : ''}<p>${text}</p>${u.offen.length ? `<button id="r-fehler" class="${n ? 'haupt' : 'leiser'} breit">${n ? 'Fehler üben' : 'Trotzdem üben'}</button>` : ''}</section>`;
}

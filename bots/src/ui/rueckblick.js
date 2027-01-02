// Der Rückblick unter dem Ergebnis: eine Zeile, aufgeklappt die eine Stelle mit Karten, Zahlen und Begründung.
import { AUGEN } from '../karten.js';
import { karte } from './kartenbild.js';
import { FN, SPIELER, WN, kartenName, spielName } from './text.js';

const pz = (x) => `${Math.round(100 * x)} %`;
const mitArtikel = (k) => `${['A', 'Z', '9', '8', '7'].includes(k[1]) ? 'die' : 'den'} ${kartenName(k)}`;

/** Höchstens zwei Gründe, nur aus gezählten Runden und festen Augen. Sticht keiner heraus, sagen wir das. */
export function warum(h) {
  const { wahl: w, best: b } = h.bild;
  const [alt, neu] = [AUGEN[h.wahl[1]], AUGEN[h.best[1]]];
  const ich = h.spiel.art === 'ramsch' || (h.binPartei && h.spiel.art !== 'sau');
  const ende = `Am Ende ${ich ? 'hast du' : 'habt ihr'} im Schnitt ${Math.round(b.ende)} statt ${Math.round(w.ende)} Augen.`;
  if (h.spiel.art === 'ramsch') return [Math.round(b.ende) < Math.round(w.ende) ? ende : 'Ein einzelner Grund sticht nicht heraus.'];
  const g = [];
  const spart = b.spaeter >= 0.3;
  if (h.zaehlen && h.zaehlen.nachher < h.zaehlen.noetig && spart && b.stich < 0.5) {
    g.push(`Auch mit diesem Stich ${ich ? 'hast du' : 'habt ihr'} erst ${h.zaehlen.nachher} Augen, nötig sind ${h.zaehlen.noetig}.`);
  } else if (b.stich - w.stich >= 0.15) g.push(`Den Stich ${ich ? 'bekommst du' : 'bekommt ihr'} dann in ${pz(b.stich)} der Fälle statt in ${pz(w.stich)}.`);
  else if (neu - alt >= 4 && b.stich >= 0.5) g.push(`Der Stich geht in ${pz(b.stich)} der Fälle an ${ich ? 'dich' : 'euch'}. Da ${ich ? 'bringst du' : 'bringt'} ${ich ? `mit ${WN[h.best[1]]}` : `${['A', 'Z'].includes(h.best[1]) ? 'die' : 'der'} ${WN[h.best[1]]}`} ${neu - alt} Augen mehr${ich ? ' heim' : ''}.`);
  else if (alt - neu >= 4 && b.stich < 0.5) g.push(`Der Stich geht meist an die anderen. So schenkst du ihnen ${alt - neu} Augen weniger.`);
  if (spart) g.push(`${mitArtikel(h.wahl).replace(/^d/, 'D')} behältst du: Damit machst du später in ${pz(b.spaeter)} der Fälle noch einen Stich, im Schnitt mit ${Math.round(b.spaeterAugen)} Augen.`);
  if (h.art === 'augen') {
    if (w.schneider - b.schneider >= 0.05) g.push(`Schneider ${ich ? 'wirst du' : 'werdet ihr'} dann in ${pz(b.schneider)} der Fälle statt in ${pz(w.schneider)}.`);
    if (g.length < 2 && w.sieg < 0.1) g.push('Zu gewinnen war es hier kaum noch.');
  }
  if (g.length < 2 && h.art !== 'augen' && !h.spiel.zusatz && b.ende - w.ende >= 3) g.push(ende);
  return g.length ? g.slice(0, 2) : ['Ein einzelner Grund sticht nicht heraus. Durchgespielt ist der Unterschied trotzdem klar.'];
}

const wer = (h) => {
  const ruf = h.spiel.art === 'sau' ? `Sauspiel auf die ${FN[h.spiel.farbe]}-Sau` : spielName(h.spiel);
  return h.spieler === null || h.spieler === undefined ? ruf : `${SPIELER[h.spieler]} ${h.spieler === 0 ? 'spielst' : 'spielt'}: ${ruf}`;
};
const wahlZeile = (k, text, zahl, klasse) => `<div class="rwahl ${klasse}">${karte(k)}<span><small>${text}</small>${kartenName(k)}</span><strong>${zahl}</strong></div>`;

/** st: { stand, offen, anders, verloren, zweiter, summe }. stand kommt aus rueckblick().stand() oder ist null. */
export function rueckblickHtml({ stand, offen, anders, verloren, zweiter, summe }) {
  if (zweiter !== null && zweiter !== undefined) return `<p><b>Zweiter Versuch.</b> Auf dem Zettel bleibt der erste mit ${zweiter > 0 ? '+' : zweiter < 0 ? '−' : ''}${Math.abs(zweiter)} Cent.</p>`;
  if (!stand?.fertig) return `<p><b>Rückblick:</b> ${stand?.anteil >= 0.6 ? 'Eine Stelle prüfe ich genauer …' : 'Ich gehe deine Karten durch …'}</p>`;
  const h = stand.hinweis;
  const bisher = summe?.spiele > 1 ? `<p class="mut">Bisher: ${summe.spiele} Spiele, ${summe.hinweise} ${summe.hinweise === 1 ? 'Hinweis' : 'Hinweise'}, ${summe.anders}-mal siehst du es anders.</p>` : '';
  if (!h) return `<p><b>Rückblick:</b> ${!stand.geprueft ? 'Das Spiel lief zu ungewöhnlich. Da sage ich lieber nichts.' : `Beim Kartenlegen kein klarer Fehler${verloren ? ', trotz der Niederlage' : ''}.${verloren && stand.chance !== null && stand.chance < 0.1 ? ' Zu gewinnen war es aus deiner Sicht kaum.' : ''}`}</p>${bisher}`;
  if (!offen) return `<button id="f-rueck" aria-expanded="false"><b>Rückblick:</b> ${h.art === 'augen' ? `Im ${h.stich}. Stich hast du Augen verschenkt.` : `Im ${h.stich}. Stich war eine andere Karte besser.`} <u>Ansehen</u></button>`;
  const da = h.tisch.karten;
  const zahl = (b) => (h.art === 'augen' ? Math.round(b.ende) : pz(b.sieg));
  const allein = h.binPartei && h.spiel.art !== 'sau';
  return `<h3>Rückblick: der ${h.stich}. Stich</h3><p>${wer(h)}. ${da.length ? `${da.length === 3 ? 'Du bist zuletzt dran, das liegt schon' : 'Das liegt schon'}:` : 'Du spielst aus.'}</p>
${da.length ? `<div class="rkarten">${da.map((k, i) => `<figure>${karte(k)}<figcaption>${SPIELER[(h.tisch.von + i) % 4]}</figcaption></figure>`).join('')}</div>` : ''}
<h4>${h.art === 'augen' ? `Augen, die ${allein ? 'du' : 'ihr'} am Ende im Schnitt ${allein ? 'hast' : 'habt'}` : 'So oft gewinnst du'}</h4>${wahlZeile(h.best, 'Besser', zahl(h.bild.best), 'gut')}${wahlZeile(h.wahl, 'Deine Karte', zahl(h.bild.wahl), 'schlecht')}
<p>${warum(h).join(' ')}</p><p class="mut">Gezählt in ausgedachten Verteilungen, die zu allem passen, was du sehen konntest. Alle spielen dabei so gut weiter wie die starken Bots, auch du.</p>${anders ? '' : '<p class="mut">Zum Üben gemerkt: Reiter „Rätsel“, „Deine Fehler“.</p>'}
<div class="akt"><button id="f-nochmal" class="haupt">Ab hier nochmal spielen</button><button id="f-anders" aria-pressed="${!!anders}">${anders ? '✓ Gemerkt: Siehst du anders' : 'Sehe ich anders'}</button></div>${bisher}`;
}

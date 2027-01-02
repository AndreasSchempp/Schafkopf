// Namen und Sätze für die Oberfläche.
import { FARBEN } from '../karten.js';
import { truempfe } from '../regeln.js';
import { freund } from '../bots/regel.js';

export const FN = { E: 'Eichel', G: 'Gras', H: 'Herz', S: 'Schellen' };
export const WN = { O: 'Ober', U: 'Unter', A: 'Sau', Z: 'Zehn', K: 'König', 9: 'Neun', 8: 'Acht', 7: 'Sieben' };
export const REIHE = ['O', 'U', 'A', 'Z', 'K', '9', '8', '7'];
export const SPIELER = ['Du', 'Resi', 'Xaver', 'Vroni'];
const ARTEN = { wenz: 'Wenz', geier: 'Geier', ramsch: 'Ramsch', kreuz: 'Über Kreuz' };

export const kartenName = (k) => `${FN[k[0]]}-${WN[k[1]]}`;
/** Cent mit Vorzeichen und echtem Minuszeichen. */
export const sg = (v) => { const r = Math.round(v); return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r)}`; };

/** "Eichel-Solo", "Wenz-Tout", "Sauspiel auf die Gras-Sau"; ohne Farbe allgemeiner. */
export function spielName({ art, farbe = '', zusatz = '' }) {
  if (zusatz === 'sie') return 'Sie';
  const tout = zusatz === 'tout' ? '-Tout' : '';
  if (art === 'sau') return farbe ? `Sauspiel auf die ${FN[farbe]}-Sau` : 'Sauspiel';
  if (art === 'solo') return `${farbe ? `${FN[farbe]}-` : ''}Solo${tout}`;
  if (art === 'fwenz') return `${farbe ? `${FN[farbe]}-` : ''}Farbwenz${tout}`;
  return ARTEN[art] + tout;
}

/** "ein Solo", "einen Wenz", "eine Sau" */
export const einSpiel = (s) => (s.art === 'sau' ? 'eine Sau' : `${['solo'].includes(s.art) || s.zusatz === 'sie' ? 'ein' : 'einen'} ${spielName(s)}`);

/** Was jemand beim Ansagen sagt. ansagen = alles davor, denn der Zweite sagt "I a". */
export function ansageText({ art, spiel }, ansagen = []) {
  if (art === 'will') return ansagen.some((a) => a.art === 'will') ? 'I a!' : 'I dad spuin';
  if (art === 'selber') return 'I spui selber!';
  if (art === 'hoeher') return `I hätt ${spiel.art === 'solo' || spiel.zusatz === 'sie' ? 'a' : 'an'} ${spielName(spiel)}!`;
  if (art === 'spiel') return spiel.art === 'sau' ? `Auf die ${FN[spiel.farbe]}-Sau!` : `${spielName(spiel)}!`;
  return 'Weiter';
}

/** Trümpfe zuerst, dann die Farben. Ohne Spiel gilt Herz als Trumpf. */
export function ordneHand(hand, spiel) {
  const tr = truempfe(spiel ?? { art: 'ramsch' });
  const reihe = ['A', 'Z', 'K', 'O', 'U', '9', '8', '7'];
  const rang = (k) => (tr.includes(k) ? tr.indexOf(k) : 100 + FARBEN.indexOf(k[0]) * 10 + reihe.indexOf(k[1]));
  return [...hand].sort((a, b) => rang(a) - rang(b));
}

/**
 * Wer gehört zu mir? Je Platz true, false oder null (noch offen).
 * Nutzt nur die eigene Sicht: Vor der Rufsau steht hier also nur, was ich selbst schon wissen kann.
 */
export function seiten(sicht) {
  const { platz, spiel } = sicht;
  if (!spiel) return [null, null, null, null];
  const s = [0, 1, 2, 3].map((p) => freund(sicht, p));
  if (spiel.art === 'sau') {
    // Zwei gegen zwei: Ist der Partner oder sind beide Gegner klar, steht auch der Rest fest.
    if (s.some((x, p) => x && p !== platz)) return s.map((x) => x ?? false);
    if (s.filter((x) => x === false).length === 2) return s.map((x) => x ?? true);
  }
  return s;
}

/** Die zwei Mannschaften aus meiner Sicht: { wir, die, notiz }; null, wenn jeder für sich spielt. "?" = noch geheim. */
export function teams(sicht) {
  const { spiel, spieler, partei } = sicht;
  if (!spiel || spiel.art === 'ramsch') return null;
  const s = seiten(sicht);
  const namen = (x) => SPIELER.filter((_, p) => s[p] === x);
  if (!s.includes(null)) {
    const allein = (l) => (l.length === 1 ? `${l[0]} allein` : l.length === 2 ? l.join(' + ') : l.join(', '));
    const heimlich = spiel.art === 'sau' && !partei && sicht.binPartei && spieler !== 0;
    return { wir: allein(namen(true)), die: allein(namen(false)), notiz: heimlich ? `Nur du weißt es: Du hast die ${FN[spiel.farbe]}-Sau.` : '' };
  }
  const notiz = `? hat die ${FN[spiel.farbe]}-Sau`;
  return spieler === 0 ? { wir: 'Du + ?', die: 'die anderen zwei', notiz } : { wir: 'Du + Partner', die: `${SPIELER[spieler]} + ?`, notiz };
}

const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);

/** Ergebnis in zwei Teilen: Überschrift und Begründung. */
export function ergebnisText(sicht) {
  const { ergebnis: e, spiel, spieler } = sicht;
  if (e.neuGeben) return { titel: 'Neu geben', text: 'Alle haben gepasst.' };
  const namen = e.gewinner.map((p) => SPIELER[p]);
  const gewinnt = e.gewinner.includes(0);
  const titel = `Du ${gewinnt ? 'gewinnst' : 'verlierst'} ${Math.abs(e.betraege[0])} Cent`;
  if (spiel.art === 'ramsch') {
    if (e.durchmarsch) return { titel, text: `Durchmarsch: ${namen[0]} ${e.gewinner[0] === 0 ? 'hast' : 'hat'} alle Stiche gemacht.` };
    const p = [0, 1, 2, 3].find((i) => !e.gewinner.includes(i));
    const jf = e.jungfrauen ? ` Jungfrauen: ${e.jungfrauen}, das verdoppelt ${e.jungfrauen === 2 ? 'zweimal' : 'einmal'}.` : '';
    return { titel, text: `Ramsch: ${SPIELER[p]} ${p === 0 ? 'hast' : 'hat'} mit ${e.augen[p]} Augen am meisten.${jf}` };
  }
  if (spiel.zusatz === 'sie') return { titel, text: `${SPIELER[spieler]} ${spieler === 0 ? 'hast' : 'hat'} alle Ober und Unter: ein Sie!` };
  const seite = e.gewinner.includes(e.partei[0]) ? e.augenPartei : 120 - e.augenPartei;
  const extra = [];
  if (e.stufen) extra.push(e.stufen === 2 ? 'schwarz' : 'Schneider');
  if (mehrLaufende(sicht)) extra.push(`${e.laufende} Laufende`);
  if (e.geklopft) extra.push('geklopft');
  if (e.stoss) extra.push(e.retour ? 'Stoß und Retour' : 'Stoß');
  const wer = namen.length === 1 && gewinnt ? 'Du gewinnst' : `${und(namen)} ${namen.length === 1 ? 'gewinnt' : gewinnt ? 'gewinnt zusammen' : 'gewinnen'}`;
  if (spiel.zusatz === 'tout') {
    const verloren = sicht.stiche.findIndex((s) => s.gewinner !== spieler);
    const dazu = extra.length ? ` Dazu: ${und(extra)}.` : '';
    return { titel, text: verloren < 0 ? `${spielName(spiel)}: ${SPIELER[spieler]} ${spieler === 0 ? 'machst' : 'macht'} alle acht Stiche.${dazu}` : `${spielName(spiel)}: Der ${verloren + 1}. Stich geht an ${sicht.stiche[verloren].gewinner === 0 ? 'dich' : SPIELER[sicht.stiche[verloren].gewinner]}, damit ist der Tout verloren.${dazu}` };
  }
  return { titel, text: `${spielName(spiel)}: ${wer} mit ${seite} Augen.${extra.length ? ` Dazu: ${und(extra)}.` : ''}` };
}

/** Laufende, die Geld bringen: Die ersten sind je nach Spielart frei. */
function mehrLaufende({ ergebnis: e, spiel, regeln }) {
  const frei = ['wenz', 'geier', 'fwenz'].includes(spiel.art) ? regeln.freieLaufende.wg : regeln.freieLaufende.std;
  return Math.max(0, (e.laufende ?? 0) - frei);
}

/** Augen am Ende (beim Tout und Sie zählen nur Stiche): zwei Mannschaften, beim Ramsch jeder für sich. [{ name, augen, wir, sieg }] */
export function endstand({ ergebnis: e, spiel }) {
  if (e.neuGeben || spiel.zusatz) return [];
  if (spiel.art === 'ramsch') return SPIELER.map((name, p) => ({ name, augen: e.augen[p], wir: p === 0, sieg: e.gewinner.includes(p) }));
  const alle = [0, 1, 2, 3];
  const seite = (plaetze, augen) => ({ name: und(plaetze.map((p) => SPIELER[p])), augen, wir: plaetze.includes(0), sieg: e.gewinner.includes(plaetze[0]) });
  return [seite(e.partei, e.augenPartei), seite(alle.filter((p) => !e.partei.includes(p)), 120 - e.augenPartei)].sort((a, b) => b.wir - a.wir);
}

/** Wie kommt mein Betrag zustande? Erst zusammenzählen, dann malnehmen: [{ name, wert, mal }] */
export function rechenweg(sicht) {
  const { ergebnis: e, spiel, regeln } = sicht;
  if (e.neuGeben) return [];
  const t = regeln.tarife;
  const z = [{ name: spielName({ ...spiel, farbe: '', zusatz: '' }), wert: t[spiel.art] }];
  const mal = (name, wert) => z.push({ name, wert, mal: true });
  if (spiel.art === 'ramsch') {
    if (e.durchmarsch) mal('Durchmarsch', 2);
    else if (e.jungfrauen) mal(e.jungfrauen === 1 ? 'Jungfrau' : 'Jungfrauen', 2 ** e.jungfrauen);
  } else {
    if (!spiel.zusatz && e.stufen) z.push({ name: e.stufen === 2 ? 'schwarz' : 'Schneider', wert: e.stufen * t.step });
    if (mehrLaufende(sicht)) z.push({ name: `${e.laufende} Laufende`, wert: mehrLaufende(sicht) * t.lauf });
    if (spiel.zusatz) mal(spiel.zusatz === 'sie' ? 'Sie' : 'Tout', regeln.faktoren[spiel.zusatz]);
    if (e.geklopft) mal('geklopft', 2);
    if (e.stoss) mal('Stoß', 2);
    if (e.stoss && e.retour) mal('Retour', 2);
  }
  if (Math.abs(e.betraege[0]) === 3 * e.wert) mal(e.betraege[0] > 0 ? 'von jedem der drei' : 'an jeden der drei', 3);
  return z;
}

export const prozent = (x) => `${(100 * x).toFixed(1).replace('.', ',')} %`;
/** Gewinnquote aus n gespielten Runden. Aussichtslose Spiele hören früh auf: Kein Sieg in 100 Runden heißt nicht 0 %, sondern (zu 95 % sicher) unter 3 %. */
export const quoteText = (q, n) => (q === 0 ? `unter ${Math.max(1, Math.ceil(300 / n))} %` : n < 400 ? `etwa ${Math.max(1, Math.round(100 * q))} %` : prozent(q));

/**
 * Was raten wir aus den Zeilen von chancen().stand()? Liegen Weiter und ein eigenes Spiel gleichauf, muss das Spiel
 * mindestens jedes zweite Mal gewinnen. Sonst heißt es weiter. Ist das Spiel klar besser als Weiter, bleibt es auch unter 50 % der Rat.
 */
export function empfehlung(zeilen) {
  const da = zeilen.filter((z) => !z.weg);
  const weiter = da.find((z) => !z.aktion.spiel);
  const gut = (z) => !z.aktion.spiel || z.quote >= 0.5;
  const vorn = [da[0], ...da.slice(1).filter((z) => z.knapp)];
  if (!vorn.includes(weiter) || vorn.length === 1) return { top: da[0], knapp: vorn[1] ?? null };
  const [top, knapp] = vorn.filter(gut);
  return { top, knapp: knapp ?? null };
}

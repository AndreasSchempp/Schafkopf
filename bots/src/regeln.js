// Reine Regel-Funktionen ohne Spielzustand.
// Ein Spiel ist { art, farbe, zusatz }: farbe = Trumpf (Solo/Farbwenz) oder Ruffarbe (Sauspiel),
// zusatz = '' | 'tout' | 'sie'.
import { FARBEN } from './karten.js';

export const OBER_UNTER = ['O', 'U'].flatMap((w) => FARBEN.map((f) => f + w));

const gemerkt = new Map();
const jeSpiel = new WeakMap();

/** Alle Trümpfe eines Spiels, stärkster zuerst. Wird sehr oft gebraucht, darum einmal berechnet und gemerkt. */
export function truempfe(spiel) {
  const schon = jeSpiel.get(spiel);
  if (schon) return schon;
  const name = `${spiel.art}/${spiel.farbe ?? ''}/${spiel.zusatz ?? ''}`;
  if (!gemerkt.has(name)) gemerkt.set(name, Object.freeze(berechneTruempfe(spiel)));
  if (Object.isFrozen(spiel)) jeSpiel.set(spiel, gemerkt.get(name));      // kann sich nicht mehr ändern
  return gemerkt.get(name);
}

function berechneTruempfe({ art, farbe, zusatz = '' }) {
  if (zusatz === 'sie') return [...OBER_UNTER];
  if (art === 'geier') return FARBEN.map((f) => f + 'O');
  const unter = FARBEN.map((f) => f + 'U');
  if (art === 'wenz') return unter;
  if (art === 'fwenz') return [...unter, ...['A', 'Z', 'K', 'O', '9', '8', '7'].map((w) => farbe + w)];
  const trumpf = art === 'solo' ? farbe : 'H';     // Sauspiel, Ramsch, Über Kreuz: Herz
  return [...OBER_UNTER, ...['A', 'Z', 'K', '9', '8', '7'].map((w) => trumpf + w)];
}

/** Was bedient werden muss: 'T' für Trumpf, sonst die Farbe. */
export const gruppe = (karte, spiel) => (truempfe(spiel).includes(karte) ? 'T' : karte[0]);

/** Index der Karte, die den Stich macht. */
export function stichGewinner(karten, spiel) {
  const tr = truempfe(spiel);
  const reihe = ['A', 'Z', 'K', 'O', 'U', '9', '8', '7'];
  const staerke = (k) => {
    if (tr.includes(k)) return 100 - tr.indexOf(k);
    return k[0] === karten[0][0] ? 50 - reihe.indexOf(k[1]) : 0;
  };
  let best = 0;
  for (let i = 1; i < karten.length; i++) if (staerke(karten[i]) > staerke(karten[best])) best = i;
  return best;
}

/** Ruffarben, die mit diesem Blatt erlaubt sind: nicht Herz, Sau fehlt, aber eine andere Karte ist da. */
export function rufbar(hand) {
  return ['E', 'G', 'S'].filter((f) => !hand.includes(f + 'A')
    && hand.some((k) => gruppe(k, { art: 'sau', farbe: f }) === f));
}

/** Karten, die jetzt gespielt werden dürfen. stich = bereits gelegte Karten. */
export function erlaubteKarten(hand, stich, spiel, regeln, davongelaufen = false) {
  const ruf = spiel.art === 'sau' ? spiel.farbe + 'A' : null;
  const gebunden = ruf && hand.includes(ruf) && !davongelaufen;
  const inRuffarbe = (k) => gruppe(k, spiel) === spiel.farbe;

  if (!stich.length) {
    if (!gebunden) return [...hand];
    const { an, abKarten } = regeln.davonlaufen;
    if (an && hand.filter(inRuffarbe).length >= abKarten) return [...hand];
    return hand.filter((k) => k === ruf || !inRuffarbe(k));
  }
  const verlangt = gruppe(stich[0], spiel);
  if (gebunden && verlangt === spiel.farbe) return [ruf];           // gesucht: Sau muss fallen
  const passend = hand.filter((k) => gruppe(k, spiel) === verlangt);
  if (passend.length) return passend;
  const ohneRuf = gebunden ? hand.filter((k) => k !== ruf) : hand;  // Rufsau nicht abwerfen
  return ohneRuf.length ? [...ohneRuf] : [...hand];
}

/** Rang für das Überbieten: höher sticht. */
export function rang({ art, zusatz = '' }, regeln) {
  if (zusatz === 'sie') return 100;
  return regeln.rangfolge.indexOf(art) + (zusatz === 'tout' ? 50 : 0);
}

/** Alle Spiele, die man mit diesem Blatt ansagen darf. */
export function ansagbar(hand, regeln) {
  const e = regeln.erlaubt;
  const aus = [];
  if (e.sau) for (const farbe of rufbar(hand)) aus.push({ art: 'sau', farbe, zusatz: '' });
  for (const zusatz of ['', 'tout']) {
    for (const art of ['geier', 'wenz']) if (e[art]) aus.push({ art, farbe: '', zusatz });
    for (const art of ['fwenz', 'solo']) if (e[art]) for (const farbe of FARBEN) aus.push({ art, farbe, zusatz });
  }
  if (e.solo && OBER_UNTER.every((k) => hand.includes(k))) aus.push({ art: 'solo', farbe: '', zusatz: 'sie' });
  return aus;
}

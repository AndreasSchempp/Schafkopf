// Stammtisch-Sprüche der Bots. Reine Unterhaltung, ohne Einfluss auf das Spiel.
// Eisernes Gesetz auch hier: Ein Spruch darf nur auf Offenes reagieren (gelegte Karten, Ansagen, Ergebnis),
// nie auf Handkarten oder darauf, wer heimlich zu wem gehört. Darum kommt nur oeffentlich(sicht) hier herein.
import { augen } from '../karten.js';
import { truempfe } from '../regeln.js';

/** Platzhalter: {Der} wird zu Der/Die, {N} zum Namen. Neue Sprüche einfach dazuschreiben, höchstens 40 Zeichen. */
export const SPRUECHE = {
  weiter: ['Weiter', 'Weiter', 'Weiter', 'I bin weiter', 'Nix für mi', 'Ohne mi'],
  klopfen: ['Ich klopfe!', 'I klopf!', 'Klopf, klopf!'],
  // Der Spieler spielt Farbe statt Trumpf aus
  dorf: ['{Der} geht auf die Dörfer!', 'Oha, {N} geht auf die Dörfer!', 'Koa Trumpf mehr, {N}?'],
  dorfDu: ['Du gehst auf die Dörfer?', 'Auf die Dörfer? Schau, schau!', 'Hast koan Trumpf mehr?'],
  trumpf: ['Trumpf ist die Seele vom Spiel!', 'Runter mit de Trümpf!', 'So g’hört sich des: Trumpf!'],
  fremdTrumpf: ['Aha, da spielt wer Trumpf …', 'Trumpf? Interessant!', 'Wer spielt’n da Trumpf?'],
  rufsau: ['Da liegt’s ja, die Sau!', 'Jetzt wiss ma’s!', 'Sau g’sucht, Sau g’funden!'],
  gestochen: ['Pfiat di, Sau!', 'G’stocha is g’stocha!', 'Die arme Sau!', 'Des hat weh doa!'],
  alter: ['Der Alte haut nei!', 'Gega den Alten hilft nix!', 'Höher geht’s ned!'],
  fett: ['Der is fett!', 'Des schmeckt!', 'Da is was drin!', 'So a Stich macht satt!', 'Mahlzeit!'],
  leer: ['Lauter Luft!', 'Vui Lärm um nix!', 'Davon werd koana satt!', 'Der zählt gar nix!'],
  ramschStich: ['Nimm’s nur mit!', 'Vergelt’s Gott!', 'Besser du als i!'],
  // Nach dem Spiel
  schwarz: ['Schwarz wie die Füße!', 'Schwarz wie die Nacht!', 'Ned oan Stich! Ned oan!'],
  schneider: ['Schneider!', 'Schneider san’s aa no!', 'Ned amoi aus’m Schneider!'],
  sechzig: ['Mit sechzig is verlorn!', 'Oa Aug’ hat g’fehlt!'],
  knapp: ['Des war knapp!', 'Da hat’s g’raschelt!', 'Auf Messers Schneide!'],
  teuer: ['Des werd teuer!', 'Zahltag!', 'Geld her!', 'Da scheppert’s im Beutel!'],
  ramsch: ['Ramsch is koa Schand!', 'Oan dawischt’s immer!', 'Hätt ma halt g’spielt!'],
  durchmarsch: ['Durchmarsch! Respekt!', 'Alle Stich! Sauber!'],
  sie: ['A Sie! Des rahm ma ei!', 'Des glaubt uns koana!'],
  gewonnen: ['So geht Schafkopf!', 'G’lernt is g’lernt!', 'Dankschön, der Nächste!', 'Passt scho!'],
  verloren: ['I zahl’s ja scho!', 'De Kartn mögn mi ned!', 'Nächstes Mal, wart’s ab!'],
};

const DER = ['', 'Die', 'Der', 'Die'];         // Resi, Xaver, Vroni
const NAMEN = ['Du', 'Resi', 'Xaver', 'Vroni'];
const BOTS = [1, 2, 3];
const ohne = (p) => BOTS.filter((b) => b !== p);

/** Nur was jeder am Tisch sieht. Hand und eigene Partei bleiben draußen. */
export const oeffentlich = ({ spiel, spieler, partei, stiche, stich, ergebnis }) => ({ spiel, spieler, partei, stiche, stich, ergebnis });

/** Wozu könnte gerade jemand etwas sagen? Das Wichtigste zuerst: { art, chance, sprecher, ueber }. */
export function anlaesse(lage) {
  return lage.ergebnis ? nachSpiel(lage) : lage.stich?.karten.length ? beimAusspielen(lage) : nachStich(lage);
}

function beimAusspielen({ spiel, spieler, partei, stich }) {
  if (stich.karten.length !== 1 || !['sau', 'solo'].includes(spiel.art)) return [];
  const p = stich.von;
  const trumpf = truempfe(spiel).includes(stich.karten[0]);
  if (p === spieler) {
    if (trumpf) return [{ art: 'trumpf', chance: 0.1, sprecher: BOTS }];
    return [{ art: p === 0 ? 'dorfDu' : 'dorf', chance: 0.5, sprecher: ohne(p), ueber: p }];
  }
  return trumpf && spiel.art === 'sau' && !partei ? [{ art: 'fremdTrumpf', chance: 0.2, sprecher: ohne(p) }] : [];
}

function nachStich({ spiel, stiche }) {
  const s = stiche.at(-1);
  if (!s || !spiel) return [];
  const tr = truempfe(spiel);
  const summe = augen(s.karten);
  const siegerkarte = s.karten[(s.gewinner - s.von + 4) % 4];
  const l = [];
  const dazu = (art, chance, sprecher = BOTS) => l.push({ art, chance, sprecher });
  if (spiel.art === 'sau' && s.karten.includes(`${spiel.farbe}A`)) dazu('rufsau', 0.35);
  if (s.karten[0][1] === 'A' && !tr.includes(s.karten[0]) && tr.includes(siegerkarte)) dazu('gestochen', 0.4);
  if (spiel.art === 'ramsch') { if (summe >= 12) dazu('ramschStich', 0.3, ohne(s.gewinner)); return l; }
  if (summe >= 25) dazu('fett', 0.3);
  if (siegerkarte === tr[0]) dazu('alter', 0.12);
  if (summe === 0) dazu('leer', 0.3);
  return l;
}

function nachSpiel({ spiel, ergebnis: e }) {
  if (e.neuGeben) return [];
  const sieger = BOTS.filter((p) => e.gewinner.includes(p));
  const sprecher = sieger.length ? sieger : BOTS;
  const l = [];
  const dazu = (art, wer = sprecher) => l.push({ art, chance: ['gewonnen', 'verloren'].includes(art) ? 0.25 : 0.7, sprecher: wer });
  if (spiel.zusatz === 'sie') dazu('sie', BOTS);
  else if (spiel.art === 'ramsch') dazu(e.durchmarsch ? 'durchmarsch' : 'ramsch', e.durchmarsch ? BOTS : sprecher);
  else {
    if (e.stufen === 2) dazu('schwarz');
    else if (e.stufen === 1) dazu('schneider');
    else if (spiel.art !== 'kreuz' && !spiel.zusatz && e.augenPartei === 60) dazu('sechzig');
    else if (!spiel.zusatz && Math.abs(e.augenPartei - 60) <= 5) dazu('knapp', BOTS);
    if (Math.max(...e.betraege.map(Math.abs)) >= 100 && sieger.length) dazu('teuer');
    dazu(sieger.length ? 'gewonnen' : 'verloren');
  }
  return l;
}

const aus = (liste, zufall) => liste[Math.floor(zufall() * liste.length)];

/** Ein Satz aus einer Liste; was in "schon" steht, kommt erst wieder, wenn alles andere dran war. */
export function satz(art, { ueber = 0, zufall = Math.random, schon = [] } = {}) {
  const alle = SPRUECHE[art];
  const neu = alle.filter((t) => !schon.includes(t));
  const vorlage = aus(neu.length ? neu : alle, zufall);
  schon.push(vorlage);
  if (schon.length > 25) schon.shift();
  return vorlage.replaceAll('{Der}', DER[ueber]).replaceAll('{N}', NAMEN[ueber]);
}

/** Vielleicht sagt jemand etwas: { platz, text } oder null. */
export function spruch(sicht, { zufall = Math.random, schon = [] } = {}) {
  for (const a of anlaesse(oeffentlich(sicht))) {
    if (zufall() < a.chance) return { platz: aus(a.sprecher, zufall), text: satz(a.art, { ueber: a.ueber, zufall, schon }) };
  }
  return null;
}

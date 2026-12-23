// Lohnt sich ein Solo? Jede Kartenverteilung wird zweimal gespielt: einmal mit erzwungenem Solo,
// einmal ohne (der Bot darf dann nur Sauspiel oder weiter). Der Unterschied zeigt, was das Solo wirklich bringt.
// Ausgespielt wird von Regel-Bots, die wie immer nur ihre eigene Sicht bekommen.
import { DECK, geben, zufall } from './karten.js';
import { ansagbar, gruppe } from './regeln.js';
import { regelnMit } from './konfig.js';
import { Spiel, spieleDurch } from './spiel.js';
import { REGEL_SPIELWEISE, regelBot } from './bots/regel.js';
import { blattpunkte } from './bots/blatt.js';

export const SOLOARTEN = ['solo', 'wenz', 'geier'];
const NIE = 999;
const normal = regelBot();
const ohneSolo = regelBot({ spielweise: { schwellen: { solo: NIE, wenz: NIE, geier: NIE, fwenz: NIE, tout: NIE } } });
const nurWeiter = (s, o) => (s.phase === 'ansage' ? o.find((x) => x.art === 'weiter') : normal(s, o));
// Klopfen bleibt aus: Es würde beide Seiten des Vergleichs verdoppeln und nur Rauschen bringen.
const OHNE_KLOPFEN = { klopfen: { an: false } };

/** stufen: 1 = der Verlierer ist Schneider, 2 = er ist schwarz. */
const ausgang = (e, platz) => ({ cent: e.betraege[platz], gewonnen: e.gewinner.includes(platz), stufen: e.stufen ?? 0 });

/** Platz 0 bis 3 = Sitz ab Vorhand (Geber ist immer Platz 3). */
function mitSpiel(haende, platz, spiel) {
  const sagtAn = (s, o) => (s.phase === 'ansage' ? { art: 'spiel', spiel } : normal(s, o));
  const e = spieleDurch(new Spiel({ haende, geber: 3, regeln: OHNE_KLOPFEN }), [0, 1, 2, 3].map((p) => (p === platz ? sagtAn : nurWeiter)));
  return ausgang(e, platz);
}

function ohneSpiel(haende, platz, ich = ohneSolo) {
  const s = new Spiel({ haende, geber: 3, regeln: OHNE_KLOPFEN });
  const e = spieleDurch(s, [0, 1, 2, 3].map((p) => (p === platz ? ich : normal)));
  // selbst: Ich habe mein Sauspiel wirklich bekommen, niemand hat mich überboten
  return { ...ausgang(e, platz), selbst: s.sicht(platz).spieler === platz };
}

/**
 * Nur die Ansagerunde: Komme ich mit diesem Spiel ans Spiel? Die anderen sagen an wie immer und kennen nur ihr Blatt.
 * 'ich' = ja, 'vorher' = vor mir hat schon jemand gleich hoch oder höher angesagt, 'nachher' = danach überboten.
 * Ohne spiel sage ich weiter: 'vorher' / 'nachher' = wer dann spielt, sitzt vor oder nach mir, 'ramsch' = keiner spielt.
 */
export function ansagerunde(haende, platz, spiel = null) {
  const s = new Spiel({ haende, geber: 3, regeln: OHNE_KLOPFEN });
  let gesagt = false;
  while (s.sicht(platz).phase === 'ansage') {
    const p = s.amZug;
    const o = s.optionen();
    let a = p === platz ? o.find((x) => x.art === 'weiter') : normal(s.sicht(p), o);
    const meins = p === platz && spiel && o.find((x) => x.spiel && x.spiel.art === spiel.art && x.spiel.farbe === spiel.farbe && !x.spiel.zusatz);
    if (meins) { a = meins; gesagt = true; }
    s.zug(p, a);
  }
  const { spieler } = s.sicht(platz);
  if (spieler === null) return 'ramsch';
  if (spieler === platz) return 'ich';
  if (spiel) return gesagt ? 'nachher' : 'vorher';
  return spieler < platz ? 'vorher' : 'nachher';
}
const leereWege = () => ({ ich: 0, vorher: 0, nachher: 0, ramsch: 0 });

/** Das beste Spiel dieser Art für ein Blatt (beim Solo also die beste Farbe). */
export function bestesSpiel(hand, art) {
  return ansagbar(hand, regelnMit()).filter((s) => s.art === art && !s.zusatz)
    .reduce((a, b) => (a && blattpunkte(hand, a) >= blattpunkte(hand, b) ? a : b), null);
}

/** Was man am Tisch zählen kann. Solo: Trümpfe und Ober; Wenz/Geier: Trümpfe und Sauen. */
export function merkmale(hand, spiel) {
  const zahl = (f) => hand.filter(f).length;
  const sauen = zahl((k) => k[1] === 'A' && !(spiel.art === 'solo' && k[0] === spiel.farbe));
  if (spiel.art === 'wenz') return { x: zahl((k) => k[1] === 'U'), y: sauen };
  if (spiel.art === 'geier') return { x: zahl((k) => k[1] === 'O'), y: sauen };
  return { x: zahl((k) => 'OU'.includes(k[1]) || k[0] === spiel.farbe), y: zahl((k) => k[1] === 'O') };
}

const leer = () => ({ n: 0, gewonnen: 0, cent: 0, ohne: 0, quadrat: 0 });
/** Ausgänge getrennt gezählt: sieg[1] = Sieg mit Schneider ohne schwarz, sieg[2] = schwarz. Zusammen ergibt alles n. */
const leereAusgaenge = () => ({ n: 0, sieg: [0, 0, 0], niederlage: [0, 0, 0] });
const zaehleAusgang = (a, x) => { a.n++; a[x.gewonnen ? 'sieg' : 'niederlage'][x.stufen]++; };
const anteile = ({ n, sieg, niederlage }) => (n ? { n, sieg: sieg.map((x) => x / n), niederlage: niederlage.map((x) => x / n) } : null);
function zaehle(g, mit, ohne) {
  g.n++; g.gewonnen += mit.gewonnen ? 1 : 0; g.cent += mit.cent; g.ohne += ohne; g.quadrat += (mit.cent - ohne) ** 2;
}
/** Mittelwerte; fehler = Standardfehler des Vorteils (etwa: um so viel kann er durch Zufall danebenliegen). */
export function mittel({ n, gewonnen, cent, ohne, quadrat }) {
  const vorteil = (cent - ohne) / n;
  return {
    n, quote: gewonnen / n, cent: cent / n, ohne: ohne / n, vorteil,
    fehler: n > 1 ? Math.sqrt(Math.max(0, quadrat / n - vorteil ** 2) / (n - 1)) : null,
  };
}

/** Ab hier lohnt es sich hinzuschauen, darunter ist das Spiel praktisch immer verloren. */
const AB_PUNKTE = { solo: 8, wenz: 6, geier: 6 };
const AB_TRUEMPFE = { solo: 5, wenz: 1, geier: 1 };

/**
 * Rohsummen für eine Spielart, nach Blattpunkten, zählbaren Merkmalen und Sitz.
 * Jede Gruppe nimmt die ersten proGruppe passenden Blätter, egal wie gut sie sonst sind. So sind häufige
 * Gruppen nicht unnötig teuer, und keine wird dadurch geschönt, dass schwache Blätter fehlen.
 */
export function soloAuswertung(art, { gegeben = 1000, proGruppe = 800, start = 1 } = {}) {
  const schwelle = REGEL_SPIELWEISE.schwellen[art];
  const aus = { art, gegeben, schwelle, ansagewuerdig: 0, punkte: {}, merkmale: {}, sitz: {} };
  for (let i = 0; i < gegeben; i++) {
    const haende = geben(zufall(start + i));
    const platz = i % 4;
    const hand = haende[platz];
    const spiel = bestesSpiel(hand, art);
    const p = Math.floor(blattpunkte(hand, spiel) * 2) / 2;
    const m = merkmale(hand, spiel);
    const gruppen = [];
    if (p >= AB_PUNKTE[art]) gruppen.push(aus.punkte[p] ??= leer());
    if (m.x >= AB_TRUEMPFE[art]) gruppen.push(aus.merkmale[`${m.x}/${m.y}`] ??= leer());
    if (p >= schwelle) { aus.ansagewuerdig++; gruppen.push(aus.sitz[platz] ??= leer()); }
    const offen = gruppen.filter((g) => g.n < proGruppe);
    if (!offen.length) continue;
    const mit = mitSpiel(haende, platz, spiel);
    const ohne = ohneSpiel(haende, platz).cent;
    for (const g of offen) zaehle(g, mit, ohne);
  }
  return aus;
}

/** Was der Bot mit diesem Blatt macht, wenn er kein Solo spielen darf: ein Sauspiel oder null (weiter). */
export function ohneAnsage(hand) {
  const optionen = [{ art: 'weiter' }, ...ansagbar(hand, regelnMit()).filter((s) => s.art === 'sau').map((spiel) => ({ art: 'spiel', spiel }))];
  return ohneSolo({ phase: 'ansage', hand }, optionen).spiel ?? null;
}

/** Die beste Sau zum Rufen, auch wenn der Bot mit diesem Blatt lieber weiter sagt; null, wenn keine rufbar ist. */
export function besterRuf(hand) {
  const wert = (s) => blattpunkte(hand, s) - 0.01 * hand.filter((k) => gruppe(k, s) === s.farbe).length;
  return ohneAnsage(hand) ?? ansagbar(hand, regelnMit()).filter((s) => s.art === 'sau' && !s.zusatz).reduce((a, b) => (a && wert(a) >= wert(b) ? a : b), null);
}
const ruft = (ruf) => (s, o) => (s.phase === 'ansage' ? o.find((x) => x.spiel?.art === 'sau' && x.spiel.farbe === ruf.farbe && !x.spiel.zusatz) ?? o.find((x) => x.art === 'weiter') : normal(s, o));

/**
 * Prüft ein Blatt Runde für Runde. Die 24 fremden Karten werden jedes Mal neu verteilt: Es zählt nur,
 * was man am Tisch auch wissen kann. kurz = aussichtslose Solospiele (unter 10 % nach 100 Runden) nicht weiter ausspielen.
 * So kann eine Seite Zwischenstände zeigen, ohne zu blockieren.
 */
export function blattPruefer(hand, { sitz = 0, start = 1, kurz = false } = {}) {
  if (hand.length !== 8 || new Set(hand).size !== 8 || !hand.every((k) => DECK.includes(k))) {
    throw new Error('Ein Blatt braucht 8 verschiedene Karten, z. B. "EO GO HU EU EA EZ EK GA"');
  }
  if (![0, 1, 2, 3].includes(sitz)) throw new Error('sitz muss 0 (Vorhand) bis 3 (Geber) sein');
  const rnd = zufall(start);
  const fremde = DECK.filter((k) => !hand.includes(k));
  const spiele = SOLOARTEN.map((art) => bestesSpiel(hand, art));
  const summen = spiele.map(leer);
  const ausgaenge = spiele.map(leereAusgaenge);
  const sauspiel = leereAusgaenge();
  const ruf = besterRuf(hand);
  const freiwillig = !!ohneAnsage(hand);  // Der Bot würde selbst rufen, sonst wird das Sauspiel nur zum Vergleich gespielt
  const gerufen = leer();                 // eigenes Sauspiel gegen "weiter", nur Runden, in denen ich es bekomme
  const fremd = { n: 0, cent: 0 };        // Runden, in denen ein anderer spielt, obwohl ich rufen wollte
  let runden = 0;
  let ohneSumme = 0;
  const wege = spiele.map(leereWege);     // je Solospiel: Wie ging die Ansagerunde aus?
  const wegeRuf = leereWege();
  const wegeWeiter = leereWege();
  const teile = (w) => Object.fromEntries(Object.entries(w).map(([k, x]) => [k, x / runden]));
  return {
    runde() {
      const rest = [...fremde];
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      const haende = [0, 1, 2, 3].map((p) => (p === sitz ? [...hand] : rest.splice(0, 8)));
      const ohne = ohneSpiel(haende, sitz);
      runden++;
      ohneSumme += ohne.cent;
      wegeWeiter[ansagerunde(haende, sitz)]++;
      if (ruf) wegeRuf[ansagerunde(haende, sitz, ruf)]++;
      if (ruf && !(kurz && !freiwillig && gerufen.n >= 100 && gerufen.gewonnen < 0.1 * gerufen.n)) {
        const mit = freiwillig ? ohne : ohneSpiel(haende, sitz, ruft(ruf));
        if (mit.selbst) {
          zaehleAusgang(sauspiel, mit);
          zaehle(gerufen, mit, freiwillig ? ohneSpiel(haende, sitz, nurWeiter).cent : ohne.cent);
        } else { fremd.n++; fremd.cent += mit.cent; }
      }
      spiele.forEach((s, i) => {
        const weg = ansagerunde(haende, sitz, s);
        wege[i][weg]++;
        if (kurz && summen[i].n >= 100 && summen[i].gewonnen < 0.1 * summen[i].n) return;
        if (weg !== 'ich') return;               // ein anderer spielt: Meine Ansage ändert dann fast nichts
        const mit = mitSpiel(haende, sitz, s);
        zaehle(summen[i], mit, ohne.cent);
        zaehleAusgang(ausgaenge[i], mit);
      });
    },
    /** Je Solospiel nur die Runden, in denen ich es bekomme (n). weg = Anteile der Ansagerunde über alle Runden. */
    ergebnis: () => spiele.map((spiel, i) => ({ spiel, ...mittel(summen[i]), ausgang: anteile(ausgaenge[i]), weg: teile(wege[i]) })),
    /** Alle Runden ohne eigenes Solo: Cent im Schnitt und wer spielt, wenn ich weiter sage. */
    gesamt: () => ({ n: runden, ohne: ohneSumme / runden, weg: teile(wegeWeiter) }),
    /** Ausgänge des eigenen Sauspiels, nur Runden ohne Überbieten; null, wenn es nie dazu kam. */
    sauspiel: () => anteile(sauspiel),
    /**
     * Rufen oder weiter? cent = mein Sauspiel, ohne = "weiter" in denselben Runden, vorteil und fehler wie bei mittel().
     * fremd = Anteil der Runden, in denen ein anderer spielt, und was sie im Schnitt bringen. null, wenn ich nie dazu komme.
     * freiwillig = Der Bot würde mit diesem Blatt selbst rufen.
     */
    rufen: () => (gerufen.n ? { ruf, freiwillig, ...mittel(gerufen), weg: teile(wegeRuf), fremd: { anteil: fremd.n / (fremd.n + gerufen.n), cent: fremd.n ? fremd.cent / fremd.n : 0 } } : null),
  };
}

/** Dasselbe in einem Rutsch. */
export function blattPruefen(hand, { runden = 300, ...optionen } = {}) {
  const p = blattPruefer(hand, optionen);
  for (let r = 0; r < runden; r++) p.runde();
  return p.ergebnis();
}

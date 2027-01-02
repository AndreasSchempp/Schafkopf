// "Wie gut ist mein Blatt?" mitten in der Ansagerunde. Benutzt nur, was in der eigenen Sicht steht: meine Karten,
// wer geklopft hat und was schon angesagt wurde. Die fremden Karten werden immer wieder neu verteilt, und es zählen
// nur Verteilungen, bei denen die anderen genau so angesagt hätten. Danach wird jede meiner Möglichkeiten ausgespielt.
import { DECK, zufall } from './karten.js';
import { fuerSpiel, gleicheAnsage } from './bieten.js';
import { ansagbar } from './regeln.js';
import { Spiel } from './spiel.js';
import { regelBot } from './bots/regel.js';
import { besterRuf, bestesSpiel } from './auswertung.js';

const normal = regelBot();
const PROBE = 80;               // nach so vielen Runden fallen hoffnungslose Spiele weg

export function chancen({ platz, hand, vorhand, klopfer, ansagen, regeln, stile = [] }, { start = 1, gruendlich = false } = {}) {   // gruendlich (für Rätsel): jede rufbare Sau, und nichts fällt vorzeitig weg
  const geber = (vorhand + 3) % 4;
  const bots = [0, 1, 2, 3].map((p) => (stile[p] && p !== platz ? regelBot({ spielweise: stile[p] }) : normal));      // Mitspieler, deren Art man kennt
  const rnd = zufall(start);
  const fremde = DECK.filter((k) => !hand.includes(k));
  let streng = true;            // nur passende Verteilungen; bei sehr seltenen Ansagen geht das nicht
  let versuche = 0;
  let n = 0;
  let zeilen = null;            // je Möglichkeit: { aktion, n, cent, ich, gewonnen, plus, quadrat, weg }

  const verteile = () => {
    const rest = [...fremde];
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return [0, 1, 2, 3].map((p) => (p === platz ? [...hand] : rest.splice(0, 8)));
  };
  /** Spielt Klopfen und Ansagen nach wie gehört. null, wenn jemand mit diesen Karten etwas anderes gesagt hätte. */
  const nachspielen = (haende) => {
    const s = new Spiel({ haende, geber, regeln });
    const zuege = [];
    const zug = (a) => { zuege.push([s.amZug, a]); s.zug(s.amZug, a); };
    while (s.sicht(platz).phase === 'klopfen') zug({ art: s.amZug === klopfer ? 'klopfen' : 'weiter' });
    for (const x of ansagen) {
      const o = s.optionen();
      let a = s.amZug === platz ? null : bots[s.amZug](s.sicht(s.amZug), o);
      if (!a || !gleicheAnsage(a, x)) {
        if (a && streng) return null;
        a = o.find((y) => gleicheAnsage(y, x));
        if (!a) return null;
      }
      zug(a);
    }
    return { zuege, optionen: s.optionen() };
  };
  /** Meine Möglichkeiten: weiter und je Spielart das beste Spiel, soweit gerade noch erlaubt. */
  const auswahl = (optionen) => {
    const wunsch = [besterRuf(hand), ...['wenz', 'geier', 'solo'].map((art) => bestesSpiel(hand, art))].filter(Boolean);
    const alle = ansagbar(hand, regeln).filter((s) => fuerSpiel(s, optionen, regeln)?.art !== 'weiter' && fuerSpiel(s, optionen, regeln));
    const passt = (s) => s.zusatz === 'sie' || (gruendlich && s.art === 'sau') || wunsch.some((w) => s.art === w.art && s.farbe === w.farbe);
    const spiele = alle.filter((s) => s.zusatz !== 'tout' && passt(s));
    if (!spiele.length) spiele.push(...alle.filter(passt));                 // so hoch geboten, dass nur noch Tout reicht
    return [...optionen.filter((o) => o.art === 'weiter'), ...spiele.map((spiel) => ({ art: 'spiel', spiel }))]
      .map((aktion) => ({ aktion, n: 0, cent: 0, ich: 0, gewonnen: 0, plus: 0, quadrat: 0, weg: false }));
  };
  const ausspielen = (haende, zuege, aktion) => {
    const s = new Spiel({ haende, geber, regeln });
    for (const [p, a] of zuege) s.zug(p, a);
    while (!s.fertig) {
      const p = s.amZug;
      const o = s.optionen();
      const sicht = s.sicht(p);
      // Ich bleibe bei meinem Spiel, solange es hoch genug ist, sonst "weiter"
      const a = p === platz && sicht.phase === 'ansage' ? fuerSpiel(aktion.spiel ?? null, o, regeln) : null;
      s.zug(p, a ?? bots[p](sicht, o));
    }
    const e = s.ergebnis;
    const ich = aktion.art === 'spiel' && s.sicht(platz).spieler === platz;
    return { cent: e.betraege[platz], ich, gewonnen: ich && e.gewinner.includes(platz) };
  };

  return {
    /** Steht das Ergebnis schon früher fest? Dann ist nur noch eine Möglichkeit im Rennen. */
    klar: () => n >= 200 && zeilen.filter((z) => !z.weg).length < 2,
    /** Eine Verteilung. true, wenn sie gezählt hat. */
    runde() {
      versuche++;
      if (versuche > 3000 && n < versuche / 300) streng = false;
      const haende = verteile();
      const lage = nachspielen(haende);
      if (!lage) return false;
      zeilen ??= auswahl(lage.optionen);
      n++;
      let basis = null;                       // "weiter" oder, wenn ich spielen muss, die erste Möglichkeit
      for (const z of zeilen) {
        if (z.weg) continue;
        const x = ausspielen(haende, lage.zuege, z.aktion);
        basis ??= x.cent;
        z.n++; z.cent += x.cent; z.ich += x.ich; z.gewonnen += x.gewonnen;
        z.plus += x.cent - basis; z.quadrat += (x.cent - basis) ** 2;
      }
      if (n === PROBE && !gruendlich) {
        const st = zeilen.map((z) => z.cent / z.n);
        const best = Math.max(...st);
        zeilen.forEach((z, i) => { if (i && best - st[i] > 5 * fehler(z)) z.weg = true; });
      }
      return true;
    },
    /**
     * Beste Möglichkeit zuerst. cent = Schnitt über alle Runden, auch wenn mich noch jemand überbietet. So sind alle
     * Zeilen direkt vergleichbar. knapp = der Abstand zur besten ist kleiner als der Zufall.
     */
    stand() {
      const l = (zeilen ?? []).map((z) => ({
        aktion: z.aktion, n: z.n, cent: z.cent / z.n, ich: z.ich / z.n, quote: z.ich ? z.gewonnen / z.ich : null, fehler: fehler(z), weg: z.weg,
      })).sort((a, b) => a.weg - b.weg || b.cent - a.cent);
      return { n, streng, zeilen: l.map((z, i) => ({ ...z, knapp: i > 0 && !z.weg && l[0].cent - z.cent < 2 * Math.hypot(z.fehler, l[0].fehler) })) };
    },
  };
}
const fehler = ({ n, plus, quadrat }) => (n > 1 ? Math.sqrt(Math.max(0, quadrat / n - (plus / n) ** 2) / (n - 1)) : 0);

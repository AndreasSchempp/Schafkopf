// Vom Spielverlauf zum Geld. Die Formel entspricht gameValue/gameDeltas der Tabellen-App.
import { augen } from './karten.js';
import { truempfe } from './regeln.js';

const WG = ['wenz', 'geier', 'fwenz'];

/** Oberste Trümpfe ohne Lücke, die eine Seite hat (oder die ihr fehlen). blatt = Startkarten der Seite. */
export function laufende(blatt, spiel) {
  const tr = truempfe(spiel);
  const mit = blatt.includes(tr[0]);
  let n = 0;
  while (n < tr.length && blatt.includes(tr[n]) === mit) n++;
  return Math.min(n, spiel.art === 'wenz' || spiel.art === 'geier' ? 4 : 8);
}

/** Spielwert in Cent. e: { stufen, laufende, geklopft, stoss, retour, durchmarsch, jungfrauen } */
export function spielwert(spiel, e, regeln) {
  const t = regeln.tarife;
  if (spiel.art === 'ramsch') return t.ramsch * (e.durchmarsch ? 2 : 2 ** (e.jungfrauen ?? 0));
  const frei = WG.includes(spiel.art) ? regeln.freieLaufende.wg : regeln.freieLaufende.std;
  let v = t[spiel.art] + (spiel.zusatz ? 0 : (e.stufen ?? 0) * t.step) + Math.max(0, (e.laufende ?? 0) - frei) * t.lauf;
  if (spiel.zusatz) v *= regeln.faktoren[spiel.zusatz];
  return v * 2 ** ((e.geklopft ? 1 : 0) + (e.stoss ? 1 : 0) + (e.stoss && e.retour ? 1 : 0));
}

/** Wer steht bei gleichen Augen schlechter da? Mehr Stiche, dann mehr Trümpfe, dann höchster Trumpf. */
function schlechtester(gruppen, spiel) {
  const tr = truempfe(spiel);
  const kriterien = [
    (g) => augen(g.karten),
    (g) => g.stiche,
    (g) => g.karten.filter((k) => tr.includes(k)).length,
    (g) => -Math.min(99, ...g.karten.map((k) => tr.indexOf(k)).filter((i) => i >= 0)),
    (g) => g.letzter,                     // nur falls niemand einen Trumpf hat: letzter Stich verliert
  ];
  let rest = gruppen;
  for (const f of kriterien) {
    const max = Math.max(...rest.map(f));
    rest = rest.filter((g) => f(g) === max);
  }
  return rest[0];
}

const sammeln = (plaetze, stiche) => ({
  plaetze,
  karten: stiche.filter((s) => plaetze.includes(s.gewinner)).flatMap((s) => s.karten),
  stiche: stiche.filter((s) => plaetze.includes(s.gewinner)).length,
  letzter: stiche.findLastIndex((s) => plaetze.includes(s.gewinner)),
});

/**
 * Ergebnis eines fertigen Spiels.
 * stiche: [{ gewinner, karten }], haende: Startkarten je Platz, partei: Plätze der Spielerseite.
 */
export function auswerten({ spiel, partei, haende, stiche, geklopft, stoss, retour }, regeln) {
  const alle = [0, 1, 2, 3];
  // Einer gegen drei: der Einzelne bekommt oder zahlt dreifach. Zwei gegen zwei: jeder einfach.
  const zahlen = (gewinner, wert) => alle.map((p) => {
    const gewinnt = gewinner.includes(p);
    const allein = (gewinnt ? gewinner.length : 4 - gewinner.length) === 1;
    return (gewinnt ? 1 : -1) * wert * (allein ? 3 : 1);
  });

  if (spiel.art === 'ramsch') {
    const g = alle.map((p) => sammeln([p], stiche));
    const durch = g.find((x) => x.stiche === 8);
    const jungfrauen = durch ? 0 : g.filter((x) => x.stiche === 0).length;
    const e = { durchmarsch: !!durch, jungfrauen };
    const wert = spielwert(spiel, e, regeln);
    const einer = (durch ?? schlechtester(g, spiel)).plaetze[0];
    const gewinner = durch ? [einer] : alle.filter((p) => p !== einer);
    return { ...e, wert, gewinner, augen: g.map((x) => augen(x.karten)), betraege: zahlen(gewinner, wert) };
  }

  const kreuz = spiel.art === 'kreuz';
  const seiteA = kreuz ? [0, 2] : partei;
  const a = sammeln(seiteA, stiche);
  const b = sammeln(alle.filter((p) => !seiteA.includes(p)), stiche);
  const punkteA = augen(a.karten);
  let gewinntA;
  if (spiel.zusatz === 'sie') gewinntA = true;
  else if (spiel.zusatz === 'tout') gewinntA = a.stiche === 8;
  else if (kreuz && punkteA === 60) gewinntA = schlechtester([a, b], spiel) === b;   // wie Ramsch-Gleichstand
  else if (kreuz) gewinntA = punkteA > 60;
  else gewinntA = punkteA >= 61;

  const verlierer = gewinntA ? b : a;
  // Schneiderfrei ist die Spielerseite mit 31, die Gegenseite (und jede Seite bei Über Kreuz) mit 30 Augen.
  const frei = !kreuz && !gewinntA ? 31 : 30;
  let stufen = 0;
  if (!spiel.zusatz) stufen = verlierer.stiche === 0 ? 2 : augen(verlierer.karten) < frei ? 1 : 0;
  const e = {
    stufen, geklopft: !!geklopft, stoss: !!stoss, retour: !!retour,
    laufende: laufende(seiteA.flatMap((p) => haende[p]), spiel),
  };
  const wert = spielwert(spiel, e, regeln);
  const gewinner = gewinntA ? a.plaetze : b.plaetze;
  return { ...e, wert, gewinner: [...gewinner].sort(), partei: [...seiteA], augenPartei: punkteA, betraege: zahlen(gewinner, wert) };
}

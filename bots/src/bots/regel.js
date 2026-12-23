// Der Regel-Bot spielt nach Stammtisch-Faustregeln. Er merkt sich nichts selbst,
// sondern liest alles aus seiner Sicht: eigene Hand, offene Karten, Ansagen.
import { AUGEN, DECK, augen } from '../karten.js';
import { gruppe, stichGewinner, truempfe } from '../regeln.js';
import { blattpunkte } from './blatt.js';

/**
 * Einstellungen eines Bots. Schwellen sind Blattpunkte (siehe blatt.js): kleiner = spielt öfter.
 * Die Werte sind mit Tausenden Spielen gemessen, nicht geraten. Nur Klopfen und Stoß sind absichtlich strenger, damit sie etwas Besonderes bleiben.
 */
export const REGEL_SPIELWEISE = {
  mut: 0,                                                   // wird von allen Schwellen abgezogen
  schwellen: { sau: 6.5, geier: 9, wenz: 9, fwenz: 11.5, solo: 11, tout: 16, klopfen: 7, stoss: 9.5, retour: 12 },   // Klopfen ab 5 brächte 1 Cent je Spiel mehr, aber dann klopft in 3 von 4 Spielen jemand
  schmieren: true,                                          // dem Partner Augen geben
  suchen: true,                                             // als Gegner die Rufsau suchen
};

/** Fertige Charaktere zum Auswählen. */
export const CHARAKTERE = { vorsichtig: { mut: -1 }, normal: {}, mutig: { mut: 1 } };

export function regelBot({ spielweise = {} } = {}) {
  const w = pruefe(spielweise);
  return (sicht, optionen) => {
    if (optionen.length === 1) return optionen[0];
    if (sicht.phase === 'karte') {
      const karte = waehleKarte(sicht, optionen.map((o) => o.karte), w);
      return optionen.find((o) => o.karte === karte);
    }
    if (sicht.phase === 'ansage') return ansage(sicht, optionen, w);
    const art = optionen.find((o) => o.art !== 'weiter').art;
    const spiel = sicht.spiel ?? { art: 'sau', farbe: 'E', zusatz: '' };    // Klopfen: Herz als Trumpf annehmen
    const ja = blattpunkte(sicht.hand, spiel) >= w.schwellen[art] - w.mut;
    return optionen.find((o) => o.art === (ja ? art : 'weiter'));
  };
}

function pruefe(neu) {
  const std = REGEL_SPIELWEISE;
  const kontrolle = (vorgabe, werte, pfad) => {
    for (const [k, v] of Object.entries(werte)) {
      if (!Object.hasOwn(vorgabe, k)) throw new Error(`Unbekannte Spielweise: ${pfad}${k}`);
      if (typeof v !== typeof vorgabe[k] || v === null || Number.isNaN(v)) throw new Error(`Ungültiger Wert für ${pfad}${k}`);
    }
  };
  kontrolle(std, neu, '');
  kontrolle(std.schwellen, neu.schwellen ?? {}, 'schwellen.');
  return { ...std, ...neu, schwellen: { ...std.schwellen, ...neu.schwellen } };
}

/* ---------- Ansagen ---------- */

function ansage(sicht, optionen, w) {
  const sie = optionen.find((o) => o.spiel?.zusatz === 'sie');
  if (sie) return sie;
  const weiter = optionen.find((o) => o.art === 'weiter');
  const bewertet = optionen.filter((o) => o.spiel).map((o) => {
    const { art, farbe, zusatz } = o.spiel;
    let reserve = blattpunkte(sicht.hand, o.spiel) - w.schwellen[zusatz || art] + w.mut;
    // Beim Rufen lieber die Farbe mit wenigen Karten: Dann kann ich dort bald stechen.
    if (art === 'sau') reserve -= 0.01 * sicht.hand.filter((k) => gruppe(k, o.spiel) === farbe).length;
    return { o, reserve, hoehe: zusatz ? 2 : art === 'sau' ? 0 : 1 };
  });
  const gut = bewertet.filter((x) => x.reserve >= -0.05);
  if (!gut.length) {
    if (weiter) return weiter;
    // Klopfer in der Pflicht: das kleinste Übel, möglichst ohne Tout
    const ohneTout = bewertet.filter((x) => x.hoehe < 2);
    return beste(ohneTout.length ? ohneTout : bewertet, (x) => x.reserve).o;
  }
  // Tragen mehrere Spiele, dann das teurere, darunter das mit der größten Reserve.
  return beste(gut, (x) => x.hoehe * 100 + x.reserve).o;
}

/* ---------- Kartenspiel ---------- */

const beste = (liste, wert) => liste.reduce((a, b) => (wert(b) > wert(a) ? b : a));

/** Gehört Platz p zu mir? true, false oder null (weiß ich noch nicht). */
export function freund(sicht, p) {
  const { platz, spiel, spieler, partei, binPartei, stoss, retour } = sicht;
  if (p === platz) return true;
  if (spiel.art === 'ramsch') return false;
  if (spiel.art === 'kreuz') return p % 2 === platz % 2;
  if (partei) return partei.includes(p) === binPartei;
  // Sauspiel, Rufsau noch nicht gefallen
  if (p === spieler) return binPartei;
  if (binPartei && platz !== spieler) return false;          // ich habe die Rufsau, die anderen sind Gegner
  if (p === stoss) return !binPartei;                       // wer stößt, ist Gegner
  if (retour !== null && retour !== spieler) return (p === retour) === binPartei;
  return null;
}

function waehleKarte(sicht, erlaubt, w) {
  const { spiel, stich, hand } = sicht;
  const tr = truempfe(spiel);
  const gespielt = [...sicht.stiche.flatMap((s) => s.karten), ...stich.karten];
  const x = {
    sicht, erlaubt, spiel, w, tr,
    fremd: DECK.filter((k) => !hand.includes(k) && !gespielt.includes(k)),   // irgendwo bei den anderen
    istTrumpf: (k) => tr.includes(k),
    schlaegt: (a, b) => stichGewinner([b, a], spiel) === 1,
  };
  // Kann noch jemand diese Karte überbieten, wenn alle bedienen?
  x.hoch = (k) => !x.fremd.some((f) => gruppe(f, spiel) === gruppe(k, spiel) && x.schlaegt(f, k));
  // Wie weh tut es, die Karte herzugeben? Augen zählen, starke Trümpfe noch mehr.
  x.wert = (k) => AUGEN[k[1]] + (x.istTrumpf(k) ? 4 + (tr.length - tr.indexOf(k)) : 0);
  if (spiel.art === 'ramsch') return ramsch(x);
  return stich.karten.length ? zugeben(x) : ausspielen(x);
}

function ausspielen(x) {
  const { sicht, erlaubt, spiel, w, tr, fremd } = x;
  const truempf = erlaubt.filter(x.istTrumpf);
  const farben = erlaubt.filter((k) => !x.istTrumpf(k));
  const trumpfDraussen = fremd.filter(x.istTrumpf).length;
  const greiftAn = spiel.art === 'kreuz' ? truempf.length >= 4 : sicht.binPartei;

  if (greiftAn && truempf.length && trumpfDraussen) {
    // Spielerseite zieht Trumpf: die höchste, wenn sie sicher sticht. Sonst spielt der Rufer klein an und hofft
    // auf seinen Partner, der Partner spielt hoch an. Gemessen über 90 000 Spiele: 0,1 Cent je Spiel besser.
    const sicher = truempf.filter(x.hoch);
    if (sicher.length) return beste(sicher, (k) => tr.indexOf(k));
    if (spiel.art === 'sau' && sicht.platz === sicht.spieler) return beste(truempf, (k) => -x.wert(k));
    if (spiel.art !== 'wenz' && spiel.art !== 'geier') return beste(truempf, (k) => (k[1] === 'O' ? 1 : 0) - AUGEN[k[1]] / 20);
  }
  if (!sicht.binPartei && spiel.art === 'sau' && w.suchen && !sicht.partei) {
    const suche = farben.filter((k) => k[0] === spiel.farbe);
    if (suche.length) return beste(suche, (k) => -AUGEN[k[1]]);
  }
  // Sichere Farbkarten: zuerst Farben, in denen noch viele Karten draußen sind (dann sticht selten jemand).
  const sicher = farben.filter(x.hoch);
  const draussen = (k) => fremd.filter((f) => gruppe(f, spiel) === k[0]).length;
  if (sicher.length) {
    const k = beste(sicher, draussen);
    if (!trumpfDraussen || draussen(k) >= 3) return k;
  }
  if (farben.length) return beste(farben, (k) => -AUGEN[k[1]] - (k[1] === 'Z' ? 5 : 0));
  return beste(truempf, (k) => -x.wert(k));
}

function zugeben(x) {
  const { sicht, erlaubt, spiel, w } = x;
  const { stich, platz } = sicht;
  const i = stichGewinner(stich.karten, spiel);
  const vorn = stich.karten[i];
  const vornFreund = freund(sicht, (stich.von + i) % 4);
  const nachMir = [1, 2, 3].slice(0, 3 - stich.karten.length).map((n) => (platz + n) % 4);
  const gegnerNachMir = nachMir.some((p) => freund(sicht, p) !== true);
  const angespielt = gruppe(stich.karten[0], spiel);
  // Hält die Karte, wenn nach mir noch Gegner kommen?
  const haelt = (k) => {
    if (!gegnerNachMir) return true;
    if (x.istTrumpf(k)) return x.hoch(k);
    const rest = x.fremd.filter((f) => gruppe(f, spiel) === angespielt).length;
    return x.hoch(k) && (rest >= 3 || !x.fremd.some(x.istTrumpf));
  };

  if (vornFreund === true && haelt(vorn)) return w.schmieren ? schmieren(x) : billig(x);

  const stechen = erlaubt.filter((k) => x.schlaegt(k, vorn));
  const sicher = stechen.filter(haelt);
  if (sicher.length) {
    const beute = augen(stich.karten);
    // So viele Augen wie möglich mitnehmen, aber keine starken Trümpfe verschwenden.
    const k = beste(sicher, (c) => AUGEN[c[1]] - (x.istTrumpf(c) ? x.tr.length - x.tr.indexOf(c) : 0));
    const teuer = x.istTrumpf(k) && k[1] === 'O' && beute < 4 && erlaubt.length > stechen.length;
    if (!teuer) return k;
  } else if (stechen.length && vornFreund !== true && augen(stich.karten) >= 10) {
    // Viele Augen liegen: mit einer mittleren Karte versuchen
    const k = beste(stechen, (c) => (x.istTrumpf(c) ? -AUGEN[c[1]] : -20));
    if (AUGEN[k[1]] < 10) return k;
  }
  return billig(x);
}

/** Partner hat den Stich: möglichst viele Augen dazugeben, aber nichts, was selbst noch sticht. */
function schmieren(x) {
  return beste(x.erlaubt, (k) => AUGEN[k[1]] * 2
    - (x.istTrumpf(k) && 'OU'.includes(k[1]) ? 10 : 0) - (!x.istTrumpf(k) && k[1] === 'A' && x.hoch(k) ? 3 : 0));
}

/** Nichts zu holen: die am wenigsten wertvolle Karte, gern aus einer kurzen Farbe. */
function billig(x) {
  const laenge = (k) => x.sicht.hand.filter((h) => gruppe(h, x.spiel) === gruppe(k, x.spiel)).length;
  return beste(x.erlaubt, (k) => -x.wert(k) - 0.1 * laenge(k));
}

/** Ramsch: keine Stiche machen und gefährliche Karten loswerden. */
function ramsch(x) {
  const { sicht, erlaubt, spiel, tr } = x;
  const { stich } = sicht;
  const staerke = (k) => (x.istTrumpf(k) ? 20 - tr.indexOf(k) : AUGEN[k[1]] / 2);
  if (!stich.karten.length) {
    // Karten, die sicher jemand überbietet, zuerst; davon die kleinste.
    const drueber = (k) => x.fremd.filter((f) => gruppe(f, spiel) === gruppe(k, spiel) && x.schlaegt(f, k)).length;
    return beste(erlaubt, (k) => Math.min(drueber(k), 4) * 3 - AUGEN[k[1]]);
  }
  const vorn = stich.karten[stichGewinner(stich.karten, spiel)];
  const drunter = erlaubt.filter((k) => !x.schlaegt(k, vorn));
  if (drunter.length) return beste(drunter, (k) => AUGEN[k[1]] * 2 + staerke(k));
  if (stich.karten.length === 3) return beste(erlaubt, (k) => staerke(k) - AUGEN[k[1]]);   // Stich gehört mir ohnehin
  return beste(erlaubt, (k) => -staerke(k) - AUGEN[k[1]]);
}

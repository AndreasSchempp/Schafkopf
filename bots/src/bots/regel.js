// Der Regel-Bot spielt nach Stammtisch-Faustregeln. Er merkt sich nichts selbst,
// sondern liest alles aus seiner Sicht: eigene Hand, offene Karten, Ansagen.
import { AUGEN, DECK, augen } from '../karten.js';
import { fuerSpiel } from '../bieten.js';
import { ansagbar, gruppe, rang, stichGewinner, truempfe } from '../regeln.js';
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
  kniffe: {                                                 // einzeln abschaltbar, damit man jeden für sich messen kann
    davonlaeufer: true,                                     // wer davonläuft, verrät sich als Partner. Der Rufer spielt ihm dann eine Farbe an, die er frei sein kann
    blankeAbwerfen: true,                                   // Gegner lässt einen billigen Stich weg und macht sich dafür eine Farbe frei
    spatzZuerst: true,                                      // Alleinspiel, das kaum zu verlieren ist: den einzigen Spatz gleich anbieten
  },
  legen: {                                                  // wie jemand seine Karten legt (Varianten unterscheiden sich hier)
    vertrauen: 0,                                           // schmiert auch, wenn noch so viele fremde Karten den Stich des Partners überbieten könnten
    wagen: 10,                                              // ab so vielen Augen im Stich mit mittlerer Karte stechen, obwohl es nicht sicher ist
    sparen: 4,                                              // unter so vielen Augen keinen Ober (Unter) opfern
    farbeAb: 3,                                             // sichere Farbkarte ausspielen, solange noch so viele Karten der Farbe draußen sind
    zehnAngst: 5,                                           // so ungern wird eine Zehn ausgespielt
    trumpfAb: 1,                                            // als Spieler oder Partner Trumpf anspielen ab so vielen eigenen Trümpfen
    gegnerTrumpf: 9,                                        // als Gegner Trumpf anspielen ab so vielen eigenen Trümpfen (9 = nie)
  },
};

/** Fertige Charaktere zum Auswählen. */
export const CHARAKTERE = {
  vorsichtig: { mut: -1 }, normal: {}, mutig: { mut: 1 },
  // Ergebnis von zucht.js: +0,5 Cent je Spiel (±0,2) gegenüber normal, geprüft mit neuen Blättern. Noch nirgends im Einsatz.
  gezuechtet: { schwellen: { sau: 6, stoss: 8.5, retour: 12.5 }, legen: { vertrauen: 1, sparen: 8, farbeAb: 1, zehnAngst: 7 } },
};

export function regelBot({ spielweise = {} } = {}) {
  const w = pruefe(spielweise);
  const bot = (sicht, optionen) => {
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
  bot.spielweise = spielweise;                              // am Tisch kein Geheimnis: Man kennt seine Leute
  return bot;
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
  kontrolle(std.kniffe, neu.kniffe ?? {}, 'kniffe.');
  kontrolle(std.legen, neu.legen ?? {}, 'legen.');
  return { ...std, ...neu, schwellen: { ...std.schwellen, ...neu.schwellen }, kniffe: { ...std.kniffe, ...neu.kniffe }, legen: { ...std.legen, ...neu.legen } };
}

/* ---------- Ansagen ---------- */

function ansage(sicht, optionen, w) {
  const frage = optionen.find((o) => o.art !== 'weiter');
  if (frage.art !== 'spiel') {
    // Noch geht es nur darum, ob ich spielen will. Was ich am Ende ansagen würde, weiß ich aber schon.
    const spiele = ansagbar(sicht.hand, sicht.regeln);
    const ab = frage.ab ? spiele.filter((s) => rang(s, sicht.regeln) >= rang(frage.ab, sicht.regeln)) : spiele.filter((s) => optionen.some((o) => o.spiel?.art === s.art && o.spiel.zusatz === s.zusatz));
    const weiter = optionen.find((o) => o.art === 'weiter');
    const wunsch = ansage(sicht, [...(weiter ? [weiter] : []), ...ab.map((spiel) => ({ art: 'spiel', spiel }))], w);
    return fuerSpiel(wunsch.spiel ?? null, optionen, sicht.regeln);
  }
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

/**
 * Wer ist davongelaufen? Kommt jemand mit der Ruffarbe heraus und die Rufsau fällt nicht, hat er sie selbst:
 * Jeder andere hätte sie zugeben müssen. Das sieht jeder am Tisch. null = niemand.
 */
export function davongelaufen({ spiel, stiche = [] }) {
  if (spiel?.art !== 'sau') return null;
  const t = stiche.find((s) => gruppe(s.karten[0], spiel) === spiel.farbe);
  return t && !t.karten.includes(`${spiel.farbe}A`) ? t.von : null;
}

/** Gehört Platz p zu mir? true, false oder null (weiß ich noch nicht). */
export function freund(sicht, p, schluss = true) {
  const { platz, spiel, spieler, partei, binPartei, stoss, retour } = sicht;
  if (p === platz) return true;
  if (spiel.art === 'ramsch') return false;
  if (spiel.art === 'kreuz') return p % 2 === platz % 2;
  if (partei) return partei.includes(p) === binPartei;
  // Sauspiel, Rufsau noch nicht gefallen
  const weg = schluss ? davongelaufen(sicht) : null;
  if (weg !== null) return (p === spieler || p === weg) === binPartei;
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
  const allein = sicht.spieler === sicht.platz && !['sau', 'ramsch', 'kreuz'].includes(spiel.art);

  if (w.kniffe.spatzZuerst && allein) {
    // Den Spatz spielen, bevor die Gegner Farben abwerfen und darauf schmieren können. Mit weniger sicheren Trümpfen kostet das.
    const fest = truempf.filter(x.hoch).length;
    if (farben.length === 1 && !x.hoch(farben[0]) && trumpfDraussen && (fest >= 6 || (fest === 5 && trumpfDraussen <= 4))) return farben[0];
  }
  const greiftAn = spiel.art === 'kreuz' ? truempf.length >= 4 : sicht.binPartei;

  if (!greiftAn && truempf.length >= w.legen.gegnerTrumpf && trumpfDraussen) return beste(truempf, (k) => (x.hoch(k) ? 20 : 0) - x.wert(k));
  if (greiftAn && truempf.length >= w.legen.trumpfAb && trumpfDraussen) {
    // Spielerseite zieht Trumpf: die höchste, wenn sie sicher sticht. Sonst spielt der Rufer klein an und hofft
    // auf seinen Partner, der Partner spielt hoch an. Gemessen über 90 000 Spiele: 0,1 Cent je Spiel besser.
    const sicher = truempf.filter(x.hoch);
    if (sicher.length) return beste(sicher, (k) => tr.indexOf(k));
    const weg = w.kniffe.davonlaeufer && sicht.platz === sicht.spieler ? davongelaufen(sicht) : null;
    if (weg !== null) {
      const farbe = freieFarbe(x, weg, farben);
      if (farbe) return farbe;
    }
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
    if (!trumpfDraussen || draussen(k) >= w.legen.farbeAb) return k;
  }
  if (farben.length) return beste(farben, (k) => -AUGEN[k[1]] - (k[1] === 'Z' ? w.legen.zehnAngst : 0));
  return beste(truempf, (k) => -x.wert(k));
}

/** Karte in einer Farbe, die Platz p frei sein könnte, solange er noch Trumpf haben kann. null = keine. */
function freieFarbe(x, p, farben) {
  const { stiche } = x.sicht;
  const legte = (s) => s.karten[(p - s.von + 4) % 4];
  const angespielt = (s) => gruppe(s.karten[0], x.spiel);
  if (stiche.some((s) => angespielt(s) === 'T' && !x.istTrumpf(legte(s)))) return null;
  const moeglich = farben.filter((k) => k[0] !== x.spiel.farbe && !stiche.some((s) => angespielt(s) === k[0] && gruppe(legte(s), x.spiel) === k[0]));
  return moeglich.length ? beste(moeglich, (k) => -AUGEN[k[1]]) : null;
}

function zugeben(x) {
  const { sicht, erlaubt, spiel, w } = x;
  const { stich, platz } = sicht;
  const i = stichGewinner(stich.karten, spiel);
  const vorn = stich.karten[i];
  const vornFreund = freund(sicht, (stich.von + i) % 4, w.kniffe.davonlaeufer);
  const nachMir = [1, 2, 3].slice(0, 3 - stich.karten.length).map((n) => (platz + n) % 4);
  const gegnerNachMir = nachMir.some((p) => freund(sicht, p, w.kniffe.davonlaeufer) !== true);
  const angespielt = gruppe(stich.karten[0], spiel);
  // Hält die Karte, wenn nach mir noch Gegner kommen?
  const haelt = (k) => {
    if (!gegnerNachMir) return true;
    if (x.istTrumpf(k)) return x.hoch(k);
    const rest = x.fremd.filter((f) => gruppe(f, spiel) === angespielt).length;
    return x.hoch(k) && (rest >= 3 || !x.fremd.some(x.istTrumpf));
  };

  // Wer seinem Partner mehr zutraut, schmiert auch, wenn der Stich noch wackelt
  const wackelt = () => x.fremd.filter((f) => x.schlaegt(f, vorn) && (gruppe(f, spiel) === angespielt || x.istTrumpf(f))).length;
  if (vornFreund === true && (haelt(vorn) || (w.legen.vertrauen > 0 && wackelt() <= w.legen.vertrauen))) return w.schmieren ? schmieren(x) : billig(x);

  const stechen = erlaubt.filter((k) => x.schlaegt(k, vorn));
  if (w.kniffe.blankeAbwerfen && spiel.art === 'sau' && !sicht.binPartei && !sicht.partei && nachMir.length === 0
    && angespielt !== 'T' && !erlaubt.some((k) => gruppe(k, spiel) === angespielt) && augen(stich.karten) < 10) {
    const farbe = (f) => sicht.hand.filter((k) => gruppe(k, spiel) === f);
    const blank = erlaubt.filter((k) => !x.istTrumpf(k) && k[0] !== spiel.farbe && k[1] !== 'A' && farbe(k[0]).length === 1);
    if (blank.length && farbe('T').length >= 3 && farbe(spiel.farbe).length) return beste(blank, (k) => AUGEN[k[1]]);
  }
  const sicher = stechen.filter(haelt);
  if (sicher.length) {
    const beute = augen(stich.karten);
    // So viele Augen wie möglich mitnehmen, aber keine starken Trümpfe verschwenden.
    const k = beste(sicher, (c) => AUGEN[c[1]] - (x.istTrumpf(c) ? x.tr.length - x.tr.indexOf(c) : 0));
    const teuer = x.istTrumpf(k) && k[1] === (spiel.art === 'fwenz' ? 'U' : 'O') && beute < w.legen.sparen && erlaubt.length > stechen.length;
    if (!teuer) return k;
  } else if (stechen.length && vornFreund !== true && augen(stich.karten) >= w.legen.wagen) {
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

// Der Tisch: kennt alle Karten und führt durch ein Spiel. Bots bekommen nur sicht(platz).
import { DECK, geben, zufall } from './karten.js';
import { regelnMit } from './konfig.js';
import { ansagbar, erlaubteKarten, gruppe, rang, stichGewinner } from './regeln.js';
import { auswerten } from './abrechnung.js';

const WEITER = { art: 'weiter' };
const reihum = (start) => [0, 1, 2, 3].map((i) => (start + i) % 4);

/**
 * Tief kopieren und einfrieren: Wer eine Sicht bekommt, kann damit nichts am Tisch verändern.
 * Eingefrorenes entsteht im Tisch nur hier und wird darum ohne neue Kopie weitergegeben (spart viel Zeit).
 */
function fest(x) {
  if (x === null || typeof x !== 'object' || Object.isFrozen(x)) return x;
  if (Array.isArray(x)) return Object.freeze(x.map(fest));
  return Object.freeze(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fest(v)])));
}

const gleich = (a, b) => a?.art === b.art && a.karte === b.karte
  && a.spiel?.art === b.spiel?.art && a.spiel?.farbe === b.spiel?.farbe && a.spiel?.zusatz === b.spiel?.zusatz;

export class Spiel {
  // Das # macht die Felder privat: Von außen kommt niemand an fremde Karten.
  #regeln; #start; #haende; #vorhand;
  #phase; #warten = [];                 // #warten: Plätze, die in dieser Phase noch gefragt werden
  #klopfer = null; #ansagen = []; #hoechste = null;
  #spiel = null; #spieler = null; #partei = [];
  #stoss = null; #retour = null;
  #stiche = []; #stich = null; #davongelaufen = false; #rufsauGefallen = false;
  #ergebnis = null;

  /** optionen: { geber, start (Startzahl), regeln (Änderungen), ueberKreuz, haende (feste Karten für Tests) } */
  constructor({ geber = 3, start = 1, regeln = {}, ueberKreuz = false, haende = null } = {}) {
    this.#regeln = fest(regelnMit(regeln));
    if (!reihum(0).includes(geber)) throw new Error('geber muss 0 bis 3 sein');
    if (haende && (haende.length !== 4 || haende.some((h) => h.length !== 8)
      || [...haende.flat()].sort().join() !== [...DECK].sort().join())) throw new Error('haende: 4 mal 8 verschiedene Karten nötig');
    if (ueberKreuz && !this.#regeln.erlaubt.kreuz) throw new Error('Über Kreuz ist nicht erlaubt');
    this.#start = structuredClone(haende ?? geben(zufall(start)));
    this.#haende = structuredClone(this.#start);
    this.#vorhand = (geber + 1) % 4;
    if (ueberKreuz) this.#beginne({ art: 'kreuz', farbe: '', zusatz: '' }, null);
    else if (this.#regeln.klopfen.an) { this.#phase = 'klopfen'; this.#warten = reihum(this.#vorhand); }
    else this.#beginneAnsage();
  }

  get fertig() { return this.#phase === 'ende'; }
  get ergebnis() { return fest(this.#ergebnis); }

  /** Welcher Platz muss sich jetzt entscheiden? null = Spiel zu Ende. */
  get amZug() {
    if (this.#phase === 'ende') return null;
    return this.#phase === 'karte' ? this.#dran() : this.#warten[0];
  }

  /** Alles, was dieser Platz wissen darf - und nichts sonst. */
  sicht(platz) {
    if (!reihum(0).includes(platz)) throw new Error('Unbekannter Platz');
    const hand = this.#phase === 'klopfen'
      ? this.#haende[platz].slice(0, this.#regeln.klopfen.nachKarten) : this.#haende[platz];
    const oeffentlich = this.#partnerOeffentlich();
    // Dass jemand anderes wegen Stoß gefragt wird, verriete im Sauspiel, wer zu wem gehört.
    const phase = this.#phase === 'stoss' && platz !== this.amZug ? 'karte' : this.#phase;
    return fest({
      platz, vorhand: this.#vorhand, regeln: this.#regeln, phase, hand,
      klopfer: this.#klopfer, ansagen: this.#ansagen,
      spiel: this.#spiel, spieler: this.#spieler,
      binPartei: this.#partei.includes(platz),            // weiß jeder nur über sich selbst
      partei: oeffentlich ? this.#partei : null,          // Sauspiel: erst, wenn die Rufsau liegt
      stoss: this.#stoss, retour: this.#retour,
      stiche: this.#stiche, stich: this.#stich,
      ergebnis: this.#ergebnis,
    });
  }

  /** Erlaubte Aktionen des Platzes, der dran ist. */
  optionen() {
    const p = this.amZug;
    if (p === null) return [];
    if (this.#phase === 'klopfen') return fest([WEITER, { art: 'klopfen' }]);
    if (this.#phase === 'ansage') {
      const spiele = ansagbar(this.#haende[p], this.#regeln)
        .filter((s) => !this.#hoechste || rang(s, this.#regeln) > rang(this.#hoechste.spiel, this.#regeln))
        .map((spiel) => ({ art: 'spiel', spiel }));
      return fest(this.#mussSpielen(p) && spiele.length ? spiele : [WEITER, ...spiele]);
    }
    if (this.#phase === 'stoss') return fest([WEITER, { art: this.#stoss === null ? 'stoss' : 'retour' }]);
    return fest(erlaubteKarten(this.#haende[p], this.#stich.karten, this.#spiel, this.#regeln, this.#davongelaufen)
      .map((karte) => ({ art: 'karte', karte })));
  }

  /** Eine Aktion ausführen. Unerlaubtes wird abgelehnt, der Tisch bleibt dann unverändert. */
  zug(platz, aktion) {
    if (platz !== this.amZug) throw new Error(`Platz ${platz} ist nicht dran`);
    const a = this.optionen().find((o) => gleich(aktion, o));
    if (!a) throw new Error(`Nicht erlaubt: ${JSON.stringify(aktion)}`);
    if (this.#phase === 'klopfen') this.#klopfen(platz, a);
    else if (this.#phase === 'ansage') this.#ansage(platz, a);
    else if (this.#phase === 'stoss') this.#stossen(platz, a);
    else this.#lege(platz, a.karte);
  }

  #klopfen(platz, a) {
    if (a.art === 'klopfen') this.#klopfer = platz;
    this.#warten.shift();
    if (this.#klopfer !== null || !this.#warten.length) this.#beginneAnsage();
  }

  #beginneAnsage() { this.#phase = 'ansage'; this.#warten = reihum(this.#vorhand); }

  // Alle anderen haben gepasst und niemand spielt: Dann ist der Klopfer in der Pflicht.
  #mussSpielen(p) { return this.#klopfer === p && !this.#hoechste && this.#warten.length === 1; }

  #ansage(platz, a) {
    this.#warten.shift();
    if (a.art === 'spiel') {
      this.#hoechste = { platz, spiel: a.spiel };
      // Die Farbe bleibt geheim, bis feststeht, wer spielt.
      this.#ansagen.push(fest({ platz, art: a.spiel.art, zusatz: a.spiel.zusatz }));
      this.#warten.push(platz);
    } else {
      this.#ansagen.push(fest({ platz, art: 'weiter', zusatz: '' }));
      // Der Klopfer wird am Ende noch einmal gefragt, falls sonst keiner spielt.
      if (platz === this.#klopfer && !this.#hoechste && this.#warten.length) this.#warten.push(platz);
    }
    if (this.#hoechste) {
      // Wer schon gepasst hat (auch der Klopfer), ist raus, sobald jemand spielt.
      const gepasst = this.#ansagen.filter((x) => x.art === 'weiter').map((x) => x.platz);
      this.#warten = this.#warten.filter((p) => p === this.#hoechste.platz || !gepasst.includes(p));
      if (this.#warten.length === 1 && this.#warten[0] === this.#hoechste.platz) {
        this.#beginne(this.#hoechste.spiel, this.#hoechste.platz);
      }
    } else if (!this.#warten.length) {
      if (this.#regeln.erlaubt.ramsch) this.#beginne({ art: 'ramsch', farbe: '', zusatz: '' }, null);
      else { this.#phase = 'ende'; this.#ergebnis = { neuGeben: true, betraege: [0, 0, 0, 0] }; }
    }
  }

  #beginne(spiel, spieler) {
    this.#spiel = fest(spiel);
    this.#spieler = spieler;
    if (spieler !== null) this.#partei = [spieler];
    if (spiel.art === 'sau') this.#partei.push(this.#start.findIndex((h) => h.includes(spiel.farbe + 'A')));
    if (spiel.zusatz === 'sie') { this.#abrechnen(); return; }   // unverlierbar, wird nicht ausgespielt
    this.#neuerStich(this.#vorhand);
  }

  #dran() { return (this.#stich.von + this.#stich.karten.length) % 4; }

  #neuerStich(von) { this.#stich = { von, karten: [] }; this.#vorKarte(); }

  // Vor jeder Karte im 1. Stich: Wer selbst noch nicht gelegt hat, darf stoßen bzw. Retour geben.
  #vorKarte() {
    this.#phase = 'karte';
    if (!this.#regeln.stoss.an || this.#spieler === null || this.#stiche.length || this.#retour !== null) return;
    const offen = reihum(this.#dran()).slice(0, 4 - this.#stich.karten.length);
    this.#warten = offen.filter((p) => this.#partei.includes(p) === (this.#stoss !== null));
    if (this.#warten.length) this.#phase = 'stoss';
  }

  #stossen(platz, a) {
    this.#warten.shift();
    if (a.art === 'stoss') { this.#stoss = platz; this.#vorKarte(); return; }
    if (a.art === 'retour') { this.#retour = platz; this.#vorKarte(); return; }
    if (!this.#warten.length) this.#phase = 'karte';
  }

  #lege(platz, karte) {
    const s = this.#spiel;
    if (s.art === 'sau') {
      const ruf = s.farbe + 'A';
      if (karte === ruf) this.#rufsauGefallen = true;
      else if (!this.#stich.karten.length && this.#haende[platz].includes(ruf) && gruppe(karte, s) === s.farbe) this.#davongelaufen = true;
    }
    this.#haende[platz] = this.#haende[platz].filter((k) => k !== karte);
    this.#stich.karten.push(karte);
    if (this.#stich.karten.length < 4) { this.#vorKarte(); return; }
    const gewinner = (this.#stich.von + stichGewinner(this.#stich.karten, s)) % 4;
    this.#stiche.push(fest({ ...this.#stich, gewinner }));
    // Ein Tout ist mit dem ersten verlorenen Stich verloren: Weiterspielen würde an der Abrechnung nichts mehr ändern.
    const toutVorbei = s.zusatz === 'tout' && !this.#partei.includes(gewinner);
    if (this.#stiche.length === 8 || toutVorbei) this.#abrechnen();
    else this.#neuerStich(gewinner);
  }

  #abrechnen() {
    this.#phase = 'ende';
    this.#stich = null;
    this.#ergebnis = auswerten({
      spiel: this.#spiel, partei: this.#partei, haende: this.#start, stiche: this.#stiche,
      geklopft: this.#klopfer !== null, stoss: this.#stoss !== null, retour: this.#retour !== null,
    }, this.#regeln);
  }

  #partnerOeffentlich() {
    if (this.#spieler === null) return false;
    return this.#spiel.art !== 'sau' || this.#rufsauGefallen || this.#phase === 'ende';
  }
}

/** Lässt vier Bots ein Spiel zu Ende spielen. Ein Bot ist eine Funktion (sicht, optionen) => aktion. */
export function spieleDurch(spiel, bots) {
  while (!spiel.fertig) {
    const p = spiel.amZug;
    spiel.zug(p, bots[p](spiel.sicht(p), spiel.optionen()));
  }
  return spiel.ergebnis;
}

// Ein Abend: ein Mensch (Platz 0) gegen drei Bots, Spiel für Spiel mit laufendem Punktestand.
// Die Oberfläche bekommt nur stand(): dieselbe Sicht, die auch ein Bot auf Platz 0 hätte.
import { Spiel } from './spiel.js';
import { regelnMit } from './konfig.js';
import { erlaubteKarten } from './regeln.js';
import { regelBot } from './bots/regel.js';

const WEITER = { art: 'weiter' };

export class Partie {
  #start; #regeln; #bots; #nr = 0; #spiel;
  #saldo = [0, 0, 0, 0]; #zettel = []; #aktionen = []; #gebucht = false;
  #seit = 0;                     // sichtbare Bot-Schritte seit der letzten eigenen Aktion

  constructor({ start = 1, regeln = {}, bots = [regelBot(), regelBot(), regelBot()] } = {}) {
    this.#start = start >>> 0;
    this.#regeln = regelnMit(regeln);
    this.#bots = [null, ...bots];
    this.#gib();
  }

  #gib() {
    this.#spiel = new Spiel({
      start: (this.#start + this.#nr * 7919) >>> 0, geber: (3 + this.#nr) % 4, regeln: this.#regeln,
    });
    this.#aktionen = [];
    this.#gebucht = false;
    this.#seit = 0;
  }

  #vorEigenerKarte() {
    const { stich } = this.#spiel.sicht(0);
    return !!stich && (stich.von + stich.karten.length) % 4 === 0;
  }

  /** Muss der Mensch etwas tun? Nach Stoß oder Retour wird er erst direkt vor seiner eigenen Karte gefragt. */
  get dran() {
    const s = this.#spiel;
    return !s.fertig && s.amZug === 0 && (s.sicht(0).phase !== 'stoss' || this.#vorEigenerKarte());
  }

  get fertig() { return this.#spiel.fertig; }

  stand() {
    const sicht = this.#spiel.sicht(0);
    const { dran } = this;
    const optionen = dran ? this.#spiel.optionen() : [];
    let karten = [];
    if (dran && sicht.phase === 'karte') karten = optionen.map((o) => o.karte);
    if (dran && sicht.phase === 'stoss') karten = erlaubteKarten(sicht.hand, sicht.stich.karten, sicht.spiel, this.#regeln);
    return {
      sicht, dran, optionen, karten, fertig: this.fertig, nr: this.#nr + 1, geber: (3 + this.#nr) % 4,
      saldo: [...this.#saldo], zettel: structuredClone(this.#zettel),
    };
  }

  /**
   * Ein sichtbarer Schritt der Bots: { platz, aktion } oder null, wenn der Mensch dran oder das Spiel aus ist.
   * Ein "Weiter" auf die Stoßfrage bleibt unsichtbar. Sonst sähe man im Sauspiel, wer Gegner ist.
   */
  schritt() {
    const s = this.#spiel;
    while (!s.fertig && !this.dran) {
      const platz = s.amZug;
      const sicht = s.sicht(platz);
      const aktion = platz === 0 ? WEITER : this.#bots[platz](sicht, s.optionen());
      s.zug(platz, aktion);
      this.#buche();
      if (sicht.phase === 'stoss' && aktion.art === 'weiter') continue;
      // Die Farbe eines angesagten Spiels ist erst öffentlich, wenn feststeht, wer spielt.
      const offen = aktion.art === 'spiel' ? { art: 'spiel', spiel: { art: aktion.spiel.art, zusatz: aktion.spiel.zusatz } } : aktion;
      this.#seit++;
      return { platz, aktion: offen };
    }
    return null;
  }

  /** Aktion des Menschen. Eine Karte zu legen heißt zugleich: kein Stoß. Liefert dabei gefallene Bot-Aktionen. */
  zug(aktion, { bot = false } = {}) {
    if (!this.dran) throw new Error('Du bist nicht dran');
    const ereignisse = [];
    if (this.#spiel.sicht(0).phase === 'stoss' && aktion.art === 'karte') {
      if (!this.stand().karten.includes(aktion.karte)) throw new Error(`Nicht erlaubt: ${aktion.karte}`);
      this.#spiel.zug(0, WEITER);
      while (!this.dran) { const e = this.schritt(); if (e) ereignisse.push(e); }
    }
    this.#spiel.zug(0, aktion);
    this.#aktionen.push({ ...structuredClone(aktion), ...(bot && { bot }) });
    this.#seit = 0;
    this.#buche();
    return ereignisse;
  }

  /**
   * Ein Bot übernimmt diese eine Entscheidung auf Platz 0. Er bekommt genau das, was auch der Mensch sieht.
   * Liefert die eigene Aktion und die dabei gefallenen Bot-Aktionen. So kann man jederzeit abgeben und wieder übernehmen.
   */
  botZug(bot) {
    const { sicht, optionen, karten, dran } = this.stand();
    if (!dran) throw new Error('Du bist nicht dran');
    let aktion = bot(sicht, optionen);
    if (sicht.phase === 'stoss' && aktion.art === 'weiter') {      // Kein Stoß heißt auch hier: gleich eine Karte legen
      aktion = bot({ ...sicht, phase: 'karte' }, karten.map((karte) => ({ art: 'karte', karte })));
    }
    return { aktion, ereignisse: this.zug(aktion, { bot: true }) };
  }

  /** Gespeicherte Aktion noch einmal ausführen, mit dem Vermerk, ob sie von einem Bot kam. */
  #nochmal({ bot = false, ...aktion }) { return this.zug(aktion, { bot }); }

  /** Gibt es in diesem Spiel etwas, das der Mensch zurücknehmen kann? */
  get kannZurueck() { return this.#aktionen.length > 0; }

  /**
   * Nimmt die letzte eigene Aktion zurück, auch noch nach dem Spielende. Dazu wird das Spiel neu gegeben und bis
   * davor nachgespielt; die Bots sind berechenbar und machen dasselbe. sieh bekommt jede Aktion, die wieder fällt.
   */
  zurueck(sieh = () => {}) {
    if (!this.kannZurueck) throw new Error('Nichts zum Zurücknehmen');
    if (this.#gebucht) { const z = this.#zettel.pop(); z.betraege.forEach((b, p) => { this.#saldo[p] -= b; }); }
    const nochmal = this.#aktionen.slice(0, -1);
    this.#gib();
    const bots = () => { for (let e = this.schritt(); e; e = this.schritt()) sieh(e); };
    for (const a of nochmal) { bots(); this.#nochmal(a).forEach(sieh); sieh({ platz: 0, aktion: a }); }
    bots();
  }

  #buche() {
    if (!this.#spiel.fertig || this.#gebucht) return;
    this.#gebucht = true;
    const { spiel, spieler, ergebnis } = this.#spiel.sicht(0);
    ergebnis.betraege.forEach((b, p) => { this.#saldo[p] += b; });
    this.#zettel.push({ nr: this.#nr + 1, art: spiel?.art ?? null, farbe: spiel?.farbe ?? '', zusatz: spiel?.zusatz ?? '', spieler, betraege: [...ergebnis.betraege], bot: this.#aktionen.some((a) => a.bot) });
  }

  naechstes() {
    if (!this.fertig) throw new Error('Das Spiel läuft noch');
    this.#nr++;
    this.#gib();
  }

  /** Alles, was nötig ist, um später genau hier weiterzuspielen (als JSON speicherbar). */
  speichern() {
    const fertigGebucht = this.#gebucht ? 1 : 0;
    return {
      v: 1, start: this.#start, nr: this.#nr, aktionen: structuredClone(this.#aktionen), seit: this.#seit,
      zettel: structuredClone(this.#zettel.slice(0, this.#zettel.length - fertigGebucht)),
    };
  }

  /** Spielt das angefangene Spiel bis zum gespeicherten Stand nach. Passt es nicht mehr, wird es neu gegeben. */
  static laden(d, optionen = {}) {
    if (d?.v !== 1 || !Number.isInteger(d.start) || !Number.isInteger(d.nr) || d.nr < 0
      || !Array.isArray(d.zettel) || !Array.isArray(d.aktionen)) throw new Error('Unbekannter Spielstand');
    const p = new Partie({ ...optionen, start: d.start });
    p.#nr = d.nr;
    p.#zettel = structuredClone(d.zettel);
    p.#saldo = [0, 1, 2, 3].map((i) => p.#zettel.reduce((s, z) => s + z.betraege[i], 0));
    if (!p.#saldo.every(Number.isFinite)) throw new Error('Unbekannter Spielstand');
    p.#gib();
    try {
      for (const a of d.kreuz ? [] : d.aktionen) {       // Über Kreuz gibt es nicht mehr: neu geben
        while (p.schritt()) { /* Bots sind berechenbar und spielen wieder dasselbe */ }
        if (p.fertig) break;                             // ältere Spielstände spielten einen verlorenen Tout noch zu Ende
        p.#nochmal(a);
      }
      // Auch was die Bots danach schon gelegt hatten. Alte Spielstände wissen das nicht: dann bis zum eigenen Zug.
      const seit = Number.isInteger(d.seit) ? d.seit : d.kreuz ? 0 : Infinity;
      for (let i = 0; i < seit && p.schritt(); i++);
    } catch {
      if (p.#gebucht) { const z = p.#zettel.pop(); z.betraege.forEach((b, i) => { p.#saldo[i] -= b; }); }
      p.#gib();
    }
    return p;
  }
}

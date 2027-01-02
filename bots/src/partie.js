// Ein Abend: ein Mensch (Platz 0) gegen drei Bots, Spiel für Spiel mit laufendem Punktestand.
// Die Oberfläche bekommt nur stand(): dieselbe Sicht, die auch ein Bot auf Platz 0 hätte.
import { Spiel } from './spiel.js';
import { regelnMit } from './konfig.js';
import { wunschVon } from './altformat.js';
import { fuerSpiel } from './bieten.js';
import { erlaubteKarten } from './regeln.js';
import { regelBot } from './bots/regel.js';

const WEITER = { art: 'weiter' };

export class Partie {
  #start; #regeln; #bots; #nr = 0; #spiel;
  #saldo = [0, 0, 0, 0]; #zettel = []; #aktionen = []; #gebucht = false;
  #seit = 0;                     // sichtbare Bot-Schritte seit der letzten eigenen Aktion
  #protokoll = []; #hand = [];   // was am Tisch zu sehen und zu hören war, für den Rückblick
  #gedacht = new Map();          // Ansagen und Karten der Bots in diesem Spiel: Lage -> Aktion. So spielen sie nach "Zurück" wieder dasselbe
  #denkt = null;                 // läuft gerade: { lage, gedacht, fertig }
  #erster = null;                // nur beim Wiederholen: das Ergebnis des ersten Versuchs, das zählt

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
    this.#protokoll = [];
    this.#hand = [];
  }

  /** Andere Bots an den Tisch setzen. Was im laufenden Spiel schon lag, bleibt auch nach "Zurück" so. */
  setzeBots(bots) { this.#bots = [null, ...bots]; }

  /** Spielweise je Platz, soweit bekannt: Seine Mitspieler kennt man. */
  get stile() { return this.#bots.map((b) => b?.spielweise ?? null); }

  /** Eine Lage ist, was offen liegt, dazu Stoß und Retour: Davon hängt ab, welche Karte ein Bot legt. */
  #lage({ platz, phase, klopfer, ansagen, stiche, stich, stoss, retour }) {
    if (phase === 'klopfen' || phase === 'ansage') return [platz, phase, klopfer ?? '-', ...ansagen.map((a) => a.platz + a.art + (a.spiel ? a.spiel.art + a.spiel.farbe + a.spiel.zusatz : ''))].join(' ');
    return [platz, ...(phase === 'karte' ? [] : [phase]), stoss ?? '-', retour ?? '-', ...stiche.flatMap((s) => s.karten), ...stich.karten].join(' ');
  }

  #botAktion(platz) {
    const sicht = this.#spiel.sicht(platz);
    const optionen = this.#spiel.optionen();
    const lage = this.#lage(sicht);
    const war = this.#gedacht.get(lage);                    // eine Karte als Text, alles andere als ganze Aktion
    const aktion = !war ? this.#bots[platz](sicht, optionen) : typeof war === 'string' ? { art: 'karte', karte: war } : war;
    this.#gedacht.set(lage, aktion.karte ?? aktion);
    return aktion;
  }

  /**
   * Lässt den nächsten Bot vorab überlegen, falls er das im Hintergrund kann (bot.denke). Liefert ein Versprechen oder null.
   * Danach legt schritt() die gefundene Karte. Nach außen dringt nichts: weder die Karte noch ein stilles "Weiter" auf die Stoßfrage.
   */
  denke() {
    const s = this.#spiel;
    while (!s.fertig && !this.dran && s.sicht(s.amZug).phase === 'stoss') {
      const p = s.amZug;
      if (p !== 0 && this.#botAktion(p).art !== 'weiter') return null;
      s.zug(p, WEITER);
    }
    if (s.fertig || this.dran || s.sicht(s.amZug).phase !== 'karte') return null;
    const p = s.amZug;
    const sicht = s.sicht(p);
    const karten = s.optionen().map((o) => o.karte);
    const lage = this.#lage(sicht);
    const gedacht = this.#gedacht;
    if (!this.#bots[p].denke || karten.length === 1 || gedacht.has(lage)) return null;
    if (this.#denkt?.lage !== lage || this.#denkt.gedacht !== gedacht) {
      this.#denkt = { lage, gedacht, fertig: this.#bots[p].denke(sicht, karten).then((karte) => { if (!gedacht.has(lage)) gedacht.set(lage, karte); }) };
    }
    return this.#denkt.fertig;
  }

  /** Vor dem Zug aufrufen. Schreibt nur auf, was Platz 0 mitbekommt; fremde Blätter kommen hier nie hinein. */
  #notiere(p, a, bot = false) {
    const sicht = this.#spiel.sicht(p);
    if (sicht.phase === 'stoss' && a.art === 'weiter') return;      // Schweigen hört niemand
    const o = this.#spiel.optionen();
    const z = { p, a: structuredClone(a) };
    if (p === 0) { z.nr = this.#aktionen.length; z.bot = bot; if (sicht.phase === 'karte') z.darf = o.map((x) => x.karte); }
    else if (sicht.phase === 'ansage') {
      const { hand, ...offen } = sicht;
      z.frage = { sicht: structuredClone(offen) };
    }
    if (sicht.phase !== 'klopfen' && !this.#hand.length) this.#hand = [...this.#spiel.sicht(0).hand];
    this.#protokoll.push(z);
  }

  /** Nach dem Spiel: alles, was Platz 0 wissen konnte, der Reihe nach. null, solange gespielt wird oder nichts ausgespielt wurde. */
  protokoll() {
    if (!this.fertig) return null;
    const { spiel, spieler, vorhand, regeln, stiche } = this.#spiel.sicht(0);
    if (!spiel || !stiche.length) return null;
    return structuredClone({ geber: (vorhand + 3) % 4, regeln, hand: this.#hand, spiel, spieler, stile: this.stile, zuege: this.#protokoll });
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
      sicht, dran, optionen, karten, fertig: this.fertig, blaetter: this.fertig ? this.#spiel.blaetter() : null, nr: this.#nr + 1, geber: (3 + this.#nr) % 4,
      saldo: [...this.#saldo], zettel: structuredClone(this.#zettel), wiederholung: this.#erster ? this.#erster.betraege[0] : null,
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
      const aktion = platz === 0 ? WEITER : this.#botAktion(platz);
      if (platz !== 0) this.#notiere(platz, aktion);
      s.zug(platz, aktion);
      this.#buche();
      if (sicht.phase === 'stoss' && aktion.art === 'weiter') continue;
      this.#seit++;
      return { platz, aktion };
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
    if (!this.#spiel.optionen().some((o) => o.art === aktion?.art && (o.karte ?? null) === (aktion.karte ?? null))) throw new Error('Nicht erlaubt');
    this.#notiere(0, aktion, bot);
    const bisher = this.#protokoll.length - 1;
    try { this.#spiel.zug(0, aktion); } catch (e) { this.#protokoll.length = Math.max(0, bisher); throw e; }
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
  zurueck(sieh = () => {}, bis = this.#aktionen.length - 1) {
    if (!this.kannZurueck) throw new Error('Nichts zum Zurücknehmen');
    if (this.#gebucht) { const z = this.#zettel.pop(); z.betraege.forEach((b, p) => { this.#saldo[p] -= b; }); }
    const nochmal = this.#aktionen.slice(0, bis);
    this.#gib();
    const bots = () => { for (let e = this.schritt(); e; e = this.schritt()) sieh(e); };
    for (const a of nochmal) { bots(); this.#nochmal(a).forEach(sieh); sieh({ platz: 0, aktion: a }); }
    bots();
  }

  /** Nach dem Spiel ab der eigenen Aktion nr noch einmal spielen. Gezählt wird weiter der erste Versuch. */
  wiederhole(nr, sieh) {
    if (!this.fertig || !(nr >= 0 && nr < this.#aktionen.length)) throw new Error('Hier geht keine Wiederholung');
    this.#erster ??= this.#zettel.at(-1);
    this.zurueck(sieh, nr);
  }

  #buche() {
    if (!this.#spiel.fertig || this.#gebucht) return;
    this.#gebucht = true;
    const { spiel, spieler, ergebnis } = this.#spiel.sicht(0);
    (this.#erster ?? ergebnis).betraege.forEach((b, p) => { this.#saldo[p] += b; });
    this.#zettel.push(this.#erster ?? { nr: this.#nr + 1, art: spiel?.art ?? null, farbe: spiel?.farbe ?? '', zusatz: spiel?.zusatz ?? '', spieler, betraege: [...ergebnis.betraege], bot: this.#aktionen.some((a) => a.bot) });
  }

  naechstes() {
    if (!this.fertig) throw new Error('Das Spiel läuft noch');
    this.#nr++;
    this.#erster = null;
    this.#gedacht = new Map();
    this.#gib();
  }

  /** Alles, was nötig ist, um später genau hier weiterzuspielen (als JSON speicherbar). */
  speichern() {
    const fertigGebucht = this.#gebucht ? 1 : 0;
    return {
      v: 2, start: this.#start, nr: this.#nr, aktionen: structuredClone(this.#aktionen), seit: this.#seit, gedacht: structuredClone([...this.#gedacht]), ...(this.#erster && { erster: structuredClone(this.#erster) }),
      zettel: structuredClone(this.#zettel.slice(0, this.#zettel.length - fertigGebucht)),
    };
  }

  /** Spielt das angefangene Spiel bis zum gespeicherten Stand nach. Passt es nicht mehr, wird es neu gegeben. */
  static laden(d, optionen = {}) {
    if (![1, 2].includes(d?.v) || !Number.isInteger(d.start) || !Number.isInteger(d.nr) || d.nr < 0
      || !Array.isArray(d.zettel) || !Array.isArray(d.aktionen)) throw new Error('Unbekannter Spielstand');
    const p = new Partie({ ...optionen, start: d.start });
    p.#nr = d.nr;
    p.#zettel = structuredClone(d.zettel);
    p.#saldo = [0, 1, 2, 3].map((i) => p.#zettel.reduce((s, z) => s + z.betraege[i], 0));
    if (!p.#saldo.every(Number.isFinite)) throw new Error('Unbekannter Spielstand');
    if (Array.isArray(d.erster?.betraege) && d.erster.betraege.length === 4 && d.erster.betraege.every(Number.isFinite)) p.#erster = structuredClone(d.erster);
    if (Array.isArray(d.gedacht)) p.#gedacht = new Map(d.gedacht.filter((x) => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && (typeof x[1] === 'string' || typeof x[1]?.art === 'string')));
    if (d.v === 1) for (const [lage, x] of p.#gedacht) if (x?.art === 'spiel' || lage.includes('ansage')) p.#gedacht.delete(lage);      // Ansagen von früher gelten nicht mehr
    p.#gib();
    const alt = d.v === 1 && wunschVon(d.aktionen.map((a) => [0, a]), 0);      // früher nannte jeder sein Spiel sofort
    const bots = () => {
      const s = () => p.#spiel.sicht(0).phase;
      do { while (p.schritt()); } while (d.v === 1 && p.dran && s() === 'ansage' && p.zug(fuerSpiel(alt, p.#spiel.optionen(), p.#regeln)));
    };
    try {
      for (const a of d.kreuz ? [] : d.aktionen) {       // Über Kreuz gibt es nicht mehr: neu geben
        bots();                                          // Sie sind berechenbar und spielen wieder dasselbe
        if (d.v === 1 && (a.art === 'spiel' || (a.art === 'weiter' && p.#spiel.sicht(0).phase !== 'klopfen'))) continue;      // schon erledigt
        if (p.fertig) break;                             // ältere Spielstände spielten einen verlorenen Tout noch zu Ende
        p.#nochmal(a);
      }
      // Auch was die Bots danach schon gelegt hatten. Alte Spielstände wissen das nicht: dann bis zum eigenen Zug.
      const seit = Number.isInteger(d.seit) ? d.seit : d.kreuz ? 0 : Infinity;
      for (let i = 0; i < seit && p.schritt(); i++);
    } catch {
      if (p.#gebucht) { const z = p.#zettel.pop(); z.betraege.forEach((b, i) => { p.#saldo[i] -= b; }); }
      p.#gedacht = new Map();
      p.#gib();
    }
    return p;
  }
}

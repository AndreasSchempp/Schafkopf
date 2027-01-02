import test from 'node:test';
import assert from 'node:assert/strict';
import { Spiel, spieleDurch } from '../src/spiel.js';
import { Partie } from '../src/partie.js';
import { regelBot } from '../src/bots/regel.js';
import { denkBot, ueberlege, zuEnde } from '../src/bots/denk.js';
import { gruppe } from '../src/regeln.js';

const regel = regelBot();
const KURZ = { runden: 12 };
const lagen = (von, bis, nimm) => {
  for (let start = von; start < bis; start++) {
    const s = new Spiel({ start, geber: start % 4 });
    for (let n = 0; !s.fertig;) {
      const p = s.amZug; const x = s.sicht(p); const o = s.optionen();
      if (x.phase === 'karte' && nimm(s, x, o, n++) === false) break;
      s.zug(p, regel(x, o));
    }
  }
};

test('Denk-Bot: schneller Nachspieler rechnet genau wie der echte Tisch', () => {
  const arten = new Set();
  let n = 0;
  lagen(0, 800, (s, x, o, nr) => {
    if (nr !== x.hand.length % 2 + 4 * (n % 6) + n % 3) { if (nr > 24) return false; return true; }
    const rest = [0, 1, 2, 3].map((q) => s.sicht(q).hand);
    const offen = [...x.stiche, x.stich];
    const haende = rest.map((h, q) => [...offen.flatMap((t) => t.karten.filter((_, i) => (t.von + i) % 4 === q)), ...h]);
    const partei = [0, 1, 2, 3].filter((q) => s.sicht(q).binPartei);
    const ruf = `${x.spiel.farbe}A`;
    const davon = x.spiel.art === 'sau' && offen.some((t) => t.karten.length && gruppe(t.karten[0], x.spiel) === x.spiel.farbe && t.karten[0] !== ruf && haende[t.von].includes(ruf));
    const e = zuEnde(x, { haende, partei, rest, davon }, o[0].karte);
    s.zug(x.platz, o[0]);
    spieleDurch(s, [regel, regel, regel, regel]);
    const z = s.sicht(0);
    if (z.stoss === x.stoss && z.retour === x.retour) { assert.deepEqual(e.betraege, [...s.ergebnis.betraege]); arten.add(x.spiel.art); n++; }
    return false;
  });
  assert.ok(n > 400 && arten.size >= 4, `${n} ${[...arten]}`);
});

test('Denk-Bot: entscheidet nur nach seiner Sicht, erlaubt und immer gleich', () => {
  let n = 0;
  lagen(300, 312, (s, x, o) => {
    if (o.length < 2) return;
    const karten = o.map((y) => y.karte);
    const a = ueberlege(x, karten, KURZ);
    assert.ok(karten.includes(a.karte));
    // Eine Kopie ohne jede Verbindung zum Tisch führt zum selben Ergebnis
    assert.deepEqual(ueberlege(structuredClone(x), karten, KURZ), a);
    n++;
  });
  assert.ok(n > 100);
});

test('Denk-Bot: kommt auch mit Ansagen zurecht, die kein Regel-Bot machen würde', () => {
  // Platz 0 sagt jedes Spiel an, das er darf: So etwas kennt der Regel-Bot nicht.
  const wild = (x, o) => (x.phase === 'ansage' ? o[o.length > 1 ? 1 + (x.hand[0].charCodeAt(1) % (o.length - 1)) : 0] : regel(x, o));
  const d = denkBot({ runden: 8 });
  for (let start = 0; start < 12; start++) assert.ok(spieleDurch(new Spiel({ start, geber: start % 4 }), [wild, d, d, d]).betraege);
});

test('Denk-Bot: klar stärker als der Regel-Bot, wo es darauf ankommt', () => {
  // Andis Spiel: Der Stich gehört dem Partner. Eine Zehn dazu, keine leere Karte.
  const hinten = { platz: 0, vorhand: 2, regeln: new Spiel().sicht(0).regeln, phase: 'karte', hand: ['E9', 'EZ', 'GZ', 'G9', 'G8'], klopfer: 1,
    ansagen: [{ platz: 2, art: 'weiter' }, { platz: 3, art: 'will' }, { platz: 0, art: 'weiter' }, { platz: 1, art: 'weiter' }, { platz: 3, art: 'spiel', spiel: { art: 'sau', farbe: 'S', zusatz: '' } }],
    spiel: { art: 'sau', farbe: 'S', zusatz: '' }, spieler: 3, binPartei: false, partei: [3, 1], stoss: null, retour: null,
    stiche: [{ von: 2, karten: ['S7', 'S8', 'SZ', 'SA'], gewinner: 1 }, { von: 1, karten: ['EO', 'H7', 'HZ', 'HA'], gewinner: 1 }, { von: 1, karten: ['HO', 'HK', 'H9', 'GA'], gewinner: 1 }],
    stich: { von: 1, karten: ['H8', 'SO', 'SU'] }, ergebnis: null };
  assert.ok(['GZ', 'EZ'].includes(ueberlege(hinten, hinten.hand, { runden: 60 }).karte));
});

/** Bot, der wie am Handy erst im Hintergrund denkt. */
const langsam = (zaehler) => Object.assign(denkBot(KURZ), { denke: async (x, k) => { zaehler.n++; await null; return ueberlege(x, k, KURZ).karte; } });
async function spiele(p, bis = Infinity) {
  for (let n = 0; !p.fertig && n < bis;) {
    await p.denke();
    if (p.schritt()) continue;
    if (!p.fertig) { p.botZug(regel); n++; }
  }
  return p;
}

test('Partie mit Denk-Bots: vorab denken, zurück, speichern und laden ergeben dasselbe Spiel', async () => {
  for (const start of [3, 11, 25]) {
    const z = { n: 0 };
    const bots = () => [langsam(z), langsam(z), langsam(z)];
    const p = await spiele(new Partie({ start, bots: bots() }));
    const ohne = new Partie({ start, bots: [denkBot(KURZ), denkBot(KURZ), denkBot(KURZ)] });
    while (!ohne.fertig) if (!ohne.schritt() && !ohne.fertig) ohne.botZug(regel);
    assert.deepEqual(p.stand(), ohne.stand());
    const gezaehlt = z.n;
    const ende = p.stand();
    // Zurück und wieder vor: dieselben Karten, ohne neu zu denken. Auch wenn inzwischen andere Bots am Tisch sitzen.
    p.zurueck();
    await spiele(p);
    assert.deepEqual(p.stand(), ende);
    const q = Partie.laden(JSON.parse(JSON.stringify(p.speichern())), { bots: [regel, regel, regel] });
    assert.deepEqual(q.stand(), ende);
    assert.equal(z.n, gezaehlt);
  }
});

test('Denk-Bot: kennt fremde Spielweisen und schließt aus Ansagen von Menschen nichts', () => {
  const mutig = regelBot({ spielweise: { mut: 1 } });
  let art = 0; let mensch = 0;
  lagen(900, 940, (s, x, o) => {
    if (x.stiche.length !== 1 || x.spieler === null || x.platz === x.spieler || o.length < 3) return x.stiche.length < 2;
    const k = o.map((a) => a.karte);
    const cent = (wie) => JSON.stringify(ueberlege(x, k, { runden: 20, ...wie }));
    const basis = cent({});
    assert.equal(cent({ bots: [regel, regel, regel, regel] }), basis);
    art += cent({ bots: [0, 1, 2, 3].map(() => mutig) }) !== basis;
    mensch += cent({ frei: [x.spieler] }) !== basis;
    return false;
  });
  assert.ok(art > 5 && mensch > 5, `${art} ${mensch}`);
});

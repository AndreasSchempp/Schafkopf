// Sucht in Bot-Spielen nach Endspielen mit genau einer richtigen Karte und schreibt sie nach src/raetsel-daten.js.
// Aufruf: node raetsel-bauen.js [Sekunden]. Achtung: Neue Rätsel bekommen neue Nummern, der Fortschritt am Handy passt dann nicht mehr.
import { writeFileSync } from 'node:fs';
import { augen, geben, zufall } from './src/karten.js';
import { regelBot } from './src/bots/regel.js';
import { blattpunkte } from './src/bots/blatt.js';
import { bestesSpiel, ohneAnsage } from './src/auswertung.js';
import { Spiel } from './src/spiel.js';
import { amZug, lege, loeser, zuEnde } from './src/loeser.js';

const SEKUNDEN = Number(process.argv[2] ?? 50);
const STUFEN = [{ name: 'leicht', karten: 3, knackpunkte: 1 }, { name: 'mittel', karten: 4, knackpunkte: 1 }, { name: 'schwer', karten: 5, knackpunkte: 2 }];
// Je Stufe 20: Wer bin ich und was wird gespielt?
const PLAN = { 'solo/spieler': 5, 'solo/gegner': 3, 'wenz/spieler': 3, 'wenz/gegner': 1, 'geier/spieler': 2, 'geier/gegner': 1, 'sau/spieler': 3, 'sau/gegner': 2 };
const bot = regelBot();
const gefunden = STUFEN.map(() => Object.fromEntries(Object.keys(PLAN).map((k) => [k, []])));
const ende = Date.now() + SEKUNDEN * 1000;
const voll = (i) => Object.entries(PLAN).every(([k, n]) => gefunden[i][k].length >= n);

function pruefe(lage, ziel, sicht, optionen, stufe) {
  const l = loeser(lage);
  const z = l.zuege(lage);
  if (z.length < Math.min(3, STUFEN[stufe].karten)) return null;
  if (z[0].wert < ziel || z[1].wert >= ziel) return null;                 // genau eine Karte führt zum Ziel
  const falle = bot(sicht, optionen).karte !== z[0].karte;                // der Bot tappt hinein: nicht offensichtlich
  if (!falle && stufe > 0) return null;
  let knack = 0;
  for (let x = lage; !zuEnde(x);) {                                       // Wie oft muss man unterwegs genau treffen?
    if (amZug(x) === 0) {
      const m = l.zuege(x);
      if (m.length > 1 && m[1].wert < ziel) knack++;
      x = lege(x, m[0].karte);
    } else x = lege(x, l.antwort(x, ziel));
  }
  return knack >= STUFEN[stufe].knackpunkte ? { falle, knack } : null;
}

let gesehen = 0;
for (let start = 1; Date.now() < ende && !STUFEN.every((_, i) => voll(i)); start++) {
  const haende = geben(zufall(start));
  const dreher = start % 4;                                               // wer spielt?
  const hand = haende[dreher];
  const art = ['solo', 'wenz', 'geier', 'sau'][Math.floor(start / 4) % 4];
  const spiel = art === 'sau' ? ohneAnsage(hand) : bestesSpiel(hand, art);
  if (!spiel || (art !== 'sau' && blattpunkte(hand, spiel) < { solo: 10, wenz: 7.5, geier: 7.5 }[art])) continue;
  const tisch = new Spiel({ haende, geber: 3, regeln: { klopfen: { an: false } } });
  while (!tisch.fertig) {
    const p = tisch.amZug;
    const s = tisch.sicht(p);
    const opt = tisch.optionen();
    if (s.phase === 'ansage') { tisch.zug(p, p === dreher ? { art: 'spiel', spiel } : opt.find((o) => o.art === 'weiter')); continue; }
    if (s.phase === 'stoss') { tisch.zug(p, { art: 'weiter' }); continue; }
    const n = s.hand.length;
    const stufe = STUFEN.findIndex((x) => x.karten === n);
    const partei = s.partei;
    if (stufe >= 0 && partei && opt.length > 1) {
      const wirAbs = partei.includes(p) ? partei : [0, 1, 2, 3].filter((x) => !partei.includes(x));
      const topf = `${art}/${partei.includes(p) ? 'spieler' : 'gegner'}`;
      if (gefunden[stufe][topf].length < PLAN[topf]) {
        const weg = new Set([...s.stiche.flatMap((x) => x.karten), ...s.stich.karten]);
        const dreh = (x) => (x - p + 4) % 4;
        const lage = {
          spiel: { art: spiel.art, farbe: spiel.farbe, zusatz: '' },
          haende: [0, 1, 2, 3].map((i) => haende[(p + i) % 4].filter((k) => !weg.has(k))),
          stich: { von: dreh(s.stich.von), karten: [...s.stich.karten] },
          wir: wirAbs.map(dreh).sort(),
          punkte: s.stiche.filter((x) => wirAbs.includes(x.gewinner)).reduce((a, x) => a + augen(x.karten), 0),
        };
        const ziel = partei.includes(p) ? 61 : 60;
        gesehen++;
        const g = pruefe(lage, ziel, s, opt, stufe);
        if (g) {
          gefunden[stufe][topf].push({ ...lage, ziel, spieler: dreh(dreher) });
          break;                                                          // höchstens ein Rätsel je Spiel
        }
      }
    }
    tisch.zug(p, bot(s, opt));
  }
}

const aus = STUFEN.flatMap(({ name }, i) => {
  const toepfe = Object.values(gefunden[i]).map((t) => [...t]);
  const gemischt = [];
  while (toepfe.some((t) => t.length)) for (const t of toepfe) if (t.length) gemischt.push(t.shift());
  console.log(name, gemischt.length, Object.entries(gefunden[i]).map(([k, t]) => `${k} ${t.length}`).join(', '));
  return gemischt.map((r, j) => ({ id: `${name}-${j + 1}`, stufe: name, ...r }));
});
console.log(`${gesehen} Lagen geprüft`);
writeFileSync(new URL('./src/raetsel-daten.js', import.meta.url), `// Erzeugt von raetsel-bauen.js, nicht von Hand ändern. Platz 0 bist du.\nexport const RAETSEL = [\n${aus.map((r) => `  ${JSON.stringify(r)},`).join('\n')}\n];\n`);

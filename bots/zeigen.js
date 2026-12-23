// npm run zeigen 7 -> Spiel Nr. 7 als Text, npm run turnier -> viele Spiele mit vier Regel-Bots und Vergleich mit Zufall
import { Spiel, spieleDurch } from './src/spiel.js';
import { zufallsBot } from './src/bots/zufall.js';
import { regelBot } from './src/bots/regel.js';
import { turnier, vergleich } from './src/turnier.js';

const NAMEN = { sau: 'Sauspiel', wenz: 'Wenz', geier: 'Geier', fwenz: 'Farbwenz', solo: 'Solo', ramsch: 'Ramsch', kreuz: 'Über Kreuz' };
const FARBE = { E: 'Eichel', G: 'Gras', H: 'Herz', S: 'Schellen' };
const WERT = { A: 'Sau', Z: '10', K: 'König', O: 'Ober', U: 'Unter' };
const karte = (k) => `${FARBE[k[0]]}-${WERT[k[1]] ?? k[1]}`;
const bots = [1, 2, 3, 4].map(() => regelBot());

if (process.argv[2] === 'turnier') {
  const n = Number(process.argv[3] ?? 5000);
  const t = turnier(bots, { spiele: n });
  console.log(`${n} Spiele, Cent je Spiel: ${t.saldo.map((s, p) => `Bot ${p + 1}: ${(s / n).toFixed(2)}`).join(' | ')}`);
  for (const [art, a] of Object.entries(t.arten)) {
    console.log(`${NAMEN[art]}: ${a.anzahl}${art === 'ramsch' ? '' : `, Spieler gewinnt ${Math.round((100 * a.gewonnen) / a.anzahl)} %`}`);
  }
  const v = vergleich(() => regelBot(), (i) => zufallsBot({ start: 1000 + i }), { spiele: Math.ceil(n / 2) });
  console.log(`Regel-Bot gegen Zufalls-Bot: ${v.toFixed(1)} Cent je Spiel`);
} else {
  const sp = new Spiel({ start: Number(process.argv[2] ?? 1) });
  const e = spieleDurch(sp, bots);
  const s = sp.sicht(0);
  const wer = (p) => `Bot ${p + 1}`;
  if (s.klopfer !== null) console.log(`${wer(s.klopfer)} klopft.`);
  console.log(`${NAMEN[s.spiel.art]}${s.spiel.farbe ? ` ${FARBE[s.spiel.farbe]}` : ''}${s.spieler === null ? '' : `, ${wer(s.spieler)} spielt`}`);
  if (s.stoss !== null) console.log(`${wer(s.stoss)} gibt Stoß.`);
  if (s.retour !== null) console.log(`${wer(s.retour)} gibt Retour.`);
  s.stiche.forEach((x, i) => console.log(`${i + 1}. ${wer(x.von)} beginnt: ${x.karten.map(karte).join(', ')} -> ${wer(x.gewinner)}`));
  console.log(`Gewonnen: ${e.gewinner.map(wer).join(', ')}. Cent: ${e.betraege.join(' / ')}`);
}

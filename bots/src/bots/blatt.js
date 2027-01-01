// Wie gut ist mein Blatt für ein bestimmtes Spiel? Eine Punktzahl nach Faustregeln, nur aus der eigenen Hand.
import { FARBEN } from '../karten.js';
import { gruppe, truempfe } from '../regeln.js';

export function blattpunkte(hand, spiel) {
  const tr = truempfe(spiel);
  let p = 0;
  if (spiel.art === 'wenz' || spiel.art === 'geier') {
    // Wenige Trümpfe: Sauen und die Karten direkt dahinter machen die Stiche.
    p += 2 * hand.filter((k) => gruppe(k, spiel) === 'T').length + (hand.includes(tr[0]) ? 0.5 : 0);
    for (const f of FARBEN) {
      if (!hand.includes(f + 'A')) continue;
      p += 1.5;
      if (hand.includes(f + 'Z')) p += hand.includes(f + 'K') ? 2 : 1;
    }
    return p;
  }
  // Viele Trümpfe: Anzahl zählt, Ober und Unter zählen extra, freie Farben helfen beim Stechen.
  const je = { T: 0, E: 0, G: 0, H: 0, S: 0 };
  for (const k of hand) {
    const g = gruppe(k, spiel);
    je[g]++;
    if (g === 'T') p += k === tr[0] ? 2.5 : k[1] === 'O' ? 2 : k[1] === 'U' ? 1.5 : 1;
  }
  if (tr[0][1] === 'U' && hand.includes(tr[0])) p -= 0.5;      // Farbwenz: Der höchste Trumpf ist ein Unter
  for (const f of FARBEN) {
    if (gruppe(f + '7', spiel) === 'T') continue;  // das ist die Trumpffarbe
    if (!je[f]) p += 0.5;
    else if (hand.includes(f + 'A')) p += 1;
  }
  return p;
}

// Wie gut ist mein Blatt für ein bestimmtes Spiel? Eine Punktzahl nach Faustregeln, nur aus der eigenen Hand.
import { FARBEN } from '../karten.js';
import { gruppe, truempfe } from '../regeln.js';

export function blattpunkte(hand, spiel) {
  const tr = truempfe(spiel);
  const meine = hand.filter((k) => tr.includes(k));
  const farbe = (f) => hand.filter((k) => gruppe(k, spiel) === f);
  let p = 0;
  if (spiel.art === 'wenz' || spiel.art === 'geier') {
    // Wenige Trümpfe: Sauen und die Karten direkt dahinter machen die Stiche.
    p += 2 * meine.length + (hand.includes(tr[0]) ? 0.5 : 0);
    for (const f of FARBEN) {
      if (!hand.includes(f + 'A')) continue;
      p += 1.5;
      if (hand.includes(f + 'Z')) p += hand.includes(f + 'K') ? 2 : 1;
    }
    return p;
  }
  // Viele Trümpfe: Anzahl zählt, Ober und Unter zählen extra, freie Farben helfen beim Stechen.
  p += meine.length + (hand.includes(tr[0]) ? 0.5 : 0);
  p += meine.filter((k) => k[1] === 'O').length + 0.5 * meine.filter((k) => k[1] === 'U').length;
  for (const f of FARBEN) {
    if (tr.includes(f + '7')) continue;            // das ist die Trumpffarbe
    if (!farbe(f).length) p += 0.5;
    else if (hand.includes(f + 'A')) p += 1;
  }
  return p;
}

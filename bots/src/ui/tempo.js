// Spieltempo, gemeinsam für Spielen und Rätsel. Millisekunden je Bot-Zug, je liegendem Stich und je Lesepause.
const STUFEN = {
  gemütlich: { bot: 1300, stich: 3200, lesen: 2400 },
  normal: { bot: 850, stich: 2200, lesen: 1700 },
  flott: { bot: 480, stich: 1150, lesen: 1100 },
};
const NAMEN = Object.keys(STUFEN);
const SPEICHER = 'sk-tempo';
let stufe = 'normal';
try { if (NAMEN.includes(localStorage.getItem(SPEICHER))) stufe = localStorage.getItem(SPEICHER); } catch { /* dann normal */ }

export const tempo = () => STUFEN[stufe];
export const tempoName = () => stufe;
export function naechstesTempo() {
  stufe = NAMEN[(NAMEN.indexOf(stufe) + 1) % NAMEN.length];
  try { localStorage.setItem(SPEICHER, stufe); } catch { /* gilt dann nur bis zum Schließen */ }
}

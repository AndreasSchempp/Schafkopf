// Bausteine, die alle Figuren teilen: Linien, Kartenfächer, Hände, Kartenrückseite.

export const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const strich = (d, farbe, breite = 1.6, mehr = '') => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round" ${mehr}/>`;

/** Ein Kartenfächer von hinten, Drehpunkt unten in der Mitte. */
export const faecher = (x, y, dreh) => `<g transform="translate(${x} ${y}) rotate(${dreh})">${reihe(7, (i) => `<use href="#rk" transform="rotate(${(i - 3) * 12})"/>`)}</g>`;
/** Vier Finger, die von der Seite über die Karten greifen. s = 1: Hand kommt von links, -1: von rechts. nagel = Nagellack, ring = Finger mit Ring. */
export const finger = (x, y, s, farbe, linie, { dreh = 0, nagel = '', ring = -1 } = {}) => `<g transform="translate(${x} ${y}) scale(${s} 1) rotate(${dreh})"><path d="M-17-8Q-8-14 0-11L3 9Q-6 15-17 10z" fill="${farbe}"/>${reihe(4, (i) => {
  const b = [17, 19, 18, 14][i]; const o = -12 + i * 5.4;
  return `<rect x="-6" y="${o}" width="${b}" height="5.800" rx="2.900" fill="${farbe}" stroke="${linie}" stroke-width=".8"/>${nagel ? `<rect x="${b - 11}" y="${o + 1.2}" width="4.600" height="3.400" rx="1.600" fill="${nagel}"/>` : ''}${i === ring ? `<rect x="0" y="${o}" width="3.400" height="5.800" rx="1" fill="#e6bd4d"/>` : ''}`;
})}<path d="M-8-9Q-12 0-7 9L-17 10V-8z" fill="${farbe}"/></g>`;

/** Rückseite einer Karte, wird von den Fächern benutzt. */
export const rueckseite = '<g id="rk"><rect x="-10.500" y="-44" width="21" height="34" rx="2.600" fill="#fdf9ef" stroke="#3a2a20" stroke-width=".5"/><rect x="-8.500" y="-42" width="17" height="30" rx="1.500" fill="#2d5c94"/><path d="M0-38 5-27 0-16-5-27z" fill="none" stroke="#c9dcf2" stroke-width="1.100"/><circle cx="0" cy="-27" r="1.500" fill="#c9dcf2"/></g>';

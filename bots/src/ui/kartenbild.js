// Eigene Zeichnungen im Stil bayerischer Karten, komplett als SVG (keine fremden Bilder).
// Wert und Farbe stehen groß in der Ecke, damit man sie auch am Handy sofort erkennt.
import { FARBEN } from '../karten.js';

const ZEICHEN = {
  E: `<path d="M50 3c4 0 6 3 5 8l-2 9h-7l-1-9c-1-5 1-8 5-8z" fill="#5d7a2c"/>
<path d="M22 46c0 26 13 42 28 51 15-9 28-25 28-51z" fill="#d9a441"/><path d="M50 46v51c15-9 28-25 28-51z" fill="#b97a22"/>
<path d="M33 52c1 13 5 22 10 29" fill="none" stroke="#f6d88d" stroke-width="5" stroke-linecap="round"/>
<path d="M14 47c0-19 15-30 36-30s36 11 36 30c-22 6-50 6-72 0z" fill="#4f7d33"/><path d="M50 17c21 0 36 11 36 30-11 3-23 4.500-36 4.500z" fill="#3a6126"/>
<path d="M27 26l12 23M41 19l10 31M61 19l-12 31M74 27L62 49" stroke="#28451a" stroke-width="2.500" opacity=".6"/>`,
  G: `<path d="M50 2C64 20 92 34 92 58c0 15-11 23-22 23-9 0-16-5-20-12-4 7-11 12-20 12C19 81 8 73 8 58 8 34 36 20 50 2z" fill="#3f9142"/>
<path d="M50 2c14 18 42 32 42 56 0 15-11 23-22 23-9 0-16-5-20-12z" fill="#2b6f34"/>
<path d="M50 16v64M50 38L31 52M50 38l19 14M50 56L33 69M50 56l17 13" stroke="#cfe3a0" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M50 72c1 11-2 18-8 25h12c4-7 4-15 1-25z" fill="#8a5a24"/>`,
  H: `<path d="M50 96C24 74 6 57 6 34 6 18 17 8 29 8c10 0 17 6 21 15C54 14 61 8 71 8c12 0 23 10 23 26 0 23-18 40-44 62z" fill="#d33a32"/>
<path d="M50 23C54 14 61 8 71 8c12 0 23 10 23 26 0 23-18 40-44 62z" fill="#a9241f"/>
<path d="M17 36c0-10 5-16 12-17" fill="none" stroke="#f7b0a4" stroke-width="6" stroke-linecap="round"/>`,
  S: `<circle cx="50" cy="50" r="45" fill="#eab52f"/><path d="M50 5a45 45 0 0 1 0 90z" fill="#c98b16"/>
<path d="M5.500 43h89a45 45 0 0 1 0 14h-89a45 45 0 0 1 0-14z" fill="#b8332c"/><path d="M5.500 43h89M5.500 57h89" stroke="#7d1d19" stroke-width="2.500"/>
<path d="M50 63v20" stroke="#5a3a08" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="84" r="6.500" fill="#5a3a08"/>
<path d="M20 34c5-10 12-15 21-18" fill="none" stroke="#fbe7a1" stroke-width="6" stroke-linecap="round"/>`,
};
const TINTE = { E: '#4f2d0c', G: '#1c5c26', H: '#b3201b', S: '#94600a' };
// Gewand: Hauptfarbe, Schatten, Besatz
const STOFF = { E: ['#a4552a', '#7c3b1a', '#e8c35a'], G: ['#3b7f46', '#285c32', '#e8c35a'], H: ['#c23b34', '#8f2421', '#f0d27a'], S: ['#33679b', '#234a72', '#eab52f'] };
const HAAR = { E: '#5b3517', G: '#8a5a24', H: '#2f2219', S: '#a87025' };

const zeichen = (f, x, y, g) => `<use href="#z${f}" x="${x - g / 2}" y="${y - g / 2}" width="${g}" height="${g}"/>`;

/** Einmal in die Seite einfügen, bevor Karten gezeigt werden. */
export function symbole() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${FARBEN.map((f) => `<symbol id="z${f}" viewBox="0 0 100 100">${ZEICHEN[f]}</symbol>`).join('')}</svg>`;
}

// Links bleibt eine Spalte frei für Wert und Farbe: Im Fächer und im Stich sieht man oft nur diesen Rand.
const [L, M, R] = [49, 64.5, 80];
const PLAETZE = {
  7: [[L, 32], [R, 32], [L, 80], [R, 80], [L, 128], [R, 128], [M, 56]],
  8: [[L, 32], [R, 32], [L, 80], [R, 80], [L, 128], [R, 128], [M, 56], [M, 104]],
  9: [[L, 28], [R, 28], [L, 63], [R, 63], [L, 97], [R, 97], [L, 132], [R, 132], [M, 80]],
  Z: [[L, 28], [R, 28], [L, 63], [R, 63], [L, 97], [R, 97], [L, 132], [R, 132], [M, 45.5], [M, 114.5]],
};

function figur(f, w) {
  const [stoff, dunkel, gold] = STOFF[f];
  const haar = w === 'K' ? '#8b8378' : HAAR[f];
  const rumpf = `<path d="M17 80c1-15 12-22 25-24h16c13 2 24 9 25 24z" fill="${stoff}"/><path d="M50 56h8c13 2 24 9 25 24H50z" fill="${dunkel}"/>
<path d="M28 80c0-7 2-12 5-16M72 80c0-7-2-12-5-16" stroke="${gold}" stroke-width="2" fill="none"/>`;
  const kopf = `<path d="M45 48h10v9c-3 4-7 4-10 0z" fill="#d9a27a"/><path d="M36.500 34c-2 10 0 17 3 20 2-3 2-12 1-18zM63.500 34c2 10 0 17-3 20-2-3-2-12-1-18z" fill="${haar}"/>
<ellipse cx="50" cy="38" rx="11.500" ry="14" fill="#f1c9a2"/><path d="M50 24c7 0 11.500 6 11.500 14S57 52 50 52z" fill="#e5b48a" opacity=".6"/>
<path d="M42.500 34.500q3-2 5 0M52.500 34.500q3-2 5 0" stroke="${haar}" stroke-width="1.500" fill="none" stroke-linecap="round"/>
<circle cx="45.200" cy="37.500" r="1.300" fill="#2b1d14"/><circle cx="54.800" cy="37.500" r="1.300" fill="#2b1d14"/><path d="M50 38l-1.500 5h2.500" stroke="#a86f48" stroke-width="1.100" fill="none"/>`;
  if (w === 'K') {
    return `${rumpf}<path d="M31 59c9 9 29 9 38 0l5 9c-13 11-35 11-48 0z" fill="#fbf6e8" stroke="#cdbf9d" stroke-width=".8"/><path d="M34 65l1 3M42 69l.5 3M50 70v3M58 69l-.5 3M66 65l-1 3" stroke="#3a2a1c" stroke-width="1.600" stroke-linecap="round"/>
${kopf}<path d="M39 41c0 12 5 22 11 24 6-2 11-12 11-24-3 4-7 3-11 3s-8 1-11-3z" fill="#a59c8f"/><path d="M46.500 47.500q3.500 2 7 0" stroke="#8f2f25" stroke-width="1.700" fill="none" stroke-linecap="round"/>
<path d="M36 28l-4-18 9 8 9-12 9 12 9-8-4 18z" fill="#eab52f" stroke="#9a6a10" stroke-width="1"/><path d="M36 28h28v-4.500H36z" fill="#c98b16"/><circle cx="50" cy="19" r="2.300" fill="#c23b34"/><circle cx="41" cy="22" r="1.600" fill="#33679b"/><circle cx="59" cy="22" r="1.600" fill="#33679b"/>
<path d="M82 80l-3-36" stroke="#c98b16" stroke-width="3" stroke-linecap="round"/><circle cx="78.700" cy="40" r="5" fill="#eab52f" stroke="#9a6a10"/><path d="M78.500 35v-7M75.500 31h6" stroke="#9a6a10" stroke-width="2"/>`;
  }
  if (w === 'O') {
    return `<path d="M82 78V24l2.500-6 2.500 6v54z" fill="#dfe5e8" stroke="#7d8a90" stroke-width=".8"/>
${rumpf}<path d="M76 66h17" stroke="#c98b16" stroke-width="3.500" stroke-linecap="round"/><path d="M84.500 66v10" stroke="#5b3517" stroke-width="4" stroke-linecap="round"/>
<path d="M36 57c8 7 20 7 28 0l2 6c-9 7-23 7-32 0z" fill="#fbf6e8" stroke="#cdbf9d" stroke-width=".8"/><circle cx="50" cy="69" r="1.700" fill="${gold}"/><circle cx="50" cy="76" r="1.700" fill="${gold}"/>
${kopf}<path d="M50 45c-3-2-7-1-10 2 4 1 7 1 10-1 3 2 6 2 10 1-3-3-7-4-10-2z" fill="${haar}"/><path d="M48 49.500h4" stroke="#8f2f25" stroke-width="1.500" stroke-linecap="round"/>
<path d="M63 22c4-13 14-15 20-11-6 0-9 4-10 11z" fill="#fbf6e8" stroke="#b9ab88" stroke-width=".8"/>
<path d="M37 28c0-13 5-18 13-18s13 5 13 18z" fill="${dunkel}"/><path d="M27 28c8-5 38-5 46 0-8 5-38 5-46 0z" fill="${stoff}"/><path d="M37 25h26" stroke="${gold}" stroke-width="2.500"/>`;
  }
  return `<path d="M84 80V22" stroke="#8a5a24" stroke-width="3" stroke-linecap="round"/><path d="M84 12l4 11h-8zM80 25c-8-1-9 10-2 13l6-3 5 2V25z" fill="#cfd7db" stroke="#7d8a90" stroke-width=".8"/>
${rumpf}<path d="M42 57l8 12 8-12z" fill="#fbf6e8"/><path d="M42 57l8 12 8-12" stroke="${gold}" stroke-width="2" fill="none"/><path d="M50 69v11" stroke="${gold}" stroke-width="1.500"/>
${kopf}<path d="M46.500 47.500q3.500 2.500 7 0" stroke="#8f2f25" stroke-width="1.500" fill="none" stroke-linecap="round"/>
<path d="M34 29c-3-12 8-19 19-17 11 1 16 9 13 15-10-3-22-3-32 2z" fill="${stoff}"/><path d="M36 29c9-5 20-5 29-2" stroke="${gold}" stroke-width="2.500" fill="none"/><circle cx="62" cy="18" r="2.500" fill="${gold}"/>`;
}

function motiv(f, w) {
  if (PLAETZE[w]) return PLAETZE[w].map(([x, y]) => zeichen(f, x, y, 22)).join('');
  if (w === 'A') {
    const blatt = (a) => `<path d="M50 38c5 3 5 9 0 12-5-3-5-9 0-12z" transform="rotate(${a} 50 80)"/>`;
    return `<g transform="translate(17 13) scale(.84)"><circle cx="50" cy="80" r="36" fill="none" stroke="#c98b16" stroke-width="1.200"/><g fill="#d9a441">${Array.from({ length: 16 }, (_, i) => blatt(i * 22.5)).join('')}</g>${zeichen(f, 50, 80, 50)}
<path d="M24 131l7 6-7 6h52l-7-6 7-6z" fill="${STOFF[f][0]}"/><text x="50" y="141" text-anchor="middle" font-size="10" font-weight="700" fill="#fff8e6" letter-spacing="2">SAU</text></g>`;
  }
  const halb = figur(f, w);
  return `<svg x="0" y="0" width="100" height="80" viewBox="0 0 100 80">${halb}</svg><g transform="rotate(180 50 80)"><svg x="0" y="0" width="100" height="80" viewBox="0 0 100 80">${halb}</svg></g><path d="M8 80h84" stroke="${STOFF[f][2]}" stroke-width="3"/><path d="M8 78.300h84M8 81.700h84" stroke="#7a5a20" stroke-width=".7"/>`;
}

const kurz = (w) => (w === 'Z' ? '10' : w);

/** Eine große Karte als SVG-Text. */
export function karte(k) {
  const [f, w] = k;
  const ecke = `<text x="${w === 'Z' ? 16 : 17}" y="32" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="${w === 'Z' ? 28 : 35}" font-weight="700" fill="${TINTE[f]}" stroke="#fffaf0" stroke-width="5" paint-order="stroke" stroke-linejoin="round"${w === 'Z' ? ' letter-spacing="-2"' : ''}>${kurz(w)}</text>${zeichen(f, 17, 51, 27)}`;
  // Bilder stehen auf dem Kopf genauso da, Zahlkarten und Sau brauchen unten keinen zweiten Wert.
  const unten = 'KOU'.includes(w) ? `<g transform="rotate(180 50 80)">${ecke}</g>` : '';
  return `<svg class="karte" viewBox="0 0 100 160" font-family="Georgia,'Times New Roman',serif" aria-hidden="true"><rect x=".75" y=".75" width="98.500" height="158.500" rx="8" fill="#fffaf0" stroke="#b9ab88" stroke-width="1.500"/>${motiv(f, w)}${ecke}${unten}</svg>`;
}

/** Kleine Karte für die Auswahl: nur Wert und Farbzeichen, dafür gut lesbar. */
export function kleineKarte(k) {
  const [f, w] = k;
  return `<svg viewBox="0 0 40 52" font-family="Georgia,'Times New Roman',serif" aria-hidden="true"><text x="20" y="22" text-anchor="middle" font-size="20" font-weight="700" fill="${TINTE[f]}">${kurz(w)}</text>${zeichen(f, 20, 37, 21)}</svg>`;
}

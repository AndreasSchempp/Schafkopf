// Besondere Looks für Feste: was die drei anhaben, wie die Stube geschmückt ist und wann das von selbst kommt.
// Neuer Anlass: einen Eintrag in LOOKS ergänzen, mehr braucht es nicht.
import { resi, trachtenhut, vroni, xaver } from './figuren.js';
import * as rocker from './figuren-fasching.js';
import { reihe, strich } from './figurenteile.js';

const SPEICHER = 'sk-look';
const TAG = 864e5;

/** Ostersonntag (Gaußsche Formel in der Fassung von Butcher). */
export function ostern(jahr) {
  const a = jahr % 19; const b = Math.floor(jahr / 100); const c = jahr % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const x = h + l - 7 * m + 114;
  return new Date(jahr, Math.floor(x / 31) - 1, (x % 31) + 1);
}
const tageNachOstern = (d) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - ostern(d.getFullYear())) / TAG);
const mt = (d) => (d.getMonth() + 1) * 100 + d.getDate();
/** Wiesn: 16 Tage bis zum ersten Sonntag im Oktober, mindestens bis zum 3. Oktober. */
function wiesn(d) {
  const erster = new Date(d.getFullYear(), 9, 1);
  const sonntag = 1 + ((7 - erster.getDay()) % 7);
  const ende = new Date(d.getFullYear(), 9, Math.max(3, sonntag));
  const start = new Date(d.getFullYear(), 9, sonntag - 15);
  const heute = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return heute >= start && heute <= ende;
}

/* ---------- Teile zum Anziehen ---------- */

const zipfel = (g = 1) => `<g transform="scale(${g})"><path d="M-28-16Q-28-46-4-58 22-64 40-40 46-30 45-20 34-34 25-34 30-26 28-16 0-24-28-16z" fill="#c4242f"/><path d="M-28-16Q-28-46-4-58-16-40-15-20z" fill="#8f1520" opacity=".6"/>${strich('M2-54Q22-50 30-36M-6-46Q8-44 18-34', '#8f1520', 1.200)}<path d="M-32-13Q-35-22-27-24 0-32 27-24 35-22 32-13 28-9 22-12 0-19-22-12-28-9-32-13z" fill="#fffdf8"/>${strich('M-25-17Q-21-21-17-18M-10-20Q-6-24-2-21M6-21Q10-24 14-20M19-18Q23-21 26-17', '#d9d3c8', 1.200)}<circle cx="45" cy="-17" r="6.500" fill="#fffdf8"/>${strich('M42-15Q45-12 48-15', '#d9d3c8', 1.200)}</g>`;
const geweih = `${strich('M-14-36Q-24-46-22-62M-21-52-31-57M-23-45-32-45M17-36Q27-46 25-62M24-52 34-57M26-45 35-45', '#8a5a30', 4)}${strich('M-15-38Q-23-47-21-60M18-38Q26-47 24-60', '#b9824e', 1.200)}<path d="M-25-29Q2-44 28-29" fill="none" stroke="#c4242f" stroke-width="3"/>`;
const stechpalme = '<g transform="translate(4 -31)"><path d="M0 0Q-5-8-14-7-12-3-16-1-12 1-13 5-5 5 0 0zM0 0Q5-8 14-7 12-3 16-1 12 1 13 5 5 5 0 0z" fill="#2c7a45" stroke="#17502b" stroke-width=".8"/><circle cx="-2.500" cy="0" r="2.800" fill="#d3273a"/><circle cx="2.500" cy="-.500" r="2.800" fill="#d3273a"/><circle cx="0" cy="3.300" r="2.800" fill="#b71c2e"/></g>';
const kugelohr = (x) => `<path d="M${x} 9V12" stroke="#d3a43a" stroke-width="1.200"/><circle cx="${x}" cy="16" r="4" fill="#d3273a"/><circle cx="${x - 1.3}" cy="14.600" r="1.100" fill="#ffb3b0"/>`;
const schal = (a, b) => `<path d="M-19 41Q0 56 19 41L22 52Q0 68-22 52z" fill="${a}"/><path d="M6 55 18 52 24 92 11 95z" fill="${a}"/>${strich('M-13 47-15 57M-4 51-5 61M5 51 6 61M13 47 15 57', b, 3)}${strich('M9 68 21 65M11 80 23 77', b, 3)}${strich('M12 96V101M16 95V100M20 94V99M23 93V98', a, 1.500)}`;
const partyhut = (a, b, x = 0) => `<g transform="translate(${x} -26) rotate(${x ? 10 : -8})"><path d="M-15 0 0-42 15 0Q0 6-15 0z" fill="${a}"/>${strich('M-11-10Q0-5 11-10M-7-21Q0-17 7-21', b, 3)}${reihe(8, (i) => strich(`M0-42L${(Math.cos(i * 0.785) * 7).toFixed(1)} ${(-42 + Math.sin(i * 0.785) * 7).toFixed(1)}`, b, 1.600))}</g>`;
const zylinder = '<path d="M-46-10Q-42-18-30-20H30Q42-18 46-10 25-15 0-15T-46-10z" fill="#17171c"/><path d="M-29-13V-24H29V-13Q0-20-29-13z" fill="#17171c"/><path d="M-28-18-32-62Q0-70 32-62L28-18Q0-25-28-18z" fill="#2b2b34"/><path d="M-28-18-32-62Q-25-64-17-65.500L-16-21z" fill="#17171c"/><path d="M-28.500-18Q0-26 28.500-18L29.600-30Q0-38-29.600-30z" fill="#d9b24a"/><path d="M14-58 16-30" stroke="#4a4a57" stroke-width="3" stroke-linecap="round"/>';
const fliege = '<path d="M0 50-13 43V58zM0 50 13 43V58z" fill="#1d1d23"/><circle cy="50.500" r="3" fill="#33333d"/>';
const hasenohren = '<g><path d="M-10-34Q-26-60-18-78-6-72-3-36zM10-36Q12-70 26-76 34-58 18-33z" fill="#f4efe8" stroke="#cfc5b8" stroke-width=".8"/><path d="M-9-40Q-19-60-16-71-9-64-6-40zM13-40Q15-64 24-69 27-58 17-38z" fill="#f2a9ae"/><path d="M-25-29Q2-44 28-29" fill="none" stroke="#f4efe8" stroke-width="3.500"/></g>';
const blume = (x, y, f, g = 1) => `<g transform="translate(${x} ${y}) scale(${g})">${reihe(5, (i) => `<circle cy="-3.600" r="2.900" fill="${f}" transform="rotate(${i * 72})"/>`)}<circle r="2.200" fill="#ffe08a"/></g>`;
const kranz = `${strich('M-26-17Q0-40 27-15', '#4d8f4f', 3.500)}${blume(-23, -20, '#f28ca8')}${blume(-13, -27, '#fff3c9')}${blume(-1, -30, '#b48be0')}${blume(12, -28, '#f28ca8')}${blume(23, -20, '#fff3c9')}`;
const eihut = (hut) => `${hut}<g transform="rotate(-14 -20 -34)"><ellipse cx="-20" cy="-36" rx="7" ry="9.500" fill="#5bb0d8"/>${strich('M-26.500-38Q-23-35-20-38T-13.500-38M-26-32Q-23-29-20-32T-14-32', '#fff', 1.600)}</g>`;
const lebkuchen = (x, text, f) => `<g transform="translate(${x} 22)">${strich('M-10 38Q-4 10 0 0 4 10 10 38', f, 2)}<path d="M0 74C-27 58-25 36-13 36-5 36-1 41 0 45 1 41 5 36 13 36 25 36 27 58 0 74z" fill="#8a4a22"/><path d="M0 70C-23 56-21.500 39-12.500 39-5 39-1 45 0 49 1 45 5 39 12.500 39 21.500 39 23 56 0 70z" fill="none" stroke="#fff" stroke-width="2.200" stroke-dasharray=".1 3.300" stroke-linecap="round"/><text y="58" text-anchor="middle" font-family="Titel,Georgia,serif" font-weight="700" font-size="9.500" fill="#fff">${text}</text></g>`;

/* ---------- Schmuck für die Stube ---------- */

const bogen = (y, tief, teil, n = 13) => { const f = (x) => y + tief * (1 - (((x % 120) - 60) / 60) ** 2); return `${[0, 120, 240].map((x) => `<path d="M${x} ${y}Q${x + 60} ${y + 2 * tief} ${x + 120} ${y}" fill="none" stroke="#2b1a10" stroke-width="1.500"/>`).join('')}${reihe(n, (i) => teil(i * (360 / (n - 1)), f(i * (360 / (n - 1))), i))}`; };
const lichter = bogen(4, 9, (x, y, i) => `<circle cx="${x}" cy="${y + 4}" r="8" fill="${['#ffd25e', '#ff6b5e', '#6fd08a', '#6bb4ff'][i % 4]}" opacity=".25"/><ellipse cx="${x}" cy="${y + 4}" rx="2.600" ry="3.800" fill="${['#ffe08a', '#ff7b6e', '#7fe09a', '#86c4ff'][i % 4]}"/>`, 19);
const wimpel = (f) => bogen(0, 8, (x, y, i) => `<path d="M${x - 8} ${y}H${x + 8}L${x} ${y + 17}z" fill="${f[i % f.length]}"/>`, 19);
const flocken = `<g fill="#fff">${[[-24, 8], [-12, 22], [-26, 38], [10, 34], [22, 24], [27, 44], [6, 14], [-8, 46], [18, 6]].map(([x, y], i) => `<circle cx="${180 + x}" cy="${y}" r="${1.2 + (i % 3) * 0.5}"/>`).join('')}<path d="M149 69V60Q160 55 170 60 182 53 194 59 204 55 211 61V69z"/></g><path d="M139 74Q150 69 160 73T182 72 202 73 221 74V76H139z" fill="#fff"/>`;
const feuerwerk = [[163, 20, '#ffd25e'], [198, 32, '#ff7b9a'], [168, 50, '#86c4ff']].map(([x, y, f]) => reihe(10, (i) => strich(`M${(x + Math.cos(i * 0.628) * 3).toFixed(1)} ${(y + Math.sin(i * 0.628) * 3).toFixed(1)}L${(x + Math.cos(i * 0.628) * 10).toFixed(1)} ${(y + Math.sin(i * 0.628) * 10).toFixed(1)}`, f, 1.300))).join('');
const konfetti = reihe(46, (i) => `<rect x="${(i * 83) % 360}" y="${(i * 47) % 118}" width="4" height="6" rx="1" fill="${['#ffd25e', '#ff6b8a', '#6fd08a', '#6bb4ff', '#c08be8'][i % 5]}" transform="rotate(${(i * 57) % 180} ${(i * 83) % 360} ${(i * 47) % 118})" opacity=".85"/>`);

/** name, wann (Datum -> ja/nein), wer (die drei Figuren), wand (Schmuck hinter den Figuren). Der erste passende gilt. */
export const LOOKS = {
  silvester: {
    name: 'Silvester', wann: (d) => mt(d) === 1231 || mt(d) === 101,
    wer: () => [resi({ kopf: partyhut('#8a4fc0', '#ffd873', 4) }), xaver({ kopf: zylinder, hals: fliege }), vroni({ kopf: partyhut('#1f7fa8', '#ffd873', -2) })],
    wand: `${feuerwerk}${wimpel(['#ffd25e', '#8a4fc0', '#6bb4ff'])}`,
  },
  weihnachten: {
    name: 'Weihnachten', wann: (d) => mt(d) >= 1201 || mt(d) <= 106,
    wer: () => [resi({ kopf: geweih, hals: schal('#2c7a45', '#f4efe2') }), xaver({ kopf: zipfel(1.08) }), vroni({ kopf: stechpalme, ohr: kugelohr(26) })],
    wand: `${flocken}${lichter}`,
  },
  fasching: {
    name: 'Fasching', wann: (d) => tageNachOstern(d) >= -52 && tageNachOstern(d) <= -47,
    wer: () => [rocker.resi, rocker.xaver, rocker.vroni],
    wand: `${konfetti}${wimpel(['#ff6b8a', '#ffd25e', '#6fd08a', '#6bb4ff'])}`,
  },
  ostern: {
    name: 'Ostern', wann: (d) => tageNachOstern(d) >= -3 && tageNachOstern(d) <= 1,
    wer: () => [resi({ kopf: hasenohren }), xaver({ kopf: eihut(trachtenhut) }), vroni({ kopf: kranz })],
    wand: bogen(2, 8, (x, y, i) => `<path d="M${x} ${y}v5" stroke="#2b1a10"/><ellipse cx="${x}" cy="${y + 11}" rx="5" ry="6.800" fill="${['#f28ca8', '#ffe08a', '#8fd0a0', '#86bdf0', '#c3a0ea'][i % 5]}"/>${strich(`M${x - 4.500} ${y + 10}l2.200 2 2.300-2 2.300 2 2.200-2`, '#fff', 1.200)}`, 13),
  },
  wiesn: {
    name: 'Wiesn', wann: wiesn,
    wer: () => [resi(), xaver(), vroni({ kopf: `<g transform="translate(-6 -22) rotate(-10) scale(.56)">${trachtenhut}</g>` })],
    wand: `${wimpel(['#fff', '#3a8fd0'])}${lebkuchen(112, 'Spatzl', '#c9374a')}${lebkuchen(250, 'Trumpf', '#2468ad')}`,
  },
  klassisch: { name: 'klassisch', wann: () => true, wer: () => [resi(), xaver(), vroni()], wand: '' },
};
const NAMEN = Object.keys(LOOKS);

let wahl = 'auto';
try { const g = localStorage.getItem(SPEICHER); if (LOOKS[g]) wahl = g; } catch { /* ohne Speicher nach Datum */ }

export const lookFuer = (d) => NAMEN.find((n) => LOOKS[n].wann(d));
export const look = (d = new Date()) => LOOKS[wahl === 'auto' ? lookFuer(d) : wahl];
export const lookName = () => (wahl === 'auto' ? `automatisch (${look().name})` : LOOKS[wahl].name);
export function naechsterLook() {
  const alle = ['auto', 'klassisch', ...NAMEN.filter((n) => n !== 'klassisch')];
  wahl = alle[(alle.indexOf(wahl) + 1) % alle.length];
  try { localStorage.setItem(SPEICHER, wahl); } catch { /* gilt dann nur bis zum Schließen */ }
}

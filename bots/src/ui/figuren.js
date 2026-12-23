// Resi, Xaver und Vroni, selbst gezeichnet. Ursprung jeder Figur ist die Gesichtsmitte, der Körper geht bis unter die Tischkante.
// Licht kommt von oben. Jede Figur nimmt Teile für besondere Anlässe an: kopf (auf dem Haar oder statt Hut), hals (über der Kleidung), ohr.
import { faecher, finger, reihe, strich } from './figurenteile.js';

/** Farbverläufe für Haut, Haar und Stoff. Gehören einmal in die defs des Bildes. */
export const verlaeufe = [
  ['hautR', '#fddcc0', '#efb893'], ['hautX', '#f6c19c', '#dd946c'], ['hautV', '#fad3b5', '#e8ae8a'],
  ['haarR', '#b4622f', '#6e3218'], ['haarV', '#f3f0ee', '#b9b2ae'], ['bart', '#ffffff', '#d5cdc2'],
  ['mieder', '#b3303f', '#74182a'], ['janker', '#8a968c', '#56625a'], ['loden', '#477a50', '#234630'], ['kleid', '#2f8488', '#1a5257'], ['tuch', '#f1bd55', '#c98a28'],
].map(([id, oben, unten]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${oben}"/><stop offset="1" stop-color="${unten}"/></linearGradient>`).join('')
  + '<radialGradient id="wange"><stop stop-color="#e8604c" stop-opacity=".5"/><stop offset="1" stop-color="#e8604c" stop-opacity="0"/></radialGradient>';

const wange = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#wange)"/>`;
/** Auge mit Weiß, Iris, Pupille, Glanz und oberem Lid. */
const auge = (x, y, iris, { b = 6, h = 4.4, lid = '#3a2015', blick = 0 } = {}) => `<path d="M${x - b} ${y + 0.6}Q${x} ${y - h * 1.5} ${x + b} ${y + 0.6} ${x} ${y + h * 1.25} ${x - b} ${y + 0.6}z" fill="#fff"/><circle cx="${x + blick}" cy="${y}" r="${h * 0.76}" fill="${iris}"/><circle cx="${x + blick}" cy="${y}" r="${h * 0.4}" fill="#1a0f0a"/><circle cx="${x + blick + 1.1}" cy="${y - 1.3}" r="1" fill="#fff"/>${strich(`M${x - b} ${y + 0.6}Q${x} ${y - h * 1.5} ${x + b} ${y + 0.6}`, lid, 1.5)}`;
const edelweiss = (x, y, g = 1) => `<g transform="translate(${x} ${y}) scale(${g})">${reihe(7, (i) => `<ellipse cy="-4" rx="1.700" ry="3.800" fill="#fffef8" stroke="#cfc9b6" stroke-width=".4" transform="rotate(${i * 51.4})"/>`)}<circle r="2.100" fill="#f0c23c"/><circle cx="-.8" cy="-.5" r=".6" fill="#c08a1c"/><circle cx=".8" cy=".4" r=".6" fill="#c08a1c"/></g>`;
const rose = (x, y, g = 1) => `<g transform="translate(${x} ${y}) scale(${g})"><path d="M-5 1Q-8 4-9 1-7-1-5 1zM5 1Q8 4 9 1 7-1 5 1z" fill="#2f6b48"/><circle r="4" fill="#b5283c"/>${strich('M-2 0Q0-3 2 0 0 2.500-1 .5', '#f08a92', 0.9)}</g>`;
const knopf = (x, y, r = 1.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dfe3e8" stroke="#7d858f" stroke-width=".7"/>`;

/* ---------- Resi: Wirtstochter mit Flechtkranz und Dirndl ---------- */

const zopf = reihe(15, (i) => {
  const w = Math.PI * (1.03 + (i / 14) * 0.94);
  const x = Math.cos(w) * 27.5; const y = Math.sin(w) * 31 - 5;
  const grad = (Math.atan2(Math.cos(w) * 31, -Math.sin(w) * 27.5) * 180) / Math.PI;
  const d = `rotate(${(grad + (i % 2 ? 32 : -32)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`;
  return `<g transform="${d}"><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.400" ry="4.300" fill="${i % 2 ? '#a65a2c' : '#8c4522'}" stroke="#5d2812" stroke-width=".6"/><path d="M${(x - 4).toFixed(1)} ${(y - 1.2).toFixed(1)}Q${x.toFixed(1)} ${(y - 3).toFixed(1)} ${(x + 4).toFixed(1)} ${(y - 1.2).toFixed(1)}" fill="none" stroke="#d08a52" stroke-width=".8"/></g>`;
});
export const resi = ({ kopf = '', hals = '', ohr = '' } = {}) => `
<path d="M-25 0Q-27 27-14 34H14Q27 27 25 0z" fill="#5a2712"/>
<path d="M-52 150Q-56 74-44 60-30 48-12 44H12Q30 48 44 60 56 74 52 150z" fill="#f4eee2"/>
<path d="M-9 22H9V46Q10 58 0 62-10 58-9 46z" fill="#efb893"/><path d="M-9 26Q0 39 9 25V34Q2 44-9 38z" fill="#cd8d68"/>
<path d="M-24 47Q-16 67 0 68 16 67 24 47L14 43Q9 58 0 58T-14 43z" fill="#f3c19d"/>${strich('M-12 50Q-6 53-3 52M12 50Q6 53 3 52', '#d99a75', 1)}
<path d="M-32 150Q-37 96-31 76-27 66-24 49-15 69 0 70 15 69 24 49 27 66 31 76 37 96 32 150z" fill="url(#mieder)"/>
<path d="M-32 150Q-37 96-31 76-27 66-24 49-21 57-16 62-23 92-19 150zM32 150Q37 96 31 76 27 66 24 49 21 57 16 62 23 92 19 150z" fill="#5f1224" opacity=".55"/>
${strich('M-24 49Q-16 67 0 68.500 16 67 24 49', '#fffdf8', 4.5, 'stroke-dasharray=".1 4.300"')}${strich('M-25.500 51Q-17 70 0 71.500 17 70 25.500 51', '#e8c25a', 0.9)}
${strich('M-9 76 9 83M9 76-9 83M-9 86 9 93M9 86-9 93M-9 96 9 103M9 96-9 103', '#ecd9a0', 1.3)}${[76, 86, 96].map((y) => knopf(-9.5, y) + knopf(9.5, y)).join('')}
${edelweiss(-23, 78, 0.75)}${strich('M-24 83Q-28 88-25 95', '#7fae72', 1)}
<path d="M-9.400 35Q0 42 9.400 35V40Q0 47-9.400 40z" fill="#2c1518"/>${strich('M-9.400 40.500Q0 47.500 9.400 40.500', '#c9a24a', 0.7)}<path d="M0 44.500 3 48 0 52-3 48z" fill="#e8c25a" stroke="#9a7322" stroke-width=".6"/><circle cy="48" r="1.200" fill="#b5283c"/>
${hals}
<ellipse cx="-24" cy="4" rx="4.500" ry="6" fill="#e5a983"/>${ohr || '<circle cx="-25" cy="11.500" r="2.100" fill="#fffaf0" stroke="#cdbf9e" stroke-width=".6"/>'}
<path d="M-24-6C-24-31 25-31 25-6 25 12 14 30 3 32-13 31-24 13-24-6z" fill="url(#hautR)"/>
<path d="M-24-6C-24 13-13 31 3 32 6 31.500 9 30 12 27-5 25-15 10-17-12-21-13-24-10-24-6z" fill="#dd9a74" opacity=".55"/>
${wange(-9, 13)}${wange(17, 13, 7)}<g fill="#c47a50" opacity=".7"><circle cx="-2" cy="9" r=".6"/><circle cx="-5.500" cy="10.500" r=".6"/><circle cx="-8" cy="8.800" r=".6"/><circle cx="11" cy="9.500" r=".6"/><circle cx="14" cy="10.800" r=".6"/><circle cx="17" cy="9" r=".6"/></g>
${auge(-6.5, 2, '#5c8a4a', { blick: 0.8 })}${auge(14, 2, '#5c8a4a', { b: 5.6, blick: 0.8 })}${strich('M-12.500 2.600-15 .8M-11-.4-13-2.600M19.600 2.600 22 .8M18.300-.4 20-2.600', '#3a2015', 1.1)}
${strich('M-13-7Q-7-10.800-1-8', '#7d3f1e', 1.9)}${strich('M9-8Q15-10.800 20-7', '#7d3f1e', 1.9)}
${strich('M4.500 4Q8 10 4 11.800 6 13 8.300 11.800', '#c98260', 1.3)}
<path d="M-3 18.500Q1 16.300 4.500 17.700 8 16 13 17.500 10 24.500 4.500 24.500T-3 18.500z" fill="#c23a47"/><path d="M-1 18.900Q5 20.400 11 18.200 9 21.300 4.700 21.400T-1 18.900z" fill="#fff"/>${strich('M2 23.200Q5 24 8 22.900', '#ee8d8f', 1)}${strich('M-4.500 17.500-3 18.700M14.500 16.500 13 17.700', '#b56a4a', 1)}
<path d="M3-23C-11-21-20-10-24 6-34-24-18-40 1-39 20-40 34-24 26 4 23-10 14-20 3-23z" fill="url(#haarR)"/>${strich('M3-24Q-13-21-22-6M2-28Q-15-26-24-12M4-24Q16-21 23.500-7M5-28Q19-25 26-12', '#cf8850', 0.9)}${strich('M-23 2Q-26 12-22 19M25 0Q28 10 24.500 17', '#8c4522', 1.6)}
${zopf}${kopf || `${edelweiss(19, -27, 1.25)}${edelweiss(26, -18, 0.9)}<circle cx="11" cy="-33" r="2.600" fill="#3f6fc4"/><circle cx="11" cy="-33" r="1" fill="#1f3f80"/>`}
<path d="M-52 150Q-60 78-46 60-34 55-29 68-32 88-33 98L-6 92-4 108-30 122z" fill="#fffaf0"/><path d="M-46 60Q-34 55-29 68-32 88-33 98-40 84-38 70z" fill="#d9cdb7"/>${strich('M-50 74Q-44 84-45 96M-54 88Q-50 98-50 110M-42 64Q-40 72-41 80M-48 84Q-44 94-33 98L-9 93', '#cfc2aa', 1.1)}
<path d="M-10 90 0 88 2 106-7 108z" fill="#fff"/>${strich('M1 88 3 106', '#fff', 3.6, 'stroke-dasharray=".1 3.400"')}${strich('M-8.500 90-5.500 108', '#b3303f', 1.6)}
${faecher(17, 104, 6)}${finger(13, 95, 1, '#f5c6a1', '#c98a63', { dreh: -6, nagel: '#d5606a' })}`;

/* ---------- Xaver: Stammgast mit Zwirbelbart, Gamsbart und Charivari ---------- */

const gamsbart = `<g transform="translate(26 -34) rotate(12)">${reihe(17, (i) => strich(`M0 0Q${(i - 8) * 0.5} -14 ${(i - 8) * 1.7} ${-31 + Math.abs(i - 8) * 0.9}`, i % 2 ? '#3a2618' : '#5d4028', 1.5))}${reihe(9, (i) => strich(`M${((i - 4) * 3).toFixed(1)} ${-28 + Math.abs(i - 4) * 1.4}l${(i - 4) * 0.3} -3.500`, '#efe3c8', 1.2))}<path d="M-3 3-2-6H2L3 3z" fill="#c9ced6" stroke="#767e88" stroke-width=".7"/></g>`;
export const trachtenhut = `${gamsbart}
<path d="M-49-9Q-45-18-30-20H30Q45-18 49-9 25-15 0-15T-49-9z" fill="#1d3b29"/><path d="M-30-13V-24H30V-13Q0-20-30-13z" fill="#1d3b29"/>
<path d="M-30-18Q-30-46-17-51-8-54 0-48 8-54 17-51 30-46 30-18 0-25-30-18z" fill="url(#loden)"/><path d="M-30-18Q-30-46-17-51-12-53-8-51-20-40-19-20z" fill="#1d3b29" opacity=".5"/>${strich('M0-48Q-1-41 1-36', '#1d3b29', 1.4)}
<path d="M-30.300-18Q0-26 30.300-18L30-27Q0-35-30-27z" fill="#26241f"/>${strich('M-30-25Q0-33 30-25', '#d9b24a', 1.5, 'stroke-dasharray="3 1.600"')}${strich('M-30-21Q0-29 30-21', '#d9b24a', 1.5, 'stroke-dasharray="3 1.600"')}${edelweiss(-20, -25, 0.95)}
${strich('M-47-10Q-25-16 0-16T47-10', '#5b8a63', 0.9)}`;
export const xaver = ({ kopf = '', hals = '' } = {}) => `
<path d="M-66 150Q-70 76-54 58-34 46-14 42H14Q34 46 54 58 70 76 66 150z" fill="url(#janker)"/>
<path d="M-17 40H17L26 150H-26z" fill="#fbf6ea"/><path d="M-13 28H13V44L0 58-13 44z" fill="#d18c64"/>
<path d="M-24 60Q-12 74 0 78 12 74 24 60L28 150H-28z" fill="#a22b33"/><path d="M-24 60Q-12 74 0 78V150H-28z" fill="#7f1d28" opacity=".5"/>${[84, 93, 102].map((y) => knopf(-4, y) + knopf(4, y)).join('')}
<path d="M-15 38-1 55-11 67-23 44zM15 38 1 55 11 67 23 44z" fill="#fff"/>${strich('M-23 44-11 67-1 55M23 44 11 67 1 55', '#cfc3ac', 1)}
<path d="M-7 58Q0 53 7 58L4.500 66H-4.500z" fill="#2f5b41"/><path d="M-4.500 66H4.500L6 80Q0 84-6 80z" fill="#386b4c"/><circle cy="60" r="3.200" fill="#e3e6ea" stroke="#7d858f" stroke-width=".8"/>
<path d="M-20 42Q-31 46-35 52L-15 108-12 150H-27L-42 68z" fill="#2f5b41"/><path d="M20 42Q31 46 35 52L15 108 12 150H27L42 68z" fill="#2f5b41"/>${strich('M-21 44-13 107M21 44 13 107', '#5b8a63', 1.1)}
<g fill="#d9b24a"><path d="M-30 62q4-4 6 0-1 4-3 5-3-1-3-5zM30 62q-4-4-6 0 1 4 3 5 3-1 3-5z"/></g>${strich('M-27 67-25 76M27 67 25 76', '#d9b24a', 1)}
${hals}
<ellipse cx="-29" cy="4" rx="5.500" ry="7.500" fill="#dc966e"/><ellipse cx="29" cy="4" rx="5.500" ry="7.500" fill="#dc966e"/>${strich('M-31 1Q-28 3-30 8M31 1Q28 3 30 8', '#b06a45', 1.1)}
<path d="M-29-8-27-16H27L29-8Q32 14 22 27 12 38 0 38T-22 27Q-32 14-29-8z" fill="url(#hautX)"/><path d="M-29-8-27-16H27L29-8 28.500-1Q0-9-28.500-1z" fill="#b8734d" opacity=".6"/>
<path d="M-29-8Q-33 9-28 20L-24 15-24-6zM29-8Q33 9 28 20L24 15 24-6z" fill="url(#bart)"/>${strich('M-28-4Q-30 7-27 14M28-4Q30 7 27 14', '#b9b0a3', 1)}
${wange(-17, 13, 9)}${wange(17, 13, 9)}
${auge(-10.5, 2.5, '#4d7fa8', { b: 5.4, h: 3.7 })}${auge(10.5, 2.5, '#4d7fa8', { b: 5.4, h: 3.7 })}
${strich('M-15 8Q-10.500 10-6 7.800M15 8Q10.500 10 6 7.800M-18.500 1-22-1.500M-18.500 3.500-22.500 4M18.500 1 22-1.500M18.500 3.500 22.500 4', '#bb744d', 1)}
<path d="M-19-3.500Q-17-9-11-8.500-5-8-3-3-10-5.500-19-3.500zM19-3.500Q17-9 11-8.500 5-8 3-3 10-5.500 19-3.500z" fill="#fbf8f2"/>${strich('M-16-5-14.500-7.500M-11-5.500-10.500-8M-7-5-7-7.200M16-5 14.500-7.500M11-5.500 10.500-8M7-5 7-7.200', '#c4bbad', 0.8)}
<path d="M-7 26Q0 31.500 7 26 4 32 0 32T-7 26z" fill="#a8423c"/>${strich('M-4 35Q0 36.500 4 35', '#bb744d', 1.1)}
<path d="M0 17Q-7 12.500-15 17.500-21 22-27 17-31 13-27.500 9.500-35 10-34 17.500-31 28-18 28-6 28 0 22.500 6 28 18 28 31 28 34 17.500 35 10 27.500 9.500 31 13 27 17 21 22 15 17.500 7 12.500 0 17z" fill="url(#bart)"/>${strich('M-30 21Q-16 28-3 20M-26 21.500Q-14 23-5 17.500M30 21Q16 28 3 20M26 21.500Q14 23 5 17.500M-31 15Q-31.500 19-28 21M31 15Q31.500 19 28 21', '#bfb6a8', 0.9)}
<ellipse cx="0" cy="11" rx="6.800" ry="6.200" fill="#e08a68"/><ellipse cx="-1.700" cy="8.800" rx="2.500" ry="1.800" fill="#f9cbb0"/>${strich('M-4.500 14Q-3 15.500-1.500 14.300M4.500 14Q3 15.500 1.500 14.300', '#a85c3c', 1)}
${kopf || trachtenhut}
<path d="M-66 150Q-70 88-60 72-48 66-45 78-46 94-48 100L-16 90-12 107-40 124z" fill="#87938a"/><path d="M66 150Q70 88 60 72 48 66 45 78 46 94 48 100L16 90 12 107 40 124z" fill="#87938a"/>
${strich('M-58 94Q-54 101-48 100L-20 92M58 94Q54 101 48 100L20 92M-55 78Q-51 84-52 92M55 78Q51 84 52 92', '#56625a', 1.3)}<path d="M-24 92.500-15 90-11 107-20 110zM24 92.500 15 90 11 107 20 110z" fill="#2f5b41"/>${knopf(-19, 98, 1.6)}${knopf(-17.5, 104, 1.6)}${knopf(19, 98, 1.6)}${knopf(17.5, 104, 1.6)}
${faecher(0, 105, 0)}${finger(-6, 98, 1, '#efb48f', '#bd7852', { dreh: -4, ring: 2 })}${finger(6, 98, -1, '#efb48f', '#bd7852', { dreh: -4 })}`;

/* ---------- Vroni: Kartlerin mit silbernem Dutt, Goldbrille und Rosentuch ---------- */

export const vroni = ({ kopf = '', hals = '', ohr = '' } = {}) => `
<circle cx="4" cy="-41" r="13.500" fill="url(#haarV)"/>${strich('M-7-45Q2-54 13-48M-8-39Q2-49 16-41M-4-33Q4-42 15-35', '#a69e99', 1)}${strich('M-13-49 21-35', '#8f5a2c', 1.800)}<circle cx="-13.500" cy="-49.200" r="2.600" fill="#c9374a"/>
<path d="M27-4Q31 14 24 21 18 23 14 16L10-6zM-26-4Q-30 12-24 19-19 20-16 14L-12-6z" fill="#9d9691"/>
<path d="M54 150Q58 76 46 60 30 48 12 44H-12Q-30 48-46 60-58 76-54 150z" fill="url(#kleid)"/>
<path d="M-9 22H9V44Q10 60 0 64-10 60-9 44z" fill="#e8b08b"/><path d="M9 26Q0 39-9 25V34Q-2 44 9 38z" fill="#c48661"/>
<path d="M-20 46Q-10 78 0 80 10 78 20 46L11 43Q8 60 0 61T-11 43z" fill="#fbf6ea"/>${strich('M-11 44Q-8 61 0 62 8 61 11 44', '#fff', 3.400, 'stroke-dasharray=".1 3.300"')}
<path d="M-18 44Q-30 47-38 55-34 92-5 112H5Q34 92 38 55 30 47 18 44 11 78 0 82-11 78-18 44z" fill="url(#tuch)"/>${strich('M-38 56Q-33 92-5 112M38 56Q33 92 5 112', '#a86a1a', 4, 'stroke-dasharray="1 2.200"')}${strich('M-20 47Q-12 79 0 84 12 79 20 47', '#b3303f', 1.100)}
${rose(-26, 62)}${rose(26, 62)}${rose(-19, 80, 0.85)}${rose(19, 80, 0.85)}<ellipse cy="84" rx="5.500" ry="4.200" fill="#e8c25a" stroke="#94701f" stroke-width=".9"/><ellipse cy="84" rx="3" ry="2.100" fill="#2f8488"/>
${hals}
<ellipse cx="25" cy="4" rx="4.500" ry="6" fill="#dea47f"/>${ohr || '<circle cx="26" cy="12" r="1.500" fill="#e8c25a"/><circle cx="26" cy="15.500" r="2.500" fill="#fffaf0" stroke="#cdbf9e" stroke-width=".6"/>'}
<path d="M25-6C25-31-26-31-26-6-26 14-15 32-2 33 14 32 25 14 25-6z" fill="url(#hautV)"/>
<path d="M25-6C25 14 14 32-2 33-5 33-8 31-11 29 7 27 17 10 18-13 23-13 25-10 25-6z" fill="#d49470" opacity=".5"/>
${wange(12, 14)}${wange(-18, 14, 7)}
${auge(6.5, 2, '#6b4a32', { b: 5.2, h: 3.7, blick: -0.8, lid: '#4a3428' })}${auge(-14, 2, '#6b4a32', { b: 5, h: 3.7, blick: -0.8, lid: '#4a3428' })}
${strich('M15.500 7.500Q18 6.500 19.500 8M15.500 10Q17.500 9.500 19 10.500M-20.500 8.500Q-22.500 8-23.500 9M-5-18Q-1-19.500 5-18.500', '#cf9470', 0.9)}
${strich('M1-9Q7-12.500 13-8.500M-9-9Q-14-12.500-19-8.500', '#a19a95', 2.200)}
<g fill="#ffffff1c" stroke="#d3a43a" stroke-width="1.700"><circle cx="6.500" cy="2.500" r="8.400"/><circle cx="-14" cy="2.500" r="8"/></g>${strich('M-6 1.500Q-4-.500-1.900 1.500M14.900 1.500 25-1', '#d3a43a', 1.600)}${strich('M1.500-1.500Q3-3.700 5-4.200M-18.500-1.500Q-17-3.700-15-4.200', '#fff', 1.300)}
${strich('M-4 5Q-8 11-4 12.800-6 14-8.300 12.600', '#c17d59', 1.300)}
<path d="M-13 18.500Q-8 17-4.500 18.300-1 17 5.500 17.500 3 25.500-4 25.800T-13 18.500z" fill="#b8404a"/><path d="M-11 19.200Q-4 21 3.700 18.600 1.500 22.300-4 22.500T-11 19.200z" fill="#fff"/>${strich('M7 15.500Q9 18 7.500 21M-15 16.500Q-16.500 19-15 21.500', '#c4825e', 1.100)}
<path d="M-8-23C8-22 20-12 26 6 33-20 19-38 0-38-20-38-32-23-27 2-24-10-17-19-8-23z" fill="url(#haarV)"/>${strich('M-8-25Q10-25 23-6M-6-29Q13-29 25-11M-3-33Q15-32 26-15M-10-25Q-20-20-25-6M-9-30Q-21-25-27-12', '#aaa29d', 0.900)}${strich('M25 2Q29 9 26 17M-26 0Q-29 8-26 13', '#cfc8c3', 1.400)}
${kopf}
<path d="M54 150Q61 80 47 62 36 58 32 70 35 88 36 98L8 92 6 108 32 122z" fill="#38898c"/><path d="M47 62Q36 58 32 70 35 88 36 98 42 84 40 70z" fill="#1a5257"/>${strich('M50 82Q46 93 36 98L10 93M51 74Q48 82 49 92', '#1a5257', 1.200)}
<path d="M12 90 2 88 0 106 9 108z" fill="#fbf6ea"/>${strich('M1 88-1 106', '#fff', 3.400, 'stroke-dasharray=".1 3.300"')}${strich('M10.500 90 8 108', '#e8c25a', 1.300)}
${faecher(-17, 104, -6)}${finger(-13, 95, -1, '#f1bf9a', '#c4845e', { dreh: -6, ring: 2 })}`;

// Resi, Xaver und Vroni, selbst gezeichnet. Ursprung jeder Figur ist die Gesichtsmitte, der Körper geht bis unter die Tischkante.
// Flächiger Stil: Grundfarbe, eine Schattenfläche, wenige Linien. Licht kommt von oben.

const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/** Ein Kartenfächer von hinten, Drehpunkt unten in der Mitte. */
const faecher = (x, y, dreh) => `<g transform="translate(${x} ${y}) rotate(${dreh})">${reihe(7, (i) => `<use href="#rk" transform="rotate(${(i - 3) * 12})"/>`)}</g>`;
/** Vier Finger, die von der Seite über die Karten greifen. s = 1: Hand kommt von links, -1: von rechts. */
const finger = (x, y, s, farbe, linie, dreh = 0) => `<g transform="translate(${x} ${y}) scale(${s} 1) rotate(${dreh})"><path d="M-17-8Q-8-14 0-11L3 9Q-6 15-17 10z" fill="${farbe}"/>${reihe(4, (i) => `<rect x="-6" y="${-12 + i * 5.4}" width="${[17, 19, 18, 14][i]}" height="5.800" rx="2.900" fill="${farbe}" stroke="${linie}" stroke-width=".8"/>`)}<path d="M-8-9Q-12 0-7 9L-17 10V-8z" fill="${farbe}"/></g>`;

const auge = (x, y, { rx = 2.7, ry = 3.5, farbe = '#2b1a12' } = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${farbe}"/><circle cx="${x + 0.9}" cy="${y - 1.3}" r="1" fill="#fff"/>`;
const strich = (d, farbe, breite = 1.6) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ---------- Resi: junge Wirtstochter mit Flechtkranz und Dirndl ---------- */

const zopf = reihe(13, (i) => {
  const w = Math.PI * (1.06 + (i / 12) * 0.88);
  const x = Math.cos(w) * 27.5; const y = Math.sin(w) * 30 - 5;
  const grad = (Math.atan2(Math.cos(w) * 30, -Math.sin(w) * 27.5) * 180) / Math.PI;
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.600" ry="4.500" transform="rotate(${(grad + 38).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? '#9a4f27' : '#84401f'}"/>`;
});
export const resi = `
<path d="M-24 0Q-26 26-15 34H15Q26 26 24 0z" fill="#5f2b14"/>
<path d="M-52 150Q-56 74-44 60-30 48-12 44H12Q30 48 44 60 56 74 52 150z" fill="#f6f0e4"/>
<path d="M-9 22H9V44Q10 58 0 60-10 58-9 44z" fill="#eebd98"/><path d="M-9 27Q0 38 9 25V33Q2 43-9 37z" fill="#cf9069"/>
<path d="M-22 47Q-16 64 0 65 16 64 22 47L14 44Q9 57 0 57T-14 44z" fill="#eebd98"/>
<path d="M-31 150Q-36 96-30 76-26 66-23 50-15 68 0 69 15 68 23 50 26 66 30 76 36 96 31 150z" fill="#a83238"/>
<path d="M-31 150Q-36 96-30 76-26 66-23 50-20 57-15 61-22 90-18 150z" fill="#8a242c"/>
<path d="M-24 49Q-16 66 0 67 16 66 24 49" fill="none" stroke="#fffdf8" stroke-width="3.500" stroke-dasharray="1 3.600" stroke-linecap="round"/>
${strich('M-7 74 7 82M7 74-7 82M-7 84 7 92M7 84-7 92', '#ead9a8', 1.3)}
<path d="M-9.300 36Q0 43 9.300 36V40.500Q0 47-9.300 40.500z" fill="#3b1a1c"/><circle cx="0" cy="46" r="2.200" fill="#e8c25a"/>
<ellipse cx="-24" cy="4" rx="4.500" ry="6" fill="#e2a680"/>
<path d="M-24-6C-24-31 25-31 25-6 25 12 14 31 2 32-13 31-24 13-24-6z" fill="#f7cdaa"/>
<path d="M-24-6C-24 13-13 31 2 32 5 32 8 30 11 28-6 26-16 10-17-14-22-14-24-10-24-6z" fill="#eab28a"/>
<path d="M3-22C-10-20-20-10-25 8-34-24-18-40 1-39 20-40 34-24 26 4 23-10 14-20 3-22z" fill="#84401f"/>${strich('M3-24Q-13-20-22-5M3-24Q16-20 23-7', '#a8602f', 1.2)}
${zopf}
<g fill="#fff"><circle cx="21" cy="-27" r="2.500"/><circle cx="25" cy="-24" r="2.500"/><circle cx="23.500" cy="-19.500" r="2.500"/><circle cx="18.500" cy="-19.500" r="2.500"/><circle cx="17" cy="-24" r="2.500"/></g><circle cx="21" cy="-23" r="2.200" fill="#f0b93a"/>
<circle cx="-11" cy="12" r="5" fill="#ee8a74" opacity=".45"/><circle cx="17" cy="12" r="4.500" fill="#ee8a74" opacity=".45"/>
${auge(-6, 2)}${auge(13, 2)}${strich('M-10.500.5Q-7-3-2.500-.5M9.500-.5Q13-3 17.500.5', '#3b2013', 1.5)}
${strich('M-12-7Q-7-10.500-2-8M9-8Q14-10.500 18-7', '#7a3a1c', 1.9)}
${strich('M5 3Q8.500 9 4.500 11', '#cf8a64', 1.6)}
<path d="M-3 17Q5 21 12 16 10 24 4 24T-3 17z" fill="#b8393a"/><path d="M-1 18Q5 20.500 10.500 17.500L9.500 19.500Q5 21.500 0 19.800z" fill="#fff"/>
<path d="M-52 150Q-58 78-45 60-34 56-30 68-33 88-34 98L-6 92-4 108-30 122z" fill="#fffaf0"/><path d="M-45 60Q-34 56-30 68-33 88-34 98-40 84-38 70z" fill="#ddd2be"/>${strich('M-48 82Q-44 92-34 98L-8 93', '#cfc2aa', 1.3)}
<path d="M-9 90 0 88 2 106-6 108z" fill="#fff"/>${strich('M-9 90-6 108', '#d5c8b0', 1.3)}
${faecher(17, 104, 6)}${finger(13, 95, 1, '#f3c19b', '#c98a63', -6)}`;

/* ---------- Xaver: gemütlicher Stammgast mit Schnauzer, Hut und Janker ---------- */

export const xaver = `
<path d="M-66 150Q-70 76-54 58-34 46-14 42H14Q34 46 54 58 70 76 66 150z" fill="#6f7a72"/>
<path d="M-66 150Q-70 76-54 58-44 52-36 49-52 80-46 150z" fill="#58625b"/>
<path d="M-15 40H15L22 150H-22z" fill="#fbf6ea"/><path d="M-13 28H13V42L0 58-13 42z" fill="#d9946c"/>
<path d="M-15 38-1 55-11 66-22 44zM15 38 1 55 11 66 22 44z" fill="#fff"/>${strich('M-22 44-11 66-1 55M22 44 11 66 1 55', '#d8cdb8', 1)}
<path d="M-20 42Q-31 46-34 52L-12 110-10 150H-26L-40 66z" fill="#2f5b41"/><path d="M20 42Q31 46 34 52L12 110 10 150H26L40 66z" fill="#2f5b41"/>
<path d="M-6 60Q0 56 6 60L4 66H-4z" fill="#a3262b"/><path d="M-4 66H4L6 100H-6z" fill="#b93036"/>
<ellipse cx="-29" cy="4" rx="5.500" ry="7.500" fill="#d98f68"/><ellipse cx="29" cy="4" rx="5.500" ry="7.500" fill="#d98f68"/>
<path d="M-29-10H29Q32 14 22 27 12 38 0 38T-22 27Q-32 14-29-10z" fill="#f0b48c"/>
<path d="M-29-10H29L28 0Q0-8-28 0z" fill="#d18e66"/>
<path d="M-29-8Q-32 8-28 18L-23 14-24-6zM29-8Q32 8 28 18L23 14 24-6z" fill="#e9e4da"/>
<circle cx="-17" cy="13" r="6.500" fill="#e2705c" opacity=".5"/><circle cx="17" cy="13" r="6.500" fill="#e2705c" opacity=".5"/>
${auge(-10, 3, { rx: 2.5, ry: 3 })}${auge(10, 3, { rx: 2.5, ry: 3 })}
<path d="M-18-3Q-11-9-4-3-10-4.500-17.500-.5zM18-3Q11-9 4-3 10-4.500 17.500-.5z" fill="#f3eee4"/>
${strich('M-16 8Q-10 10.500-5 8M16 8Q10 10.500 5 8', '#c97f58', 1.1)}
<path d="M-6 27Q0 32 6 27L4 25H-4z" fill="#8d2f2b"/>
<path d="M0 17Q-7 13-15 18-21 23-28 18-27 29-15 29-5 29 0 23 5 29 15 29 27 29 28 18 21 23 15 18 7 13 0 17z" fill="#f4efe5"/>${strich('M-22 24Q-13 26-4 20M22 24Q13 26 4 20', '#cfc6b6', 1.2)}
<ellipse cx="0" cy="11" rx="6.800" ry="6" fill="#e58d6d"/><ellipse cx="-1.500" cy="9" rx="2.400" ry="1.700" fill="#f6bd9d"/>
<path d="M27-32Q38-60 33-70 47-58 36-30z" fill="#3a2518"/><path d="M29-32Q44-52 45-64 52-48 38-28z" fill="#5a3b26"/>${strich('M31-32Q38-50 37-62M34-31Q45-46 47-55', '#d9c9a8', 1)}
<path d="M-48-9Q-44-17-30-19H30Q44-17 48-9 25-15 0-15T-48-9z" fill="#23462f"/>
<path d="M-30-17Q-30-46-17-51-8-54 0-48 8-54 17-51 30-46 30-17 0-24-30-17z" fill="#34643f"/><path d="M-30-17Q-30-46-17-51-12-53-8-51-20-40-19-20z" fill="#2a5335"/>
<path d="M-30.300-17Q0-25 30.300-17L30-26Q0-34-30-26z" fill="#c69a3c"/>${strich('M-30-22Q0-30 30-22', '#8d6a20', 1.2)}
<path d="M-66 150Q-70 88-60 72-48 66-45 78-46 94-48 100L-16 90-12 107-40 124z" fill="#7d8980"/><path d="M66 150Q70 88 60 72 48 66 45 78 46 94 48 100L16 90 12 107 40 124z" fill="#7d8980"/>
${strich('M-58 96Q-54 101-48 100L-18 91M58 96Q54 101 48 100L18 91', '#5b665e', 1.4)}<path d="M-22 92-15 90-11 107-18 109zM22 92 15 90 11 107 18 109z" fill="#2f5b41"/>
${faecher(0, 105, 0)}${finger(-6, 98, 1, '#eeb088', '#c07a52', -4)}${finger(6, 98, -1, '#eeb088', '#c07a52', -4)}`;

/* ---------- Vroni: lachende Kartlerin mit silbernem Dutt und runder Brille ---------- */

export const vroni = `
<circle cx="4" cy="-41" r="13" fill="#cfc9c4"/><path d="M-8-38Q-4-52 8-53 0-46 0-32z" fill="#b5aea9"/>${strich('M-3-49Q8-48 13-36M0-53Q11-52 16-42', '#eeeae5', 1.3)}
<path d="M25 0Q28 24 17 32H-17Q-28 24-25 0z" fill="#a49d98"/>
<path d="M54 150Q58 76 46 60 30 48 12 44H-12Q-30 48-46 60-58 76-54 150z" fill="#2f6f73"/>
<path d="M54 150Q58 76 46 60 38 54 30 51 44 90 36 150z" fill="#24585c"/>
<path d="M-9 22H9V44Q10 60 0 64-10 60-9 44z" fill="#e9b28d"/><path d="M9 27Q0 38-9 25V33Q-2 43 9 37z" fill="#c98863"/>
<path d="M-20 46Q-10 78 0 80 10 78 20 46L30 50Q22 92 4 104H-4Q-22 92-30 50z" fill="#e7a93c"/><path d="M20 46 30 50Q22 92 4 104L0 80Q10 78 20 46z" fill="#cc8d28"/>
<path d="M-20 46Q-10 78 0 80 10 78 20 46L11 43Q8 60 0 61T-11 43z" fill="#fbf6ea"/>
<g fill="#b3413a"><circle cx="-23" cy="58" r="2"/><circle cx="-17" cy="72" r="2"/><circle cx="-8" cy="86" r="2"/><circle cx="23" cy="58" r="2"/><circle cx="17" cy="72" r="2"/><circle cx="8" cy="86" r="2"/><circle cx="-15" cy="85" r="1.600"/><circle cx="15" cy="85" r="1.600"/><circle cx="0" cy="95" r="2"/></g>
<ellipse cx="25" cy="4" rx="4.500" ry="6" fill="#dc9e78"/><circle cx="26" cy="12.500" r="2.400" fill="#e8c25a"/>
<path d="M25-6C25-31-26-31-26-6-26 14-15 32-2 33 14 32 25 14 25-6z" fill="#f5c6a2"/>
<path d="M25-6C25 14 14 32-2 33-5 33-8 31-11 29 7 27 17 10 18-14 23-14 25-10 25-6z" fill="#e6aa82"/>
<path d="M-8-23C8-22 20-12 26 6 33-20 19-38 0-38-20-38-32-23-27 2-24-10-17-19-8-23z" fill="#dcd6d1"/>${strich('M-8-25Q10-25 23-6M-3-31Q15-30 26-13M-10-26Q-19-21-25-8', '#b5aea9', 1.2)}
<circle cx="13" cy="14" r="5.500" fill="#ec806a" opacity=".45"/><circle cx="-18" cy="14" r="5" fill="#ec806a" opacity=".45"/>
${strich('M2 2Q6-3 10 2M-18 2Q-14-3-10 2', '#2b1a12', 2.1)}
${strich('M1-10Q7-13 13-9M-9-10Q-15-13-19-9', '#a49d98', 2)}
<g fill="#ffffff26" stroke="#b3313a" stroke-width="2"><circle cx="6" cy="1.500" r="8.300"/><circle cx="-14" cy="1.500" r="8"/></g>${strich('M-6.300 0Q-4-2-2.300 0M14.300 0 24-2', '#b3313a', 1.9)}
${strich('M-5 4Q-8.500 10-4.500 12', '#c9805b', 1.6)}
<path d="M-15 16Q-4 20 7 15 6 28-4 28.500-13 28-15 16z" fill="#8d2a2c"/><path d="M-14 17Q-4 20.500 6.500 16.300L5.500 20Q-4 23-13 20.500z" fill="#fff"/><path d="M-10 25.500Q-4 22 2 25.300-1 28.500-4 28.500T-10 25.500z" fill="#e2706a"/>
${strich('M9 14Q11 17 10 20M-17.500 15Q-19 18-18 20', '#cf8a64', 1.2)}
<path d="M54 150Q60 80 47 62 36 58 32 70 35 88 36 98L8 92 6 108 32 122z" fill="#38807f"/><path d="M47 62Q36 58 32 70 35 88 36 98 42 84 40 70z" fill="#24585c"/>${strich('M50 84Q46 93 36 98L10 93', '#24585c', 1.4)}
<path d="M11 90 2 88 0 106 8 108z" fill="#fbf6ea"/>
${faecher(-17, 104, -6)}${finger(-13, 95, -1, '#f0bd97', '#c4845e', -6)}`;

/** Rückseite einer Karte, wird von den Fächern benutzt. */
export const rueckseite = '<g id="rk"><rect x="-10.500" y="-44" width="21" height="34" rx="2.600" fill="#fdf9ef" stroke="#3a2a20" stroke-width=".5"/><rect x="-8.500" y="-42" width="17" height="30" rx="1.500" fill="#2d5c94"/><path d="M0-38 5-27 0-16-5-27z" fill="none" stroke="#c9dcf2" stroke-width="1.100"/><circle cx="0" cy="-27" r="1.500" fill="#c9dcf2"/></g>';

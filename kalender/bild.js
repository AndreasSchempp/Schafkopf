// Das Bild hinter den Türchen: Silvesternacht über einem bayerischen Dorf, vorne das Glücksschwein mit der Herz-Sau.
// Es wird einmal gezeichnet und als Hintergrund auf 35 Felder (5 breit, 7 hoch) verteilt.
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/** Eine Rakete: Strahlen mit Punkten am Ende, innen eine zweite, kleinere Runde. */
function rakete(x, y, r, farbe, hell, n = 18) {
  const strahl = (i, von, bis, m) => { const a = (i * 2 * Math.PI) / m; const c = Math.cos(a); const s = Math.sin(a); return `M${(c * von).toFixed(1)} ${(s * von).toFixed(1)}Q${(c * bis * 0.7).toFixed(1)} ${(s * bis * 0.7 - 4).toFixed(1)} ${(c * bis).toFixed(1)} ${(s * bis + bis * 0.1).toFixed(1)}`; };
  const punkt = (i, bis, m, g) => { const a = (i * 2 * Math.PI) / m; return `<circle cx="${(Math.cos(a) * bis).toFixed(1)}" cy="${(Math.sin(a) * bis + bis * 0.1).toFixed(1)}" r="${g}"/>`; };
  return `<g transform="translate(${x} ${y})"><radialGradient id="g${x}"><stop stop-color="${hell}" stop-opacity=".6"/><stop offset=".3" stop-color="${farbe}" stop-opacity=".34"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></radialGradient><circle r="${r * 1.45}" fill="url(#g${x})"/>
<path d="${reihe(n, (i) => strahl(i, r * 0.22, r * (i % 2 ? 0.8 : 1), n))}" fill="none" stroke="${farbe}" stroke-width="2.600" stroke-linecap="round"/>
<path d="${reihe(10, (i) => strahl(i, r * 0.08, r * 0.42, 10))}" fill="none" stroke="${hell}" stroke-width="2" stroke-linecap="round"/>
<g fill="${hell}">${reihe(n, (i) => punkt(i, r * (i % 2 ? 0.88 : 1.09), n, i % 2 ? 1.8 : 2.8))}</g></g>`;
}
const tanne = (x, y, h) => `<g transform="translate(${x} ${y}) scale(${h / 100})"><path d="M-5-8H5V4H-5z" fill="#3b2415"/><path d="M0-100-20-62H-11L-29-34H-15L-38-6H38L15-34H29L11-62H20z" fill="#173d3a"/><path d="M0-100-20-62-9-67 0-62 9-68 20-62zM-29-34-17-40-6-33 5-41 16-34 29-34 14-57-8-52-15-55zM-38-6-22-14-9-6 4-15 18-7 38-6 22-27 3-22-13-28-20-28z" fill="#e8f0fb"/></g>`;
function haus(x, y, b, h, wand, fenster) {
  const d = b * 0.42;
  return `<g transform="translate(${x} ${y})"><path d="M0 0H${b}V${h}H0z" fill="${wand}"/><path d="M0 0H${b}L${b / 2}-${d}z" fill="${wand}"/><path d="M${b / 2} ${-d}V${h}H${b}V0z" fill="#0002"/>
<path d="M-10 6 ${b / 2}-${d + 14} ${b + 10} 6 ${b + 10}-3 ${b / 2}-${d + 25}-10-3z" fill="#eef4fd"/><path d="M-10 6 ${b / 2}-${d + 14} ${b + 10} 6 ${b + 7} 9 ${b / 2}-${d + 8}-7 9z" fill="#5b3820"/>
${fenster.map(([fx, fy]) => `<path d="M${fx - 7} ${fy}h14v17h-14z" fill="#ffd36e"/><path d="M${fx} ${fy}v17M${fx - 7} ${fy + 8}h14" stroke="#7a4a22" stroke-width="1.600"/><path d="M${fx - 13} ${fy}h5v17h-5zM${fx + 8} ${fy}h5v17h-5z" fill="#2f6b4c"/><path d="M${fx - 13} ${fy + 19}h26" stroke="#eef4fd" stroke-width="3" stroke-linecap="round"/>`).join('')}
<path d="M6 ${h * 0.5 - 1}H${b - 6}" stroke="#6b4226" stroke-width="5"/><path d="M6 ${h * 0.5 - 5}H${b - 6}" stroke="#eef4fd" stroke-width="3" stroke-linecap="round"/></g>`;
}
const kirche = `<g transform="translate(352 300)"><path d="M20 118H122V262H20z" fill="#e9dcc6"/><path d="M12 122 71 66 130 122z" fill="#eef4fd"/><path d="M20 126 71 78 122 126z" fill="#d6c6ab"/>
<path d="M-24 62H24V262H-24z" fill="#f6ecd9"/><path d="M4 62H24V262H4z" fill="#d9cab0"/><path d="M-28 58H28V66H-28z" fill="#b99b6b"/>
<path d="M-26 58C-30 36-10 34-9 18-8 8-4 4 0-8 4 4 8 8 9 18 10 34 30 36 26 58z" fill="#3f7d73"/><path d="M6 3C8 8 8 10 9 18 10 34 30 36 26 58H12C18 36 4 34 6 3z" fill="#2b5b54"/><path d="M-22 41C-12 32-12 26-9 16-6 28-8 36-22 41z" fill="#eef4fd"/>
<path d="M0-8V-32M-7-24H7" stroke="#f0c04c" stroke-width="3"/><circle cy="88" r="14" fill="#fffaf0" stroke="#b99b6b" stroke-width="3"/><path d="M0 88V77M0 88 1-2" stroke="none"/><path d="M0 89V78M0 89 1.500 80" stroke="#2a1c12" stroke-width="2.400" stroke-linecap="round"/>
<path d="M-8 128V120Q0 108 8 120V142H-8z" fill="#ffd36e"/><path d="M-8 178V170Q0 158 8 170V192H-8z" fill="#ffd36e"/><path d="M42 160Q51 144 60 160V196H42zM80 160Q89 144 98 160V196H80z" fill="#ffd36e"/></g>`;
const kleeblatt = (x, y, g) => `<g transform="translate(${x} ${y}) scale(${g})"><path d="M0 0Q3 16-4 28" fill="none" stroke="#2f7d3a" stroke-width="3"/>${[0, 90, 180, 270].map((a) => `<path d="M0 0C-14-6-13-20-5-19-2-19 0-15 0-13 0-15 2-19 5-19 13-20 14-6 0 0z" transform="rotate(${a + 45})" fill="#4faa4e"/>`).join('')}</g>`;
const schwein = `<g transform="translate(200 712)"><ellipse cx="0" cy="44" rx="86" ry="10" fill="#8fa9d6" opacity=".6"/>
<path d="M-60 14Q-78 6-74-8-70-18-64-10-66 0-52 2" fill="none" stroke="#e88f97" stroke-width="5" stroke-linecap="round"/>
<path d="M-44 20H-26V44H-44zM-18 24H0V46H-18zM22 24H40V46H22z" fill="#e58a92"/><path d="M-44 38H-26V44H-44zM-18 40H0V46H-18zM22 40H40V46H22z" fill="#8c4a50"/>
<ellipse cx="-6" cy="4" rx="58" ry="33" fill="#f6b3b7"/><path d="M-58 14Q-40 42 4 36 40 32 50 14 30 26-6 26-40 26-58 14z" fill="#e8979e"/>
<path d="M22-42 20-66Q36-62 40-46zM66-44 74-66Q58-64 50-48z" fill="#e8979e"/><circle cx="44" cy="-20" r="31" fill="#f8bdc0"/>
<ellipse cx="48" cy="-12" rx="15" ry="11" fill="#ee9aa2"/><ellipse cx="43" cy="-12" rx="2.600" ry="4" fill="#8c4a50"/><ellipse cx="53" cy="-12" rx="2.600" ry="4" fill="#8c4a50"/>
<circle cx="32" cy="-27" r="3.600" fill="#2a1c12"/><circle cx="57" cy="-27" r="3.600" fill="#2a1c12"/><circle cx="33" cy="-28.500" r="1.200" fill="#fff"/><circle cx="58" cy="-28.500" r="1.200" fill="#fff"/><path d="M38 3Q47 9 57 3" fill="none" stroke="#8c4a50" stroke-width="2.600" stroke-linecap="round"/><circle cx="23" cy="-14" r="5" fill="#f08c97" opacity=".7"/><circle cx="67" cy="-14" r="5" fill="#f08c97" opacity=".7"/>
<path d="M24-46Q44-58 66-46L62-42Q44-50 27-41z" fill="#2f6b4c"/><path d="M30-48 34-76Q45-82 57-76L61-48Q45-56 30-48z" fill="#2f6b4c"/><path d="M31-52Q45-60 60.500-52L60-58Q45-66 32-58z" fill="#e2b64a"/>
<path d="M20 10Q44 22 66 6L70 14Q46 32 18 20z" fill="#c8342f"/><path d="M26 16 20 44 32 46 38 20z" fill="#a52722"/>
<g transform="translate(88 4) rotate(12)"><rect x="-19" y="-30" width="38" height="58" rx="4" fill="#fffaf0" stroke="#b9ab88"/><path d="M0 14C-20 0-14-16-5-13-1-12 0-8 0-7 0-8 1-12 5-13 14-16 20 0 0 14z" fill="#d1342f" transform="translate(0 3)"/><text x="-13" y="-14" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#c8302b">A</text></g>
${kleeblatt(-88, 14, 1.1)}</g>`;

export const bild = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 770" width="1000" height="1540" preserveAspectRatio="none"><defs>
<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d1440"/><stop offset=".3" stop-color="#26307c"/><stop offset=".52" stop-color="#6b4a9c"/><stop offset=".66" stop-color="#e0828a"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dfe8fb"/><stop offset="1" stop-color="#8fa3d6"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f6f9ff"/><stop offset="1" stop-color="#b8caec"/></linearGradient></defs>
<path d="M0 0H500V770H0z" fill="url(#h)"/><g fill="#fff">${reihe(70, (i) => `<circle cx="${(i * 137.5) % 500}" cy="${(i * 71.3) % 340}" r="${0.8 + (i % 4) * 0.4}" opacity="${0.45 + (i % 3) * 0.2}"/>`)}</g>
${rakete(300, 112, 98, '#ffc845', '#fff1bd', 24)}${rakete(82, 92, 66, '#ff5a52', '#ffd0c4')}${rakete(152, 262, 58, '#58d07c', '#d9ffe0')}${rakete(440, 240, 50, '#6bb8ff', '#e2f3ff')}${rakete(40, 300, 34, '#ffc845', '#fff1bd', 14)}
<path d="M0 470 58 392 92 420 158 326 196 372 232 344 300 432 350 388 420 452 500 380V600H0z" fill="url(#b)"/><path d="M158 326 196 372 178 400 190 440 150 470 160 400zM58 392 92 420 78 446 84 480 50 470zM350 388 420 452 380 480 360 440z" fill="#6f82bd" opacity=".75"/>
<path d="M0 512Q90 470 190 500T380 490 500 505V640H0z" fill="#cfdcf5"/>${kirche}
${tanne(24, 560, 84)}${tanne(62, 572, 66)}${tanne(300, 566, 78)}${tanne(486, 590, 92)}
${haus(96, 540, 96, 74, '#f1dfbf', [[26, 10], [70, 10], [26, 46], [70, 46]])}${haus(212, 566, 84, 66, '#e4b98a', [[24, 8], [60, 8], [24, 40], [60, 40]])}${haus(10, 586, 78, 62, '#d8c7a8', [[22, 8], [56, 8], [38, 38]])}
<path d="M0 640Q120 606 250 628T500 616V770H0z" fill="url(#s)"/><path d="M330 624Q300 660 340 700T320 770H400Q420 730 392 696T372 620z" fill="#fff" opacity=".8"/>
${tanne(438, 706, 120)}${tanne(38, 712, 96)}${tanne(484, 746, 90)}${schwein}</svg>`;

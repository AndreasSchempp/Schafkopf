// Das Bild hinter Tisch und Rätsel: Wirtsstube, Holztisch und die drei Mitspieler. Alles selbst gezeichnet.
// Es wird einmal eingesetzt und danach nie neu gezeichnet. So bleibt der Tisch ruhig.

/** Kartenfächer von hinten in der Hand. */
const faecher = (x, y, dreh, n = 6) => `<g transform="translate(${x} ${y}) rotate(${dreh})">${Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i - (n - 1) / 2) * 11}) translate(-13 -50)"><rect width="27" height="42" rx="3" fill="#f6efe0" stroke="#4a3524" stroke-width=".7"/><rect x="2.500" y="2.500" width="22" height="37" rx="1.500" fill="#33517e"/><path d="M2.500 12 24.500 34M2.500 24 18 39.500M9 2.500 24.500 18M24.500 8 2.500 30M24.500 22 7 39.500M18 2.500 2.500 18" stroke="#8fa9cf" stroke-width=".8" fill="none"/></g>`).join('')}</g>`;
const hand = (x, y, dreh, haut) => `<g transform="translate(${x} ${y}) rotate(${dreh})"><path d="M-14 4q-2-13 8-16 12-3 18 4 5 7 2 15-4 9-14 9-12 0-14-12z" fill="url(#${haut})"/><path d="M-9-8q7 4 17 2M-11-2q9 4 20 2M-10 5q8 3 17 1" stroke="#8a4d31" stroke-width="1.100" fill="none" opacity=".55" stroke-linecap="round"/></g>`;

/** Gesicht um (0,0), Blick leicht zur Seite (richtung -1 oder 1). */
const gesicht = (haut, r, iris, { brauen = '#4a2f1d', mund = '', lider = 0 } = {}) => {
  const auge = (x, w) => `<path d="M${x - w} 0q${w}-${6 - lider} ${2 * w} 0-${w} ${4.500} -${2 * w} 0z" fill="#fdf8ef"/><circle cx="${x + r * 1.200}" cy="-.4" r="2.500" fill="${iris}"/><circle cx="${x + r * 1.200}" cy="-.4" r="1.200" fill="#160d08"/><circle cx="${x + r * 1.200 - 0.9}" cy="-1.300" r=".7" fill="#fff"/><path d="M${x - w - 0.5} .2q${w + 0.5}-${7 - lider} ${2 * w + 1} 0" fill="none" stroke="#3a2115" stroke-width="1.200" stroke-linecap="round"/>`;
  return `<ellipse cx="${-r * 27}" cy="4" rx="5" ry="8" fill="url(#${haut})"/><path d="M-26-8q0-28 26-28t26 28q1 20-7 32-8 13-19 13t-19-13q-8-12-7-32z" fill="url(#${haut})"/>
<path d="M${-r * 26}-8q${r * 2} 24 ${r * 14} 40 4 5 ${r * 12} 5-10 0-19-13-8-12-7-32z" fill="#6d2f1a" opacity="${r > 0 ? 0.16 : 0}"/>
<g transform="translate(${r * 3} 0)">${auge(-10, 5.500)}${auge(10, 5.500)}
<path d="M-17-9q7-5 13-1M17-9q-7-5-13-1" fill="none" stroke="${brauen}" stroke-width="2.600" stroke-linecap="round"/>
<path d="M${r * 1.500}-1q${r * 4} 9 ${r * 3} 12-2 4-7 2.500" fill="none" stroke="#9a5638" stroke-width="1.500" stroke-linecap="round"/><path d="M${r}-3q${r * 5} 9 ${r * 3.500} 13-4 3-6 0z" fill="#8a4326" opacity=".13"/>
<ellipse cx="-14" cy="11" rx="6" ry="4" fill="#d9604a" opacity=".22"/><ellipse cx="14" cy="11" rx="6" ry="4" fill="#d9604a" opacity=".22"/>${mund}</g>`;
};
const laecheln = '<path d="M-8 20q8 7 16 0-8 3-16 0z" fill="#a8392f"/><path d="M-9 19.500q9 5 18 0" fill="none" stroke="#7d2a20" stroke-width="1.300" stroke-linecap="round"/>';
const grinsen = '<path d="M-10 18q10 3 20 0-2 10-10 10t-10-10z" fill="#7d2a20"/><path d="M-8.500 19q8.500 2 17 0l-1 3q-7.500 2-15 0z" fill="#fffaf0"/>';

const resi = `<ellipse cx="58" cy="300" rx="92" ry="13" fill="#1a0b03" opacity=".45"/><g transform="translate(58 150)" clip-path="url(#links)">
<path d="M-28-22q-6-36 29-36 32 0 29 36l-2 34h-52z" fill="#4e2a17"/>
<path d="M-74 150q-6-78 28-94 18-9 34-12h26q20 3 34 14 20 16 24 92z" fill="url(#bluse)"/>
<path d="M-40 150q-8-54 4-94l16-6q4 26 22 28 18-2 20-28l12 6q10 40 6 94z" fill="url(#mieder)"/><path d="M-2 84v60M-10 92l16 8M6 92l-16 8M-10 108l16 8M6 108l-16 8" stroke="#e7c873" stroke-width="1.600"/>
<path d="M-12 30h24l2 18q-6 22-14 24-10-3-14-24z" fill="url(#haut1)"/><path d="M-12 36q12 14 24 2l1 8q-12 12-25 0z" fill="#7a3a22" opacity=".25"/>
${gesicht('haut1', 1, '#4b7a4a', { mund: laecheln })}
<path d="M-27-4q-6-36 28-36 31 0 27 35-3-19-16-25-8 12-39 26z" fill="url(#haar1)"/><path d="M12-30q-12 14-36 22M8-32q-12 9-28 13" stroke="#8a5230" stroke-width="1.200" fill="none" opacity=".7"/>
<g fill="url(#haar1)"><path d="M-27 6q-11 7-8 18t-3 18 4 18l10-3q4-10 0-18t2-17-5-16z"/><path d="M27 6q9 8 6 18t3 18-5 17l-8-3q-3-9 1-17t-2-17 5-16z"/></g><path d="M-35 20l11 5M-37 34l12 4M-37 48l11 3M34 20l-9 5M36 34l-10 4M35 48l-9 3" stroke="#36190b" stroke-width="1.300" opacity=".6"/><path d="M-36 58l12-3 1 6-11 3zM34 57l-10-3-1 6 9 3z" fill="#c23a32"/>
<path d="M-70 146q-2-46 14-62 22 30 82 42l-6 24z" fill="url(#bluse)"/><path d="M-52 96q24 26 74 34" stroke="#b9ab93" stroke-width="1.500" fill="none" opacity=".7"/>
</g>`;

const vroni = `<ellipse cx="302" cy="300" rx="92" ry="13" fill="#1a0b03" opacity=".45"/><g transform="translate(302 150)" clip-path="url(#rechts)">
<circle cx="2" cy="-50" r="15" fill="url(#haar3)"/><path d="M-8-54q9-8 20 0M-10-46q12-7 24 0" stroke="#a87420" stroke-width="1.300" fill="none" opacity=".7"/>
<path d="M-28 4q-8-46 29-46t27 46l-6 14h-46z" fill="#c48d33"/>
<path d="M74 150q6-78-28-94-18-9-34-12h-26q-20 3-34 14-20 16-24 92z" fill="url(#jacke)"/>
<path d="M-18 48q4 22 18 26 14-4 18-26l8 4q-2 40-14 98h-24q-12-58-14-98z" fill="#f4ecdc"/><path d="M-14 48q-10 44 2 102M14 48q10 44-2 102" stroke="#1d3b33" stroke-width="2.500" fill="none"/>
<path d="M-12 30h24l3 19q-7 17-15 19-9-2-15-19z" fill="url(#haut3)"/><path d="M-12 38q12 13 24-2l1 9q-12 12-25 1z" fill="#7a3a22" opacity=".22"/><circle cx="0" cy="66" r="3.500" fill="#d9b04a"/>
${gesicht('haut3', -1, '#3f6f9c', { brauen: '#9a6a25', mund: grinsen })}
<path d="M27-3q6-38-28-38-31 0-27 37 4-20 15-26 13 14 40 27z" fill="url(#haar3)"/><path d="M-8-31q14 14 32 22M-3-34q12 10 26 15" stroke="#a87420" stroke-width="1.200" fill="none" opacity=".6"/>
<circle cx="28" cy="15" r="2.600" fill="#fdf6e6"/><circle cx="-26" cy="15" r="2.200" fill="#fdf6e6"/>
<path d="M70 146q2-46-14-62-22 30-82 42l6 24z" fill="url(#jacke)"/><path d="M52 96q-24 26-74 34" stroke="#173029" stroke-width="1.600" fill="none" opacity=".8"/>
</g>`;

const xaver = `<g transform="translate(180 106) scale(.86)">
<path d="M-70 120q-4-58 26-70 20-8 32-10h24q14 2 32 10 30 12 26 70z" fill="#e9dfcb"/>
<path d="M-42 120q-8-40 2-70l24-10 16 26 16-26 24 10q10 30 2 70z" fill="url(#weste)"/><path d="M-16 40 0 66 16 40l5 5L2 82h-4l-19-37z" fill="#f4ecdc"/><path d="M-5 62h10l2 6-4 30h-6l-4-30z" fill="#8f2c25"/>
<path d="M-12 28h24v14L0 62-12 42z" fill="url(#haut2)"/>
${gesicht('haut2', 1, '#5a4326', { brauen: '#5d4a3a', lider: 1.500 })}
<path d="M-26-6q-3 14 2 22l3-16zM26-6q3 14-2 22l-3-16z" fill="#6d5a48"/>
<path d="M3 13q-10-4-17 3-4 5-9 3 5 9 14 6 8-1 12-6 4 5 12 6 9 3 14-6-5 2-9-3-7-7-17-3z" fill="#6d5a48"/><path d="M-12 18q8-3 14-1M18 18q-7-3-13-1" stroke="#a08d78" stroke-width="1" fill="none"/>
<path d="M-46-17q46-17 92 0-6 9-46 9t-46-9z" fill="#22382b"/><path d="M-27-20q0-35 20-36 6 5 14 0 20 3 20 36-27-8-54 0z" fill="url(#hut)"/><path d="M-28-19q28-9 56 0v-8q-28-9-56 0z" fill="#8a6a2c"/><path d="M20-27q4-28 22-36 3 20-13 39z" fill="#efe6d4"/><path d="M22-26q6-20 18-34" stroke="#a8977c" stroke-width="1" fill="none"/>
</g>`;

const lampe = (x, y) => `<circle cx="${x}" cy="${y + 12}" r="78" fill="url(#schein)"/><path d="M${x} 0V${y - 8}" stroke="#1a0e07" stroke-width="2"/><path d="M${x - 17} ${y + 9}q2-18 17-18t17 18z" fill="#c98a3a"/><path d="M${x - 17} ${y + 9}h34l-3 3h-28z" fill="#ffe3a1"/>`;
const krug = (x, y) => `<path d="M${x} ${y}h9v-13h-9zM${x + 9} ${y - 10}q5 0 5 4t-5 3" fill="#8d7a63" stroke="#8d7a63" stroke-width="1.500" fill-opacity=".9"/>`;
const teller = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#a3927b"/><circle cx="${x}" cy="${y}" r="5.500" fill="#8d7d68"/>`;
const verlauf = (id, a, b, xy = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${id}" ${xy}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

/** karten: Halten die drei ihre Karten verdeckt in der Hand? In den Rätseln liegen sie offen auf dem Tisch. */
export const szene = ({ karten = true } = {}) => `<svg class="szene" viewBox="-620 0 1600 1100" width="1600" height="1100" aria-hidden="true"><defs>
${verlauf('wand', '#5a3620', '#2a170d', 'x1="0" y1="0" x2="0" y2="1"')}${verlauf('platte', '#8a5733', '#46270f', 'x1="0" y1="0" x2="0" y2="1"')}
${verlauf('haut1', '#f3c7a2', '#d2946b')}${verlauf('haut2', '#e8b48c', '#b9774f')}${verlauf('haut3', '#f7d2b3', '#dba07a')}
${verlauf('haar1', '#7a4425', '#472410')}${verlauf('haar3', '#edc061', '#b97f2b')}${verlauf('bluse', '#f7efdf', '#c4b59c')}${verlauf('mieder', '#8c2f2b', '#551817')}
${verlauf('jacke', '#33685a', '#1a3a31')}${verlauf('weste', '#4c5f41', '#29351f')}${verlauf('hut', '#476650', '#22372a')}
<radialGradient id="schein"><stop stop-color="#ffc56b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb14a" stop-opacity="0"/></radialGradient>
<radialGradient id="licht" cx=".5" cy=".28" r=".62"><stop stop-color="#ffd694" stop-opacity=".34"/><stop offset="1" stop-color="#ffd694" stop-opacity="0"/></radialGradient>
<clipPath id="links"><path d="M-200-200H200V84Q76 146 10 152-60 156-200 150z"/></clipPath><clipPath id="rechts"><path d="M200-200H-200V84Q-76 146-10 152 60 156 200 150z"/></clipPath></defs>
<path d="M-900 0h2160v1100H-900z" fill="url(#wand)"/>
<g opacity=".55"><path d="M16 46h122v4H16zM222 46h122v4H222z" fill="#20100a"/>${teller(30, 36)}${teller(52, 36)}${krug(68, 46)}${krug(88, 46)}${krug(108, 46)}${krug(232, 46)}${krug(252, 46)}${teller(284, 36)}${teller(306, 36)}${teller(328, 36)}
<path d="M-900 150h2160v90H-900z" fill="#241309"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${-880 + i * 54} 156h42v80h-42z" fill="none" stroke="#3d2414" stroke-width="2"/>`).join('')}</g>
${lampe(96, 30)}${lampe(264, 30)}
${xaver}${karten ? hand(158, 196, 20, 'haut2') + faecher(180, 214, 0) + hand(200, 200, -20, 'haut2') : ''}
<path d="M-900 1100V262Q60 196 180 196t1080 66v838z" fill="#2a1509"/><path d="M-900 1100V256Q60 190 180 190t1080 66v844z" fill="url(#platte)"/>
<g stroke="#3b1f0c" stroke-width="1.300" opacity=".5" fill="none"><path d="M150 191 60 640M210 191l90 449M118 192-60 640M242 192l178 448M180 190v450"/></g>
<g stroke="#a87146" stroke-width="1" opacity=".22" fill="none"><path d="M168 200q-14 160-40 440M194 200q16 180 34 440M134 205Q70 400 20 640M228 205q66 200 110 435"/></g>
<path d="M-900 1100V256Q60 190 180 190t1080 66v844z" fill="url(#licht)"/>
${karten ? hand(166, 199, 10, 'haut2') + faecher(180, 212, 0) + hand(196, 202, -10, 'haut2') : ''}
${resi}${vroni}${karten ? `${faecher(92, 292, 18)}${hand(90, 284, 10, 'haut1')}${faecher(268, 292, -18)}${hand(270, 284, -10, 'haut3')}` : ''}
</svg>`;

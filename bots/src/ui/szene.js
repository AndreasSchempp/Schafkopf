// Das Bild hinter dem Spieltisch: Wirtsstube, die drei Mitspieler und davor der runde Holztisch.
// Reihenfolge zählt: erst Wand, dann Figuren, dann Tisch. So sitzen sie hinter der Tischkante.
// Es wird einmal eingesetzt und nur bei einem anderen Look neu gezeichnet. So bleibt der Tisch ruhig.
import { verlaeufe } from './figuren.js';
import { rueckseite } from './figurenteile.js';
import { look } from './looks.js';

const TISCH = { x: 180, y: 532, rx: 272, ry: 318 };
const ellipse = (dy, plus, fill, mehr = '') => `<ellipse cx="${TISCH.x}" cy="${TISCH.y + dy}" rx="${TISCH.rx + plus}" ry="${TISCH.ry + plus}" fill="${fill}" ${mehr}/>`;
const lampe = (x) => `<circle cx="${x}" cy="44" r="120" fill="url(#schein)"/><path d="M${x} 0V20" stroke="#1c0f08" stroke-width="2"/><path d="M${x - 20} 38Q${x - 17} 19 ${x} 19T${x + 20} 38z" fill="#2f5b41"/><ellipse cx="${x}" cy="38" rx="20" ry="3" fill="#ffe9b5"/>`;
/** Holzstuhl mit Herz, wie in jeder Wirtsstube. */
const stuhl = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-34 120-40 6Q-38-8-24-6-12-16 0-16T24-6Q38-8 40 6L34 120z" fill="#6b3d20"/><path d="M-34 120-40 6Q-38-8-24-6-12-16 0-16 4-16 7-15-14-10-28 2L-26 120z" fill="#7d4a29"/></g>`;
const fenster = '<g transform="translate(180 0)"><path d="M-36-10H36V74H-36z" fill="#6b3f22"/><path d="M-31-10H31V69H-31z" fill="#29425c"/><path d="M-31 69V52Q-18 40-6 50 8 34 31 48V69z" fill="#1d3044"/><circle cx="17" cy="12" r="6" fill="#f3e6bd"/><path d="M-2-10H2V69H-2zM-31 26H31V30H-31z" fill="#6b3f22"/><path d="M-41 74H41V80H-41z" fill="#7d4a29"/></g>';

export function szene({ wer, wand } = look()) {
  const [resi, xaver, vroni] = wer();
  return `<svg class="szene" viewBox="-620 0 1600 1100" width="1600" height="1100" aria-hidden="true"><defs>${rueckseite}${verlaeufe}
<linearGradient id="wand" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7a4d2e"/><stop offset="1" stop-color="#4a2a17"/></linearGradient>
<radialGradient id="schein"><stop stop-color="#ffd68a" stop-opacity=".5"/><stop offset="1" stop-color="#ffc46b" stop-opacity="0"/></radialGradient>
<radialGradient id="platte" cx=".5" cy=".2" r=".75"><stop stop-color="#c58a55"/><stop offset=".55" stop-color="#a06638"/><stop offset="1" stop-color="#6e401f"/></radialGradient>
<clipPath id="rund">${ellipse(0, -7, '#000')}</clipPath></defs>
<path d="M-620 0H980V320H-620z" fill="url(#wand)"/><path d="M-620 320H980V1100H-620z" fill="#2c180d"/>
${fenster}
<path d="M-620 128H980V320H-620z" fill="#5a3219"/><path d="M-620 124H980V131H-620z" fill="#8a5833"/>
<g fill="none" stroke="#47260f" stroke-width="2">${Array.from({ length: 27 }, (_, i) => `<path d="M${-616 + i * 60} 142h48v190h-48z"/>`).join('')}</g>
${wand}${lampe(62)}${lampe(298)}
${stuhl(62, 190)}${stuhl(298, 190)}
<g transform="translate(180 112)">${xaver}</g>
<g transform="translate(62 142)">${resi}</g>
<g transform="translate(298 142)">${vroni}</g>
${ellipse(16, 0, '#3a1f0e')}${ellipse(0, 0, '#d9a268')}${ellipse(1.5, -2, '#7d4a26')}${ellipse(0, -7, 'url(#platte)')}
<g clip-path="url(#rund)"><g fill="none" stroke="#6e401f" stroke-width="1.200" opacity=".35">${[-150, -90, -30, 30, 90, 150].map((d) => `<path d="M${180 + d * 0.8} 200L${180 + d * 2.1} 860"/>`).join('')}</g>
<ellipse cx="180" cy="196" rx="190" ry="34" fill="#2a1408" opacity=".28"/></g>
</svg>`;
}

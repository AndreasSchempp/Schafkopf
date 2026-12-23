// Kleine Porträts der Mitspieler, selbst gezeichnet. Platz 0 (Du) bekommt einen Maßkrug.
const rund = (grund, inhalt) => `<svg class="kopf" viewBox="0 0 48 48" aria-hidden="true"><clipPath id="kreis"><circle cx="24" cy="24" r="23"/></clipPath><g clip-path="url(#kreis)"><rect width="48" height="48" fill="${grund}"/>${inhalt}</g></svg>`;
const gesicht = (haut, y = 23) => `<path d="M20 30h8v10h-8z" fill="#d9a077"/><ellipse cx="24" cy="${y}" rx="8.5" ry="10" fill="${haut}"/>
<circle cx="20.7" cy="${y}" r="1.2" fill="#2a1a12"/><circle cx="27.3" cy="${y}" r="1.2" fill="#2a1a12"/><circle cx="18.6" cy="${y + 3.4}" r="1.7" fill="#e88f7a" opacity=".6"/><circle cx="29.4" cy="${y + 3.4}" r="1.7" fill="#e88f7a" opacity=".6"/>`;
const lachen = '<path d="M21 28q3 2.6 6 0" fill="none" stroke="#a03c32" stroke-width="1.4" stroke-linecap="round"/>';

export const KOEPFE = [
  rund('#7a5a2c', `<path d="M31 20h5a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-5" fill="none" stroke="#dfe9ea" stroke-width="3.4"/>
<path d="M13 15h19v25H13z" fill="#e6a52b"/><path d="M13 15h5v25h-5z" fill="#f5c65a"/><path d="M19 20v17M25.500 20v17" stroke="#c98518" stroke-width="1.600" stroke-linecap="round"/>
<path d="M11.500 17a4.500 4.500 0 0 1 3-8 5.500 5.500 0 0 1 9.500-1.500A5 5 0 0 1 32 10a4 4 0 0 1 1 7.500q-2 2-4 0-2.500 2.500-5 0-2 5-4 0-2.500 2-4.500 0-2 1.500-4-.5z" fill="#fff8e6"/>`),
  rund('#4d8fc4', `<path d="M13 22q-1-14 11-14t11 14v6H13z" fill="#6b3a1e"/><path d="M8 48q1-11 11-12h10q10 1 11 12z" fill="#b5342c"/><path d="M17 36l7 6 7-6 2 12H15z" fill="#fff8ec"/>
${gesicht('#f3c59f')}<path d="M15 21q1-9 9-10 8 1 9 10-6-1-9-6-3 5-9 6z" fill="#7d4524"/>${lachen}
<path d="M13.500 25q-3 5 0 13M34.500 25q3 5 0 13" fill="none" stroke="#7d4524" stroke-width="4" stroke-linecap="round" stroke-dasharray="3.500 1"/><circle cx="13.500" cy="39" r="2" fill="#f0c04a"/><circle cx="34.500" cy="39" r="2" fill="#f0c04a"/>`),
  rund('#c9973a', `<path d="M7 48q1-11 12-12h10q11 1 12 12z" fill="#2f5f43"/><path d="M19 36l5 6 5-6 1 12H18z" fill="#fff8ec"/><path d="M22.500 41h3l1 7h-5z" fill="#a8322b"/>
${gesicht('#eebb93', 24)}<path d="M17 27q3-1.500 7 .3 4-1.800 7-.3-1 4-7 2.200-6 1.800-7-2.200z" fill="#5a4130"/>
<path d="M9 18q15-5 30 0-2 3-15 3T9 18z" fill="#2c4a35"/><path d="M15 17q1-11 9-10 8-1 9 10-9-2.500-18 0z" fill="#3a6247"/><path d="M15 16.500q9-3 18 0v-2.300q-9-3-18 0z" fill="#c9a53c"/><path d="M31 14q2-9 8-11-1 8-6 12z" fill="#fff8ec"/>`),
  rund('#a9563f', `<circle cx="24" cy="8" r="5.500" fill="#e3b24c"/><path d="M13 24q-1-15 11-15t11 15l-2 6H15z" fill="#e3b24c"/><path d="M8 48q1-11 11-12h10q10 1 11 12z" fill="#2d6f8f"/><path d="M16 36q8 9 16 0l1 12H15z" fill="#fff8ec"/>
${gesicht('#f7d0b0')}<path d="M15 22q0-10 9-11 9 1 9 11-2-6-9-7-7 1-9 7z" fill="#efc665"/>${lachen}<circle cx="15.300" cy="28" r="1.400" fill="#fff"/><circle cx="32.700" cy="28" r="1.400" fill="#fff"/>`),
];

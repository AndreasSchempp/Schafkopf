// Die vier vom Stammtisch. Grundfigur ist der Kartler aus dem Spiel, dazu eigenes Haar, eigener Bart und eigene Farben.
import { trachtenhut, xaver } from '../bots/src/ui/figuren.js';
import { reihe, strich } from '../bots/src/ui/figurenteile.js';

const partyhut = (a, b) => `<g transform="translate(3 -32) rotate(9)"><path d="M-15 0 0-27 15 0Q0 6-15 0z" fill="${a}"/>${strich('M-11-8Q0-3 11-8M-7-15Q0-11 7-15', b, 3)}${reihe(8, (i) => strich(`M0-27L${(Math.cos(i * 0.785) * 6).toFixed(1)} ${(-27 + Math.sin(i * 0.785) * 6).toFixed(1)}`, b, 1.6))}</g>`;
const zylinder = '<path d="M-46-10Q-42-18-30-20H30Q42-18 46-10 25-15 0-15T-46-10z" fill="#17171c"/><path d="M-29-13V-24H29V-13Q0-20-29-13z" fill="#17171c"/><path d="M-28-18-30-42Q0-49 30-42L28-18Q0-25-28-18z" fill="#2b2b34"/><path d="M-28.500-18Q0-26 28.500-18L29.600-30Q0-38-29.600-30z" fill="#d9b24a"/>';
const haar = (farbe, dunkel) => `<path d="M-31 0Q-37-42 0-43 37-42 31 0L27-10Q26-20 14-22-4-19-14-24-26-20-27-10z" fill="${farbe}"/>${strich('M-24-24Q-12-36 6-35M-14-28Q0-34 20-28', dunkel, 1.6)}`;
const brille = '<g fill="#ffffff18" stroke="#2a2a30" stroke-width="2"><rect x="-19.500" y="-4" width="17" height="13" rx="4"/><rect x="2.500" y="-4" width="17" height="13" rx="4"/><path d="M-2.500 1Q0-1 2.500 1M-19.500 0-28-2M19.500 0 28-2" fill="none"/></g>';
const vollbart = (farbe) => `<path d="M-29 6Q-31 26-20 36-10 44 0 44T20 36Q31 26 29 6L23 16Q14 20 0 19T-23 16z" fill="${farbe}"/><path d="M-7 27Q0 32 7 27 4 33 0 33T-7 27z" fill="#a8423c"/>`;

/** farben: Bart hell/dunkel, Weste hell/dunkel, Janker. ohneSchnurrbart nimmt den großen Bart weg. */
function person(name, { bart, weste, janker, brauen, kopf, hinter = '', dazu = '', ohneSchnurrbart = false }) {
  const id = `f${name}`;
  let s = xaver({ kopf: `${hinter}${dazu}${kopf}` });
  if (ohneSchnurrbart) s = s.replace(/<path d="M0 17Q-7 12\.500[^>]*>(<path d="M-30 21Q[^>]*>)?/, '').replace('<path d="M-7 26Q0 31.500 7 26 4 32 0 32T-7 26z" fill="#a8423c"/>', '<path d="M-10 22Q0 31 10 22 6 31 0 31T-10 22z" fill="#8f2f2a"/><path d="M-8 23.300Q0 28 8 23.300L6 25.500Q0 29-6 25.500z" fill="#fff"/>');
  s = s.replaceAll('url(#bart)', `url(#${id}b)`).replaceAll('url(#janker)', `url(#${id}j)`).replaceAll('#87938a', janker[0]).replaceAll('#a22b33', weste[0]).replaceAll('#7f1d28', weste[1]).replaceAll('fill="#fbf8f2"', `fill="${brauen}"`).replaceAll('#bfb6a8', bart[1]).replaceAll('#c4bbad', bart[1]).replaceAll('#b9b0a3', bart[1]);
  const lauf = (n, [a, b]) => `<linearGradient id="${id}${n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<defs>${lauf('b', bart)}${lauf('j', janker)}</defs>${s}`;
}

export const FIGUR = {
  Alex: person('Alex', { bart: ['#4a3327', '#2d1d15'], brauen: '#3a271d', weste: ['#2c6fb0', '#1d4a7a'], janker: ['#5d6470', '#3a404b'], kopf: partyhut('#8a4fc0', '#ffd873'), hinter: haar('#4a3327', '#6b4c3a'), dazu: brille, ohneSchnurrbart: true }),
  Patrick: person('Patrick', { bart: ['#d47a35', '#9c4e1c'], brauen: '#b8642a', weste: ['#2f7d5a', '#1d553c'], janker: ['#8b6a4c', '#5e452f'], kopf: trachtenhut }),
  Thomas: person('Thomas', { bart: ['#8d8a88', '#5f5c5b'], brauen: '#6d6a68', weste: ['#a22b33', '#7f1d28'], janker: ['#8a968c', '#56625a'], kopf: zylinder }),
  Andi: person('Andi', { bart: ['#8a5a30', '#5d3a1c'], brauen: '#6d4524', weste: ['#d09a2c', '#96691a'], janker: ['#3f5f86', '#28405f'], kopf: partyhut('#1f8a5a', '#ffd873'), hinter: haar('#9a6636', '#c08a52'), dazu: vollbart('#8a5a30') , ohneSchnurrbart: true }),
};

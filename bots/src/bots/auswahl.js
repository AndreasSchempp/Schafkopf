// Die Bots, die man auf dem eigenen Platz spielen lassen kann.
import { CHARAKTERE, regelBot } from './regel.js';
import { zufallsBot } from './zufall.js';

const regel = (id) => () => regelBot({ spielweise: CHARAKTERE[id] });

export const BOTS = [
  { id: 'vorsichtig', name: 'Der Vorsichtige', text: 'Sagt nur mit starken Karten an.', bau: regel('vorsichtig') },
  { id: 'normal', name: 'Der Normale', text: 'Spielt wie Resi, Xaver und Vroni.', bau: regel('normal') },
  { id: 'mutig', name: 'Der Mutige', text: 'Sagt schon mit schwächeren Karten an.', bau: regel('mutig') },
  { id: 'zufall', name: 'Der Zufällige', text: 'Würfelt jede Karte und jede Ansage. Meistens teuer.', bau: () => zufallsBot({ start: Math.floor(Math.random() * 2 ** 32) }) },
];

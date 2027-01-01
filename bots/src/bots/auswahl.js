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

/**
 * Die Runde "verschieden": Jeder Mitspieler hat seine eigene Art, beim Ansagen und beim Kartenlegen.
 * Gemessen gegen normale Bots (Cent je Spiel): Resi −1,3, Xaver −2,1, Vroni +0,3 (nicht sicher). Stärker ist also keiner, nur anders.
 */
export const RUNDE = [
  { name: 'Resi', art: 'vorsichtig', spielweise: { mut: -1, legen: { sparen: 12, farbeAb: 6 } } },                // sagt selten an und hebt ihre Ober auf
  { name: 'Xaver', art: 'mutig', spielweise: { mut: 1, legen: { sparen: 0, wagen: 4 } } },                       // sagt viel an, sticht früh und mit allem
  { name: 'Vroni', art: 'schmiert gern', spielweise: { legen: { vertrauen: 5, farbeAb: 1 } } },                  // vertraut ihrem Partner, auch wenn der Stich wackelt
];
export const runde = () => RUNDE.map(({ spielweise }) => regelBot({ spielweise }));

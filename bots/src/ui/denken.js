// Lässt den Denk-Bot im Hintergrund überlegen (ein Worker für alle drei Mitspieler), damit der Tisch flüssig bleibt.
// Geht das nicht, überlegt er kurz direkt in der Seite. Verschickt wird nur die Sicht des Platzes, der dran ist.
import { denkBot, ueberlege } from '../bots/denk.js';

const HINTEN = { runden: 60, ms: 1100 };
const VORN = { runden: 60, ms: 250 };
const GEDULD = 6000;
let helfer = null;       // null = noch nicht gestartet, false = geht hier nicht
let nummer = 0;
const offen = new Map();

function starte() {
  try {
    helfer = new Worker(new URL('./rechnung.js', import.meta.url), { type: 'module' });
    helfer.onmessage = ({ data }) => offen.get(data.id)?.(data.karte);
    helfer.onerror = aufgeben;
  } catch { helfer = false; }
}
function aufgeben() {
  if (helfer) helfer.terminate();
  helfer = false;
  for (const fertig of offen.values()) fertig(null);
}

async function denke(sicht, karten) {
  if (helfer === null) starte();
  let karte = null;
  if (helfer) {
    const id = ++nummer;
    karte = await new Promise((fertig) => {
      offen.set(id, fertig);
      setTimeout(() => { if (offen.has(id)) aufgeben(); }, GEDULD);
      helfer.postMessage({ denke: { sicht, karten, wie: HINTEN }, id });
    });
    offen.delete(id);
  }
  return karten.includes(karte) ? karte : ueberlege(sicht, karten, VORN).karte;
}

/** Ein Denk-Bot für den Spieltisch: wie jeder Bot, kann aber zusätzlich vorab im Hintergrund überlegen. */
export const starkerBot = () => Object.assign(denkBot(VORN), { denke });

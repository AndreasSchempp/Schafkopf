// Karten von einem Foto lesen. Das Erkennen übernimmt Claude; das geht nur, wenn die Seite in Claude geöffnet ist.
// Der Antwort wird nicht blind vertraut: Es kommen nur echte, verschiedene Karten durch.
import { DECK } from '../karten.js';

const FARBE = { eichel: 'E', gras: 'G', herz: 'H', schellen: 'S' };
const WERT = { ober: 'O', unter: 'U', sau: 'A', zehn: 'Z', 10: 'Z', koenig: 'K', könig: 'K', 9: '9', 8: '8', 7: '7' };

export const AUFTRAG = `Das Foto zeigt die Hand eines Schafkopf-Spielers mit bayerischem oder deutschem Blatt, normalerweise 8 Karten, oft als Fächer und teilweise verdeckt.
Lies jede Karte, die der Spieler zeigt, von links nach rechts. Es gibt 32 Karten:
Farben: eichel (Eicheln), gras (grünes Blatt), herz (rotes Herz), schellen (runde Schellen, gelb-rot).
Werte: sau (Ass, meist zwei große Farbzeichen, keine Figur mit Krone), könig (Krone), ober (Figur, Farbzeichen oben), unter (Figur, Farbzeichen unten), 10, 9, 8, 7 (Zahl oder Anzahl der Farbzeichen).
Achtung: Viele Blätter sind doppelköpfig oder liegen verdreht. Ob Ober oder Unter, entscheidet die Lage des Farbzeichens zur Figur, wenn diese aufrecht steht. Steht ein Buchstabe oder eine Zahl in der Ecke, nutze ihn.
Jede Karte gibt es nur einmal. Erfinde nichts: Was du nicht erkennen kannst, lässt du weg. Bist du dir bei einer Karte nicht ganz sicher, setze "sicher" auf false.
Antworte nur mit JSON in dieser Form:
{"karten":[{"farbe":"eichel","wert":"ober","sicher":true},{"farbe":"herz","wert":"10","sicher":false}]}
Sind keine Spielkarten zu sehen, antworte {"karten":[]}.`;

/** Macht aus Claudes Antwort { karten, unsicher, zuViele }. Unbekanntes und Doppeltes fällt weg. */
export function auswerteAntwort(antwort) {
  const liste = Array.isArray(antwort?.karten) ? antwort.karten : [];
  const karten = [];
  const unsicher = [];
  for (const x of liste) {
    const k = `${FARBE[String(x?.farbe).trim().toLowerCase()]}${WERT[String(x?.wert).trim().toLowerCase()]}`;
    if (!DECK.includes(k)) continue;
    // Zweimal dieselbe Karte gibt es nicht: Eine davon ist falsch gelesen.
    if (karten.includes(k)) { if (!unsicher.includes(k)) unsicher.push(k); continue; }
    karten.push(k);
    if (x.sicher !== true) unsicher.push(k);
  }
  const zuViele = karten.length > 8;
  return { karten: karten.slice(0, 8), unsicher: unsicher.filter((k) => karten.indexOf(k) < 8), zuViele };
}

const FEHLER = {
  not_granted: 'Ohne deine Erlaubnis kann Claude das Foto nicht lesen. Tippe die Karten einfach an.',
  sampling_disabled: 'Claude steht hier gerade nicht zur Verfügung. Tippe die Karten einfach an.',
  images_unavailable: 'Diese Ansicht kann keine Fotos senden. Tippe die Karten einfach an.',
  rate_limited: 'Zu viele Anfragen oder dein Claude-Limit ist erreicht. Versuch es später noch einmal.',
  session_expired: 'Bitte melde dich neu bei Claude an und versuch es noch einmal.',
  image_rejected: 'Dieses Bild geht nicht. Nimm bitte ein anderes Foto.',
  invalid_json: 'Das Foto ließ sich nicht lesen. Versuch es mit mehr Licht und den Ecken gut sichtbar.',
};
export const fehlerText = (code) => FEHLER[code] ?? 'Das hat nicht geklappt, vielleicht fehlt das Netz. Versuch es noch einmal oder tippe die Karten an.';

/** Liefert { typen, lies(bild, signal) } oder null, wenn hier keine Fotos gelesen werden können. */
export async function fotoLeser() {
  try {
    const sample = await globalThis.claude?.use('sample');
    const grenzen = await sample?.limits();
    if (!grenzen?.images) return null;
    return {
      typen: grenzen.images.mediaTypes.join(','),
      lies: async (bild, signal) => auswerteAntwort(await sample.json(AUFTRAG, { images: [bild], signal })),
    };
  } catch { return null; }
}

// Wo die Antworten liegen. Vorschau: nur auf diesem Handy. Mit dem Login kommt hier der gemeinsame Online-Speicher hinein;
// der Rest der Seite kennt nur diese Funktionen.
const ORT = 'sk-kalender';
export const GETEILT = false;
let da = { wer: '', antworten: {} };
try { const g = JSON.parse(localStorage.getItem(ORT)); if (g?.antworten) da = { wer: String(g.wer ?? ''), antworten: g.antworten }; } catch { /* ohne Speicher von vorn */ }
const sichere = () => { try { localStorage.setItem(ORT, JSON.stringify(da)); } catch { /* gilt dann nur bis zum Schließen */ } };

export const wer = () => da.wer;
export function merkeWer(name) { da.wer = name; sichere(); }
export const lade = () => structuredClone(da.antworten);
/** Eine Antwort merken. Es zählt immer die erste. */
export function merke(name, schluessel, wert) {
  const meine = (da.antworten[name] ??= {});
  meine[schluessel] ??= wert;
  sichere();
  return lade();
}

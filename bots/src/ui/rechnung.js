// Lange Rechnungen: als Hintergrundprozess (Worker), damit die Seite flüssig bleibt, oder in kleinen Häppchen
// direkt in der Seite, wenn das nicht geht. Auftrag: { hand, sitz, runden } für den Blatt-Prüfer
// { sicht, runden } für die Frage am Spieltisch oder { protokoll } für den Rückblick nach dem Spiel, { protokoll, hinweis } für die übrigen Karten beim Üben.
// Der Denk-Bot schickt { denke: { sicht, karten, wie }, id } und bekommt { id, karte } (siehe denken.js).
import { besterRuf, blattPruefer } from '../auswertung.js';
import { chancen } from '../chancen.js';
import { ueberlege } from '../bots/denk.js';
import { nachzaehlen, rueckblick } from '../rueckblick.js';

export function rechnung({ hand, sitz, sicht, runden, protokoll, hinweis }) {
  if (hinweis) return nachzaehlen(protokoll, hinweis, { geduld: 40000 });
  if (protokoll) return rueckblick(protokoll, { geduld: 9000 });
  const p = sicht ? chancen(sicht) : blattPruefer(hand, { sitz, start: 1, kurz: true });
  const ruf = sicht ? null : besterRuf(hand);
  let n = 0;
  return {
    /** Spielt etwa ms Millisekunden lang. true, wenn alle Runden gespielt sind. */
    schritt(ms) {
      const ende = performance.now() + ms;
      while (n < runden && performance.now() < ende) if (p.runde() !== false) n = p.klar?.() ? runden : n + 1;
      return n >= runden;
    },
    stand: () => (sicht ? { ...p.stand(), fertig: n >= runden } : { sitz, n, ruf, e: p.ergebnis().filter((x) => x.n > 1), sauspiel: p.sauspiel(), rufen: p.rufen(), gesamt: p.gesamt() }),
  };
}

/** Startet einen Auftrag und meldet Zwischenstände. Liefert eine Funktion zum Anhalten. */
export function rechneLos(auftrag, melde) {
  let aktiv = true;
  let gehoert = false;
  let ersatz = false;
  let h = null;
  const stand = (s) => { if (aktiv) { gehoert = true; melde(s); } };
  const inDerSeite = () => {
    if (ersatz || !aktiv || gehoert) return;
    ersatz = true;
    h?.terminate();
    const r = rechnung(auftrag);
    let gemeldet = 0;
    const weiter = () => {
      if (!aktiv) return;
      const ende = r.schritt(12);
      if (ende || performance.now() - gemeldet > 400) { gemeldet = performance.now(); stand(r.stand()); }
      if (!ende) setTimeout(weiter);
    };
    setTimeout(weiter);
  };
  try {
    h = new Worker(new URL('./rechnung.js', import.meta.url), { type: 'module' });
    h.onmessage = (ev) => stand(ev.data);
    h.onerror = inDerSeite;
    h.postMessage(auftrag);
    setTimeout(inDerSeite, 5000);                // meldet sich nicht: lieber selbst rechnen
  } catch { inDerSeite(); }
  return () => { aktiv = false; h?.terminate(); };
}

if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = ({ data }) => {
    if (data.denke) {
      const { sicht, karten, wie } = data.denke;
      self.postMessage({ id: data.id, karte: ueberlege(sicht, karten, wie).karte });
      return;
    }
    const r = rechnung(data);
    let fertig = false;
    while (!fertig) { fertig = r.schritt(250); self.postMessage(r.stand()); }
  };
}

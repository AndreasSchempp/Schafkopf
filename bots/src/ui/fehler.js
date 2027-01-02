// Eigene Fehler zum Üben: Jeder Hinweis aus dem Rückblick wird gemerkt und kommt in wachsenden Abständen wieder.
// Alles bleibt nur auf diesem Gerät. Die Funktionen ändern nichts, sie liefern immer eine neue Liste.
const SPEICHER = 'sk-fehler';
const HOECHSTENS = 60;
/** Nach der 1., 2. und 3. richtigen Antwort so viele Tage Pause. Die 4. richtige: gelernt. */
export const PAUSEN = [1, 3, 7];

/** Fortlaufende Nummer des Tages nach der Uhr dieses Geräts. */
export const heute = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
const gueltig = (f) => typeof f?.schluessel === 'string' && !!f.hinweis?.sicht && Array.isArray(f.hinweis.darf) && !!f.protokoll && Number.isInteger(f.stufe) && Number.isInteger(f.dran);

export function lies() {
  try { const l = JSON.parse(localStorage.getItem(SPEICHER)); return Array.isArray(l) ? l.filter(gueltig) : []; } catch { return []; }
}
export function schreibe(liste) { try { localStorage.setItem(SPEICHER, JSON.stringify(liste)); } catch { /* gilt dann nur bis zum Schließen */ } }

const gelernt = (f) => f.stufe > PAUSEN.length;
/** Neuer Fehler. Gibt es ihn schon, bleibt der Lernstand. Vom Protokoll reicht das Stück bis zu der Karte. */
export function aufnehmen(liste, { schluessel, hinweis, protokoll }, tag = heute()) {
  if (liste.some((f) => f.schluessel === schluessel)) return liste;
  const bis = protokoll.zuege.findIndex((z) => z.p === 0 && z.nr === hinweis.nr);
  const neu = [...liste, { schluessel, hinweis, protokoll: { ...protokoll, zuege: protokoll.zuege.slice(0, bis + 1) }, stufe: 0, dran: tag }];
  while (neu.length > HOECHSTENS) neu.splice(Math.max(0, neu.findIndex(gelernt)), 1);      // zuerst Gelerntes, sonst das Älteste
  return neu;
}
export const entferne = (liste, schluessel) => liste.filter((f) => f.schluessel !== schluessel);

/** Nur wer an der Reihe ist, rückt auf: Zweimal am selben Tag richtig zählt einmal. Falsch: morgen von vorn. */
export function antworte(liste, schluessel, richtig, tag = heute()) {
  return liste.map((f) => {
    if (f.schluessel !== schluessel) return f;
    if (!richtig) return { ...f, stufe: 0, dran: tag + 1 };
    if (f.dran > tag || gelernt(f)) return f;
    return { ...f, stufe: f.stufe + 1, dran: tag + (PAUSEN[f.stufe] ?? 0) };
  });
}

/** { dran: heute fällig, offen: noch nicht gelernt, gelernt, naechste } */
export function uebersicht(liste, tag = heute()) {
  const offen = liste.filter((f) => !gelernt(f)).sort((a, b) => a.dran - b.dran);
  return { dran: offen.filter((f) => f.dran <= tag), offen, gelernt: liste.filter(gelernt), naechste: offen[0] ? Math.max(0, offen[0].dran - tag) : null };
}

/** "morgen", "in 3 Tagen", "gelernt" */
export function wann(f, tag = heute()) {
  if (gelernt(f)) return 'Die Stelle sitzt, sie kommt nicht mehr.';
  const n = f.dran - tag;
  return n <= 0 ? 'Die Stelle bleibt heute dran.' : `Die Stelle kommt ${n === 1 ? 'morgen' : `in ${n} Tagen`} wieder.`;
}

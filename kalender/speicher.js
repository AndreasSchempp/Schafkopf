// Wo die Antworten liegen. Drei Betriebsarten:
//   online      im Firebase-Raum der Tabellen-App, mit PIN. Wer darf was, prüft firestore.rules.
//   einladung   auf der echten Seite, aber dieses Handy kennt den Raum noch nicht
//   vorschau    ohne Internet-Speicher (Vorschau in Claude): alles nur auf diesem Handy
const ORT = 'sk-kalender';
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* gilt dann nur bis zum Schließen */ } };

const alt = lies(ORT) ?? {};
const da = { wer: String(alt.wer ?? ''), pin: String(alt.pin ?? ''), antworten: alt.antworten ?? {}, auf: alt.auf ?? {} };
const sichere = () => schreib(ORT, da);

/** Einladung der Tabellen-App: Code oder ganzer Link mit #join=... → { config, room } oder null */
export function leseEinladung(t) {
  const c = (/#join=([\w-]+)/.exec(t) ?? /^\s*([\w-]{40,})\s*$/.exec(t))?.[1];
  if (!c) return null;
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0))));
    return o.c?.projectId && o.r ? { config: o.c, room: String(o.r) } : null;
  } catch { return null; }
}
let raum = leseEinladung(location.hash);
if (raum) { schreib(`${ORT}-raum`, raum); history.replaceState(null, '', location.pathname); }
raum ??= lies(`${ORT}-raum`) ?? lies('schafkopf-online');            // Die Tabellen-App auf demselben Handy kennt den Raum schon
if (!raum?.config?.projectId || !raum.room) raum = null;
const ECHT = /\.github\.io$|^localhost$/.test(location.hostname) && !/\bvorschau\b/.test(location.search);
export const art = !ECHT ? 'vorschau' : raum ? 'online' : 'einladung';
export function merkeEinladung(t) { const r = leseEinladung(t); if (r) schreib(`${ORT}-raum`, r); return !!r; }
export function einladungsLink() {
  const bytes = new TextEncoder().encode(JSON.stringify({ c: raum.config, r: raum.room }));
  return `${location.origin}${location.pathname}#join=${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/** Was die Seite anzeigt. Bei jeder Änderung wird melde() gerufen. */
export const stand = { antworten: da.antworten, personen: {}, geladen: art !== 'online', fehler: '' };
export const wer = () => da.wer;
export const auf = (nr) => !!da.auf[`${da.wer}_${nr}`];
export function merkeAuf(nr) { da.auf[`${da.wer}_${nr}`] = 1; sichere(); }

let ref = null; let jetzt = null; let fs = null;
export async function starte(melde) {
  if (art !== 'online') return;
  try {
    for (const d of ['app', 'firestore']) await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = `${FB}firebase-${d}-compat.js`; s.onload = ok; s.onerror = nein; document.head.append(s); });
    fs = firebase.firestore(firebase.initializeApp(raum.config));
    if (raum.emulator) fs.useEmulator('localhost', raum.emulator);          // nur für unsere Tests
    jetzt = firebase.firestore.FieldValue.serverTimestamp;
    ref = (col, id) => fs.doc(`rooms/${raum.room}/${col}/${id}`);
    // Nur zählen, was wirklich vom Server kommt. Ohne Netz sähe sonst jeder wie neu aus.
    const hoere = (col, nimm) => fs.collection(`rooms/${raum.room}/${col}`).onSnapshot({ includeMetadataChanges: true }, (s) => { if (s.metadata.fromCache) return; stand.fehler = ''; bereit.add(col); stand.geladen = bereit.size === 2; nimm(s.docs.filter((d) => !d.metadata.hasPendingWrites)); melde(); },
      (e) => { stand.fehler = e.code === 'permission-denied' ? 'Die neuen Firebase-Regeln fehlen noch.' : 'Keine Verbindung zum gemeinsamen Speicher.'; melde(); });
    const bereit = new Set();
    hoere('kalPerson', (l) => { stand.personen = Object.fromEntries(l.map((d) => [d.id, 1])); });
    hoere('kalAntwort', (l) => {
      const neu = {};
      for (const d of l) { const x = d.data(); (neu[x.wer] ??= {})[x.nr] = { wahl: String(x.wahl), ok: x.ok === true }; }
      stand.antworten = neu;
    });
  } catch { stand.fehler = 'Keine Verbindung zum gemeinsamen Speicher.'; melde(); }
}

/** Speichern mit PIN: entweder alles oder nichts. Wirft 'pin' oder 'netz'. */
async function mitPin(name, pin, fuer, dazu = () => {}) {
  if (!fs) throw new Error('netz');
  const b = fs.batch();
  b.set(ref('kalBeweis', name), { pin, fuer, zeit: jetzt() });
  dazu(b);
  try { await Promise.race([b.commit(), new Promise((_, nein) => { setTimeout(() => nein(new Error('netz')), 12000); })]); }
  catch (e) { throw new Error(e.code === 'permission-denied' ? 'pin' : 'netz'); }
}
const geheim = async (name, pin) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${raum.room}/${name}/${pin}`))), (x) => x.toString(16).padStart(2, '0')).join('');

/** Anmelden. Beim ersten Mal wird die PIN festgelegt. */
export async function anmelden(name, pin) {
  if (art === 'online') {
    const g = await geheim(name, pin);
    if (!stand.personen[name]) {
      if (!fs) throw new Error('netz');
      const b = fs.batch();
      b.set(ref('kalPin', name), { pin: g });
      b.set(ref('kalPerson', name), { zeit: jetzt() });
      try { await b.commit(); } catch (e) { throw new Error(e.code === 'permission-denied' ? 'pin' : 'netz'); }
    } else await mitPin(name, g, 'login');
    da.pin = g;
  }
  da.wer = name;
  sichere();
}

/** Eine Antwort speichern. Es zählt immer die erste. */
export async function antworte(nr, a) {
  if (art === 'online') {
    await mitPin(da.wer, da.pin, `antwort_${nr}`, (b) => b.set(ref('kalAntwort', `${da.wer}_${nr}`), { wer: da.wer, nr, wahl: a.wahl, ok: a.ok, zeit: jetzt() }));
    (stand.antworten[da.wer] ??= {})[nr] = a;
    return;
  }
  (da.antworten[da.wer] ??= {})[nr] ??= a;
  stand.antworten = da.antworten;
  sichere();
}
/** Andi löscht eine vergessene PIN. */
export const vergiss = (name) => mitPin('Andi', da.pin, `pin_${name}`, (b) => { b.delete(ref('kalPin', name)); b.delete(ref('kalPerson', name)); });

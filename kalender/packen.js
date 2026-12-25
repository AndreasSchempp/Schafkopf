// Verpackt die ausgewählten Rätsel für die Seite. Aufruf: node kalender/packen.js auswahl.json
// auswahl.json: { "1": Rätsel mit "warum", ... "-1": Proberätsel }. Mit "zeigen" statt der Datei wird raetsel.js wieder ausgepackt.
import { readFileSync, writeFileSync } from 'node:fs';
const ziel = new URL('./raetsel.js', import.meta.url);
const drehe = (b) => b.map((x, i) => x ^ ((i * 7 + 45) & 255));
if (process.argv[2] === 'zeigen') {
  const { PAKET } = await import(ziel);
  console.log(JSON.stringify(Object.fromEntries(Object.entries(PAKET).map(([k, v]) => [k, JSON.parse(Buffer.from(drehe(new Uint8Array(Buffer.from(v, 'base64')))).toString())]))));
} else {
  const alle = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const paket = Object.entries(alle).map(([nr, { kapitel, geber, zuege, haende, runden, wahl, gut, warum }]) => `  '${nr}': '${Buffer.from(drehe(new Uint8Array(Buffer.from(JSON.stringify({ kapitel, geber, zuege, haende, runden, wahl, gut, warum }))))).toString('base64')}',`);
  writeFileSync(ziel, `// Die Rätsel, verpackt von packen.js. Nicht auspacken, wenn du mitspielst.\nexport const PAKET = {\n${paket.join('\n')}\n};\n`);
  console.log(paket.length, 'Rätsel verpackt');
}

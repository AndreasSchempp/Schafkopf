// Bringt eine Liste von Elementen auf den neuen Stand und fasst nur an, was sich wirklich geändert hat.
// Alles jedes Mal neu zu bauen, hat am Handy sichtbar geruckelt.

/** teile: [{ id, tag, attr: { class, style, … }, innen }]. Gleiche id = gleiches Element bleibt stehen. */
export function abgleich(el, teile) {
  const alt = new Map([...el.children].map((n) => [n.dataset.id, n]));
  const neu = new Set(teile.map((t) => t.id));
  for (const [id, n] of alt) if (!neu.has(id)) n.remove();
  teile.forEach(({ id, tag = 'div', attr = {}, innen = '' }, i) => {
    let n = alt.get(id);
    if (!n) { n = document.createElement(tag); n.dataset.id = id; }
    for (const [k, v] of Object.entries(attr)) if (n.getAttribute(k) !== String(v)) n.setAttribute(k, v);
    setze(n, innen);
    if (el.children[i] !== n) el.insertBefore(n, el.children[i] ?? null);
  });
}

/** innerHTML nur setzen, wenn es sich geändert hat. */
export function setze(el, html) {
  if (el.gesetzt === html) return;
  el.innerHTML = html;
  el.gesetzt = html;
}

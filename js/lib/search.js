// Tiny keyword search over Newly's own information library. Used by the library search page and as
// the Virtual Doula's fallback when the AI service is unavailable.
const STOP = new Set("ok okay get got a an and are as at be but by can do does for from had has have how i if in is it its me my of on or so than that the their then there these they this to was we what when where which who why will with you your am been not should could would about into".split(" "));
const stem = (w) => {
  w = w.replace(/ies$/, "y");
  for (let i = 0; i < 2; i++) w = w.replace(/(ness|ation|ing|ed|es|ion|ly|s)$/, "");
  return w.slice(0, 6);
};
export const tokens = (s) => (s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);

export function buildIndex(entries) {
  const docs = entries.map((e) => ({ ...e, t: new Set(tokens(e.title)), b: tokens(e.text) }));
  const df = new Map();
  docs.forEach((d) => new Set([...d.t, ...d.b]).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  const N = docs.length;
  docs.forEach((d) => (d.idf = (w) => Math.log(1 + N / (df.get(w) || N))));
  return docs;
}
export function search(index, query, limit = 4) {
  const q = tokens(query); if (!q.length) return [];
  const scored = index.map((e) => {
    let s = 0;
    for (const w of q) { const k = e.idf(w); if (e.t.has(w)) s += 5 * k; if (e.b.includes(w)) s += k; }
    return { e, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit);
  return scored.map((x) => x.e);
}

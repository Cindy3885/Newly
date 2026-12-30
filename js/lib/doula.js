// The Virtual Doula engine. No AI and no network: it understands the question with plain rules,
// looks it up in Newly's own library, and tailors the answer to the user's stage.
import { detectUrgent } from "./redflags.js";
import { buildIndex, search } from "./search.js";
import { SYMPTOMS, NUTRITION, LABOUR, PARTNER, POSTPARTUM, DEVELOPMENT, VACCINES, URGENT_BABY, POSTPARTUM_URGENT_MUM } from "../content-library.js";
import { WEEKS, URGENT_SIGNS } from "../content-weeks.js";
import { TRIMESTER, POSTNATAL } from "../content.js";

export function libraryEntries() {
  const e = [];
  SYMPTOMS.forEach((s) => e.push({ kind: "symptom", id: s.id, title: s.title, text: [s.what, s.why, ...s.comfort, s.discuss, s.urgent].join(" "), route: "#/pregnancy/symptoms/" + s.id }));
  NUTRITION.forEach((n) => e.push({ kind: "nutrition", id: n.id, title: n.title, text: n.body.join(" "), route: "#/pregnancy/nutrition" }));
  e.push({ kind: "labour", id: "signs", title: "Signs that labour is starting", text: LABOUR.signs.join(" ") + " contractions waters broke show", route: "#/pregnancy/labour" });
  e.push({ kind: "labour", id: "call", title: "When to contact your provider about labour", text: LABOUR.call.join(" "), route: "#/pregnancy/labour" });
  e.push({ kind: "labour", id: "stages", title: "Stages of labour and birth", text: LABOUR.stages.map((s) => s.t + " " + s.d).join(" ") + " what to expect during birth", route: "#/pregnancy/labour" });
  e.push({ kind: "labour", id: "plan", title: "Birth plan", text: LABOUR.plan.join(" "), route: "#/pregnancy/birth" });
  e.push({ kind: "labour", id: "options", title: "Pain relief and comfort options in labour", text: LABOUR.options.join(" ") + " pain management epidural", route: "#/pregnancy/birth" });
  e.push({ kind: "labour", id: "questions", title: "Questions to ask the medical team", text: LABOUR.questions.join(" "), route: "#/pregnancy/birth" });
  e.push({ kind: "pack", id: "pack", title: "Hospital bag: what to pack", text: Object.values(LABOUR.pack).flat().join(" ") + " pack hospital bag", route: "#/planner/birth" });
  PARTNER.forEach((p, i) => e.push({ kind: "partner", id: "p" + i, title: "Partner guide: " + p.t, text: p.items.join(" "), route: "#/pregnancy/partner" }));
  POSTPARTUM.forEach((p) => e.push({ kind: "postpartum", id: p.id, title: p.title, text: p.body.join(" "), route: "#/baby/postpartum" }));
  DEVELOPMENT.forEach((d) => e.push({ kind: "development", id: d.id, title: "Baby development: " + d.range, text: [d.feeding, d.sleep, d.milestones, d.senses, d.movement, d.activities].join(" "), route: "#/baby/development" }));
  e.push({ kind: "vaccine", id: "vax", title: "Baby vaccinations in South Africa", text: VACCINES.schedule.map((v) => v.at + " " + v.shots).join(" ") + " immunisation injections clinic Road to Health", route: "#/baby/health" });
  WEEKS.forEach((w, i) => e.push({ kind: "week", id: String(i + 1), title: "Week " + (i + 1), text: w[0] + " " + w[1], route: "#/pregnancy/guide/" + (i + 1) }));
  return e;
}
let INDEX;
const idx = () => (INDEX ||= buildIndex(libraryEntries()));

const nl = (s) => s;
function weekAnswer(n) {
  const w = WEEKS[n - 1];
  return [
    { title: `Week ${n}: your baby`, text: w[0] },
    { title: "You", text: w[1] },
    { title: "Practical tip", text: w[2] },
    { title: "Ask your healthcare provider", text: w[3] },
    { title: "Prepare", text: w[4] },
  ];
}

/** ctx: { stage: 'pregnant'|'born', weeks, days, trimester, babyDays } */
export function answer(query, ctx = {}) {
  const q = (query || "").trim();
  if (!q) return { kind: "none", blocks: [], links: [], chips: chips(ctx) };
  const urg = detectUrgent(q);
  if (urg.urgent) return { kind: "urgent", blocks: urg.messages.map((m) => ({ text: m })), links: [{ label: "Warning signs", route: ctx.stage === "born" ? "#/baby/postpartum" : "#/pregnancy/symptoms" }], chips: [] };
  const lc = q.toLowerCase();
  const pregnant = ctx.stage !== "born";

  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(lc) && lc.length < 30) return { kind: "answer", blocks: [{ text: "Hello! I am Vicky, your Virtual Doula. I can answer everyday questions about pregnancy, birth and your newborn using Newly's information library. Try one of the questions below." }], links: [], chips: chips(ctx) };
  if (/^(thanks|thank you|ok|okay)\b/.test(lc) && lc.length < 30) return { kind: "answer", blocks: [{ text: "You are welcome. I am here whenever you have another question." }], links: [], chips: chips(ctx) };

  // "week 24" / "24 weeks"
  const wk = lc.match(/\bweek\s*(\d{1,2})\b/) || lc.match(/\b(\d{1,2})\s*weeks?\b/);
  if (wk && +wk[1] >= 1 && +wk[1] <= 42 && !/old|baby is|months/.test(lc)) return { kind: "answer", blocks: weekAnswer(+wk[1]), links: [{ label: `Full guide for week ${wk[1]}`, route: "#/pregnancy/guide/" + wk[1] }], chips: [] };
  if (/(this week|what (should|can) i expect|where am i|how far)/.test(lc) && pregnant && ctx.weeks >= 1) { const n = Math.min(42, ctx.weeks); return { kind: "answer", blocks: [{ text: `You are in week ${ctx.weeks}, day ${ctx.days}.` }, ...weekAnswer(n)], links: [{ label: "Week-by-week guide", route: "#/pregnancy/guide/" + n }], chips: [] }; }
  if (/(pack|hospital bag|bag for)/.test(lc)) return { kind: "answer", blocks: Object.entries(LABOUR.pack).map(([t, items]) => ({ title: t, items })), links: [{ label: "Open my birth checklist", route: "#/planner/birth" }], chips: [] };
  if (/(contraction|time my|timing)/.test(lc)) return { kind: "answer", blocks: [{ text: "You can time contractions with the labour timer. It records how long each one lasts and how far apart they are." }, { text: "Never use timings alone to decide whether you and your baby are safe. Follow the instructions your own provider gave you, and call or go in if you are worried at any point." }], links: [{ label: "Open the contraction timer", route: "#/pregnancy/labour" }], chips: [] };
  if (/(ask|question).*(doctor|midwife|appointment|provider|clinic|gynae)|appointment.*(prepare|ask|question)|prepare for (my |an )?appointment/.test(lc)) {
    const n = pregnant ? Math.min(42, Math.max(1, ctx.weeks || 1)) : 0;
    return { kind: "answer", blocks: [...(pregnant ? [{ title: `A question for week ${n}`, text: WEEKS[n - 1][3] }] : []), { title: "Good questions for any visit", items: ["What should I be looking out for before my next visit?", "Which symptoms mean I should call you, and what is your after-hours number?", "Is anything in my medicines, food or supplements something I should change?", "What tests are coming up and what are they for?", "Is there anything about my own health I should know?"] }, { text: "Write your questions in My Calendar notes so you have them with you." }], links: [{ label: "Add an appointment", route: "#/calendar" }], chips: [] };
  }
  if (/(what.*(prepare|next|do now|should i do)|to.?do|checklist)/.test(lc)) {
    const list = pregnant ? TRIMESTER[ctx.trimester || 1].prepare : (ctx.babyDays < 42 ? POSTNATAL.early : POSTNATAL.later).prepare;
    return { kind: "answer", blocks: [{ title: "What to prepare next", items: list.map((p) => p.title + ": " + p.note) }], links: [{ label: "Baby Planner", route: "#/planner" }], chips: [] };
  }
  if (/(partner|husband|boyfriend|dad|support person)/.test(lc) && /(help|support|do|how|guide)/.test(lc)) return { kind: "answer", blocks: PARTNER.slice(0, 3).map((p) => ({ title: p.t, items: p.items })), links: [{ label: "Full partner guide", route: "#/pregnancy/partner" }], chips: [] };
  if (/(budget|afford|how much|cost|money|price)/.test(lc)) return { kind: "answer", blocks: [{ text: "My Budget helps you add up what you expect to spend and what you actually spend, with simple scenarios. I cannot give personal financial advice, and real costs vary." }], links: [{ label: "Open My Budget", route: "#/budget" }], chips: [] };
  if (/(baby|newborn).*(sick|unwell|not feeding|won'?t feed|jaundice|yellow)|jaundice/.test(lc)) return { kind: "answer", blocks: [{ title: "Contact your clinic or doctor now if your baby has", items: URGENT_BABY }, { text: "Trust your instincts. If you are worried, get your baby checked." }], links: [{ label: "Newborn warning signs", route: "#/baby/postpartum" }], chips: [] };

  const hits = search(idx(), q, 3).filter((h) => h.kind !== "week");
  const best = hits[0] || search(idx(), q, 1)[0];
  if (!best) return { kind: "none", blocks: [{ text: "I do not have an answer for that in my library yet, and I would rather not guess. Please ask your clinic, doctor or midwife. You can also try asking in other words, or browse the topics below." }], links: [], chips: chips(ctx) };

  const blocks = []; const links = [{ label: "Read more: " + best.title, route: best.route }];
  if (best.kind === "symptom") {
    const s = SYMPTOMS.find((x) => x.id === best.id);
    blocks.push({ title: s.title, text: s.what }, { title: "Why it happens", text: s.why }, { title: "What may help", items: s.comfort }, { title: "Talk to your healthcare provider", text: s.discuss }, { title: "Get help urgently if", text: s.urgent, urgent: true });
    if (pregnant && ctx.weeks) blocks.unshift({ text: `You are in week ${ctx.weeks}${ctx.trimester ? ` (trimester ${ctx.trimester})` : ""}.` });
  } else if (best.kind === "nutrition") { const n = NUTRITION.find((x) => x.id === best.id); blocks.push({ title: n.title, items: n.body }); }
  else if (best.kind === "postpartum") { const p = POSTPARTUM.find((x) => x.id === best.id); blocks.push({ title: p.title, items: p.body }, { title: "Contact your clinic or doctor if you have", items: POSTPARTUM_URGENT_MUM, urgent: true }); }
  else if (best.kind === "development") { const d = DEVELOPMENT.find((x) => x.id === best.id); blocks.push({ title: d.range, items: [d.feeding, d.sleep, d.milestones, d.senses, d.movement, d.activities] }, { text: "Babies develop at different rates. Talk to your clinic about any concern." }); }
  else if (best.kind === "vaccine") blocks.push({ title: "Routine schedule (South Africa)", items: VACCINES.schedule.map((v) => v.at + ": " + v.shots) }, { text: VACCINES.note });
  else if (best.kind === "partner") { const p = PARTNER[+best.id.slice(1)]; blocks.push({ title: p.t, items: p.items }); }
  else if (best.kind === "labour") {
    const m = { signs: ["Signs that labour may be starting", LABOUR.signs], call: ["When to contact your provider", LABOUR.call], plan: ["Birth plan: things to think about", LABOUR.plan], options: ["Options to discuss with your team", LABOUR.options], questions: ["Questions to ask the medical team", LABOUR.questions] }[best.id];
    if (m) blocks.push({ title: m[0], items: m[1] }); else blocks.push({ title: "The stages of labour", items: LABOUR.stages.map((s) => s.t + ": " + s.d) });
    blocks.push({ text: "Plans may need to change for medical reasons. Follow your provider's advice." });
  } else if (best.kind === "week") return { kind: "answer", blocks: weekAnswer(+best.id), links: [{ label: "Full guide for week " + best.id, route: best.route }], chips: [] };
  hits.slice(1, 3).forEach((h) => links.push({ label: h.title, route: h.route }));
  return { kind: "answer", blocks, links, chips: [] };
}

export function chips(ctx = {}) {
  if (ctx.stage === "born") return ["What should I prepare next?", "When do babies get vaccinated?", "How do I cope with tiredness?", "Signs my baby is unwell", "Baby development at 3 months", "I feel very low"];
  return ["What to expect this week", "What should I prepare next?", "What should I pack for hospital?", "Questions to ask at my appointment", "I have heartburn", "How can my partner help?"];
}
export const _nl = nl;

/** Up to n library snippets (no personal data) to ground the AI's answer. */
export function referenceNotes(query, n = 3) {
  return search(idx(), query, n).map((e) => ({ title: e.title, text: e.text.slice(0, 500) }));
}

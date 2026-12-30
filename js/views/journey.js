// My Journey: journal, moods, milestones, insights, keepsake PDF and exports.
import { html, raw, toast, openDialog, formData } from "../ui.js";
import { state, actions, forms, rerender, today, isBorn, saveDoc, removeDoc, col, firstName } from "../state.js";
import { formDialog } from "../formdlg.js";
import { safetyNote } from "../safety.js";
import { emergencyNotice } from "../legal.js";
import { csv, download } from "../fmt.js";
import { formatDate } from "../lib/pregnancy.js";
import { MOODS, moodLabel, moodStats, streak, topCravings, MILESTONES } from "../lib/journey.js";
import { Pdf, dataUrlToBytes } from "../lib/pdf.js";
import { zip } from "../lib/zip.js";

const TABS = [["", "Journal"], ["moods", "Moods"], ["milestones", "Milestones"], ["insights", "Insights"], ["keepsake", "Keepsake and export"]];
const subnav = (cur) => html`<nav class="subnav" aria-label="My Journey sections">${TABS.map(([k, l]) => html`<a class="chip ${k === cur ? "on" : ""}" href="#/journey${k ? "/" + k : ""}">${l}</a>`)}</nav>`;
const byDateDesc = (a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || "");

export function journeyRoute(parts) {
  switch (parts[2]) {
    case undefined: case "": return html`${subnav("")}${journal()}`;
    case "moods": return html`${subnav("moods")}${moods()}`;
    case "milestones": return html`${subnav("milestones")}${milestones()}`;
    case "insights": return html`${subnav("insights")}${insights()}`;
    case "keepsake": return html`${subnav("keepsake")}${keepsake()}`;
    default: return null;
  }
}

// ── Journal ──
const moodSelect = [["", "Not sure"], ...MOODS.map(([id, l]) => [id, l])];
const entryFields = [{ name: "date", label: "Date", type: "date", required: true, max: undefined }, { name: "mood", label: "How are you feeling?", type: "select", options: moodSelect },
  { name: "text", label: "Your entry", type: "textarea", rows: 6, max: 5000 }, { name: "cravings", label: "Cravings or experiences", hint: "separate with commas, optional", maxlength: 200 }, { name: "photo", label: "Photo", type: "photo" }];
function entryDialog(e) {
  formDialog({ title: e ? "Edit entry" : "New journal entry", fields: entryFields, values: e || { date: today(), mood: "" },
    onSubmit: (d) => { return saveDoc("journal", { ...(e || { createdAt: new Date().toISOString() }), ...d }); }, onDelete: e ? () => removeDoc("journal", e.id) : null });
}
actions["jr-add"] = () => entryDialog(null);
actions["jr-edit"] = (el) => entryDialog(col("journal").find((x) => x.id === el.dataset.id));
function journal() {
  const list = [...col("journal")].sort(byDateDesc);
  return html`<h1 class="page-title">My Journey</h1><p class="muted">A private place for your thoughts, feelings and photos. Only you can see it.</p>
    <section class="card"><button class="btn btn-primary" data-action="jr-add">Write an entry</button></section>
    ${list.length ? list.map((e) => html`<section class="card"><div class="row between"><strong>${formatDate(e.date)}</strong>${e.mood ? html`<span class="pill">${moodLabel(e.mood)}</span>` : ""}</div>
      ${e.text ? html`<p class="prewrap">${e.text}</p>` : ""}${e.cravings ? html`<p class="muted small">Cravings or experiences: ${e.cravings}</p>` : ""}${e.photo ? html`<img class="thumb" src="${e.photo}" alt="Photo from ${formatDate(e.date)}" />` : ""}
      <button class="btn btn-small" data-action="jr-edit" data-id="${e.id}" aria-label="Edit entry from ${formatDate(e.date)}">Edit</button></section>`) : html`<section class="card"><p class="muted">No entries yet. Write about today, a craving, a kick, or how you feel.</p></section>`}
    ${safetyNote("postpartum")}`;
}

// ── Moods ──
function moods() {
  const st = moodStats(col("journal"), today(), 30); const max = Math.max(1, ...Object.values(st.counts));
  return html`<h1 class="page-title">Moods</h1>
    <section class="card"><h2>The last 30 days</h2>${st.n ? html`${MOODS.map(([id, l]) => html`<div class="barrow"><span>${l}</span><div class="bar ${id === "low" || id === "tough" ? "rose" : ""}" role="img" aria-label="${l}: ${st.counts[id]}"><i style="width:${Math.round((st.counts[id] / max) * 100)}%"></i></div><span>${st.counts[id]}</span></div>`)}
      <p class="muted small">Based on ${st.n} journal ${st.n === 1 ? "entry" : "entries"} where you chose a mood. Average: ${st.average.toFixed(1)} out of 5.</p>
      <h3>Day by day</h3><div class="spark" role="img" aria-label="Mood over time">${st.series.map((p) => html`<i title="${p.date}: ${p.score.toFixed(1)}" style="height:${Math.round((p.score / 5) * 100)}%"></i>`)}</div>` : html`<p class="muted">Choose a mood when you write a journal entry and your pattern will show here.</p>`}</section>
    ${st.lowDays >= 5 ? html`<section class="card card-attn"><h2>Be gentle with yourself</h2><p>You have logged several low or tough days recently. That is a lot to carry. Please talk to your clinic, doctor or someone you trust. Low mood and anxiety around pregnancy and birth are common and can be treated.</p>${emergencyNotice}</section>` : ""}
    ${safetyNote("postpartum")}`;
}

// ── Milestones ──
const msFields = [{ name: "title", label: "Milestone", required: true, maxlength: 120 }, { name: "date", label: "Date", type: "date", hint: "optional" }, { name: "notes", label: "Notes", type: "textarea", rows: 3, max: 1000 }, { name: "photo", label: "Photo", type: "photo" }, { name: "done", label: "It happened", type: "checkbox" }];
function msDialog(m) { formDialog({ title: m ? "Edit milestone" : "Add a milestone", fields: msFields, values: m || { done: true, date: today() }, onSubmit: (d) => saveDoc("milestones", { ...(m || { custom: true }), ...d, date: d.done ? d.date || today() : d.date }), onDelete: m ? () => removeDoc("milestones", m.id) : null }); }
actions["ms-add"] = () => msDialog(null);
actions["ms-edit"] = (el) => msDialog(col("milestones").find((x) => x.id === el.dataset.id));
actions["ms-seed"] = async (el) => {
  const have = new Set(col("milestones").map((m) => m.title)); el.disabled = true;
  try { for (const t of MILESTONES[isBorn() ? "born" : "pregnant"]) if (!have.has(t)) await saveDoc("milestones", { title: t, done: false, date: "", notes: "" }); } catch { toast("Some milestones could not be added.", "bad"); }
  rerender();
};
actions["ms-toggle"] = async (el) => { const m = col("milestones").find((x) => x.id === el.dataset.id); if (!m) return; try { await saveDoc("milestones", { ...m, done: el.checked, date: el.checked ? m.date || today() : m.date }); rerender(); } catch { toast("Could not save.", "bad"); el.checked = !el.checked; } };
function milestones() {
  const list = [...col("milestones")].sort((a, b) => (b.done - a.done) || (b.date || "").localeCompare(a.date || "") || a.title.localeCompare(b.title));
  return html`<h1 class="page-title">Milestones</h1><section class="card"><p class="muted">Moments worth remembering. Tick them off when they happen and add a photo or a note.</p>
    <div class="row wrap"><button class="btn btn-primary" data-action="ms-add">Add my own</button><button class="btn" data-action="ms-seed">Add the usual ${isBorn() ? "baby" : "pregnancy"} milestones</button></div></section>
    ${list.length ? html`<section class="card"><ul class="list">${list.map((m) => html`<li><input class="check-box" type="checkbox" data-action="ms-toggle" data-id="${m.id}" aria-label="${m.title}" ${m.done ? raw("checked") : ""} />
      <div class="grow"><strong class="${m.done ? "" : "muted"}">${m.title}</strong>${m.date ? html`<span class="muted small block">${formatDate(m.date)}</span>` : ""}${m.notes ? html`<span class="muted small block">${m.notes}</span>` : ""}${m.photo ? html`<img class="thumb" src="${m.photo}" alt="Photo for ${m.title}" />` : ""}</div>
      <button class="btn btn-small" data-action="ms-edit" data-id="${m.id}" aria-label="Edit ${m.title}">Edit</button></li>`)}</ul></section>` : ""}`;
}

// ── Insights ──
function insights() {
  const j = col("journal"), ms = col("milestones"); const st = moodStats(j, today(), 30); const cr = topCravings(j); const sk = streak(j, today());
  const photos = j.filter((e) => e.photo).length + ms.filter((m) => m.photo).length;
  return html`<h1 class="page-title">Insights</h1><p class="muted">Simple counts from what you have recorded. Newly does not interpret your feelings or health.</p>
    <section class="card"><div class="stat-row"><div class="stat"><b>${j.length}</b><span>journal entries</span></div><div class="stat"><b>${sk}</b><span>${sk === 1 ? "day" : "days"} in a row</span></div>
      <div class="stat"><b>${ms.filter((m) => m.done).length}</b><span>milestones reached</span></div><div class="stat"><b>${photos}</b><span>photos kept</span></div></div></section>
    <section class="card"><h2>Mood, last 30 days</h2>${st.n ? html`<p>You most often chose <strong>${moodLabel(st.common)}</strong>. Your average was ${st.average.toFixed(1)} out of 5 across ${st.n} ${st.n === 1 ? "entry" : "entries"}.</p>` : html`<p class="muted">Not enough yet. Pick a mood in your journal entries.</p>`}<a href="#/journey/moods">See the chart</a></section>
    <section class="card"><h2>Cravings and experiences you mention most</h2>${cr.length ? html`<ul class="list">${cr.map((c) => html`<li><div class="grow"><strong>${c.name}</strong></div><span class="pill">${c.count}×</span></li>`)}</ul>` : html`<p class="muted">Add cravings or experiences to your journal entries and the most common ones appear here.</p>`}</section>`;
}

// ── Keepsake PDF and exports ──
function keepsake() {
  return html`<h1 class="page-title">Keepsake and export</h1>
    <section class="card"><h2>Keepsake PDF</h2><p class="muted">A printable book of your journey, made on your phone. Nothing is uploaded.</p>
      <form data-form="keepsake" novalidate>${[["journal", "Journal entries"], ["moods", "Mood summary"], ["milestones", "Milestones"], ["photos", "Photos"], ["baby", "Baby details"]].map(([k, l]) => html`<label class="choice check"><input type="checkbox" name="${k}" checked /><span>${l}</span></label>`)}
      <p class="form-error" data-error role="alert"></p><button class="btn btn-primary" type="submit">Create my keepsake PDF</button></form></section>
    <section class="card"><h2>Download your data</h2><p class="muted">Your information belongs to you.</p>
      <div class="row wrap"><button class="btn" data-action="jr-json">Journey as JSON</button><button class="btn" data-action="jr-csv-journal">Journal as CSV</button><button class="btn" data-action="jr-csv-ms">Milestones as CSV</button><button class="btn" data-action="jr-zip">Photos as ZIP</button></div>
      <p class="muted small">Photos are saved at a reduced size to keep Newly fast, so the ZIP holds those smaller copies. For all your records at once, use Export in <a href="#/settings">Settings</a>.</p></section>`;
}
const stamp = () => today();
const jsonOut = () => ({ exportedAt: new Date().toISOString(), journal: col("journal"), milestones: col("milestones") });
actions["jr-json"] = () => { download(`newly-journey-${stamp()}.json`, new Blob([JSON.stringify(jsonOut(), null, 2)], { type: "application/json" })); toast("Downloaded"); };
actions["jr-csv-journal"] = () => { const rows = [...col("journal")].sort(byDateDesc).map((e) => ({ date: e.date, mood: moodLabel(e.mood), entry: e.text || "", cravings: e.cravings || "", has_photo: e.photo ? "yes" : "" })); download(`newly-journal-${stamp()}.csv`, new Blob([csv(rows, ["date", "mood", "entry", "cravings", "has_photo"])], { type: "text/csv" })); toast("Downloaded"); };
actions["jr-csv-ms"] = () => { const rows = col("milestones").map((m) => ({ milestone: m.title, reached: m.done ? "yes" : "no", date: m.date || "", notes: m.notes || "", has_photo: m.photo ? "yes" : "" })); download(`newly-milestones-${stamp()}.csv`, new Blob([csv(rows, ["milestone", "reached", "date", "notes", "has_photo"])], { type: "text/csv" })); toast("Downloaded"); };
actions["jr-zip"] = () => {
  const files = []; const add = (name, url) => { if (url && url.startsWith("data:image/jpeg")) files.push({ name, bytes: dataUrlToBytes(url) }); };
  [...col("journal")].sort(byDateDesc).forEach((e, i) => add(`journal-${e.date}-${i + 1}.jpg`, e.photo));
  col("milestones").forEach((m, i) => add(`milestone-${(m.title || "").slice(0, 30)}-${i + 1}.jpg`, m.photo));
  if (!files.length) return toast("You have no photos to download yet.");
  download(`newly-photos-${stamp()}.zip`, new Blob([zip(files)], { type: "application/zip" })); toast("Downloaded " + files.length + " photos");
};
forms.keepsake = (form) => {
  const o = formData(form); const err = form.querySelector("[data-error]"); err.textContent = "";
  if (!["journal", "moods", "milestones", "photos", "baby"].some((k) => o[k])) { err.textContent = "Please choose something to include."; return; }
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
  try { const bytes = buildKeepsake(o); download(`Newly-keepsake-${stamp()}.pdf`, new Blob([bytes], { type: "application/pdf" })); toast("Your keepsake is ready"); }
  catch (e) { console.warn(e); err.textContent = "Could not create the PDF. Please try again."; }
  btn.disabled = false;
};
export function buildKeepsake(o) {
  const p = state.profile || {}; const pdf = new Pdf(); const name = firstName();
  pdf.text(name ? `${name}'s journey` : "My journey", { size: 26, bold: true, color: [0.31, 0.43, 0.3], gap: 2 });
  pdf.text("A keepsake made with Newly", { size: 12, color: [0.45, 0.45, 0.42], gap: 6 }); pdf.rule();
  if (o.baby && (p.babyName || p.birthDate)) { pdf.heading("My baby"); pdf.text(`${p.babyName ? p.babyName + ", " : ""}${p.birthDate ? "born " + formatDate(p.birthDate) : ""}`); }
  if (o.moods) { const st = moodStats(col("journal"), today(), 30); if (st.n) { pdf.heading("My moods, last 30 days"); pdf.text(MOODS.map(([id, l]) => `${l}: ${st.counts[id]}`).join("   ")); } }
  if (o.milestones) { const m = col("milestones").filter((x) => x.done).sort((a, b) => (a.date || "").localeCompare(b.date || "")); if (m.length) { pdf.heading("Milestones"); for (const x of m) { pdf.text(`${x.title}${x.date ? "  (" + formatDate(x.date) + ")" : ""}`, { bold: true, gap: 1 }); if (x.notes) pdf.text(x.notes, { indent: 12, gap: 2 }); if (o.photos && x.photo) pdf.image(x.photo); } } }
  if (o.journal) { const j = [...col("journal")].sort((a, b) => a.date.localeCompare(b.date)); if (j.length) { pdf.heading("My journal"); for (const e of j) { pdf.text(`${formatDate(e.date)}${e.mood ? "  ·  " + moodLabel(e.mood) : ""}`, { bold: true, gap: 1 }); if (e.text) pdf.text(e.text, { indent: 12 }); if (e.cravings) pdf.text("Cravings or experiences: " + e.cravings, { size: 10, indent: 12 }); if (o.photos && e.photo) pdf.image(e.photo); pdf.rule(); } } }
  return pdf.build();
}

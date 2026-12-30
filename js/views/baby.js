// My Baby: daily log, development, health and vaccinations, postpartum support.
import { html, raw, toast } from "../ui.js";
import { state, actions, forms, rerender, today, isBorn, saveDoc, removeDoc, saveProfile, saveEvent, col, busy } from "../state.js";
import { formDialog } from "../formdlg.js";
import { formData } from "../ui.js";
import { safetyNote } from "../safety.js";
import { emergencyNotice } from "../legal.js";
import { babyView } from "./dashboard.js";
import { babyAge, formatDate, addDays, validateBirthDate } from "../lib/pregnancy.js";
import { nowLocal, summarise, entriesOn, lastDays, fmtDur, validateSleep, vaccineDates, dayOf } from "../lib/babylog.js";
import { DEVELOPMENT, VACCINES, POSTPARTUM, POSTPARTUM_URGENT_MUM, URGENT_BABY, LIB_REVIEWED } from "../content-library.js";

const TABS = [["", "Home"], ["log", "Daily log"], ["development", "Development"], ["health", "Health and vaccines"], ["postpartum", "For you"]];
const subnav = (cur) => html`<nav class="subnav" aria-label="My Baby sections">${TABS.map(([k, l]) => html`<a class="chip ${k === cur ? "on" : ""}" href="#/baby${k ? "/" + k : ""}">${l}</a>`)}</nav>`;

export function babyRoute(parts) {
  const sub = parts[2];
  if (!isBorn()) return babyView();
  switch (sub) {
    case undefined: case "": return html`${subnav("")}${babyView()}`;
    case "log": return html`${subnav("log")}${logView()}`;
    case "development": return html`${subnav("development")}${development()}`;
    case "health": return html`${subnav("health")}${health()}`;
    case "postpartum": return html`${subnav("postpartum")}${postpartum()}`;
    default: return null;
  }
}

// ── Daily log ──
let day = null; const KEY = "newly-sleep-active";
const activeSleep = () => { try { return localStorage.getItem(KEY) || null; } catch { return null; } };
const setActive = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} };
const timeOf = (s) => s.slice(11, 16);
function describe(e, iso) {
  if (e.type === "feed") return { t: { breast: "Breastfeed", bottle: "Bottle", solids: "Solids" }[e.method] || "Feed", d: [e.method === "bottle" && e.amount ? e.amount + " ml" : "", e.method === "breast" && e.minutes ? e.minutes + " min" : "", e.notes].filter(Boolean).join(" · ") };
  if (e.type === "nappy") return { t: "Nappy: " + ({ wet: "wet", dirty: "dirty", both: "wet and dirty" }[e.kind] || ""), d: e.notes || "" };
  if (e.type === "sleep") return { t: "Sleep", d: `${dayOf(e.start) === iso ? timeOf(e.start) : "from " + e.start.slice(5, 10) + " " + timeOf(e.start)} to ${dayOf(e.end) === iso ? timeOf(e.end) : e.end.slice(5, 10) + " " + timeOf(e.end)}${e.notes ? " · " + e.notes : ""}` };
  return { t: "Note", d: e.notes || "" };
}
function logView() {
  const iso = day || (day = today()); const entries = col("log"); const s = summarise(entries, iso); const act = activeSleep();
  const list = entriesOn(entries, iso); const wk = lastDays(entries, iso, 7);
  return html`<h1 class="page-title">Daily log</h1>
    <section class="card"><div class="row between"><button class="btn btn-icon" data-action="log-day" data-d="-1" aria-label="Previous day">‹</button><div class="center"><strong>${iso === today() ? "Today" : formatDate(iso)}</strong></div><button class="btn btn-icon" data-action="log-day" data-d="1" aria-label="Next day" ${iso >= today() ? raw("disabled") : ""}>›</button></div>
      <div class="row wrap"><button class="btn btn-primary" data-action="log-feed">Feed</button><button class="btn btn-primary" data-action="log-nappy">Nappy</button>
        <button class="btn ${act ? "btn-danger" : "btn-primary"}" data-action="sleep-toggle">${act ? "Baby woke up" : "Sleep started"}</button><button class="btn" data-action="log-sleep">Add a sleep</button><button class="btn" data-action="log-note">Note</button></div>
      ${act ? html`<p class="notice">Sleeping since ${timeOf(act)}${dayOf(act) !== today() ? " (" + dayOf(act) + ")" : ""}. Tap "Baby woke up" when they wake.</p>` : ""}</section>
    <section class="card"><h2>${iso === today() ? "Today's" : "Day"} summary</h2><div class="stat-row">
      <div class="stat"><b>${s.feeds}</b><span>feeds${s.bottleMl ? " · " + s.bottleMl + " ml bottle" : ""}${s.breastMin ? " · " + s.breastMin + " min breast" : ""}</span></div>
      <div class="stat"><b>${fmtDur(s.sleepMin)}</b><span>sleep${s.sleeps ? " · longest " + fmtDur(s.longestSleepMin) : ""}</span></div>
      <div class="stat"><b>${s.nappies}</b><span>nappies · ${s.wet} wet · ${s.dirty} dirty</span></div></div></section>
    <section class="card"><h2>Entries</h2>${list.length ? html`<ul class="list">${list.map((e) => { const d = describe(e, iso); return html`<li><div class="grow"><strong>${e.type === "sleep" && dayOf(e.start) !== iso ? "00:00" : timeOf(e.start)} · ${d.t}</strong>${d.d ? html`<span class="muted small block">${d.d}</span>` : ""}</div><button class="btn btn-small" data-action="log-edit" data-id="${e.id}" aria-label="Edit entry">Edit</button></li>`; })}</ul>` : html`<p class="muted">Nothing recorded for this day.</p>`}</section>
    <section class="card"><h2>The last 7 days</h2><div class="table-wrap"><table class="tbl"><thead><tr><th>Day</th><th>Feeds</th><th>Sleep</th><th>Nappies</th></tr></thead><tbody>${wk.map((w) => html`<tr><td><a href="#/baby/log" data-action="log-goto" data-d="${w.day}">${formatDate(w.day, { weekday: "short", day: "numeric", month: "short" })}</a></td><td>${w.feeds}</td><td>${fmtDur(w.sleepMin)}</td><td>${w.nappies}</td></tr>`)}</tbody></table></div>
      <p class="muted small">Newly records and adds up what you enter. It does not judge whether this is normal for your baby. If you are worried about feeding, sleep or nappies, talk to your clinic or doctor.</p></section>
    ${safetyNote("newborn")}`;
}
const at = (iso) => (iso === today() ? nowLocal() : iso + "T12:00");
actions["log-day"] = (el) => { const n = addDays(day || today(), Number(el.dataset.d)); if (n <= today()) { day = n; rerender(); } };
actions["log-goto"] = (el, e) => { e.preventDefault(); day = el.dataset.d; rerender(); };
const when = (label = "When") => ({ name: "start", label, type: "datetime-local", required: true });
const save = (type, extra) => (d) => saveDoc("log", { ...(extra || {}), ...d, type, start: d.start.slice(0, 16) });
actions["log-feed"] = () => formDialog({ title: "Record a feed", fields: [when(), { name: "method", label: "Type", type: "select", options: [["breast", "Breastfeed"], ["bottle", "Bottle"], ["solids", "Solids"]] }, { name: "minutes", label: "Minutes (breastfeed)", type: "number", hint: "optional" }, { name: "amount", label: "Amount in ml (bottle)", type: "number", hint: "optional" }, { name: "notes", label: "Notes", maxlength: 200 }], values: { start: at(day || today()), method: "breast" }, onSubmit: save("feed") });
actions["log-nappy"] = () => formDialog({ title: "Record a nappy", fields: [when(), { name: "kind", label: "Nappy", type: "select", options: [["wet", "Wet"], ["dirty", "Dirty"], ["both", "Wet and dirty"]] }, { name: "notes", label: "Notes", maxlength: 200 }], values: { start: at(day || today()), kind: "wet" }, onSubmit: save("nappy") });
actions["log-note"] = () => formDialog({ title: "Add a note", fields: [when(), { name: "notes", label: "Note", type: "textarea", required: true, max: 500 }], values: { start: at(day || today()) }, onSubmit: save("note") });
const sleepFields = [{ name: "start", label: "Fell asleep", type: "datetime-local", required: true }, { name: "end", label: "Woke up", type: "datetime-local", required: true, validate: (v, d) => validateSleep(d.start, v) }, { name: "notes", label: "Notes", maxlength: 200 }];
actions["log-sleep"] = () => { const n = at(day || today()); formDialog({ title: "Add a sleep", fields: sleepFields, values: { start: n, end: n }, onSubmit: (d) => saveDoc("log", { ...d, type: "sleep", start: d.start.slice(0, 16), end: d.end.slice(0, 16) }) }); };
actions["sleep-toggle"] = async () => {
  const a = activeSleep(); if (!a) { setActive(nowLocal()); return rerender(); }
  const end = nowLocal(); const err = validateSleep(a, end);
  if (err) { setActive(null); toast("That sleep was too short or too long to save. Use Add a sleep instead."); return rerender(); }
  try { await saveDoc("log", { type: "sleep", start: a, end }); setActive(null); toast("Sleep saved"); rerender(); } catch { toast("Could not save. Please try again.", "bad"); }
};
actions["log-edit"] = (el) => {
  const e = col("log").find((x) => x.id === el.dataset.id); if (!e) return;
  const base = { feed: ["Edit feed", [when(), { name: "method", label: "Type", type: "select", options: [["breast", "Breastfeed"], ["bottle", "Bottle"], ["solids", "Solids"]] }, { name: "minutes", label: "Minutes (breastfeed)", type: "number" }, { name: "amount", label: "Amount in ml (bottle)", type: "number" }, { name: "notes", label: "Notes", maxlength: 200 }]],
    nappy: ["Edit nappy", [when(), { name: "kind", label: "Nappy", type: "select", options: [["wet", "Wet"], ["dirty", "Dirty"], ["both", "Wet and dirty"]] }, { name: "notes", label: "Notes", maxlength: 200 }]],
    sleep: ["Edit sleep", sleepFields], note: ["Edit note", [when(), { name: "notes", label: "Note", type: "textarea", required: true, max: 500 }]] }[e.type];
  formDialog({ title: base[0], fields: base[1], values: e, onSubmit: (d) => saveDoc("log", { ...e, ...d, start: d.start.slice(0, 16), ...(e.type === "sleep" ? { end: d.end.slice(0, 16) } : {}) }), onDelete: () => removeDoc("log", e.id) });
};

// ── Development ──
function development() {
  const age = babyAge(state.profile.birthDate, today()); const cur = [...DEVELOPMENT].reverse().find((d) => Number(d.id) <= age.months) || DEVELOPMENT[0];
  const row = (d) => html`<details class="card" ${d.id === cur.id ? raw("open") : ""}><summary><strong>${d.range}</strong>${d.id === cur.id ? html` <span class="pill">Around your baby's age</span>` : ""}</summary>
    <dl class="facts stack">${[["Feeding", d.feeding], ["Sleep", d.sleep], ["What many babies do", d.milestones], ["Senses", d.senses], ["Movement", d.movement], ["Things to try", d.activities]].filter(([, v]) => v).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></details>`;
  return html`<h1 class="page-title">First-year development</h1><p class="muted">Every baby grows at their own pace. This is general information about what many babies do, not a test. Newly does not assess your baby. If you are worried about your baby's development, or they seem to lose a skill, talk to your clinic or doctor.</p>
    ${DEVELOPMENT.map(row)}${safetyNote("development")}<p class="src">Reviewed ${LIB_REVIEWED}.</p>`;
}

// ── Health and vaccines ──
function health() {
  const dob = state.profile.birthDate; const rows = vaccineDates(dob, VACCINES.schedule);
  return html`<h1 class="page-title">Health and vaccinations</h1>
    <section class="card card-attn"><h2>Get medical help straight away if your baby has</h2><ul class="bullets">${URGENT_BABY.map((s) => html`<li>${s}</li>`)}</ul>${emergencyNotice}</section>
    <section class="card"><h2>Routine vaccination schedule</h2><p class="muted">${VACCINES.note}</p>
      <ul class="list">${rows.map((r) => html`<li><div class="grow"><strong>${r.at}</strong><span class="muted small block">${r.shots}</span><span class="small block">Around ${formatDate(r.date)}</span></div>
        <button class="btn btn-small" data-action="vax-add" data-at="${r.at}" data-date="${r.date}" data-shots="${r.shots}" aria-label="Add ${r.at} visit to calendar">Add to calendar</button></li>`)}</ul>
      <p class="muted small">These dates are worked out from your baby's date of birth and are only a guide. Your clinic will tell you the actual date. Take your baby's Road to Health book to every visit.</p>
      <p class="src">${VACCINES.reviewed}. Source: <a href="${VACCINES.source.url}" target="_blank" rel="noopener">${VACCINES.source.name}</a></p></section>
    <section class="card"><h2>Keep in mind</h2><ul class="bullets"><li>A mild fever or a sore leg after a vaccine is common. Ask your clinic what to expect and when to come back.</li><li>If you missed a visit, take your baby to the clinic as soon as you can. Do not wait for the next date.</li><li>Keep your baby's Road to Health book safe. It is the official record.</li></ul></section>${safetyNote("newborn")}`;
}
actions["vax-add"] = async (el) => {
  const id = "vax-" + el.dataset.at.replace(/\W+/g, "-").toLowerCase();
  try { await saveEvent({ ...(state.events.find((e) => e.id === id) || {}), id, title: `Baby clinic visit: ${el.dataset.at}`, date: el.dataset.date, time: "", category: "vaccination", reminder: "1440", notes: el.dataset.shots + ". Dates are a guide. Confirm with your clinic.", done: false }); toast("Added to your calendar"); }
  catch { toast("Could not save. Please try again.", "bad"); }
};

// ── Postpartum ──
function postpartum() {
  return html`<h1 class="page-title">Looking after you</h1>
    <section class="card card-attn"><h2>Get medical help straight away if you have</h2><ul class="bullets">${POSTPARTUM_URGENT_MUM.map((s) => html`<li>${s}</li>`)}</ul>${emergencyNotice}</section>
    ${POSTPARTUM.map((p) => html`<section class="card"><h2>${p.title}</h2>${p.body.map((b) => html`<p>${b}</p>`)}</section>`)}
    ${safetyNote("postpartum")}<p class="src">Reviewed ${LIB_REVIEWED}.</p>`;
}

// ── Edit baby details ──
actions["baby-edit"] = () => { const p = state.profile;
  formDialog({ title: "Baby details", fields: [{ name: "babyName", label: "Baby's name", maxlength: 60, hint: "optional" }, { name: "birthDate", label: "Date of birth", type: "date", required: true, max: today(), validate: (v) => validateBirthDate(v, today()) || "" }],
    values: { babyName: p.babyName || "", birthDate: p.birthDate }, onSubmit: (d) => saveProfile({ babyName: d.babyName, birthDate: d.birthDate }) }); };

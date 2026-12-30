import { html, raw, $, toast, openDialog } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, rerender, gest, isBorn, today, saveDoc, removeDoc, col } from "../state.js";
import { WEEKS, URGENT_SIGNS, SOURCES, GUIDE_REVIEWED } from "../content-weeks.js";
import { SYMPTOMS, NUTRITION, LABOUR, PARTNER, LIB_REVIEWED } from "../content-library.js";
import { safetyNote } from "../safety.js";
import { emergencyNotice } from "../legal.js";
import { formDialog } from "../formdlg.js";
import { eventDialog } from "./calendar.js";
import { formatDate } from "../lib/pregnancy.js";
import { sortEvents, categoryOf } from "../lib/calendar.js";
import { analyse, summary, mmss } from "../lib/contractions.js";
import { pregnancyView as dashboard } from "./dashboard.js";

const TABS = [["", "Home"], ["guide", "Week by week"], ["symptoms", "Symptoms"], ["nutrition", "Nutrition"], ["appointments", "Appointments"], ["birth", "Birth prep"], ["labour", "Labour"], ["partner", "Partner"]];
const subnav = (cur) => html`<nav class="subnav" aria-label="Pregnancy sections">${TABS.map(([k, l]) => html`<a class="chip ${k === cur ? "on" : ""}" href="#/pregnancy${k ? "/" + k : ""}">${l}</a>`)}</nav>`;

export function pregnancyRoute(parts) {
  const [, , sub, arg] = parts; // ["", "pregnancy", sub, arg]
  const wrap = (cur, body) => html`${subnav(cur)}${body}`;
  switch (sub) {
    case undefined: case "": return html`${subnav("")}${dashboard()}`;
    case "guide": return wrap("guide", guide(arg));
    case "symptoms": return wrap("symptoms", symptoms(arg));
    case "nutrition": return wrap("nutrition", nutrition());
    case "appointments": return wrap("appointments", appointments());
    case "birth": return wrap("birth", birth());
    case "labour": return wrap("labour", labour());
    case "partner": return wrap("partner", partner());
    case "sources": return wrap("", sources());
    default: return null;
  }
}

const urgentCard = () => html`<section class="card card-attn"><h2>Get medical help straight away if you have</h2><ul class="bullets">${URGENT_SIGNS.map((s) => html`<li>${s}</li>`)}</ul>${emergencyNotice}</section>`;

function guide(arg) {
  const g = gest(); const cur = g && !isBorn() ? Math.min(42, Math.max(1, g.weeks)) : null;
  const n = arg ? Math.min(42, Math.max(1, parseInt(arg, 10) || 1)) : null;
  if (!n) return html`<h1 class="page-title">Week by week</h1><p class="muted">Tap a week to see what is happening for your baby and for you. Pregnancy weeks are counted from the first day of your last period.</p>
    ${cur ? html`<p><a class="btn btn-primary" href="#/pregnancy/guide/${cur}">Go to my week (${cur})</a></p>` : ""}
    <div class="week-grid">${WEEKS.map((_, i) => html`<a class="chip ${i + 1 === cur ? "on" : ""}" href="#/pregnancy/guide/${i + 1}">${i + 1}</a>`)}</div>
    ${safetyNote("symptoms")}<p class="src">Content reviewed ${GUIDE_REVIEWED}. <a href="#/pregnancy/sources">Sources</a></p>`;
  const w = WEEKS[n - 1]; const tri = n < 14 ? 1 : n < 28 ? 2 : 3;
  return html`<div class="week-nav"><a class="btn btn-icon" href="#/pregnancy/guide/${Math.max(1, n - 1)}" aria-label="Previous week">${icon("left", 20)}</a>
    <div class="center"><h1 class="page-title">${n > 40 ? `Week ${n}: past your due date` : `Week ${n}`}</h1><p class="muted">Trimester ${tri}${n === cur ? " · this is your week" : ""}</p></div>
    <a class="btn btn-icon" href="#/pregnancy/guide/${Math.min(42, n + 1)}" aria-label="Next week">${icon("right", 20)}</a></div>
    <section class="card"><h2>Your baby</h2><p>${w[0]}</p><h2>You</h2><p>${w[1]}</p><h2>Practical tip</h2><p>${w[2]}</p></section>
    <section class="card"><h2>Ask your healthcare provider</h2><p>${w[3]}</p><h2>Prepare</h2><p>${w[4]}</p>
      <button class="btn btn-small" data-action="new-event" data-title="${w[4]}">Add a reminder</button></section>
    ${n >= 20 ? html`<p class="notice"><strong>Your baby's movements.</strong> Once you feel regular movements, get to know your baby's usual pattern. If movements slow down, stop or change, contact your clinic or hospital the same day. Do not wait.</p>` : ""}
    ${urgentCard()}${safetyNote("symptoms")}
    <p class="center"><a class="btn" href="#/pregnancy/guide">All weeks</a></p><p class="src center">Content reviewed ${GUIDE_REVIEWED}. <a href="#/pregnancy/sources">Sources</a></p>`;
}

function symptoms(id) {
  if (id) {
    const s = SYMPTOMS.find((x) => x.id === id); if (!s) return html`<p>Not found. <a href="#/pregnancy/symptoms">Back</a></p>`;
    return html`<p><a href="#/pregnancy/symptoms">← All symptoms</a></p><h1 class="page-title">${s.title}</h1>
      <section class="card"><h2>What it is</h2><p>${s.what}</p><h2>Why it can happen</h2><p>${s.why}</p><h2>What may help</h2><ul class="bullets">${s.comfort.map((c) => html`<li>${c}</li>`)}</ul>
      <h2>Talk to your healthcare provider</h2><p>${s.discuss}</p></section>
      <section class="card card-attn"><h2>Get urgent help if</h2><p>${s.urgent}</p>${emergencyNotice}</section>${safetyNote("symptoms")}${safetyNote("medication")}
      <p class="src">Reviewed ${LIB_REVIEWED}. <a href="#/pregnancy/sources">Sources</a></p>`;
  }
  return html`<h1 class="page-title">Symptoms and wellbeing</h1><p class="muted">Common pregnancy symptoms, what may help, and when to get help. Never assume a symptom is harmless if you are worried.</p>
    ${urgentCard()}<section class="card"><h2>Common symptoms</h2><ul class="list">${SYMPTOMS.map((s) => html`<li><a class="grow" href="#/pregnancy/symptoms/${s.id}"><strong>${s.title}</strong><span class="muted small">${s.what}</span></a>${icon("right", 18)}</li>`)}</ul></section>${safetyNote("symptoms")}`;
}

function nutrition() {
  return html`<h1 class="page-title">Nutrition and food</h1>${NUTRITION.map((n) => html`<section class="card"><h2>${n.title}</h2><ul class="bullets">${n.body.map((b) => html`<li>${b}</li>`)}</ul></section>`)}${safetyNote("nutrition")}${safetyNote("medication")}<p class="src">Reviewed ${LIB_REVIEWED}. <a href="#/pregnancy/sources">Sources</a></p>`;
}

function appointments() {
  const appts = sortEvents(state.events.filter((e) => ["appointment", "pregnancy"].includes(e.category)));
  const up = appts.filter((e) => e.date >= today()), past = appts.filter((e) => e.date < today()).reverse();
  const contacts = col("items").filter((i) => i.list === "contact");
  const row = (e) => html`<li><span class="dot" style="background:${categoryOf(e.category).color}"></span><button class="linkish ${e.done ? "done" : ""}" data-action="edit-event" data-id="${e.id}"><strong>${e.title}</strong><span class="muted small">${formatDate(e.date)}${e.time ? " · " + e.time : ""}${e.notes ? " · has notes" : ""}${e.afterNotes ? " · visit notes saved" : ""}</span></button></li>`;
  return html`<h1 class="page-title">Healthcare appointments</h1>
    <section class="card"><div class="card-head"><h2>Upcoming</h2><button class="btn btn-primary btn-small" data-action="new-appt">${icon("plus", 18)} Add</button></div>
      ${up.length ? html`<ul class="list">${up.map(row)}</ul>` : html`<p class="muted">No appointments yet. Add the next one and write your questions in the notes.</p>`}</section>
    ${past.length ? html`<section class="card"><h2>Past</h2><ul class="list">${past.slice(0, 10).map(row)}</ul></section>` : ""}
    <section class="card"><div class="card-head"><h2>My healthcare contacts</h2><button class="btn btn-small" data-action="new-contact">${icon("plus", 18)} Add</button></div>
      ${contacts.length ? html`<ul class="list">${contacts.map((c) => html`<li><div class="grow"><strong>${c.name}</strong><span class="muted small block">${c.role || ""}${c.notes ? " · " + c.notes : ""}</span></div>${c.phone ? html`<a class="btn btn-small" href="tel:${c.phone.replace(/[^+\d]/g, "")}">Call</a>` : ""}<button class="btn btn-small" data-action="edit-contact" data-id="${c.id}">Edit</button></li>`)}</ul>` : html`<p class="muted">Keep your clinic, doctor, midwife and hospital numbers here, including your after-hours number.</p>`}</section>
    <section class="card"><h2>Pregnancy milestones</h2><p class="muted">Dates worked out from your due date are on the home screen and in My Calendar. Personal milestones such as your first scan can be recorded in My Journey.</p><a class="more-link" href="#/pregnancy/guide">See the week-by-week guide</a></section>
    <p class="notice">Newly is for your own notes. It does not replace your medical records or your Maternity Case Record.</p>`;
}
actions["new-appt"] = () => eventDialog({ category: "appointment", title: "" });
const contactFields = [{ name: "name", label: "Name", required: true, maxlength: 80 }, { name: "role", label: "Role", hint: "for example doctor, midwife, clinic", maxlength: 80 }, { name: "phone", label: "Phone number", type: "tel", maxlength: 30 }, { name: "notes", label: "Notes", hint: "for example after-hours number", maxlength: 200 }];
actions["new-contact"] = () => formDialog({ title: "Add a contact", fields: contactFields, onSubmit: (d) => saveDoc("items", { ...d, list: "contact" }) });
actions["edit-contact"] = (el) => { const c = col("items").find((x) => x.id === el.dataset.id); formDialog({ title: "Edit contact", fields: contactFields, values: c, onSubmit: (d) => saveDoc("items", { ...c, ...d }), onDelete: () => removeDoc("items", c.id) }); };

function birth() {
  return html`<h1 class="page-title">Birth preparation</h1>
    <section class="card"><h2>Your birth plan</h2><p>Think about what matters to you, then share it with your provider. Plans may need to change for medical reasons, and that is okay.</p><ul class="bullets">${LABOUR.plan.map((p) => html`<li>${p}</li>`)}</ul>
      <a class="btn" href="#/planner/birth">Open my birth checklist and notes</a></section>
    <section class="card"><h2>Hospital or birth-centre preparation</h2><ul class="bullets"><li>Visit or phone to find out where to go and who to ask for, day and night</li><li>Find out whether you need to pre-register</li><li>Ask about visiting rules and who can stay with you</li><li>Plan your transport and a backup plan</li></ul></section>
    <section class="card"><h2>What to pack</h2>${Object.entries(LABOUR.pack).map(([t, items]) => html`<h3>${t}</h3><ul class="bullets">${items.map((i) => html`<li>${i}</li>`)}</ul>`)}</section>
    <section class="card"><h2>Questions to ask your medical team</h2><ul class="bullets">${LABOUR.questions.map((q) => html`<li>${q}</li>`)}</ul></section>
    <section class="card"><h2>Pain relief and comfort options to discuss</h2><p class="muted">Ask your provider what is available where you will give birth, and what suits you.</p><ul class="bullets">${LABOUR.options.map((q) => html`<li>${q}</li>`)}</ul></section>
    <section class="card"><h2>What to expect during birth</h2>${LABOUR.stages.map((s) => html`<p><strong>${s.t}.</strong> ${s.d}</p>`)}</section>${safetyNote("labour")}<p class="src">Reviewed ${LIB_REVIEWED}. <a href="#/pregnancy/sources">Sources</a></p>`;
}

// ── Labour support: a plain, working contraction timer ──
const KEY = "newly-contraction-active"; let tick = null;
const activeStart = () => { try { return Number(localStorage.getItem(KEY)) || null; } catch { return null; } };
function labour() {
  const recs = col("contractions"); const an = analyse(recs); const sm = summary(an); const start = activeStart();
  const shown = [...an].reverse().slice(0, 30);
  setTimeout(startTick, 0);
  return html`<h1 class="page-title">Labour support</h1>
    ${safetyNote("labour")}${emergencyNotice}
    <section class="card"><h2>Contraction timer</h2>
      <p class="timer-big" id="ct-live" aria-live="off">${start ? "0:00" : "0:00"}</p>
      <button class="btn ${start ? "btn-danger" : "btn-primary"} btn-xl" data-action="ct-toggle">${start ? "Contraction ended" : "Contraction started"}</button>
      <p class="muted small center">${start ? "Tap when the contraction stops." : "Tap when a contraction starts."}</p>
      ${sm.total ? html`<div class="stat-row"><div class="stat"><b>${sm.total}</b><span>recorded</span></div><div class="stat"><b>${mmss(sm.avgDurationSec)}</b><span>average length (last 5)</span></div><div class="stat"><b>${mmss(sm.avgIntervalSec)}</b><span>average gap, start to start (last 5)</span></div></div>` : ""}
      ${shown.length ? html`<h3>Log</h3><ul class="list">${shown.map((c) => html`<li><div class="grow"><strong>${new Date(c.start).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</strong><span class="muted small block">Lasted ${mmss(c.durationSec)}${c.intervalSec != null ? " · " + mmss(c.intervalSec) + " since the last one started" : ""}</span></div><button class="btn btn-small" data-action="ct-del" data-id="${c.id}" aria-label="Delete this entry">Delete</button></li>`)}</ul><button class="btn btn-small" data-action="ct-clear">Clear the log</button>` : html`<p class="muted">Nothing recorded yet.</p>`}</section>
    <section class="card"><h2>Signs that labour may be starting</h2><ul class="bullets">${LABOUR.signs.map((s) => html`<li>${s}</li>`)}</ul><h2>When to contact your healthcare provider</h2><ul class="bullets">${LABOUR.call.map((s) => html`<li>${s}</li>`)}</ul></section>
    <section class="card"><h2>The stages of labour</h2>${LABOUR.stages.map((s) => html`<p><strong>${s.t}.</strong> ${s.d}</p>`)}</section>
    <section class="card"><h2>Birth preparation checklist</h2><p>Hospital bag, documents, contacts and transport.</p><a class="btn" href="#/planner/birth">Open the checklist</a></section>`;
}
function startTick() {
  clearInterval(tick);
  const upd = () => { const el = document.getElementById("ct-live"); if (!el) return clearInterval(tick); const s = activeStart(); el.textContent = s ? mmss(Math.max(0, Math.round((Date.now() - s) / 1000))) : "0:00"; };
  upd(); tick = setInterval(upd, 500);
}
actions["ct-toggle"] = async () => {
  const s = activeStart();
  if (!s) { try { localStorage.setItem(KEY, String(Date.now())); } catch {} return rerender(); }
  const end = Date.now(); try { localStorage.removeItem(KEY); } catch {}
  if (end - s >= 1000) { try { await saveDoc("contractions", { start: s, end }); } catch { toast("Could not save that one. Please check your connection.", "bad"); } }
  rerender();
};
actions["ct-del"] = async (el) => { await removeDoc("contractions", el.dataset.id); rerender(); };
actions["ct-clear"] = async () => { if (!confirm("Clear the whole contraction log?")) return; for (const c of [...col("contractions")]) await removeDoc("contractions", c.id); rerender(); };

function partner() {
  return html`<h1 class="page-title">Partner guide</h1><p class="muted">For partners, family and anyone supporting someone through pregnancy, birth and the first weeks.</p>
    ${PARTNER.map((p) => html`<section class="card"><h2>${p.t}</h2><ul class="bullets">${p.items.map((i) => html`<li>${i}</li>`)}</ul></section>`)}${emergencyNotice}`;
}
function sources() {
  return html`<h1 class="page-title">Sources and review</h1><section class="card"><p>Newly's pregnancy information is written in plain language from widely published guidance. It is general education, not medical advice. It was last reviewed on ${GUIDE_REVIEWED} by the app's owner. It has not yet been checked by a clinician, and Newly does not claim that it has.</p><ul class="bullets">${SOURCES.map((s) => html`<li><a href="${s.url}" target="_blank" rel="noopener">${s.name}</a></li>`)}</ul><p class="muted small">If you notice anything out of date or wrong, please tell us via WhatsApp (see the footer).</p></section>`;
}

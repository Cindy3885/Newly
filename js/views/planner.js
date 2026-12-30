// Baby Planner: essentials checklist, shopping list, baby names, baby shower planner, birth preparation.
import { html, raw, toast } from "../ui.js";
import { state, actions, forms, rerender, today, saveDoc, removeDoc, saveEvent, col, busy } from "../state.js";
import { formDialog } from "../formdlg.js";
import { money } from "../fmt.js";
import { safetyNote } from "../safety.js";
import { formatDate } from "../lib/pregnancy.js";
import { BABY_CATS, BIRTH_CATS, SHOWER_CATS, BABY_DEFAULTS, BIRTH_DEFAULTS, SHOWER_DEFAULTS, NAMES } from "../content-planner.js";
import { formData } from "../ui.js";

const TABS = [["", "Home"], ["baby", "Essentials"], ["shopping", "Shopping list"], ["names", "Baby names"], ["shower", "Baby shower"], ["birth", "Birth prep"]];
const subnav = (cur) => html`<nav class="subnav" aria-label="Baby Planner sections">${TABS.map(([k, l]) => html`<a class="chip ${k === cur ? "on" : ""}" href="#/planner${k ? "/" + k : ""}">${l}</a>`)}</nav>`;
const PRI = { essential: "Essential", nice: "Nice to have", luxury: "Luxury" };
const num = (v) => (v !== "" && v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const list = (name) => col("items").filter((i) => i.list === name);

export function plannerRoute(parts) {
  const sub = parts[2];
  switch (sub) {
    case undefined: case "": return html`${subnav("")}${home()}`;
    case "baby": return html`${subnav("baby")}${checklist("baby", "Baby essentials", BABY_CATS, true)}`;
    case "shopping": return html`${subnav("shopping")}${shopping()}`;
    case "names": return html`${subnav("names")}${namesView()}`;
    case "shower": return html`${subnav("shower")}${shower()}`;
    case "birth": return html`${subnav("birth")}${birth()}`;
    default: return null;
  }
}

const progress = (l) => { const a = list(l); return { total: a.length, done: a.filter((i) => i.done).length }; };
const bar = (p) => html`<div class="bar" role="img" aria-label="${p.done} of ${p.total} done"><i style="width:${p.total ? Math.round((p.done / p.total) * 100) : 0}%"></i></div>`;

function home() {
  const tile = (href, title, sub) => html`<a class="tile" href="${href}"><strong>${title}</strong><span>${sub}</span></a>`;
  const b = progress("baby"), h = progress("birth");
  const names = col("names").filter((n) => n.fav || n.short).length;
  return html`<h1 class="page-title">Baby Planner</h1><p class="muted">Everything you need to prepare, in one place. Your estimated and actual costs feed straight into <a href="#/budget">My Budget</a>.</p>
    <div class="tile-grid">${tile("#/planner/baby", "Baby essentials", b.total ? `${b.done} of ${b.total} ticked off` : "Start your checklist")}
      ${tile("#/planner/shopping", "Shopping list", "What is still to buy")}
      ${tile("#/planner/names", "Baby names", names ? `${names} saved` : "Browse and shortlist")}
      ${tile("#/planner/shower", "Baby shower", "Guests, tasks and costs")}
      ${tile("#/planner/birth", "Birth preparation", h.total ? `${h.done} of ${h.total} done` : "Hospital bag and more")}</div>
    ${b.total ? html`<section class="card"><h2>Essentials progress</h2>${bar(b)}</section>` : ""}`;
}

// ── Generic checklist (baby, birth, shower) ──
function itemRow(i, withCost) {
  const bits = [];
  if (withCost && i.priority) bits.push(PRI[i.priority] || "");
  if (withCost && i.est != null) bits.push("est. " + money(i.est));
  if (withCost && i.actual != null) bits.push("paid " + money(i.actual));
  return html`<li><input class="check-box" type="checkbox" data-action="pl-toggle" data-id="${i.id}" aria-label="${i.done ? "Mark not done" : "Mark done"}: ${i.name}" ${i.done ? raw("checked") : ""} />
    <div class="grow"><strong class="${i.done ? "done" : ""}">${i.name}</strong>${bits.length ? html`<span class="muted small block">${bits.filter(Boolean).join(" · ")}</span>` : ""}${i.notes ? html`<span class="muted small block">${i.notes}</span>` : ""}</div>
    <button class="btn btn-small" data-action="pl-edit" data-id="${i.id}" aria-label="Edit ${i.name}">Edit</button></li>`;
}
function checklist(l, title, cats, withCost) {
  const items = list(l);
  if (!items.length) return html`<h1 class="page-title">${title}</h1><section class="card"><p>${l === "baby" ? "Start with a checklist of common newborn essentials. You can change, remove or add to anything." : "Start with a common checklist. You can change, remove or add to anything."}</p>
    <button class="btn btn-primary" data-action="pl-seed" data-list="${l}">Add the starter checklist</button> <button class="btn" data-action="pl-add" data-list="${l}">Start my own</button></section>`;
  const extra = [...new Set(items.map((i) => i.category).filter((c) => !cats.includes(c)))];
  const p = progress(l);
  return html`<h1 class="page-title">${title}</h1><section class="card">${bar(p)}<p class="muted small">${p.done} of ${p.total} done</p>
    <button class="btn btn-primary" data-action="pl-add" data-list="${l}">Add an item</button></section>
    ${[...cats, ...extra].map((c) => { const rows = items.filter((i) => i.category === c); if (!rows.length) return ""; return html`<section class="card"><h2>${c}</h2><ul class="list">${rows.map((i) => itemRow(i, withCost))}</ul></section>`; })}
    ${withCost ? safetyNote("budget") : ""}`;
}
const itemFields = (l, cats, withCost) => [
  { name: "name", label: "Item", required: true, maxlength: 120 },
  { name: "category", label: "Category", type: "select", options: cats.map((c) => [c, c]) },
  ...(withCost ? [{ name: "priority", label: "Priority", type: "select", options: Object.entries(PRI) },
    { name: "est", label: "Estimated cost", type: "number", step: "0.01", hint: "optional" }, { name: "actual", label: "Actual cost", type: "number", step: "0.01", hint: "optional" },
    { name: "boughtOn", label: "Date bought", type: "date", hint: "optional" }] : []),
  { name: "notes", label: "Notes", type: "textarea", rows: 2, max: 500 }, { name: "done", label: l === "baby" ? "Got it" : "Done", type: "checkbox" }];
const catsOf = (l) => (l === "baby" ? BABY_CATS : l === "birth" ? BIRTH_CATS : SHOWER_CATS);
function itemDialog(l, it) {
  const withCost = l === "baby"; const editing = Boolean(it);
  const cats = [...new Set([...catsOf(l), ...(it && it.category ? [it.category] : [])])];
  formDialog({ title: editing ? "Edit item" : "Add an item", fields: itemFields(l, cats, withCost), values: it || { category: cats[0], priority: "essential" },
    onSubmit: (d) => { const o = { ...(it || {}), ...d, list: l, custom: it ? it.custom : true }; if (!withCost) { delete o.est; delete o.actual; delete o.priority; } if (o.done && !o.boughtOn && withCost) o.boughtOn = today(); return saveDoc("items", o); },
    onDelete: editing ? () => removeDoc("items", it.id) : null });
}
actions["pl-add"] = (el) => itemDialog(el.dataset.list);
actions["pl-edit"] = (el) => { const it = col("items").find((x) => x.id === el.dataset.id); if (it) itemDialog(it.list, it); };
actions["pl-toggle"] = async (el) => {
  const it = col("items").find((x) => x.id === el.dataset.id); if (!it) return;
  const done = el.checked;
  try { await saveDoc("items", { ...it, done, boughtOn: it.list === "baby" ? (done ? it.boughtOn || today() : it.boughtOn) : it.boughtOn }); rerender(); }
  catch { toast("Could not save. Please try again.", "bad"); el.checked = !done; }
};
actions["pl-seed"] = async (el) => {
  const l = el.dataset.list; const src = l === "baby" ? BABY_DEFAULTS : l === "birth" ? BIRTH_DEFAULTS : SHOWER_DEFAULTS;
  el.disabled = true; el.textContent = "Adding…";
  try { for (const d of src) await saveDoc("items", { ...d, list: l, done: false }); rerender(); }
  catch { toast("Some items could not be added. Please check your connection.", "bad"); rerender(); }
};

// ── Shopping list: the same items, filtered to what is still to buy ──
let shopFilter = "all";
function shopping() {
  const all = list("baby").filter((i) => !i.done);
  if (!list("baby").length) return html`<h1 class="page-title">Shopping list</h1><section class="card"><p>Your shopping list is built from your baby essentials checklist.</p><a class="btn btn-primary" href="#/planner/baby">Set up my checklist</a></section>`;
  const shown = all.filter((i) => shopFilter === "all" || i.priority === shopFilter);
  const cats = [...new Set(shown.map((i) => i.category))];
  const est = shown.reduce((a, i) => a + (num(i.est) || 0), 0);
  return html`<h1 class="page-title">Shopping list</h1>
    <nav class="subnav" aria-label="Filter by priority">${[["all", "Everything"], ...Object.entries(PRI)].map(([k, l]) => html`<button class="chip ${k === shopFilter ? "on" : ""}" data-action="shop-filter" data-f="${k}">${l}</button>`)}</nav>
    <section class="card"><div class="stat-row"><div class="stat"><b>${shown.length}</b><span>still to buy</span></div><div class="stat"><b>${money(est)}</b><span>estimated cost</span></div></div>
      <p class="muted small">Tick an item when you have bought it. Add its actual cost with Edit.</p></section>
    ${shown.length ? cats.map((c) => html`<section class="card"><h2>${c}</h2><ul class="list">${shown.filter((i) => i.category === c).map((i) => itemRow(i, true))}</ul></section>`) : html`<section class="card"><p>Nothing left to buy in this view. Well done!</p></section>`}`;
}
actions["shop-filter"] = (el) => { shopFilter = el.dataset.f; rerender(); };

// ── Baby names ──
const nm = { tab: "browse", g: "all", q: "" };
const nameDoc = (n) => col("names").find((x) => x.name.toLowerCase() === n.toLowerCase());
const GL = { g: "Girl", b: "Boy", n: "Gender-neutral" };
function nameRow(n) {
  const d = nameDoc(n.name) || {};
  return html`<li><div class="grow"><strong>${n.name}</strong><span class="muted small block">${GL[n.g] || "Your own"}${d.notes ? " · " + d.notes : ""}</span></div>
    <button class="btn btn-small ${d.fav ? "on" : ""}" data-action="nm-toggle" data-k="fav" data-name="${n.name}" data-g="${n.g}" aria-pressed="${d.fav ? "true" : "false"}" aria-label="Favourite ${n.name}">${d.fav ? "♥ Favourite" : "♡ Favourite"}</button>
    <button class="btn btn-small ${d.short ? "on" : ""}" data-action="nm-toggle" data-k="short" data-name="${n.name}" data-g="${n.g}" aria-pressed="${d.short ? "true" : "false"}" aria-label="Shortlist ${n.name}">${d.short ? "✓ Shortlist" : "Shortlist"}</button>
    <button class="btn btn-small" data-action="nm-note" data-name="${n.name}" data-g="${n.g}" aria-label="Add a note for ${n.name}">Note</button></li>`;
}
function namePool() {
  const customs = col("names").filter((d) => d.custom).map((d) => ({ name: d.name, g: d.g || "c" }));
  const all = [...NAMES, ...customs.filter((c) => !NAMES.some((n) => n.name.toLowerCase() === c.name.toLowerCase()))];
  const marked = (k) => col("names").filter((d) => d[k]).map((d) => ({ name: d.name, g: d.g || "c" }));
  const base = nm.tab === "fav" ? marked("fav") : nm.tab === "short" ? marked("short") : all;
  const q = nm.q.trim().toLowerCase();
  return base.filter((n) => (nm.g === "all" || n.g === nm.g) && (!q || n.name.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
}
function namesList() {
  const rows = namePool();
  if (!rows.length) return html`<p class="muted">${nm.tab === "browse" ? "No names match." : "Nothing here yet. Tap Favourite or Shortlist on a name you like."}</p>`;
  return html`<ul class="list">${rows.map(nameRow)}</ul>`;
}
function namesView() {
  return html`<h1 class="page-title">Baby names</h1>
    <nav class="subnav" aria-label="Names view">${[["browse", "Browse"], ["fav", "Favourites"], ["short", "Shortlist"]].map(([k, l]) => html`<button class="chip ${nm.tab === k ? "on" : ""}" data-action="nm-tab" data-t="${k}">${l}${k !== "browse" ? " (" + col("names").filter((d) => d[k]).length + ")" : ""}</button>`)}</nav>
    <section class="card"><label for="nmq">Search</label><input id="nmq" type="search" data-action="nm-search" value="${nm.q}" placeholder="Start typing a name" autocomplete="off" />
      <div class="chips">${[["all", "All"], ["g", "Girl"], ["b", "Boy"], ["n", "Neutral"]].map(([k, l]) => html`<button class="chip ${nm.g === k ? "on" : ""}" data-action="nm-gender" data-g="${k}">${l}</button>`)}</div>
      <p class="muted small">A starter list of names popular in South Africa. We do not list meanings, as they are often disputed. Add any name of your own.</p>
      <button class="btn btn-small" data-action="nm-add">Add my own name</button></section>
    <section class="card" id="nm-list">${namesList()}</section>`;
}
const refreshNames = () => { const el = document.getElementById("nm-list"); if (el) el.innerHTML = namesList().toString(); else rerender(); };
actions["nm-tab"] = (el) => { nm.tab = el.dataset.t; rerender(); };
actions["nm-gender"] = (el) => { nm.g = el.dataset.g; rerender(); };
actions["nm-search"] = (el) => { nm.q = el.value; refreshNames(); };
async function saveName(name, g, patch) {
  const cur = nameDoc(name) || { name, g, id: "n_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_") };
  const next = { ...cur, ...patch };
  if (!next.fav && !next.short && !next.custom && !next.notes) { if (nameDoc(name)) await removeDoc("names", cur.id); } else await saveDoc("names", next);
}
actions["nm-toggle"] = async (el) => { const d = nameDoc(el.dataset.name) || {}; try { await saveName(el.dataset.name, el.dataset.g, { [el.dataset.k]: !d[el.dataset.k] }); rerender(); } catch { toast("Could not save. Please try again.", "bad"); } };
actions["nm-note"] = (el) => { const name = el.dataset.name, g = el.dataset.g, d = nameDoc(name) || {};
  formDialog({ title: name, fields: [{ name: "notes", label: "Your note", type: "textarea", rows: 3, max: 300 }], values: d, onSubmit: (v) => saveName(name, g, { notes: v.notes }) }); };
actions["nm-add"] = () => formDialog({ title: "Add a name", fields: [{ name: "name", label: "Name", required: true, maxlength: 40 }, { name: "g", label: "Type", type: "select", options: [["g", "Girl"], ["b", "Boy"], ["n", "Gender-neutral"]] }],
  onSubmit: (v) => saveName(v.name, v.g, { name: v.name, g: v.g, custom: true, fav: true }) });

// ── Baby shower ──
const planDoc = () => list("shower-plan")[0] || {};
const guestStatus = [["invited", "Invited"], ["yes", "Coming"], ["maybe", "Maybe"], ["no", "Cannot come"]];
function shower() {
  const p = planDoc(); const guests = list("guest"); const gifts = list("gift");
  const costs = col("budget").filter((b) => b.shower);
  const est = costs.reduce((a, c) => a + (num(c.est) || 0), 0), act = costs.reduce((a, c) => a + (num(c.actual) || 0), 0);
  const cnt = (s) => guests.filter((g) => g.status === s).length;
  return html`<h1 class="page-title">Baby shower</h1>
    <section class="card"><h2>Details</h2>${p.date ? html`<p><strong>${formatDate(p.date)}</strong>${p.time ? " at " + p.time : ""}${p.location ? html`<br>${p.location}` : ""}</p>${p.notes ? html`<p>${p.notes}</p>` : ""}` : html`<p class="muted">Add a date and place and we will put it in your calendar.</p>`}
      <button class="btn" data-action="sh-details">${p.date ? "Edit details" : "Add details"}</button></section>
    <section class="card"><h2>Checklist</h2>${list("shower").length ? html`<ul class="list">${list("shower").map((i) => itemRow(i, false))}</ul>` : html`<p class="muted">No tasks yet.</p>`}
      <div class="row wrap">${list("shower").length ? "" : html`<button class="btn btn-primary" data-action="pl-seed" data-list="shower">Add the starter checklist</button>`}<button class="btn" data-action="pl-add" data-list="shower">Add a task</button></div></section>
    <section class="card"><h2>Guests</h2>${guests.length ? html`<p class="muted small">${guests.length} guests · ${cnt("yes")} coming · ${cnt("maybe")} maybe · ${cnt("no")} cannot come</p><ul class="list">${guests.map((g) => html`<li><div class="grow"><strong>${g.name}</strong><span class="muted small block">${guestStatus.find(([k]) => k === g.status)?.[1] || "Invited"}${g.notes ? " · " + g.notes : ""}</span></div><button class="btn btn-small" data-action="gu-edit" data-id="${g.id}" aria-label="Edit ${g.name}">Edit</button></li>`)}</ul>` : html`<p class="muted">No guests yet.</p>`}
      <button class="btn" data-action="gu-add">Add a guest</button></section>
    <section class="card"><h2>Gift ideas</h2>${gifts.length ? html`<ul class="list">${gifts.map((g) => html`<li><div class="grow"><strong>${g.name}</strong>${g.notes ? html`<span class="muted small block">${g.notes}</span>` : ""}</div><button class="btn btn-small" data-action="gf-edit" data-id="${g.id}" aria-label="Edit ${g.name}">Edit</button></li>`)}</ul>` : html`<p class="muted">Keep ideas for the gift list or for thank-you notes.</p>`}
      <button class="btn" data-action="gf-add">Add an idea</button></section>
    <section class="card"><h2>Shower budget</h2>${p.budget != null ? html`<div class="stat-row"><div class="stat"><b>${money(p.budget)}</b><span>set aside</span></div><div class="stat"><b>${money(act)}</b><span>spent</span></div><div class="stat ${act > p.budget ? "warn" : "good"}"><b>${money(p.budget - act)}</b><span>${act > p.budget ? "over budget" : "left"}</span></div></div>` : ""}
      ${costs.length ? html`<ul class="list">${costs.map((c) => html`<li><div class="grow"><strong>${c.name}</strong><span class="muted small block">${c.est != null ? "est. " + money(c.est) : ""}${c.actual != null ? " · paid " + money(c.actual) : ""}</span></div><button class="btn btn-small" data-action="sh-cost-edit" data-id="${c.id}" aria-label="Edit ${c.name}">Edit</button></li>`)}</ul><p class="muted small">Estimated total ${money(est)}. These costs count towards <a href="#/budget">My Budget</a>.</p>` : html`<p class="muted">Costs you add here count towards My Budget.</p>`}
      <button class="btn" data-action="sh-cost-add">Add a cost</button></section>
    ${safetyNote("budget")}`;
}
actions["sh-details"] = () => { const p = planDoc();
  formDialog({ title: "Baby shower details", fields: [{ name: "date", label: "Date", type: "date" }, { name: "time", label: "Time", type: "time", hint: "optional" }, { name: "location", label: "Location", maxlength: 150 }, { name: "budget", label: "Shower budget", type: "number", step: "0.01", hint: "optional" }, { name: "notes", label: "Notes", type: "textarea", rows: 3, max: 1000 }], values: p,
    onSubmit: async (d) => { await saveDoc("items", { ...p, ...d, list: "shower-plan" });
      if (d.date) await saveEvent({ ...(state.events.find((e) => e.id === "shower-event") || {}), id: "shower-event", title: "Baby shower", date: d.date, time: d.time || "", category: "shower", reminder: "1440", notes: d.location || "", done: false }); } }); };
const simple = (l, label, extra = []) => (it) => formDialog({ title: it ? "Edit " + label : "Add " + label, fields: [{ name: "name", label: "Name", required: true, maxlength: 120 }, ...extra, { name: "notes", label: "Notes", type: "textarea", rows: 2, max: 500 }], values: it || {}, onSubmit: (d) => saveDoc("items", { ...(it || {}), ...d, list: l }), onDelete: it ? () => removeDoc("items", it.id) : null });
const guestDlg = simple("guest", "guest", [{ name: "status", label: "Status", type: "select", options: guestStatus }]);
const giftDlg = simple("gift", "gift idea");
const byId = (el) => col("items").find((x) => x.id === el.dataset.id);
actions["gu-add"] = () => guestDlg(null); actions["gu-edit"] = (el) => guestDlg(byId(el));
actions["gf-add"] = () => giftDlg(null); actions["gf-edit"] = (el) => giftDlg(byId(el));
const costDlg = (c) => formDialog({ title: c ? "Edit cost" : "Add a shower cost", fields: [{ name: "name", label: "What is it for", required: true, maxlength: 120 }, { name: "est", label: "Estimated cost", type: "number", step: "0.01" }, { name: "actual", label: "Actual cost", type: "number", step: "0.01", hint: "optional" }, { name: "date", label: "Date paid", type: "date", hint: "optional" }], values: c || {},
  onSubmit: (d) => saveDoc("budget", { ...(c || {}), ...d, kind: "once", category: "Baby shower", priority: "nice", shower: true }), onDelete: c ? () => removeDoc("budget", c.id) : null });
actions["sh-cost-add"] = () => costDlg(null); actions["sh-cost-edit"] = (el) => costDlg(col("budget").find((x) => x.id === el.dataset.id));

// ── Birth preparation ──
function birth() {
  const note = list("birth-notes")[0] || {};
  return html`${checklist("birth", "Birth preparation", BIRTH_CATS, false)}
    <section class="card"><h2>Birth plan notes</h2><p class="muted small">Your wishes and questions for your provider. Plans may need to change for medical reasons, and that is okay.</p>
      <form data-form="birth-notes" novalidate><label for="bn" class="sr-only">Birth plan notes</label><textarea id="bn" name="text" rows="6" maxlength="4000">${note.text || ""}</textarea><p class="form-error" data-error role="alert"></p><button class="btn btn-primary" type="submit">Save notes</button></form></section>
    ${safetyNote("labour")}`;
}
forms["birth-notes"] = (form) => busy(form, async () => { const cur = list("birth-notes")[0] || {}; await saveDoc("items", { ...cur, list: "birth-notes", text: formData(form).text || "" }); toast("Notes saved"); });

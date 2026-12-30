// My Budget: one financial picture from the Baby Planner, one-off costs and monthly baby costs.
import { html, raw, toast } from "../ui.js";
import { state, actions, rerender, today, saveDoc, removeDoc, saveProfile, col } from "../state.js";
import { formDialog } from "../formdlg.js";
import { money, csv, download } from "../fmt.js";
import { safetyNote } from "../safety.js";
import { financeRows, totals, scenarios, sortedMonths, ONCE_CATS, MONTHLY_CATS } from "../lib/budget.js";

const PRI = [["essential", "Essential"], ["nice", "Nice to have"], ["luxury", "Luxury"]];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthLabel = (k) => { const [y, m] = k.split("-"); return `${MONTHS[+m - 1]} ${y}`; };
const thisMonth = () => today().slice(0, 7);

export function budgetView() {
  const rows = financeRows(col("budget"), col("items")); const limit = state.profile?.budgetLimit;
  const t = totals(rows, thisMonth(), limit); const sc = scenarios(rows);
  const once = rows.filter((r) => r.kind !== "monthly"); const monthly = rows.filter((r) => r.kind === "monthly");
  const max = Math.max(1, ...Object.values(t.byCategory).map((c) => Math.max(c.est, c.actual)));
  const bars = (map, mx) => Object.entries(map).filter(([, c]) => c.est || c.actual).map(([k, c]) => html`<div class="barrow"><span>${k}</span><div class="bar" role="img" aria-label="${k}: estimated ${money(c.est)}, actual ${money(c.actual)}"><i style="width:${Math.round((Math.max(c.est, c.actual) / mx) * 100)}%"></i></div><span>${money(c.actual || c.est)}</span></div><p class="muted small bar-sub">Estimated ${money(c.est)} · actual ${money(c.actual)}</p>`);
  const mmax = Math.max(1, ...Object.values(t.monthlyByCategory).map((c) => Math.max(c.est, c.actual)));
  const months = sortedMonths(t.spending);
  return html`<h1 class="page-title">My Budget</h1>
    <section class="card"><h2>Overview</h2><div class="stat-row">
      <div class="stat"><b>${money(t.estimated)}</b><span>estimated (one-off)</span></div><div class="stat"><b>${money(t.actual)}</b><span>actually spent</span></div>
      <div class="stat ${t.overUnder > 0 ? "warn" : "good"}"><b>${money(Math.abs(t.overUnder))}</b><span>${t.overUnder > 0 ? "over your estimates" : "under (or on) your estimates"}</span></div>
      ${t.limitSet ? html`<div class="stat ${t.remaining < 0 ? "warn" : "good"}"><b>${money(Math.abs(t.remaining))}</b><span>${t.remaining < 0 ? "over your overall budget" : "left of " + money(limit)}</span></div>` : ""}</div>
      <div class="row wrap"><button class="btn btn-primary" data-action="bd-add">Add a cost</button><button class="btn" data-action="bd-limit">${t.limitSet ? "Change overall budget" : "Set an overall budget"}</button><button class="btn" data-action="bd-csv">Download CSV</button></div></section>
    <section class="card"><h2>Pregnancy, birth and baby costs</h2>${once.length ? html`<ul class="list">${once.map((r) => row(r))}</ul>` : html`<p class="muted">Nothing yet. Add a cost, or add estimated costs to your <a href="#/planner/baby">baby essentials</a> and they will appear here.</p>`}</section>
    ${Object.keys(t.byCategory).length ? html`<section class="card"><h2>By category</h2>${bars(t.byCategory, max)}</section>` : ""}
    <section class="card"><h2>Monthly baby budget</h2><p class="muted small">Regular costs after baby arrives. Showing ${monthLabel(thisMonth())}.</p>
      <div class="stat-row"><div class="stat"><b>${money(t.monthlyEst)}</b><span>planned per month</span></div><div class="stat"><b>${money(t.monthlyActualNow)}</b><span>spent this month</span></div><div class="stat ${t.monthlyDiff > 0 ? "warn" : "good"}"><b>${money(Math.abs(t.monthlyDiff))}</b><span>${t.monthlyDiff > 0 ? "over the plan" : "under (or on) the plan"}</span></div></div>
      ${monthly.length ? html`<ul class="list">${monthly.map((r) => html`<li><div class="grow"><strong>${r.name}</strong><span class="muted small block">${r.category} · plan ${money(r.est)} · this month ${money(r.actuals?.[thisMonth()] || 0)}</span></div><button class="btn btn-small" data-action="bd-edit" data-id="${r.id}" aria-label="Edit ${r.name}">Edit</button></li>`)}</ul>${bars(t.monthlyByCategory, mmax)}` : html`<p class="muted">No monthly costs yet.</p>`}
      <button class="btn" data-action="bd-add-monthly">Add a monthly cost</button></section>
    ${months.length ? html`<section class="card"><h2>Spending by month</h2><ul class="list">${months.map((m) => html`<li><div class="grow"><strong>${monthLabel(m)}</strong></div><strong>${money(t.spending[m])}</strong></li>`)}</ul>${t.spending.undated ? html`<p class="muted small">${money(t.spending.undated)} has no date and is not in a month.</p>` : ""}</section>` : ""}
    <section class="card"><h2>Budget scenarios</h2><p class="muted small">Worked out from your own estimates and the priority you gave each item. Costs without an estimate are not counted.</p>
      <div class="stat-row">${sc.map((s) => html`<div class="stat"><b>${money(s.total)}</b><span>${s.label}</span></div>`)}</div></section>
    <section class="card"><h2>Getting financially ready</h2><ul class="bullets"><li>Cover the essentials first, then add the nice-to-haves if there is room.</li><li>Ask friends and family about second-hand items such as clothes, a cot or a bath. Check car seats and cots are safe, undamaged and complete.</li><li>Ask your clinic or hospital what the birth is likely to cost, and what your medical aid, if you have one, covers.</li><li>Nappies, formula (if used) and clothes add up every month. Track a few months to see your real figure.</li><li>Keep a small buffer for things you did not expect.</li><li>Find out about your leave and any benefits you may be entitled to, such as UIF maternity benefits.</li></ul></section>
    ${safetyNote("budget")}`;
}
function row(r) {
  const p = r.source === "planner";
  return html`<li><div class="grow"><strong>${r.name}</strong><span class="muted small block">${r.category}${r.est != null ? " · est. " + money(r.est) : ""}${r.actual != null && r.actual !== "" ? " · paid " + money(r.actual) : ""}${p ? " · from Baby Planner" : ""}</span></div>
    ${p ? html`<a class="btn btn-small" href="#/planner/baby">Open</a>` : html`<button class="btn btn-small" data-action="bd-edit" data-id="${r.id}" aria-label="Edit ${r.name}">Edit</button>`}</li>`;
}
const onceFields = [{ name: "name", label: "What is it for", required: true, maxlength: 120 }, { name: "category", label: "Category", type: "select", options: ONCE_CATS.map((c) => [c, c]) }, { name: "priority", label: "Priority", type: "select", options: PRI },
  { name: "est", label: "Estimated cost", type: "number", step: "0.01" }, { name: "actual", label: "Actual cost", type: "number", step: "0.01", hint: "optional" }, { name: "date", label: "Date paid", type: "date", hint: "optional" }, { name: "notes", label: "Notes", type: "textarea", rows: 2, max: 500 }];
const monthlyFields = [{ name: "name", label: "What is it for", required: true, maxlength: 120 }, { name: "category", label: "Category", type: "select", options: MONTHLY_CATS.map((c) => [c, c]) }, { name: "est", label: "Planned per month", type: "number", step: "0.01" },
  { name: "month", label: "Month to record", type: "month" }, { name: "monthActual", label: "Spent in that month", type: "number", step: "0.01", hint: "optional" }];
actions["bd-add"] = () => formDialog({ title: "Add a cost", fields: onceFields, values: { category: ONCE_CATS[0], priority: "essential" }, onSubmit: (d) => saveDoc("budget", { ...d, kind: "once" }) });
actions["bd-add-monthly"] = () => formDialog({ title: "Add a monthly cost", fields: monthlyFields, values: { category: MONTHLY_CATS[0], month: thisMonth() }, onSubmit: (d) => saveMonthly(null, d) });
function saveMonthly(cur, d) {
  const { month, monthActual, ...rest } = d; const actuals = { ...(cur?.actuals || {}) };
  if (month && monthActual !== null) actuals[month] = monthActual; else if (month && cur) delete actuals[month];
  return saveDoc("budget", { ...(cur || {}), ...rest, kind: "monthly", actuals });
}
actions["bd-edit"] = (el) => {
  const r = col("budget").find((x) => x.id === el.dataset.id); if (!r) return;
  if (r.kind === "monthly") formDialog({ title: "Edit monthly cost", fields: monthlyFields, values: { ...r, month: thisMonth(), monthActual: r.actuals?.[thisMonth()] ?? "" }, onSubmit: (d) => saveMonthly(r, d), onDelete: () => removeDoc("budget", r.id) });
  else formDialog({ title: "Edit cost", fields: onceFields, values: r, onSubmit: (d) => saveDoc("budget", { ...r, ...d, kind: "once" }), onDelete: () => removeDoc("budget", r.id) });
};
actions["bd-limit"] = () => formDialog({ title: "Overall budget", intro: "How much you plan to spend in total on pregnancy, birth and baby preparation. Leave empty to remove it.", fields: [{ name: "limit", label: "Overall budget", type: "number", step: "0.01" }], values: { limit: state.profile?.budgetLimit ?? "" }, onSubmit: (d) => saveProfile({ budgetLimit: d.limit }) });
actions["bd-csv"] = () => {
  const rows = financeRows(col("budget"), col("items")).map((r) => ({ type: r.kind === "monthly" ? "Monthly" : "One-off", category: r.category, item: r.name, priority: r.priority || "", estimated: r.est ?? "", actual: r.kind === "monthly" ? (r.actuals?.[thisMonth()] ?? "") : (r.actual ?? ""), date: r.date || "" }));
  download("newly-budget.csv", new Blob([csv(rows, ["type", "category", "item", "priority", "estimated", "actual", "date"])], { type: "text/csv" })); toast("Budget downloaded");
};

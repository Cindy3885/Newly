// The one financial engine: baby planner purchases, one-off pregnancy and birth costs, and monthly baby costs.
// Plain arithmetic, no estimates, no AI.
export const ONCE_CATS = ["Medical and healthcare", "Pregnancy-related purchases", "Clothing", "Nursery preparation", "Baby essentials", "Hospital and birth costs", "Transport", "Baby shower", "Other"];
export const MONTHLY_CATS = ["Nappies", "Formula and feeding supplies", "Clothing", "Hygiene products", "Healthcare", "Childcare", "Transport", "Other household expenses"];

const n = (v) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : 0);
const has = (v) => v !== "" && v !== null && v !== undefined && Number.isFinite(Number(v));
export const monthKey = (iso) => (iso ? String(iso).slice(0, 7) : "undated");

/** Merge budget rows with Baby Planner purchases so every cost lives in one calculation. */
export function financeRows(budget = [], items = []) {
  const rows = budget.map((r) => ({ ...r, kind: r.kind || "once", source: "budget" }));
  for (const it of items) if (it.list === "baby" && (has(it.est) || has(it.actual))) rows.push({ id: it.id, kind: "once", category: "Baby essentials", name: it.name, est: it.est, actual: it.done || has(it.actual) ? it.actual : null, priority: it.priority || "essential", source: "planner", date: it.boughtOn || null });
  return rows;
}

export function totals(rows, thisMonth, limit) {
  const once = rows.filter((r) => r.kind !== "monthly"), monthly = rows.filter((r) => r.kind === "monthly");
  const estimated = once.reduce((a, r) => a + n(r.est), 0);
  const actual = once.reduce((a, r) => a + n(r.actual), 0);
  const overUnder = once.filter((r) => has(r.actual)).reduce((a, r) => a + (n(r.actual) - n(r.est)), 0);
  const byCategory = {};
  for (const r of once) { const c = (byCategory[r.category || "Other"] ||= { est: 0, actual: 0 }); c.est += n(r.est); c.actual += n(r.actual); }
  const monthlyEst = monthly.reduce((a, r) => a + n(r.est), 0);
  const monthlyActualNow = monthly.reduce((a, r) => a + n(r.actuals?.[thisMonth]), 0);
  const monthlyByCategory = {};
  for (const r of monthly) { const c = (monthlyByCategory[r.category || "Other household expenses"] ||= { est: 0, actual: 0 }); c.est += n(r.est); c.actual += n(r.actuals?.[thisMonth]); }
  const spending = {};
  for (const r of once) if (has(r.actual)) spending[monthKey(r.date)] = (spending[monthKey(r.date)] || 0) + n(r.actual);
  for (const r of monthly) for (const [m, v] of Object.entries(r.actuals || {})) spending[m] = (spending[m] || 0) + n(v);
  const limitSet = has(limit) && Number(limit) > 0;
  return { estimated, actual, overUnder, remaining: limitSet ? Number(limit) - actual : null, byCategory, monthlyEst, monthlyActualNow, monthlyDiff: monthlyActualNow - monthlyEst, monthlyByCategory, spending, limitSet };
}

/** Three planning scenarios built from your own estimates and the priority you gave each item. */
export function scenarios(rows) {
  const once = rows.filter((r) => r.kind !== "monthly" && has(r.est));
  const sum = (f) => once.filter(f).reduce((a, r) => a + n(r.est), 0);
  const essential = sum((r) => (r.priority || "essential") === "essential");
  const moderate = sum((r) => ["essential", "nice"].includes(r.priority || "essential"));
  const expanded = sum(() => true);
  return [{ id: "essential", label: "Essential purchases only", total: essential }, { id: "moderate", label: "Moderate preparation budget", total: moderate }, { id: "expanded", label: "Expanded preparation budget", total: expanded }];
}

export function sortedMonths(spending) { return Object.keys(spending).filter((k) => k !== "undated").sort().reverse(); }

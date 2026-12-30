// Baby log maths. Times are local "YYYY-MM-DDTHH:MM" strings, treated as wall-clock time (no time zone shifts).
import { addDays, toDayNumber, fromDayNumber } from "./pregnancy.js";

export const pad = (n) => String(n).padStart(2, "0");
export const nowLocal = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const valid = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s);
export const toMin = (s) => { if (!valid(s)) return NaN; const [d, t] = s.split("T"); const [y, m, dd] = d.split("-").map(Number); const [h, mi] = t.split(":").map(Number); return Date.UTC(y, m - 1, dd, h, mi) / 60000; };
export const dayOf = (s) => String(s).slice(0, 10);
const dayStart = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 60000;

export function fmtDur(min) { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`; }

export function validateSleep(start, end) {
  if (!valid(start) || !valid(end)) return "Please enter a start and an end time.";
  const d = toMin(end) - toMin(start);
  if (d <= 0) return "The end must be after the start.";
  if (d > 24 * 60) return "A sleep cannot be longer than 24 hours.";
  return "";
}

/** Minutes of a sleep entry that fall inside one calendar day (handles sleeps that cross midnight). */
export function sleepMinutesOn(e, iso) {
  const s = toMin(e.start), f = toMin(e.end); if (!Number.isFinite(s) || !Number.isFinite(f) || f <= s) return 0;
  const a = dayStart(iso), b = a + 1440; return Math.max(0, Math.min(f, b) - Math.max(s, a));
}

/** Entries to show for a day, newest first. Sleeps appear on every day they overlap. */
export function entriesOn(entries, iso) {
  return entries.filter((e) => (e.type === "sleep" ? sleepMinutesOn(e, iso) > 0 : dayOf(e.start) === iso)).sort((a, b) => (b.start < a.start ? -1 : b.start > a.start ? 1 : 0));
}

export function summarise(entries, iso) {
  const day = entriesOn(entries, iso); const r = { feeds: 0, bottleMl: 0, breastMin: 0, sleepMin: 0, sleeps: 0, longestSleepMin: 0, wet: 0, dirty: 0, nappies: 0, notes: 0 };
  for (const e of day) {
    if (e.type === "feed") { r.feeds++; if (e.method === "bottle") r.bottleMl += Number(e.amount) || 0; if (e.method === "breast") r.breastMin += Number(e.minutes) || 0; }
    else if (e.type === "sleep") { const m = sleepMinutesOn(e, iso); r.sleepMin += m; r.sleeps++; r.longestSleepMin = Math.max(r.longestSleepMin, m); }
    else if (e.type === "nappy") { r.nappies++; if (e.kind === "wet" || e.kind === "both") r.wet++; if (e.kind === "dirty" || e.kind === "both") r.dirty++; }
    else if (e.type === "note") r.notes++;
  }
  return r;
}
export const lastDays = (entries, iso, n = 7) => Array.from({ length: n }, (_, i) => { const d = addDays(iso, -i); return { day: d, ...summarise(entries, d) }; });

export function addMonths(iso, n) {
  const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1, d = +iso.slice(8, 10);
  const t = y * 12 + m + n; const ny = Math.floor(t / 12), nm = t % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d, last))}`;
}
/** Typical clinic dates for each routine visit, counted from the date of birth. Estimates only. */
export function vaccineDates(dob, schedule) {
  return schedule.map((s) => ({ ...s, date: s.months != null ? addMonths(dob, s.months) : addDays(dob, s.days || 0) }));
}

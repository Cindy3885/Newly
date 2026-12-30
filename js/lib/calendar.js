// Shared calendar engine: one list of events used by every part of Newly.
import { addDays, diffDays, toDayNumber, fromDayNumber } from "./pregnancy.js";

export const CATEGORIES = [
  { id: "appointment", label: "Healthcare appointment", color: "#7F9B7B" },
  { id: "pregnancy", label: "Pregnancy date", color: "#D87582" },
  { id: "preparation", label: "Birth preparation", color: "#93AD90" },
  { id: "shower", label: "Baby shower", color: "#C08AA6" },
  { id: "vaccination", label: "Vaccination", color: "#6F9BB5" },
  { id: "milestone", label: "Baby milestone", color: "#D9A06B" },
  { id: "reminder", label: "Personal reminder", color: "#7D7490" },
  { id: "other", label: "Other", color: "#7D7490" },
];
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

export const REMINDER_OPTIONS = [
  { value: "none", label: "No reminder", minutes: null },
  { value: "0", label: "At the time", minutes: 0 },
  { value: "60", label: "1 hour before", minutes: 60 },
  { value: "1440", label: "1 day before", minutes: 1440 },
  { value: "2880", label: "2 days before", minutes: 2880 },
];

export function validateEvent(ev) {
  const errors = {};
  if (!ev.title || !ev.title.trim()) errors.title = "Please give the event a title.";
  else if (ev.title.length > 120) errors.title = "Please keep the title under 120 characters.";
  if (!Number.isFinite(toDayNumber(ev.date))) errors.date = "Please choose a valid date.";
  if (ev.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(ev.time)) errors.time = "Please enter a valid time.";
  if (ev.notes && ev.notes.length > 2000) errors.notes = "Notes are limited to 2000 characters.";
  return errors;
}

export function sortEvents(events) {
  return [...events].sort((a, b) => (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00")));
}

export function upcoming(events, todayIso, limit = 5) {
  return sortEvents(events).filter((e) => !e.done && e.date >= todayIso).slice(0, limit);
}

/** Past events that were never ticked off. */
export function needsAttention(events, todayIso) {
  return sortEvents(events).filter((e) => !e.done && e.date < todayIso && diffDays(e.date, todayIso) <= 30);
}

export function eventsOn(events, iso) {
  return sortEvents(events).filter((e) => e.date === iso);
}

/** Weeks of a month laid out Monday-first. Each cell is an ISO date or null. */
export function monthGrid(year, month /* 1-12 */) {
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const firstN = toDayNumber(first);
  const dow = (new Date(firstN * 86400000).getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < dow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(fromDayNumber(firstN + d - 1));
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * Events whose reminder time has arrived. `now` is a Date. Events with no time
 * remind relative to 09:00 that day. Reminders stop 2 days after the event.
 */
export function dueReminders(events, now, alreadyShown = new Set()) {
  const out = [];
  for (const e of events) {
    if (e.done || !e.reminder || e.reminder === "none") continue;
    const minutes = Number(e.reminder);
    if (!Number.isFinite(minutes)) continue;
    const [y, m, d] = e.date.split("-").map(Number);
    const [hh, mm] = (e.time || "09:00").split(":").map(Number);
    const eventAt = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
    const remindAt = eventAt - minutes * 60000;
    const key = `${e.id}|${e.date}|${e.time || ""}|${e.reminder}`;
    if (now.getTime() >= remindAt && now.getTime() <= eventAt + 2 * 86400000 && !alreadyShown.has(key)) {
      out.push({ event: e, key });
    }
  }
  return out;
}

export function newEventId() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** Automatic, read-only dates shown on the calendar for a pregnancy. */
export function autoPregnancyEvents(keyDates) {
  return keyDates.map((k) => ({
    id: "auto-" + k.key, title: k.title, date: k.date, category: "pregnancy", auto: true,
    notes: "Worked out from your dates. Estimates only.",
  }));
}

export { addDays };

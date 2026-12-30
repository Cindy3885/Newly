// Pure date maths for Newly. No DOM, no network. All dates are ISO "YYYY-MM-DD" strings
// and are calculated in UTC day-numbers so daylight-saving never shifts a result.

const DAY = 86400000;

export function toDayNumber(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  // reject things like 2026-02-31
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return NaN;
  return t / DAY;
}

export function fromDayNumber(n) {
  const d = new Date(n * DAY);
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

export function addDays(iso, n) {
  return fromDayNumber(toDayNumber(iso) + n);
}

export function diffDays(fromIso, toIso) {
  return toDayNumber(toIso) - toDayNumber(fromIso);
}

export function todayISO(now = new Date()) {
  const p = (x) => String(x).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export const PREGNANCY_DAYS = 280; // 40 weeks, Naegele's rule (cycle of 28 days)

export function eddFromLmp(lmp) {
  return addDays(lmp, PREGNANCY_DAYS);
}
export function lmpFromEdd(edd) {
  return addDays(edd, -PREGNANCY_DAYS);
}

export function trimesterOf(weeks) {
  if (weeks < 14) return 1;
  if (weeks < 28) return 2;
  return 3;
}

/** Gestational age on a given day, derived from the LMP-equivalent date. */
export function gestation(lmp, today) {
  const totalDays = diffDays(lmp, today);
  const edd = eddFromLmp(lmp);
  const weeks = Math.floor(totalDays / 7);
  const days = ((totalDays % 7) + 7) % 7;
  return {
    totalDays,
    weeks,
    days,
    trimester: trimesterOf(weeks),
    progress: Math.min(1, Math.max(0, totalDays / PREGNANCY_DAYS)),
    edd,
    daysToGo: diffDays(today, edd),
    pastDue: totalDays > PREGNANCY_DAYS,
    notStarted: totalDays < 0,
  };
}

/** Returns an error message string or null. */
export function validateLmp(lmp, today) {
  if (!Number.isFinite(toDayNumber(lmp))) return "Please enter a valid date.";
  const d = diffDays(lmp, today);
  if (d < 0) return "That date is in the future. Please enter the first day of your last period.";
  if (d > PREGNANCY_DAYS + 28) return "That date is more than 44 weeks ago. Please check it, or use your due date instead.";
  return null;
}

export function validateEdd(edd, today) {
  if (!Number.isFinite(toDayNumber(edd))) return "Please enter a valid date.";
  const d = diffDays(today, edd);
  if (d > PREGNANCY_DAYS) return "That due date is more than 40 weeks away. Please check it.";
  if (d < -28) return "That due date is more than 4 weeks ago. If your baby has arrived, choose \"My baby has arrived\" instead.";
  return null;
}

export function validateBirthDate(birth, today) {
  if (!Number.isFinite(toDayNumber(birth))) return "Please enter a valid date.";
  const d = diffDays(birth, today);
  if (d < 0) return "The birth date cannot be in the future.";
  if (d > 365 * 3) return "Newly currently supports babies up to about 3 years old. Please check the date.";
  return null;
}

/** Key dates worked out from the LMP. Estimates only. */
export function keyDates(lmp) {
  const at = (w) => addDays(lmp, w * 7);
  return [
    { key: "t2", week: 14, title: "Second trimester begins", date: at(14) },
    { key: "t3", week: 28, title: "Third trimester begins", date: at(28) },
    { key: "w37", week: 37, title: "37 weeks: early term begins", date: at(37) },
    { key: "edd", week: 40, title: "Estimated due date", date: at(40) },
  ];
}

export function babyAge(birth, today) {
  const days = diffDays(birth, today);
  const [by, bm, bd] = birth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let months = (ty - by) * 12 + (tm - bm);
  if (td < bd) months -= 1;
  return { days, weeks: Math.floor(days / 7), remDays: days % 7, months: Math.max(0, months) };
}

export function describeBabyAge(age) {
  if (age.days <= 0) return "born today";
  if (age.days < 14) return `${age.days} day${age.days === 1 ? "" : "s"} old`;
  if (age.months < 3) return `${age.weeks} weeks${age.remDays ? ` and ${age.remDays} day${age.remDays === 1 ? "" : "s"}` : ""} old`;
  return `${age.months} months old`;
}

export function formatDate(iso, opts = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) {
  const n = toDayNumber(iso);
  if (!Number.isFinite(n)) return "";
  return new Intl.DateTimeFormat("en-ZA", { ...opts, timeZone: "UTC" }).format(new Date(n * DAY));
}

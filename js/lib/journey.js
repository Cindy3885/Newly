// My Journey maths: moods, streaks, cravings. Plain counting, no AI and no judgement.
import { addDays } from "./pregnancy.js";
export const MOODS = [["great", "Great", 5], ["good", "Good", 4], ["okay", "Okay", 3], ["low", "Low", 2], ["tough", "Tough", 1]];
export const moodScore = (id) => MOODS.find((m) => m[0] === id)?.[2] ?? null;
export const moodLabel = (id) => MOODS.find((m) => m[0] === id)?.[1] || "";

export function moodStats(entries, todayIso, days = 30) {
  const from = addDays(todayIso, -(days - 1)); const inRange = entries.filter((e) => e.mood && e.date >= from && e.date <= todayIso);
  const counts = Object.fromEntries(MOODS.map(([id]) => [id, 0])); let sum = 0;
  for (const e of inRange) { if (counts[e.mood] !== undefined) { counts[e.mood]++; sum += moodScore(e.mood); } }
  const n = inRange.length; const byDay = {};
  for (const e of inRange) (byDay[e.date] ||= []).push(moodScore(e.mood));
  const series = Object.keys(byDay).sort().map((d) => ({ date: d, score: byDay[d].reduce((a, b) => a + b, 0) / byDay[d].length }));
  const lowDays = new Set(inRange.filter((e) => ["low", "tough"].includes(e.mood)).map((e) => e.date)).size;
  const commonId = n ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : null;
  return { n, counts, average: n ? sum / n : null, series, lowDays, common: commonId };
}
/** Number of days in a row with at least one entry, counting back from today (or yesterday if nothing yet today). */
export function streak(entries, todayIso) {
  const days = new Set(entries.map((e) => e.date)); let d = days.has(todayIso) ? todayIso : addDays(todayIso, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); } return n;
}
export function topCravings(entries, k = 5) {
  const c = {}; for (const e of entries) for (const raw of String(e.cravings || "").split(/[,;\n]/)) { const t = raw.trim().toLowerCase().slice(0, 40); if (t) c[t] = (c[t] || 0) + 1; }
  return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, k).map(([name, count]) => ({ name, count }));
}
export const MILESTONES = {
  pregnant: ["Found out I was pregnant", "Told my partner or family", "First scan", "Heard the heartbeat", "Found out the baby's sex (if you wanted to)", "Felt the first kick", "Started the nursery", "Baby shower", "Packed the hospital bag", "Maternity leave started"],
  born: ["Baby's first smile", "First laugh", "First time holding their head up", "Rolled over", "Sat up", "First solid food", "First tooth", "Crawled", "Waved goodbye", "First steps", "First word"],
};

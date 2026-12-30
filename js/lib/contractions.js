// Contraction timer maths. Plain arithmetic only: no estimates, no advice.
/** records: [{ id, start, end }] with epoch milliseconds. Returns oldest to newest with durations and intervals. */
export function analyse(records) {
  const r = [...records].filter((x) => x.end > x.start).sort((a, b) => a.start - b.start);
  return r.map((x, i) => ({ ...x, durationSec: Math.round((x.end - x.start) / 1000), intervalSec: i ? Math.round((x.start - r[i - 1].start) / 1000) : null }));
}
export function summary(analysed, now = Date.now(), lastN = 5) {
  const recent = analysed.slice(-lastN);
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);
  return {
    total: analysed.length,
    inLastHour: analysed.filter((x) => now - x.start <= 3600000).length,
    avgDurationSec: avg(recent.map((x) => x.durationSec)),
    avgIntervalSec: avg(recent.map((x) => x.intervalSec).filter((x) => x != null)),
  };
}
export const mmss = (sec) => (sec == null ? "–" : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`);

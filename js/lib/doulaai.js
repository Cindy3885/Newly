// Calls the optional free AI proxy (a Cloudflare Worker). Only the question, the last few messages,
// the pregnancy week or baby's age, and a few public library notes are sent. Never a name or email.
import { config } from "../config.js";
export const aiConfigured = () => Boolean(config.doula && config.doula.endpoint);

export async function askAI({ question, history, ctx, notes, token, fetchFn = fetch, timeoutMs = 25000 }) {
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetchFn(config.doula.endpoint, {
      method: "POST", signal: ac.signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ question, history, ctx, notes }),
    });
    if (res.status === 429) {
      let j = {}; try { j = await res.json(); } catch {}
      if (j.error === "quota") { setQuotaHit(); throw Object.assign(new Error("quota"), { code: "quota" }); }
      throw Object.assign(new Error("rate"), { code: "rate" });
    }
    if (!res.ok) throw new Error("ai " + res.status);
    const data = await res.json();
    if (!data.reply || typeof data.reply !== "string") throw new Error("empty");
    return data.reply;
  } finally { clearTimeout(timer); }
}

// A gentle per-device daily cap so one person cannot use up the free daily allowance for everyone.
const DAILY = 30;
const key = () => "newly-doula-" + new Date().toISOString().slice(0, 10);
export function aiBudgetLeft() { try { return DAILY - (Number(localStorage.getItem(key())) || 0); } catch { return DAILY; } }
export function aiCount() { try { localStorage.setItem(key(), String((Number(localStorage.getItem(key())) || 0) + 1)); } catch {} }

// Cloudflare's free allowance resets at 00:00 UTC (02:00 in South Africa). Remember a "used up" answer until then.
const utcDay = () => new Date().toISOString().slice(0, 10);
export function setQuotaHit() { try { localStorage.setItem("newly-doula-quota", utcDay()); } catch {} }
export function quotaHit() { try { return localStorage.getItem("newly-doula-quota") === utcDay(); } catch { return false; } }

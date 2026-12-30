import { state } from "./state.js";
export const money = (n, cur) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: cur || state.profile?.currency || "ZAR", maximumFractionDigits: 2 }).format(Number(n) || 0);
export const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export function csv(rows, headers) {
  const q = (v) => { const s = v == null ? "" : String(v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` : s; };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => q(r[h])).join(","))].join("\r\n");
}
export function download(name, blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

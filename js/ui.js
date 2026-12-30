// Tiny rendering helpers. Everything interpolated into html`` is escaped unless it is
// already safe markup, so journal text, names and notes can never inject script.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const raw = (s) => new Safe(s);
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => {
    const part = Array.isArray(v) ? v.map((x) => (x instanceof Safe ? x.s : esc(x))).join("") : v instanceof Safe ? v.s : esc(v);
    out += part + strings[i + 1];
  });
  return new Safe(out);
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function mount(el, safe) { el.innerHTML = safe.toString(); }

let toastTimer;
export function toast(msg, kind = "") {
  const el = $("#toast"); if (!el) return;
  el.textContent = msg; el.className = "toast show " + kind;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.className = "toast"), 4200);
}

/** Accessible modal dialog using the native <dialog> element. */
export function openDialog(contentSafe, { onClose } = {}) {
  const dlg = document.createElement("dialog");
  dlg.className = "sheet";
  dlg.innerHTML = contentSafe.toString();
  document.body.appendChild(dlg);
  dlg.addEventListener("close", () => { dlg.remove(); onClose && onClose(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  dlg.showModal();
  return dlg;
}

export function formData(form) { return Object.fromEntries(new FormData(form).entries()); }

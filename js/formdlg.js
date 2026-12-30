// One reusable form dialog for every "add / edit a record" screen in Newly.
import { html, raw, openDialog, toast } from "./ui.js";
import { rerender } from "./state.js";

/** Downscale a chosen photo to a small JPEG data URL so it can live inside a database record. */
export function resizeImage(file, max = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image could not be read.")); };
    img.src = url;
  });
}

function fieldHtml(f, v) {
  const id = "f_" + f.name; const val = v ?? f.default ?? "";
  const label = html`<label for="${id}">${f.label}${f.hint ? html` <span class="hint">${f.hint}</span>` : ""}</label>`;
  let ctl;
  if (f.type === "select") ctl = html`<select id="${id}" name="${f.name}">${f.options.map(([k, l]) => html`<option value="${k}" ${String(k) === String(val) ? raw("selected") : ""}>${l}</option>`)}</select>`;
  else if (f.type === "textarea") ctl = html`<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" maxlength="${f.max || 4000}">${val}</textarea>`;
  else if (f.type === "checkbox") return html`<label class="choice check"><input type="checkbox" name="${f.name}" ${val ? raw("checked") : ""}/><span>${f.label}</span></label>`;
  else if (f.type === "photo") return html`<div class="photo-field"><label for="${id}">${f.label} <span class="hint">optional</span></label>
      <input id="${id}" type="file" accept="image/*" data-photo="${f.name}" /><input type="hidden" name="${f.name}" value="${val}" />
      <div class="photo-prev">${val ? html`<img src="${val}" alt="Selected photo" />` : ""}</div>${val ? html`<button type="button" class="btn btn-small" data-clear-photo="${f.name}">Remove photo</button>` : ""}</div>`;
  else ctl = html`<input id="${id}" name="${f.name}" type="${f.type || "text"}" value="${val}" ${f.max ? raw(`max="${f.max}"`) : ""} ${f.min !== undefined ? raw(`min="${f.min}"`) : ""} ${f.step ? raw(`step="${f.step}"`) : ""} ${f.type === "number" ? raw('inputmode="decimal"') : ""} ${f.maxlength ? raw(`maxlength="${f.maxlength}"`) : raw('maxlength="200"')} />`;
  return html`${label}${ctl}<p class="form-error" data-error-for="${f.name}"></p>`;
}

/**
 * formDialog({ title, intro, fields, values, onSubmit, onDelete, submitLabel })
 * fields: [{ name, label, type, options, required, hint, ... }]. Types: text number date time
 * datetime-local select textarea checkbox photo. onSubmit receives a clean object.
 */
export function formDialog({ title, intro, fields, values = {}, onSubmit, onDelete, submitLabel = "Save" }) {
  const dlg = openDialog(html`<form novalidate><h2>${title}</h2>${intro ? html`<p class="muted small">${intro}</p>` : ""}
    ${fields.map((f) => fieldHtml(f, values[f.name]))}<p class="form-error" data-error role="alert"></p>
    <div class="row">${onDelete ? html`<button class="btn btn-danger" type="button" data-del>Delete</button>` : html`<button class="btn" type="button" data-close>Cancel</button>`}
    <button class="btn btn-primary grow" type="submit">${submitLabel}</button></div></form>`);
  const form = dlg.querySelector("form");
  form.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  form.querySelectorAll("[data-photo]").forEach((inp) => inp.addEventListener("change", async () => {
    try { const url = await resizeImage(inp.files[0]); form.querySelector(`input[name=${inp.dataset.photo}]`).value = url; inp.closest(".photo-field").querySelector(".photo-prev").innerHTML = `<img src="${url}" alt="Selected photo">`; }
    catch (e) { form.querySelector("[data-error]").textContent = e.message; }
  }));
  form.querySelectorAll("[data-clear-photo]").forEach((b) => b.addEventListener("click", () => { form.querySelector(`input[name=${b.dataset.clearPhoto}]`).value = ""; b.closest(".photo-field").querySelector(".photo-prev").innerHTML = ""; b.remove(); }));
  if (onDelete) form.querySelector("[data-del]").addEventListener("click", async () => {
    if (!confirm("Delete this? This cannot be undone.")) return;
    try { await onDelete(); dlg.close(); rerender(); } catch (e) { console.warn(e); toast("Could not delete. Please try again.", "bad"); }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const data = {}; let bad = false;
    form.querySelectorAll("[data-error-for]").forEach((el) => (el.textContent = ""));
    for (const f of fields) {
      const el = form.elements[f.name]; let v;
      if (f.type === "checkbox") v = el.checked; else v = (el.value || "").trim();
      if (f.type === "number") { v = v === "" ? null : Number(String(v).replace(",", ".")); if (v !== null && (!Number.isFinite(v) || v < (f.min ?? 0))) { setErr(form, f.name, "Please enter a valid number."); bad = true; } }
      if (f.required && (v === "" || v === null)) { setErr(form, f.name, "This is required."); bad = true; }
      if (f.validate && !bad) { const m = f.validate(v, data); if (m) { setErr(form, f.name, m); bad = true; } }
      data[f.name] = v;
    }
    if (bad) return;
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true; const old = btn.textContent; btn.textContent = "Please wait…";
    try { await onSubmit(data); dlg.close(); rerender(); }
    catch (err) { console.warn(err); form.querySelector("[data-error]").textContent = "Could not save. Please check your connection and try again."; btn.disabled = false; btn.textContent = old; }
  });
  return dlg;
}
const setErr = (form, name, msg) => { const el = form.querySelector(`[data-error-for="${name}"]`); if (el) el.textContent = msg; };

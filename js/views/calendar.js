import { html, raw, openDialog, formData, toast } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, forms, rerender, today, saveEvent, removeEvent, busy } from "../state.js";
import { CATEGORIES, REMINDER_OPTIONS, categoryOf, validateEvent, monthGrid, eventsOn, sortEvents, autoPregnancyEvents } from "../lib/calendar.js";
import { formatDate, keyDates } from "../lib/pregnancy.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function allEvents() {
  const auto = state.profile?.lmp && state.profile.stage !== "born" ? autoPregnancyEvents(keyDates(state.profile.lmp)) : [];
  return [...state.events, ...auto];
}

export function calendarView() {
  if (!state.cal) { const [y, m] = today().split("-").map(Number); state.cal = { y, m, sel: today() }; }
  const { y, m, sel } = state.cal; const evs = allEvents(); const t = today();
  const weeks = monthGrid(y, m);
  const dayEvents = eventsOn(evs, sel);
  return html`<h1 class="page-title">My Calendar</h1>
  <section class="card cal">
    <div class="cal-nav"><button class="btn btn-icon" data-action="cal-prev" aria-label="Previous month">${icon("left", 20)}</button>
      <h2>${MONTHS[m - 1]} ${y}</h2>
      <button class="btn btn-icon" data-action="cal-next" aria-label="Next month">${icon("right", 20)}</button></div>
    <div class="cal-grid" role="grid" aria-label="${MONTHS[m - 1]} ${y}">
      ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => html`<div class="cal-dow" role="columnheader">${d}</div>`)}
      ${weeks.flat().map((d) => {
        if (!d) return html`<div class="cal-cell empty"></div>`;
        const list = eventsOn(evs, d);
        return html`<button class="cal-cell ${d === t ? "today" : ""} ${d === sel ? "sel" : ""}" data-action="cal-pick" data-date="${d}" aria-label="${formatDate(d)}${list.length ? ", " + list.length + " event" + (list.length > 1 ? "s" : "") : ""}">
          <span>${+d.slice(8)}</span><span class="dots">${list.slice(0, 3).map((e) => html`<i style="background:${categoryOf(e.category).color}"></i>`)}</span></button>`;
      })}
    </div>
    <div class="row between"><button class="btn btn-small" data-action="cal-today">Today</button><button class="btn btn-primary" data-action="new-event" data-date="${sel}">${icon("plus", 18)} Add event</button></div>
  </section>
  <section class="card"><h2>${formatDate(sel, { weekday: "long", day: "numeric", month: "long" })}</h2>
    ${dayEvents.length ? html`<ul class="ev-list">${dayEvents.map((e) => html`<li class="ev-row"><span class="dot" style="background:${categoryOf(e.category).color}"></span>
      ${e.auto ? html`<div class="grow"><strong>${e.title}</strong><span class="muted small block">${e.notes}</span></div>` :
        html`<button class="linkish ${e.done ? "done" : ""}" data-action="edit-event" data-id="${e.id}"><strong>${e.title}</strong><span class="muted small">${categoryOf(e.category).label}${e.time ? " · " + e.time : ""}${e.done ? " · done" : ""}</span></button>`}</li>`)}</ul>`
      : html`<p class="muted">No events on this day.</p>`}
  </section>
  <section class="card"><h2>All upcoming</h2>${upcomingList(evs)}</section>`;
}

function upcomingList(evs) {
  const list = sortEvents(evs).filter((e) => !e.done && e.date >= today()).slice(0, 15);
  if (!list.length) return html`<p class="muted">Nothing coming up yet.</p>`;
  return html`<ul class="ev-list">${list.map((e) => html`<li class="ev-row"><span class="dot" style="background:${categoryOf(e.category).color}"></span><div class="grow"><strong>${e.title}</strong><span class="muted small block">${formatDate(e.date, { weekday: "short", day: "numeric", month: "short" })}${e.time ? " · " + e.time : ""}</span></div></li>`)}</ul>`;
}

export function eventDialog(ev = {}) {
  const e = { category: "appointment", reminder: "1440", date: today(), time: "", notes: "", ...ev };
  const editing = Boolean(ev.id);
  openDialog(html`<form data-form="event" data-id="${ev.id || ""}" novalidate>
    <h2>${editing ? "Edit event" : "Add an event"}</h2>
    <label for="et">Title</label><input id="et" name="title" type="text" maxlength="120" value="${e.title || ""}" required /><p class="form-error" data-error-for="title"></p>
    <div class="two"><div><label for="ed">Date</label><input id="ed" name="date" type="date" value="${e.date}" required /><p class="form-error" data-error-for="date"></p></div>
    <div><label for="ei">Time <span class="hint">optional</span></label><input id="ei" name="time" type="time" value="${e.time || ""}" /><p class="form-error" data-error-for="time"></p></div></div>
    <label for="ec">Category</label><select id="ec" name="category">${CATEGORIES.map((c) => html`<option value="${c.id}" ${c.id === e.category ? raw("selected") : ""}>${c.label}</option>`)}</select>
    <label for="er">Reminder</label><select id="er" name="reminder">${REMINDER_OPTIONS.map((r) => html`<option value="${r.value}" ${r.value === String(e.reminder) ? raw("selected") : ""}>${r.label}</option>`)}</select>
    <label for="en">Notes <span class="hint">questions to ask, things to bring</span></label><textarea id="en" name="notes" rows="3" maxlength="2000">${e.notes || ""}</textarea>
    ${editing || e.category === "appointment" ? html`<label for="ea">After the visit <span class="hint">what you were told, optional</span></label><textarea id="ea" name="afterNotes" rows="3" maxlength="2000">${e.afterNotes || ""}</textarea>` : ""}
    ${editing ? html`<label class="choice check"><input type="checkbox" name="done" ${e.done ? raw("checked") : ""}/><span>Mark as done</span></label>` : ""}
    <p class="form-error" data-error role="alert"></p>
    <div class="row">${editing ? html`<button class="btn btn-danger" type="button" data-action="delete-event" data-id="${ev.id}">Delete</button>` : html`<button class="btn" type="button" data-close>Cancel</button>`}
      <button class="btn btn-primary grow" type="submit">Save</button></div></form>`);
}

forms.event = (form) => {
  const d = formData(form);
  const ev = { id: form.dataset.id || undefined, title: (d.title || "").trim(), date: d.date, time: d.time || "", category: d.category, reminder: d.reminder, notes: (d.notes || "").trim(), afterNotes: (d.afterNotes || "").trim(), done: Boolean(d.done) };
  const errs = validateEvent(ev);
  form.querySelectorAll("[data-error-for]").forEach((el) => (el.textContent = errs[el.dataset.errorFor] || ""));
  if (Object.keys(errs).length) return;
  return busy(form, async () => {
    await saveEvent(ev); form.closest("dialog").close();
    if (state.cal) state.cal.sel = ev.date;
    toast("Event saved"); rerender();
  });
};

actions["delete-event"] = async (el) => {
  if (!confirm("Delete this event?")) return;
  try { await removeEvent(el.dataset.id); el.closest("dialog").close(); toast("Event deleted"); rerender(); } catch { toast("Could not delete. Please try again.", "bad"); }
};
const step = (n) => { const c = state.cal; let m = c.m + n, y = c.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } state.cal = { ...c, m, y }; rerender(); };
actions["cal-prev"] = () => step(-1);
actions["cal-next"] = () => step(1);
actions["cal-today"] = () => { const [y, m] = today().split("-").map(Number); state.cal = { y, m, sel: today() }; rerender(); };
actions["cal-pick"] = (el) => { state.cal.sel = el.dataset.date; rerender(); };

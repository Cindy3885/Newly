import { html, raw, openDialog, formData, toast } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, forms, rerender, gest, isBorn, today, firstName, saveProfile, saveEvent, busy } from "../state.js";
import { TRIMESTER, POSTNATAL } from "../content.js";
import { upcoming, needsAttention, categoryOf } from "../lib/calendar.js";
import { formatDate, babyAge, describeBabyAge, keyDates, validateBirthDate, diffDays } from "../lib/pregnancy.js";
import { emergencyNotice } from "../legal.js";
import { eventDialog } from "./calendar.js";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

function ring(progress) {
  const r = 52, c = 2 * Math.PI * r;
  return html`<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${Math.round(progress * 100)} percent of pregnancy"><circle cx="60" cy="60" r="${r}" class="ring-bg"/><circle cx="60" cy="60" r="${r}" class="ring-fg" stroke-dasharray="${(c * progress).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" class="ring-t">${Math.round(progress * 100)}%</text></svg>`;
}

function eventRow(e) {
  const cat = categoryOf(e.category);
  return html`<li class="ev-row"><span class="dot" style="background:${cat.color}"></span>
    <button class="linkish" data-action="edit-event" data-id="${e.id}"><strong>${e.title}</strong><span class="muted small">${formatDate(e.date, { weekday: "short", day: "numeric", month: "short" })}${e.time ? " · " + e.time : ""}</span></button></li>`;
}

function comingUp() {
  const list = upcoming(state.events, today(), 4);
  return html`<section class="card"><div class="card-head"><h2>Coming up</h2><button class="btn btn-small" data-action="new-event">${icon("plus", 18)} Add</button></div>
    ${list.length ? html`<ul class="ev-list">${list.map(eventRow)}</ul>` : html`<p class="muted">Nothing planned yet. Add an appointment or reminder to see it here.</p>`}
    <a class="more-link" href="#/calendar">Open My Calendar</a></section>`;
}

function attention() {
  const late = needsAttention(state.events, today());
  if (!late.length) return html``;
  return html`<section class="card card-attn"><h2>Needs your attention</h2><p class="muted small">These dates have passed and are not ticked off yet.</p>
    <ul class="ev-list">${late.map((e) => html`<li class="ev-row"><span class="dot" style="background:${categoryOf(e.category).color}"></span>
      <button class="linkish" data-action="edit-event" data-id="${e.id}"><strong>${e.title}</strong><span class="muted small">${formatDate(e.date, { day: "numeric", month: "short" })}</span></button>
      <button class="btn btn-small" data-action="done-event" data-id="${e.id}">Done</button></li>`)}</ul></section>`;
}

function prepare(items) {
  return html`<section class="card"><h2>What to prepare next</h2>
    <ul class="prep">${items.map((p) => html`<li><div><strong>${p.title}</strong><p class="muted small">${p.note}</p></div>
      <button class="btn btn-small" data-action="new-event" data-title="${p.title}">Add reminder</button></li>`)}</ul></section>`;
}

export function pregnancyView() {
  if (isBorn()) return pregnancyReview();
  const g = gest(); const t = TRIMESTER[g.trimester];
  const left = g.daysToGo > 0 ? `${g.daysToGo} day${g.daysToGo === 1 ? "" : "s"} to go` : g.daysToGo === 0 ? "Your estimated due date is today" : `${-g.daysToGo} day${g.daysToGo === -1 ? "" : "s"} past your estimated due date`;
  return html`
    <h1 class="page-title">${greeting()}${firstName() ? ", " + firstName() : ""}</h1>
    <section class="card hero">
      <div class="hero-main">${ring(g.progress)}
        <div><p class="eyebrow">Trimester ${g.trimester}</p>
          <p class="big">Week ${g.weeks}<span class="small-day"> · day ${g.days}</span></p>
          <p class="muted">${left}</p></div></div>
      <dl class="facts"><div><dt>Estimated due date</dt><dd>${formatDate(g.edd)}</dd></div></dl>
      <p class="muted small">Your week and due date are estimates worked out from your dates. Babies are born on their own schedule, so your due date is not a guarantee.</p>
      ${g.pastDue ? html`<p class="notice">You are past your estimated due date. Please contact your healthcare provider if you have not already, and ask what they recommend.</p>` : ""}
    </section>
    ${attention()}
    <div class="grid2">
      <section class="card"><h2>${t.title}</h2><p><strong>Your baby</strong><br>${t.baby}</p><p><strong>You</strong><br>${t.you}</p>
        <p class="muted small">General information only. Your healthcare provider can tell you what applies to you. <a href="#/pregnancy/guide/${g.weeks}">Read the full guide for week ${g.weeks}</a>.</p></section>
      ${comingUp()}
    </div>
    ${prepare(t.prepare)}
    <section class="card"><h2>Key dates</h2><ul class="keydates">${keyDates(state.profile.lmp).map((k) => html`<li><span>${k.title}</span><strong>${formatDate(k.date, { day: "numeric", month: "short", year: "numeric" })}</strong></li>`)}</ul></section>
    ${emergencyNotice}
    <p class="center"><button class="btn" data-action="baby-arrived">My baby has arrived</button></p>`;
}

function pregnancyReview() {
  const p = state.profile;
  return html`<h1 class="page-title">My Pregnancy</h1>
    <section class="card">${p.lmp ? html`<h2>Your pregnancy in review</h2>
      <dl class="facts"><div><dt>Estimated due date</dt><dd>${formatDate(p.edd || keyDates(p.lmp)[3].date)}</dd></div>
      ${p.birthDate ? html`<div><dt>Your baby arrived</dt><dd>${formatDate(p.birthDate)}</dd></div>` : ""}</dl>
      <p class="muted">Everything you recorded during your pregnancy is still here.</p>` :
      html`<h2>My Pregnancy</h2><p class="muted">You started using Newly after your baby arrived, so there is no pregnancy to show.</p>`}
    </section>
    <section class="card"><h2>Looking after yourself</h2><p>Recovering from birth takes time. Rest when you can, accept help, and speak to your healthcare provider about anything that worries you, physical or emotional.</p></section>${emergencyNotice}`;
}

export function babyView(sub = false) {
  if (!isBorn()) {
    return html`<h1 class="page-title">My Baby</h1><section class="card center"><img src="icons/logo-mark.svg" alt="" width="72" height="72" /><h2>This opens when your baby arrives</h2>
      <p class="muted">Newly will move you from pregnancy to the newborn stage and keep everything you have recorded. Then you can keep a daily feeding, sleep and nappy log, see development and vaccination information, and more.</p>
      <button class="btn btn-primary" data-action="baby-arrived">My baby has arrived</button></section>`;
  }
  const p = state.profile; const age = babyAge(p.birthDate, today());
  const pn = age.days < 42 ? POSTNATAL.early : POSTNATAL.later;
  return html`<h1 class="page-title">${p.babyName ? p.babyName : "My Baby"}</h1>
    <section class="card hero"><div class="hero-main"><img src="icons/logo-mark.svg" alt="" width="72" height="72" />
      <div><p class="eyebrow">${p.babyName || "Your baby"} is</p><p class="big">${describeBabyAge(age)}</p><p class="muted">Born ${formatDate(p.birthDate)}</p></div></div>
      <p class="muted small">Babies develop at their own pace. Newly does not assess your baby's growth or development. Please talk to your clinic or doctor about any concern.</p>
      <button class="btn btn-small" data-action="baby-edit">Edit name or birth date</button></section>
    ${attention()}
    <div class="grid2"><section class="card"><h2>${pn.title}</h2><p>${pn.text}</p></section>${comingUp()}</div>
    ${prepare(pn.prepare)}
    ${emergencyNotice}
    <p class="muted small center">Concerned about your baby's health? Contact your clinic or doctor, or go to an emergency unit.</p>`;
}


actions["new-event"] = (el) => { const o = {}; if (el.dataset.title) o.title = el.dataset.title; if (el.dataset.date) o.date = el.dataset.date; eventDialog(o); };
actions["edit-event"] = (el) => { const e = state.events.find((x) => x.id === el.dataset.id); if (e) eventDialog(e); };
actions["done-event"] = async (el) => {
  const e = state.events.find((x) => x.id === el.dataset.id); if (!e) return;
  try { await saveEvent({ ...e, done: true }); rerender(); } catch { toast("Could not save. Please try again.", "bad"); }
};

actions["baby-arrived"] = () => {
  const dlg = openDialog(html`<form data-form="arrived" novalidate><h2>Congratulations!</h2>
    <p class="muted">We will move you to the newborn stage. Your pregnancy information stays safe.</p>
    <label for="an">Baby's name <span class="hint">optional</span></label><input id="an" name="babyName" maxlength="60" type="text" />
    <label for="ad">Date of birth</label><input id="ad" name="birth" type="date" max="${today()}" value="${today()}" required />
    <p class="form-error" data-error role="alert"></p>
    <div class="row"><button class="btn" type="button" data-close>Cancel</button><button class="btn btn-primary grow" type="submit">Save</button></div></form>`);
  dlg._form = true;
};
forms.arrived = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]");
  const m = validateBirthDate(d.birth, today()); if (m) return (err.textContent = m);
  return busy(form, async () => {
    await saveProfile({ stage: "born", birthDate: d.birth, babyName: (d.babyName || "").trim() });
    form.closest("dialog").close(); location.hash = "#/baby"; rerender(); toast("Welcome, little one!");
  });
};

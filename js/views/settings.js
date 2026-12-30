import { html, raw, openDialog, formData, toast, $ } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, forms, rerender, today, saveProfile, busy, isBorn, authMessage, eddOrLmp, COLS, col } from "../state.js";
import { config } from "../config.js";
import { aiConfigured } from "../lib/doulaai.js";
import { formatDate, validateLmp, validateEdd, validateBirthDate, eddFromLmp } from "../lib/pregnancy.js";
import { disclaimerPage, termsPage, privacyPage, emergencyNotice } from "../legal.js";

const CURRENCIES = [["ZAR", "South African rand (R)"], ["NAD", "Namibian dollar (N$)"], ["USD", "US dollar ($)"], ["EUR", "Euro (€)"], ["GBP", "British pound (£)"]];

export function settingsView() {
  const p = state.profile; const born = isBorn();
  const notifSupported = "Notification" in window;
  return html`<h1 class="page-title">Help &amp; Settings</h1>
  <section class="card"><h2>Help</h2><p class="muted">New here? Start with the guide, or search for an answer.</p><a class="btn" href="#/help">Open Help &amp; Getting Started</a></section>
  <section class="card"><h2>Your profile</h2>
    <dl class="facts"><div><dt>Name</dt><dd>${p.name}</dd></div><div><dt>Email</dt><dd>${state.user.email}</dd></div>
      ${born ? html`<div><dt>Baby</dt><dd>${p.babyName || "Not named yet"}, born ${formatDate(p.birthDate)}</dd></div>`
        : p.lmp ? html`<div><dt>Estimated due date</dt><dd>${formatDate(p.edd || eddFromLmp(p.lmp))}</dd></div>` : ""}</dl>
    <div class="row wrap"><button class="btn" data-action="edit-profile">Edit name</button>
      ${born ? html`<button class="btn" data-action="edit-baby">Edit baby details</button>${p.lmp ? html`<button class="btn" data-action="undo-born">My baby has not arrived yet</button>` : ""}`
        : html`<button class="btn" data-action="edit-dates">Change my dates</button>`}</div></section>
  <section class="card"><h2>Preferences</h2>
    <form data-form="prefs"><label for="cur">Currency</label>
      <select id="cur" name="currency">${CURRENCIES.map(([c, l]) => html`<option value="${c}" ${c === (p.currency || "ZAR") ? raw("selected") : ""}>${l}</option>`)}</select>
      <button class="btn" type="submit">Save currency</button></form>
    <hr><h3>Virtual Doula</h3>
    ${aiConfigured() ? html`<label class="choice check"><input type="checkbox" data-action="toggle-ai" ${p.doulaAI !== false ? raw("checked") : ""}/><span>Use AI to write Virtual Doula answers. Your question and your pregnancy week or baby's age are sent to a private AI service (never your name or email). Switch off to answer only from Newly's built-in library.</span></label>` : html`<p class="muted small">The Virtual Doula is answering from Newly's built-in library.</p>`}
    <hr><h3>Reminders</h3>
    <p class="muted small">Reminders appear inside Newly, and as a phone or browser notification, whenever Newly is open on your device. Newly cannot send a notification when it is closed.</p>
    ${notifSupported ? html`<label class="choice check"><input type="checkbox" data-action="toggle-notify" ${p.notify && Notification.permission === "granted" ? raw("checked") : ""}/><span>Also show notifications on this device</span></label>
      ${Notification.permission === "denied" ? html`<p class="muted small">Notifications are blocked in your browser settings.</p>` : ""}` : html`<p class="muted small">This browser does not support notifications.</p>`}
    ${state.installEvent ? html`<hr><h3>Install</h3><button class="btn" data-action="install">Install Newly on this device</button>` : ""}
  </section>
  <section class="card"><h2>Your information</h2><p class="muted">Download everything you have saved in Newly as a file you can keep.</p>
    <button class="btn" data-action="export">Download my data (JSON)</button></section>
  <section class="card"><h2>Account</h2><div class="row wrap">
    <button class="btn" data-action="change-password">Change my password</button>
    <button class="btn" data-action="sign-out">Sign out</button>
    <button class="btn btn-danger" data-action="delete-account">Delete my account</button></div></section>
  <section class="card"><h2>Legal and safety</h2><ul class="link-list"><li><a href="#/legal/disclaimer">Disclaimer</a></li><li><a href="#/legal/terms">Terms of Use</a></li><li><a href="#/legal/privacy">Privacy Policy</a></li></ul>${emergencyNotice}</section>
  <section class="card"><h2>Support Newly</h2><p>Newly is free. If it helps you, you can help keep it free.</p><a class="btn" href="#/support">Support Newly</a></section>
  <section class="card"><h2>Support</h2><p>Found a bug or need help? Contact me on WhatsApp: <a href="${waLink("Hi Cindy, I need help with Newly")}" target="_blank" rel="noopener">${config.owner.phoneDisplay}</a>.</p><p class="muted small">Newly version ${config.version}</p></section>`;
}
export const waLink = (text = "") => `https://wa.me/${config.owner.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

const FAQ = [
  ["How do I set up my pregnancy?", "When you first sign in, Newly asks for your name and either the first day of your last period or your estimated due date. You can change these any time in Help & Settings, under Change my dates."],
  ["How is my due date worked out?", "Newly adds 280 days (40 weeks) to the first day of your last period. If you enter a due date from a scan, Newly uses that and works backwards. It is an estimate: most babies arrive before or after it."],
  ["How do I add an appointment or reminder?", "Open My Calendar and tap Add event, or tap Add on the home screen. Choose a date, an optional time and when you want to be reminded."],
  ["Will I get a reminder when Newly is closed?", "No. Reminders show when Newly is open. Newly does not have a server that can send alerts to a closed app. For something critical, also set an alarm on your phone."],
  ["I forgot my password.", "On the sign-in screen tap Forgot your password?, enter your email and we will send you a reset link. Check your spam folder if it does not arrive within a few minutes."],
  ["My baby has been born. What now?", "Tap My baby has arrived on the home screen (or open My Baby). Enter your baby's birth date. Everything you saved in pregnancy stays."],
  ["I tapped 'My baby has arrived' by mistake.", "Go to Help & Settings and choose My baby has not arrived yet."],
  ["Can I use Newly on my phone like an app?", "Yes. In Chrome on Android, open the menu and choose Install app (or use the Install button in Settings). On iPhone, open Newly in Safari, tap Share, then Add to Home Screen."],
  ["Does it work with a weak signal?", "Newly keeps a copy on your device, so you can look at your information with a weak or no signal. Changes sync when you are back online."],
  ["Who can see my information?", "Only you, when you are signed in. See the Privacy Policy for the details."],
  ["How do I delete my account?", "Help & Settings, then Delete my account. This removes your information from Newly's database and cannot be undone. Download your data first if you want to keep it."],
  ["Is Newly medical advice?", "No. Newly is for information and organisation. For any medical concern, speak to your healthcare provider. In an emergency call 10177 or 112 from a cell phone."],
  ["What can I do in Baby Planner?", "Tick off a baby essentials checklist, keep a shopping list of what is still to buy, shortlist baby names, plan a baby shower (guests, tasks, gifts and costs) and prepare for the birth. Tap Add the starter checklist to begin, then change anything you like."],
  ["How does My Budget work?", "Add your costs, or add estimated and actual costs to items in the Baby Planner and they appear in My Budget automatically. Set an overall budget to see what is left, track monthly baby costs, and download everything as a CSV. Newly only adds up the numbers you enter. It is not financial advice."],
  ["Can I change the currency?", "Yes. Help & Settings, then Currency. Newly starts with South African rand (ZAR)."],
  ["How do I log feeds, sleep and nappies?", "After your baby arrives, open My Baby, then Daily log. Tap Feed, Nappy or Sleep started. If you forget to start the sleep timer, use Add a sleep. Sleeps that cross midnight are split correctly between the two days."],
  ["How do I add a vaccination visit to my calendar?", "My Baby, then Health and vaccines. Each routine visit shows a typical date worked out from your baby's birth date. Tap Add to calendar. Your clinic will confirm the real date."],
  ["How do I make a keepsake PDF?", "My Journey, then Keepsake and export. Choose what to include and tap Create my keepsake PDF. It is made on your phone and is not uploaded anywhere."],
  ["Can I download my photos?", "Yes. My Journey, then Keepsake and export, then Photos as ZIP. Newly keeps photos at a reduced size, so the ZIP has those copies."],
  ["What is the Virtual Doula?", "Vicky, Newly's Virtual Doula, gives general information and support. She is not a medical professional and cannot diagnose or treat. If you describe something urgent she will tell you to call 10177 or 112. When the free daily AI allowance runs out she keeps answering from Newly's library, and you can check back tomorrow for AI answers."],
  ["Where is the Virtual Doula's AI switch?", "In Help & Settings, untick \"Use AI to write Virtual Doula answers\". You can turn AI off and still use the library."],
  ["How can I share Newly?", "Support Newly (in the footer or Help & Settings) has buttons to share on Facebook, WhatsApp and LinkedIn, or to copy the link."],
  ["How do I report a bug or get support?", "Contact me on WhatsApp on " + config.owner.phoneDisplay + "."],
];
const STEPS = [
  ["Set up your profile", "Enter your name and dates on first sign-in. You can change them in Help & Settings."],
  ["Use your home screen", "My Pregnancy shows your week, due date, what to prepare and what is coming up."],
  ["Plan with the calendar", "Add appointments and reminders in My Calendar. They appear on your home screen."],
  ["Get organised", "Use Baby Planner for checklists, names and the baby shower, and My Budget to see what it all adds up to."],
  ["Ask Vicky", "My Virtual Doula answers general pregnancy and newborn questions, and points you to urgent help when needed."],
  ["Keep your memories", "My Journey holds your journal, moods, milestones and photos, and can make a keepsake PDF."],
  ["After the birth", "Tap My baby has arrived. The app moves to the newborn stage and keeps your history."],
];

export function helpView() {
  return html`<h1 class="page-title">Help &amp; Getting Started</h1>
  <section class="card"><h2>Getting started</h2><ol class="how">${STEPS.map(([t, d]) => html`<li><strong>${t}</strong><p class="muted">${d}</p></li>`)}</ol></section>
  <section class="card"><h2>Questions</h2><label for="hq" class="sr">Search help</label><input id="hq" type="search" placeholder="Search help, for example: password" data-action="help-search" autocomplete="off" />
    <div id="faq">${faqList("")}</div></section>
  <section class="card"><h2>Still stuck?</h2><p>Contact me on WhatsApp: <a href="${waLink("Hi Cindy, I need help with Newly")}" target="_blank" rel="noopener">${config.owner.phoneDisplay}</a></p></section>`;
}
const faqList = (q) => {
  const n = q.trim().toLowerCase();
  const list = FAQ.filter(([a, b]) => !n || (a + " " + b).toLowerCase().includes(n));
  return list.length ? html`${list.map(([a, b]) => html`<details><summary>${a}</summary><p>${b}</p></details>`)}` : html`<p class="muted">No answers found. Try a different word, or contact support below.</p>`;
};
actions["help-search"] = (el) => { $("#faq").innerHTML = faqList(el.value).toString(); };

export function legalView(which) {
  const page = { disclaimer: disclaimerPage, terms: termsPage, privacy: privacyPage }[which];
  if (!page) return html`<p>Page not found.</p>`;
  return html`${page()}<p class="center"><a class="btn" href="javascript:history.back()">Back</a></p>`;
}

actions["edit-profile"] = () => openDialog(html`<form data-form="name"><h2>Edit name</h2><label for="nn">Name</label><input id="nn" name="name" maxlength="60" required value="${state.profile.name}"/><p class="form-error" data-error></p>
  <div class="row"><button class="btn" type="button" data-close>Cancel</button><button class="btn btn-primary grow" type="submit">Save</button></div></form>`);
forms.name = (form) => { const n = (formData(form).name || "").trim(); if (!n) return (form.querySelector("[data-error]").textContent = "Please enter a name."); return busy(form, async () => { await saveProfile({ name: n }); form.closest("dialog").close(); toast("Saved"); rerender(); }); };

actions["edit-dates"] = () => { const p = state.profile; const m = p.dateSource || "lmp";
  openDialog(html`<form data-form="dates" novalidate><h2>Change my dates</h2>
  <fieldset><legend>Which date do you know?</legend>
    <label class="choice"><input type="radio" name="method" value="lmp" ${m === "lmp" ? raw("checked") : ""}/><span>First day of last period</span></label>
    <label class="choice"><input type="radio" name="method" value="edd" ${m === "edd" ? raw("checked") : ""}/><span>Estimated due date</span></label></fieldset>
  <label for="dd">Date</label><input id="dd" name="date" type="date" required value="${m === "edd" ? p.edd || "" : p.lmp || ""}"/>
  <p class="form-error" data-error></p><div class="row"><button class="btn" type="button" data-close>Cancel</button><button class="btn btn-primary grow" type="submit">Save</button></div></form>`); };
forms.dates = (form) => { const d = formData(form); const err = form.querySelector("[data-error]"); const method = d.method || "lmp";
  const m = method === "edd" ? validateEdd(d.date, today()) : validateLmp(d.date, today()); if (m) return (err.textContent = m);
  return busy(form, async () => { const v = eddOrLmp(method, d.date); await saveProfile({ lmp: v.lmp, edd: v.edd || null, dateSource: method }); form.closest("dialog").close(); toast("Dates updated"); rerender(); }); };

actions["edit-baby"] = () => { const p = state.profile; openDialog(html`<form data-form="babyedit" novalidate><h2>Baby details</h2>
  <label for="bn2">Baby's name</label><input id="bn2" name="babyName" maxlength="60" value="${p.babyName || ""}"/>
  <label for="bd2">Date of birth</label><input id="bd2" name="birth" type="date" max="${today()}" value="${p.birthDate || ""}" required/>
  <p class="form-error" data-error></p><div class="row"><button class="btn" type="button" data-close>Cancel</button><button class="btn btn-primary grow" type="submit">Save</button></div></form>`); };
forms.babyedit = (form) => { const d = formData(form); const m = validateBirthDate(d.birth, today()); if (m) return (form.querySelector("[data-error]").textContent = m);
  return busy(form, async () => { await saveProfile({ babyName: (d.babyName || "").trim(), birthDate: d.birth }); form.closest("dialog").close(); toast("Saved"); rerender(); }); };
actions["undo-born"] = async () => { if (!confirm("Switch back to the pregnancy view? Your baby's details will be kept.")) return; await saveProfile({ stage: "pregnant" }); location.hash = "#/pregnancy"; rerender(); };

forms.prefs = (form) => busy(form, async () => { await saveProfile({ currency: formData(form).currency }); toast("Currency saved"); });

actions["toggle-notify"] = async (el) => {
  if (!el.checked) { await saveProfile({ notify: false }); return toast("Notifications off"); }
  const perm = await Notification.requestPermission();
  if (perm === "granted") { await saveProfile({ notify: true }); toast("Notifications on"); } else { el.checked = false; toast("Notifications were not allowed", "bad"); }
  rerender();
};
actions.install = async () => { const e = state.installEvent; if (!e) return; e.prompt(); await e.userChoice; state.installEvent = null; rerender(); };

actions.export = () => {
  const data = { app: "Newly", exportedAt: new Date().toISOString(), account: { email: state.user.email }, profile: state.profile, events: state.events, ...Object.fromEntries(COLS.filter((c) => c !== "events").map((c) => [c, col(c)])) };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `newly-my-data-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
actions["sign-out"] = async () => { await state.backend.signOut(); };
actions["change-password"] = async () => {
  try { await state.backend.sendReset(state.user.email); toast("We have emailed you a link to choose a new password."); } catch (e) { toast(authMessage(e), "bad"); }
};
actions["delete-account"] = () => openDialog(html`<form data-form="delete" novalidate><h2>Delete my account</h2>
  <p>This permanently removes your account and everything you saved in Newly. It cannot be undone. You may want to download your data first.</p>
  <label for="dp">Enter your password to confirm</label><input id="dp" name="password" type="password" autocomplete="current-password" required/>
  <p class="form-error" data-error></p><div class="row"><button class="btn" type="button" data-close>Cancel</button><button class="btn btn-danger grow" type="submit">Delete everything</button></div></form>`);
forms.delete = (form) => { const pw = formData(form).password; if (!pw) return (form.querySelector("[data-error]").textContent = "Please enter your password.");
  return busy(form, async () => { await state.backend.deleteAccount(state.user.uid, pw); form.closest("dialog")?.close(); toast("Your account and data have been deleted."); }); };

actions["toggle-ai"] = async (el) => { await saveProfile({ doulaAI: el.checked }); toast(el.checked ? "AI answers on" : "AI answers off"); };

import { html, raw, mount, $, $$, toast, openDialog } from "./ui.js";
import { icon } from "./icons.js";
import { config } from "./config.js";
import { loadBackend } from "./backend.js";
import { state, actions, forms, setRerender, rerender, isBorn, isOnboarded, today, loadAll } from "./state.js";
import { SECTIONS } from "./content.js";
import { authView, onboardingView, setupNeededView } from "./views/auth.js";
import { babyRoute } from "./views/baby.js";
import { journeyRoute } from "./views/journey.js";
import { plannerRoute } from "./views/planner.js";
import { budgetView } from "./views/budget.js";
import { calendarView, allEvents } from "./views/calendar.js";
import { settingsView, helpView, legalView, waLink } from "./views/settings.js";
import { pregnancyRoute } from "./views/pregnancy.js";
import { doulaView } from "./views/doula.js";
import { supportPage } from "./support.js";
import { dueReminders } from "./lib/calendar.js";

const app = $("#app");

function footer() {
  return html`<footer class="site-footer">
    <p>© ${config.owner.year} ${config.owner.name} · <a href="${waLink()}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp with ${config.owner.name}">${config.owner.phoneDisplay}</a></p>
    <p>Contact me for bugs and support.</p>
    <p class="footer-links"><a href="#/legal/disclaimer">Disclaimer</a> · <a href="#/legal/terms">Terms</a> · <a href="#/legal/privacy">Privacy</a> · <a href="#/support">Support Newly</a></p>
  </footer>`;
}

function stageSections() {
  const order = isBorn() ? ["baby", "doula", "journey", "calendar", "budget", "planner", "pregnancy", "settings"]
    : ["pregnancy", "doula", "planner", "budget", "baby", "journey", "calendar", "settings"];
  return order.map((id) => SECTIONS.find((s) => s.id === id));
}
const route = () => (location.hash || "").replace(/^#/, "") || "/";
const sectionOf = (r) => (r.startsWith("/help") || r.startsWith("/support") ? "settings" : r.startsWith("/legal") ? "settings" : r.split("/")[1]);
const defaultRoute = () => (isBorn() ? "#/baby" : "#/pregnancy");

function viewFor(r) {
  const parts = r.split("/"); const [, a, b] = parts;
  switch (a) {
    case "pregnancy": return pregnancyRoute(parts);
    case "doula": return doulaView();
    case "support": return supportPage();
    case "baby": return babyRoute(parts);
    case "calendar": return calendarView();
    case "settings": return settingsView();
    case "help": return helpView();
    case "legal": return legalView(b);
    case "planner": return plannerRoute(parts);
    case "budget": return budgetView();
    case "journey": return journeyRoute(parts);
    default: return null;
  }
}

function shell() {
  let r = route();
  const v = viewFor(r);
  if (!v) { location.replace(defaultRoute()); return html``; }
  const secs = stageSections(); const cur = sectionOf(r);
  const bottom = [secs[0], secs[1], isBorn() ? secs[2] : SECTIONS.find((s) => s.id === "planner"), SECTIONS.find((s) => s.id === "calendar")];
  const navItem = (s, cls = "") => html`<a class="nav-item ${cls} ${s.id === cur ? "active" : ""}" href="${s.route}" aria-label="${s.label}" ${s.id === cur ? raw('aria-current="page"') : ""}>${icon(s.icon, 22)}<span>${cls === "tab" ? s.short : s.label}</span></a>`;
  return html`<div class="shell">
    <aside class="sidebar"><a class="brand" href="${defaultRoute()}"><img src="icons/logo.svg" alt="Newly" width="150" height="131"/></a><nav aria-label="Main">${secs.map((s) => navItem(s))}</nav></aside>
    <div class="main-col">
      <header class="topbar"><a href="${defaultRoute()}" aria-label="Newly home"><img src="icons/logo-mark.svg" alt="" width="36" height="36"/></a><span class="brandword">Newly</span></header>
      <div id="banners" aria-live="polite">${state.banners.map((b) => html`<div class="banner"><div><strong>Reminder</strong><br>${b.event.title}<span class="muted small block">${b.event.date}${b.event.time ? " · " + b.event.time : ""}</span></div><button class="btn btn-small" data-action="dismiss-banner" data-key="${b.key}">Dismiss</button></div>`)}</div>
      <main id="view" tabindex="-1">${v}</main>${footer()}
    </div>
    <nav class="tabbar" aria-label="Main">${bottom.map((s) => navItem(s, "tab"))}<button class="nav-item tab ${!bottom.some((s) => s.id === cur) ? "active" : ""}" data-action="open-more">${icon("more", 22)}<span>More</span></button></nav>
  </div>`;
}

function render() {
  if (state.loading) return mount(app, html`<div class="splash"><img src="icons/logo-mark.svg" alt="Newly" width="96" height="96"/></div>`);
  let body;
  if (state.problem) body = setupNeededView(state.problem);
  else if (!state.user) {
    const r = route();
    body = r.startsWith("/legal") ? html`<div class="legal-wrap">${legalView(r.split("/")[2])}</div>` : authView();
    return mount(app, html`<div class="auth-wrap">${body}${footer()}</div>`);
  } else if (!isOnboarded()) {
    const r = route();
    body = r.startsWith("/legal") ? html`<div class="legal-wrap">${legalView(r.split("/")[2])}</div>` : onboardingView();
    return mount(app, html`<div class="auth-wrap">${body}${footer()}</div>`);
  } else return mount(app, shell());
  mount(app, html`<div class="auth-wrap">${body}${footer()}</div>`);
}

let lastRoute = null;
function draw() {
  render();
  const r = route();
  if (r !== lastRoute) { window.scrollTo(0, 0); lastRoute = r; const v = $("#view"); if (v) v.focus({ preventScroll: true }); }
  const t = { "/pregnancy": "My Pregnancy", "/baby": "My Baby", "/calendar": "My Calendar", "/settings": "Help & Settings", "/help": "Help", doula: "My Virtual Doula" }[r];
  document.title = (t ? t + " · " : "") + "Newly";
}
setRerender(draw);
window.addEventListener("hashchange", draw);

// ── Event delegation ──
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]"); if (!el || el.tagName === "INPUT") return;
  const fn = actions[el.dataset.action]; if (fn) fn(el, e);
});
document.addEventListener("change", (e) => { const el = e.target.closest("input[data-action],select[data-action]"); if (el && el.type !== "search" && actions[el.dataset.action]) actions[el.dataset.action](el, e); });
document.addEventListener("input", (e) => { const el = e.target.closest("input[data-action][type=search]"); if (el) actions[el.dataset.action](el, e); });
document.addEventListener("submit", (e) => {
  const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault();
  const fn = forms[f.dataset.form]; if (fn) fn(f);
});
actions["open-more"] = () => openDialog(html`<h2>All sections</h2><nav class="more-list" aria-label="All sections">${stageSections().map((s) => html`<a class="nav-item" href="${s.route}" data-close>${icon(s.icon, 22)}<span>${s.label}</span></a>`)}</nav><div class="row"><button class="btn grow" data-close>Close</button></div>`);
actions["dismiss-banner"] = (el) => { state.banners = state.banners.filter((b) => b.key !== el.dataset.key); draw(); };
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); state.installEvent = e; });

// ── Reminders (in-app, plus device notification when allowed) ──
const SHOWN = "newly-reminders-shown";
const loadShown = () => { try { return new Set(JSON.parse(localStorage.getItem(SHOWN) || "[]")); } catch { return new Set(); } };
function checkReminders() {
  if (!state.user || !isOnboarded()) return;
  const shown = loadShown();
  const due = dueReminders(state.events, new Date(), shown);
  if (!due.length) return;
  due.forEach((d) => {
    shown.add(d.key);
    if (!state.banners.some((b) => b.key === d.key)) state.banners.push(d);
    if (state.profile?.notify && "Notification" in window && Notification.permission === "granted") {
      try { new Notification("Newly reminder", { body: d.event.title, icon: "icons/icon-192.png" }); } catch {}
    }
  });
  try { localStorage.setItem(SHOWN, JSON.stringify([...shown].slice(-300))); } catch {}
  draw();
}
setInterval(checkReminders, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkReminders(); });

// ── Boot ──
async function onUser(user) {
  if (!user) { state.user = null; state.profile = null; state.events = []; state.data = {}; state.banners = []; state.cal = null; state.authView = "signin"; state.loading = false; return draw(); }
  state.user = user;
  try {
    state.profile = await state.backend.getProfile(user.uid);
    await loadAll();
  } catch (e) { console.error(e); toast("Could not load your information. Please check your connection.", "bad"); state.profile = state.profile || null; }
  state.loading = false;
  if (isOnboarded() && (!location.hash || location.hash === "#/")) location.replace(defaultRoute());
  draw(); checkReminders();
}

(async function boot() {
  draw();
  const { backend, problem } = await loadBackend();
  state.problem = problem || null;
  if (!backend) { state.loading = false; return draw(); }
  state.backend = backend;
  backend.onAuth(onUser);
})();

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

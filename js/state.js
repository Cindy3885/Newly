import { gestation, todayISO, lmpFromEdd } from "./lib/pregnancy.js";
import { newEventId } from "./lib/calendar.js";
import { toast } from "./ui.js";

export const state = {
  backend: null, user: null, profile: null, events: [], data: {}, loading: true, problem: null,
  authView: "signin", ob: { step: 0 }, cal: null, banners: [], installEvent: null,
};
export const actions = {}; // data-action handlers
export const forms = {};   // data-form handlers
let _rerender = () => {};
export const setRerender = (fn) => (_rerender = fn);
export const rerender = () => _rerender();

export const today = () => todayISO();
export const stage = () => state.profile?.stage || "pregnant";
export const isBorn = () => stage() === "born";
export const gest = () => (state.profile?.lmp ? gestation(state.profile.lmp, today()) : null);
export const firstName = () => (state.profile?.name || state.user?.name || "").trim().split(/\s+/)[0] || "";
export const isOnboarded = () => Boolean(state.profile && state.profile.acceptedTerms && state.profile.stage);

export async function saveProfile(patch) {
  state.profile = await state.backend.saveProfile(state.user.uid, patch);
  return state.profile;
}
export const COLS = ["events", "items", "budget", "log", "journal", "milestones", "names", "contractions"];
export const col = (name) => (name === "events" ? state.events : state.data[name] || (state.data[name] = []));
export async function loadAll() {
  for (const c of COLS) {
    const list = await state.backend.listCol(state.user.uid, c);
    if (c === "events") state.events = list; else state.data[c] = list;
  }
}
/** Save (create or update) one record in any collection. Returns the saved record. */
export async function saveDoc(name, obj) {
  const doc = { ...obj, id: obj.id || newEventId() };
  await state.backend.saveDoc(state.user.uid, name, doc);
  const list = col(name); const i = list.findIndex((x) => x.id === doc.id);
  if (i >= 0) list[i] = doc; else list.push(doc);
  return doc;
}
export async function removeDoc(name, id) {
  await state.backend.deleteDoc(state.user.uid, name, id);
  const kept = col(name).filter((x) => x.id !== id);
  if (name === "events") state.events = kept; else state.data[name] = kept;
}
export const saveEvent = (ev) => saveDoc("events", ev);
export const removeEvent = (id) => removeDoc("events", id);
export function eddOrLmp(method, date) {
  return method === "edd" ? { lmp: lmpFromEdd(date), edd: date } : { lmp: date, edd: null };
}

export function authMessage(e) {
  const c = e?.code || "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"].includes(c))
    return "That email and password do not match. Please try again, or reset your password.";
  if (c === "auth/email-already-in-use") return "An account with this email already exists. Try signing in, or reset your password.";
  if (c === "auth/weak-password") return "Please choose a password with at least 8 characters.";
  if (c === "auth/invalid-email") return "That email address does not look right.";
  if (c === "auth/too-many-requests") return "Too many attempts. Please wait a few minutes and try again, or reset your password.";
  if (c === "auth/network-request-failed") return "No internet connection. Please check your signal and try again.";
  if (c === "auth/operation-not-allowed") return "Email sign-in has not been switched on yet. The app owner needs to enable Email/Password in Firebase.";
  if (c === "permission-denied") return "Newly could not save that because of a permissions problem. Please contact support.";
  return "Something went wrong. Please try again.";
}

export async function busy(form, fn) {
  const btn = form.querySelector("button[type=submit]");
  const err = form.querySelector("[data-error]");
  if (err) err.textContent = "";
  if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = "Please wait…"; }
  try { await fn(); }
  catch (e) { console.warn(e); if (err) err.textContent = authMessage(e); else toast(authMessage(e), "bad"); }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = btn.dataset.label; } }
}
export const fieldError = (form, name, msg) => {
  const el = form.querySelector(`[data-error-for="${name}"]`); if (el) el.textContent = msg || "";
};
export function clearFieldErrors(form) { form.querySelectorAll("[data-error-for]").forEach((e) => (e.textContent = "")); }

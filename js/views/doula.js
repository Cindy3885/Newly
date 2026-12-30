import { html, $, formData } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, forms, rerender, gest, isBorn, today, firstName } from "../state.js";
import { answer, chips, referenceNotes } from "../lib/doula.js";
import { askAI, aiConfigured, aiBudgetLeft, aiCount, quotaHit } from "../lib/doulaai.js";
import { donateCard } from "../support.js";
import { saveProfile, busy } from "../state.js";
import { toast } from "../ui.js";
import { config } from "../config.js";
import { raw } from "../ui.js";
// Vicky, the Virtual Doula mascot (icons/doula.png). Falls back to the Newly logo mark if the image is missing.
export const avatar = (cls = "") => raw(`<img class="doula-avatar ${cls}" src="icons/doula.png" alt="Vicky, your Virtual Doula" width="64" height="64" onerror="this.onerror=null;this.src='icons/logo-mark.svg'">`);
import { safetyNote } from "../safety.js";
import { babyAge } from "../lib/pregnancy.js";

const chat = []; // lives only in memory for this visit; never saved or sent anywhere
const aiOn = () => aiConfigured() && state.profile?.doulaAI !== false;
const ctx = () => { const g = gest(); const born = isBorn(); return born ? { stage: "born", babyDays: babyAge(state.profile.birthDate, today()).days } : { stage: "pregnant", weeks: g?.weeks, days: g?.days, trimester: g?.trimester }; };

function renderBot(a) {
  if (a.quota) return html`<section class="card card-attn"><h2>The Virtual Doula's AI is resting</h2><p>The free daily allowance for AI answers has been used up, so the AI service is unavailable for now. <strong>Please check back tomorrow</strong> (it refreshes at 02:00 South African time). In the meantime I will keep answering from Newly's own library, below.</p>${donateCard()}</section>${renderBot({ ...a, quota: false })}`;
  if (a.pending) return html`<div class="msg bot" aria-busy="true">Thinking…</div>`;
  if (a.ai) return html`<div class="msg bot"><p>${a.text}</p><p class="src">AI-generated. It can be wrong. Please check anything important with your healthcare provider.</p>${a.links?.length ? html`<p class="small">${a.links.map((l) => html`<a class="chip" href="${l.route}">${l.label}</a> `)}</p>` : ""}</div>`;
  return html`${a.note ? html`<p class="src msg-note">${a.note}</p>` : ""}<div class="msg bot ${a.kind === "urgent" ? "urgent" : ""}">${a.kind === "urgent" ? html`<p><strong>Please get help now</strong></p>` : ""}
    ${a.blocks.map((b) => html`<div class="${b.urgent ? "notice notice-urgent" : ""}">${b.title ? html`<p><strong>${b.title}</strong></p>` : ""}${b.text ? html`<p>${b.text}</p>` : ""}${b.items ? html`<ul class="bullets">${b.items.map((i) => html`<li>${i}</li>`)}</ul>` : ""}</div>`)}
    ${a.kind === "urgent" ? html`<p><a href="tel:10177"><strong>Call 10177</strong></a> or <a href="tel:112"><strong>112</strong></a> from a cell phone.</p>` : ""}
    ${a.links?.length ? html`<p class="small">${a.links.map((l) => html`<a class="chip" href="${l.route}">${l.label}</a> `)}</p>` : ""}</div>`;
}

export function doulaView() {
  if (!state.profile?.doulaAck) return html`<h1 class="page-title">My Virtual Doula</h1><section class="card"><div class="doula-head">${avatar()}<h2>Before you start</h2></div>
    <p>The Virtual Doula gives general information and support. Please read this first.</p>
    <ul class="bullets"><li>It is <strong>not</strong> a doctor, midwife, nurse, psychologist or qualified doula, and it does <strong>not</strong> give medical advice, diagnosis or treatment.</li>
    <li>It is ${aiConfigured() ? "powered by AI, which" : "a computer program that"} can be wrong, incomplete or out of date. Always check anything important with a qualified healthcare professional.</li>
    <li>In an emergency, or if you are worried about yourself or your baby, <strong>call 10177 or 112, or go to an emergency unit</strong>. Do not wait for an app.</li>
    <li>To the extent permitted by law, ${config.owner.name} and Newly are not liable for any loss, injury or damage that results from using or relying on the Virtual Doula or any information in the app. See the <a href="#/legal/disclaimer">Disclaimer</a> and <a href="#/legal/terms">Terms of Use</a>.</li></ul>
    <form data-form="doula-ack" novalidate><label class="choice check"><input type="checkbox" name="agree" /><span>I have read this and I understand it.</span></label><p class="form-error" data-error role="alert"></p><button class="btn btn-primary btn-block" type="submit">Continue to the Virtual Doula</button></form></section>`;
  const c = ctx(); const g = gest();
  const where = c.stage === "born" ? `Your baby is ${babyAge(state.profile.birthDate, today()).days} days old.` : g ? `You are in week ${g.weeks}, day ${g.days} (trimester ${g.trimester}).` : "";
  return html`<div class="doula-head">${avatar()}<h1 class="page-title">My Virtual Doula</h1></div>
    <section class="card"><p>${firstName() ? "Hello " + firstName() + ". " : ""}I am Vicky, your Virtual Doula. I am here to help with everyday questions about ${c.stage === "born" ? "life with your newborn" : "pregnancy, birth and getting ready"}. ${where}</p>
      ${aiOn() ? html`<p class="muted small">I am an AI assistant. Your question, your pregnancy week (or baby's age) and a few notes from Newly's library are sent to a private AI service to write an answer. Your name and email are never sent. Please do not type names or ID numbers. If the AI is unavailable, I answer from Newly's library instead.</p>` : html`<p class="muted small">${aiConfigured() ? "The AI helper is switched off in Settings, so I answer from Newly's own library. Nothing you type leaves your device." : "I answer from Newly's own information library, and nothing you type leaves your device."} If I do not know something I will say so.</p>`}</section>
    ${safetyNote("doula")}
    <div class="chat" id="chat" aria-live="polite">${chat.map((m) => (m.me ? html`<div class="msg me">${m.text}</div>` : renderBot(m.a)))}</div>
    <p class="chips">${(chat.length ? chips(c).slice(0, 3) : chips(c)).map((q) => html`<button class="chip" data-action="doula-chip" data-q="${q}">${q}</button> `)}</p>
    <form class="chat-form" data-form="doula" novalidate><label class="sr" for="dq">Ask a question</label><textarea id="dq" name="q" rows="1" maxlength="400" placeholder="Ask a question, for example: heartburn at night"></textarea><button class="btn btn-primary" type="submit" aria-label="Ask">${icon("right", 22)}</button></form>
    ${chat.length ? html`<p class="center"><button class="btn btn-small" data-action="doula-clear">Clear conversation</button></p>` : ""}
    <section class="card"><h2>Browse topics</h2><div class="tile-grid">
      <a class="tile" href="#/pregnancy/guide"><strong>Week by week</strong><span>What is happening now</span></a><a class="tile" href="#/pregnancy/symptoms"><strong>Symptoms</strong><span>What helps, when to get help</span></a>
      <a class="tile" href="#/pregnancy/labour"><strong>Labour support</strong><span>Contraction timer</span></a><a class="tile" href="#/pregnancy/partner"><strong>Partner guide</strong><span>How to help</span></a>
      <a class="tile" href="#/baby/postpartum"><strong>After the birth</strong><span>Recovery and feeding</span></a><a class="tile" href="#/baby/development"><strong>Baby development</strong><span>The first year</span></a></div></section>`;
}
forms["doula-ack"] = (form) => { if (!formData(form).agree) return (form.querySelector("[data-error]").textContent = "Please tick the box to continue."); return busy(form, async () => { await saveProfile({ doulaAck: { at: new Date().toISOString(), version: config.termsVersion } }); rerender(); }); };
let busyAI = false;
async function ask(q) {
  const text = (q || "").trim(); if (!text || busyAI) return;
  const local = answer(text, ctx());
  chat.push({ me: true, text });
  if (local.kind === "urgent" || !aiOn()) { chat.push({ a: local }); }
  else if (quotaHit()) { chat.push({ a: { ...local, quota: true } }); }
  else if (aiBudgetLeft() <= 0) { chat.push({ a: { ...local, note: "You have used today's AI questions on this device. This answer comes from Newly's library." } }); }
  else {
    const slot = { a: { pending: true } }; chat.push(slot); busyAI = true; rerender();
    try {
      const history = chat.slice(0, -2).filter((m) => m.me || m.a?.ai).slice(-6).map((m) => (m.me ? { role: "user", text: m.text } : { role: "assistant", text: m.a.text }));
      const reply = await askAI({ question: text, history, ctx: ctx(), notes: referenceNotes(text), token: await state.backend.getToken() });
      aiCount(); slot.a = { ai: true, text: reply, links: local.kind === "answer" ? local.links.slice(0, 2) : [] };
    } catch (e) { console.warn("AI unavailable", e); if (e.code === "quota") slot.a = { ...local, quota: true }; else if (e.code === "rate") slot.a = { ...local, note: "You are asking very quickly. Please wait a little and try again. This answer comes from Newly's library." }; else slot.a = { ...local, note: "The AI helper is not available right now, so this answer comes from Newly's library." };
    }
    busyAI = false;
  }
  if (chat.length > 40) chat.splice(0, chat.length - 40);
  rerender(); setTimeout(() => { const el = $("#chat"); if (el) el.lastElementChild?.scrollIntoView({ block: "start", behavior: "smooth" }); }, 30);
}
forms.doula = (form) => { const q = formData(form).q; form.reset(); ask(q); };
actions["doula-chip"] = (el) => ask(el.dataset.q);
actions["doula-clear"] = () => { chat.length = 0; rerender(); };

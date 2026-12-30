import { html, toast } from "./ui.js";
import { actions } from "./state.js";
import { config } from "./config.js";

export const donateHref = () => config.donate?.url || `https://wa.me/${config.owner.whatsapp}?text=${encodeURIComponent("Hi Cindy, I would like to support Newly with a donation.")}`;
export const donateLabel = () => (config.donate?.url ? "Donate to Newly" : "Donate: message me on WhatsApp");

export const donateButton = () => html`<a class="btn btn-primary" href="${donateHref()}" target="_blank" rel="noopener">${donateLabel()}</a>`;

export function donateCard(why = "") {
  return html`<section class="card donate"><h2>Help keep Newly free</h2>
    ${why ? html`<p>${why}</p>` : ""}
    <p>Newly is built and run by one independent developer and is free for every parent. The Virtual Doula uses a free daily AI allowance, so it has limits. Donations let me move to a paid plan so the limits go away, and keep Newly free for everyone.</p>
    <p>${config.donate?.url ? "" : "Tap the button to message me on WhatsApp and I will reply with the ways you can donate."}</p>
    <p>${donateButton()}</p><p class="muted small">Donations are voluntary and do not buy any medical service or advice. Thank you for supporting independent software.</p></section>`;
}

// The address of the app being used right now (works on any host, ignores the page route).
export const appUrl = () => location.origin + location.pathname.replace(/index\.html$/, "");
const SHARE_TEXT = "I have been using Newly, a free pregnancy and new-parent app. Take a look:";
const enc = encodeURIComponent;
export const shareLinks = () => { const u = appUrl(); return {
  facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`,
  whatsapp: `https://wa.me/?text=${enc(SHARE_TEXT + " " + u)}`,
  linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}` }; };

export function shareCard() {
  const l = shareLinks(); const site = config.owner.website;
  return html`<section class="card share"><h2>Can't donate? You can still make a difference! ❤️</h2>
    <p>Not everyone is in a position to contribute financially, and that is absolutely okay.</p>
    <p>If you have found Newly useful, you can support us simply by helping spread the word.</p>
    <p>Share this application${site ? html` or <a href="${site}" target="_blank" rel="noopener">my portfolio</a>` : ""} with your friends, family, colleagues or on social media. You might know someone who could benefit from my services.</p>
    <p>Every share helps us reach someone new. Every recommendation makes a difference.</p>
    <p>Thank you for supporting independent software development and helping us grow! ❤️</p>
    <div class="row wrap share-btns"><a class="btn" href="${l.facebook}" target="_blank" rel="noopener">Share on Facebook</a>
      <a class="btn" href="${l.whatsapp}" target="_blank" rel="noopener">Share on WhatsApp</a>
      <a class="btn" href="${l.linkedin}" target="_blank" rel="noopener">Share on LinkedIn</a>
      <button class="btn" type="button" data-action="copy-link">Copy Link</button></div></section>`;
}
actions["copy-link"] = async () => {
  const u = appUrl();
  try { await navigator.clipboard.writeText(u); toast("Link copied"); }
  catch { const t = document.createElement("textarea"); t.value = u; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); toast("Link copied"); } catch { toast(u); } t.remove(); }
};

export function supportPage() {
  return html`<h1 class="page-title">Support Newly</h1>${donateCard()}${shareCard()}
    <section class="card"><h2>Other ways to help</h2><ul class="bullets"><li>Tell me about anything that is wrong or confusing, on WhatsApp: <a href="https://wa.me/${config.owner.whatsapp}" target="_blank" rel="noopener">${config.owner.phoneDisplay}</a>.</li></ul></section>`;
}

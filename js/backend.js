import { config, firebaseConfigured } from "./config.js";

const isLocalhost = ["localhost", "127.0.0.1"].includes(location.hostname);
export const devMode = isLocalhost && new URLSearchParams(location.search).get("backend") === "local";

/** Returns { backend, problem }. problem is set when Firebase has not been configured yet. */
export async function loadBackend() {
  if (devMode) { const m = await import("./backend-local.js"); await m.backend.init(); return { backend: m.backend }; }
  if (!firebaseConfigured()) return { backend: null, problem: "not-configured" };
  try {
    const m = await import("./backend-firebase.js");
    await m.backend.init();
    return { backend: m.backend };
  } catch (e) {
    console.error(e);
    return { backend: null, problem: "failed" };
  }
}

/** Tells the owner (by email) that someone registered. Never blocks or breaks sign-up. */
export async function notifyOwnerOfRegistration(user) {
  const e = config.emailjs;
  if (!(e.serviceId && e.templateId && e.publicKey)) return false;
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: e.serviceId, template_id: e.templateId, user_id: e.publicKey,
        template_params: {
          user_name: user.name || "(no name)",
          user_email: user.email,
          registered_at: new Date().toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" }),
        },
      }),
    });
    return res.ok;
  } catch { return false; }
}

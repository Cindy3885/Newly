// ─────────────────────────────────────────────────────────────────────────────
// Newly settings. Fill in the two blocks below once (see SETUP.md), then deploy.
// These values are NOT secrets: Firebase web keys and the EmailJS public key are
// designed to be in the browser. Your data is protected by firestore.rules and by
// the "authorised domains" lists in Firebase and EmailJS.
// ─────────────────────────────────────────────────────────────────────────────
export const config = {
  appName: "Newly",
  version: "1.0.0",

  // 1) Firebase (free Spark plan, no credit card): accounts, password reset, storage.
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: "",
  },

  // 2) EmailJS (free plan, no credit card): emails YOU when someone registers.
  emailjs: {
    serviceId: "",
    templateId: "",
    publicKey: "",
  },

  // 3) Virtual Doula AI (optional, free): the address of your Cloudflare Worker (see worker/README.md).
  //    Leave empty and the Virtual Doula answers from Newly's built-in library instead.
  doula: {
    endpoint: "",
  },

  // 4) Donations (optional). Paste a link to your donation page (for example PayFast, PayPal.me,
  //    Buy Me a Coffee or your own page). While this is empty the Donate buttons open WhatsApp to you instead.
  donate: {
    url: "",
  },

  owner: {
    name: "Cindy Swigelaar",
    website: "https://sites.google.com/view/cindy-swigelaar/", phoneDisplay: "+27 66 230 9214",
    whatsapp: "27662309214", // international format, digits only
    year: 2026,
  },

  defaultCurrency: "ZAR",
  termsVersion: "2026-12-28",
};

export const firebaseConfigured = () => Boolean(config.firebase.apiKey && config.firebase.projectId);
export const emailConfigured = () => Boolean(config.emailjs.serviceId && config.emailjs.templateId && config.emailjs.publicKey);

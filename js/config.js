
// ─────────────────────────────────────────────────────────────────────────────
// Newly settings. Fill in the EmailJS block below once (see SETUP.md).
// Firebase web configuration is designed to be public in browser applications.
// ─────────────────────────────────────────────────────────────────────────────
export const config = {
  appName: "Newly",
  version: "1.0.0",

  // 1) Firebase: accounts, password reset and Firestore.
  firebase: {
    apiKey: "AIzaSyAFq7OLlhVA7sZ8v93lPFzcyRiEZvA_rlM",
    authDomain: "newly-115e2.firebaseapp.com",
    projectId: "newly-115e2",
    appId: "1:148002065099:web:c6d48288a6d218535da94e",
  },

  // 2) EmailJS: registration notifications to the app owner.
  emailjs: {
    serviceId: "",
    templateId: "",
    publicKey: "",
  },

  // 3) Virtual Doula AI (optional): Cloudflare Worker address.
  doula: {
    endpoint: "",
  },

  // 4) Donations (optional).
  donate: {
    url: "",
  },

  owner: {
    name: "Cindy Swigelaar",
    website: "https://sites.google.com/view/cindy-swigelaar/",
    phoneDisplay: "+27 66 230 9214",
    whatsapp: "27662309214",
    year: 2026,
  },

  defaultCurrency: "ZAR",
  termsVersion: "2026-12-28",
};

export const firebaseConfigured = () =>
  Boolean(config.firebase.apiKey && config.firebase.projectId);

export const emailConfigured = () =>
  Boolean(
    config.emailjs.serviceId &&
    config.emailjs.templateId &&
    config.emailjs.publicKey
  );

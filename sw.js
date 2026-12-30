// Newly service worker: keeps the app shell available offline. It never caches API calls.
const CACHE = "newly-shell-v2";
const SHELL = ["./", "index.html", "css/styles.css", "manifest.webmanifest", "icons/logo.svg", "icons/logo-mark.svg", "icons/doula.png", "icons/icon-192.png",
  "js/app.js", "js/backend-firebase.js", "js/backend-local.js", "js/backend.js", "js/config.js", "js/content-library.js", "js/content-planner.js", "js/content-weeks.js", "js/content.js", "js/fmt.js", "js/formdlg.js", "js/icons.js", "js/legal.js", "js/lib/babylog.js", "js/lib/budget.js", "js/lib/calendar.js", "js/lib/contractions.js", "js/lib/doula.js", "js/lib/doulaai.js", "js/lib/journey.js", "js/lib/pdf.js", "js/lib/pregnancy.js", "js/lib/redflags.js", "js/lib/search.js", "js/lib/zip.js", "js/safety.js", "js/state.js", "js/support.js", "js/ui.js", "js/views/auth.js", "js/views/baby.js", "js/views/budget.js", "js/views/calendar.js", "js/views/dashboard.js", "js/views/doula.js", "js/views/journey.js", "js/views/planner.js", "js/views/pregnancy.js", "js/views/settings.js", "vendor/firebase.js",
  "fonts/nunito-sans-latin-wght-normal.woff2", "fonts/cormorant-garamond-latin-600-normal.woff2", "fonts/cormorant-garamond-latin-700-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // network first (so updates arrive), falling back to the cache when offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match("index.html"))));
});

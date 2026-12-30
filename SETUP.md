# Newly: setup guide (about 15 minutes, no credit card, no cost)

Newly is a static website. It needs three free things: **Firebase** (accounts, password reset and storage), **EmailJS** (emails you when someone registers) and **a place to host the files**.

## 1. Firebase (accounts, password reset, storage)
1. Go to <https://console.firebase.google.com>, click **Add project**, name it `newly`. Turn Google Analytics **off**.
2. **Build → Authentication → Get started → Email/Password → Enable → Save.**
3. **Build → Firestore Database → Create database.** Choose **Production mode** and the **africa-south1 (Johannesburg)** location if offered (it cannot be changed later).
4. In Firestore open the **Rules** tab, delete what is there, paste the whole contents of `firestore.rules`, click **Publish**.
5. **Project settings (cog) → General → Your apps → Web (`</>`)** → register an app called Newly (skip hosting for now). Copy `apiKey`, `authDomain`, `projectId` and `appId` into the `firebase` block of `js/config.js`.
6. **Authentication → Templates → Password reset → pencil icon**: set the sender name to *Newly* and tidy the subject. This is the email people receive when they tap *Forgot your password?*.
7. **Authentication → Settings → Authorised domains**: after step 3 below, add your live website address (for example `cindy3885.github.io`). Password-reset links and sign-in only work on listed domains.

Firebase's free *Spark* plan is enough and never asks for a card.

## 2. EmailJS (you are emailed when someone registers)
1. Create a free account at <https://www.emailjs.com>.
2. **Email Services → Add New Service** (Gmail is easiest) and connect your own email. Copy the **Service ID**.
3. **Email Templates → Create New Template.** Set **To email** to your own address. Subject: `New Newly registration: {{user_name}}`. Body:
   ```
   Someone just registered for Newly.
   Name: {{user_name}}
   Email: {{user_email}}
   Time: {{registered_at}}
   ```
   Save and copy the **Template ID**.
4. **Account → General**: copy your **Public Key**.
5. Paste the three values into the `emailjs` block of `js/config.js`.

The free plan allows 200 emails a month. If more than 200 people register in a month, the extra emails are not sent, but every registration is still recorded in Firebase (see below), so you never lose one. The public key is meant to be visible; because your template's "To" address is fixed to you, nobody can use it to email other people.

**Where else to see registrations:** Firebase console → **Authentication → Users** (everyone with an account) and **Firestore → `registrations`** (name, email and time).

## 3. Put Newly online (free)
**Option A: GitHub Pages** (you already have the `Newly` repository)
1. Upload everything in this folder to the repository (keep the folder structure).
2. **Settings → Pages →** Source: *Deploy from a branch*, branch `main`, folder `/ (root)` → Save.
3. Your site will be at `https://cindy3885.github.io/Newly/`. Add `cindy3885.github.io` to Firebase **Authorised domains** (step 1.7).

**Option B: Firebase Hosting** (no card on the Spark plan): install Node, then run `npm i -g firebase-tools`, `firebase login`, `firebase init hosting` (public directory: `.`, single-page app: **No**, do not overwrite index.html) and `firebase deploy`. The domain is authorised automatically.

## 4. The Virtual Doula's free AI (Cloudflare Workers AI)
The Virtual Doula works without this step: she answers from Newly's built-in library. This step adds free AI answers. See `worker/README.md` for the click-by-click steps. In short: make a free Cloudflare account (no card), deploy `worker/doula-worker.js`, then paste the Worker address into `doula.endpoint` in `js/config.js`.

## 5. Donate link
Paste your donation page address into `donate.url` in `js/config.js`. Until you do, the Donate buttons open a WhatsApp message to you.

## 6. Check it works
1. Open the site on your phone, tap **Create a free account**, register with a spare email.
2. You should receive the registration email within a minute (check spam the first time).
3. Sign out, tap **Forgot your password?**, and confirm the reset email arrives and the link works.
4. On Android Chrome use *Install app*; on iPhone use Safari → Share → *Add to Home Screen*.

## Good to know
- **Reminders** show when Newly is open. A website without a paid server cannot wake a closed app, and the Help page says so honestly.
- **Legal pages** (Disclaimer, Terms, Privacy) are drafts. Please have a South African lawyer review them before you promote Newly. The Privacy Policy already says your name and email are sent to EmailJS to notify you; if you change anything above, update it.
- **Updating the app:** change the files and re-upload. If users do not see the change, bump `CACHE` in `sw.js` (for example to `newly-shell-v3`).
- **Developer tests:** `node tests/lib.test.mjs` (date maths), and `python3 tests/e2e.py` with `python3 -m http.server 8765` running (full browser run-through on a phone-sized screen using a local test database).

## What is in Newly 1.0
My Pregnancy (week by week, symptoms, nutrition, appointments, birth prep, labour timer, partner), My Virtual Doula (Vicky), Baby Planner (essentials, shopping list, names, baby shower, birth checklist), My Budget, My Baby (daily log, development, vaccines, postpartum), My Journey (journal, moods, milestones, insights, keepsake PDF, exports), My Calendar, Help & Settings, Support page with sharing buttons.

Photos are saved reduced in size (about 100 to 150 KB each) because Firestore records are limited to 1 MB. Run the tests with `node tests/lib.test.mjs`, `node tests/worker.test.mjs` and, with `python3 -m http.server 8765` running, `python3 tests/e2e.py`, `e2e2.py`, `e2e3.py` and `e2e4.py`.

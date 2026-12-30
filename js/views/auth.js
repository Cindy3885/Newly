import { html, raw, toast, formData } from "../ui.js";
import { icon } from "../icons.js";
import { state, actions, forms, rerender, busy, fieldError, clearFieldErrors, saveProfile, authMessage, eddOrLmp, today } from "../state.js";
import { notifyOwnerOfRegistration } from "../backend.js";
import { config } from "../config.js";
import { validateLmp, validateEdd, validateBirthDate } from "../lib/pregnancy.js";

const pw = (id, autocomplete) => html`
  <div class="pw"><input id="${id}" name="password" type="password" autocomplete="${autocomplete}" required minlength="8" />
  <button type="button" class="pw-toggle" data-action="toggle-pw" aria-label="Show or hide password">${icon("eye", 20)}</button></div>`;

export function authView() {
  const v = state.authView;
  const logo = html`<img class="auth-logo" src="icons/logo.svg" alt="Newly" width="210" height="184" />`;
  if (v === "reset") return html`<section class="auth-card">${logo}
    <h1>Reset your password</h1><p class="muted">Enter your email and we will send you a link to choose a new password.</p>
    <form data-form="reset" novalidate>
      <label for="re">Email address</label><input id="re" name="email" type="email" autocomplete="email" required />
      <p class="form-error" data-error role="alert"></p><p class="form-ok" data-ok role="status"></p>
      <button class="btn btn-primary btn-block" type="submit">Send reset link</button>
    </form>
    <p class="auth-switch"><a href="#" data-action="auth-view" data-view="signin">Back to sign in</a></p></section>`;
  if (v === "signup") return html`<section class="auth-card">${logo}
    <h1>Create your free account</h1><p class="muted">One calm place for your pregnancy and your baby.</p>
    <form data-form="signup" novalidate>
      <label for="sn">Your first name</label><input id="sn" name="name" type="text" autocomplete="given-name" required maxlength="60" />
      <label for="se">Email address</label><input id="se" name="email" type="email" autocomplete="email" required />
      <label for="sp">Password <span class="hint">at least 8 characters</span></label>${pw("sp", "new-password")}
      <p class="form-error" data-error role="alert"></p>
      <button class="btn btn-primary btn-block" type="submit">Create account</button>
    </form>
    <p class="auth-switch">Already have an account? <a href="#" data-action="auth-view" data-view="signin">Sign in</a></p></section>`;
  return html`<section class="auth-card">${logo}
    <h1>Welcome back</h1><p class="muted">Sign in to continue.</p>
    <form data-form="signin" novalidate>
      <label for="ie">Email address</label><input id="ie" name="email" type="email" autocomplete="email" required />
      <label for="ip">Password</label>${pw("ip", "current-password")}
      <p class="form-error" data-error role="alert"></p>
      <button class="btn btn-primary btn-block" type="submit">Sign in</button>
    </form>
    <p class="auth-switch"><a href="#" data-action="auth-view" data-view="reset">Forgot your password?</a></p>
    <p class="auth-switch">New to Newly? <a href="#" data-action="auth-view" data-view="signup">Create a free account</a></p></section>`;
}

actions["auth-view"] = (el, e) => { e.preventDefault(); state.authView = el.dataset.view; rerender(); };
actions["toggle-pw"] = (el) => { const i = el.parentElement.querySelector("input"); i.type = i.type === "password" ? "text" : "password"; };

const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

forms.signin = (form) => {
  const d = formData(form);
  if (!emailOk(d.email || "")) return (form.querySelector("[data-error]").textContent = "Please enter a valid email address.");
  if (!d.password) return (form.querySelector("[data-error]").textContent = "Please enter your password.");
  // a fresh sign-in always lands on the home screen
  if (!location.hash.startsWith("#/legal")) history.replaceState(null, "", location.pathname + location.search);
  return busy(form, () => state.backend.signIn(d.email, d.password));
};

forms.signup = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]");
  const name = (d.name || "").trim();
  if (!name) return (err.textContent = "Please tell us your first name.");
  if (!emailOk(d.email || "")) return (err.textContent = "Please enter a valid email address.");
  if ((d.password || "").length < 8) return (err.textContent = "Please choose a password with at least 8 characters.");
  state.pendingName = name;
  return busy(form, async () => {
    const user = await state.backend.signUp(d.email, d.password, name);
    // Record the registration and tell the owner. Neither may ever block or break sign-up.
    const u = { ...user, name };
    state.backend.logRegistration(u).catch((e) => console.warn("registration log failed", e));
    notifyOwnerOfRegistration(u).then((ok) => { if (!ok) console.info("owner notification not sent"); });
  });
};

forms.reset = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]"); const ok = form.querySelector("[data-ok]");
  ok.textContent = "";
  if (!emailOk(d.email || "")) return (err.textContent = "Please enter a valid email address.");
  return busy(form, async () => {
    try { await state.backend.sendReset(d.email); }
    catch (e) { if (e.code !== "auth/user-not-found") throw e; }
    ok.textContent = "If an account exists for that email, a reset link is on its way. Please check your inbox and your spam folder.";
  });
};

// ───────────────────────── Onboarding ─────────────────────────
export function onboardingView() {
  const ob = state.ob; const step = ob.step || 0;
  const dots = html`<ol class="steps" aria-label="Setup progress">${[0, 1, 2].map((i) => html`<li class="${i === step ? "on" : i < step ? "done" : ""}"><span class="sr">Step ${i + 1}</span></li>`)}</ol>`;
  const head = html`<img class="auth-logo sm" src="icons/logo-mark.svg" alt="" width="64" height="64" />${dots}`;
  if (step === 0) return html`<section class="auth-card">${head}
    <h1>Welcome to Newly</h1><p class="muted">Let us set up your space. It takes about a minute.</p>
    <form data-form="ob0" novalidate>
      <label for="on">What should we call you?</label>
      <input id="on" name="name" type="text" value="${ob.name ?? state.pendingName ?? state.user?.name ?? ""}" maxlength="60" required autocomplete="given-name" />
      <fieldset><legend>Where are you right now?</legend>
        <label class="choice"><input type="radio" name="stage" value="pregnant" ${(ob.stage || "pregnant") === "pregnant" ? raw("checked") : ""}/> <span>I am pregnant</span></label>
        <label class="choice"><input type="radio" name="stage" value="born" ${ob.stage === "born" ? raw("checked") : ""}/> <span>My baby has arrived</span></label>
      </fieldset>
      <p class="form-error" data-error role="alert"></p>
      <button class="btn btn-primary btn-block" type="submit">Continue</button>
    </form></section>`;
  if (step === 1 && ob.stage === "born") return html`<section class="auth-card">${head}
    <h1>About your baby</h1><p class="muted">Congratulations! You can change any of this later.</p>
    <form data-form="ob1" novalidate>
      <label for="bn">Baby's name <span class="hint">optional</span></label><input id="bn" name="babyName" type="text" maxlength="60" value="${ob.babyName ?? ""}" />
      <label for="bd">Date of birth</label><input id="bd" name="birth" type="date" max="${today()}" value="${ob.birth ?? ""}" required />
      <p class="form-error" data-error role="alert"></p>
      <div class="row"><button class="btn" type="button" data-action="ob-back">Back</button><button class="btn btn-primary grow" type="submit">Continue</button></div>
    </form></section>`;
  if (step === 1) return html`<section class="auth-card">${head}
    <h1>Your pregnancy dates</h1><p class="muted">We use standard date calculations to work out your week and due date. They are estimates, not guarantees.</p>
    <form data-form="ob1" novalidate>
      <fieldset><legend>Which date do you know?</legend>
        <label class="choice"><input type="radio" name="method" value="lmp" ${(ob.method || "lmp") === "lmp" ? raw("checked") : ""} data-action="ob-method"/> <span>First day of my last period</span></label>
        <label class="choice"><input type="radio" name="method" value="edd" ${ob.method === "edd" ? raw("checked") : ""} data-action="ob-method"/> <span>My estimated due date (for example from a scan)</span></label>
      </fieldset>
      <label for="od" id="odl">${(ob.method || "lmp") === "edd" ? "Estimated due date" : "First day of last period"}</label>
      <input id="od" name="date" type="date" value="${ob.date ?? ""}" required />
      <p class="form-error" data-error role="alert"></p>
      <div class="row"><button class="btn" type="button" data-action="ob-back">Back</button><button class="btn btn-primary grow" type="submit">Continue</button></div>
    </form></section>`;
  return html`<section class="auth-card">${head}
    <h1>One last thing</h1><p class="muted">Newly is here to inform and organise. It is not a replacement for your healthcare team.</p>
    <form data-form="ob2" novalidate>
      <p class="notice notice-urgent"><strong>Emergency?</strong> Call <a href="tel:10177">10177</a> or <a href="tel:112">112</a> from a cell phone, or go to your nearest emergency unit.</p>
      <label class="choice check"><input type="checkbox" name="agree" required />
        <span>I have read and accept the <a href="#/legal/terms" target="_blank" rel="noopener">Terms of Use</a> and <a href="#/legal/privacy" target="_blank" rel="noopener">Privacy Policy</a>, and I understand the medical limits in the <a href="#/legal/disclaimer" target="_blank" rel="noopener">Disclaimer</a>: Newly does not give medical advice and is not an emergency service.</span></label>
      <p class="form-error" data-error role="alert"></p>
      <div class="row"><button class="btn" type="button" data-action="ob-back">Back</button><button class="btn btn-primary grow" type="submit">Start using Newly</button></div>
    </form></section>`;
}

actions["ob-back"] = () => { state.ob.step = Math.max(0, (state.ob.step || 0) - 1); rerender(); };
actions["ob-method"] = (el) => { state.ob.method = el.value; const l = document.getElementById("odl"); if (l) l.textContent = el.value === "edd" ? "Estimated due date" : "First day of last period"; };

forms.ob0 = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]");
  if (!(d.name || "").trim()) return (err.textContent = "Please tell us what to call you.");
  state.ob = { ...state.ob, name: d.name.trim(), stage: d.stage || "pregnant", step: 1 }; rerender();
};
forms.ob1 = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]");
  if (state.ob.stage === "born") {
    const m = validateBirthDate(d.birth, today()); if (m) return (err.textContent = m);
    state.ob = { ...state.ob, babyName: (d.babyName || "").trim(), birth: d.birth, step: 2 };
  } else {
    const method = d.method || "lmp";
    const m = method === "edd" ? validateEdd(d.date, today()) : validateLmp(d.date, today());
    if (m) return (err.textContent = m);
    state.ob = { ...state.ob, method, date: d.date, step: 2 };
  }
  rerender();
};
forms.ob2 = (form) => {
  const d = formData(form); const err = form.querySelector("[data-error]");
  if (!d.agree) return (err.textContent = "Please tick the box to continue.");
  const ob = state.ob;
  return busy(form, async () => {
    const base = { name: ob.name, stage: ob.stage, currency: config.defaultCurrency, notify: false, createdAt: new Date().toISOString(),
      acceptedTerms: { version: config.termsVersion, at: new Date().toISOString() } };
    const data = ob.stage === "born"
      ? { ...base, birthDate: ob.birth, babyName: ob.babyName || "" }
      : { ...base, ...Object.fromEntries(Object.entries(eddOrLmp(ob.method, ob.date)).filter(([, v]) => v)), dateSource: ob.method };
    await saveProfile(data);
    state.ob = { step: 0 };
    location.hash = ob.stage === "born" ? "#/baby" : "#/pregnancy";
    toast("You are all set. Welcome to Newly!");
    rerender();
  });
};

export function setupNeededView(problem) {
  return html`<section class="auth-card"><img class="auth-logo sm" src="icons/logo-mark.svg" alt="" width="64" height="64" />
    ${problem === "failed"
      ? html`<h1>Newly could not start</h1><p>Something went wrong while connecting. Please check your internet connection and refresh the page. If it keeps happening, contact support.</p>`
      : html`<h1>Almost ready</h1><p>Newly has not been connected to its account service yet.</p>
        <p class="notice"><strong>App owner:</strong> open <code>js/config.js</code>, paste in your Firebase details and follow <code>SETUP.md</code>. It takes about 10 minutes and costs nothing.</p>`}
  </section>`;
}

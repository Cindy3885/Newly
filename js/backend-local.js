// Test-only backend that keeps everything in localStorage. It is only ever used on
// localhost (see backend.js) so automated tests can run without a Firebase project.
const K = "newly-dev-db";
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || { users: {}, session: null, registrations: [], resets: [] }; } catch { return { users: {}, session: null, registrations: [], resets: [] }; } };
const write = (db) => localStorage.setItem(K, JSON.stringify(db));
let listener = null;
const pub = (u) => (u ? { uid: u.uid, email: u.email, name: u.name } : null);
const err = (code, message) => Object.assign(new Error(message || code), { code });

export const backend = {
  kind: "local",
  async init() {},
  onAuth(cb) { listener = cb; setTimeout(() => { const db = read(); cb(pub(db.users[db.session])); }, 0); },
  async signUp(email, password, name) {
    const db = read(); email = email.trim().toLowerCase();
    if (Object.values(db.users).some((u) => u.email === email)) throw err("auth/email-already-in-use");
    const uid = "u" + Date.now().toString(36);
    db.users[uid] = { uid, email, password, name, profile: null, cols: {} };
    db.session = uid; write(db); listener && listener(pub(db.users[uid]));
    return pub(db.users[uid]);
  },
  async signIn(email, password) {
    const db = read(); email = email.trim().toLowerCase();
    const u = Object.values(db.users).find((x) => x.email === email);
    if (!u || u.password !== password) throw err("auth/invalid-credential");
    db.session = u.uid; write(db); listener && listener(pub(u)); return pub(u);
  },
  async getToken() { return "dev-token"; },
  async signOut() { const db = read(); db.session = null; write(db); listener && listener(null); },
  async sendReset(email) { const db = read(); db.resets.push(email.trim().toLowerCase()); write(db); },
  async getProfile(uid) { return read().users[uid]?.profile || null; },
  async saveProfile(uid, data) { const db = read(); db.users[uid].profile = { ...(db.users[uid].profile || {}), ...data }; write(db); return db.users[uid].profile; },
  async listCol(uid, col) { return Object.values(read().users[uid].cols?.[col] || {}); },
  async saveDoc(uid, col, obj) { const db = read(); const u = db.users[uid]; u.cols = u.cols || {}; u.cols[col] = u.cols[col] || {}; u.cols[col][obj.id] = obj; write(db); },
  async deleteDoc(uid, col, id) { const db = read(); const c = db.users[uid].cols?.[col]; if (c) delete c[id]; write(db); },
  async logRegistration(user) { const db = read(); db.registrations.push({ uid: user.uid, email: user.email, name: user.name, at: Date.now() }); write(db); },
  async deleteAccount(uid, password) {
    const db = read(); if (db.users[uid].password !== password) throw err("auth/wrong-password");
    delete db.users[uid]; db.session = null; write(db); listener && listener(null);
  },
};

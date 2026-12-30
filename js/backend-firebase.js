import { config } from "./config.js";
import * as fb from "../vendor/firebase.js";

let app, auth, db, listener;
const pub = (u) => (u ? { uid: u.uid, email: u.email, name: u.displayName || "" } : null);
const userDoc = (uid) => fb.doc(db, "users", uid);
const colRef = (uid, col) => fb.collection(db, "users", uid, col);
export const COLS = ["events", "items", "budget", "log", "journal", "milestones", "names", "contractions"];

export const backend = {
  kind: "firebase",
  async init() {
    app = fb.initializeApp(config.firebase);
    auth = fb.getAuth(app);
    // Offline cache so the app keeps working with a weak signal.
    try {
      db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
    } catch {
      db = fb.initializeFirestore(app, {});
    }
  },
  onAuth(cb) { listener = cb; fb.onAuthStateChanged(auth, (u) => cb(pub(u))); },
  async signUp(email, password, name) {
    const cred = await fb.createUserWithEmailAndPassword(auth, email.trim(), password);
    await fb.updateProfile(cred.user, { displayName: name });
    return pub({ ...cred.user, displayName: name });
  },
  async signIn(email, password) { const c = await fb.signInWithEmailAndPassword(auth, email.trim(), password); return pub(c.user); },
  async getToken() { return auth.currentUser ? auth.currentUser.getIdToken() : ""; },
  async signOut() { await fb.signOut(auth); },
  async sendReset(email) { await fb.sendPasswordResetEmail(auth, email.trim()); },
  async getProfile(uid) { const s = await fb.getDoc(userDoc(uid)); return s.exists() ? s.data() : null; },
  async saveProfile(uid, data) { await fb.setDoc(userDoc(uid), data, { merge: true }); const s = await fb.getDoc(userDoc(uid)); return s.data(); },
  async listCol(uid, col) { const s = await fb.getDocs(colRef(uid, col)); return s.docs.map((d) => d.data()); },
  async saveDoc(uid, col, obj) { await fb.setDoc(fb.doc(db, "users", uid, col, obj.id), obj); },
  async deleteDoc(uid, col, id) { await fb.deleteDoc(fb.doc(db, "users", uid, col, id)); },
  async logRegistration(user) {
    await fb.setDoc(fb.doc(db, "registrations", user.uid), { email: user.email, name: user.name, createdAt: fb.serverTimestamp() });
  },
  async deleteAccount(uid, password) {
    const u = auth.currentUser;
    await fb.reauthenticateWithCredential(u, fb.EmailAuthProvider.credential(u.email, password));
    // delete every document in every collection (batches of up to 400)
    const refs = [];
    for (const col of COLS) { const s = await fb.getDocs(colRef(uid, col)); s.docs.forEach((d) => refs.push(d.ref)); }
    refs.push(userDoc(uid), fb.doc(db, "registrations", uid));
    for (let i = 0; i < refs.length; i += 400) {
      const batch = fb.writeBatch(db); refs.slice(i, i + 400).forEach((r) => batch.delete(r)); await batch.commit();
    }
    await fb.deleteUser(u);
  },
};

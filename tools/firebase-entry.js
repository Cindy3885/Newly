export { initializeApp } from "firebase/app";
export {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, onAuthStateChanged, updateProfile, deleteUser,
  reauthenticateWithCredential, EmailAuthProvider
} from "firebase/auth";
export {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, deleteDoc, collection, getDocs, serverTimestamp, writeBatch
} from "firebase/firestore";

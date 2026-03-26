import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase, ref, get, set, push, update, remove } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

let firebaseApp = null;
let firebaseDb = null;
let firebaseConfig = null;

async function loadFirebaseConfig() {
  try {
    const response = await fetch('/api/firebase/config', { credentials: 'same-origin' });
    const data = await response.json();
    if (data && data.success && data.config) return data.config;
  } catch (error) {
    console.warn('Unable to load Firebase config from backend.', error);
  }
  return null;
}

function requireDb() {
  if (!firebaseDb) throw new Error('Firebase is not available.');
  return firebaseDb;
}

async function readPath(path) {
  const snapshot = await get(ref(requireDb(), path));
  return snapshot.exists() ? snapshot.val() : null;
}

async function writePath(path, value) {
  await set(ref(requireDb(), path), value);
}

async function updatePath(path, value) {
  await update(ref(requireDb(), path), value);
}

async function pushPath(path, value) {
  const createdRef = push(ref(requireDb(), path));
  await set(createdRef, value);
  return createdRef.key;
}

async function removePath(path) {
  await remove(ref(requireDb(), path));
}

async function initFirebaseClient() {
  firebaseConfig = await loadFirebaseConfig();
  if (!firebaseConfig) {
    window.FirebaseClient = { app: null, db: null, config: null, available: false, readPath, writePath, updatePath, pushPath, removePath };
    return;
  }

  try {
    firebaseApp = initializeApp(firebaseConfig);
    firebaseDb = getDatabase(firebaseApp);
    window.FirebaseClient = { app: firebaseApp, db: firebaseDb, config: firebaseConfig, available: true, readPath, writePath, updatePath, pushPath, removePath };
  } catch (error) {
    console.warn('Firebase initialization failed.', error);
    window.FirebaseClient = { app: null, db: null, config: firebaseConfig, available: false, readPath, writePath, updatePath, pushPath, removePath };
  }
}

await initFirebaseClient();

export { firebaseApp, firebaseDb, firebaseConfig, readPath, writePath, updatePath, pushPath, removePath };

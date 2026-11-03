import { initializeApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  indexedDBLocalPersistence,
  signInAnonymously,
  connectAuthEmulator,
  signInWithCustomToken,
  signOut,
  type User,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
const env = import.meta.env;
// Existing project public web configuration retained. These are not admin credentials.
const app = initializeApp({
  apiKey:
    env.VITE_FIREBASE_API_KEY || "AIzaSyBZbzVsL1j7JrbtlZxwDE3TCd0T9DrMlok",
  authDomain:
    env.VITE_FIREBASE_AUTH_DOMAIN || "mafia-companion-7255.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "mafia-companion-7255",
  appId:
    env.VITE_FIREBASE_APP_ID || "1:415960013503:web:25ee0c0f6a7fa651bec40a",
});
export const auth = getAuth(app),
  db = getFirestore(app);
if (env.VITE_USE_EMULATORS === "true") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8085);
}
let identityPromise: Promise<User> | undefined;
export function initializeIdentity(): Promise<User> {
  if (identityPromise) return identityPromise;
  identityPromise = (async () => {
    await setPersistence(auth, indexedDBLocalPersistence);
    async function init() {
      await auth.authStateReady();
      if (!auth.currentUser) await signInAnonymously(auth);
      if (!auth.currentUser)
        throw Error("Could not restore your player identity.");
      return auth.currentUser;
    }
    return navigator.locks
      ? navigator.locks.request("mafia-night-auth", init)
      : init();
  })().catch((error: unknown) => {
    identityPromise = undefined;
    const code = (error as { code?: string })?.code;
    if (
      code === "auth/operation-not-allowed" ||
      code === "auth/configuration-not-found"
    ) {
      throw Error(
        "Guest sign-in is not enabled yet. The host needs to enable Anonymous sign-in in Firebase Authentication (free).",
      );
    }
    if (code === "auth/network-request-failed") {
      throw Error(
        "Could not connect to guest sign-in. Check your connection and try again.",
      );
    }
    throw error instanceof Error
      ? error
      : Error(
          "Could not restore your player identity. Please reload and try again.",
        );
  });
  return identityPromise;
}
export async function command(data: Record<string, unknown>) {
  const user = auth.currentUser || (await initializeIdentity());
  const start = Date.now();
  const payload = { ...data, requestId: crypto.randomUUID() };
  const response = await fetch("/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await user.getIdToken()}`,
    },
    body: JSON.stringify(payload),
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw Error(
      "The game server is temporarily unavailable. Please try again shortly.",
    );
  }
  const body = await response.json();
  if (!response.ok || body.error)
    throw Error(body.error?.message || "Could not reach the game server.");
  const value = body.result as Record<string, any>;
  if (value.serverNow) clockOffset = value.serverNow - (start + Date.now()) / 2;
  return value;
}
export let clockOffset = 0;

export async function signInOwner(password: string) {
  await setPersistence(auth, indexedDBLocalPersistence);
  const response = await fetch("/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "ownerLogin", password }),
  });
  const body = await response.json();
  if (!response.ok || body.error)
    throw Error(body.error?.message || "Could not log in.");
  const result = await signInWithCustomToken(auth, body.result.token);
  identityPromise = Promise.resolve(result.user);
  return result.user;
}
export async function signOutOwner() {
  identityPromise = undefined;
  await signOut(auth);
  return initializeIdentity();
}

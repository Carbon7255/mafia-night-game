import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
export function adminServices() {
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator && process.env.VERCEL)
    throw new Error("Emulators must never be enabled on Vercel.");
  if (!getApps().length) {
    if (emulator) {
      if (process.env.FIREBASE_PROJECT_ID !== "demo-mafia-night")
        throw new Error("Local emulators require the demo project.");
      initializeApp({ projectId: "demo-mafia-night" });
    } else {
      const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      if (!json)
        throw new Error(
          "Add the private FIREBASE_SERVICE_ACCOUNT_JSON environment variable in Vercel, then redeploy.",
        );
      const service = JSON.parse(json);
      const projectId =
        process.env.FIREBASE_PROJECT_ID || "mafia-companion-7255";
      if (service.project_id !== projectId)
        throw new Error(
          "Firebase service account project does not match the configured project.",
        );
      initializeApp({ credential: cert(service), projectId });
    }
  }
  return { db: getFirestore(), auth: getAuth() };
}

import type { Firestore } from "firebase-admin/firestore";
import { GameError } from "./errors.js";

// The configuration is provisioned with Admin credentials, never by a browser.
export async function ownerUid(db: Firestore): Promise<string | null> {
  const value = (await db.doc("config/owner").get()).data()?.uid;
  return typeof value === "string" && value.length > 0 ? value : null;
}
export function requireOwner(uid: string, owner: string | null) {
  if (!owner || uid !== owner)
    throw new GameError(
      "permission-denied",
      "Only the owner can manage games.",
    );
}

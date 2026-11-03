import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import type { Auth, DecodedIdToken } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { GameError } from "./errors.js";
const derive = promisify(scrypt);
export async function passwordRecord(password: string) {
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 128
  )
    throw new GameError(
      "invalid-argument",
      "Use a password between 10 and 128 characters.",
    );
  const salt = randomBytes(32).toString("hex");
  const key = (await derive(password, salt, 64)) as Buffer;
  return {
    salt,
    hash: key.toString("hex"),
    session: randomBytes(32).toString("hex"),
  };
}
export async function passwordMatches(password: unknown, record: any) {
  if (
    typeof password !== "string" ||
    password.length > 128 ||
    !record?.salt ||
    !/^[a-f0-9]{128}$/.test(record?.hash)
  )
    return false;
  const key = (await derive(password, record.salt, 64)) as Buffer;
  return timingSafeEqual(key, Buffer.from(record.hash, "hex"));
}
// Transactional limits persist across Vercel instances. Never store raw IPs.
export async function limitAttempts(
  db: Firestore,
  address: string,
  action: string,
) {
  const window = Math.floor(Date.now() / 900000);
  const id = createHash("sha256")
    .update(`${action}:${address}:${window}`)
    .digest("hex");
  const ref = db.doc(`ownerAttempts/${id}`);
  const allowed = await db.runTransaction(async (tx) => {
    const count = (await tx.get(ref)).data()?.count || 0;
    if (count >= 10) return false;
    tx.set(ref, { count: count + 1, expires: new Date((window + 2) * 900000) });
    return true;
  });
  if (!allowed)
    throw new GameError(
      "resource-exhausted",
      "Too many attempts. Try again in 15 minutes.",
    );
}
export async function checkOwnerSession(
  db: Firestore,
  identity: DecodedIdToken,
) {
  const owner = (await db.doc("config/owner").get()).data()?.uid;
  if (identity.uid !== owner) return;
  const record = (await db.doc("config/ownerAuth").get()).data();
  if (record && identity.ownerSession !== record.session)
    throw new GameError(
      "unauthenticated",
      "Your owner session ended. Please log in again.",
    );
}
export async function ownerLogin(
  db: Firestore,
  auth: Auth,
  password: unknown,
  address: string,
) {
  await limitAttempts(db, address, "login");
  const [owner, config] = await Promise.all([
    db.doc("config/owner").get(),
    db.doc("config/ownerAuth").get(),
  ]);
  const record = config.data();
  if (!owner.data()?.uid || !(await passwordMatches(password, record)))
    throw new GameError(
      "unauthenticated",
      "Incorrect password or owner access is not configured.",
    );
  return {
    token: await auth.createCustomToken(owner.data()!.uid, {
      ownerSession: record!.session,
    }),
  };
}
export async function changeOwnerPassword(
  db: Firestore,
  identity: DecodedIdToken,
  data: any,
  address: string,
) {
  await checkOwnerSession(db, identity);
  const ownerRef = db.doc("config/owner");
  const ref = db.doc("config/ownerAuth");
  if ((await ownerRef.get()).data()?.uid !== identity.uid)
    throw new GameError("permission-denied", "Owner only.");
  await limitAttempts(db, address, "change");
  const previous = (await ref.get()).data();
  if (!(await passwordMatches(data.currentPassword, previous)))
    throw new GameError("unauthenticated", "Current password is incorrect.");
  if (data.newPassword !== data.confirmPassword)
    throw new GameError("invalid-argument", "The new passwords do not match.");
  const next = await passwordRecord(data.newPassword);
  await db.runTransaction(async (tx) => {
    const [current, owner] = await Promise.all([tx.get(ref), tx.get(ownerRef)]);
    if (
      owner.data()?.uid !== identity.uid ||
      current.data()?.session !== previous!.session
    )
      throw new GameError(
        "unauthenticated",
        "Owner access changed. Log in again.",
      );
    tx.set(ref, { ...next, changed: Date.now() });
  });
  // The rotated session is also checked by the API and Firestore rules, so
  // revocation is immediate even for an otherwise unexpired one-hour ID token.
  // Custom-token refreshes retain their original generation. Rotating it
  // revokes their API and Firestore access without granting this server broad
  // Firebase user-administration permissions.
  return { signedOut: true };
}

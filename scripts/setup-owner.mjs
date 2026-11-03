// Administrative, local-only setup. No public endpoint can designate an owner.
import { createRequire } from "node:module";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
const require = createRequire(import.meta.url);
const cliAuth = require("firebase-tools/lib/auth.js");
const project = "mafia-companion-7255";
const resetting = process.argv.includes("--reset");
const account = cliAuth.getGlobalDefaultAccount();
if (!account) throw Error("First sign in using the Firebase CLI as a project administrator.");
const token = await cliAuth.getAccessToken(account.tokens.refresh_token, ["https://www.googleapis.com/auth/cloud-platform", "https://www.googleapis.com/auth/firebase"]);
async function request(url, method = "GET", body) {
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token.access_token}`, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const j = await r.json();
  if (!r.ok && r.status !== 404) throw Error(`Administrative request failed (${r.status}): ${j.error?.status || "unknown"}`);
  return r.status === 404 ? null : j;
}
const root = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const previous = await request(`${root}/config/owner`);
const existing = await request(`${root}/config/ownerAuth`);
if (existing && !resetting) throw Error("Password already configured. Use Settings, or explicitly pass --reset for administrator recovery.");
let uid = previous?.fields?.uid?.stringValue;
if (uid) {
  const record = await request(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts:lookup`, "POST", { localId: [uid] });
  const user = record?.users?.[0];
  if (!user || user.disabled || (!user.email && !user.customAuth)) throw Error("Existing owner must be verified as a permanent account. Existing configuration was preserved.");
}
console.log("Verified project administrator. Enter owner password (input hidden):");
const password = await new Promise((resolve, reject) => {
  let input = "";
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.setEncoding("utf8"); process.stdin.resume();
  function done() { if (process.stdin.isTTY) process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off("data", onData); }
  function onData(chunk) {
    if (chunk.includes("\u0003")) { done(); reject(Error("Cancelled")); return; }
    for (const ch of chunk) {
      if (ch === "\r" || ch === "\n") { done(); resolve(input); return; }
      if (ch === "\u007f" || ch === "\b") input = input.slice(0, -1); else input += ch;
    }
  }
  process.stdin.on("data", onData);
});
if (password.length < 10 || password.length > 128) throw Error("Use 10–128 characters.");
const salt = randomBytes(32).toString("hex");
const hash = (await promisify(scryptCallback)(password, salt, 64)).toString("hex");
const session = randomBytes(32).toString("hex");
if (!uid) {
  uid = `mafia-owner-${randomBytes(12).toString("hex")}`;
  await request(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts`, "POST", { localId: uid, displayName: "Mafia Night Owner" });
}
// Compare-and-swap: never overwrite an owner configuration changed during setup.
await request(`${root}:commit`, "POST", { writes: [
  { update: { name: `${root.replace("https://firestore.googleapis.com/v1/", "")}/config/owner`, fields: { uid: { stringValue: uid } } }, currentDocument: previous ? { updateTime: previous.updateTime } : { exists: false } },
  { update: { name: `${root.replace("https://firestore.googleapis.com/v1/", "")}/config/ownerAuth`, fields: { salt: { stringValue: salt }, hash: { stringValue: hash }, session: { stringValue: session }, changed: { integerValue: String(Date.now()) } } }, currentDocument: existing ? { updateTime: existing.updateTime } : { exists: false } },
] });
console.log("Owner password configured. No password, hash, or token was written to disk or printed.");

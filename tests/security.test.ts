import { beforeAll, afterAll, it, expect } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, collection, getDocs } from "firebase/firestore";
import { readFileSync } from "node:fs";
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-mafia-night",
    firestore: {
      host: "127.0.0.1",
      port: 8085,
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "roomsV2", "ABC234"), { phase: "night" });
    await setDoc(doc(db, "roomsV2", "ABC234", "members", "alice"), {
      seat: "a",
    });
    await setDoc(doc(db, "roomsV2", "ABC234", "private", "alice"), {
      role: "Godfather",
    });
    await setDoc(doc(db, "gamesV2", "ABC234"), { secret: true });
    await setDoc(doc(db, "usersV2", "alice"), { active: "ABC234" });
    await setDoc(doc(db, "config", "owner"), { uid: "alice" });
  });
});
afterAll(async () => {
  await env.cleanup();
});
it("members read public room and their own private role", async () => {
  const db = env.authenticatedContext("alice").firestore();
  await assertSucceeds(getDoc(doc(db, "roomsV2", "ABC234")));
  await assertSucceeds(
    getDoc(doc(db, "roomsV2", "ABC234", "private", "alice")),
  );
});
it("unrelated authenticated users cannot see public room or private roles", async () => {
  const db = env.authenticatedContext("bob").firestore();
  await assertFails(getDoc(doc(db, "roomsV2", "ABC234")));
  await assertFails(getDoc(doc(db, "roomsV2", "ABC234", "private", "alice")));
});
it("even the host cannot read authoritative secrets or enumerate seats", async () => {
  const db = env.authenticatedContext("alice").firestore();
  await assertFails(getDoc(doc(db, "gamesV2", "ABC234")));
  await assertFails(getDocs(collection(db, "roomsV2", "ABC234", "private")));
});
it("clients cannot write room, roles, membership, profile indexes or legacy state", async () => {
  const db = env.authenticatedContext("alice").firestore();
  for (const path of [
    "roomsV2/ABC234",
    "roomsV2/ABC234/private/alice",
    "roomsV2/ABC234/members/alice",
    "usersV2/alice",
    "rooms/ABC234",
    "config/owner",
    "mediaLocks/ABC234",
  ])
    await assertFails(setDoc(doc(db, path), { role: "Town" }));
});
it("owner configuration is private and even the owner cannot change it from a browser", async () => {
  const owner = env.authenticatedContext("alice").firestore();
  const guest = env.authenticatedContext("bob").firestore();
  await assertSucceeds(getDoc(doc(owner, "config", "owner")));
  await assertFails(getDoc(doc(guest, "config", "owner")));
  await assertFails(setDoc(doc(owner, "config", "owner"), { uid: "bob" }));
  await assertFails(setDoc(doc(guest, "config", "owner"), { uid: "bob" }));
  await assertFails(getDoc(doc(owner, "mediaLocks", "ABC234")));
});
it("unauthenticated users cannot read rooms or indexes", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "roomsV2", "ABC234")));
  await assertFails(getDoc(doc(db, "usersV2", "alice")));
});
it("revoking membership invalidates old private access immediately", async () => {
  const db = env.authenticatedContext("alice").firestore();
  const { deleteDoc } = await import("firebase/firestore");
  await env.withSecurityRulesDisabled(async (c) =>
    deleteDoc(doc(c.firestore(), "roomsV2", "ABC234", "members", "alice")),
  );
  await assertFails(getDoc(doc(db, "roomsV2", "ABC234", "private", "alice")));
});

it("password hashes, throttles, deletion jobs and reserved codes cannot be read or modified by browsers", async () => {
  const db = env.authenticatedContext("alice").firestore();
  for (const path of [
    "config/ownerAuth",
    "ownerAttempts/test",
    "deletionJobs/ABC234",
    "retiredRooms/ABC234",
  ]) {
    await assertFails(getDoc(doc(db, path)));
    await assertFails(setDoc(doc(db, path), { isOwner: true }));
  }
});
it("password rotation revokes old owner reads while retaining current-session reads", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "config/ownerAuth"), {
      session: "new-session",
      hash: "private",
    });
    await setDoc(doc(c.firestore(), "roomsV2/ABC234/members/alice"), {
      seat: "a",
    });
  });
  try {
    const old = env
      .authenticatedContext("alice", { ownerSession: "old-session" })
      .firestore();
    const current = env
      .authenticatedContext("alice", { ownerSession: "new-session" })
      .firestore();
    await assertFails(getDoc(doc(old, "roomsV2/ABC234/private/alice")));
    await assertFails(getDoc(doc(old, "usersV2/alice")));
    await assertSucceeds(getDoc(doc(current, "roomsV2/ABC234/private/alice")));
    await assertFails(getDoc(doc(current, "config/ownerAuth")));
  } finally {
    const { deleteDoc } = await import("firebase/firestore");
    await env.withSecurityRulesDisabled((c) =>
      deleteDoc(doc(c.firestore(), "config/ownerAuth")),
    );
  }
});

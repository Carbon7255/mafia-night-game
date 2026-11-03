import { randomBytes } from "node:crypto";
import {
  FieldPath,
  FieldValue,
  type Firestore,
} from "firebase-admin/firestore";
import { ownerUid, requireOwner } from "./owner.js";
import { GameError } from "./errors.js";
import { closeMedia } from "./media.js";
import { publicView } from "../shared/engine.js";
import type { Game } from "../shared/model.js";
function codeOf(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Z2-9]{6}$/.test(value))
    throw new GameError("invalid-argument", "Invalid room code.");
  return value;
}
export async function manageGames(db: Firestore, uid: string, data: any) {
  const owner = await ownerUid(db);
  if (data.op !== "endGame") requireOwner(uid, owner);
  if (data.op === "listGames") {
    let query = db
      .collection("gamesV2")
      .orderBy(FieldPath.documentId())
      .limit(30);
    if (data.cursor) {
      if (
        typeof data.cursor !== "string" ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(data.cursor)
      )
        throw new GameError("invalid-argument", "Invalid game-list cursor.");
      query = query.startAfter(data.cursor);
    }
    const page = await query.get();
    // Historical collections can contain administrative/non-game records.
    // Preserve them and expose only actual rooms with an expected shape.
    const games = page.docs
      .filter((doc) => {
        const value = doc.data();
        return (
          /^[A-Z2-9]{6}$/.test(doc.id) &&
          Array.isArray(value.players) &&
          value.players.every(
            (p: any) =>
              p && typeof p.id === "string" && typeof p.name === "string",
          ) &&
          typeof value.phase === "string" &&
          typeof value.created === "number"
        );
      })
      .map((doc) => {
        const g = doc.data() as Game;
        return {
          code: doc.id,
          host: g.players.find((p) => p.id === g.host)?.name || "Unknown",
          players: g.players.length,
          phase: g.phase,
          day: g.day,
          created: g.created,
          closedAt: g.closedAt || null,
          status: g.deleting
            ? "Deleting"
            : g.closedLobby
              ? "Closed"
              : g.phase === "over"
                ? "Finished"
                : "Active",
        };
      });
    const jobs = await db.collection("deletionJobs").limit(30).get();
    for (const job of jobs.docs)
      if (!games.some((g) => g.code === job.id))
        games.push({
          code: job.id,
          host: job.data().host || "Unknown",
          players: job.data().players || 0,
          phase: "over",
          day: 0,
          created: job.data().created || 0,
          closedAt: job.data().closedAt || null,
          status: "Deleting",
        });
    return { games, cursor: page.size === 30 ? page.docs.at(-1)!.id : null };
  }
  const code = codeOf(data.code);
  const ref = db.doc(`gamesV2/${code}`),
    lockRef = db.doc(`mediaLocks/${code}`);
  const lease = randomBytes(24).toString("hex");
  await db.runTransaction(async (tx) => {
    const [room, lock] = await Promise.all([tx.get(ref), tx.get(lockRef)]);
    if (!room.exists && data.op !== "deleteGame")
      throw new GameError("not-found", "Room not found.");
    if (
      data.op === "endGame" &&
      room.data()?.players.find((p: any) => p.id === room.data()!.host)?.uid !==
        uid
    )
      throw new GameError(
        "permission-denied",
        "Only this room's host can end it.",
      );
    if (lock.data()?.expires > Date.now())
      throw new GameError(
        "failed-precondition",
        "Another room update is running. Please retry.",
      );
    tx.set(lockRef, { lease, expires: Date.now() + 60000 });
    if (data.op === "deleteGame")
      tx.set(db.doc(`retiredRooms/${code}`), { retired: true });
  });
  try {
    const snapshot = await ref.get();
    if (snapshot.exists) {
      await closeMedia(snapshot.data() as Game);
      await db.runTransaction(async (tx) => {
        const [room, held] = await Promise.all([tx.get(ref), tx.get(lockRef)]);
        if (held.data()?.lease !== lease || held.data()!.expires < Date.now())
          throw new GameError("failed-precondition", "Update expired. Retry.");
        const g = room.data() as any;
        if (!g) return;
        if (
          data.op === "endGame" &&
          g.players.find((p: any) => p.id === g.host)?.uid !== uid
        )
          throw new GameError("permission-denied", "Host access changed.");
        const users = await Promise.all(
          g.players.map((p: any) => tx.get(db.doc(`usersV2/${p.uid}`))),
        );
        if (!g.closedLobby) {
          g.closedLobby = true;
          g.closedAt = Date.now();
          g.closedBy = uid === owner ? "owner" : "host";
          g.phase = "over";
          g.version++;
          g.deadline = null;
          g.finalDeadline = null;
          g.winner = null;
          g.result = `This game was closed by the ${g.closedBy}.`;
          g.history.push(g.result);
          g.actions = {};
          g.votes = {};
          g.emergency = null;
          g.credentials = {};
          g.requests = {};
          g.ready = [];
          g.skip = [];
        }
        if (data.op === "deleteGame") {
          g.deleting = true;
          // Reservation contains no player/game data and prevents old links or
          // retries ever binding to a newly generated room with the same code.
          tx.set(db.doc(`retiredRooms/${code}`), { retired: true });
          tx.set(db.doc(`deletionJobs/${code}`), {
            pending: true,
            host:
              g.players.find((p: any) => p.id === g.host)?.name || "Unknown",
            players: g.players.length,
            created: g.created,
            closedAt: g.closedAt || Date.now(),
          });
        }
        tx.set(ref, g);
        tx.set(db.doc(`roomsV2/${code}`), publicView(g));
        for (const user of users)
          if (user.data()?.active === code)
            tx.set(
              user.ref,
              { active: null, seat: FieldValue.delete(), notice: g.result },
              { merge: true },
            );
          else if (
            data.op === "deleteGame" &&
            !user.data()?.active &&
            g.players.some(
              (p: any) => p.uid === user.id && p.id === user.data()?.seat,
            )
          )
            tx.update(user.ref, { seat: FieldValue.delete() });
      });
    }
    if (data.op === "deleteGame") {
      // Remove matching room pointers even after a seat has changed controller.
      // Re-read each index transactionally so a newer active room is preserved.
      for (const field of ["active", "lastCreate.code"]) {
        let indexes = await db
          .collection("usersV2")
          .where(field, "==", code)
          .limit(100)
          .get();
        while (!indexes.empty) {
          for (const index of indexes.docs)
            await db.runTransaction(async (tx) => {
              const user = (await tx.get(index.ref)).data();
              const patch: Record<string, unknown> = {};
              if (user?.active === code) {
                patch.active = null;
                patch.seat = FieldValue.delete();
              }
              if (user?.lastCreate?.code === code) {
                patch.lastCreate = FieldValue.delete();
                if (!user.active) patch.seat = FieldValue.delete();
              }
              if (Object.keys(patch).length) tx.update(index.ref, patch);
            });
          indexes = await db
            .collection("usersV2")
            .where(field, "==", code)
            .limit(100)
            .get();
        }
      }
      // No new writes can occur after the terminal state commits. Recursive
      // deletes remove descendants, not just the top-level documents. If the
      // request times out, retry safely resumes the same scoped cleanup.
      await db.recursiveDelete(db.doc(`roomsV2/${code}`));
      await db.recursiveDelete(ref);
      await db.doc(`deletionJobs/${code}`).delete();
    }
    return { closed: true, deleted: data.op === "deleteGame" };
  } finally {
    await db.runTransaction(async (tx) => {
      if ((await tx.get(lockRef)).data()?.lease === lease) tx.delete(lockRef);
    });
  }
}

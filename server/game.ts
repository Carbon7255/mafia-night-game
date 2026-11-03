import type { Firestore } from "firebase-admin/firestore";
import { GameError } from "./errors.js";
import {
  randomBytes,
  randomInt,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import {
  newGame,
  newPlayer,
  defaults,
  type Game,
  type Settings,
  type Action,
} from "../shared/model.js";
import * as engine from "../shared/engine.js";
import { ownerUid } from "./owner.js";
import {
  callOpen,
  closeMedia,
  grantMedia,
  issueMediaToken,
  revokeMediaSeat,
} from "./media.js";
const random = (n: number) => randomInt(n);
const token = () => randomBytes(24).toString("base64url");
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const code = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)],
  ).join("");
type ServerGame = Game & {
  credentials: Record<string, string>;
  receipts: Record<string, boolean>;
  requests: Record<string, { uid: string; label: string; created: number }>;
};
function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw new GameError("failed-precondition", message);
}
function parseCode(v: unknown) {
  assert(
    typeof v === "string" && /^[A-Z2-9]{6}$/.test(v),
    "Enter a valid six-character room code.",
  );
  return v;
}

function settings(input: any): Settings {
  const s = { ...defaults, ...input };
  if (!s.custom) s.vests = 1;
  assert(Array.isArray(s.lineup) && s.lineup.length <= 16, "Invalid lineup.");
  assert(typeof s.custom === "boolean", "Invalid lineup mode.");
  return s;
}
export async function executeCommand(db: Firestore, uid: string, data: any) {
  assert(uid, "Sign in first.");
  const owner = await ownerUid(db);
  if (data?.op === "session")
    return { isOwner: !!owner && uid === owner, serverNow: Date.now() };
  if (data?.op === "create") return executeLocked(db, uid, data, owner);
  const code = parseCode(data?.code);
  const ref = db.doc(`gamesV2/${code}`);
  const initial = (await ref.get()).data() as ServerGame | undefined;
  assert(initial, "Room not found.");
  // In-person commands never initialize LiveKit or acquire media leases.
  if (initial.settings.playingStyle !== "online") {
    assert(
      !["mediaToken", "mediaReady"].includes(data?.op),
      "This is an In-Person game.",
    );
    return executeLocked(db, uid, data, owner);
  }
  const member = initial.players.some((p) => p.uid === uid);
  assert(
    member || ["join", "recover", "recoveryRequest"].includes(data?.op),
    "You no longer control a seat in this room.",
  );
  // Presence-only heartbeats cannot grant media or change a controller. Avoid
  // two lease writes per player pulse; the transaction still refuses to cross
  // a discussion deadline without acknowledged revocation.
  if (data.op === "heartbeat") {
    try {
      return await executeLocked(db, uid, data, owner);
    } catch (error) {
      if (!(error instanceof GameError) || error.code !== "media-boundary")
        throw error;
    }
  }
  if (data.op === "recover") {
    assert(
      typeof data.credential === "string" &&
        data.credential.length >= 24 &&
        data.credential.length <= 100,
      "Invalid recovery credential.",
    );
    const candidate = hash(data.credential);
    const seat = Object.entries(initial.credentials).find(([, value]) =>
      timingSafeEqual(Buffer.from(value, "hex"), Buffer.from(candidate, "hex")),
    )?.[0];
    assert(seat, "Invalid recovery credential.");
    assert(
      seat !== initial.host ||
        initial.players.find((p) => p.id === initial.host)?.uid !== owner ||
        uid === owner,
      "Sign in as the owner to recover the owner seat.",
    );
  }
  const lockRef = db.doc(`mediaLocks/${code}`);
  const lease = randomBytes(16).toString("hex");
  await db.runTransaction(async (tx) => {
    const lock = (await tx.get(lockRef)).data();
    assert(
      !lock || lock.expires <= Date.now(),
      "Another update is in progress. Please try again.",
    );
    tx.set(lockRef, { lease, expires: Date.now() + 60000 });
  });
  try {
    const g = (await ref.get()).data() as ServerGame;
    const op = data.op;
    if (op === "leaveLobby") {
      const leaving = g.players.find((p) => p.uid === uid);
      assert(
        leaving && g.phase === "lobby" && leaving.id !== g.host,
        "Only guests can leave an unstarted lobby. The owner can close it.",
      );
      await revokeMediaSeat(g, leaving);
    }
    if (op === "shoot") {
      const copy = structuredClone(g);
      const actor = copy.players.find((p) => p.uid === uid);
      assert(actor, "You no longer control a seat in this room.");
      engine.shoot(copy, actor, String(data.target), Date.now());
    }
    // Protect media before any command that may leave an open call phase,
    // eliminate a speaker or change its controller. No external effects inside
    // a retryable Firestore game transaction.
    const due = g.deadline !== null && Date.now() >= g.deadline;
    const closing =
      callOpen(g) &&
      (due ||
        ["start", "shoot", "recover", "approveRecovery", "closeLobby"].includes(
          op,
        ) ||
        (op === "skip" &&
          data.yes === true &&
          g.players
            .filter((p) => p.alive)
            .every((p) => p.uid === uid || g.skip.includes(p.id))));
    if (closing) await closeMedia(g);
    const mediaOp = ["mediaToken", "mediaReady"].includes(op);
    const command = mediaOp ? { ...data, op: "heartbeat" } : data;
    let result: any;
    try {
      result = await executeLocked(db, uid, command, owner, {
        lease,
        code,
        closed: closing,
      });
    } catch (error) {
      // A discussion deadline may pass between the preflight read and the
      // transaction. Roll back, acknowledge revocation, then retry under the
      // same lease instead of committing a private phase ahead of the barrier.
      if (!(error instanceof GameError) || error.code !== "media-boundary")
        throw error;
      await closeMedia((await ref.get()).data() as ServerGame);
      result = await executeLocked(db, uid, command, owner, {
        lease,
        code,
        closed: true,
      });
    }
    if (mediaOp) {
      const current = (await ref.get()).data() as ServerGame;
      const player = current.players.find((p) => p.uid === uid);
      assert(player, "You no longer control a seat in this room.");
      assert(
        data.version === current.version,
        "The phase changed. Reconnect the call.",
      );
      return {
        ...result,
        ...(op === "mediaToken"
          ? await issueMediaToken(current, player)
          : await grantMedia(current, player)),
      };
    }
    return result;
  } finally {
    await db.runTransaction(async (tx) => {
      if ((await tx.get(lockRef)).data()?.lease === lease) tx.delete(lockRef);
    });
  }
}

async function executeLocked(
  db: Firestore,
  uid: string,
  data: any,
  owner: string | null,
  lock?: { lease: string; code: string; closed?: boolean },
) {
  const master = (c: string) => db.doc(`gamesV2/${c}`);

  assert(uid, "Sign in first.");
  const d = data ?? {},
    op = d.op;
  assert(typeof op === "string", "Missing command.");
  assert(
    typeof d.requestId === "string" &&
      /^[a-zA-Z0-9-]{16,64}$/.test(d.requestId),
    "Invalid request ID.",
  );
  const now = Date.now();
  const c = op === "create" ? code() : parseCode(d.code);
  const ref = master(c);
  const userRef = db.doc(`usersV2/${uid}`);
  const credential = token();
  const seat = randomBytes(16).toString("hex");
  try {
    return await db.runTransaction(async (tx) => {
      const now = Date.now();
      const [snap, userSnap] = await Promise.all([
        tx.get(ref),
        tx.get(userRef),
      ]);
      if (lock) {
        const held = (await tx.get(db.doc(`mediaLocks/${lock.code}`))).data();
        assert(
          held?.lease === lock.lease && held.expires > Date.now(),
          "Room update expired. Try again.",
        );
      }
      const user = userSnap.data();
      let g = snap.data() as ServerGame | undefined;
      const before = g ? structuredClone(g) : undefined;
      let result: any = { code: c, serverNow: now };
      let revoked: string | null = null;
      let indexUid = uid;
      const receipt = `${uid}:${d.requestId}`;
      if (op === "create") {
        if (user?.lastCreate?.requestId === d.requestId)
          return { code: user!.lastCreate.code, serverNow: now };
        if (user?.active) {
          const active = await tx.get(master(user.active));
          assert(
            !active.exists || active.data()?.phase === "over",
            "Rejoin your active room before creating another.",
          );
        }
        const retired = await tx.get(db.doc(`retiredRooms/${c}`));
        assert(
          !snap.exists && !retired.exists,
          "Room code collision. Please retry.",
        );
        const p = newPlayer(seat, uid, "Player", now);
        engine.rename(
          { players: [] } as unknown as Game,
          p,
          String(d.name ?? ""),
        );
        g = {
          ...newGame(c, p, settings(d.settings), now),
          credentials: { [seat]: hash(credential) },
          receipts: {},
          requests: {},
        };
        result = { ...result, seat, recovery: credential };
      } else {
        assert(g, "Room not found.");
        let p = g.players.find((p) => p.uid === uid);
        if (g.receipts?.[receipt]) return result;
        if (g.closedLobby && op === "heartbeat" && p) return result;
        assert(!g.closedLobby, "This game has closed. Join a new room.");
        // Authentication is checked before advancing or mutating existing state.
        if (op === "join") {
          if (!p) {
            assert(
              g.phase === "lobby",
              "Game has started. Use recovery to reclaim a seat.",
            );
            assert(g.players.length < g.settings.size, "Room is full.");
            if (user?.active && user.active !== c) {
              const old = await tx.get(master(user.active));
              assert(
                !old.exists || old.data()?.phase === "over",
                "You already have an active room.",
              );
            }
            p = newPlayer(seat, uid, "Player", now);
            engine.rename(g, p, String(d.name ?? ""));
            g.players.push(p);
            g.credentials[p.id] = hash(credential);
            result = { ...result, seat: p.id, recovery: credential };
          }
        } else if (op === "recover") {
          if (user?.active && user.active !== c) {
            const old = await tx.get(master(user.active));
            assert(
              !old.exists || old.data()?.phase === "over",
              "Leave your other active game before recovering this seat.",
            );
          }
          assert(
            typeof d.credential === "string" &&
              d.credential.length >= 24 &&
              d.credential.length <= 100,
            "Invalid recovery credential.",
          );
          const h = hash(d.credential);
          const entry = Object.entries(g.credentials).find(([, v]) =>
            timingSafeEqual(Buffer.from(v, "hex"), Buffer.from(h, "hex")),
          );
          assert(entry, "Invalid recovery credential.");
          assert(
            !p || p.id === entry[0],
            "This account already owns another seat in this room.",
          );
          p = g.players.find((x) => x.id === entry[0])!;
          assert(
            p.id !== g.host || p.uid !== owner || uid === owner,
            "Sign in as the owner to recover the owner seat.",
          );
          revoked = p.uid;
          p.uid = uid;
          g.credentials[p.id] = hash(credential);
          engine.heartbeat(g, p, now);
          result = { ...result, seat: p.id, recovery: credential };
        } else if (op === "recoveryRequest") {
          assert(!p, "You already own a seat.");
          assert(
            Object.keys(g.requests).length < 32,
            "Too many pending requests. Ask host to clear expired requests.",
          );
          const id = d.requestId;
          g.requests[id] = {
            uid,
            label: String(d.label ?? "New device").slice(0, 40),
            created: now,
          };
          result = { ...result, recoveryRequest: id };
        } else {
          assert(p, "You no longer control a seat in this room.");
          if (
            callOpen(g) &&
            g.deadline !== null &&
            now >= g.deadline &&
            !lock?.closed
          )
            throw new GameError(
              "media-boundary",
              "Call revocation is required before this phase transition.",
            );
          engine.catchUp(g, now, random);
          if (
            op !== "heartbeat" &&
            op !== "rename" &&
            op !== "rotateRecovery" &&
            op !== "approveRecovery"
          )
            assert(
              d.version === g.version,
              "The phase changed. Try again from the current screen.",
            );
          switch (op) {
            case "closeLobby":
              assert(g.host === p.id, "Host only.");
              assert(
                g.phase === "lobby" && g.host === p.id,
                "Only an unstarted lobby can be closed.",
              );
              g.closedLobby = true;
              g.closedAt = now;
              g.closedBy = uid === owner ? "owner" : "host";
              g.phase = "over";
              g.version++;
              g.started = now;
              g.deadline = null;
              g.finalDeadline = null;
              g.winner = null;
              g.result = `The ${g.closedBy} closed this lobby.`;
              g.history.push(g.result);
              g.credentials = {};
              g.requests = {};
              break;
            case "leaveLobby": {
              assert(
                g.phase === "lobby" && p.id !== g.host,
                "Only guests can leave an unstarted lobby. The owner can close it.",
              );
              revoked = p.uid;
              const departingSeat = p.id;
              g.players = g.players.filter((x) => x.id !== departingSeat);
              delete g.credentials[departingSeat];
              g.history.push(`${p.name} left the lobby.`);
              break;
            }
            case "heartbeat":
              if (now - p.seen >= 10000) engine.heartbeat(g, p, now);
              break;
            case "rename":
              engine.rename(g, p, String(d.name ?? ""));
              break;
            case "rotateRecovery":
              g.credentials[p.id] = hash(credential);
              result.recovery = credential;
              break;
            case "start":
              assert(g.host === p.id, "Host only.");
              engine.start(g, p.id, now, random);
              break;
            case "ready":
              assert(g.phase === "reveal", "Role reveal ended.");
              if (!g.ready.includes(p.id)) g.ready.push(p.id);
              if (g.ready.length === g.players.length) {
                g.deadline = now;
                engine.advance(g, now, random);
              }
              break;
            case "night":
              engine.submitNight(g, p, d.action as Action, now);
              break;
            case "vote":
              engine.submitVote(g, p, d.action as Action, now, random);
              break;
            case "skip":
              assert(typeof d.yes === "boolean", "Invalid choice.");
              engine.skipDiscussion(g, p, d.yes, now);
              break;
            case "shoot":
              engine.shoot(g, p, String(d.target), now);
              break;
            case "cancelVote":
              engine.cancelVote(g, p, String(d.target));
              break;
            case "inspectElimination":
              engine.inspectElimination(g, p, String(d.target));
              break;
            case "emergency":
              assert(g.host === p.id, "Host only.");
              engine.requestEmergency(g, p, now);
              break;
            case "approveEmergency":
              engine.approveEmergency(g, p, now, random);
              break;
            case "approveRecovery": {
              assert(g.host === p.id, "Host only.");
              const r = g.requests[d.recoveryRequest];
              assert(
                r && now - r.created < 300000,
                "Recovery request expired.",
              );
              const t = g.players.find((x) => x.id === d.seat);
              assert(t, "Seat not found.");
              assert(
                t.id !== g.host || t.uid !== owner || r.uid === owner,
                "Owner administration cannot transfer to a guest.",
              );
              const recipient = await tx.get(db.doc(`usersV2/${r.uid}`));
              const previous = recipient.data()?.active;
              if (previous && previous !== c) {
                const other = await tx.get(master(previous));
                assert(
                  !other.exists || other.data()?.phase === "over",
                  "Requester already has another active game.",
                );
              }
              assert(
                !g.players.some((x) => x.uid === r.uid && x.id !== t.id),
                "Requester already controls another seat.",
              );
              indexUid = r.uid;
              revoked = t.uid;
              t.uid = r.uid;
              g.credentials[t.id] = hash(token());
              t.seen = now;
              g.emergency = null;
              delete g.requests[d.recoveryRequest];
              g.history.push(`Host approved a seat transfer for ${t.name}.`);
              break;
            }
            default:
              throw new GameError("invalid-argument", "Unknown command.");
          }
        }
      }
      assert(g, "Missing game.");
      const revokedUser = revoked
        ? await tx.get(db.doc(`usersV2/${revoked}`))
        : null;
      const lobbyUsers =
        op === "closeLobby"
          ? await Promise.all(
              g.players.map((p) => tx.get(db.doc(`usersV2/${p.uid}`))),
            )
          : [];
      g.requests = Object.fromEntries(
        Object.entries(g.requests).filter(([, r]) => now - r.created < 300000),
      );
      if (op !== "heartbeat") g.receipts = { ...g.receipts, [receipt]: true };
      const entries = Object.entries(g.receipts);
      if (entries.length > 160)
        g.receipts = Object.fromEntries(entries.slice(-160));
      const changed = (a: unknown, b: unknown) =>
        JSON.stringify(a) !== JSON.stringify(b);
      if (changed(before, g)) tx.set(ref, g);
      for (const previous of lobbyUsers) {
        if (previous.data()?.active === c)
          tx.set(previous.ref, { active: null }, { merge: true });
      }
      if (!before || changed(engine.publicView(before), engine.publicView(g)))
        tx.set(db.doc(`roomsV2/${c}`), engine.publicView(g));
      for (const p of g.players) {
        const previous = before?.players.find(
          (x) => x.id === p.id && x.uid === p.uid,
        );
        if (!previous)
          tx.set(db.doc(`roomsV2/${c}/members/${p.uid}`), { seat: p.id });
        const projection = {
          ...engine.privateView(g, p),
          recoveryRequests: p.id === g.host ? g.requests : {},
        };
        const oldProjection =
          previous && before
            ? {
                ...engine.privateView(before, previous),
                recoveryRequests:
                  previous.id === before.host ? before.requests : {},
              }
            : undefined;
        if (changed(oldProjection, projection))
          tx.set(db.doc(`roomsV2/${c}/private/${p.uid}`), projection);
        if (
          ["create", "join", "recover", "approveRecovery"].includes(op) &&
          p.uid === indexUid
        )
          tx.set(
            db.doc(`usersV2/${p.uid}`),
            {
              active: c,
              notice: null,
              seat: p.id,
              ...(op === "create"
                ? { lastCreate: { requestId: d.requestId, code: c } }
                : {}),
            },
            { merge: true },
          );
      }
      if (
        revoked &&
        revoked !== g.players.find((x) => x.uid === revoked)?.uid
      ) {
        tx.delete(db.doc(`roomsV2/${c}/members/${revoked}`));
        tx.delete(db.doc(`roomsV2/${c}/private/${revoked}`));
        if (revokedUser?.data()?.active === c)
          tx.set(
            db.doc(`usersV2/${revoked}`),
            { active: null },
            { merge: true },
          );
      }
      return result;
    });
  } catch (error) {
    if (error instanceof GameError) throw error;
    throw new GameError(
      "failed-precondition",
      error instanceof Error ? error.message : "Command failed.",
    );
  }
}

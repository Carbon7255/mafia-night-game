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
  if (!s.custom) s.vests = s.size >= 12 ? 2 : 1;
  assert(Array.isArray(s.lineup) && s.lineup.length <= 16, "Invalid lineup.");
  assert(typeof s.custom === "boolean", "Invalid lineup mode.");
  return s;
}
export async function executeCommand(db: Firestore, uid: string, data: any) {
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
        assert(!snap.exists, "Room code collision. Please retry.");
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
            case "emergency":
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

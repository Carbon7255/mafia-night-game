import { beforeAll, afterAll, it, expect } from "vitest";
import { defaults, recommended, type Game } from "../shared/model";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
let admin: any, db: any;
const project = "demo-mafia-night";
type Client = { uid: string; token: string };
async function client(): Promise<Client> {
  const r = await fetch(
    `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true }),
    },
  );
  const j = await r.json();
  return { uid: j.localId, token: j.idToken };
}
async function call(
  c: Client,
  op: string,
  data: Record<string, unknown> = {},
  requestId = crypto.randomUUID(),
): Promise<any> {
  const r = await fetch("http://127.0.0.1:3001/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${c.token}`,
    },
    body: JSON.stringify({ op, requestId, ...data }),
  });
  const j = await r.json();
  if (j.error) throw Error(j.error.message);
  return j.result;
}
async function state(code: string): Promise<Game> {
  return (await db.doc(`gamesV2/${code}`).get()).data();
}
beforeAll(() => {
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
  process.env.GCLOUD_PROJECT = project;
  admin = initializeApp({ projectId: project }, "integration");
  db = getFirestore(admin);
});
afterAll(async () => deleteApp(admin));
it("eight real authenticated clients join, persist votes/actions, reject replay and recover the host seat", async () => {
  const clients = await Promise.all(Array.from({ length: 8 }, () => client()));
  const [host, ...guests] = clients;
  const requestId = crypto.randomUUID();
  const created = await call(
    host,
    "create",
    { name: "Host", settings: { ...defaults, lineup: recommended(8) } },
    requestId,
  );
  const code = created.code;
  const repeat = await call(host, "create", { name: "Host" }, requestId);
  expect(repeat.code).toBe(code);
  // Concurrent duplicate join calls must produce only one immutable seat.
  await Promise.all([
    call(guests[0], "join", { code, name: "Guest0" }),
    call(guests[0], "join", { code, name: "Guest0" }),
  ]);
  for (let i = 1; i < guests.length; i++)
    await call(guests[i], "join", { code, name: "Guest" + i });
  let g = await state(code);
  expect(g.players).toHaveLength(8);
  await call(host, "start", { code, version: g.version });
  g = await state(code);
  const original = g.players.find((p) => p.uid === host.uid)!;
  await expect(
    call(guests[0], "start", { code, version: g.version }),
  ).rejects.toThrow();
  await expect(
    call(guests[0], "night", {
      code,
      version: 0,
      action: { target: null, active: false, confirmed: true },
    }),
  ).rejects.toThrow();
  for (const phase of [
    "reveal",
    "night",
    "morning",
    "discussion",
    "voting",
    "results",
    "over",
  ]) {
    await db
      .doc(`gamesV2/${code}`)
      .update({ phase, deadline: Date.now() + 90000 });
    const before = await state(code);
    await call(host, "heartbeat", { code });
    const after = await state(code);
    expect(after.phase).toBe(phase);
    expect(after.players.find((p) => p.uid === host.uid)?.role).toBe(
      original.role,
    );
    expect(after.deadline).toBe(before.deadline);
  }
  await db
    .doc(`gamesV2/${code}`)
    .update({ phase: "voting", deadline: Date.now() + 90000 });
  g = await state(code);
  const target = g.players.find((p) => p.uid !== host.uid)!;
  const voteId = crypto.randomUUID();
  await call(
    host,
    "vote",
    {
      code,
      version: g.version,
      action: { target: target.id, active: false, confirmed: true },
    },
    voteId,
  );
  await call(
    host,
    "vote",
    {
      code,
      version: g.version,
      action: { target: target.id, active: false, confirmed: true },
    },
    voteId,
  );
  await call(host, "rename", { code, name: "Renamed host" });
  await call(host, "heartbeat", { code });
  g = await state(code);
  expect(g.votes[original.id].target).toBe(target.id);
  const newDevice = await client();
  await expect(
    call(newDevice, "recover", { code, credential: "wrong".repeat(8) }),
  ).rejects.toThrow("Invalid recovery");
  await call(newDevice, "recover", { code, credential: created.recovery });
  g = await state(code);
  const recovered = g.players.find((p) => p.uid === newDevice.uid)!;
  expect(recovered.id).toBe(original.id);
  expect(recovered.role).toBe(original.role);
  expect(g.host).toBe(original.id);
  expect(g.votes[original.id].target).toBe(target.id);
  await expect(call(host, "heartbeat", { code })).rejects.toThrow(
    "no longer control",
  );
  await expect(
    call(host, "recover", { code, credential: created.recovery }),
  ).rejects.toThrow("Invalid recovery");
  await db.doc(`gamesV2/${code}`).update({
    players: g.players.map((p) =>
      p.id === original.id ? { ...p, alive: false } : p,
    ),
  });
  await call(newDevice, "heartbeat", { code });
  expect(
    (await state(code)).players.find((p) => p.id === original.id)?.alive,
  ).toBe(false);
});
it("host-assisted request needs explicit host approval, transfers seat and revokes old controller", async () => {
  const host = await client(),
    guest = await client(),
    replacement = await client();
  const created = await call(host, "create", {
    name: "Host2",
    settings: { ...defaults, lineup: recommended(8) },
  });
  const code = created.code;
  const joined = await call(guest, "join", { code, name: "Lost player" });
  const pending = await call(replacement, "recoveryRequest", {
    code,
    label: "Verified new device",
  });
  await expect(
    call(guest, "approveRecovery", {
      code,
      seat: joined.seat,
      recoveryRequest: pending.recoveryRequest,
    }),
  ).rejects.toThrow("Host only");
  await call(host, "approveRecovery", {
    code,
    seat: joined.seat,
    recoveryRequest: pending.recoveryRequest,
  });
  const g = await state(code);
  expect(g.players.find((p) => p.id === joined.seat)?.uid).toBe(
    replacement.uid,
  );
  await expect(call(guest, "heartbeat", { code })).rejects.toThrow();
  expect((await db.doc(`usersV2/${replacement.uid}`).get()).data().active).toBe(
    code,
  );
});

it.each(["plus", "classic"] as const)(
  "%s plays two complete rounds from private roles to Town victory",
  async (mode) => {
    const clients = await Promise.all(
      Array.from({ length: 8 }, () => client()),
    );
    const host = clients[0];
    const c = await call(host, "create", {
      name: `${mode}Host`,
      settings: {
        ...defaults,
        mode,
        lineup: recommended(8, mode),
        night: 90,
        minDiscussion: 1,
        maxDiscussion: 120,
        morning: 1,
        results: 1,
      },
    });
    const code = c.code;
    for (let i = 1; i < 8; i++)
      await call(clients[i], "join", { code, name: `${mode}${i}` });
    let g = await state(code);
    await call(host, "start", { code, version: g.version });
    g = await state(code);
    for (const user of clients)
      await call(user, "ready", { code, version: g.version });
    const clientFor = (uid: string) => clients.find((c) => c.uid === uid)!;
    async function expire() {
      await db.doc(`gamesV2/${code}`).update({ deadline: Date.now() - 1 });
      await call(host, "heartbeat", { code });
      return state(code);
    }
    for (let day = 1; day <= 2; day++) {
      g = await state(code);
      expect(g.phase).toBe("night");
      expect(g.day).toBe(day);
      // No submitted attacks: verifies missing night actions are not invented.
      g = await expire();
      expect(g.phase).toBe("morning");
      expect(g.players.every((p) => (day === 1 ? p.alive : true))).toBe(true);
      g = await expire();
      expect(g.phase).toBe("discussion");
      await db.doc(`gamesV2/${code}`).update({ started: Date.now() - 2000 });
      for (const p of g.players.filter((p) => p.alive))
        await call(clientFor(p.uid), "skip", {
          code,
          version: g.version,
          yes: true,
        });
      g = await state(code);
      expect(g.phase).toBe("voting");
      const bad = g.players.find(
        (p) => p.alive && ["Mafia", "Godfather"].includes(p.role),
      )!;
      const other = g.players.find((p) => p.alive && p.id !== bad.id)!;
      for (const p of g.players.filter((p) => p.alive))
        await call(clientFor(p.uid), "vote", {
          code,
          version: g.version,
          action: {
            target: p.id === bad.id ? other.id : bad.id,
            active: false,
            confirmed: true,
          },
        });
      g = await state(code);
      if (day === 1) {
        expect(g.phase).toBe("results");
        g = await expire();
        expect(g.phase).toBe("night");
      } else {
        expect(g.phase).toBe("over");
        expect(g.winner).toBe("Town");
      }
    }
  },
);

it("an old completed-room heartbeat cannot overwrite a newer active room", async () => {
  const user = await client();
  const a = await call(user, "create", {
    name: "Returning host",
    settings: { ...defaults, lineup: recommended(8) },
  });
  await db.doc(`gamesV2/${a.code}`).update({ phase: "over", winner: "Town" });
  const b = await call(user, "create", {
    name: "Returning host",
    settings: { ...defaults, lineup: recommended(8) },
  });
  await call(user, "heartbeat", { code: a.code });
  expect((await db.doc(`usersV2/${user.uid}`).get()).data().active).toBe(
    b.code,
  );
});

it("Vercel API rejects absent or forged authentication and ignores client UID claims", async () => {
  const missing = await fetch("http://127.0.0.1:3001/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "create" }),
  });
  expect(missing.status).toBe(401);
  const forged = await fetch("http://127.0.0.1:3001/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer fake.token.signature",
    },
    body: "{}",
  });
  expect(forged.status).toBe(401);
  const host = await client(),
    intruder = await client();
  const created = await call(host, "create", {
    name: "Protected",
    settings: { ...defaults, lineup: recommended(8) },
  });
  await expect(
    call(intruder, "start", { code: created.code, uid: host.uid, version: 0 }),
  ).rejects.toThrow("no longer control");
});
it("heartbeats do not rewrite public/private projections and repeated tabs do not duplicate writes", async () => {
  const user = await client();
  const created = await call(user, "create", {
    name: "Quota test",
    settings: { ...defaults, lineup: recommended(8) },
  });
  const code = created.code;
  const g = await state(code);
  g.players[0].seen = Date.now() - 15000;
  await db.doc(`gamesV2/${code}`).update({ players: g.players });
  const paths = [
    `roomsV2/${code}`,
    `roomsV2/${code}/private/${user.uid}`,
    `roomsV2/${code}/members/${user.uid}`,
  ];
  const before = await Promise.all(paths.map((p) => db.doc(p).get()));
  await call(user, "heartbeat", { code });
  const after = await Promise.all(paths.map((p) => db.doc(p).get()));
  expect(after.map((s) => s.updateTime.toMillis())).toEqual(
    before.map((s) => s.updateTime.toMillis()),
  );
  const masterBefore = await db.doc(`gamesV2/${code}`).get();
  await call(user, "heartbeat", { code });
  const masterAfter = await db.doc(`gamesV2/${code}`).get();
  expect(masterAfter.updateTime.toMillis()).toBe(
    masterBefore.updateTime.toMillis(),
  );
});
it("the API reconciles an offline room to the real voting phase without invented votes", async () => {
  const clients = await Promise.all(Array.from({ length: 8 }, () => client()));
  const host = clients[0];
  const created = await call(host, "create", {
    name: "Offline host",
    settings: { ...defaults, lineup: recommended(8) },
  });
  const code = created.code;
  for (let i = 1; i < 8; i++)
    await call(clients[i], "join", { code, name: `Offline${i}` });
  await call(host, "start", { code, version: 0 });
  let g = await state(code);
  for (const c of clients) await call(c, "ready", { code, version: g.version });
  const expired = Date.now() - 3600000;
  await db.doc(`gamesV2/${code}`).update({ deadline: expired });
  await call(host, "heartbeat", { code });
  g = await state(code);
  expect(g.phase).toBe("voting");
  expect(g.started).toBe(expired + 330000);
  expect(g.votes).toEqual({});
});

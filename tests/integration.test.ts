import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { defaults, recommended, team, type Game } from "../shared/model";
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
async function ownerClient(): Promise<Client> {
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `owner-${crypto.randomUUID()}@example.test`,
        password: crypto.randomUUID(),
        returnSecureToken: true,
      }),
    },
  );
  const user = await r.json();
  await db.doc("config/owner").set({ uid: user.localId });
  return { uid: user.localId, token: user.idToken };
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
it.each(["in-person", "online"] as const)(
  "%s: lobby exit releases seats, owner closure permits a fresh room, and old retries preserve newer indexes",
  async (playingStyle) => {
    const owner = await ownerClient(),
      guest = await client();
    const created = await call(owner, "create", {
      name: "Owner",
      settings: { ...defaults, playingStyle },
    });
    const code = created.code;
    const joined = await call(guest, "join", { code, name: "Guest" });
    await expect(
      call(guest, "closeLobby", { code, version: 0 }),
    ).rejects.toThrow("Host");
    await expect(
      call(owner, "leaveLobby", { code, version: 0 }),
    ).rejects.toThrow("Only guests");
    await call(guest, "leaveLobby", { code, version: 0 });
    expect((await state(code)).players).toHaveLength(1);
    expect(
      (await db.doc(`usersV2/${guest.uid}`).get()).data().active,
    ).toBeNull();
    expect(
      (await db.doc(`roomsV2/${code}/members/${guest.uid}`).get()).exists,
    ).toBe(false);
    expect(
      (await db.doc(`roomsV2/${code}/private/${guest.uid}`).get()).exists,
    ).toBe(false);
    await expect(
      call(guest, "recover", { code, credential: joined.recovery }),
    ).rejects.toThrow("Invalid recovery");
    const again = await call(guest, "join", { code, name: "Guest" });
    expect(again.seat).not.toBe(joined.seat);
    const closeId = crypto.randomUUID();
    await call(owner, "closeLobby", { code, version: 0 }, closeId);
    const closed = await state(code);
    expect(closed.phase).toBe("over");
    expect(closed.closedLobby).toBe(true);
    expect(closed.winner).toBeNull();
    for (const c of [owner, guest])
      expect((await db.doc(`usersV2/${c.uid}`).get()).data().active).toBeNull();
    const view = (await db.doc(`roomsV2/${code}`).get()).data();
    expect(view.players.every((p: any) => !("role" in p))).toBe(true);
    await expect(call(guest, "join", { code, name: "Guest" })).rejects.toThrow(
      "closed",
    );
    const next = await call(owner, "create", {
      name: "Owner",
      settings: { ...defaults, playingStyle },
    });
    await call(guest, "join", { code: next.code, name: "Guest" });
    await call(owner, "closeLobby", { code, version: 0 }, closeId);
    await call(owner, "heartbeat", { code });
    for (const c of [owner, guest])
      expect((await db.doc(`usersV2/${c.uid}`).get()).data().active).toBe(
        next.code,
      );
  },
);
it.each(["in-person", "online"] as const)(
  "%s: lobby exit controls cannot close or remove a seat after a match begins",
  async (playingStyle) => {
    const owner = await ownerClient(),
      guest = await client();
    const created = await call(owner, "create", {
      name: "Owner",
      settings: { ...defaults, playingStyle },
    });
    const code = created.code;
    await call(guest, "join", { code, name: "Guest" });
    await db
      .doc(`gamesV2/${code}`)
      .update({ phase: "reveal", version: 1, deadline: Date.now() + 90000 });
    await expect(
      call(owner, "closeLobby", { code, version: 1 }),
    ).rejects.toThrow("unstarted");
    await expect(
      call(guest, "leaveLobby", { code, version: 1 }),
    ).rejects.toThrow("unstarted");
    expect((await state(code)).players).toHaveLength(2);
    expect((await state(code)).phase).toBe("reveal");
  },
);
it("host permissions are room-scoped; display names, flags and codes never authorize", async () => {
  const owner = await ownerClient(),
    guest = await client();
  expect((await call(owner, "session")).isOwner).toBe(true);
  expect((await call(guest, "session")).isOwner).toBe(false);
  const created = await call(owner, "create", {
    name: "Owner",
    settings: defaults,
  });
  await call(guest, "join", { code: created.code, name: "Guest" });
  for (const op of ["start", "approveRecovery", "emergency"])
    await expect(
      call(guest, op, {
        code: created.code,
        version: 0,
        uid: owner.uid,
        isOwner: true,
      }),
    ).rejects.toThrow("Host");
  await expect(
    call(guest, "settings", {
      code: created.code,
      version: 0,
      settings: { playingStyle: "online" },
    }),
  ).rejects.toThrow("Unknown command");
  expect((await state(created.code)).settings.playingStyle).toBe("in-person");
  await expect(
    call(guest, "mediaToken", { code: created.code, version: 0 }),
  ).rejects.toThrow("removed");
  const requester = await client();
  const pending = await call(requester, "recoveryRequest", {
    code: created.code,
  });
  await expect(
    call(owner, "approveRecovery", {
      code: created.code,
      seat: created.seat,
      recoveryRequest: pending.recoveryRequest,
    }),
  ).rejects.toThrow("cannot transfer");
  await expect(
    call(requester, "recover", {
      code: created.code,
      credential: created.recovery,
    }),
  ).rejects.toThrow("owner");
});
it.each(["plus", "classic"] as const)(
  "%s online rooms work without calling and reject removed media endpoints",
  async (mode) => {
    const owner = await ownerClient(),
      guest = await client();
    const created = await call(owner, "create", {
      name: "Owner",
      settings: { ...defaults, mode, playingStyle: "online" },
    });
    await call(guest, "join", { code: created.code, name: "Guest" });
    await expect(
      call(guest, "mediaToken", { code: created.code, version: 0 }),
    ).rejects.toThrow("removed");
    await call(guest, "rename", { code: created.code, name: "Still playing" });
    const g = await state(created.code);
    expect(g.settings.mode).toBe(mode);
    expect(g.settings.playingStyle).toBe("online");
    expect(g.players.find((p) => p.uid === guest.uid)?.name).toBe(
      "Still playing",
    );
    await db
      .doc(`gamesV2/${created.code}`)
      .update({ phase: "night", version: 1, deadline: Date.now() + 90000 });
    await expect(
      call(guest, "mediaToken", { code: created.code, version: 1 }),
    ).rejects.toThrow("removed");
    await expect(
      call(guest, "mediaReady", { code: created.code, version: 1 }),
    ).rejects.toThrow("removed");
  },
);
it.each(["in-person", "online"] as const)(
  "%s: preserved v2 Plus actions, private projections, one-use recovery and Analyst inspection",
  async (playingStyle) => {
    const clients = [
      await ownerClient(),
      ...(await Promise.all(Array.from({ length: 15 }, () => client()))),
    ];
    const host = clients[0];
    const made = await call(host, "create", {
      name: "Owner",
      settings: { ...defaults, size: 16, playingStyle, minDiscussion: 1 },
    });
    const code = made.code;
    // Model a persisted v2 lobby, before nighttime Analyst was introduced.
    await db.doc(`gamesV2/${code}`).update({
      rulesVersion: 2,
      analystAtNight: false,
    });
    const credentials = new Map<string, string>([[host.uid, made.recovery]]);
    for (let i = 1; i < clients.length; i++) {
      const joined = await call(clients[i], "join", {
        code,
        name: `Guest${i}`,
      });
      credentials.set(clients[i].uid, joined.recovery);
    }
    let g = await state(code);
    await call(host, "start", { code, version: g.version });
    g = await state(code);
    for (const user of clients)
      await call(user, "ready", { code, version: g.version });
    g = await state(code);
    const person = (r: string) => g.players.find((p) => p.role === r)!;
    const controller = (uid: string) => clients.find((c) => c.uid === uid)!;
    const roleCall = (r: string, op: string, data: any = {}) =>
      call(controller(person(r).uid), op, {
        code,
        version: g.version,
        ...data,
      });
    async function expire() {
      await db.doc(`gamesV2/${code}`).update({ deadline: Date.now() - 1 });
      await call(host, "heartbeat", { code });
      g = await state(code);
    }
    async function readPrivate(user: Client, uid = user.uid) {
      return fetch(
        `http://127.0.0.1:8085/v1/projects/${project}/databases/(default)/documents/roomsV2/${code}/private/${uid}`,
        { headers: { Authorization: `Bearer ${user.token}` } },
      );
    }
    const gf = person("Godfather"),
      killer = person("Killer"),
      hitman = person("Hitman"),
      mayor = person("Mayor"),
      doctor = person("Doctor");
    await expect(
      roleCall("Killer", "night", {
        action: { target: mayor.id, active: false, confirmed: true },
      }),
    ).rejects.toThrow("No available");
    await expect(
      roleCall("Godfather", "night", {
        action: { target: hitman.id, active: false, confirmed: true },
      }),
    ).rejects.toThrow("Invalid target");
    for (const [role, target] of [
      ["Godfather", doctor.id],
      ["Accountant", gf.id],
      ["Spy", person("Accountant").id],
      ["Detective", hitman.id],
      ["Silencer", mayor.id],
    ])
      await roleCall(role, "night", {
        action: { target, active: false, confirmed: true },
      });
    await expire();
    expect(g.phase).toBe("morning");
    expect(person("Doctor").alive).toBe(false);
    expect(g.reports[person("Journalist").id]).toHaveLength(1);
    const gfDoc = await (await readPrivate(controller(gf.uid))).json();
    expect(JSON.stringify(gfDoc)).not.toContain('"Killer"');
    expect((await readPrivate(controller(gf.uid), killer.uid)).status).toBe(
      403,
    );
    expect(
      (await readPrivate(controller(hitman.uid), person("Accountant").uid))
        .status,
    ).toBe(403);
    expect(
      (await readPrivate(controller(mayor.uid), person("Journalist").uid))
        .status,
    ).toBe(403);
    await expire();
    expect(g.phase).toBe("discussion");
    const mayorDoc = await (await readPrivate(controller(mayor.uid))).json();
    expect(mayorDoc.fields.silenced.booleanValue).toBe(true);
    await expect(
      roleCall("Fixer", "cancelVote", { target: mayor.id }),
    ).rejects.toThrow("unavailable");
    await db.doc(`gamesV2/${code}`).update({ started: Date.now() - 2000 });
    for (const p of g.players.filter((p) => p.alive))
      await call(controller(p.uid), "skip", {
        code,
        version: g.version,
        yes: true,
      });
    g = await state(code);
    expect(g.phase).toBe("voting");
    const cancelId = crypto.randomUUID();
    await call(
      controller(person("Fixer").uid),
      "cancelVote",
      { code, version: g.version, target: mayor.id },
      cancelId,
    );
    await call(
      controller(person("Fixer").uid),
      "cancelVote",
      { code, version: g.version, target: mayor.id },
      cancelId,
    );
    await expect(
      roleCall("Detective", "cancelVote", { target: mayor.id }),
    ).rejects.toThrow("unavailable");
    for (const p of g.players.filter((p) => p.alive))
      await call(controller(p.uid), "vote", {
        code,
        version: g.version,
        action: {
          target: p.id === hitman.id ? gf.id : hitman.id,
          active: false,
          confirmed: true,
        },
      });
    g = await state(code);
    expect(g.phase).toBe("results");
    expect(person("Hitman").alive).toBe(false);
    expect(g.voteIntel?.[killer.id][0].votes).toHaveLength(15);
    expect(g.voteIntel?.[killer.id][0].votes).toContainEqual({
      voter: mayor.id,
      target: hitman.id,
    });
    const killerDoc = await (await readPrivate(controller(killer.uid))).json();
    expect(killerDoc.fields.voteIntel.arrayValue.values).toHaveLength(1);
    expect((await readPrivate(controller(gf.uid), killer.uid)).status).toBe(
      403,
    );
    const publicDoc = (await db.doc(`roomsV2/${code}`).get()).data();
    expect(JSON.stringify(publicDoc)).not.toMatch(
      /voteIntel|fixerTarget|attackerPair|godfatherKnown|"totals"/,
    );
    // Recover a non-owner role with accumulated private intelligence or a spent ability.
    const seat = killer.uid !== host.uid ? killer : person("Fixer"),
      previous = controller(seat.uid),
      replacement = await client();
    clients.push(replacement);
    await call(replacement, "recover", {
      code,
      credential: credentials.get(seat.uid),
    });
    await expect(call(previous, "heartbeat", { code })).rejects.toThrow(
      "no longer control",
    );
    expect((await readPrivate(previous)).status).toBe(403);
    g = await state(code);
    expect(g.players.find((p) => p.uid === replacement.uid)?.id).toBe(seat.id);
    if (seat.role === "Killer") expect(g.voteIntel?.[seat.id]).toHaveLength(1);
    else expect(g.players.find((p) => p.id === seat.id)?.used).toBe(true);
    const before = g.deadline;
    await call(replacement, "heartbeat", { code });
    expect((await state(code)).deadline).toBe(before);
    await expire();
    expect(g.phase).toBe("night");
    expect(g.day).toBe(2);
    await expect(
      roleCall("Hitman", "night", {
        action: { target: gf.id, active: false, confirmed: true },
      }),
    ).rejects.toThrow("closed");
    await expire();
    expect(g.phase).toBe("morning");
    await expire();
    expect(g.phase).toBe("discussion");
    expect(g.silenced).toBeNull();
    await expect(
      roleCall("Analyst", "inspectElimination", { target: doctor.id }),
    ).rejects.toThrow("eliminated by voting");
    const analyst = person("Analyst"),
      inspectId = crypto.randomUUID();
    await call(
      controller(analyst.uid),
      "inspectElimination",
      { code, version: g.version, target: hitman.id },
      inspectId,
    );
    await call(
      controller(analyst.uid),
      "inspectElimination",
      { code, version: g.version, target: hitman.id },
      inspectId,
    );
    g = await state(code);
    expect(g.reports[analyst.id]).toHaveLength(1);
    expect(g.reports[analyst.id][0].text).toBe(`${hitman.name}: Town.`);
    await expect(
      roleCall("Analyst", "inspectElimination", { target: hitman.id }),
    ).rejects.toThrow("unavailable");
    expect((await readPrivate(controller(mayor.uid), analyst.uid)).status).toBe(
      403,
    );
  },
  60000,
);
it("owner and seven guests preserve phases, votes and recovery without transferring administration", async () => {
  const clients = [
    await ownerClient(),
    ...(await Promise.all(Array.from({ length: 7 }, () => client()))),
  ];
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
  // Add a guest whose credential can transfer only their player seat.
  const guestJoin = await call(guests[0], "join", { code, name: "Guest0" });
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
  const original = g.players.find((p) => p.uid === guests[0].uid)!;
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
    expect(after.players.find((p) => p.uid === guests[0].uid)?.role).toBe(
      original.role,
    );
    expect(after.deadline).toBe(before.deadline);
  }
  await db
    .doc(`gamesV2/${code}`)
    .update({ phase: "voting", deadline: Date.now() + 90000 });
  g = await state(code);
  const target = g.players.find((p) => p.uid === host.uid)!;
  const voteId = crypto.randomUUID();
  await call(
    guests[0],
    "vote",
    {
      code,
      version: g.version,
      action: { target: target.id, active: false, confirmed: true },
    },
    voteId,
  );
  await call(
    guests[0],
    "vote",
    {
      code,
      version: g.version,
      action: { target: target.id, active: false, confirmed: true },
    },
    voteId,
  );
  await call(guests[0], "rename", { code, name: "Renamed guest" });
  await call(host, "heartbeat", { code });
  g = await state(code);
  expect(g.votes[original.id].target).toBe(target.id);
  const newDevice = await client();
  await expect(
    call(newDevice, "recover", { code, credential: "wrong".repeat(8) }),
  ).rejects.toThrow("Invalid recovery");
  await expect(
    call(newDevice, "recover", { code, credential: created.recovery }),
  ).rejects.toThrow("owner");
  await call(newDevice, "recover", { code, credential: guestJoin.recovery });
  g = await state(code);
  const recovered = g.players.find((p) => p.uid === newDevice.uid)!;
  expect(recovered.id).toBe(original.id);
  expect(recovered.role).toBe(original.role);
  expect(g.host).toBe(target.id);
  expect(g.votes[original.id].target).toBe(target.id);
  await expect(call(guests[0], "heartbeat", { code })).rejects.toThrow(
    "no longer control",
  );
  await expect(
    call(guests[0], "recover", { code, credential: guestJoin.recovery }),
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
  const host = await ownerClient(),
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
  ).rejects.toThrow("Host");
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
    const clients = [
      await ownerClient(),
      ...(await Promise.all(Array.from({ length: 7 }, () => client()))),
    ];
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
        (p) => p.alive && ["Mafia", "Killer", "Godfather"].includes(p.role),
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
  const user = await ownerClient();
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
  const host = await ownerClient(),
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
  const user = await ownerClient();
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
  const clients = [
    await ownerClient(),
    ...(await Promise.all(Array.from({ length: 7 }, () => client()))),
  ];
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

it("regular hosts create without owner passwords; global dashboard and delete stay owner-only", async () => {
  const owner = await ownerClient(),
    host = await client(),
    stranger = await client();
  await db.doc("gamesV2/legacy-config").set({ uid: "not-a-room" });
  const a = await call(host, "create", { name: "Host", settings: defaults });
  const listing = await call(owner, "listGames");
  expect(listing.games.some((g: any) => g.code === "legacy-config")).toBe(
    false,
  );
  expect((await db.doc("gamesV2/legacy-config").get()).exists).toBe(true);
  const b = await call(stranger, "create", {
    name: "Other host",
    settings: defaults,
  });
  for (const op of ["listGames", "closeGame", "deleteGame"])
    await expect(
      call(host, op, { code: b.code, isOwner: true, uid: owner.uid }),
    ).rejects.toThrow("owner");
  await expect(call(stranger, "endGame", { code: a.code })).rejects.toThrow(
    "host",
  );
  await call(host, "endGame", { code: a.code });
  await call(host, "endGame", { code: a.code });
  const ended = await state(a.code);
  expect(ended.closedLobby).toBe(true);
  expect(ended.deadline).toBeNull();
  expect(ended.history.filter((h) => h.includes("closed by"))).toHaveLength(1);
  expect((await state(b.code)).closedLobby).not.toBe(true);
  expect(
    (await call(owner, "listGames")).games.some(
      (g: any) => g.code === a.code && g.status === "Closed",
    ),
  ).toBe(true);
});

it.each(["in-person", "online"] as const)(
  "%s: owner closes another host's active match, blocks actions/recovery and notifies players",
  async (playingStyle) => {
    const owner = await ownerClient(),
      host = await client(),
      player = await client();
    const a = await call(host, "create", {
      name: "Host",
      settings: { ...defaults, playingStyle },
    });
    const joined = await call(player, "join", { code: a.code, name: "Player" });
    await db
      .doc(`gamesV2/${a.code}`)
      .update({ phase: "night", deadline: Date.now() - 10000, version: 2 });
    await call(owner, "closeGame", { code: a.code });
    const closed = await state(a.code);
    expect(closed.phase).toBe("over");
    expect(closed.closedBy).toBe("owner");
    expect(closed.day).toBe(0);
    expect(closed.actions).toEqual({});
    expect(closed.votes).toEqual({});
    const index = (await db.doc(`usersV2/${player.uid}`).get()).data();
    expect(index.active).toBeNull();
    expect(index.notice).toContain("closed by the owner");
    const projection = (await db.doc(`roomsV2/${a.code}`).get()).data();
    expect(projection.closedLobby).toBe(true);
    expect(projection.result).toContain("closed by");
    for (const op of [
      "night",
      "vote",
      "ready",
      "start",
      "join",
      "recover",
      "mediaToken",
      "rename",
    ])
      await expect(
        call(player, op, {
          code: a.code,
          version: 3,
          credential: joined.recovery,
        }),
      ).rejects.toThrow();
    await call(host, "heartbeat", { code: a.code });
    expect((await state(a.code)).version).toBe(closed.version);
  },
);

it("permanent deletion removes nested room/game data, retries after failure, and preserves other rooms and accounts", async () => {
  const owner = await ownerClient(),
    host = await client(),
    other = await client();
  const a = await call(host, "create", { name: "Host", settings: defaults });
  const b = await call(other, "create", { name: "Other", settings: defaults });
  await db
    .doc(`roomsV2/${a.code}/extra/one/nested/two`)
    .set({ disposable: true });
  await db.doc(`gamesV2/${a.code}/extra/one`).set({ disposable: true });
  const { manageGames } = await import("../server/management");
  const deletion = vi
    .spyOn(db, "recursiveDelete")
    .mockRejectedValueOnce(Error("simulated interruption"));
  await expect(
    manageGames(db, owner.uid, { op: "deleteGame", code: a.code }),
  ).rejects.toThrow("interruption");
  expect((await state(a.code)).deleting).toBe(true);
  deletion.mockRestore();
  await call(owner, "deleteGame", { code: a.code });
  await call(owner, "deleteGame", { code: a.code });
  for (const path of [
    `gamesV2/${a.code}`,
    `roomsV2/${a.code}`,
    `roomsV2/${a.code}/extra/one/nested/two`,
    `gamesV2/${a.code}/extra/one`,
    `roomsV2/${a.code}/private/${host.uid}`,
    `roomsV2/${a.code}/members/${host.uid}`,
    `mediaLocks/${a.code}`,
    `deletionJobs/${a.code}`,
  ])
    expect((await db.doc(path).get()).exists).toBe(false);
  expect((await db.doc(`retiredRooms/${a.code}`).get()).exists).toBe(true);
  expect((await state(b.code)).host).toBe(b.seat);
  expect((await db.doc(`usersV2/${other.uid}`).get()).data().active).toBe(
    b.code,
  );
  expect((await db.doc("config/owner").get()).data().uid).toBe(owner.uid);
  await expect(
    call(host, "join", { code: a.code, name: "Host" }),
  ).rejects.toThrow("not found");
});

it("password-only owner login works in two sessions; incorrect passwords, stale sessions and guest changes are denied", async () => {
  const { passwordRecord, limitAttempts } =
    await import("../server/owner-auth");
  const { getAuth } = await import("firebase-admin/auth");
  const owner = await ownerClient(),
    guest = await client();
  const password = "test-only-" + crypto.randomUUID(),
    next = "changed-test-" + crypto.randomUUID();
  await db.doc("config/ownerAuth").set(await passwordRecord(password));
  async function login(secret: string) {
    const custom = await call(guest, "ownerLogin", { password: secret });
    const r = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: custom.token, returnSecureToken: true }),
      },
    );
    const j = await r.json();
    if (!j.idToken) throw Error("Custom login failed");
    return {
      uid:
        j.localId ||
        JSON.parse(Buffer.from(j.idToken.split(".")[1], "base64url").toString())
          .sub,
      token: j.idToken,
    };
  }
  try {
    await expect(login("incorrect")).rejects.toThrow("Incorrect password");
    const phone = await login(password),
      laptop = await login(password);
    expect(phone.uid).toBe(owner.uid);
    expect(laptop.uid).toBe(owner.uid);
    expect((await call(phone, "session")).isOwner).toBe(true);
    expect((await call(laptop, "listGames")).games).toBeInstanceOf(Array);
    await expect(
      call(guest, "changeOwnerPassword", {
        currentPassword: password,
        newPassword: next,
        confirmPassword: next,
      }),
    ).rejects.toThrow("Owner");
    await expect(
      call(phone, "changeOwnerPassword", {
        currentPassword: "incorrect",
        newPassword: next,
        confirmPassword: next,
      }),
    ).rejects.toThrow("incorrect");
    await expect(
      call(phone, "changeOwnerPassword", {
        currentPassword: password,
        newPassword: next,
        confirmPassword: "different",
      }),
    ).rejects.toThrow("match");
    await call(phone, "changeOwnerPassword", {
      currentPassword: password,
      newPassword: next,
      confirmPassword: next,
    });
    await expect(call(laptop, "listGames")).rejects.toThrow();
    await expect(call(phone, "session")).rejects.toThrow();
    await expect(login(password)).rejects.toThrow("Incorrect password");
    expect((await call(await login(next), "session")).isOwner).toBe(true);
    const address = crypto.randomUUID();
    for (let i = 0; i < 10; i++) await limitAttempts(db, address, "test");
    await expect(limitAttempts(db, address, "test")).rejects.toThrow(
      "Too many attempts",
    );
    expect((await getAuth(admin).getUser(guest.uid)).uid).toBe(guest.uid);
  } finally {
    await db.doc("config/ownerAuth").delete();
  }
});

it.each(["in-person", "online"] as const)(
  "%s: Return Home releases a finished room, never an active game or a newer room",
  async (playingStyle) => {
    const host = await client(),
      guest = await client();
    const made = await call(host, "create", {
      name: "Host",
      settings: { ...defaults, playingStyle },
    });
    await call(guest, "join", { code: made.code, name: "Guest" });
    await expect(
      call(guest, "leaveFinished", { code: made.code }),
    ).rejects.toThrow("still active");
    expect((await db.doc(`usersV2/${guest.uid}`).get()).data().active).toBe(
      made.code,
    );
    await db
      .doc(`gamesV2/${made.code}`)
      .update({ phase: "over", deadline: null });
    await call(guest, "leaveFinished", { code: made.code });
    await call(guest, "leaveFinished", { code: made.code });
    expect(
      (await db.doc(`usersV2/${guest.uid}`).get()).data().active,
    ).toBeNull();
    expect((await db.doc(`usersV2/${host.uid}`).get()).data().active).toBe(
      made.code,
    );
    const newer = await call(guest, "create", {
      name: "New host",
      settings: defaults,
    });
    await call(guest, "leaveFinished", { code: made.code });
    expect((await db.doc(`usersV2/${guest.uid}`).get()).data().active).toBe(
      newer.code,
    );
  },
);

it.each(["plus", "classic"] as const)(
  "%s: resolved ballot visibility, dead-only role reads, and active-room projection migration",
  async (mode) => {
    const clients = await Promise.all(
      Array.from({ length: 8 }, () => client()),
    );
    const host = clients[0];
    const created = await call(host, "create", {
      name: "Visibility host",
      settings: { ...defaults, mode, lineup: recommended(8, mode) },
    });
    const code = created.code;
    for (let i = 1; i < 8; i++)
      await call(clients[i], "join", { code, name: "Visibility " + i });
    let g = await state(code);
    await call(host, "start", { code, version: g.version });
    g = await state(code);
    if (g.phase === "reveal")
      for (const c of clients)
        await call(c, "ready", { code, version: g.version });
    g = await state(code);
    const controlled = (id: string) => clients.find((c) => c.uid === id)!;
    async function privateRead(c: Client, uid = c.uid) {
      return fetch(
        `http://127.0.0.1:8085/v1/projects/${project}/databases/(default)/documents/roomsV2/${code}/private/${uid}`,
        { headers: { Authorization: "Bearer " + c.token } },
      );
    }
    const gf = g.players.find((p) => p.role === "Godfather")!;
    const towns = g.players.filter((p) => team(p.role) === "Town");
    if (mode === "classic") {
      const mafia = g.players.find((p) => p.role === "Mafia")!;
      await call(controlled(gf.uid), "night", {
        code,
        version: g.version,
        action: { target: towns[0].id, active: false, confirmed: false },
      });
      let view = (
        await db.doc(`roomsV2/${code}/private/${mafia.uid}`).get()
      ).data();
      expect(view.collective.find((v: any) => v.id === gf.id)).toEqual({
        id: gf.id,
        target: towns[0].id,
        confirmed: false,
      });
      const firstUpdate = (
        await db.doc(`roomsV2/${code}/private/${mafia.uid}`).get()
      ).updateTime;
      await call(controlled(gf.uid), "night", {
        code,
        version: g.version,
        action: { target: towns[0].id, active: false, confirmed: true },
      });
      const second = await db.doc(`roomsV2/${code}/private/${mafia.uid}`).get();
      expect(second.updateTime.isEqual(firstUpdate)).toBe(false);
      expect(
        second.data().collective.find((v: any) => v.id === gf.id).confirmed,
      ).toBe(true);
      expect(
        (await db.doc(`roomsV2/${code}/private/${towns[0].uid}`).get()).data()
          .collective,
      ).toEqual([]);
    }
    g = await state(code);
    const victim = g.players.find((p) => p.id === towns[0].id)!;
    victim.alive = false;
    const version = g.version + 1,
      deadline = Date.now() + 90000,
      actions = structuredClone(g.actions);
    await db.doc(`gamesV2/${code}`).update({
      players: g.players,
      phase: "voting",
      day: 1,
      version,
      deadline,
      votes: {},
      projectionVersion: 0,
    });
    // Simulate an existing private projection from before this release.
    await db
      .doc(`roomsV2/${code}/private/${victim.uid}`)
      .set({ id: victim.id, role: victim.role });
    await call(host, "heartbeat", { code });
    g = await state(code);
    expect(g.version).toBe(version);
    expect(g.deadline).toBe(deadline);
    expect(g.actions).toEqual(actions);
    const dead = controlled(victim.uid),
      living = controlled(gf.uid);
    const own = await privateRead(dead);
    expect(own.status).toBe(200);
    expect(
      (await own.json()).fields.spectatorRoles.arrayValue.values,
    ).toHaveLength(8);
    const livingView = (
      await db.doc(`roomsV2/${code}/private/${gf.uid}`).get()
    ).data();
    expect(livingView.spectatorRoles).toEqual([]);
    expect((await privateRead(living, dead.uid)).status).toBe(403);
    expect(
      (await db.doc(`roomsV2/${code}`).get())
        .data()
        .players.every((p: any) => !("role" in p)),
    ).toBe(true);
    for (const p of g.players.filter((p) => p.alive))
      await call(controlled(p.uid), "vote", {
        code,
        version,
        action: {
          target: p.id === gf.id ? towns[1].id : gf.id,
          confirmed: true,
          active: false,
        },
      });
    const publicRoom = (await db.doc(`roomsV2/${code}`).get()).data();
    expect(publicRoom.voteResults[0].votes).toHaveLength(7);
    if (mode === "plus") {
      expect(publicRoom.voteResults[0]).not.toHaveProperty("counts");
      expect(JSON.stringify(publicRoom)).not.toMatch(
        /weight|fixerTarget|voteIntel|totals/,
      );
    } else expect(publicRoom.voteResults[0].counts[gf.id]).toBe(6);
    expect(
      (await db.doc(`roomsV2/${code}/private/${gf.uid}`).get()).data()
        .spectatorRoles,
    ).toHaveLength(8);
  },
);

import { describe, it, expect } from "vitest";
import {
  defaults,
  newGame,
  newPlayer,
  recommended as currentRecommended,
  validateSettings as currentValidateSettings,
  team,
  investigation,
  type Game,
  type Role,
} from "../shared/model";
import * as e from "../shared/engine";
// Retain v2 regression coverage for already-persisted rooms.
const recommended = (
  n: number,
  mode: "plus" | "classic" = "plus",
  version = 2,
) => currentRecommended(n, mode, version);
const validateSettings = (s: Parameters<typeof currentValidateSettings>[0]) =>
  currentValidateSettings(s, 2);
const expected: Record<number, Role[]> = {
  8: [
    "Godfather",
    "Killer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
  ],
  9: [
    "Godfather",
    "Killer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
  ],
  10: [
    "Godfather",
    "Killer",
    "Accountant",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
  ],
  11: [
    "Godfather",
    "Killer",
    "Accountant",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Analyst",
  ],
  12: [
    "Godfather",
    "Killer",
    "Accountant",
    "Silencer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
  ],
  13: [
    "Godfather",
    "Killer",
    "Accountant",
    "Silencer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
    "Analyst",
  ],
  14: [
    "Godfather",
    "Killer",
    "Accountant",
    "Silencer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
    "Analyst",
    "Town",
  ],
  15: [
    "Godfather",
    "Killer",
    "Accountant",
    "Silencer",
    "Fixer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
    "Analyst",
    "Town",
  ],
  16: [
    "Godfather",
    "Killer",
    "Accountant",
    "Silencer",
    "Fixer",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
    "Analyst",
    "Town",
    "Town",
  ],
};
function seeded(seed = 72) {
  return (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  };
}
function fixture(n = 16) {
  const deck = recommended(n);
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "P0", 1000),
    { ...defaults, size: n },
    1000,
  );
  g.players = deck.map((r, i) => ({
    ...newPlayer(String(i), `u${i}`, `P${i}`, 1000),
    role: r,
    bullet: r === "Hitman",
    vests: r === "Bodyguard" ? 1 : 0,
  }));
  g.rulesVersion = 2;
  delete g.analystAtNight; // Absent on already-assigned v2 rooms.
  g.phase = "reveal";
  g.deadline = 2000;
  e.advance(g, 2000, seeded());
  return g;
}
const player = (g: Game, role: Role) => g.players.find((p) => p.role === role)!;
function act(g: Game, role: Role, target: string | null, active = false) {
  e.submitNight(
    g,
    player(g, role),
    { target, active, confirmed: true },
    g.started + 100,
  );
}
function nextNight(g: Game) {
  if (g.phase === "night") e.resolveNight(g, g.deadline!, seeded());
  g.phase = "results";
  g.deadline = g.started + 200000;
  e.advance(g, g.deadline, seeded());
}
describe("approved Plus configuration", () => {
  it.each(Object.keys(expected).map(Number))("exact lineup at %i", (n) => {
    expect(recommended(n)).toEqual(expected[n]);
    expect(recommended(n).filter((r) => r === "Killer")).toHaveLength(1);
    expect(recommended(n)).not.toContain("Mafia");
    expect(validateSettings({ ...defaults, size: n })).toEqual([]);
    expect(recommended(n, "classic")).not.toContain("Killer");
    expect(recommended(n, "plus", 1)).toContain("Mafia");
  });
  it("keeps true teams separate from investigation appearances", () => {
    for (const r of ["Killer", "Silencer", "Fixer", "Accountant"] as Role[])
      expect(team(r)).toBe("Mafia");
    expect(team("Analyst")).toBe("Town");
    expect(team("Hitman")).toBe("Town");
    expect(investigation("Hitman")).toBe("Mafia");
    expect(investigation("Godfather")).toBe("Town");
  });
  it("rejects duplicate/legacy Killers and unsupported custom resources", () => {
    expect(validateSettings({ ...defaults, vests: 2 })).not.toEqual([]);
    expect(
      validateSettings({
        ...defaults,
        custom: true,
        lineup: recommended(8).map((r) => (r === "Killer" ? "Mafia" : r)),
      }),
    ).not.toEqual([]);
    expect(
      validateSettings({
        ...defaults,
        mode: "classic",
        custom: true,
        lineup: recommended(8),
      }),
    ).not.toEqual([]);
  });
});
describe("approved Plus first night and information", () => {
  it("Godfather directly attacks, excludes the unlabeled pair and can kill unknown Mafia", () => {
    const g = fixture();
    const gf = player(g, "Godfather"),
      killer = player(g, "Killer"),
      hitman = player(g, "Hitman");
    const view = e.privateView(g, gf);
    expect(view.kind).toBe("target");
    expect(view.hiddenPair.slice().sort()).toEqual(
      [killer.id, hitman.id].sort(),
    );
    expect(view.targets).not.toContain(killer.id);
    expect(view.targets).not.toContain(hitman.id);
    expect(view.teammateRoles).toEqual([]);
    expect(view.options).toEqual([]);
    expect(e.nightKind(g, killer)).toBe("none");
    expect(e.nightKind(g, hitman)).toBe("none");
    act(g, "Godfather", player(g, "Accountant").id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(player(g, "Accountant").alive).toBe(false);
    expect(e.privateView(g, gf).teammateRoles).toEqual(
      expect.arrayContaining([
        { id: player(g, "Silencer").id, role: "Silencer" },
      ]),
    );
    expect(e.privateView(g, gf).teammates).not.toContain(
      player(g, "Accountant").id,
    );
    expect(e.privateView(g, gf).teammates).not.toContain(killer.id);
    expect(e.privateView(g, hitman).teammateRoles).toEqual([]);
    expect(e.privateView(g, player(g, "Fixer")).teammateRoles).toContainEqual({
      id: killer.id,
      role: "Killer",
    });
  });
  it("Journalist automatically gets Godfather and two other living Town, once only", () => {
    const g = fixture();
    const journalist = player(g, "Journalist"),
      gf = player(g, "Godfather");
    expect(e.nightKind(g, journalist)).toBe("none");
    act(g, "Godfather", player(g, "Doctor").id);
    e.resolveNight(g, g.deadline!, seeded());
    const report = g.reports[journalist.id][0].text;
    expect(report).toContain(`${gf.name}`);
    expect(report).not.toContain("Godfather");
    const names = report
      .replace("Morning 1 report: ", "")
      .replace(/\.$/, "")
      .split(", ");
    expect(names).toHaveLength(3);
    expect(new Set(names).size).toBe(3);
    expect(names).not.toContain(journalist.name);
    expect(names).not.toContain(player(g, "Doctor").name);
    expect(
      g.players.filter(
        (p) => names.includes(p.name) && team(p.role) === "Town",
      ),
    ).toHaveLength(2);
    nextNight(g);
    e.resolveNight(g, g.deadline!, seeded());
    expect(g.reports[journalist.id]).toHaveLength(1);
    expect(e.privateView(g, player(g, "Mayor")).reports).toEqual([]);
  });
  it("a Journalist killed on Night 1 never receives a report", () => {
    const g = fixture();
    act(g, "Godfather", player(g, "Journalist").id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(g.reports[player(g, "Journalist").id]).toBeUndefined();
  });
  it("one Detective and Spy result, including concealed Godfather and Accountant visits", () => {
    const g = fixture();
    act(g, "Godfather", player(g, "Mayor").id);
    act(g, "Accountant", player(g, "Godfather").id);
    act(g, "Spy", player(g, "Godfather").id);
    act(g, "Detective", player(g, "Hitman").id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(g.reports[player(g, "Spy").id]).toHaveLength(1);
    expect(g.reports[player(g, "Spy").id][0].text).toContain("Visited nobody");
    expect(g.reports[player(g, "Detective").id]).toHaveLength(1);
    expect(g.reports[player(g, "Detective").id][0].text).toContain("Mafia");
  });
});
function voteOut(g: Game, id: string) {
  g.phase = "voting";
  g.votes = {};
  const alive = g.players.filter((p) => p.alive);
  for (const p of alive)
    g.votes[p.id] = {
      target: p.id === id ? alive.find((x) => x.id !== id)!.id : id,
      active: false,
      confirmed: true,
    };
  e.resolveVotes(g, g.started + 1000, seeded());
}
function ballots(
  g: Game,
  a: string,
  b: string,
  totalA: number,
  canceled?: string,
) {
  const alive = g.players.filter((p) => p.alive);
  g.votes = {};
  const weight = (id: string) => (byId(id).role === "Mayor" ? 2 : 1);
  const byId = (id: string) => g.players.find((p) => p.id === id)!;
  g.votes[a] = { target: b, active: false, confirmed: true };
  g.votes[b] = { target: a, active: false, confirmed: true };
  let remaining = totalA - (canceled === b ? 0 : weight(b));
  for (const p of alive.filter((p) => p.id !== a && p.id !== b)) {
    const w = weight(p.id);
    const target = p.id !== canceled && remaining >= w ? a : b;
    g.votes[p.id] = { target, active: false, confirmed: true };
    if (target === a) remaining -= w;
  }
  expect(remaining).toBe(0);
  for (const p of alive) expect(g.votes[p.id].target).not.toBe(p.id);
}
describe("approved Plus attacker selection and protection", () => {
  it("Night 2 names stay unlabeled, selected visits execute, and Hitman's spent bullet never reveals its role", () => {
    const g = fixture();
    nextNight(g);
    const gf = player(g, "Godfather"),
      hitman = player(g, "Hitman"),
      doctor = player(g, "Doctor"),
      victim = player(g, "Mayor");
    const choices = e.privateView(g, gf).attackerChoices;
    expect(choices).toHaveLength(2);
    expect(Object.keys(choices[0]).sort()).toEqual(["id", "seat"]);
    act(g, "Hitman", victim.id);
    act(g, "Doctor", victim.id);
    act(g, "Killer", doctor.id);
    act(g, "Godfather", choices.find((c) => c.seat === hitman.id)!.id);
    act(g, "Spy", gf.id);
    act(g, "Detective", gf.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(victim.alive).toBe(true);
    expect(doctor.alive).toBe(true);
    expect(hitman.bullet).toBe(false);
    expect(e.privateView(g, gf).hitmanKnown).toBeNull();
    expect(
      e
        .privateView(g, gf)
        .teammateRoles.some((t) => t.role === "Killer" || t.role === "Hitman"),
    ).toBe(false);
    expect(g.reports[player(g, "Spy").id].at(-1)!.text).toContain(hitman.name);
    expect(g.reports[player(g, "Detective").id].at(-1)!.text).toContain("Town");
    nextNight(g);
    expect(
      e.privateView(g, gf).attackerChoices.map((c) => c.seat),
    ).not.toContain(hitman.id);
  });
  it("unselected submitted attacks never execute; Spy can watch them", () => {
    const g = fixture();
    nextNight(g);
    const gf = player(g, "Godfather"),
      killer = player(g, "Killer"),
      victim = player(g, "Mayor"),
      other = player(g, "Doctor");
    act(g, "Killer", victim.id);
    act(g, "Hitman", other.id);
    act(g, "Spy", player(g, "Hitman").id);
    act(
      g,
      "Godfather",
      e.privateView(g, gf).attackerChoices.find((c) => c.seat === killer.id)!
        .id,
    );
    e.resolveNight(g, g.deadline!, seeded());
    expect(victim.alive).toBe(false);
    expect(other.alive).toBe(true);
    expect(player(g, "Hitman").bullet).toBe(true);
    expect(g.reports[player(g, "Spy").id].at(-1)!.text).toContain(other.name);
  });
  it("selecting Hitman without a submitted target spends no bullet; dead Hitman is removed", () => {
    const g = fixture();
    nextNight(g);
    const hitman = player(g, "Hitman");
    act(
      g,
      "Godfather",
      e
        .privateView(g, player(g, "Godfather"))
        .attackerChoices.find((c) => c.seat === hitman.id)!.id,
    );
    e.resolveNight(g, g.deadline!, seeded());
    expect(hitman.bullet).toBe(true);
    voteOut(g, hitman.id);
    nextNight(g);
    expect(
      e
        .privateView(g, player(g, "Godfather"))
        .attackerChoices.map((c) => c.seat),
    ).not.toContain(hitman.id);
  });
  it("Accountant's concealment hides Killer's visit without blocking the kill, and its own visit remains watchable", () => {
    const g = fixture();
    nextNight(g);
    const killer = player(g, "Killer"),
      gf = player(g, "Godfather"),
      victim = player(g, "Mayor");
    const accountant = player(g, "Accountant");
    expect(
      e
        .targets(g, accountant)
        .map((p) => p.role)
        .sort(),
    ).toEqual(["Godfather", "Killer"]);
    act(g, "Killer", victim.id);
    act(
      g,
      "Godfather",
      e.privateView(g, gf).attackerChoices.find((c) => c.seat === killer.id)!
        .id,
    );
    act(g, "Accountant", killer.id);
    act(g, "Spy", killer.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(victim.alive).toBe(false);
    expect(g.reports[player(g, "Spy").id].at(-1)!.text).toContain(
      "Visited nobody",
    );
    nextNight(g);
    act(g, "Accountant", gf.id);
    act(g, "Spy", accountant.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(g.reports[player(g, "Spy").id].at(-1)!.text).toContain(gf.name);
    gf.alive = false;
    killer.alive = false;
    expect(e.nightKind(g, accountant)).toBe("none");
  });
  it("Godfather takeover and all direct target selectors exclude Hitman; fallback Killer can kill Hitman", () => {
    const g = fixture();
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Killer").id);
    nextNight(g);
    const gf = player(g, "Godfather"),
      hitman = player(g, "Hitman");
    expect(e.nightKind(g, gf)).toBe("target");
    expect(e.nightKind(g, hitman)).toBe("none");
    expect(e.targets(g, gf).map((p) => p.id)).not.toContain(hitman.id);
    expect(() => act(g, "Godfather", hitman.id)).toThrow("Invalid target");
    act(g, "Godfather", player(g, "Doctor").id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(e.privateView(g, gf).canShoot).toBe(true);
    expect(e.privateView(g, gf).shotTargets).not.toContain(hitman.id);
    expect(() => e.shoot(g, gf, hitman.id, g.started + 10)).toThrow(
      "Invalid target",
    );
    const fallback = fixture();
    e.resolveNight(fallback, fallback.deadline!, seeded());
    voteOut(fallback, player(fallback, "Godfather").id);
    nextNight(fallback);
    expect(e.nightKind(fallback, player(fallback, "Hitman"))).toBe("none");
    act(fallback, "Killer", player(fallback, "Hitman").id);
    e.resolveNight(fallback, fallback.deadline!, seeded());
    expect(player(fallback, "Hitman").alive).toBe(false);
  });
  it("missing actions do nothing and editing still cancels/requires confirmation", () => {
    const g = fixture(8);
    for (const p of g.players.filter((p) => e.nightKind(g, p) !== "none"))
      e.submitNight(
        g,
        p,
        { target: null, active: false, confirmed: true },
        3000,
      );
    expect(g.finalDeadline).toBe(8000);
    e.submitNight(
      g,
      player(g, "Godfather"),
      { target: player(g, "Doctor").id, active: false, confirmed: true },
      4000,
    );
    expect(g.finalDeadline).toBeNull();
    expect(g.actions[player(g, "Godfather").id].confirmed).toBe(false);
    e.submitNight(
      g,
      player(g, "Godfather"),
      { target: player(g, "Doctor").id, active: false, confirmed: true },
      4500,
    );
    expect(g.finalDeadline).toBe(9500);
    const empty = fixture();
    e.resolveNight(empty, empty.deadline!, seeded());
    expect(empty.players.every((p) => p.alive)).toBe(true);
  });
  it("Doctor self-protection and consecutive-target restriction remain, without vest restoration", () => {
    const g = fixture();
    const doctor = player(g, "Doctor");
    act(g, "Doctor", doctor.id);
    act(g, "Godfather", doctor.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(doctor.alive).toBe(true);
    nextNight(g);
    expect(() => act(g, "Doctor", doctor.id)).toThrow("Invalid target");
  });
  it("Bodyguard's personal Night 1 vest is destroyed; others receive no night protection", () => {
    const g = fixture();
    const guard = player(g, "Bodyguard");
    expect(e.nightKind(g, guard)).toBe("none");
    act(g, "Godfather", guard.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(guard.alive).toBe(true);
    expect(guard.vests).toBe(0);
    nextNight(g);
    expect(e.nightKind(g, guard)).toBe("none");
    act(g, "Doctor", guard.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(guard.vests).toBe(0);
    const intact = fixture();
    nextNight(intact);
    const target = player(intact, "Mayor");
    act(intact, "Bodyguard", target.id);
    act(intact, "Killer", target.id);
    act(
      intact,
      "Godfather",
      e
        .privateView(intact, player(intact, "Godfather"))
        .attackerChoices.find((c) => c.seat === player(intact, "Killer").id)!
        .id,
    );
    e.resolveNight(intact, intact.deadline!, seeded());
    expect(target.alive).toBe(false);
    expect(player(intact, "Bodyguard").vests).toBe(1);
  });
  it("an intact Bodyguard blocks the next daytime shot, consuming both shot and vest without revealing Godfather", () => {
    const g = fixture();
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Killer").id);
    nextNight(g);
    const victim = player(g, "Mayor"),
      gf = player(g, "Godfather"),
      guard = player(g, "Bodyguard");
    act(g, "Bodyguard", victim.id);
    e.resolveNight(g, g.deadline!, seeded());
    e.shoot(g, gf, victim.id, g.started + 10);
    expect(victim.alive).toBe(true);
    expect(gf.bullet).toBe(false);
    expect(gf.used).toBe(true);
    expect(guard.vests).toBe(0);
    expect(g.history.at(-1)).toBe("A daytime shot was blocked.");
    expect(() => e.shoot(g, gf, victim.id, g.started + 20)).toThrow(
      "Shot unavailable",
    );
    nextNight(g);
    expect(gf.bullet).toBe(false);
  });
  it("the conditional daytime bullet is secret, permits friendly fire, and never performs its own victory check", () => {
    const g = fixture();
    const gf = player(g, "Godfather");
    expect(() =>
      e.shoot(g, gf, player(g, "Mayor").id, g.started + 1),
    ).toThrow();
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Killer").id);
    expect(gf.bullet).toBe(true);
    expect(e.privateView(g, gf).canShoot).toBe(false);
    nextNight(g);
    expect(() =>
      e.shoot(g, gf, player(g, "Mayor").id, g.started + 1),
    ).toThrow();
    act(g, "Doctor", player(g, "Accountant").id);
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    const accountant = player(g, "Accountant");
    e.shoot(g, gf, accountant.id, g.started + 1);
    expect(accountant.alive).toBe(false);
    expect(g.winner).toBeNull();
    expect(g.phase).toBe("morning");
    expect(g.history.at(-1)).not.toContain(gf.name);
    expect(g.history.at(-1)).not.toContain("Godfather");
    const parity = fixture();
    player(parity, "Killer").alive = false;
    const keep = [
      "Godfather",
      "Accountant",
      "Silencer",
      "Hitman",
      "Detective",
      "Doctor",
      "Spy",
    ];
    parity.players.forEach((p) => (p.alive = keep.includes(p.role)));
    parity.phase = "discussion";
    player(parity, "Godfather").bullet = true;
    e.shoot(
      parity,
      player(parity, "Godfather"),
      player(parity, "Doctor").id,
      3000,
    );
    expect(parity.winner).toBeNull();
    expect(parity.phase).toBe("discussion");
    voteOut(parity, player(parity, "Spy").id);
    expect(parity.winner).toBe("Mafia");
  });
});
describe("approved Plus supporting abilities and vote privacy", () => {
  it("Silencer spends once at night and silences exactly the following full discussion", () => {
    const g = fixture();
    const silencer = player(g, "Silencer"),
      victim = player(g, "Mayor");
    expect(e.targets(g, silencer).every((p) => team(p.role) === "Town")).toBe(
      true,
    );
    act(g, "Silencer", victim.id);
    e.resolveNight(g, g.deadline!, seeded());
    expect(silencer.used).toBe(true);
    expect(e.privateView(g, victim).silenced).toBe(false);
    e.advance(g, g.deadline!, seeded());
    expect(e.privateView(g, victim).silenced).toBe(true);
    expect(e.privateView(g, player(g, "Spy")).silenced).toBe(false);
    e.advance(g, g.deadline!, seeded());
    expect(e.privateView(g, victim).silenced).toBe(false);
    e.submitVote(
      g,
      victim,
      { target: player(g, "Godfather").id, confirmed: true, active: false },
      g.started + 1,
      seeded(),
    );
    expect(g.votes[victim.id].confirmed).toBe(true);
    nextNight(g);
    expect(e.nightKind(g, silencer)).toBe("none");
    expect(g.silenced).toBeNull();
  });
  it("Fixer cancels all Mayor weight without notifying the voter or disclosing it publicly", () => {
    const g = fixture();
    const fixer = player(g, "Fixer"),
      mayor = player(g, "Mayor"),
      a = player(g, "Godfather"),
      b = player(g, "Hitman");
    expect(() => e.cancelVote(g, fixer, mayor.id)).toThrow();
    g.phase = "voting";
    // Seven votes for A plus Mayor's two; eight for B. Canceling Mayor makes B win.
    ballots(g, a.id, b.id, 7, mayor.id);
    g.votes[mayor.id] = { target: a.id, active: false, confirmed: true };
    const before = e.privateView(g, mayor);
    e.cancelVote(g, fixer, mayor.id);
    expect(e.privateView(g, mayor)).toEqual(before);
    expect(fixer.used).toBe(true);
    e.resolveVotes(g, 3000, seeded());
    expect(b.alive).toBe(false);
    expect(a.alive).toBe(true);
    const intel = e.privateView(g, player(g, "Killer")).voteIntel;
    expect(intel).toHaveLength(1);
    expect(intel[0].votes).toContainEqual({ voter: mayor.id, target: a.id });
    expect(Object.keys(intel[0].votes[0]).sort()).toEqual(["target", "voter"]);
    for (const p of g.players.filter((p) => p.role !== "Killer"))
      expect(e.privateView(g, p).voteIntel).toEqual([]);
    expect(JSON.stringify(e.publicView(g))).not.toMatch(
      /fixerTarget|voteIntel|canceled|totals|weight/,
    );
  });
  it("one runoff clears Fixer's effect but never restores the use, and Killer receives both rounds", () => {
    const g = fixture(16);
    g.phase = "voting";
    const a = player(g, "Godfather"),
      b = player(g, "Hitman"),
      fixer = player(g, "Fixer");
    e.cancelVote(g, fixer, fixer.id);
    ballots(g, a.id, b.id, 8, fixer.id);
    e.resolveVotes(g, 3000, seeded());
    expect(g.round).toBe(1);
    expect(g.fixerTarget).toBeNull();
    expect(() => e.cancelVote(g, fixer, a.id)).toThrow();
    ballots(g, a.id, b.id, 8);
    // With Mayor restored this second round has odd total weight and a winner.
    e.resolveVotes(g, 4000, seeded());
    expect(g.phase).toBe("results");
    expect(e.privateView(g, player(g, "Killer")).voteIntel).toHaveLength(2);
    expect(fixer.used).toBe(true);
  });
  it("a second tied runoff eliminates nobody; Mayor weighting and completed-round intelligence persist", () => {
    const g = fixture(12);
    act(g, "Godfather", player(g, "Doctor").id);
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    const a = player(g, "Godfather"),
      b = player(g, "Hitman");
    g.phase = "voting";
    ballots(g, a.id, b.id, 6);
    e.resolveVotes(g, 3000, seeded());
    expect(g.round).toBe(1);
    ballots(g, a.id, b.id, 6);
    e.resolveVotes(g, 4000, seeded());
    expect(g.phase).toBe("results");
    expect(a.alive && b.alive).toBe(true);
    expect(e.privateView(g, player(g, "Killer")).voteIntel).toHaveLength(2);
    expect(player(g, "Judge").used).toBe(true);
  });
  it("Analyst optionally inspects only prior vote eliminations, returns Hitman as Town, and cannot repeat", () => {
    const g = fixture();
    const analyst = player(g, "Analyst"),
      hitman = player(g, "Hitman"),
      victim = player(g, "Doctor");
    act(g, "Godfather", victim.id);
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, hitman.id);
    expect(g.reports[analyst.id]).toBeUndefined();
    nextNight(g);
    e.resolveNight(g, g.deadline!, seeded());
    e.advance(g, g.deadline!, seeded());
    expect(e.privateView(g, analyst).analystTargets).toContain(hitman.id);
    expect(e.privateView(g, analyst).analystTargets).not.toContain(victim.id);
    expect(() => e.inspectElimination(g, analyst, victim.id)).toThrow(
      "eliminated by voting",
    );
    e.inspectElimination(g, analyst, hitman.id);
    expect(g.reports[analyst.id][0].text).toBe(`${hitman.name}: Town.`);
    expect(() => e.inspectElimination(g, analyst, hitman.id)).toThrow(
      "unavailable",
    );
    expect(e.privateView(g, player(g, "Mayor")).analystTargets).toEqual([]);
  });
  it("Analyst receives actual Mafia only, rejects shot deaths, and a dead Analyst cannot inspect", () => {
    const g = fixture();
    e.resolveNight(g, g.deadline!, seeded());
    const target = player(g, "Accountant"),
      analyst = player(g, "Analyst");
    voteOut(g, target.id);
    nextNight(g);
    e.resolveNight(g, g.deadline!, seeded());
    e.advance(g, g.deadline!, seeded());
    const shot = player(g, "Doctor");
    shot.alive = false;
    g.deaths!.push({ id: shot.id, day: g.day, cause: "shot" });
    expect(() => e.inspectElimination(g, analyst, shot.id)).toThrow(
      "eliminated by voting",
    );
    analyst.alive = false;
    expect(() => e.inspectElimination(g, analyst, target.id)).toThrow(
      "unavailable",
    );
    analyst.alive = true;
    e.inspectElimination(g, analyst, target.id);
    expect(g.reports[analyst.id][0].text).toBe(`${target.name}: Mafia.`);
    expect(g.reports[analyst.id][0].text).not.toContain("Accountant");
  });
  it("Killer keeps earned intelligence when eliminated but receives no new rounds after death", () => {
    const g = fixture();
    e.resolveNight(g, g.deadline!, seeded());
    const killer = player(g, "Killer");
    voteOut(g, killer.id);
    expect(e.privateView(g, killer).voteIntel).toHaveLength(1);
    nextNight(g);
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Doctor").id);
    expect(e.privateView(g, killer).voteIntel).toHaveLength(1);
  });
  it("Judge still consumes activation, prevents the vote death, and does not create an Analyst target", () => {
    const g = fixture();
    const target = player(g, "Killer");
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, target.id);
    expect(target.alive).toBe(true);
    expect(player(g, "Judge").used).toBe(true);
    expect(g.deaths).not.toContainEqual(
      expect.objectContaining({ id: target.id, cause: "vote" }),
    );
    expect(g.result).toContain("Judge canceled");
    expect(player(g, "Godfather").bullet).toBe(false);
  });
});
describe("approved Plus balance and normal victory", () => {
  it.each(Object.keys(expected).map(Number))(
    "no first-round victory at %i for every eligible Night 1 victim and subsequent vote elimination",
    (n) => {
      const base = fixture(n);
      const gf = player(base, "Godfather");
      for (const victim of [null, ...e.targets(base, gf).map((p) => p.id)]) {
        const night = structuredClone(base);
        if (victim) act(night, "Godfather", victim);
        e.resolveNight(night, night.deadline!, seeded());
        expect(night.winner).toBeNull();
        for (const candidate of night.players.filter((p) => p.alive)) {
          for (const judge of [false, true]) {
            const voting = structuredClone(night);
            voting.judge = judge;
            voteOut(voting, candidate.id);
            expect(voting.winner).toBeNull();
          }
        }
      }
    },
  );
  it("a genuine Voting 2 parity victory is allowed without forced extra rounds", () => {
    const g = fixture(8);
    act(g, "Godfather", player(g, "Doctor").id);
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Spy").id);
    expect(g.winner).toBeNull();
    nextNight(g);
    act(g, "Killer", player(g, "Journalist").id);
    act(
      g,
      "Godfather",
      e
        .privateView(g, player(g, "Godfather"))
        .attackerChoices.find((c) => c.seat === player(g, "Killer").id)!.id,
    );
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, player(g, "Mayor").id);
    expect(g.winner).toBe("Mafia");
    expect(g.phase).toBe("over");
  });
});

describe("Judge nighttime cancellation", () => {
  it("can save the ability at night, then spend it for exactly one following day", () => {
    const g = fixture();
    const judge = player(g, "Judge");
    act(g, "Judge", null, false);
    e.resolveNight(g, g.deadline!, seeded());
    expect(judge.used).toBe(false);
    voteOut(g, player(g, "Town").id);
    expect(g.result).not.toContain("Judge canceled");
    nextNight(g);
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    expect(judge.used).toBe(true);
    expect(() =>
      e.submitNight(
        g,
        judge,
        { target: null, active: true, confirmed: true },
        g.started + 1,
      ),
    ).toThrow();
    const saved = player(g, "Detective");
    voteOut(g, saved.id);
    expect(saved.alive).toBe(true);
    expect(g.result).toContain("No one is eliminated by voting");
    nextNight(g);
    expect(g.judge).toBe(false);
    expect(e.nightKind(g, judge)).toBe("none");
    e.resolveNight(g, g.deadline!, seeded());
    voteOut(g, saved.id);
    expect(saved.alive).toBe(false);
  });
  it("announces cancellation after a tied runoff and retains both normal ballot records", () => {
    const g = fixture(12);
    act(g, "Godfather", player(g, "Doctor").id);
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    const a = player(g, "Godfather"),
      b = player(g, "Hitman");
    g.phase = "voting";
    ballots(g, a.id, b.id, 6);
    e.resolveVotes(g, 3000, seeded());
    expect(g.phase).toBe("voting");
    expect(g.round).toBe(1);
    ballots(g, a.id, b.id, 6);
    e.resolveVotes(g, 4000, seeded());
    expect(g.result).toContain("Judge canceled the vote");
    expect(g.result).toContain("No one is eliminated by voting");
    expect(e.publicView(g).result).toBe(g.result);
    expect(e.publicView(g).voteResults).toHaveLength(2);
    expect(a.alive && b.alive).toBe(true);
  });
  it("does not block an unlocked daytime gun or hide the subsequent cancelled vote results", () => {
    const g = fixture();
    act(g, "Judge", null, true);
    e.resolveNight(g, g.deadline!, seeded());
    const gf = player(g, "Godfather"),
      shot = player(g, "Doctor"),
      candidate = player(g, "Detective");
    player(g, "Killer").alive = false;
    gf.bullet = true;
    expect(e.privateView(g, gf).canShoot).toBe(true);
    e.shoot(g, gf, shot.id, g.started + 1);
    expect(shot.alive).toBe(false);
    expect(g.deaths).toContainEqual({ id: shot.id, day: g.day, cause: "shot" });
    voteOut(g, candidate.id);
    expect(candidate.alive).toBe(true);
    expect(shot.alive).toBe(false);
    const view = e.publicView(g);
    expect(view.result).toContain("Judge canceled the vote");
    expect(view.voteResults[0].votes).toHaveLength(
      g.players.filter((p) => p.alive).length,
    );
    expect(Object.keys(view.voteResults[0]).sort()).toEqual([
      "day",
      "round",
      "votes",
    ]);
    expect(view.voteResults[0].votes.some((v) => v.voter === shot.id)).toBe(
      false,
    );
  });
});

describe("Mayor double votes in every round", () => {
  it.each([0, 1])(
    "counts both Mayor units in voting round %i without publishing weights",
    (round) => {
      const g = fixture();
      g.phase = "voting";
      g.round = round;
      const a = player(g, "Godfather"),
        b = player(g, "Hitman");
      if (round) g.ties = [a.id, b.id];
      ballots(g, a.id, b.id, 8);
      const mayor = player(g, "Mayor");
      const raw = Object.values(g.votes).filter(
        (v) => v.target === b.id,
      ).length;
      expect(raw).toBe(8);
      expect(g.votes[mayor.id].target).toBe(b.id);
      e.resolveVotes(g, 3000, seeded());
      // Eight ordinary choices each side; the Mayor's extra unit decides it.
      expect(g.phase).toBe("results");
      expect(b.alive).toBe(false);
      expect(a.alive).toBe(true);
      const result = e.publicView(g).voteResults[0];
      expect(result.votes.filter((v) => v.voter === mayor.id)).toHaveLength(1);
      expect(Object.keys(result).sort()).toEqual(["day", "round", "votes"]);
    },
  );
});

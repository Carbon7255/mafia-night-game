import { describe, it, expect } from "vitest";
import {
  defaults,
  recommended,
  validateSettings,
  newGame,
  newPlayer,
  team,
  investigation,
  type Game,
  type Role,
} from "../shared/model";
import * as e from "../shared/engine";
import { classicNightTarget } from "../shared/classic";
const rand = (n: number) => n - 1;
function fixture(
  roles: Role[] = [
    "Godfather",
    "Mafia",
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
    "Judge",
    "Bodyguard",
    "Town",
    "Town",
  ],
): Game {
  const p = newPlayer("0", "u0", "P0", 1000);
  const g = newGame(
    "ABC234",
    p,
    { ...defaults, size: 12, lineup: recommended(12) },
    1000,
  );
  // Retain explicit regression coverage for persisted, unversioned Plus games.
  delete g.rulesVersion;
  g.players = roles.map((r, i) => ({
    ...newPlayer(String(i), "u" + i, "P" + i, 1000),
    role: r,
    vests: r === "Bodyguard" ? 2 : 0,
  }));
  g.phase = "night";
  g.version = 1;
  g.day = 1;
  g.started = 1000;
  g.deadline = 91000;
  g.options = { "anon-a": "1", "anon-b": "2" };
  return g;
}
const act = (g: Game, id: string, target: string | null, active = false) => {
  g.actions[id] = { target, active, confirmed: true };
};
const vote = (g: Game, id: string, target: string) => {
  g.votes[id] = { target, active: false, confirmed: true };
};
describe("configuration", () => {
  for (let n = 8; n <= 16; n++)
    it(`exact Plus and Classic counts at ${n}`, () => {
      const r = recommended(n);
      expect(r).toHaveLength(n);
      expect(r.filter((x) => team(x) === "Mafia")).toHaveLength(
        [2, 2, 3, 3, 4, 4, 5, 5, 6][n - 8],
      );
      expect(
        r.filter((role) => team(role) === "Town" && role !== "Town"),
      ).toEqual(["Detective", "Doctor"]);
      expect(validateSettings({ ...defaults, size: n, lineup: r })).toEqual([]);
      expect(recommended(n, "classic")).toHaveLength(n);
    });
  it("rejects impossible custom lineups and invalid timers", () => {
    expect(
      validateSettings({
        ...defaults,
        custom: true,
        lineup: Array(8).fill("Mafia"),
      }),
    ).not.toEqual([]);
    expect(validateSettings({ ...defaults, maxDiscussion: 2 })).not.toEqual([]);
    expect(
      validateSettings({
        ...defaults,
        custom: true,
        lineup: [
          "Godfather",
          "Mafia",
          "Hitman",
          "Doctor",
          "Doctor",
          "Town",
          "Town",
          "Town",
        ],
      }),
    ).not.toEqual([]);
  });
});
describe("night powers", () => {
  it("Hitman bullet only consumed on selected executed shot, privately identifies Hitman", () => {
    const g = fixture();
    act(g, "0", "anon-a");
    act(g, "1", "10");
    act(g, "2", "1");
    e.resolveNight(g, 92000, rand);
    expect(g.players[2].bullet).toBe(true);
    const h = fixture();
    act(h, "0", "anon-b");
    act(h, "2", "1");
    act(h, "4", "1");
    e.resolveNight(h, 92000, rand);
    expect(h.players[2].bullet).toBe(false);
    expect(h.players[0].hitmanKnown).toBe("2");
    expect(h.players[1].alive).toBe(true);
    expect(e.nightKind(h, h.players[2])).toBe("none");
  });
  it("Godfather takeover and Hitman disable after last regular Mafia dies", () => {
    const g = fixture();
    g.players[1].alive = false;
    expect(e.nightKind(g, g.players[0])).toBe("target");
    expect(e.nightKind(g, g.players[2])).toBe("none");
    act(g, "0", "10");
    e.resolveNight(g, 92000, rand);
    expect(g.players[10].alive).toBe(false);
  });
  it("collective Mafia resolves after Godfather dies and Hitman cannot act", () => {
    const g = fixture();
    g.players[0].alive = false;
    expect(e.nightKind(g, g.players[2])).toBe("none");
    act(g, "1", "10");
    e.resolveNight(g, 92000, rand);
    expect(g.players[10].alive).toBe(false);
  });
  it("Spy sees unselected Mafia submitted visit", () => {
    const g = fixture();
    act(g, "0", "anon-b");
    act(g, "1", "10");
    act(g, "5", "1");
    e.resolveNight(g, 92000, rand);
    expect(g.reports["5"][0].text).toContain("P10");
  });
  it("Accountant conceals only selected teammate visit; Spy sees Accountant", () => {
    const g = fixture([
      "Godfather",
      "Mafia",
      "Accountant",
      "Spy",
      "Detective",
      "Doctor",
      "Town",
      "Town",
    ]);
    act(g, "0", "anon-a");
    act(g, "1", "6");
    act(g, "2", "1");
    act(g, "3", "1");
    e.resolveNight(g, 92000, rand);
    expect(g.reports["3"][0].text).toContain("Visited nobody");
    const h = fixture([
      "Godfather",
      "Mafia",
      "Accountant",
      "Spy",
      "Town",
      "Town",
    ]);
    act(h, "2", "1");
    act(h, "3", "2");
    e.resolveNight(h, 92000, rand);
    expect(h.reports["3"][0].text).toContain("P1");
  });
  it("Spy observing Godfather sees chosen killer, concealment hides that visit", () => {
    const g = fixture();
    act(g, "0", "anon-a");
    act(g, "5", "0");
    e.resolveNight(g, 92000, rand);
    expect(g.reports["5"][0].text).toContain("P1");
  });
  it.each([
    ["Godfather", "Town"],
    ["Mafia", "Mafia"],
    ["Accountant", "Mafia"],
    ["Hitman", "Mafia"],
    ["Town", "Town"],
  ] as const)("investigates %s as %s", (r, t) =>
    expect(investigation(r)).toBe(t),
  );
  it("Detective gets result for target killed same night if Detective survives", () => {
    const g = fixture();
    act(g, "0", "anon-a");
    act(g, "1", "10");
    act(g, "3", "10");
    e.resolveNight(g, 92000, rand);
    expect(g.players[10].alive).toBe(false);
    expect(g.reports["3"][0].text).toContain("Town");
  });
  it("dead Detective receives no result", () => {
    const g = fixture();
    act(g, "0", "anon-a");
    act(g, "1", "3");
    act(g, "3", "0");
    e.resolveNight(g, 92000, rand);
    expect(g.reports["3"]).toBeUndefined();
  });
  it("Doctor consecutive protection is rejected and self protection allowed", () => {
    const g = fixture();
    g.players[4].lastProtected = "10";
    expect(() =>
      e.submitNight(
        g,
        g.players[4],
        { target: "10", active: false, confirmed: true },
        2000,
      ),
    ).toThrow("Invalid target");
    expect(() =>
      e.submitNight(
        g,
        g.players[4],
        { target: "4", active: false, confirmed: true },
        2000,
      ),
    ).not.toThrow();
  });
  it("Bodyguard saves target and self, vest consumed only on block", () => {
    const g = fixture();
    act(g, "9", "10");
    act(g, "0", "anon-a");
    act(g, "1", "9");
    e.resolveNight(g, 92000, rand);
    expect(g.players[9].alive).toBe(true);
    expect(g.players[9].vests).toBe(1);
    const h = fixture();
    act(h, "9", "10");
    e.resolveNight(h, 92000, rand);
    expect(h.players[9].vests).toBe(2);
  });
  it("Journalist reports one Mafia and two Town survivors, no visit", () => {
    const g = fixture();
    act(g, "7", null, true);
    act(g, "5", "7");
    e.resolveNight(g, 92000, rand);
    expect(g.players[7].used).toBe(true);
    expect(g.reports["7"][0].text).toContain("One Mafia, two Town");
    expect(g.reports["5"][0].text).toContain("Visited nobody");
  });
  it("Journalist invalid composition gives no named report", () => {
    const g = fixture(["Godfather", "Journalist", "Town", "Town", "Town"]);
    g.players[0].alive = false;
    act(g, "1", null, true);
    e.resolveNight(g, 92000, rand);
    expect(g.reports["1"][0].text).toContain("No valid report");
  });
  it("missing night actions never invent targets", () => {
    const g = fixture();
    e.resolveNight(g, 92000, rand);
    expect(g.players.every((p) => p.alive)).toBe(true);
  });
  it("changing action cancels 5-second countdown and requires reconfirmation", () => {
    const g = fixture([
      "Godfather",
      "Mafia",
      "Doctor",
      "Town",
      "Town",
      "Town",
      "Town",
      "Town",
    ]);
    g.options = { anon: "1" };
    for (const p of g.players.filter((p) => e.nightKind(g, p) !== "none"))
      e.submitNight(
        g,
        p,
        {
          target: p.role === "Godfather" ? "anon" : "4",
          active: false,
          confirmed: true,
        },
        2000,
      );
    expect(g.finalDeadline).toBe(7000);
    e.submitNight(
      g,
      g.players[1],
      { target: "5", active: false, confirmed: true },
      3000,
    );
    expect(g.finalDeadline).toBeNull();
    expect(g.actions["1"].confirmed).toBe(false);
    e.submitNight(
      g,
      g.players[1],
      { target: "5", active: false, confirmed: true },
      4000,
    );
    expect(g.finalDeadline).toBe(9000);
  });
  it("original deadline locks changes and resolves exactly once", () => {
    const g = fixture();
    expect(() =>
      e.submitNight(
        g,
        g.players[1],
        { target: "10", active: false, confirmed: true },
        91000,
      ),
    ).toThrow();
    e.advance(g, 91000, rand);
    const v = g.version;
    e.advance(g, 91000, rand);
    expect(g.version).toBe(v);
  });
});
describe("day powers and victory", () => {
  it("Godfather unlock requires Morning 3 AND a dead regular Mafia", () => {
    const g = fixture();
    g.phase = "discussion";
    g.day = 2;
    g.players[1].alive = false;
    expect(() => e.shoot(g, g.players[0], "10", 2000)).toThrow("unlock");
    g.day = 3;
    g.players[1].alive = true;
    expect(() => e.shoot(g, g.players[0], "10", 2000)).toThrow("unlock");
    g.players[1].alive = false;
    expect(() => e.shoot(g, g.players[0], "10", 2000)).not.toThrow();
    expect(g.players[0].bullet).toBe(false);
  });
  it("day shot causes immediate parity victory", () => {
    const g = fixture(["Godfather", "Mafia", "Town", "Town"]);
    g.phase = "discussion";
    g.day = 3;
    g.players[1].alive = false;
    e.shoot(g, g.players[0], "2", 2000);
    expect(g.winner).toBe("Mafia");
  });
  it("Bodyguard blocks daytime bullet and consumes it; Doctor cannot", () => {
    const g = fixture();
    g.phase = "discussion";
    g.day = 3;
    g.players[1].alive = false;
    g.players[9].guard = "10";
    e.shoot(g, g.players[0], "10", 2000);
    expect(g.players[10].alive).toBe(true);
    expect(g.players[9].vests).toBe(1);
    expect(g.players[0].bullet).toBe(false);
  });
  it("Accountant counts for parity and Hitman counts Town", () => {
    const g = fixture(["Accountant", "Hitman"]);
    expect(e.checkWin(g, 1000)).toBe("Mafia");
    g.players[0].alive = false;
    expect(e.checkWin(g, 1000)).toBe("Town");
  });
  it("discussion minimum and maximum enforced", () => {
    const g = fixture();
    g.phase = "discussion";
    g.started = 1000;
    g.deadline = 301000;
    expect(() => e.skipDiscussion(g, g.players[0], true, 2000)).toThrow(
      "Minimum",
    );
    for (const p of g.players) e.skipDiscussion(g, p, true, 181000);
    expect(g.phase).toBe("voting");
    const h = fixture();
    h.phase = "discussion";
    h.deadline = 2000;
    e.advance(h, 2000, rand);
    expect(h.phase).toBe("voting");
  });
  it("Mayor weighted voting and Judge cancellation", () => {
    const g = fixture([
      "Godfather",
      "Mafia",
      "Mayor",
      "Judge",
      "Town",
      "Town",
      "Town",
      "Town",
    ]);
    g.phase = "voting";
    for (const p of g.players) vote(g, p.id, p.id === "0" ? "1" : "0");
    g.judge = true;
    e.resolveVotes(g, 2000, rand);
    expect(g.players[0].alive).toBe(true);
    expect(g.result).toContain("Judge");
    expect(g.history.join(" ")).not.toContain("P0: 8");
    expect(e.publicView(g).voteResults[0].votes).toHaveLength(g.players.length);
  });
  it("mandatory voting persists after target timer", () => {
    const g = fixture();
    g.phase = "voting";
    g.deadline = 2000;
    vote(g, "0", "10");
    e.advance(g, 99999, rand);
    expect(g.phase).toBe("voting");
    expect(() => e.resolveVotes(g, 99999, rand)).toThrow("Every");
    expect(g.votes["0"].target).toBe("10");
  });
  it("one tie-breaker and no elimination on second tie", () => {
    const g = fixture([
      "Godfather",
      "Mafia",
      "Town",
      "Town",
      "Town",
      "Town",
      "Town",
      "Town",
    ]);
    g.phase = "voting";
    g.players.forEach((p, i) => vote(g, p.id, i % 2 ? "0" : "1"));
    e.resolveVotes(g, 2000, rand);
    expect(g.round).toBe(1);
    expect(g.ties).toEqual(["0", "1"]);
    g.players.forEach((p, i) => vote(g, p.id, i % 2 ? "0" : "1"));
    e.resolveVotes(g, 3000, rand);
    expect(g.phase).toBe("results");
    expect(g.players.every((p) => p.alive)).toBe(true);
  });
  it("emergency requires unanimous connected peers; heartbeat cancels it", () => {
    const g = fixture();
    g.phase = "voting";
    g.deadline = 1000;
    for (const p of g.players) {
      p.seen = 100000;
      if (p.id !== "10") vote(g, p.id, p.id === "0" ? "1" : "0");
    }
    g.players[10].seen = 0;
    e.requestEmergency(g, g.players[0], 100000);
    expect(g.emergency?.missing).toEqual(["10"]);
    e.approveEmergency(g, g.players[0], 100000, rand);
    expect(g.phase).toBe("voting");
    e.heartbeat(g, g.players[10], 100001);
    expect(g.emergency).toBeNull();
  });
  it("unanimous emergency records unavailable vote without fabricating a target", () => {
    const g = fixture();
    g.phase = "voting";
    g.deadline = 1000;
    for (const p of g.players) {
      p.seen = 100000;
      if (p.id !== "10") vote(g, p.id, p.id === "0" ? "1" : "0");
    }
    g.players[10].seen = 0;
    e.requestEmergency(g, g.players[0], 100000);
    for (const p of g.players.filter((p) => p.id !== "10"))
      e.approveEmergency(g, p, 100000, rand);
    expect(g.phase).not.toBe("voting");
    expect(g.votes["10"]).toBeUndefined();
    expect(g.history.join(" ")).toContain("Unavailable due to disconnection");
  });
  it("rename never changes immutable seat, role, action or life", () => {
    const g = fixture();
    const p = g.players[3];
    p.alive = false;
    act(g, p.id, "10");
    e.rename(g, p, "New Name");
    expect(p.id).toBe("3");
    expect(p.role).toBe("Detective");
    expect(p.alive).toBe(false);
    expect(g.actions["3"].target).toBe("10");
    expect(() => e.rename(g, p, "p0")).toThrow("in use");
  });
  it("public projection has no hidden roles, votes, uid, reports or actions", () => {
    const g = fixture();
    act(g, "3", "0");
    const view = e.publicView(g);
    expect(view).not.toHaveProperty("actions");
    expect(view).not.toHaveProperty("reports");
    expect(view.players[0]).not.toHaveProperty("role");
    expect(view.players[0]).not.toHaveProperty("uid");
    expect(e.privateView(g, g.players[10]).options).toEqual([]);
  });
});
describe("Classic Mafia", () => {
  function classic() {
    const g = fixture([
      "Godfather",
      "Mafia",
      "Mafia",
      "Detective",
      "Doctor",
      "Town",
      "Town",
      "Town",
      "Town",
    ]);
    g.settings.mode = "classic";
    return g;
  }
  it("collective highest target wins with one vote per Mafia", () => {
    const g = classic();
    act(g, "0", "5");
    act(g, "1", "6");
    act(g, "2", "6");
    expect(classicNightTarget(g, rand)).toBe("6");
    e.resolveNight(g, 92000, rand);
    expect(g.players[6].alive).toBe(false);
  });
  it("Godfather decides a tied highest target only if voting for one", () => {
    const g = classic();
    act(g, "0", "5");
    act(g, "1", "6");
    expect(classicNightTarget(g, rand)).toBe("5");
    g.players[0].alive = false;
    expect(classicNightTarget(g, rand)).toBe("6");
  });
  it("dead Godfather tie randomly selects among tied valid targets", () => {
    const g = classic();
    g.players[0].alive = false;
    act(g, "1", "5");
    act(g, "2", "6");
    expect(classicNightTarget(g, () => 0)).toBe("5");
    expect(classicNightTarget(g, rand)).toBe("6");
  });
  it("Godfather can submit kill vote but cannot target teammates; no gun", () => {
    const g = classic();
    expect(e.nightKind(g, g.players[0])).toBe("target");
    expect(e.targets(g, g.players[0]).map((p) => p.id)).not.toContain("1");
    expect(() => e.shoot(g, g.players[0], "5", 2000)).toThrow();
  });
  it("private investigations distinguish Godfather and Mafia", () => {
    const g = classic();
    act(g, "3", "0");
    e.resolveNight(g, 92000, rand);
    expect(g.reports["3"][0].text).toContain("Town");
    const h = classic();
    act(h, "3", "1");
    e.resolveNight(h, 92000, rand);
    expect(h.reports["3"][0].text).toContain("Mafia");
  });
  it("Doctor blocks Mafia, self protects and cannot repeat", () => {
    const g = classic();
    act(g, "0", "4");
    act(g, "1", "4");
    act(g, "4", "4");
    e.resolveNight(g, 92000, rand);
    expect(g.players[4].alive).toBe(true);
    g.phase = "night";
    g.deadline = 100000;
    expect(() =>
      e.submitNight(
        g,
        g.players[4],
        { target: "4", active: false, confirmed: true },
        93000,
      ),
    ).toThrow();
  });
  it("classic parity and Town victory count Godfather", () => {
    const g = classic();
    g.players.slice(5).forEach((p) => (p.alive = false));
    expect(e.checkWin(g, 1000)).toBe("Mafia");
    const h = classic();
    h.players.slice(0, 3).forEach((p) => (p.alive = false));
    expect(e.checkWin(h, 1000)).toBe("Town");
  });
  it("Classic Mafia know Godfather and see one another’s submitted votes", () => {
    const g = classic();
    act(g, "0", "5");
    expect(e.privateView(g, g.players[0]).teammates).toEqual(["0", "1", "2"]);
    expect(e.privateView(g, g.players[1]).collective[0].target).toBe("5");
  });
});

describe("free-plan deadline reconciliation", () => {
  it("rejoining after all browsers close catches up to mandatory voting without resetting deadlines", () => {
    const g = fixture();
    g.deadline = 2000;
    g.settings.morning = 30;
    g.settings.maxDiscussion = 300;
    g.settings.voting = 90;
    e.catchUp(g, 3600000, rand);
    expect(g.phase).toBe("voting");
    expect(g.started).toBe(332000);
    expect(g.deadline).toBe(422000);
    expect(g.votes).toEqual({});
    expect(g.players.every((p) => p.alive)).toBe(true);
  });
  it("late final-countdown processing uses its original server deadline", () => {
    const g = fixture();
    g.finalDeadline = 5000;
    e.catchUp(g, 6000, rand);
    expect(g.phase).toBe("morning");
    expect(g.started).toBe(5000);
    expect(g.deadline).toBe(35000);
  });
});

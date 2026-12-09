import { expect, it } from "vitest";
import {
  defaults,
  newGame,
  newPlayer,
  recommended,
  team,
  type Game,
  type Role,
} from "../shared/model";
import * as engine from "../shared/engine";
const random = (n: number) => n - 1;
function fixture() {
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "P0", 1000),
    { ...defaults, size: 16 },
    1000,
  );
  g.players = recommended(16).map((_, i) =>
    newPlayer(String(i), `u${i}`, `P${i}`, 1000),
  );
  engine.start(g, g.host, 1000, random);
  // Explicit assigned v8 scenario; randomized production deals need not include Heir.
  const roles: Role[] = [
    "Godfather",
    ...Array<Role>(5).fill("Mafia"),
    "Detective",
    "Doctor",
    "Spy",
    "Heir",
    "Analyst",
    "Bodyguard",
    "Town",
    "Town",
    "Town",
    "Town",
  ];
  const covers: Role[] = [
    "Lawyer",
    "Interrogator",
    "Informant",
    "Mayor",
    "Journalist",
    "Judge",
  ];
  g.players.forEach((p, i) => {
    delete p.originalRole;
    p.role = roles[i];
    p.vests = p.role === "Bodyguard" ? 1 : 0;
    if (p.role === "Heir") p.originalRole = "Heir";
    if (team(p.role) === "Mafia") p.secretIdentity = covers.pop()!;
    else delete p.secretIdentity;
  });
  engine.advance(g, g.deadline!, random);
  return g;
}
const person = (g: Game, role: Role) => g.players.find((p) => p.role === role)!;
function voteOut(g: Game, id: string) {
  g.phase = "voting";
  g.votes = Object.fromEntries(
    g.players
      .filter((p) => p.alive)
      .map((p) => [
        p.id,
        { target: p.id === id ? g.host : id, active: false, confirmed: true },
      ]),
  );
  engine.resolveVotes(g, g.started + 1000, random);
}
it("Heir replaces Hitman, inherits the first night victim's remaining powers, and still investigates as Mafia", () => {
  const g = fixture(),
    heir = person(g, "Heir"),
    doctor = person(g, "Doctor"),
    detective = person(g, "Detective"),
    spy = person(g, "Spy"),
    gf = person(g, "Godfather");
  expect(g.players.some((p) => p.role === "Hitman")).toBe(false);
  g.reports[doctor.id] = [{ night: 0, text: "PRIVATE SOURCE REPORT" }];
  g.actions[doctor.id] = { target: spy.id, active: false, confirmed: true };
  g.actions[gf.id] = { target: doctor.id, active: false, confirmed: true };
  engine.resolveNight(g, g.deadline!, random);
  expect(heir.role).toBe("Doctor");
  expect(heir.originalRole).toBe("Heir");
  expect(heir.inheritedFrom).toBe(doctor.id);
  expect(heir.lastProtected).toBe(spy.id);
  expect(engine.targets(g, heir).map((p) => p.id)).not.toContain(spy.id);
  expect(JSON.stringify(engine.privateView(g, heir))).not.toContain(
    "PRIVATE SOURCE REPORT",
  );
  expect(engine.privateView(g, detective).inheritedRole).toBe(null);
  expect(JSON.stringify(engine.publicView(g))).not.toContain("inheritedFrom");
  g.day = 2;
  g.phase = "night";
  g.actions = {
    [detective.id]: { target: heir.id, active: false, confirmed: true },
  };
  engine.resolveNight(g, g.started + 1000, random);
  expect(g.reports[detective.id].at(-1)?.text).toBe(`${heir.name}: Mafia.`);
  expect(team(heir.role)).toBe("Town");
});
it("Heir can inherit on a later day, keeps spent powers spent, and never inherits twice", () => {
  const g = fixture(),
    heir = person(g, "Heir"),
    analyst = person(g, "Analyst"),
    doctor = person(g, "Doctor");
  g.day = 3;
  g.phase = "discussion";
  analyst.used = true;
  g.reports[analyst.id] = [{ night: 2, text: "PRIVATE ANALYST RESULT" }];
  voteOut(g, analyst.id);
  expect(heir.role).toBe("Analyst");
  expect(heir.used).toBe(true);
  expect(engine.privateView(g, heir).analystTargets).toEqual([]);
  expect(JSON.stringify(engine.privateView(g, heir))).not.toContain(
    "PRIVATE ANALYST RESULT",
  );
  voteOut(g, doctor.id);
  expect(heir.role).toBe("Analyst");
  expect(heir.inheritedFrom).toBe(analyst.id);
});
it("Mafia deaths do not trigger Heir; an Ordinary Town first victim grants no power", () => {
  const g = fixture(),
    heir = person(g, "Heir"),
    killer = person(g, "Mafia"),
    town = person(g, "Town");
  voteOut(g, killer.id);
  expect(heir.role).toBe("Heir");
  voteOut(g, town.id);
  expect(heir.role).toBe("Town");
  expect(heir.inheritedFrom).toBe(town.id);
});
it("a dead Heir never inherits and a canceled vote is not a death", () => {
  const g = fixture(),
    heir = person(g, "Heir"),
    doctor = person(g, "Doctor");
  g.judge = true;
  voteOut(g, doctor.id);
  expect(heir.inheritedFrom).toBeUndefined();
  heir.alive = false;
  g.judge = false;
  voteOut(g, doctor.id);
  expect(heir.inheritedFrom).toBeUndefined();
});
it("an inherited vest retains its remaining charge without copying active protection", () => {
  const g = fixture(),
    heir = person(g, "Heir"),
    guard = person(g, "Bodyguard");
  g.day = 2;
  g.phase = "discussion";
  guard.guard = person(g, "Doctor").id;
  voteOut(g, guard.id);
  expect(heir.role).toBe("Bodyguard");
  expect(heir.vests).toBe(1);
  expect(heir.guard).toBe(null);
});

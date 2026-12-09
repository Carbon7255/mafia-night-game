import { expect, it } from "vitest";
import { defaults, newGame, newPlayer, team } from "../shared/model";
import * as e from "../shared/engine";

function fixture(size = 16, seed = 1) {
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  };
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "P0", 1000),
    { ...defaults, size },
    1000,
  );
  g.players = Array.from({ length: size }, (_, i) =>
    newPlayer(String(i), `u${i}`, `P${i}`, 1000),
  );
  e.start(g, g.host, 1000, random);
  return { g, random };
}

it.each([8, 9, 10, 11, 12, 13, 14, 15, 16])(
  "v8 deals valid actual roles and private non-overlapping covers at %i seats",
  (size) => {
    for (let seed = 1; seed <= 20; seed++) {
      const { g } = fixture(size, seed);
      expect(g.rulesVersion).toBe(8);
      const mafia = g.players.filter((p) => team(p.role) === "Mafia");
      const town = g.players.filter((p) => team(p.role) === "Town");
      expect(mafia).toHaveLength([2, 2, 3, 3, 4, 4, 5, 5, 6][size - 8]);
      expect(town.filter((p) => p.role === "Detective")).toHaveLength(1);
      expect(town.filter((p) => p.role === "Doctor")).toHaveLength(1);
      const covers = mafia.map((p) => p.secretIdentity);
      expect(new Set(covers).size).toBe(mafia.length);
      expect(covers).not.toContain(undefined);
      for (const cover of covers)
        expect(town.map((p) => p.role)).not.toContain(cover);
      expect(JSON.stringify(e.publicView(g))).not.toContain("secretIdentity");
      for (const p of town) {
        expect(p.secretIdentity).toBeUndefined();
        expect(e.privateView(g, p).teammates).toEqual([]);
      }
    }
  },
);

it("v8 rejects daytime shots even with a forged legacy bullet flag", () => {
  const { g } = fixture();
  const gf = g.players.find((p) => p.role === "Godfather")!;
  const target = g.players.find((p) => p.role === "Doctor")!;
  expect(gf.bullet).toBe(false);
  g.phase = "discussion";
  g.day = 2;
  gf.bullet = true;
  expect(e.privateView(g, gf).canShoot).toBe(false);
  expect(() => e.shoot(g, gf, target.id, 2000)).toThrow("disabled");
  expect(gf.alive && target.alive).toBe(true);
});

it.each([false, true])(
  "v8 Analyst spends at night resolution and receives a report only if alive (killed=%s)",
  (killed) => {
    // Find a reproducible real deal containing Analyst rather than assuming every deal does.
    let scenario = fixture();
    for (
      let seed = 2;
      !scenario.g.players.some((p) => p.role === "Analyst") && seed <= 100;
      seed++
    )
      scenario = fixture(16, seed);
    const { g, random } = scenario;
    const analyst = g.players.find((p) => p.role === "Analyst")!;
    expect(analyst).toBeDefined();
    const voted = g.players.find((p) => p.role === "Mafia")!;
    const nightVictim = g.players.find((p) => p.role === "Doctor")!;
    voted.alive = false;
    nightVictim.alive = false;
    g.deaths = [
      { id: voted.id, day: 1, cause: "vote" },
      { id: nightVictim.id, day: 1, cause: "night" },
    ];
    g.phase = "discussion";
    expect(() => e.inspectElimination(g, analyst, voted.id)).toThrow(
      "unavailable",
    );
    g.phase = "night";
    g.day = 2;
    g.deadline = 91000;
    expect(e.targets(g, analyst).map((p) => p.id)).toEqual([voted.id]);
    expect(() =>
      e.submitNight(
        g,
        analyst,
        { target: nightVictim.id, active: false, confirmed: true },
        2000,
      ),
    ).toThrow();
    e.submitNight(
      g,
      analyst,
      { target: voted.id, active: false, confirmed: true },
      2000,
    );
    expect(analyst.used).toBe(false);
    expect(g.reports[analyst.id]).toBeUndefined();
    if (killed) {
      const gf = g.players.find((p) => p.role === "Godfather")!;
      e.submitNight(
        g,
        gf,
        { target: analyst.id, active: false, confirmed: true },
        2000,
      );
    }
    e.resolveNight(g, g.deadline!, random);
    expect(analyst.used).toBe(true);
    expect(analyst.alive).toBe(!killed);
    if (killed) expect(g.reports[analyst.id]).toBeUndefined();
    else
      expect(g.reports[analyst.id].at(-1)?.text).toBe(`${voted.name}: Mafia.`);
    expect(e.nightKind(g, analyst)).toBe("none");
  },
);

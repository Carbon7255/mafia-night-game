import { expect, it } from "vitest";
import {
  defaults,
  newGame,
  newPlayer,
  recommended,
  validateSettings,
  modeRoles,
  team,
  type Role,
} from "../shared/model";
import * as engine from "../shared/engine";
const random = (n: number) => n - 1;
function fixture(version: 4 | 5 | 6 | 7 = 7) {
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "P0", 1000),
    { ...defaults, size: 16 },
    1000,
  );
  g.players = recommended(16).map((_, i) =>
    newPlayer(String(i), `u${i}`, `P${i}`, 1000),
  );
  g.rulesVersion = version;
  engine.start(g, g.host, 1000, random);
  engine.advance(g, g.deadline!, random);
  return g;
}
it.each([8, 9, 10, 11, 12, 13, 14, 15, 16])(
  "new Plus games have the approved Mafia team size at %i players",
  (size) => {
    const lineup = recommended(size);
    const previous = recommended(size, "plus", 2);
    expect(lineup).toHaveLength(size);
    const count = [2, 2, 3, 3, 4, 4, 5, 5, 6][size - 8];
    expect(lineup.filter((r) => team(r) === "Mafia")).toHaveLength(count);
    expect(lineup.filter((r) => r === "Godfather")).toHaveLength(1);
    expect(lineup).not.toContain("Killer");
    expect(lineup.filter((r) => r === "Mafia")).toHaveLength(count - 1);
    expect(lineup.filter((r) => team(r) === "Town" && r !== "Town")).toEqual(
      previous
        .filter((r) => team(r) === "Town" && r !== "Town")
        .map((r) => (r === "Hitman" ? "Heir" : r)),
    );
    expect(lineup.filter((r) => r === "Town")).toHaveLength(
      size -
        count -
        previous.filter((r) => team(r) === "Town" && r !== "Town").length,
    );
    expect(validateSettings({ ...defaults, size, lineup })).toEqual([]);
  },
);
it.each(["Accountant", "Silencer", "Fixer", "Hitman", "Killer"] as Role[])(
  "new custom Plus games reject %s",
  (removed) => {
    const lineup = recommended(16);
    lineup[lineup.indexOf("Town")] = removed;
    expect(modeRoles("plus")).not.toContain(removed);
    expect(
      validateSettings({ ...defaults, size: 16, custom: true, lineup }),
    ).not.toEqual([]);
  },
);
it("Godfather's existing shot is not converted into a sacrifice and Bodyguard can still block it", () => {
  const g = fixture(6);
  expect(g.rulesVersion).toBe(6);
  const gf = g.players.find((p) => p.role === "Godfather")!;
  const killer = g.players.find((p) => p.role === "Mafia")!;
  expect(engine.nightKind(g, killer)).toBe("target");
  expect(engine.privateView(g, gf).hiddenPair).toEqual([]);
  killer.alive = false;
  g.day = 2;
  g.phase = "discussion";
  gf.bullet = true;
  const guard = g.players.find((p) => p.role === "Bodyguard")!;
  const target = g.players.find((p) => p.role === "Doctor")!;
  guard.guard = target.id;
  expect(engine.privateView(g, gf).canShoot).toBe(true);
  engine.shoot(g, gf, target.id, 2000);
  expect(gf.alive).toBe(true);
  expect(target.alive).toBe(true);
  expect(guard.vests).toBe(0);
  expect(gf.bullet).toBe(false);
});
it("new Godfather shots unlock on Day 2 discussion without requiring a teammate's death", () => {
  const g = fixture();
  const gf = g.players.find((p) => p.role === "Godfather")!;
  const killer = g.players.find((p) => p.role === "Mafia")!;
  const target = g.players.find((p) => p.role === "Doctor")!;
  expect(gf.bullet).toBe(true);
  g.phase = "discussion";
  killer.alive = false;
  expect(engine.privateView(g, gf).canShoot).toBe(false);
  expect(() => engine.shoot(g, gf, target.id, 2000)).toThrow();
  killer.alive = true;
  g.day = 2;
  for (const phase of ["night", "morning", "voting"] as const) {
    g.phase = phase;
    expect(engine.privateView(g, gf).canShoot).toBe(false);
    expect(() => engine.shoot(g, gf, target.id, 2000)).toThrow();
  }
  g.phase = "discussion";
  expect(engine.privateView(g, gf).canShoot).toBe(true);
  engine.shoot(g, gf, target.id, 2000);
  expect(target.alive).toBe(false);
  expect(gf.alive).toBe(false);
  expect(engine.privateView(g, gf).canShoot).toBe(false);
  expect(() => engine.shoot(g, gf, killer.id, 2001)).toThrow();
});
it("saved v3 shots retain the Killer-death unlock and morning permission", () => {
  const g = fixture(4);
  g.rulesVersion = 3;
  const formerHeir = g.players.find((p) => p.role === "Heir")!;
  formerHeir.role = "Hitman";
  delete formerHeir.originalRole;
  const gf = g.players.find((p) => p.role === "Godfather")!;
  const killer = g.players.find((p) => p.role === "Killer")!;
  g.day = 2;
  g.phase = "morning";
  gf.bullet = true;
  expect(engine.privateView(g, gf).canShoot).toBe(false);
  killer.alive = false;
  expect(engine.privateView(g, gf).canShoot).toBe(true);
});
it("v2 roles and Classic lineups remain available to their existing engines", () => {
  expect(modeRoles("plus", 2)).toEqual(
    expect.arrayContaining(["Accountant", "Silencer", "Fixer"]),
  );
  for (let size = 8; size <= 16; size++)
    expect(recommended(size, "classic")).toEqual(
      recommended(size, "classic", 2),
    );
});

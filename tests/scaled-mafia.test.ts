import { expect, it } from "vitest";
import {
  defaults,
  newGame,
  newPlayer,
  recommended,
  validateSettings,
  modeRoles,
  team,
} from "../shared/model";
import * as e from "../shared/engine";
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
  e.start(g, g.host, 1000, random);
  e.advance(g, g.deadline!, random);
  return g;
}
it("all six Mafia act from Night 1 and share choices only with living Mafia", () => {
  const g = fixture(),
    mafia = g.players.filter((p) => team(p.role) === "Mafia"),
    town = g.players.find((p) => p.role === "Doctor")!;
  for (const p of mafia) {
    expect(e.nightKind(g, p)).toBe("target");
    expect(e.targets(g, p).every((t) => team(t.role) === "Town")).toBe(true);
    expect(e.privateView(g, p).teammates).toHaveLength(5);
    expect(e.privateView(g, p).collective).toHaveLength(6);
  }
  const regular = mafia.find((p) => p.role === "Mafia")!;
  e.submitNight(
    g,
    regular,
    { target: town.id, active: false, confirmed: false },
    g.started + 1,
  );
  expect(
    e.privateView(g, mafia[0]).collective.find((p) => p.id === regular.id),
  ).toEqual({ id: regular.id, target: town.id, confirmed: false });
  expect(e.privateView(g, town).collective).toEqual([]);
  expect(e.privateView(g, town).teammates).toEqual([]);
  regular.alive = false;
  expect(e.privateView(g, regular).collective).toEqual([]);
  expect(e.privateView(g, mafia[0]).collective).toHaveLength(5);
  expect(e.privateView(g, mafia[0]).options).toEqual([]);
  expect(e.privateView(g, mafia[0]).hiddenPair).toEqual([]);
});
it("the collective highest choice produces one night casualty, with no Godfather override", () => {
  const g = fixture(),
    mafia = g.players.filter((p) => team(p.role) === "Mafia"),
    target = g.players.find((p) => p.role === "Doctor")!,
    spared = g.players.find(
      (p) => team(p.role) === "Town" && p.role !== "Doctor",
    )!;
  for (const [i, p] of mafia.entries())
    g.actions[p.id] = {
      target: i === 0 || i === 5 ? spared.id : target.id,
      active: false,
      confirmed: true,
    };
  e.resolveNight(g, g.deadline!, random);
  expect(target.alive).toBe(false);
  expect(spared.alive).toBe(true);
  expect(g.deaths).toHaveLength(1);
});
it("an equal highest tie is random rather than decided by Godfather", () => {
  const g = fixture(),
    mafia = g.players.filter((p) => team(p.role) === "Mafia"),
    gfTarget = g.players.find((p) => p.role === "Doctor")!,
    other = g.players.find(
      (p) => team(p.role) === "Town" && p.role !== "Doctor",
    )!;
  for (const [i, p] of mafia.entries())
    g.actions[p.id] = {
      target: i < 3 ? gfTarget.id : other.id,
      active: false,
      confirmed: true,
    };
  // Numeric seat IDs enumerate in numeric order, independently of ballot order.
  const tied = [gfTarget.id, other.id].sort((a, b) => Number(a) - Number(b));
  const alternate = structuredClone(g);
  e.resolveNight(g, g.deadline!, () => tied.indexOf(other.id));
  expect(gfTarget.alive).toBe(true);
  expect(other.alive).toBe(false);
  expect(g.deaths).toHaveLength(1);
  e.resolveNight(alternate, alternate.deadline!, () =>
    tied.indexOf(gfTarget.id),
  );
  expect(alternate.players.find((p) => p.id === gfTarget.id)!.alive).toBe(
    false,
  );
  expect(alternate.players.find((p) => p.id === other.id)!.alive).toBe(true);
});
it("team sizes include the final 14-player and 16-player corrections", () => {
  for (let size = 8; size <= 16; size++) {
    const roles = recommended(size);
    expect(roles).not.toContain("Killer");
    expect(roles.filter((r) => r === "Godfather")).toHaveLength(1);
    expect(roles.filter((r) => r === "Mafia")).toHaveLength(
      [2, 2, 3, 3, 4, 4, 5, 5, 6][size - 8] - 1,
    );
  }
  expect(recommended(14).filter((r) => team(r) === "Mafia")).toHaveLength(5);
  expect(recommended(16).filter((r) => team(r) === "Mafia")).toHaveLength(6);
  const lineup = recommended(16);
  lineup[lineup.indexOf("Mafia")] = "Town";
  expect(
    validateSettings({ ...defaults, size: 16, custom: true, lineup }),
  ).not.toEqual([]);
  expect(modeRoles("plus")).toContain("Mafia");
  expect(modeRoles("plus")).not.toContain("Killer");
  const invalid = recommended(16);
  invalid[invalid.indexOf("Mafia")] = "Killer";
  expect(
    validateSettings({ ...defaults, size: 16, custom: true, lineup: invalid }),
  ).not.toEqual([]);
  expect(recommended(16, "plus", 5)).toContain("Killer");
  expect(modeRoles("plus", 4)).not.toContain("Mafia");
  expect(
    recommended(16, "plus", 4).filter((r) => team(r) === "Mafia"),
  ).toHaveLength(2);
});

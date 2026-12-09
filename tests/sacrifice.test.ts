import { expect, it } from "vitest";
import {
  defaults,
  newGame,
  newPlayer,
  recommended,
  team,
} from "../shared/model";
import * as e from "../shared/engine";
const random = (n: number) => n - 1;
function fixture(size = 16) {
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "P0", 1000),
    { ...defaults, size },
    1000,
  );
  // Persisted v7 matches retain the sacrifice shot. New v8 rooms do not.
  g.rulesVersion = 7;
  delete g.analystAtNight;
  g.players = recommended(size, "plus", 7).map((_, i) =>
    newPlayer(String(i), `u${i}`, `P${i}`, 1000),
  );
  e.start(g, g.host, 1000, random);
  g.phase = "discussion";
  g.day = 2;
  return g;
}
it("a successful shot kills the target and Godfather immediately, spends the shot and removes both early-vote agreements", () => {
  const g = fixture(),
    gf = g.players[0],
    target = g.players.find((p) => p.role === "Doctor")!;
  g.skip = [gf.id, target.id];
  e.shoot(g, gf, target.id, 2000);
  expect(target.alive).toBe(false);
  expect(gf.alive).toBe(false);
  expect(gf.used).toBe(true);
  expect(gf.bullet).toBe(false);
  expect(g.skip).toEqual([]);
  expect(g.deaths).toEqual(
    expect.arrayContaining([
      { id: target.id, day: 2, cause: "shot" },
      { id: gf.id, day: 2, cause: "sacrifice" },
    ]),
  );
  expect(e.privateView(g, gf).canShoot).toBe(false);
  expect(e.publicView(g).players.find((p) => p.id === gf.id)?.alive).toBe(
    false,
  );
  expect(() =>
    e.shoot(g, gf, g.players.find((p) => p.role === "Spy")!.id, 2001),
  ).toThrow();
});
it("Bodyguard can save the target but cannot save Godfather from the sacrifice", () => {
  const g = fixture(),
    gf = g.players[0],
    target = g.players.find((p) => p.role === "Doctor")!,
    guard = g.players.find((p) => p.role === "Bodyguard")!;
  guard.guard = target.id;
  e.shoot(g, gf, target.id, 2000);
  expect(target.alive).toBe(true);
  expect(guard.vests).toBe(0);
  expect(gf.alive).toBe(false);
});
it("victory is evaluated after both deaths, never at the temporary parity after the target dies", () => {
  const g = fixture(8),
    gf = g.players[0],
    target = g.players.find((p) => p.role === "Doctor")!;
  const town = g.players.filter((p) => team(p.role) === "Town");
  const retained = new Set([
    target.id,
    ...town
      .filter((p) => p.id !== target.id)
      .slice(0, 2)
      .map((p) => p.id),
  ]);
  for (const p of town) p.alive = retained.has(p.id);
  e.shoot(g, gf, target.id, 2000);
  expect(
    g.players.filter((p) => p.alive && team(p.role) === "Mafia"),
  ).toHaveLength(1);
  expect(
    g.players.filter((p) => p.alive && team(p.role) === "Town"),
  ).toHaveLength(2);
  expect(g.winner).toBe(null);
  expect(g.phase).toBe("discussion");
});
it("the last Mafia sacrificing themselves ends the game in a Town victory even if the shot is blocked", () => {
  const g = fixture(),
    gf = g.players[0],
    target = g.players.find((p) => p.role === "Doctor")!,
    guard = g.players.find((p) => p.role === "Bodyguard")!;
  for (const p of g.players)
    if (p.id !== gf.id && team(p.role) === "Mafia") p.alive = false;
  guard.guard = target.id;
  e.shoot(g, gf, target.id, 2000);
  expect(target.alive).toBe(true);
  expect(gf.alive).toBe(false);
  expect(g.winner).toBe("Town");
  expect(g.phase).toBe("over");
});
it("an invalid or locked shot does not sacrifice Godfather", () => {
  const g = fixture(),
    gf = g.players[0],
    target = g.players.find((p) => p.role === "Doctor")!;
  g.day = 1;
  expect(() => e.shoot(g, gf, target.id, 2000)).toThrow();
  g.day = 2;
  expect(() => e.shoot(g, gf, gf.id, 2000)).toThrow();
  expect(gf.alive).toBe(true);
  expect(gf.used).toBe(false);
  expect(gf.bullet).toBe(true);
});

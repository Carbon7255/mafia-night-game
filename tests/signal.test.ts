import { expect, it } from "vitest";
import { defaults, newGame, newPlayer } from "../shared/model";
import {
  connectedSignal,
  openSignal,
  publishWhispers,
  rotateTile,
  saveWhisper,
  signalView,
  solveSignal,
} from "../shared/signal";

function fixture() {
  const p = newPlayer("seat-1", "user-1", "Player", 1000);
  const g = newGame("ABC234", p, { ...defaults, size: 8 }, 1000);
  g.phase = "night";
  g.day = 1;
  g.deadline = 100000;
  return { g, p };
}
it("prebuilt circuits load without setup and accept a valid solution", () => {
  const { g, p } = fixture();
  for (let day = 1; day <= 3; day++) {
    g.day = day;
    const puzzle = signalView(g, p, false).puzzle!;
    expect(puzzle).toEqual(signalView(g, p, false).puzzle);
    expect(g.nightSignal!.puzzles[p.id]).toBeUndefined();
    const path = [10, 10, 12, 6, 10, 9, 3, 10, 10];
    const rotations = puzzle.tiles.map((tile, i) =>
      [0, 1, 2, 3].find((turn) => rotateTile(tile, turn) === path[i])!,
    );
    expect(
      connectedSignal(
        puzzle.tiles.map((tile, i) => rotateTile(tile, rotations[i])),
      ),
    ).toBe(true);
    solveSignal(g, p, 2000, rotations);
    expect(signalView(g, p, false).earned).toBe(true);
  }
});
it("living players can publish each night, with no carried-over unlock", () => {
  const { g, p } = fixture();
  openSignal(g, p, 2000, true, () => 0);
  saveWhisper(g, p, 2000, { template: 0, targets: [p.id], alignment: "Town" });
  publishWhispers(g, () => 0);
  publishWhispers(g, () => 0);
  expect(g.nightSignal!.batches).toHaveLength(1);
  expect(signalView(g, p, true).used).toBe(true);
  g.day = 2;
  expect(signalView(g, p, true).used).toBe(false);
  expect(signalView(g, p, true).earned).toBe(false);
  expect(() =>
    saveWhisper(g, p, 2000, {
      template: 0,
      targets: [p.id],
      alignment: "Town",
    }),
  ).toThrow();
  openSignal(g, p, 2000, true, () => 0);
  saveWhisper(g, p, 2000, { template: 0, targets: [p.id], alignment: "Town" });
  p.alive = false;
  publishWhispers(g, () => 0);
  expect(g.nightSignal!.batches[1].messages).toHaveLength(1);
  expect(() => openSignal(g, p, 2000, true, () => 0)).toThrow();
});

import { shuffle, type Game, type Player, type Random } from "./model.js";

export const whisperTemplates = [
  "I suspect",
  "I believe this player is Town",
  "Watch the connection between",
  "Consider investigating",
  "My information suggests",
] as const;
export interface Whisper {
  template: number;
  targets: string[];
  alignment: "Town" | "Mafia";
}
export interface SignalState {
  earned: string[];
  used: string[];
  puzzles: Record<string, { day: number; tiles: number[] }>;
  drafts: Record<string, Whisper & { day: number }>;
  batches: { day: number; messages: string[] }[];
}
function requireSignal(g: Game, p: Player, now: number): SignalState {
  if (
    !g.nightSignal ||
    g.phase !== "night" ||
    !p.alive ||
    now >= Math.min(g.deadline ?? Infinity, g.finalDeadline ?? Infinity)
  )
    throw Error("Night Signal is closed.");
  return g.nightSignal;
}
export const rotateTile = (mask: number, turns: number) => {
  for (let i = 0; i < turns; i++) mask = ((mask << 1) & 15) | (mask >> 3);
  return mask;
};
// Ports clockwise: north=1, east=2, south=4, west=8.
export function connectedSignal(tiles: number[]) {
  if (tiles.length !== 9 || !(tiles[0] & 8) || !(tiles[8] & 2)) return false;
  const seen = new Set<number>();
  const pending = [0];
  while (pending.length) {
    const i = pending.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    for (const [port, back, delta] of [
      [1, 4, -3],
      [2, 8, 1],
      [4, 1, 3],
      [8, 2, -1],
    ]) {
      if (!(tiles[i] & port)) continue;
      if ((i === 0 && port === 8) || (i === 8 && port === 2)) continue;
      const j = i + delta;
      if (
        j < 0 ||
        j > 8 ||
        (port === 2 && i % 3 === 2) ||
        (port === 8 && i % 3 === 0) ||
        !(tiles[j] & back)
      )
        return false;
      pending.push(j);
    }
  }
  return seen.size === 9;
}
// Ready-made circuits: each is a scrambled rotation of the same valid path.
// Selection is stable across refreshes; no setup request or generated solution.
const readyCircuits = [
  [5, 10, 9, 12, 5, 6, 6, 10, 5],
  [10, 5, 3, 9, 10, 12, 12, 5, 10],
  [5, 5, 6, 3, 5, 3, 9, 5, 5],
];
const nightlyKey = (g: Game, id: string) => `${g.day}:${id}`;
function readyPuzzle(g: Game, p: Player) {
  const seed = [...`${g.code}:${p.id}:${g.day}`].reduce(
    (sum, c) => sum + c.charCodeAt(0),
    0,
  );
  return { day: g.day, tiles: [...readyCircuits[seed % readyCircuits.length]] };
}
export function openSignal(
  g: Game,
  p: Player,
  now: number,
  direct: boolean,
  rand: Random,
) {
  const s = requireSignal(g, p, now);
  if (
    s.used.includes(nightlyKey(g, p.id)) ||
    s.earned.includes(nightlyKey(g, p.id))
  )
    return;
  if (direct) {
    s.earned.push(nightlyKey(g, p.id));
    return;
  }
  if (s.puzzles[p.id]?.day === g.day) return;
  s.puzzles[p.id] = readyPuzzle(g, p);
}
export function solveSignal(
  g: Game,
  p: Player,
  now: number,
  rotations: unknown,
) {
  const s = requireSignal(g, p, now),
    puzzle =
      s.puzzles[p.id]?.day === g.day ? s.puzzles[p.id] : readyPuzzle(g, p);
  if (
    s.used.includes(nightlyKey(g, p.id)) ||
    s.earned.includes(nightlyKey(g, p.id))
  )
    return;
  if (
    !puzzle ||
    puzzle.day !== g.day ||
    !Array.isArray(rotations) ||
    rotations.length !== 9 ||
    rotations.some((v) => !Number.isInteger(v) || v < 0 || v > 3) ||
    !connectedSignal(
      puzzle.tiles.map((tile, i) => rotateTile(tile, rotations[i])),
    )
  )
    throw Error("Connect every tile from IN to OUT, then try again.");
  s.earned.push(nightlyKey(g, p.id));
}
export function saveWhisper(g: Game, p: Player, now: number, data: unknown) {
  const s = requireSignal(g, p, now);
  if (
    !s.earned.includes(nightlyKey(g, p.id)) ||
    s.used.includes(nightlyKey(g, p.id))
  )
    throw Error("Earn your whisper first.");
  if (data === null) {
    delete s.drafts[p.id];
    return;
  }
  const d = data as Whisper;
  if (
    !d ||
    !Number.isInteger(d.template) ||
    d.template < 0 ||
    d.template >= whisperTemplates.length ||
    !Array.isArray(d.targets) ||
    d.targets.length !== (d.template === 2 ? 2 : 1) ||
    new Set(d.targets).size !== d.targets.length ||
    d.targets.some((id) => !g.players.some((x) => x.id === id && x.alive)) ||
    !["Town", "Mafia"].includes(d.alignment)
  )
    throw Error("Choose a valid whisper and player names.");
  s.drafts[p.id] = {
    day: g.day,
    template: d.template,
    targets: [...d.targets],
    alignment: d.alignment,
  };
}
export function publishWhispers(g: Game, rand: Random) {
  const s = g.nightSignal;
  if (!s || s.batches.some((b) => b.day === g.day)) return;
  const messages: string[] = [];
  for (const [id, d] of Object.entries(s.drafts)) {
    if (d.day !== g.day || s.used.includes(nightlyKey(g, id))) continue;
    const names = d.targets.map(
      (target) => g.players.find((p) => p.id === target)!.name,
    );
    messages.push(
      [
        `I suspect ${names[0]}.`,
        `I believe ${names[0]} is Town.`,
        `Watch the connection between ${names[0]} and ${names[1]}.`,
        `Consider investigating ${names[0]}.`,
        `My information suggests ${names[0]} is ${d.alignment}.`,
      ][d.template],
    );
    s.used.push(nightlyKey(g, id));
    delete s.drafts[id];
  }
  // Only text leaves the trusted game state: never publish author IDs or timing.
  s.batches.push({ day: g.day, messages: shuffle(messages, rand) });
}
export function signalView(g: Game, p: Player, actionable: boolean) {
  const s = g.nightSignal;
  return {
    enabled: !!s,
    earned: s?.earned.includes(nightlyKey(g, p.id)) ?? false,
    used: s?.used.includes(nightlyKey(g, p.id)) ?? false,
    direct: actionable && directSignalAccess(g, p),
    actionable,
    puzzle:
      s &&
      g.phase === "night" &&
      p.alive &&
      !s.earned.includes(nightlyKey(g, p.id)) &&
      !s.used.includes(nightlyKey(g, p.id))
        ? s.puzzles[p.id]?.day === g.day
          ? s.puzzles[p.id]
          : readyPuzzle(g, p)
        : null,
    draft: s?.drafts[p.id]?.day === g.day ? s.drafts[p.id] : null,
  };
}

export function directSignalAccess(g: Game, p: Player) {
  const action = g.actions[p.id];
  return (
    !!action &&
    (p.role !== "Interrogator" || !action.target || !!action.secondTarget)
  );
}

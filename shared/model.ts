export const ROLES = [
  "Godfather",
  "Mafia",
  "Accountant",
  "Hitman",
  "Detective",
  "Doctor",
  "Spy",
  "Mayor",
  "Journalist",
  "Judge",
  "Bodyguard",
  "Town",
] as const;
export type Role = (typeof ROLES)[number];
export type Team = "Mafia" | "Town";
export type Phase =
  | "lobby"
  | "reveal"
  | "night"
  | "morning"
  | "discussion"
  | "voting"
  | "results"
  | "over";
export type Mode = "plus" | "classic";
export interface Settings {
  mode: Mode;
  size: number;
  custom: boolean;
  lineup: Role[];
  night: number;
  minDiscussion: number;
  maxDiscussion: number;
  voting: number;
  morning: number;
  results: number;
  vests: number;
}
export const defaults: Settings = {
  mode: "plus",
  size: 8,
  custom: false,
  lineup: [],
  night: 90,
  minDiscussion: 180,
  maxDiscussion: 300,
  voting: 90,
  morning: 30,
  results: 20,
  vests: 1,
};
export const descriptions: Record<Role, string> = {
  Godfather:
    "Mafia. Appears Town to Detective. Select an anonymous killer without seeing targets. After all regular Mafia die, attack directly on the next night. One daytime shot unlocks on Morning 3 after a regular Mafia death; firing reveals you.",
  Mafia:
    "Mafia. Know Godfather and regular Mafia. Submit a target independently. If Godfather dies, collectively choose one target; tied targets are randomly resolved.",
  Accountant:
    "Mafia. Know Godfather and regular Mafia. Conceal one of their visits from Spy each night. You cannot conceal yourself or Hitman.",
  Hitman:
    "Town. Appears Mafia to Detective. Submit a target for one bullet, consumed only if Godfather selects you. Lose attack power when Godfather dies or takes over.",
  Detective:
    "Town. Investigate a living player each night. Godfather appears Town; Hitman, Mafia and Accountant appear Mafia. Results are private.",
  Doctor:
    "Town. Protect a living player, including yourself, from the night attack. In Mafia Plus, you cannot repeat the previous night’s target. Does not block daytime shots.",
  Spy: "Town. Observe a player’s submitted visit, even if their attack is not selected. Accountant can hide a teammate’s visit. Judge and Journalist visit nobody.",
  Mayor:
    "Town. Your anonymous daytime vote counts twice in both voting rounds. Your identity remains hidden.",
  Journalist:
    "Town. Once per game, activate at night with at least five alive. If you survive, receive three other survivors: one Mafia and two Town, shuffled. No report if composition is impossible.",
  Judge:
    "Town. Once per game, activate at night to cancel the following day’s final vote elimination. Consumed even if voting has no elimination. Does not block daytime shots.",
  Bodyguard:
    "Town. Protect one other player and yourself through the following discussion. Each blocked attack consumes one vest. May repeat targets; never sacrifices their life.",
  Town: "Town. No night ability. Discuss, vote, and help eliminate every Mafia-aligned player.",
};
export const team = (r: Role): Team =>
  ["Godfather", "Mafia", "Accountant"].includes(r) ? "Mafia" : "Town";
export const investigation = (r: Role): Team =>
  ["Mafia", "Accountant", "Hitman"].includes(r) ? "Mafia" : "Town";
export function recommended(n: number, mode: Mode = "plus"): Role[] {
  if (n < 8 || n > 16 || !Number.isInteger(n))
    throw Error("Choose 8–16 players.");
  if (mode === "classic") {
    const mafia = Math.floor(n / 4);
    return [
      "Godfather",
      ...Array(mafia - 1).fill("Mafia"),
      "Detective",
      "Doctor",
      ...Array(n - mafia - 2).fill("Town"),
    ];
  }
  const specials: Role[] = [
    "Hitman",
    "Detective",
    "Doctor",
    "Spy",
    "Mayor",
    "Journalist",
  ];
  if (n >= 9) specials.push("Judge");
  if (n >= 12) specials.push("Bodyguard");
  const bad: Role[] = [
    "Godfather",
    ...Array(n >= 15 ? 3 : n >= 12 ? 2 : 1).fill("Mafia"),
  ];
  if (n >= 10) bad.push("Accountant");
  return [
    ...bad,
    ...specials,
    ...Array(n - bad.length - specials.length).fill("Town"),
  ];
}
export function validateSettings(s: Settings): string[] {
  const e: string[] = [];
  if (!["plus", "classic"].includes(s.mode)) e.push("Invalid mode.");
  if (!Number.isInteger(s.size) || s.size < 8 || s.size > 16)
    e.push("Choose 8–16 players.");
  for (const k of [
    "night",
    "minDiscussion",
    "maxDiscussion",
    "voting",
    "morning",
    "results",
  ] as const)
    if (!Number.isInteger(s[k]) || s[k] < 1 || s[k] > 3600)
      e.push(`${k}: choose 1–3600 seconds.`);
  if (s.maxDiscussion < s.minDiscussion)
    e.push("Maximum discussion must be at least the minimum.");
  if (!Number.isInteger(s.vests) || s.vests < 1 || s.vests > 10)
    e.push("Choose 1–10 vests.");
  const roles = s.custom
    ? s.lineup
    : recommended(
        Number.isInteger(s.size) && s.size >= 8 && s.size <= 16 ? s.size : 8,
        s.mode,
      );
  if (roles.length !== s.size) e.push("Role counts must equal room size.");
  if (roles.some((r) => !ROLES.includes(r))) e.push("Unknown role.");
  for (const r of ROLES.filter((r) => !["Mafia", "Town"].includes(r)))
    if (roles.filter((x) => x === r).length > 1)
      e.push(`Only one ${r} is supported.`);
  const mafia = roles.filter((r) => team(r) === "Mafia").length;
  if (!mafia || mafia >= roles.length - mafia)
    e.push("Require Mafia and a Town majority.");
  if (
    s.mode === "classic" &&
    roles.some(
      (r) => !["Godfather", "Mafia", "Detective", "Doctor", "Town"].includes(r),
    )
  )
    e.push(
      "Classic supports Godfather, Mafia, Detective, Doctor and Civilian only.",
    );
  if (
    s.mode === "plus" &&
    roles.includes("Hitman") &&
    (!roles.includes("Godfather") || !roles.includes("Mafia"))
  )
    e.push("Hitman needs Godfather and regular Mafia.");
  return e;
}
export interface Player {
  id: string;
  name: string;
  uid: string;
  alive: boolean;
  role: Role;
  seen: number;
  bullet: boolean;
  used: boolean;
  vests: number;
  lastProtected: string | null;
  guard: string | null;
  hitmanKnown: string | null;
}
export interface Action {
  target: string | null;
  active: boolean;
  confirmed: boolean;
}
export interface Report {
  night: number;
  text: string;
}
export interface Emergency {
  missing: string[];
  approvals: string[];
  created: number;
}
export interface Game {
  code: string;
  host: string;
  settings: Settings;
  players: Player[];
  phase: Phase;
  version: number;
  day: number;
  started: number;
  deadline: number | null;
  finalDeadline: number | null;
  actions: Record<string, Action>;
  votes: Record<string, Action>;
  ready: string[];
  skip: string[];
  options: Record<string, string>;
  reports: Record<string, Report[]>;
  history: string[];
  winner: Team | null;
  ties: string[];
  round: number;
  judge: boolean;
  emergency: Emergency | null;
  result: string;
  created: number;
}
export type Random = (n: number) => number;
export function shuffle<T>(xs: T[], rand: Random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function newPlayer(
  id: string,
  uid: string,
  name: string,
  now: number,
): Player {
  return {
    id,
    uid,
    name,
    alive: true,
    role: "Town",
    seen: now,
    bullet: true,
    used: false,
    vests: 0,
    lastProtected: null,
    guard: null,
    hitmanKnown: null,
  };
}
export function newGame(
  code: string,
  host: Player,
  settings: Settings,
  now: number,
): Game {
  const errors = validateSettings(settings);
  if (errors.length) throw Error(errors.join(" "));
  return {
    code,
    host: host.id,
    settings,
    players: [host],
    phase: "lobby",
    version: 0,
    day: 0,
    started: now,
    deadline: null,
    finalDeadline: null,
    actions: {},
    votes: {},
    ready: [],
    skip: [],
    options: {},
    reports: {},
    history: ["Room created."],
    winner: null,
    ties: [],
    round: 0,
    judge: false,
    emergency: null,
    result: "",
    created: now,
  };
}

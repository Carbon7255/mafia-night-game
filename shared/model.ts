export const LEGACY_ROLES = [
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

export const ROLES = [
  ...LEGACY_ROLES,
  "Killer",
  "Silencer",
  "Fixer",
  "Analyst",
  "Heir",
  "Lawyer",
  "Interrogator",
  "Informant",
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
  playingStyle: "in-person" | "online";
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
  playingStyle: "in-person",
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

export const legacyDescriptions: Record<(typeof LEGACY_ROLES)[number], string> =
  {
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
      "Town. Once per game, choose at night to cancel the following day’s final vote elimination. Normal ballot results and a public cancellation announcement are still shown. Consumed even if voting has no elimination. Does not block daytime shots.",
    Bodyguard:
      "Town. Protect one other player and yourself through the following discussion. Each blocked attack consumes one vest. May repeat targets; never sacrifices their life.",
    Town: "Town. No night ability. Discuss, vote, and help eliminate every Mafia-aligned player.",
  };

export const descriptions: Record<Role, string> = {
  ...legacyDescriptions,
  Lawyer:
    "Town. Once per game, choose another living player at night to protect from the following day's final voting elimination, including a runoff. Cannot choose yourself. Everyone still votes. Eligible as a powerless Mafia cover identity.",
  Interrogator:
    "Town. Once per game at night, compare two different living players other than yourself using Detective-visible teams. Learn only same team or different teams. Godfather reads Town and Heir reads Mafia. Spy sees both visits.",
  Informant:
    "Town. Once per game at night, learn how many actual Mafia remain alive, including Godfather. Receive the private count if you survive. A Mafia cover grants no ability.",

  Heir: "Town. Always appears Mafia to Detective. If alive, inherit the first Town teammate's role when they die, on any day or night. Receive only their remaining powers, never their reports. Ordinary Town grants no special power. You can be killed normally.",

  Godfather:
    "Mafia, appearing Town to Detective. Night 1: attack directly, excluding the unlabeled Killer/Hitman pair. Morning 1 reveals surviving non-Killer teammates. From Night 2 choose an unlabeled attacker; take over if Killer dies. Killer's death unlocks one secret daytime shot. You cannot directly attack Hitman. Victory is checked at normal night/vote resolution, not immediately on a shot.",

  Killer:
    "Mafia. Know Mafia teammates and roles. Submit a night target; from Night 2 attack only if selected, or attack when Godfather is dead. Can kill Hitman. Privately receive completed voting-round choices without vote weights.",

  Accountant:
    "Mafia. Know Mafia teammates and roles. Hide a living Godfather or Killer's visit from Spy. Spy can still see your own concealment visit.",

  Silencer:
    "Mafia. Once per game, target a living Town player at night to silence them for the entire following discussion. They can still vote. Know Mafia teammates and roles.",

  Fixer:
    "Mafia. Once per game during voting, secretly cancel one living player's vote, including both Mayor units. Current round only; the ability stays spent in a runoff. Know Mafia teammates and roles.",

  Hitman:
    "Town, appearing Mafia to Detective and Town to Analyst. One bullet, fired only when Godfather selects you from Night 2. Only Killer's night attack or daytime voting can kill you. Lose attacker eligibility if Godfather or Killer dies.",

  Journalist:
    "Town. Automatically receive one private Morning 1 report if you survive: three shuffled names containing Godfather and two other living Town players. No manual activation or later reports.",

  Analyst:
    "Town. Once per game during a later discussion, optionally inspect any player eliminated by daytime voting. Learn actual Mafia/Town alignment, never their exact role. Night and shot deaths are ineligible.",

  Bodyguard:
    "Town. One personal vest absorbs an attack against you on Night 1, then is permanently lost. With an intact vest, from Night 2 protect one other player against the following daytime bullet. You do not protect others from night attacks.",

  Doctor:
    "Town. Protect one living player, including yourself, from the night attack. Never repeat consecutive targets. Cannot stop the daytime bullet or restore a vest.",
};

export const CURRENT_RULES_VERSION = 8;

// Current public explanations. Historical descriptions remain for pinned rooms.
export const v8Descriptions: Partial<Record<Role, string>> = {
  Godfather:
    "Mafia. Appear Town to Detective and Interrogator. Join the collective night attack with live teammate choices. Highest total wins; ties are random. No daytime shot. Receive a private Town cover identity without its powers.",
  Mafia:
    "Mafia. Join the collective night attack with live teammate choices. Highest total wins; ties are random. One total attack each night. Receive a private Town cover identity without its powers.",
  Detective:
    "Town. Investigate one living player each night. Godfather appears Town; Mafia and Heir appear Mafia. Heir keeps that appearance after inheritance. Receive a private result if you survive.",
  Doctor:
    "Town. Protect one living player each night, including yourself. Never repeat consecutive targets. Successful protection preserves Bodyguard's vest. Cannot restore a spent vest.",
  Spy: "Town. Watch one living player's submitted visits each night. See both people visited by Interrogator. Mafia visits reflect their own choices, even when another target wins. Receive a private result if you survive.",
  Mayor:
    "Town. Your vote counts twice in both initial voting and runoff. Your extra weight remains private. No night action.",
  Journalist: descriptions.Journalist,
  Judge:
    "Town. Once per game, activate at night to cancel the following day's final voting elimination. Everyone still votes. Spent even if you die that night or nobody would be eliminated.",
  Bodyguard:
    "Town. One personal vest automatically blocks one Mafia night attack against you on any night. Doctor protection resolves first and preserves the vest. No manual action or protection of others.",
  Analyst:
    "Town. Once per game at night, inspect any player previously eliminated by voting. Receive their actual team privately next morning if you survive. Godfather returns Mafia; Heir returns Town. Night deaths and canceled eliminations are ineligible. No visit.",
  Heir: descriptions.Heir,
  Lawyer: descriptions.Lawyer,
  Interrogator: descriptions.Interrogator,
  Informant: descriptions.Informant,
  Town: "Town. No night power. Read the morning results, discuss claims, and vote to eliminate every Mafia player.",
};

export function plusMafiaCount(size: number) {
  return size === 16 ? 6 : size >= 14 ? 5 : size >= 12 ? 4 : size >= 10 ? 3 : 2;
}

export function modeRoles(
  mode: Mode,
  version = CURRENT_RULES_VERSION,
): readonly Role[] {
  return mode === "classic"
    ? ["Godfather", "Mafia", "Detective", "Doctor", "Town"]
    : version === 1
      ? LEGACY_ROLES
      : ROLES.filter(
          (r) =>
            (version >= 5 || r !== "Mafia") &&
            (version < 6 || r !== "Killer") &&
            (version >= 8 ||
              !["Lawyer", "Interrogator", "Informant"].includes(r)) &&
            (version >= 4 ? r !== "Hitman" : r !== "Heir") &&
            (version === 2 || !["Accountant", "Silencer", "Fixer"].includes(r)),
        );
}

export const team = (r: Role): Team =>
  ["Godfather", "Mafia", "Killer", "Accountant", "Silencer", "Fixer"].includes(
    r,
  )
    ? "Mafia"
    : "Town";

export const investigation = (r: Role): Team =>
  r === "Hitman" || r === "Heir"
    ? "Mafia"
    : r === "Godfather"
      ? "Town"
      : team(r);

export function recommended(
  n: number,
  mode: Mode = "plus",
  version = CURRENT_RULES_VERSION,
): Role[] {
  if (n < 8 || n > 16 || !Number.isInteger(n))
    throw Error("Choose 8–16 players.");

  // Classic Mafia remains unchanged.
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

  // Mafia Plus V8 configuration lineup.
  // The engine assigns actual Town roles and
  // unique Mafia cover identities at game start.
  if (version >= 8) {
    const mafia = plusMafiaCount(n);

    return [
      "Godfather",
      ...Array<Role>(mafia - 1).fill("Mafia"),
      "Detective",
      "Doctor",
      ...Array<Role>(n - mafia - 2).fill("Town"),
    ];
  }

  // Preserve previous Mafia Plus versions.
  if (version >= 2) {
    const bad: Role[] =
      version >= 6
        ? ["Godfather", ...Array<Role>(plusMafiaCount(n) - 1).fill("Mafia")]
        : ["Godfather", "Killer"];

    if (version === 5)
      bad.push(...Array<Role>(plusMafiaCount(n) - 2).fill("Mafia"));

    if (version === 2) {
      if (n >= 10) bad.push("Accountant");
      if (n >= 12) bad.push("Silencer");
      if (n >= 15) bad.push("Fixer");
    }

    const good: Role[] = [
      version >= 4 ? "Heir" : "Hitman",
      "Detective",
      "Doctor",
      "Spy",
      "Mayor",
      "Journalist",
    ];

    if (n >= 9) good.push("Judge");
    if (n >= 12) good.push("Bodyguard");
    if (n === 11 || n >= 13) good.push("Analyst");

    return [
      ...bad,
      ...good,
      ...Array(n - bad.length - good.length).fill("Town"),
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

export function validateSettings(
  s: Settings,
  version = CURRENT_RULES_VERSION,
): string[] {
  const e: string[] = [];

  if (!["plus", "classic"].includes(s.mode)) e.push("Invalid mode.");

  if (!["in-person", "online"].includes(s.playingStyle))
    e.push("Choose In Person or Online.");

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

  if (s.mode === "plus" && version >= 2 && s.vests !== 1)
    e.push("Mafia Plus Bodyguard has exactly one personal vest.");

  const roles = s.custom
    ? s.lineup
    : recommended(
        Number.isInteger(s.size) && s.size >= 8 && s.size <= 16 ? s.size : 8,
        s.mode,
        version,
      );

  if (roles.length !== s.size) e.push("Role counts must equal room size.");

  if (roles.some((r) => !ROLES.includes(r))) e.push("Unknown role.");

  if (roles.some((r) => !modeRoles(s.mode, version).includes(r)))
    e.push("A role is not available in this mode/rules version.");

  if (
    s.mode === "plus" &&
    version >= 2 &&
    version < 6 &&
    roles.filter((r) => r === "Killer").length !== 1
  )
    e.push("Mafia Plus requires exactly one Killer.");

  if (
    s.mode === "plus" &&
    version >= 3 &&
    roles.filter((r) => r === "Godfather").length !== 1
  )
    e.push("Mafia Plus requires exactly one Godfather.");

  if (
    s.mode === "plus" &&
    version >= 2 &&
    roles.includes("Journalist") &&
    !roles.includes("Godfather")
  )
    e.push("Journalist's Morning 1 report requires Godfather.");

  // Ordinary Town and regular Mafia may repeat.
  // All other actual roles remain unique.
  for (const r of ROLES.filter((r) => !["Mafia", "Town"].includes(r)))
    if (roles.filter((x) => x === r).length > 1)
      e.push(`Only one ${r} is supported.`);

  const mafia = roles.filter((r) => team(r) === "Mafia").length;

  // Mafia Plus V8 validation.
  if (s.mode === "plus" && version >= 8) {
    const townSeats = s.size - mafia;

    // Detective and Doctor are guaranteed actual
    // Town roles. Ordinary Town is reserved for
    // filling remaining actual Town seats.
    const coverPool = modeRoles("plus", version).filter(
      (r) => team(r) === "Town" && !["Detective", "Doctor", "Town"].includes(r),
    );

    if (townSeats < 2)
      e.push("Detective and Doctor require at least two Town seats.");

    if (coverPool.length < mafia)
      e.push(
        `Not enough unique Mafia secret identities. Required: ${mafia}. Available: ${coverPool.length}.`,
      );

    if (roles.filter((r) => r === "Detective").length !== 1)
      e.push("Mafia Plus requires exactly one Detective.");

    if (roles.filter((r) => r === "Doctor").length !== 1)
      e.push("Mafia Plus requires exactly one Doctor.");
  }

  // Preserve the existing Mafia team sizes.
  if (
    s.mode === "plus" &&
    version >= 5 &&
    Number.isInteger(s.size) &&
    s.size >= 8 &&
    s.size <= 16 &&
    mafia !== plusMafiaCount(s.size)
  )
    e.push(
      `Choose exactly ${plusMafiaCount(s.size)} Mafia-aligned players for ${s.size} seats.`,
    );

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
    (!roles.includes("Godfather") ||
      !roles.includes(version >= 2 ? "Killer" : "Mafia"))
  )
    e.push(
      `Hitman needs Godfather and ${version >= 2 ? "Killer" : "regular Mafia"}.`,
    );

  return e;
}

export interface Player {
  // Server-created test seat; never accepted from client player data.
  bot?: boolean;
  // Private cover identity assigned to Mafia
  // players in Version 8. Grants no abilities.
  secretIdentity?: Role;

  originalRole?: "Heir";
  inheritedFrom?: string;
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
  secondTarget?: string | null;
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
  analystAtNight?: boolean;
  nightSignal?: import("./signal.js").SignalState;
  firstTownDeath?: string;
  closedLobby?: boolean;
  closedAt?: number;
  closedBy?: "owner" | "host";
  deleting?: boolean;

  // Missing on persisted games using previous rules.
  // Never relabel an assigned legacy role or reinterpret
  // an in-flight action during recovery.
  rulesVersion?: 2 | 3 | 4 | 5 | 6 | 7 | 8;

  attackerPair?: string[];
  godfatherKnown?: string[];
  silenced?: string | null;
  fixerTarget?: string | null;
  lawyerTarget?: string | null;

  deaths?: {
    id: string;
    day: number;
    cause: "night" | "shot" | "vote" | "sacrifice";
  }[];

  voteIntel?: Record<string, VoteRound[]>;
  voteResults?: VoteRound[];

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

export interface VoteRound {
  day: number;
  round: number;
  votes: {
    voter: string;
    target: string;
  }[];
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
    rulesVersion: CURRENT_RULES_VERSION,
    analystAtNight: true,
    nightSignal: { earned: [], used: [], puzzles: {}, drafts: {}, batches: [] },
    attackerPair: [],
    godfatherKnown: [],
    silenced: null,
    fixerTarget: null,
    deaths: [],
    voteIntel: {},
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

import { recordBallots } from "./visibility.js";
// Frozen rules for Classic and already-assigned, unversioned Plus matches.
// New Plus games use engine.ts; never relabel or reinterpret a recovered v1 seat.
import { classicNightTarget, classicCanAct } from "./classic.js";
import {
  type Game,
  type Player,
  type Role,
  type Action,
  type Random,
  type Phase,
  team,
  investigation,
  recommended,
  validateSettings,
  shuffle,
} from "./model.js";
const living = (g: Game) => g.players.filter((p) => p.alive);
const byId = (g: Game, id: string) => g.players.find((p) => p.id === id);
const role = (g: Game, r: Role) => living(g).find((p) => p.role === r);
function need(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
function move(g: Game, phase: Phase, now: number, seconds?: number) {
  g.phase = phase;
  g.version++;
  g.started = now;
  g.deadline = seconds === undefined ? null : now + seconds * 1000;
  g.finalDeadline = null;
  g.emergency = null;
}
export function checkWin(g: Game, now: number) {
  const alive = living(g),
    m = alive.filter((p) => team(p.role) === "Mafia").length;
  const winner = m === 0 ? "Town" : m >= alive.length - m ? "Mafia" : null;
  if (winner) {
    g.winner = winner;
    g.history.push(`${winner} wins.`);
    move(g, "over", now);
  }
  return winner;
}
function optionPlayers(g: Game) {
  if (
    g.settings.mode === "classic" ||
    !role(g, "Godfather") ||
    !role(g, "Mafia")
  )
    return [];
  return living(g).filter(
    (p) => p.role === "Mafia" || (p.role === "Hitman" && p.bullet),
  );
}
export function nightKind(
  g: Game,
  p: Player,
): "select" | "target" | "toggle" | "none" {
  if (!p.alive) return "none";
  if (g.settings.mode === "classic")
    return classicCanAct(p) ? "target" : "none";
  if (p.role === "Godfather") return role(g, "Mafia") ? "select" : "target";
  if (p.role === "Mafia" || ["Detective", "Doctor", "Spy"].includes(p.role))
    return "target";
  if (p.role === "Hitman")
    return p.bullet && !!role(g, "Godfather") && !!role(g, "Mafia")
      ? "target"
      : "none";
  if (p.role === "Accountant")
    return living(g).some((x) => ["Godfather", "Mafia"].includes(x.role))
      ? "target"
      : "none";
  if (p.role === "Bodyguard") return p.vests > 0 ? "target" : "none";
  if (p.role === "Judge") return !p.used ? "toggle" : "none";
  if (p.role === "Journalist")
    return !p.used && living(g).length >= 5 ? "toggle" : "none";
  return "none";
}
export function targets(g: Game, p: Player): Player[] {
  return living(g).filter((t) => {
    switch (p.role) {
      case "Mafia":
        return t.id !== p.id && !["Godfather", "Mafia"].includes(t.role);
      case "Godfather":
        return t.id !== p.id && !["Godfather", "Mafia"].includes(t.role);
      case "Hitman":
      case "Bodyguard":
        return t.id !== p.id;
      case "Doctor":
        return t.id !== p.lastProtected;
      case "Accountant":
        return ["Godfather", "Mafia"].includes(t.role);
      default:
        return true;
    }
  });
}
function beginNight(g: Game, now: number, rand: Random) {
  g.day++;
  g.actions = {};
  g.votes = {};
  g.skip = [];
  g.ready = [];
  g.ties = [];
  g.round = 0;
  g.judge = false;
  g.options = {};
  for (const p of g.players) p.guard = null;
  const killers = shuffle(optionPlayers(g), rand);
  killers.forEach(
    (p, i) => (g.options[`option-${g.version + 1}-${i + 1}`] = p.id),
  );
  move(g, "night", now, g.settings.night);
  g.history.push(`Night ${g.day} begins.`);
}
export function start(g: Game, actor: string, now: number, rand: Random) {
  need(
    g.phase === "lobby" && g.host === actor,
    "Only the host can start a lobby.",
  );
  need(
    g.players.length === g.settings.size,
    "Wait for the full configured lineup.",
  );
  need(
    !validateSettings(
      { ...g.settings, playingStyle: g.settings.playingStyle ?? "in-person" },
      1,
    ).length,
    "Invalid settings.",
  );
  const deck = shuffle(
    g.settings.custom
      ? g.settings.lineup
      : recommended(g.settings.size, g.settings.mode, 1),
    rand,
  );
  g.players.forEach((p, i) => {
    p.role = deck[i];
    p.vests = p.role === "Bodyguard" ? g.settings.vests : 0;
  });
  move(g, "reveal", now, 20);
  g.history.push("Roles assigned privately.");
}
export function submitNight(g: Game, p: Player, a: Action, now: number) {
  need(g.phase === "night" && p.alive, "Night actions are closed.");
  need(now < (g.deadline ?? 0), "Night deadline passed.");
  const kind = nightKind(g, p);
  need(kind !== "none", "No available night action.");
  need(
    typeof a.confirmed === "boolean" && typeof a.active === "boolean",
    "Invalid action.",
  );
  if (kind === "select")
    need(
      a.target === null || Object.hasOwn(g.options, a.target),
      "Choose an anonymous killer.",
    );
  if (kind === "target")
    need(
      a.target === null || targets(g, p).some((t) => t.id === a.target),
      "Invalid target.",
    );
  if (kind === "toggle") need(a.target === null, "This ability has no visit.");
  const previous = g.actions[p.id];
  const changed =
    !!previous &&
    (previous.target !== a.target || previous.active !== a.active);
  g.actions[p.id] = {
    target: a.target,
    active: a.active,
    confirmed: changed ? false : a.confirmed,
  };
  if (changed || !g.actions[p.id].confirmed) g.finalDeadline = null;
  const required = living(g).filter((x) => nightKind(g, x) !== "none");
  if (
    required.every((x) => g.actions[x.id]?.confirmed) &&
    g.finalDeadline === null
  )
    g.finalDeadline = Math.min(now + 5000, g.deadline!);
}
function block(g: Game, target: string, daytime: boolean): boolean {
  const guard = role(g, "Bodyguard");
  if (
    guard &&
    guard.vests > 0 &&
    guard.guard &&
    (guard.guard === target || guard.id === target)
  ) {
    guard.vests--;
    return true;
  }
  if (!daytime) {
    const doctor = role(g, "Doctor");
    if (doctor && g.actions[doctor.id]?.target === target) return true;
  }
  return false;
}
function plurality(values: string[], rand: Random): string | null {
  if (!values.length) return null;
  const totals: Record<string, number> = {};
  for (const x of values) totals[x] = (totals[x] || 0) + 1;
  const max = Math.max(...Object.values(totals));
  const tied = Object.keys(totals).filter((x) => totals[x] === max);
  return tied[rand(tied.length)];
}
export function resolveNight(g: Game, now: number, rand: Random) {
  need(g.phase === "night", "Not night.");
  const before = living(g),
    visits: Record<string, string | null> = {};
  for (const p of before) {
    const a = g.actions[p.id];
    visits[p.id] = a?.target ?? null;
    if (
      g.settings.mode === "plus" &&
      p.role === "Godfather" &&
      role(g, "Mafia")
    )
      visits[p.id] = g.options[a?.target ?? ""] ?? null;
    if (["Journalist", "Judge", "Town", "Mayor"].includes(p.role))
      visits[p.id] = null;
    if (p.role === "Bodyguard") p.guard = a?.target ?? null;
    if (p.role === "Doctor") p.lastProtected = a?.target ?? null;
    if (p.role === "Judge" && a?.active && !p.used) {
      p.used = true;
      g.judge = true;
    }
    if (p.role === "Journalist" && a?.active && !p.used) p.used = true;
  }
  let target: string | null = null;
  const gf = role(g, "Godfather"),
    mafia = before.filter((p) => p.role === "Mafia");
  if (g.settings.mode === "classic") {
    target = classicNightTarget(g, rand);
  } else if (!gf) {
    target = plurality(
      mafia.map((p) => g.actions[p.id]?.target).filter((x): x is string => !!x),
      rand,
    );
  } else if (mafia.length) {
    const killer = byId(g, g.options[g.actions[gf.id]?.target ?? ""]);
    if (killer) {
      target = g.actions[killer.id]?.target ?? null;
      if (killer.role === "Hitman" && target) {
        killer.bullet = false;
        gf.hitmanKnown = killer.id;
      }
    }
  } else target = g.actions[gf.id]?.target ?? null;
  const dead: string[] = [];
  if (target && !block(g, target, false)) {
    const victim = byId(g, target);
    if (victim?.alive) {
      victim.alive = false;
      dead.push(victim.name);
    }
  }
  if (!role(g, "Godfather") || !role(g, "Mafia"))
    for (const p of g.players.filter((p) => p.role === "Hitman"))
      p.bullet = false;
  const accountant = before.find((p) => p.role === "Accountant");
  const hidden = accountant ? g.actions[accountant.id]?.target : null;
  if (hidden) visits[hidden] = null;
  function report(p: Player, text: string) {
    (g.reports[p.id] ??= []).push({ night: g.day, text });
  }
  for (const p of living(g)) {
    const a = g.actions[p.id];
    if (p.role === "Detective" && a?.target) {
      const t = byId(g, a.target)!;
      report(p, `${t.name}: ${investigation(t.role)}.`);
    }
    if (p.role === "Spy" && a?.target) {
      const t = byId(g, a.target)!;
      const v = byId(g, visits[t.id] ?? "");
      report(p, `${t.name}: ${v ? `visited ${v.name}` : "Visited nobody"}.`);
    }
    if (p.role === "Journalist" && a?.active) {
      const others = living(g).filter((t) => t.id !== p.id),
        bad = shuffle(
          others.filter((t) => team(t.role) === "Mafia"),
          rand,
        ),
        good = shuffle(
          others.filter((t) => team(t.role) === "Town"),
          rand,
        );
      if (bad.length && good.length >= 2)
        report(
          p,
          `One Mafia, two Town: ${shuffle([bad[0], ...good.slice(0, 2)], rand)
            .map((t) => t.name)
            .join(", ")}.`,
        );
      else report(p, "No valid report could be generated.");
    }
  }
  g.result = dead.length
    ? `${dead.join(", ")} died during the night.`
    : "Everyone survived the night.";
  g.history.push(`Morning ${g.day}: ${g.result}`);
  if (!checkWin(g, now)) move(g, "morning", now, g.settings.morning);
}
export function shoot(g: Game, p: Player, target: string, now: number) {
  need(
    g.settings.mode === "plus" &&
      g.phase === "discussion" &&
      p.alive &&
      p.role === "Godfather" &&
      p.bullet,
    "Shot unavailable.",
  );
  need(
    g.day >= 3 && g.players.some((x) => x.role === "Mafia" && !x.alive),
    "Daytime shot has not unlocked.",
  );
  const t = byId(g, target);
  need(t?.alive && t.id !== p.id, "Invalid target.");
  p.bullet = false;
  g.history.push(`${p.name} reveals they are Godfather and shoots ${t.name}.`);
  if (block(g, target, true)) g.history.push("Bodyguard blocked the shot.");
  else {
    t.alive = false;
    g.history.push(`${t.name} died.`);
  }
  g.skip = g.skip.filter((id) => byId(g, id)?.alive);
  checkWin(g, now);
}
export function submitVote(
  g: Game,
  p: Player,
  a: Action,
  now: number,
  rand: Random,
) {
  need(g.phase === "voting" && p.alive, "Voting is closed.");
  const t = byId(g, a.target ?? "");
  need(
    t?.alive && t.id !== p.id && (!g.ties.length || g.ties.includes(t.id)),
    "Choose an eligible candidate.",
  );
  need(typeof a.confirmed === "boolean", "Invalid confirmation.");
  g.votes[p.id] = { target: t.id, confirmed: a.confirmed, active: false };
  maybeResolveVotes(g, now, rand);
}
function maybeResolveVotes(
  g: Game,
  now: number,
  rand: Random,
  unavailable: string[] = [],
) {
  if (
    living(g).every(
      (p) => unavailable.includes(p.id) || g.votes[p.id]?.confirmed,
    )
  )
    resolveVotes(g, now, rand, unavailable);
}
export function resolveVotes(
  g: Game,
  now: number,
  _rand: Random,
  unavailable: string[] = [],
) {
  need(g.phase === "voting", "Voting is closed.");
  need(
    living(g).every(
      (p) => g.votes[p.id]?.confirmed || unavailable.includes(p.id),
    ),
    "Every living player must confirm.",
  );
  recordBallots(g, unavailable);
  const totals: Record<string, number> = {};
  for (const p of living(g)) {
    if (unavailable.includes(p.id)) continue;
    const t = g.votes[p.id]?.target;
    if (t) totals[t] = (totals[t] || 0) + (p.role === "Mayor" ? 2 : 1);
  }
  const max = Math.max(0, ...Object.values(totals));
  const tied = Object.keys(totals).filter((x) => totals[x] === max);
  const detail = Object.entries(totals)
    .map(([id, n]) => `${byId(g, id)!.name}: ${n}`)
    .join(" · ");
  if (g.settings.mode === "classic")
    g.history.push(
      `Day ${g.day}, ${g.round ? "tie-breaker" : "vote"} totals: ${detail || "no available votes"}.`,
    );
  if (tied.length > 1 && g.round === 0) {
    g.ties = tied;
    g.round = 1;
    g.votes = {};
    move(g, "voting", now, g.settings.voting);
    g.result = "Tie. Vote once more among the tied candidates.";
    return;
  }
  if (tied.length === 1) {
    const t = byId(g, tied[0])!;
    g.result = g.judge
      ? `${t.name} would have been eliminated. Judge canceled the vote. No one is eliminated by voting.`
      : `${t.name} was eliminated by the town.`;
    if (!g.judge) t.alive = false;
  } else
    g.result = g.judge
      ? "Judge canceled the vote. No one is eliminated by voting. The final vote had no single winner."
      : "The tie remains. Nobody is eliminated.";
  g.history.push(g.result);
  if (!checkWin(g, now)) move(g, "results", now, g.settings.results);
}
export function advance(g: Game, now: number, rand: Random) {
  if (
    g.phase === "night" &&
    ((g.deadline !== null && now >= g.deadline) ||
      (g.finalDeadline !== null && now >= g.finalDeadline))
  ) {
    resolveNight(
      g,
      Math.min(g.deadline ?? Infinity, g.finalDeadline ?? Infinity),
      rand,
    );
    return;
  }
  if (g.deadline === null || now < g.deadline) return;
  const due = g.deadline;
  switch (g.phase) {
    case "reveal":
      beginNight(g, due, rand);
      break;
    case "morning":
      g.skip = [];
      move(g, "discussion", due, g.settings.maxDiscussion);
      break;
    case "discussion":
      g.votes = {};
      move(g, "voting", due, g.settings.voting);
      break;
    case "results":
      beginNight(g, due, rand);
      break;
  }
}
// Vercel requests reconcile elapsed phases; no paid scheduler or client clock is trusted.
export function catchUp(g: Game, now: number, rand: Random) {
  for (let i = 0; i < 8; i++) {
    const version = g.version;
    advance(g, now, rand);
    if (g.version === version) return;
  }
  throw Error("Unexpected phase transition loop.");
}
export function skipDiscussion(g: Game, p: Player, yes: boolean, now: number) {
  need(g.phase === "discussion" && p.alive, "Discussion is closed.");
  need(
    now >= g.started + g.settings.minDiscussion * 1000,
    "Minimum discussion has not ended.",
  );
  g.skip = g.skip.filter((id) => id !== p.id);
  if (yes) g.skip.push(p.id);
  if (living(g).every((x) => g.skip.includes(x.id))) {
    g.votes = {};
    move(g, "voting", now, g.settings.voting);
  }
}
export function requestEmergency(g: Game, p: Player, now: number) {
  need(
    g.phase === "voting" && g.host === p.id && now >= (g.deadline ?? Infinity),
    "Only host after the voting timer.",
  );
  const missing = living(g)
    .filter((x) => !g.votes[x.id]?.confirmed && now - x.seen > 60000)
    .map((x) => x.id);
  need(missing.length > 0, "No disconnected missing voters (60 second grace).");
  need(
    living(g)
      .filter((x) => !missing.includes(x.id))
      .every((x) => now - x.seen <= 30000),
    "All other voters must be connected.",
  );
  g.emergency = { missing, approvals: [], created: now };
}
export function approveEmergency(
  g: Game,
  p: Player,
  now: number,
  rand: Random,
) {
  need(g.phase === "voting" && p.alive && g.emergency, "No emergency request.");
  const e = g.emergency;
  need(!e.missing.includes(p.id), "Missing players cannot approve.");
  if (e.missing.some((id) => now - byId(g, id)!.seen <= 60000)) {
    g.emergency = null;
    throw Error("A missing player returned.");
  }
  need(
    living(g)
      .filter((x) => !e.missing.includes(x.id))
      .every((x) => now - x.seen <= 30000),
    "Every approving voter must remain connected.",
  );
  if (!e.approvals.includes(p.id)) e.approvals.push(p.id);
  if (
    living(g)
      .filter((x) => !e.missing.includes(x.id))
      .every((x) => e.approvals.includes(x.id))
  ) {
    g.history.push(
      `Emergency resolution approved unanimously. Unavailable due to disconnection: ${e.missing.map((id) => byId(g, id)!.name).join(", ")}.`,
    );
    maybeResolveVotes(g, now, rand, e.missing);
    g.emergency = null;
  }
}
export function heartbeat(g: Game, p: Player, now: number) {
  p.seen = now;
  if (g.emergency?.missing.includes(p.id)) g.emergency = null;
}
export function rename(g: Game, p: Player, name: string) {
  const n = name.trim().normalize("NFKC");
  need(n.length >= 1 && n.length <= 24, "Name must be 1–24 characters.");
  need(
    !g.players.some(
      (x) =>
        x.id !== p.id && x.name.toLocaleLowerCase() === n.toLocaleLowerCase(),
    ),
    "That name is in use.",
  );
  p.name = n;
}
export function publicView(g: Game) {
  return {
    code: g.code,
    host: g.host,
    settings: g.settings,
    phase: g.phase,
    version: g.version,
    day: g.day,
    started: g.started,
    deadline: g.deadline,
    finalDeadline: g.finalDeadline,
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      ...(g.phase === "over" ? { role: p.role } : {}),
    })),
    history: g.history,
    winner: g.winner,
    result: g.result,
    ties: g.ties,
    round: g.round,
    skip: g.skip,
    confirmed: Object.values(g.phase === "night" ? g.actions : g.votes).filter(
      (a) => a.confirmed,
    ).length,
    required:
      g.phase === "night"
        ? living(g).filter((p) => nightKind(g, p) !== "none").length
        : living(g).length,
    emergency: g.emergency,
  };
}
export function privateView(g: Game, p: Player) {
  const knows =
    ["Mafia", "Accountant"].includes(p.role) ||
    (g.settings.mode === "classic" && p.role === "Godfather");
  return {
    id: p.id,
    role: g.phase === "lobby" ? null : p.role,
    bullet: p.bullet,
    used: p.used,
    vests: p.vests,
    canShoot:
      g.settings.mode === "plus" &&
      g.phase === "discussion" &&
      p.alive &&
      p.role === "Godfather" &&
      p.bullet &&
      g.day >= 3 &&
      g.players.some((x) => x.role === "Mafia" && !x.alive),
    kind: nightKind(g, p),
    targets: nightKind(g, p) === "target" ? targets(g, p).map((t) => t.id) : [],
    options: p.role === "Godfather" ? Object.keys(g.options) : [],
    teammates:
      g.phase !== "lobby" && knows
        ? g.players
            .filter((x) => ["Godfather", "Mafia"].includes(x.role))
            .map((x) => x.id)
        : [],
    hitmanKnown: p.hitmanKnown,
    reports: g.reports[p.id] ?? [],
    action: g.actions[p.id] ?? null,
    vote: g.votes[p.id] ?? null,
    collective:
      g.phase === "night" &&
      (p.role === "Mafia" ||
        (g.settings.mode === "classic" && p.role === "Godfather")) &&
      (g.settings.mode === "classic" || !role(g, "Godfather"))
        ? g.players
            .filter(
              (x) =>
                x.role === "Mafia" ||
                (g.settings.mode === "classic" && x.role === "Godfather"),
            )
            .map((x) => ({ id: x.id, target: g.actions[x.id]?.target ?? null }))
        : [],
  };
}

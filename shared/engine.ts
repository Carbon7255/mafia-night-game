import {
  recordBallots,
  ballotView,
  spectatorRoles,
  classicChoices,
} from "./visibility.js";
import * as legacy from "./legacy-engine.js";
import { publishWhispers, signalView } from "./signal.js";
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
  modeRoles,
  validateSettings,
  shuffle,
} from "./model.js";
const living = (g: Game) => g.players.filter((p) => p.alive);
const byId = (g: Game, id: string) => g.players.find((p) => p.id === id);
const role = (g: Game, r: Role) => living(g).find((p) => p.role === r);
export const updatedPlus = (g: Game) =>
  g.settings.mode === "plus" &&
  [2, 3, 4, 5, 6, 7, 8].includes(g.rulesVersion ?? 1);
const newPlus = (g: Game) =>
  g.settings.mode === "plus" && (g.rulesVersion ?? 1) >= 8;
const isAttacker = (g: Game, p: Player) =>
  p.role === "Killer" || ((g.rulesVersion ?? 1) >= 5 && p.role === "Mafia");
const attackers = (g: Game) => living(g).filter((p) => isAttacker(g, p));
const shotPhaseAllowed = (g: Game) =>
  !newPlus(g) &&
  ((g.rulesVersion ?? 1) >= 4
    ? g.day >= 2 && g.phase === "discussion"
    : ["morning", "discussion"].includes(g.phase));
const shotUnlocked = (g: Game) =>
  (g.rulesVersion ?? 1) >= 4
    ? g.day >= 2
    : g.players.some((p) => p.role === "Killer" && !p.alive);
function need(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
function inheritTownPower(g: Game, fallen: Player) {
  if (
    (g.rulesVersion ?? 1) < 4 ||
    team(fallen.role) !== "Town" ||
    fallen.originalRole === "Heir" ||
    fallen.role === "Heir" ||
    g.firstTownDeath
  )
    return;
  g.firstTownDeath = fallen.id;
  const heir = living(g).find(
    (p) => p.originalRole === "Heir" || p.role === "Heir",
  );
  if (!heir || heir.inheritedFrom) return;
  heir.originalRole = "Heir";
  heir.inheritedFrom = fallen.id;
  heir.role = fallen.role;
  heir.used = fallen.used;
  heir.bullet = fallen.bullet;
  heir.vests = fallen.vests;
  heir.lastProtected = fallen.lastProtected;
  // Do not copy the fallen player's choices, reports or active protection.
  heir.guard = null;
  (g.reports[heir.id] ??= []).push({
    night: g.day,
    text: `You inherited ${fallen.name}'s ${fallen.role} powers. Remaining uses and limits carry over; their private reports do not.`,
  });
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
  if ((g.rulesVersion ?? 1) >= 5 && g.settings.mode === "plus") return [];
  if (updatedPlus(g)) {
    if (g.day === 1 || !role(g, "Godfather") || !role(g, "Killer")) return [];
    return living(g).filter(
      (p) => p.role === "Killer" || (p.role === "Hitman" && p.bullet),
    );
  }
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
): "select" | "target" | "pair" | "toggle" | "none" {
  if (!updatedPlus(g)) return legacy.nightKind(g, p);
  if (!p.alive) return "none";
  if (g.analystAtNight && p.role === "Analyst")
    return !p.used && (g.deaths ?? []).some((d) => d.cause === "vote")
      ? "target"
      : "none";
  if (newPlus(g) && p.role === "Informant") return !p.used ? "toggle" : "none";
  if (newPlus(g) && p.role === "Interrogator") return !p.used ? "pair" : "none";
  if (newPlus(g) && p.role === "Lawyer") return !p.used ? "target" : "none";
  if ((g.rulesVersion ?? 1) >= 5 && team(p.role) === "Mafia") return "target";
  if (p.role === "Godfather")
    return g.day === 1 || !attackers(g).length ? "target" : "select";
  if (
    (isAttacker(g, p) || p.role === "Hitman") &&
    g.day === 1 &&
    role(g, "Godfather")
  )
    return "none";
  if (isAttacker(g, p) || ["Detective", "Doctor", "Spy"].includes(p.role))
    return "target";
  if (p.role === "Hitman")
    return p.bullet && !!role(g, "Godfather") && !!role(g, "Killer")
      ? "target"
      : "none";
  if (p.role === "Accountant")
    return living(g).some((x) => ["Godfather", "Killer"].includes(x.role))
      ? "target"
      : "none";
  if (p.role === "Bodyguard")
    return !newPlus(g) && g.day >= 2 && p.vests > 0 ? "target" : "none";
  if (p.role === "Silencer")
    return !p.used && targets(g, p).length ? "target" : "none";
  if (p.role === "Judge") return !p.used ? "toggle" : "none";
  return "none";
}
export function targets(g: Game, p: Player): Player[] {
  if (!updatedPlus(g)) return legacy.targets(g, p);
  if (g.analystAtNight && p.role === "Analyst")
    return g.players.filter((t) =>
      (g.deaths ?? []).some((d) => d.id === t.id && d.cause === "vote"),
    );
  return living(g).filter((t) => {
    switch (p.role) {
      case "Killer":
      case "Mafia":
        return t.id !== p.id && team(t.role) !== "Mafia";
      case "Godfather":
        return (
          t.id !== p.id &&
          ((g.rulesVersion ?? 1) < 5 || team(t.role) !== "Mafia") &&
          t.role !== "Hitman" &&
          !(g.day === 1 && (g.attackerPair ?? []).includes(t.id))
        );
      case "Hitman":
      case "Bodyguard":
      case "Lawyer":
      case "Interrogator":
        return t.id !== p.id;
      case "Doctor":
        return t.id !== p.lastProtected;
      case "Accountant":
        return ["Godfather", "Killer"].includes(t.role);
      case "Silencer":
        return team(t.role) === "Town";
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
  g.lawyerTarget = null;
  g.options = {};
  if (updatedPlus(g)) {
    g.silenced = null;
    g.fixerTarget = null;
    if (g.day === 1)
      g.attackerPair =
        (g.rulesVersion ?? 1) >= 5
          ? []
          : shuffle(
              g.players
                .filter((p) => isAttacker(g, p) || p.role === "Hitman")
                .map((p) => p.id),
              rand,
            );
  }
  for (const p of g.players) p.guard = null;
  const killers = shuffle(optionPlayers(g), rand);
  killers.forEach(
    (p, i) => (g.options[`option-${g.version + 1}-${i + 1}`] = p.id),
  );
  move(g, "night", now, g.settings.night);
  g.history.push(`Night ${g.day} begins.`);
}
export function start(g: Game, actor: string, now: number, rand: Random) {
  if (!updatedPlus(g)) return legacy.start(g, actor, now, rand);
  need(
    g.phase === "lobby" && g.host === actor,
    "Only the host can start a lobby.",
  );
  need(
    g.players.length === g.settings.size,
    "Wait for the full configured lineup.",
  );
  need(
    !validateSettings(g.settings, g.rulesVersion).length,
    "Invalid settings.",
  );
  let lineup = g.settings.custom
    ? [...g.settings.lineup]
    : recommended(g.settings.size, g.settings.mode, g.rulesVersion);
  let covers: Role[] = [];
  if (newPlus(g)) {
    const mafia = lineup.filter((r) => team(r) === "Mafia");
    const pool = shuffle(
      modeRoles("plus", g.rulesVersion).filter(
        (r) =>
          team(r) === "Town" && !["Detective", "Doctor", "Town"].includes(r),
      ),
      rand,
    );
    need(
      pool.length >= mafia.length,
      "Not enough unique Mafia cover identities.",
    );
    covers = pool.slice(0, mafia.length);
    const townSeats = g.settings.size - mafia.length;
    need(townSeats >= 2, "Detective and Doctor require two Town seats.");
    const specials = pool.slice(mafia.length, mafia.length + townSeats - 2);
    lineup = [
      ...mafia,
      "Detective",
      "Doctor",
      ...specials,
      ...Array<Role>(townSeats - 2 - specials.length).fill("Town"),
    ];
  }
  const deck = shuffle(lineup, rand);
  g.players.forEach((p, i) => {
    p.role = deck[i];
    delete p.secretIdentity;
    if (newPlus(g) && team(p.role) === "Mafia") {
      const cover = covers.pop();
      need(cover, "Missing Mafia cover identity.");
      p.secretIdentity = cover;
    }
    if (p.role === "Heir") p.originalRole = "Heir";
    p.vests = p.role === "Bodyguard" ? 1 : 0;
    p.bullet =
      p.role === "Hitman" ||
      (!newPlus(g) && (g.rulesVersion ?? 1) >= 4 && p.role === "Godfather");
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
  if (kind === "pair") {
    const eligible = targets(g, p).map((t) => t.id);
    need(
      a.target === null || eligible.includes(a.target),
      "Choose a living player.",
    );
    need(
      a.secondTarget == null || eligible.includes(a.secondTarget),
      "Choose a living second player.",
    );
    need(
      !a.secondTarget || (!!a.target && a.target !== a.secondTarget),
      "Choose two different players.",
    );
    need(
      !a.confirmed || !a.target || !!a.secondTarget,
      "Choose both players or confirm no action.",
    );
  }
  const previous = g.actions[p.id];
  const changed =
    !!previous &&
    (previous.target !== a.target ||
      previous.active !== a.active ||
      (kind === "pair" &&
        (previous.secondTarget ?? null) !== (a.secondTarget ?? null)));
  g.actions[p.id] = {
    target: a.target,
    active: a.active,
    confirmed: changed ? false : a.confirmed,
    ...(kind === "pair" ? { secondTarget: a.secondTarget ?? null } : {}),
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
  if (newPlus(g)) {
    if (daytime) return false;
    const doctor = role(g, "Doctor");
    if (doctor && g.actions[doctor.id]?.target === target) return true;
    const victim = byId(g, target);
    if (victim?.alive && victim.role === "Bodyguard" && victim.vests > 0) {
      victim.vests = 0;
      return true;
    }
    return false;
  }
  const guard = role(g, "Bodyguard");
  if (
    guard &&
    guard.vests > 0 &&
    (daytime ? guard.guard === target : g.day === 1 && guard.id === target)
  ) {
    guard.vests = 0;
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
  if (!updatedPlus(g)) return legacy.resolveNight(g, now, rand);
  need(g.phase === "night", "Not night.");
  const before = living(g),
    visits: Record<string, string | null> = {},
    interrogations: Record<string, [string, string]> = {};
  for (const p of before) {
    const a = g.actions[p.id];
    visits[p.id] = a?.target ?? null;
    if (
      g.settings.mode === "plus" &&
      p.role === "Godfather" &&
      (g.rulesVersion ?? 1) < 5 &&
      g.day >= 2 &&
      attackers(g).length > 0
    )
      visits[p.id] = g.options[a?.target ?? ""] ?? null;
    if (["Journalist", "Judge", "Town", "Mayor", "Informant"].includes(p.role))
      visits[p.id] = null;
    if (newPlus(g) && p.role === "Informant" && a?.active && !p.used)
      p.used = true;
    if (newPlus(g) && p.role === "Lawyer" && a?.target && !p.used) {
      p.used = true;
      g.lawyerTarget = a.target;
    }
    if (g.analystAtNight && p.role === "Analyst") {
      visits[p.id] = null;
      if (a?.target && !p.used) p.used = true;
    }
    if (newPlus(g) && p.role === "Interrogator") {
      visits[p.id] = null;
      if (!p.used && a?.target && a.secondTarget) {
        p.used = true;
        interrogations[p.id] = [a.target, a.secondTarget];
      }
    }
    if (p.role === "Bodyguard") {
      p.guard = newPlus(g) ? null : (a?.target ?? null);
      if (newPlus(g)) visits[p.id] = null;
    }
    if (p.role === "Doctor") p.lastProtected = a?.target ?? null;
    if (p.role === "Judge" && a?.active && !p.used) {
      p.used = true;
      g.judge = true;
    }
    if (p.role === "Silencer" && a?.target && !p.used) {
      p.used = true;
      g.silenced = a.target;
    }
  }
  let target: string | null = null;
  const gf = role(g, "Godfather"),
    mafia = before.filter((p) => isAttacker(g, p));
  if ((g.rulesVersion ?? 1) >= 5) {
    target = plurality(
      before
        .filter((p) => team(p.role) === "Mafia")
        .map((p) => g.actions[p.id]?.target)
        .filter((id): id is string => !!id),
      rand,
    );
  } else if (!gf) {
    target = plurality(
      mafia.map((p) => g.actions[p.id]?.target).filter((x): x is string => !!x),
      rand,
    );
  } else if (g.day >= 2 && mafia.length) {
    const killer = byId(g, g.options[g.actions[gf.id]?.target ?? ""]);
    if (killer) {
      target = g.actions[killer.id]?.target ?? null;
      if (killer.role === "Hitman" && target) {
        killer.bullet = false;
      }
    }
  } else target = g.actions[gf.id]?.target ?? null;
  const dead: string[] = [];
  if (target && !block(g, target, false)) {
    const victim = byId(g, target);
    if (victim?.alive) {
      victim.alive = false;
      (g.deaths ??= []).push({ id: victim.id, day: g.day, cause: "night" });
      dead.push(victim.name);
    }
  }
  if (!role(g, "Godfather") || !role(g, "Killer"))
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
    if (g.analystAtNight && p.role === "Analyst" && a?.target)
      report(
        p,
        `${byId(g, a.target)!.name}: ${team(byId(g, a.target)!.role)}.`,
      );
    if (newPlus(g) && p.role === "Lawyer" && a?.target) {
      report(
        p,
        `Your defense: ${byId(g, a.target)!.name}. Protected from today's final voting elimination, including a runoff; not from night attacks.`,
      );
    }
    if (newPlus(g) && p.role === "Informant" && a?.active) {
      report(
        p,
        `Living Mafia: ${living(g).filter((t) => team(t.role) === "Mafia").length} (including Godfather if alive).`,
      );
    }
    if (interrogations[p.id]) {
      const [first, second] = interrogations[p.id].map((id) => byId(g, id)!);
      const same =
        investigation(first.originalRole ?? first.role) ===
        investigation(second.originalRole ?? second.role);
      report(
        p,
        `${first.name} and ${second.name}: ${same ? "Same team" : "Different teams"}.`,
      );
    }
    if (p.role === "Detective" && a?.target) {
      const t = byId(g, a.target)!;
      report(p, `${t.name}: ${investigation(t.originalRole ?? t.role)}.`);
    }
    if (p.role === "Spy" && a?.target) {
      const t = byId(g, a.target)!;
      const v = byId(g, visits[t.id] ?? "");
      const pair = interrogations[t.id];
      report(
        p,
        `${t.name}: ${pair ? `visited ${pair.map((id) => byId(g, id)!.name).join(" and ")}` : v ? `visited ${v.name}` : "Visited nobody"}.`,
      );
    }
    if (p.role === "Journalist" && g.day === 1) {
      const others = living(g).filter((t) => t.id !== p.id),
        godfather = role(g, "Godfather"),
        good = shuffle(
          others.filter((t) => team(t.role) === "Town"),
          rand,
        );
      p.used = true;
      if (godfather && good.length >= 2)
        report(
          p,
          `Morning 1 report: ${shuffle([godfather, ...good.slice(0, 2)], rand)
            .map((t) => t.name)
            .join(", ")}.`,
        );
    }
  }
  if (g.day === 1)
    g.godfatherKnown = living(g)
      .filter(
        (p) =>
          team(p.role) === "Mafia" && !["Godfather", "Killer"].includes(p.role),
      )
      .map((p) => p.id);
  // The inherited role starts after this night's actions/reports. It never
  // retroactively grants an action or copies the deceased player's result.
  for (const death of (g.deaths ?? []).filter(
    (d) => d.day === g.day && d.cause === "night",
  )) {
    const fallen = byId(g, death.id);
    if (fallen) inheritTownPower(g, fallen);
  }
  const godfather = role(g, "Godfather");
  if (
    (g.rulesVersion ?? 1) < 4 &&
    godfather &&
    g.players.some((p) => p.role === "Killer" && !p.alive) &&
    !godfather.used
  )
    godfather.bullet = true;
  g.result = dead.length
    ? `${dead.join(", ")} died during the night.`
    : "Everyone survived the night.";
  g.history.push(`Morning ${g.day}: ${g.result}`);
  if (!checkWin(g, now)) move(g, "morning", now, g.settings.morning);
}
export function shoot(g: Game, p: Player, target: string, now: number) {
  need(!newPlus(g), "Daytime shooting is disabled.");
  if (!updatedPlus(g)) return legacy.shoot(g, p, target, now);
  need(
    g.settings.mode === "plus" &&
      shotPhaseAllowed(g) &&
      p.alive &&
      p.role === "Godfather" &&
      p.bullet &&
      !p.used,
    "Shot unavailable.",
  );
  need(shotUnlocked(g), "Daytime shot has not unlocked.");
  const t = byId(g, target);
  need(t?.alive && t.id !== p.id && t.role !== "Hitman", "Invalid target.");
  p.bullet = false;
  p.used = true;
  const blocked = block(g, target, true);
  if (blocked) g.history.push("A daytime shot was blocked.");
  else {
    t.alive = false;
    (g.deaths ??= []).push({ id: t.id, day: g.day, cause: "shot" });
    g.history.push(`${t.name} died from a daytime shot.`);
    inheritTownPower(g, t);
  }
  g.skip = g.skip.filter((id) => byId(g, id)?.alive);
  if ((g.rulesVersion ?? 1) >= 7) {
    // The sacrifice is an unconditional cost, not a protectable second shot.
    // Resolve the target first and evaluate victory only after both effects.
    p.alive = false;
    (g.deaths ??= []).push({ id: p.id, day: g.day, cause: "sacrifice" });
    g.history.push(
      `${p.name} died sacrificing themselves after firing the daytime bullet.`,
    );
    g.result = blocked
      ? `${t.name} survived the shot. ${p.name} died from the sacrifice.`
      : `${t.name} died from the shot. ${p.name} died from the sacrifice.`;
    g.skip = g.skip.filter((id) => byId(g, id)?.alive);
    checkWin(g, now);
    return;
  }
  // Saved v2-v6 rooms retain their earlier night/final-vote victory checks.
}
export function cancelVote(g: Game, p: Player, target: string) {
  need(
    updatedPlus(g) &&
      g.phase === "voting" &&
      p.alive &&
      p.role === "Fixer" &&
      !p.used,
    "Vote cancellation unavailable.",
  );
  need(byId(g, target)?.alive, "Choose a living voter.");
  g.fixerTarget = target;
  p.used = true;
}
export function inspectElimination(g: Game, p: Player, target: string) {
  need(
    !g.analystAtNight &&
      updatedPlus(g) &&
      g.phase === "discussion" &&
      p.alive &&
      p.role === "Analyst" &&
      !p.used,
    "Inspection unavailable.",
  );
  need(
    (g.deaths ?? []).some((d) => d.id === target && d.cause === "vote"),
    "Choose a player eliminated by voting.",
  );
  const t = byId(g, target)!;
  p.used = true;
  (g.reports[p.id] ??= []).push({
    night: g.day,
    text: `${t.name}: ${team(t.role)}.`,
  });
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
  if (updatedPlus(g)) {
    const record = {
      day: g.day,
      round: g.round,
      votes: living(g)
        .filter((p) => !unavailable.includes(p.id) && g.votes[p.id]?.confirmed)
        .map((p) => ({ voter: p.id, target: g.votes[p.id].target! })),
    };
    for (const killer of living(g).filter((p) => p.role === "Killer"))
      ((g.voteIntel ??= {})[killer.id] ??= []).push(structuredClone(record));
  }
  const totals: Record<string, number> = {};
  for (const p of living(g)) {
    if (unavailable.includes(p.id)) continue;
    if (updatedPlus(g) && p.id === g.fixerTarget) continue;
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
    if (updatedPlus(g)) g.fixerTarget = null;
    move(g, "voting", now, g.settings.voting);
    g.result = "Tie. Vote once more among the tied candidates.";
    return;
  }
  if (tied.length === 1) {
    const t = byId(g, tied[0])!;
    const defended = newPlus(g) && g.lawyerTarget === t.id;
    g.result = g.judge
      ? `${t.name} would have been eliminated. Judge canceled the vote. No one is eliminated by voting.`
      : defended
        ? `${t.name} would have been eliminated. Lawyer's protection saved them. No one is eliminated by voting.`
        : `${t.name} was eliminated by the town.`;
    if (!g.judge && !defended) {
      t.alive = false;
      if (updatedPlus(g)) {
        (g.deaths ??= []).push({ id: t.id, day: g.day, cause: "vote" });
        if (t.role === "Killer") {
          const godfather = role(g, "Godfather");
          if ((g.rulesVersion ?? 1) < 4 && godfather && !godfather.used)
            godfather.bullet = true;
          for (const hitman of g.players.filter((p) => p.role === "Hitman"))
            hitman.bullet = false;
        }
        if (t.role === "Godfather")
          for (const hitman of g.players.filter((p) => p.role === "Hitman"))
            hitman.bullet = false;
        inheritTownPower(g, t);
      }
    }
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
      publishWhispers(g, rand);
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
    analystAtNight: g.analystAtNight ?? false,
    whispers:
      g.nightSignal?.batches.map(({ day, messages }) => ({ day, messages })) ??
      [],
    closedLobby: g.closedLobby ?? false,
    rulesVersion: g.rulesVersion ?? 1,
    code: g.code,
    host: g.host,
    settings: newPlus(g) ? { ...g.settings, lineup: [] } : g.settings,
    phase: g.phase,
    version: g.version,
    day: g.day,
    started: g.started,
    deadline: g.deadline,
    finalDeadline: g.finalDeadline,
    players: g.players.map((p) => ({
      ...(p.bot ? { bot: true } : {}),
      id: p.id,
      name: p.name,
      alive: p.alive,
      ...(g.phase === "over" && !g.closedLobby
        ? { role: p.originalRole ?? p.role }
        : {}),
    })),
    history:
      g.settings.mode === "plus"
        ? g.history.filter(
            (line) => !/^Day \d+, (tie-breaker|vote) totals:/.test(line),
          )
        : g.history,
    voteResults: ballotView(g),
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
  if (!updatedPlus(g)) {
    const view = legacy.privateView(g, p);
    return {
      ...view,
      signal: signalView(g, p, nightKind(g, p) !== "none"),
      spectatorRoles: spectatorRoles(g, p),
      collective:
        g.settings.mode === "classic"
          ? classicChoices(g, p)
          : view.collective.map((choice) => ({
              ...choice,
              confirmed: g.actions[choice.id]?.confirmed === true,
            })),
      teammateRoles: [] as { id: string; role: Role }[],
      hiddenPair: [] as string[],
      attackerChoices: [] as { id: string; seat: string }[],
      shotTargets: view.canShoot
        ? living(g)
            .filter((t) => t.id !== p.id)
            .map((t) => t.id)
        : [],
      voteIntel: [] as import("./model.js").VoteRound[],
      fixerTargets: [] as string[],
      fixerTarget: null as string | null,
      analystTargets: [] as string[],
      silenced: false,
      secretIdentity: null as Role | null,
      heir: false,
      inheritedRole: null as Role | null,
      inheritedFrom: null as string | null,
    };
  }
  const visible =
    g.phase === "lobby"
      ? []
      : (g.rulesVersion ?? 1) >= 5 && team(p.role) === "Mafia"
        ? g.players.filter((x) => x.id !== p.id && team(x.role) === "Mafia")
        : p.role === "Godfather"
          ? (g.godfatherKnown ?? []).map((id) => byId(g, id)!).filter(Boolean)
          : team(p.role) === "Mafia"
            ? g.players.filter((x) => x.id !== p.id && team(x.role) === "Mafia")
            : [];
  const canShoot =
    shotPhaseAllowed(g) &&
    p.alive &&
    p.role === "Godfather" &&
    !p.used &&
    p.bullet &&
    shotUnlocked(g);
  return {
    spectatorRoles: spectatorRoles(g, p),
    signal: signalView(g, p, nightKind(g, p) !== "none"),
    id: p.id,
    role: g.phase === "lobby" ? null : p.role,
    secretIdentity:
      newPlus(g) && g.phase !== "lobby" && team(p.role) === "Mafia"
        ? (p.secretIdentity ?? null)
        : null,
    heir:
      g.phase !== "lobby" && (p.originalRole === "Heir" || p.role === "Heir"),
    inheritedRole: p.inheritedFrom ? p.role : null,
    inheritedFrom: p.inheritedFrom ?? null,
    bullet: p.bullet,
    used: p.used,
    vests: p.vests,
    canShoot,
    shotTargets: canShoot
      ? living(g)
          .filter((t) => t.id !== p.id && t.role !== "Hitman")
          .map((t) => t.id)
      : [],
    kind: nightKind(g, p),
    targets: ["target", "pair"].includes(nightKind(g, p))
      ? targets(g, p).map((t) => t.id)
      : [],
    options: p.role === "Godfather" ? Object.keys(g.options) : [],
    teammates: visible.map((x) => x.id),
    teammateRoles: visible.map((x) => ({ id: x.id, role: x.role })),
    hiddenPair:
      p.role === "Godfather" && g.day >= 1 && (g.rulesVersion ?? 1) < 5
        ? (g.attackerPair ?? [])
        : [],
    attackerChoices:
      p.role === "Godfather" && g.phase === "night"
        ? Object.entries(g.options).map(([id, seat]) => ({ id, seat }))
        : [],
    hitmanKnown: null,
    silenced: p.alive && g.phase === "discussion" && g.silenced === p.id,
    voteIntel: p.role === "Killer" ? (g.voteIntel?.[p.id] ?? []) : [],
    fixerTargets:
      p.alive && p.role === "Fixer" && !p.used && g.phase === "voting"
        ? living(g).map((x) => x.id)
        : [],
    fixerTarget: p.role === "Fixer" ? (g.fixerTarget ?? null) : null,
    analystTargets:
      !g.analystAtNight &&
      p.alive &&
      p.role === "Analyst" &&
      !p.used &&
      g.phase === "discussion"
        ? (g.deaths ?? []).filter((d) => d.cause === "vote").map((d) => d.id)
        : [],
    reports: g.reports[p.id] ?? [],
    action: g.actions[p.id] ?? null,
    vote: g.votes[p.id] ?? null,
    collective:
      (g.rulesVersion ?? 1) >= 5 &&
      g.phase === "night" &&
      p.alive &&
      team(p.role) === "Mafia"
        ? living(g)
            .filter((x) => team(x.role) === "Mafia")
            .map((x) => ({
              id: x.id,
              target: g.actions[x.id]?.target ?? null,
              confirmed: g.actions[x.id]?.confirmed === true,
            }))
        : g.phase === "night" &&
            p.alive &&
            isAttacker(g, p) &&
            !role(g, "Godfather")
          ? g.players
              .filter((x) => x.alive && isAttacker(g, x))
              .map((x) => ({
                id: x.id,
                target: g.actions[x.id]?.target ?? null,
                confirmed: g.actions[x.id]?.confirmed === true,
              }))
          : [],
  };
}

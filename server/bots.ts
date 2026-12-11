import { randomBytes } from "node:crypto";
import {
  newPlayer,
  type Game,
  type Random,
  type Action,
} from "../shared/model.js";
import * as engine from "../shared/engine.js";

// Bot identities exist only in the trusted room. They have no Auth accounts,
// credentials, memberships or private Firestore projections.
export function fillBotSeats(g: Game, now: number) {
  for (let number = 1; g.players.length < g.settings.size; number++) {
    const name = `Bot ${String(number).padStart(2, "0")}`;
    if (
      g.players.some(
        (p) => p.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    )
      continue;
    const id = randomBytes(16).toString("hex");
    g.players.push({ ...newPlayer(id, `bot_${id}`, name, now), bot: true });
  }
}

export function advanceBots(g: Game, now: number, random: Random) {
  if (
    !g.players.some((p) => p.bot) ||
    g.phase === "lobby" ||
    g.phase === "over"
  )
    return;
  const choose = <T>(values: T[]): T | undefined =>
    values.length ? values[random(values.length)] : undefined;
  // A bot may complete reveal or voting and enter another phase. Bound the
  // work; never move clocks, skip results or extend an existing deadline.
  for (let pass = 0; pass < 8; pass++) {
    const phase: Game["phase"] = g.phase;
    const version: number = g.version;
    const bots = g.players.filter((p) => p.bot && p.alive);
    for (const p of bots) {
      if (g.phase !== phase || g.version !== version) break;
      if (now - p.seen >= 10000) p.seen = now;
      if (g.phase === "reveal") {
        if (!g.ready.includes(p.id)) g.ready.push(p.id);
        if (g.ready.length === g.players.length) {
          g.deadline = now;
          engine.advance(g, now, random);
        }
      } else if (g.phase === "night") {
        if (
          now >= Math.min(g.deadline ?? Infinity, g.finalDeadline ?? Infinity)
        )
          break;
        const kind = engine.nightKind(g, p);
        if (kind === "none" || g.actions[p.id]?.confirmed) continue;
        // Existing drafts are reconfirmed, never randomly changed on a heartbeat.
        let action: Action | undefined = g.actions[p.id];
        if (!action) {
          action = { target: null, active: false, confirmed: true };
          if (kind === "toggle") action.active = random(2) === 1;
          else if (kind === "select")
            action.target = choose(Object.keys(g.options)) ?? null;
          else {
            const targets = engine.targets(g, p).map((t) => t.id);
            action.target = choose(targets) ?? null;
            if (kind === "pair") {
              action.secondTarget =
                choose(targets.filter((id) => id !== action!.target)) ?? null;
              if (!action.secondTarget) action.target = null;
            }
          }
        }
        engine.submitNight(g, p, { ...action, confirmed: true }, now);
      } else if (g.phase === "discussion") {
        if (
          now >= g.started + g.settings.minDiscussion * 1000 &&
          !g.skip.includes(p.id)
        )
          engine.skipDiscussion(g, p, true, now);
      } else if (g.phase === "voting" && !g.votes[p.id]?.confirmed) {
        const candidates = g.players.filter(
          (t) =>
            t.alive &&
            t.id !== p.id &&
            (!g.ties.length || g.ties.includes(t.id)),
        );
        const target = choose(candidates);
        if (target)
          engine.submitVote(
            g,
            p,
            { target: target.id, active: false, confirmed: true },
            now,
            random,
          );
      }
    }
    if (g.phase === phase && g.version === version) break;
  }
}


import type { Game, Player, Role, VoteRound } from "./model.js";
// Capture only resolved rounds. Mayor votes appear once and canceled ballots
// retain their chosen target; weights and secret cancellation never enter this.
export function recordBallots(g: Game, unavailable: string[]) {
  const record: VoteRound = {
    day: g.day,
    round: g.round,
    votes: g.players
      .filter(
        (p) =>
          p.alive && !unavailable.includes(p.id) && g.votes[p.id]?.confirmed,
      )
      .map((p) => ({ voter: p.id, target: g.votes[p.id].target! })),
  };
  const history = (g.voteResults ??= []);
  const previous = history.findIndex(
    (r) => r.day === record.day && r.round === record.round,
  );
  if (previous === -1) history.push(record);
  else history[previous] = record;
}
export function ballotView(g: Game) {
  return (g.voteResults ?? []).map((record) => {
    const votes = record.votes.map((v) => ({
      voter: v.voter,
      target: v.target,
    }));
    return {
      day: record.day,
      round: record.round,
      votes,
      ...(g.settings.mode === "classic"
        ? {
            counts: votes.reduce<Record<string, number>>((counts, vote) => {
              counts[vote.target] = (counts[vote.target] ?? 0) + 1;
              return counts;
            }, {}),
          }
        : {}),
    };
  });
}
export function spectatorRoles(
  g: Game,
  viewer: Player,
): { id: string; role: Role }[] {
  return !viewer.alive && g.phase !== "lobby" && !g.closedLobby
    ? g.players.map((p) => ({ id: p.id, role: p.originalRole ?? p.role }))
    : [];
}
export function classicChoices(g: Game, viewer: Player) {
  return g.settings.mode === "classic" &&
    g.phase === "night" &&
    viewer.alive &&
    ["Godfather", "Mafia"].includes(viewer.role)
    ? g.players
        .filter((p) => p.alive && ["Godfather", "Mafia"].includes(p.role))
        .map((p) => ({
          id: p.id,
          target: g.actions[p.id]?.target ?? null,
          confirmed: g.actions[p.id]?.confirmed === true,
        }))
    : [];
}

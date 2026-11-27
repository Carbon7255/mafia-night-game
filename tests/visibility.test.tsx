import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  defaults,
  newGame,
  newPlayer,
  recommended,
  type Game,
} from "../shared/model";
import * as engine from "../shared/engine";
import { playerGroups } from "../src/app/playerGroups";
import { PlayerList } from "../src/app/PlayerList";
import { VoteResults } from "../src/app/VoteResults";
function fixture(mode: "plus" | "classic" = "plus", n = 8): Game {
  const lineup = recommended(n, mode, 2);
  const g = newGame(
    "ABC234",
    newPlayer("0", "u0", "Player 0", 1000),
    { ...defaults, mode, size: n, lineup },
    1000,
  );
  g.players = lineup.map((role, i) => ({
    ...newPlayer(String(i), `u${i}`, `Player ${i}`, 1000),
    role,
  }));
  g.rulesVersion = 2;
  g.phase = "night";
  g.day = 1;
  g.started = 1000;
  g.deadline = 90000;
  return g;
}
function ballots(g: Game) {
  g.phase = "voting";
  for (const p of g.players)
    g.votes[p.id] = {
      target: p.id === "0" ? "2" : "0",
      active: false,
      confirmed: true,
    };
}
it("Plus publishes one ballot per voter only after resolution, including Mayor and canceled choices, with no weighted data", () => {
  const g = fixture("plus", 16);
  ballots(g);
  const mayor = g.players.find((p) => p.role === "Mayor")!;
  g.fixerTarget = mayor.id;
  expect(engine.publicView(g).voteResults).toEqual([]);
  engine.resolveVotes(g, 2000, () => 0);
  const result = engine.publicView(g).voteResults[0];
  expect(result.votes).toHaveLength(16);
  expect(result.votes.filter((v) => v.voter === mayor.id)).toEqual([
    { voter: mayor.id, target: "0" },
  ]);
  expect(Object.keys(result).sort()).toEqual(["day", "round", "votes"]);
  for (const vote of result.votes)
    expect(Object.keys(vote).sort()).toEqual(["target", "voter"]);
  expect(JSON.stringify(engine.publicView(g))).not.toMatch(
    /totals|weight|fixerTarget|canceled/,
  );
});
it("Classic results expose actual counts and every voter choice", () => {
  const g = fixture("classic");
  ballots(g);
  engine.resolveVotes(g, 2000, () => 0);
  const result = engine.publicView(g).voteResults[0];
  expect(result.votes).toHaveLength(8);
  expect(result.counts).toEqual({ "0": 7, "2": 1 });
  expect(g.players[0].alive).toBe(false);
});
it("runoff history preserves the first round without exposing live second-round choices", () => {
  const g = fixture("classic");
  ballots(g);
  g.players.forEach((p, i) => {
    g.votes[p.id].target = i < 4 ? "4" : "0";
  });
  engine.resolveVotes(g, 2000, () => 0);
  expect(g.phase).toBe("voting");
  expect(g.round).toBe(1);
  engine.submitVote(
    g,
    g.players[1],
    { target: "4", active: false, confirmed: false },
    2100,
    () => 0,
  );
  expect(engine.publicView(g).voteResults).toHaveLength(1);
  expect(engine.publicView(g).voteResults[0].round).toBe(0);
  g.players.forEach((p) => {
    g.votes[p.id] = {
      target: p.id === "0" ? "4" : "0",
      active: false,
      confirmed: true,
    };
  });
  engine.resolveVotes(g, 2200, () => 0);
  expect(engine.publicView(g).voteResults.map((r) => r.round)).toEqual([0, 1]);
});
it("legacy Plus weighted history is not published and unavailable voters are not invented", () => {
  const g = fixture();
  delete g.rulesVersion;
  g.history.push("Day 1, vote totals: Player 0: 8.");
  ballots(g);
  engine.resolveVotes(g, 2000, () => 0, ["7"]);
  const view = engine.publicView(g);
  expect(view.history.join(" ")).not.toContain("Player 0: 8");
  expect(view.voteResults[0].votes.some((v) => v.voter === "7")).toBe(false);
  expect(view.voteResults[0]).not.toHaveProperty("counts");
});
it.each(["classic", "plus"] as const)(
  "%s: full roles are server-projected only for eliminated players",
  (mode) => {
    const g = fixture(mode),
      alive = g.players[3],
      dead = g.players[4];
    dead.alive = false;
    expect(engine.privateView(g, alive).spectatorRoles).toEqual([]);
    expect(engine.privateView(g, dead).spectatorRoles).toEqual(
      g.players.map((p) => ({ id: p.id, role: p.role })),
    );
    expect(engine.publicView(g).players.every((p) => !("role" in p))).toBe(
      true,
    );
    g.closedLobby = true;
    expect(engine.privateView(g, dead).spectatorRoles).toEqual([]);
  },
);
it("Classic Mafia teammates see unconfirmed edits and confirmation in real time; Town and dead Mafia do not", () => {
  const g = fixture("classic"),
    gf = g.players[0],
    mafia = g.players[1],
    town = g.players[4];
  engine.submitNight(
    g,
    gf,
    { target: town.id, active: false, confirmed: false },
    2000,
  );
  expect(
    engine.privateView(g, mafia).collective.find((v) => v.id === gf.id),
  ).toEqual({ id: gf.id, target: town.id, confirmed: false });
  engine.submitNight(
    g,
    gf,
    { target: "5", active: false, confirmed: true },
    2100,
  );
  expect(
    engine.privateView(g, mafia).collective.find((v) => v.id === gf.id)
      ?.confirmed,
  ).toBe(false);
  engine.submitNight(
    g,
    gf,
    { target: "5", active: false, confirmed: true },
    2200,
  );
  expect(
    engine.privateView(g, mafia).collective.find((v) => v.id === gf.id),
  ).toEqual({ id: gf.id, target: "5", confirmed: true });
  expect(engine.privateView(g, town).collective).toEqual([]);
  mafia.alive = false;
  expect(engine.privateView(g, mafia).collective).toEqual([]);
  expect(
    engine.privateView(g, gf).collective.some((v) => v.id === mafia.id),
  ).toBe(false);
});
it("player partitions respect Classic team knowledge and never tell living Town who the Mafia are", () => {
  const g = fixture("classic"),
    room = engine.publicView(g);
  expect(
    playerGroups(
      room,
      { ...engine.privateView(g, g.players[0]), recoveryRequests: {} },
      false,
    ).map((g) => g.label),
  ).toEqual(["Mafia team", "Town"]);
  expect(
    playerGroups(
      room,
      { ...engine.privateView(g, g.players[4]), recoveryRequests: {} },
      true,
    ).map((g) => g.label),
  ).toEqual([null]);
});
it("Plus Godfather sees the two unlabeled names first without exposing which is Killer or classifying others as Town", () => {
  const g = fixture();
  g.attackerPair = ["1", "2"];
  const priv = { ...engine.privateView(g, g.players[0]), recoveryRequests: {} };
  const groups = playerGroups(engine.publicView(g), priv, false);
  expect(groups.map((g) => g.label)).toEqual([
    "Your two options",
    "Other players",
  ]);
  expect(groups[0].players.map((p) => p.id)).toEqual(["1", "2"]);
  expect(priv.teammateRoles).toEqual([]);
});
it("the personal reveal toggle shows roles only for dead viewers, and Plus result markup has no count section", () => {
  const g = fixture("classic"),
    viewer = g.players[4];
  viewer.alive = false;
  const render = (revealRoles: boolean) =>
    renderToStaticMarkup(
      <PlayerList
        room={engine.publicView(g)}
        priv={{ ...engine.privateView(g, viewer), recoveryRequests: {} }}
        me={viewer}
        target=""
        busy={false}
        toggle={false}
        revealRoles={revealRoles}
        setTarget={() => {}}
        run={async () => ({})}
      />,
    );
  expect(render(false)).not.toContain("spectator-role");
  expect(render(true)).toContain("Godfather");
  viewer.alive = true;
  expect(render(true)).not.toContain("spectator-role");
  for (const mode of ["plus", "classic"] as const) {
    const match = fixture(mode);
    ballots(match);
    engine.resolveVotes(match, 2000, () => 0);
    const room = engine.publicView(match);
    const html = renderToStaticMarkup(
      <VoteResults room={room} rounds={room.voteResults} />,
    );
    expect(html).toContain("Player 0");
    expect(html.includes("Vote counts")).toBe(mode === "classic");
  }
});
it("Godfather's grouped options select opaque option IDs while showing all other names without role labels", () => {
  const g = fixture();
  g.day = 2;
  g.attackerPair = ["1", "2"];
  g.options = { "option-a": "1", "option-b": "2" };
  const priv = { ...engine.privateView(g, g.players[0]), recoveryRequests: {} };
  const html = renderToStaticMarkup(
    <PlayerList
      room={engine.publicView(g)}
      priv={priv}
      me={g.players[0]}
      target="option-a"
      busy={false}
      toggle={false}
      revealRoles={false}
      selectable
      ids={priv.attackerChoices.map((c) => c.seat)}
      setTarget={() => {}}
      run={async () => ({})}
    />,
  );
  expect(html.indexOf("Your two options")).toBeLessThan(
    html.indexOf("Other players"),
  );
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  expect(html.match(/disabled=""/g)).toHaveLength(6);
  expect(html).not.toMatch(/Killer|Hitman/);
});

it("Judge cancellation is public while normal Plus ballot rows remain visible without counts", () => {
  const g = fixture("plus", 16);
  ballots(g);
  g.judge = true;
  engine.resolveVotes(g, 2000, () => 0);
  const room = engine.publicView(g);
  expect(room.result).toContain("Judge canceled the vote");
  expect(room.result).toContain("No one is eliminated by voting");
  expect(g.players.every((p) => p.alive)).toBe(true);
  const html = renderToStaticMarkup(
    <VoteResults room={room} rounds={room.voteResults} />,
  );
  expect(html).toContain("Who voted for whom");
  for (const p of g.players) expect(html).toContain(p.name);
  expect(html).not.toContain("Vote counts");
  expect(room.voteResults[0].votes).toHaveLength(16);
});

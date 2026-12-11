import {
  defaults,
  team,
  modeRoles,
  newGame,
  newPlayer,
  type Phase,
  type Role,
} from "../shared/model.js";
import { publicView, privateView } from "../shared/engine.js";
import { openSignal } from "../shared/signal.js";
import { GameError } from "./errors.js";

// Fictional in-memory data only: never read or write a real room or seat.
export function uiPreview(data: any) {
  const mode = data.mode === "classic" ? "classic" : "plus";
  const phases: Phase[] = [
    "lobby",
    "reveal",
    "night",
    "morning",
    "discussion",
    "voting",
    "results",
    "over",
  ];
  const states = [
    "normal",
    "spent",
    "inherited",
    "eliminated",
    "runoff",
    "signal-earned",
    "signal-used",
  ];
  if (
    !phases.includes(data.phase) ||
    !modeRoles(mode).includes(data.role) ||
    !states.includes(data.state)
  )
    throw new GameError(
      "invalid-argument",
      "Choose a valid preview phase, role and state.",
    );
  const now = Date.now();
  const g = newGame(
    "PREVIEW",
    newPlayer("preview-0", "preview-user-0", "You", now),
    { ...defaults, mode, size: 16 },
    now,
  );
  const roles: Role[] =
    mode === "classic"
      ? [
          "Town",
          "Godfather",
          "Mafia",
          "Mafia",
          "Mafia",
          "Doctor",
          "Detective",
          ...Array<Role>(9).fill("Town"),
        ]
      : [
          "Town",
          "Godfather",
          "Mafia",
          "Mafia",
          "Mafia",
          "Mafia",
          "Mafia",
          "Doctor",
          "Detective",
          "Spy",
          "Mayor",
          "Journalist",
          "Judge",
          "Bodyguard",
          "Heir",
          "Town",
        ];
  const names = [
    "You",
    "Alex",
    "Sam",
    "Jordan",
    "Riley",
    "Morgan",
    "Casey",
    "Taylor",
    "Jamie",
    "Avery",
    "Robin",
    "Skyler",
    "Cameron",
    "Quinn",
    "Reese",
    "Drew",
  ];
  g.players = roles.map((role, i) => ({
    ...newPlayer(`preview-${i}`, `preview-user-${i}`, names[i], now),
    role,
    vests: role === "Bodyguard" ? 1 : 0,
  }));
  const p = g.players[0];
  p.role = data.role;
  // Keep selected unique roles from appearing twice in the mock roster.
  if (p.role !== "Town") {
    const duplicate = g.players.find(
      (other) => other.id !== p.id && other.role === p.role,
    );
    if (duplicate) duplicate.role = "Town";
  }
  p.vests = p.role === "Bodyguard" ? 1 : 0;
  p.secretIdentity = "Lawyer";
  if (p.role === "Heir") p.originalRole = "Heir";
  if (data.state === "spent") {
    p.used = true;
    p.vests = 0;
  }
  if (data.state === "inherited" && mode === "plus") {
    p.originalRole = "Heir";
    p.role = "Doctor";
    p.inheritedFrom = "preview-7";
  }
  if (data.state === "eliminated") p.alive = false;
  g.players[15].alive = false;
  g.deaths = [{ id: "preview-15", day: 1, cause: "vote" }];
  g.phase = data.phase;
  g.day = g.phase === "lobby" || g.phase === "reveal" ? 0 : 2;
  if (!g.day) {
    g.players[15].alive = true;
    g.deaths = [];
  }
  g.started = now - 190000;
  g.deadline = ["lobby", "over"].includes(g.phase) ? null : now + 65000;
  g.result =
    g.phase === "morning"
      ? "Robin died during the night."
      : "Drew was eliminated by the town.";
  g.history = [
    "Preview room · fictional players",
    "Night 1 begins.",
    "Morning 1: Everyone survived the night.",
    "Drew was eliminated by the town.",
  ];
  g.reports[p.id] = [
    {
      night: g.day || 1,
      text:
        p.role === "Detective"
          ? "Alex: Town."
          : p.role === "Interrogator"
            ? "Alex and Sam: Different teams."
            : p.role === "Informant"
              ? `Living Mafia: ${g.players.filter((x) => x.alive && team(x.role) === "Mafia").length} (including Godfather if alive).`
              : p.role === "Spy"
                ? "Quinn: visited Alex and Sam."
                : p.role === "Analyst"
                  ? "Drew: Town."
                  : "Your private result will appear here when your role earns one.",
    },
  ];
  g.voteResults = [
    {
      day: 1,
      round: 0,
      votes: g.players
        .filter((x) => x.alive)
        .map((x, i) => ({
          voter: x.id,
          target: i < 7 ? "preview-15" : i < 11 ? "preview-1" : "preview-2",
        })),
    },
  ];
  g.actions["preview-1"] = {
    target: "preview-4",
    active: false,
    confirmed: true,
  };
  g.actions["preview-2"] = {
    target: "preview-5",
    active: false,
    confirmed: false,
  };
  if (data.state === "runoff") {
    g.round = 1;
    g.ties = ["preview-1", "preview-2"];
  }
  if (g.phase === "over") {
    g.winner = "Town";
    g.result = "Town wins.";
  }
  g.nightSignal!.batches = g.day
    ? [
        {
          day: g.day,
          messages: [
            "I suspect Alex.",
            "Watch the connection between Sam and Jordan.",
            "I believe Riley is Town.",
          ],
        },
      ]
    : [];
  if (g.phase === "night" && p.alive) {
    openSignal(g, p, now, false, (n) => n - 1);
    if (data.state === "signal-earned")
      g.nightSignal!.earned.push(`${g.day}:${p.id}`);
    if (data.state === "signal-used") {
      g.nightSignal!.earned.push(`${g.day}:${p.id}`);
      g.nightSignal!.used.push(`${g.day}:${p.id}`);
    }
  }
  return {
    room: publicView(g),
    priv: { ...privateView(g, p), recoveryRequests: {} },
    serverNow: now,
  };
}

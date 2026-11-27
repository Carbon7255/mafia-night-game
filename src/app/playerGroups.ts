import { team } from "../../shared/model";
import type { Room, Private } from "./types";
type Group = { label: string | null; players: Room["players"] };
export function playerGroups(
  room: Room,
  priv: Private | null,
  revealRoles: boolean,
): Group[] {
  const viewer = room.players.find((p) => p.id === priv?.id);
  if (!priv || !viewer || room.phase === "lobby")
    return [{ label: null, players: room.players }];
  let first: string[] = [],
    label = "Mafia team",
    remainder = "Town";
  if (!viewer.alive && revealRoles && priv.spectatorRoles?.length) {
    first = priv.spectatorRoles
      .filter((p) => team(p.role) === "Mafia")
      .map((p) => p.id);
  } else if (
    room.settings.mode === "plus" &&
    priv.role === "Godfather" &&
    priv.hiddenPair?.length
  ) {
    first = priv.hiddenPair;
    label =
      (room.rulesVersion ?? 1) >= 5
        ? "Your attackers"
        : room.rulesVersion === 4
          ? "Your attacker"
          : "Your two options";
    remainder = "Other players";
  } else if (
    priv.role &&
    team(priv.role) === "Mafia" &&
    priv.teammates.length
  ) {
    first = [viewer.id, ...priv.teammates];
    if (
      room.settings.mode === "plus" &&
      priv.role === "Godfather" &&
      (room.rulesVersion ?? 1) < 5
    )
      remainder = "Other players";
  } else return [{ label: null, players: room.players }];
  const ids = new Set(first);
  return [
    { label, players: room.players.filter((p) => ids.has(p.id)) },
    { label: remainder, players: room.players.filter((p) => !ids.has(p.id)) },
  ].filter((g) => g.players.length);
}

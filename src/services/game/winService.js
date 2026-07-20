// Godfather is part of the Mafia faction internally even though roleRules
// keeps its `team` distinct (that distinction only matters for detective
// results / vigilante interactions, not for win conditions).
const EVIL_ROLES = ["Mafia", "Godfather", "Mafia Roleblocker"];

export function checkWinCondition(players) {
  const alive = (players || []).filter((player) => player.alive !== false);

  const evilAlive = alive.filter((player) => EVIL_ROLES.includes(player.role));
  const goodAlive = alive.filter((player) => !EVIL_ROLES.includes(player.role));

  if (evilAlive.length === 0) {
    return "Town";
  }

  if (evilAlive.length >= goodAlive.length) {
    return "Mafia";
  }

  return null;
}

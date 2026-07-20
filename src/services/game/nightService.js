// Note: this only filters WHO can be targeted. It does not yet account for
// roleblocked players still being able to submit an action (blockedPlayers
// is computed in the resolver but not enforced here) — flagging that as a
// known gap, not fixing it in this pass.
export function getAvailableTargets(
  currentPlayer,
  players,
  roleRules,
  nightActions,
  previousNight = {}
) {
  const role = currentPlayer.role;
  const action = nightActions[role];

  if (!action) {
    return [];
  }

  const alivePlayers = players.filter((player) => player.alive !== false);

  // Godfather chooses who performs the kill
  if (action.type === "killer") {
    return alivePlayers.filter((player) => {
      return (
        player.id !== currentPlayer.id &&
        (player.role === "Mafia" || player.role === "Vigilante")
      );
    });
  }

  // Normal target selection
  if (action.type !== "target") {
    return [];
  }

  return alivePlayers.filter((player) => {
    if (!action.allowSelf && player.id === currentPlayer.id) {
      return false;
    }

    // Doctor cannot save the same person on consecutive nights
    if (role === "Doctor" && previousNight.lastProtectedPlayer === player.id) {
      return false;
    }

    // Mafia cannot kill Mafia
    if (
      action.cannotTarget?.includes("Mafia") &&
      (player.role === "Mafia" || player.role === "Mafia Roleblocker")
    ) {
      return false;
    }

    return true;
  });
}

import { roleRules } from "../../data/roleRules";

export function resolveNight(room) {
  const actions = room.nightActions || {};
  const players = room.players || [];

  const result = {
    deaths: [],
    investigations: [],
    spyReports: [],
    blockedPlayers: [],
    newGodfather: null,
    vigilanteLostPower: [],
    vestConsumed: null,
    executionCancelled: false,
  };

  function getPlayer(id) {
    return players.find((player) => player.id === id);
  }

  function getActionByRole(role) {
    return Object.values(actions).find((action) => action.role === role);
  }

  // 1. ROLE BLOCKS
  Object.values(actions).forEach((action) => {
    if (
      action.role === "Town Roleblocker" ||
      action.role === "Mafia Roleblocker"
    ) {
      result.blockedPlayers.push(action.targetId);
    }
  });

  // 2. GODFATHER SELECTS KILLER
  const godfatherAction = getActionByRole("Godfather");
  const killerId = godfatherAction ? godfatherAction.targetId : null;

  // 3. FIND KILLER'S TARGET
  const attackTarget =
    killerId && actions[killerId] ? actions[killerId].targetId : null;

  // 4. DOCTOR PROTECTION
  const doctorAction = getActionByRole("Doctor");
  const protectedTargets = [];

  if (doctorAction && doctorAction.targetId) {
    protectedTargets.push(doctorAction.targetId);
  }

  // 5. BODYGUARD
  // Only matters if the bodyguard's charge (or the bodyguard themself) is
  // actually the one being attacked tonight — not just because Bodyguard
  // submitted a protect action.
  const bodyguardAction = getActionByRole("Bodyguard");

  if (bodyguardAction && bodyguardAction.targetId) {
    const bodyguard = getPlayer(bodyguardAction.playerId);
    const chargeIsAttacked = attackTarget === bodyguardAction.targetId;
    const bodyguardIsAttacked = attackTarget === bodyguard?.id;

    if (bodyguard && (chargeIsAttacked || bodyguardIsAttacked)) {
      if (bodyguard.vest) {
        // First hit: vest absorbs it, nobody dies from this exchange.
        result.vestConsumed = bodyguard.id;
      } else {
        result.deaths.push(bodyguard.id);
      }
    }

    protectedTargets.push(bodyguardAction.targetId);
  }

  // 6. APPLY ATTACK
  if (attackTarget && !protectedTargets.includes(attackTarget)) {
    result.deaths.push(attackTarget);
  }

  // 7. GODFATHER SUCCESSION
  // If the Godfather is the one who died tonight, whoever performed the
  // kill (if a Mafia member) inherits the role.
  const godfatherPlayerId = godfatherAction?.playerId;

  if (
    godfatherPlayerId &&
    attackTarget === godfatherPlayerId &&
    result.deaths.includes(godfatherPlayerId) &&
    killerId
  ) {
    const killerPlayer = getPlayer(killerId);

    if (killerPlayer && killerPlayer.role === "Mafia") {
      result.newGodfather = killerId;
    }
  }

  // 8. VIGILANTE POWER CHECK
  const vigilanteAction = getActionByRole("Vigilante");

  if (vigilanteAction && vigilanteAction.targetId) {
    const target = getPlayer(vigilanteAction.targetId);

    if (target && roleRules[target.role]?.team === "Town") {
      result.vigilanteLostPower.push(vigilanteAction.playerId);
    }
  }

  // 9. DETECTIVE RESULTS
  const detectiveAction = getActionByRole("Detective");

  if (detectiveAction && detectiveAction.targetId) {
    const target = getPlayer(detectiveAction.targetId);

    result.investigations.push({
      playerId: detectiveAction.playerId,
      result: roleRules[target?.role]?.investigationResult || "Town",
    });
  }

  // 10. SPY REPORTS
  const spyAction = getActionByRole("Spy");

  if (spyAction && spyAction.targetId) {
    const watchedAction = actions[spyAction.targetId];

    result.spyReports.push({
      playerId: spyAction.playerId,
      visited: watchedAction?.targetId || null,
    });
  }

  // 11. JUDGE
  const judgeAction = getActionByRole("Judge");

  if (judgeAction && judgeAction.choice === "yes") {
    result.executionCancelled = true;
  }

  // 12. REMOVE DUPLICATE DEATHS
  result.deaths = [...new Set(result.deaths)];

  return result;
}

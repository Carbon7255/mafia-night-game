export function resolveOldSchoolNight(room) {
  const players = room.players || [];
  const actions = room.nightActions || {};

  const result = {
    deaths: [],
    investigations: [],
    spyReports: [],
    blockedPlayers: [],
    newGodfather: null,
    vigilanteLostPower: [],
    vestConsumed: null,
    executionCancelled: false,
    mafiaTarget: null,
    mafiaVotes: [],
  };

  function getPlayer(playerId) {
    return players.find(
      (player) => player.id === playerId
    );
  }

  const validActions = Object.values(actions).filter(
    (action) => {
      const player = getPlayer(action.playerId);

      return (
        player &&
        player.alive !== false
      );
    }
  );

  /*
    MAFIA KILL VOTING
  */

  const mafiaActions = validActions.filter(
    (action) => {
      if (
        action.role !== "Mafia" &&
        action.role !== "Godfather"
      ) {
        return false;
      }

      if (!action.targetId) {
        return false;
      }

      const target = getPlayer(
        action.targetId
      );

      if (
        !target ||
        target.alive === false
      ) {
        return false;
      }

      return (
        target.role !== "Mafia" &&
        target.role !== "Godfather"
      );
    }
  );

  result.mafiaVotes = mafiaActions.map(
    (action) => ({
      playerId: action.playerId,
      targetId: action.targetId,
      role: action.role,
    })
  );

  const mafiaVoteCounts = {};

  mafiaActions.forEach((action) => {
    mafiaVoteCounts[action.targetId] =
      (mafiaVoteCounts[action.targetId] || 0) + 1;
  });

  const sortedMafiaVotes = Object.entries(
    mafiaVoteCounts
  ).sort(
    (first, second) =>
      second[1] - first[1]
  );

  let attackTarget = null;

  if (sortedMafiaVotes.length > 0) {
    const highestCount =
      sortedMafiaVotes[0][1];

    const tiedTargets = sortedMafiaVotes
      .filter(
        ([, count]) =>
          count === highestCount
      )
      .map(([targetId]) => targetId);

    if (tiedTargets.length === 1) {
      attackTarget = tiedTargets[0];
    } else {
      const godfatherAction =
        mafiaActions.find(
          (action) =>
            action.role === "Godfather"
        );

      if (
        godfatherAction &&
        tiedTargets.includes(
          godfatherAction.targetId
        )
      ) {
        attackTarget =
          godfatherAction.targetId;
      } else {
        attackTarget =
          tiedTargets[0];
      }
    }
  }

  result.mafiaTarget = attackTarget;

  /*
    ALL DOCTOR PROTECTIONS
  */

  const doctorActions = validActions.filter(
    (action) =>
      action.role === "Doctor" &&
      action.targetId
  );

  const protectedTargets = doctorActions.map(
    (action) => action.targetId
  );

  if (
    attackTarget &&
    !protectedTargets.includes(
      attackTarget
    )
  ) {
    result.deaths.push(
      attackTarget
    );
  }

  /*
    ALL DETECTIVE INVESTIGATIONS
  */

  const detectiveActions =
    validActions.filter(
      (action) =>
        action.role === "Detective" &&
        action.targetId
    );

  detectiveActions.forEach(
    (action) => {
      const target = getPlayer(
        action.targetId
      );

      let investigationResult =
        "Town";

      if (target?.role === "Mafia") {
        investigationResult =
          "Mafia";
      }

      if (
        target?.role === "Godfather"
      ) {
        investigationResult =
          "Town";
      }

      result.investigations.push({
        playerId: action.playerId,
        targetId: action.targetId,
        result: investigationResult,
      });
    }
  );

  result.deaths = [
    ...new Set(result.deaths),
  ];

  return result;
}
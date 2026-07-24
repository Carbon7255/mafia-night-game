export function generateRoles(
  mode,
  maxPlayers,
  selectedSpecialRoles = [],
  roleCounts = null
) {
  if (mode?.key === "oldSchoolMafia") {
    return generateOldSchoolRoles(
      maxPlayers,
      roleCounts
    );
  }

  // Classic logic remains unchanged.
  let roles = [
    ...(mode?.fixedRoles || []),
  ];

  if (mode?.playerScaling?.[maxPlayers]) {
    roles.push(
      ...mode.playerScaling[maxPlayers]
    );
  }

  selectedSpecialRoles.forEach((special) => {
    if (
      special === "Spy" ||
      special === "Town Roleblocker"
    ) {
      const townIndex =
        roles.indexOf("Town");

      if (townIndex !== -1) {
        roles.splice(
          townIndex,
          1,
          special
        );
      }

      return;
    }

    if (
      special === "Mafia Roleblocker"
    ) {
      const mafiaIndex =
        roles.indexOf("Mafia");

      if (mafiaIndex !== -1) {
        roles.splice(
          mafiaIndex,
          1,
          special
        );
      }
    }
  });

  return roles;
}

function generateOldSchoolRoles(
  maxPlayers,
  roleCounts
) {
  const counts = roleCounts || {
    Godfather: 1,
    Mafia: 1,
    Doctor: 1,
    Detective: 1,
    Town: Math.max(
      0,
      maxPlayers - 4
    ),
  };

  const roles = [];

  Object.entries(counts).forEach(
    ([role, count]) => {
      for (
        let index = 0;
        index < count;
        index += 1
      ) {
        roles.push(role);
      }
    }
  );

  return roles;
}
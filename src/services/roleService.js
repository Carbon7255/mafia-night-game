export function generateRoles(
  mode,
  maxPlayers,
  selectedSpecialRoles
) {

  let roles = [
    ...mode.fixedRoles,
  ];


  // Add default roles based on player count
  if (mode.playerScaling[maxPlayers]) {
    roles.push(
      ...mode.playerScaling[maxPlayers]
    );
  }


  // Replace filler roles with special roles
  selectedSpecialRoles.forEach((special) => {

    const townIndex = roles.indexOf("Town");

    if (
      special.includes("Town") &&
      townIndex !== -1
    ) {
      roles.splice(
        townIndex,
        1,
        special
      );
      return;
    }


    const mafiaIndex = roles.indexOf("Mafia");

    if (
      special.includes("Mafia") &&
      mafiaIndex !== -1
    ) {
      roles.splice(
        mafiaIndex,
        1,
        special
      );
      return;
    }


    // If no replacement needed, add role
    roles.push(special);
  });


  return roles;
}
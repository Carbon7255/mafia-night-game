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
  // Town special roles replace a Town filler
  if (special === "Spy" || special === "Town Roleblocker") {
    const townIndex = roles.indexOf("Town");

    if (townIndex !== -1) {
      roles.splice(townIndex, 1, special);
    }

    return;
  }

  // Mafia special roles replace a Mafia filler
  if (special === "Mafia Roleblocker") {
    const mafiaIndex = roles.indexOf("Mafia");

    if (mafiaIndex !== -1) {
      roles.splice(mafiaIndex, 1, special);
    }

    return;
  }
});


  return roles;
}
export const gameModes = {
  classic: {
    name: "Classic Mafia",

    fixedRoles: [
      "Detective",
      "Doctor",
      "Mayor",
      "Judge",
      "Vigilante",
      "Bodyguard",
      "Mafia",
      "Godfather",
    ],

    optionalRoles: {
      town: [
        {
          name: "Spy",
          minPlayers: 10,
          limitGroup: "townSpecial",
        },
        {
          name: "Town Roleblocker",
          role: "Roleblocker",
          minPlayers: 10,
          limitGroup: "townSpecial",
        },
      ],

      mafia: [
        {
          name: "Mafia Roleblocker",
          role: "Roleblocker",
          minPlayers: 9,
          limitGroup: "mafiaSpecial",
        },
      ],
    },

      playerScaling: {
        9: ["Mafia"],
        10: ["Mafia", "Town"],
        11: ["Mafia", "Town", "Town"],
        12: ["Mafia", "Town", "Town", "Mafia"],
      }
  },
};
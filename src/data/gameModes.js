export const gameModes = {
  classic: {
    key: "classic",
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
    },
  },

  oldSchoolMafia: {
    key: "oldSchoolMafia",
    name: "Old School Mafia",

    availableRoles: [
      "Godfather",
      "Mafia",
      "Doctor",
      "Detective",
      "Town",
    ],

    defaultRoleCounts: {
      Godfather: 1,
      Mafia: 1,
      Doctor: 1,
      Detective: 1,
      Town: 4,
    },

    optionalRoles: {
      town: [],
      mafia: [],
    },

    fixedRoles: [],
    playerScaling: {},
  },
};
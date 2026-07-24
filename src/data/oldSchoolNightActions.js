export const oldSchoolNightActions = {
  Godfather: {
    title: "Choose someone to eliminate",
    type: "target",
    allowSelf: false,
    cannotTarget: [
      "Mafia",
      "Godfather",
    ],
  },

  Mafia: {
    title: "Choose someone to eliminate",
    type: "target",
    allowSelf: false,
    cannotTarget: [
      "Mafia",
      "Godfather",
    ],
  },

  Detective: {
    title: "Choose someone to investigate",
    type: "target",
    allowSelf: false,
  },

  Doctor: {
    title: "Choose someone to protect",
    type: "target",
    allowSelf: true,
    noConsecutiveTarget: true,
  },

  Town: {
    title: "No action tonight",
    type: "none",
  },
};
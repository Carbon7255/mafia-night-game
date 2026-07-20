export const nightActions = {
  Godfather: {
    title: "Choose who performs tonight's kill",
    type: "killer",
  },

  Mafia: {
    title: "Choose someone to eliminate",
    type: "target",
    allowSelf: false,
    cannotTarget: ["Mafia"],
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

  Bodyguard: {
    title: "Choose someone to protect",
    type: "target",
    allowSelf: false,
  },

  Vigilante: {
    title: "Choose someone to eliminate",
    type: "target",
    allowSelf: false,
  },

  Spy: {
    title: "Choose someone to watch",
    type: "target",
    allowSelf: false,
  },

  Mayor: {
    title: "No action tonight",
    type: "none",
  },

  Judge: {
    title: "Cancel tomorrow's execution?",
    type: "judge",
  },

  "Town Roleblocker": {
    title: "Choose someone to block",
    type: "target",
    allowSelf: false,
  },

  "Mafia Roleblocker": {
    title: "Choose someone to block",
    type: "target",
    allowSelf: false,
    cannotTarget: ["Mafia"],
  },
};
export const roleInfo = {
  Detective: {
    team: "Town",
    icon: "🔎",
    color: "#3b82f6",
    ability: "Investigate one player every night.",
    rules: [
      "Godfather appears as Town.",
      "Vigilante appears as Mafia.",
    ],
    goal: "Find and eliminate every Mafia member.",
  },

  Doctor: {
    team: "Town",
    icon: "✚",
    color: "#22c55e",
    ability: "Protect one player from tonight's attack.",
    rules: [
      "You may protect yourself.",
      "You cannot protect the same player on consecutive nights.",
    ],
    goal: "Keep the Town alive and eliminate the Mafia.",
  },

  Mayor: {
    team: "Town",
    icon: "★",
    color: "#3b82f6",
    ability: "Your vote has additional voting power.",
    rules: [
      "You have no night action.",
    ],
    goal: "Help the Town eliminate every Mafia member.",
  },

  Judge: {
    team: "Town",
    icon: "⚖",
    color: "#f59e0b",
    ability: "Choose whether the next execution is cancelled.",
    rules: [
      "If you make no choice, voting proceeds normally.",
    ],
    goal: "Use your power to protect the Town.",
  },

  Vigilante: {
    team: "Town",
    icon: "➤",
    color: "#8b5cf6",
    ability: "Choose one player to attack at night.",
    rules: [
      "You appear as Mafia to the Detective.",
      "If you kill a Town player, you lose your weapon.",
    ],
    goal: "Help eliminate every Mafia member.",
  },

  Bodyguard: {
    team: "Town",
    icon: "🛡",
    color: "#14b8a6",
    ability: "Protect one player from an attack.",
    rules: [
      "Your vest absorbs the first bullet.",
      "After your vest is used, the next protected attack can kill you.",
    ],
    goal: "Protect important Town players.",
  },

  Spy: {
    team: "Town",
    icon: "◉",
    color: "#06b6d4",
    ability: "Watch one player and learn who they visited.",
    rules: [
      "Your result is private.",
      "You see the selected player's target.",
    ],
    goal: "Gather information and identify the Mafia.",
  },

  "Town Roleblocker": {
    team: "Town",
    icon: "✕",
    color: "#3b82f6",
    ability: "Block one player's night ability.",
    rules: [
      "You cannot target yourself.",
    ],
    goal: "Stop dangerous Mafia actions.",
  },

  Mafia: {
    team: "Mafia",
    icon: "◆",
    color: "#ef4444",
    ability: "Choose a target for the Mafia attack.",
    rules: [
      "You know the other Mafia members.",
      "You cannot kill another Mafia member.",
      "The Godfather controls which killer is used.",
    ],
    goal: "Equal or outnumber the remaining Town.",
  },

  Godfather: {
    team: "Godfather",
    icon: "♛",
    color: "#dc2626",
    ability: "Choose who performs the Mafia attack.",
    rules: [
      "You appear as Town to the Detective.",
      "The chosen killer's selected target is attacked.",
    ],
    goal: "Lead the Mafia until they equal or outnumber Town.",
  },

  "Mafia Roleblocker": {
    team: "Mafia",
    icon: "✕",
    color: "#ef4444",
    ability: "Block one player's night ability.",
    rules: [
      "You cannot target another Mafia member.",
    ],
    goal: "Help the Mafia control the game.",
  },

  Town: {
    team: "Town",
    icon: "●",
    color: "#3b82f6",
    ability: "Discuss and vote during the day.",
    rules: [
      "You have no special night ability.",
    ],
    goal: "Find and eliminate every Mafia member.",
  },
};

const oldSchoolRoleInfo = {
  Detective: {
    team: "Town",
    icon: "🔎",
    color: "#3b82f6",
    ability: "Investigate one player every night.",
    rules: [
      "Mafia appears as Mafia.",
      "Godfather appears as Town.",
      "Your result is private.",
    ],
    goal: "Find and eliminate every Mafia-team member.",
  },

  Doctor: {
    team: "Town",
    icon: "✚",
    color: "#22c55e",
    ability: "Protect one player from the Mafia attack.",
    rules: [
      "You may protect yourself.",
      "You cannot protect the same player on consecutive nights.",
      "If multiple Doctors protect the same player, the protection still blocks one attack.",
    ],
    goal: "Keep the Town alive and eliminate the Mafia.",
  },

  Mafia: {
    team: "Mafia",
    icon: "◆",
    color: "#ef4444",
    ability: "Choose who the Mafia team should kill tonight.",
    rules: [
      "You know the Godfather and other Mafia members.",
      "You cannot target Mafia-team members.",
      "You can see the Mafia team's selections live.",
      "The target with the most Mafia-team selections is attacked.",
      "If the selections are tied, the Godfather's selection wins.",
    ],
    goal: "Equal or outnumber the remaining Town players.",
  },

  Godfather: {
    team: "Mafia",
    icon: "♛",
    color: "#dc2626",
    ability: "Choose who the Mafia team should kill tonight.",
    rules: [
      "You know every Mafia member.",
      "You cannot target Mafia-team members.",
      "You can see the Mafia team's selections live.",
      "Your selection breaks a tied Mafia-team decision.",
      "You appear as Town to the Detective.",
    ],
    goal: "Lead the Mafia until they equal or outnumber Town.",
  },

  Town: {
    team: "Town",
    icon: "●",
    color: "#3b82f6",
    ability: "Discuss and vote during the day.",
    rules: [
      "You have no special night ability.",
      "Old School voting results reveal who voted for whom.",
    ],
    goal: "Find and eliminate every Mafia-team member.",
  },
};

const fallbackInfo = {
  team: "Unknown",
  icon: "?",
  color: "#8b5cf6",
  ability: "No role information is available.",
  rules: [],
  goal: "Complete your team's objective.",
};

export function getRoleInfo(
  role,
  gameMode = "classic"
) {
  if (gameMode === "oldSchoolMafia") {
    return (
      oldSchoolRoleInfo[role] ||
      roleInfo[role] ||
      fallbackInfo
    );
  }

  return roleInfo[role] || fallbackInfo;
}
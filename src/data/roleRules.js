export const roleRules = {
Detective: {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: true,
},

Doctor: {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: true,
    noConsecutiveTarget: true,
},

Mayor: {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: false,
    votePower: 2,
},

Judge: {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: false,
    canCancelExecution: true,
},

Bodyguard: {
team: "Town",
investigationResult: "Town",
visitsTarget: true,
vestCharges: 1,
diesAfterSaving: true,
},

Spy: {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: true,
},

Vigilante: {
    team: "Town",
    investigationResult: "Mafia",
    visitsTarget: true,
    losesPowerIfKillsTown: true,
},

"Town Roleblocker": {
    team: "Town",
    investigationResult: "Town",
    visitsTarget: true,
},

Mafia: {
    team: "Mafia",
    investigationResult: "Mafia",
    visitsTarget: true,
},

Godfather: {
    team: "Godfather",
    investigationResult: "Town",
    visitsTarget: true,
},

"Mafia Roleblocker": {
    team: "Mafia",
    investigationResult: "Mafia",
    visitsTarget: true,
},
};
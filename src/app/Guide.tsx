import { useEffect, useRef, useState } from "react";
import {
  Search,
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  ChevronDown,
  Shield,
  Moon,
  Sun,
  Vote,
  KeyRound,
  Radio,
  Trophy,
  Users,
  VenetianMask,
} from "lucide-react";
import {
  descriptions,
  v8Descriptions,
  legacyDescriptions,
  modeRoles,
  team,
  type Mode,
  type Role,
} from "../../shared/model";
import { RolePoster, RoleLibraryPreview, teamObjectives } from "./RolePoster";
import { RoleDeck } from "./RoleDeck";
import { currentRuleChapters } from "./ruleChapters";
import "./playbook.css";
import { RoleGlyph } from "./RoleGlyph";
export const roleLabel = (r: Role, mode: Mode) =>
  r === "Town"
    ? mode === "classic"
      ? "Civilian"
      : "Ordinary Town"
    : r === "Mafia"
      ? mode === "classic"
        ? "Regular Mafia"
        : "Mafia"
      : r;
const classic: Partial<Record<Role, string>> = {
  Godfather:
    "Know your Mafia teammates and cast one night kill vote. In a highest-total tie, your voted target decides only if it is tied. You appear Town to Detective. No daytime bullet, hidden attacker selection, or takeover.",
  Mafia:
    "Know Godfather and the other Mafia. Each living Mafia casts one night kill vote. You cannot target Mafia teammates. Without a deciding Godfather vote, a highest tie is resolved randomly.",
  Detective:
    "Investigate one living player per night. Godfather appears Town, regular Mafia appears Mafia, and everyone else appears Town. Receive the private result if you survive, even if your target dies.",
  Doctor:
    "Protect one living player per night, including yourself. You cannot protect the same player on consecutive nights. Blocks the Mafia's night attack; missing actions do nothing.",
  Town: "You have no night power. Listen, compare stories, and vote. Eliminate every Mafia-aligned player to win with Town.",
};
const simplifiedDescriptions: Partial<Record<Role, string>> = {
  Godfather:
    "Mafia. Appears Town to Detective. Night 1: attack directly, excluding the unlabeled Killer/Hitman pair. From Night 2 choose an unlabeled attacker without seeing their role or target. Take over directly if Killer dies. Killer's death unlocks your existing secret daytime bullet; firing it does not kill you. You cannot directly target Hitman.",
  Killer:
    "Mafia. Know Godfather. No attack on Night 1. From Night 2, submit a Town target; attack if selected by Godfather, or use the fallback when Godfather is dead. Can kill Hitman. Completed voting choices remain available without secret weights.",
  Detective:
    "Town. Investigate one living player per night. Godfather appears Town; Killer and Hitman appear Mafia; other Town roles appear Town. Results are private.",
  Spy: "Town. Observe one player's submitted visit, even if the attack was not selected. There is no visit concealment. Judge and Journalist visit nobody.",
  Mayor:
    "Town. Your confirmed vote counts twice in both rounds. Your role and double weight stay hidden. There is no vote cancellation ability.",
};
const heirRulesDescriptions: Partial<Record<Role, string>> = {
  Godfather:
    "Mafia. Appears Town to Detective. Night 1: attack directly without targeting Killer. From Night 2 select Killer's submitted attack without seeing the target, or take over directly if Killer dies. One secret daytime bullet unlocks from Day 2, during discussion only. Killer does not need to die. Firing does not kill you.",
  Killer:
    "Mafia. Know Godfather. No Night 1 action. From Night 2 submit one Town target; attack if selected by Godfather, or use the fallback after Godfather dies. There is no Hitman or hidden attacker gamble.",
  Detective:
    "Town. Investigate one living player each night. Godfather appears Town; Killer and Heir appear Mafia. Heir keeps appearing Mafia after inheriting. Other Town players appear Town.",
  Heir: descriptions.Heir,
};
const scaledDescriptions: Partial<Record<Role, string>> = {
  Godfather:
    "Mafia. Know your teammates and appear Town to Detective. Join the collective night kill choice from Night 1. All living Mafia see each other's target and confirmation in real time. Highest submitted total wins, with random ties and one total kill attempt. One daytime bullet from Day 2 discussion; firing does not kill you. No attacker selection or tie-breaking privilege.",
  Killer:
    "Mafia. Know Godfather and regular Mafia teammates. From Night 1 join the collective choice for one night kill. All living Mafia see each other's draft targets and confirmations. Highest submitted total wins; highest ties are random. Godfather does not select an attacker.",
  Mafia:
    "Mafia. Know all Mafia teammates. From Night 1 join the collective choice for one night kill, with real-time teammate choices and confirmations. Highest submitted total wins; ties are random. Cannot target Mafia teammates. No extra kill, bullet or daytime power.",
  Detective:
    "Town. Investigate one living player each night. Godfather appears Town; Killer, regular Mafia and Heir appear Mafia. Heir keeps appearing Mafia after inheritance. Receive the private result if you survive.",
};
export function roleSummary(r: Role, mode: Mode, version = 8) {
  if (mode === "plus" && version >= 8)
    return v8Descriptions[r] ?? "Unavailable in v8.";
  if (mode === "plus" && version >= 7 && r === "Godfather")
    return "Mafia. Join the collective night kill choice and appear Town to Detective. From Day 2 discussion, you may fire one sacrifice shot. You die immediately even if Bodyguard blocks the shot. Doctor and Judge cannot stop it. Victory is checked after the target outcome and your death both resolve.";
  if (mode === "plus" && version >= 6 && r === "Detective")
    return "Town. Investigate one living player each night. Godfather appears Town; Mafia and Heir appear Mafia. Heir keeps appearing Mafia after inheriting. Receive the private result if you survive.";
  if (mode === "plus" && version >= 5 && scaledDescriptions[r])
    return scaledDescriptions[r]!;
  if (mode === "plus" && version >= 4 && heirRulesDescriptions[r])
    return heirRulesDescriptions[r]!;
  return mode === "classic"
    ? classic[r] || ""
    : version === 1
      ? legacyDescriptions[r as keyof typeof legacyDescriptions] || ""
      : version >= 3
        ? (simplifiedDescriptions[r] ?? descriptions[r])
        : descriptions[r];
}
const extra: Partial<Record<Role, { timing: string; facts: string[] }>> = {
  Godfather: {
    timing: "Night · conditional daytime shot",
    facts: [
      "Night 1 is your direct attack. The shuffled Killer/Hitman pair cannot be targeted; other Mafia can be hit accidentally.",
      "Morning 1 privately reveals surviving non-Killer Mafia. The original pair remains unlabeled during play.",
      "From Night 2, with Killer alive, choose an eligible attacker name without seeing their role or target. Only their submitted attack executes.",
      "Killer's death starts your direct takeover the next night and unlocks one secret bullet for a subsequent morning/discussion. Self and Hitman are ineligible; friendly fire is possible.",
      "Doctor and Judge cannot stop the daytime bullet. Applicable Bodyguard protection can. The shot is spent even if blocked and has no special immediate victory check.",
    ],
  },
  Killer: {
    timing: "Night 2 onward · completed votes",
    facts: [
      "No attack on Night 1. Later submit one Town target; attack if Godfather selects you, or use the fallback after Godfather dies. Your attack can kill Hitman.",
      "Know Mafia teammates and roles. Private Vote Intelligence records completed initial/runoff choices, including canceled votes as submitted. No Mayor weights or Fixer markers are shown.",
      "Keep earned intelligence after death, including the round eliminating you. No future rounds are delivered after death.",
    ],
  },
  Hitman: {
    timing: "Night 2 onward · one bullet",
    facts: [
      "True Town; Detective sees Mafia, Analyst sees Town. You receive no Mafia teammate information.",
      "Submit any other living target. Only Godfather selecting you executes it. Your bullet is spent even if the attack is blocked; no submitted target means no spent bullet.",
      "Only Killer's night attack or daytime voting can kill you. Godfather's direct night and daytime selectors exclude you.",
      "Death of Killer or Godfather permanently ends attacker eligibility. A spent bullet or your death removes your name from the choices.",
    ],
  },
  Accountant: {
    timing: "Every night",
    facts: [
      "Choose a living Godfather or Killer. Never self, Hitman, or Town.",
      "Spy watching that teammate learns ‘Visited nobody.’ Their actual action still executes. Spy watching you sees your concealment target.",
      "No eligible teammate means no concealment action. Know Mafia teammates and roles; remain Mafia for parity after the attackers die.",
    ],
  },
  Silencer: {
    timing: "Night · one use",
    facts: [
      "Select one living Town player for the entire following discussion. The valid submitted effect spends the use at night resolution, even if you die that night.",
      "The target still votes. Silence ends with the discussion and cannot carry to another day.",
      "The target privately receives an instruction not to speak during the discussion, including in external voice chat.",
      "Know Mafia teammates and roles. Spy can observe your targeting visit.",
    ],
  },
  Fixer: {
    timing: "Voting · one use",
    facts: [
      "Select a living voter before this round closes. Your cancellation is committed immediately and cannot be undone.",
      "The player must still vote/confirm normally, but contributes zero weight, including both Mayor units, with no notification.",
      "Current round only: runoff clears the effect without restoring the use. No public log identifies the action; Killer's record has no cancellation flag.",
    ],
  },
  Journalist: {
    timing: "Morning 1 · automatic",
    facts: [
      "Survive Night 1 to receive three shuffled names: living Godfather and two other living true Town players. You are excluded; Hitman can be included.",
      "No label identifies Godfather. Godfather appears Town to Detective, so investigating the three names cannot directly identify them.",
      "No manual activation, visit, substitute Mafia candidate, or later report. Death on Night 1 loses the report.",
    ],
  },
  Analyst: {
    timing: "Later discussion · one use",
    facts: [
      "While alive, optionally choose any prior actual daytime vote elimination. Learn true Mafia/Town alignment, never the exact role. Hitman returns Town.",
      "Night deaths, daytime shots, and Judge-canceled eliminations are ineligible.",
      "Never automatic or nightly. The earned private result stays with your seat after reconnecting.",
    ],
  },
  Bodyguard: {
    timing: "Night 1 vest · Night 2 onward protection",
    facts: [
      "One personal vest automatically absorbs an attack against you on Night 1, then is permanently destroyed.",
      "If intact, from Night 2 protect one other living player from the following daytime bullet. Targets may repeat; you cannot select yourself.",
      "No protection of others from night attacks or yourself from later-night attacks. You must survive to supply daytime protection.",
      "A blocked daytime bullet also destroys the vest. Doctor cannot restore it; without it you cannot protect others.",
    ],
  },
  Doctor: {
    timing: "Every night",
    facts: [
      "Protect a living player, including yourself. Never repeat the previous night's target. Unlimited uses while alive.",
      "Blocks regular night attacks, not Godfather's daytime bullet. Cannot restore a vest. An applicable Night 1 vest absorbs before Doctor overlap.",
    ],
  },
  Detective: {
    timing: "Every night · one investigation",
    facts: [
      "Choose one living player. Repeats and self-investigation are allowed.",
      "Godfather appears Town; Hitman, Killer, Accountant, Silencer and Fixer appear Mafia. Other Town roles appear Town.",
      "One private result if you survive, even if your target dies. No Night 1 bonus.",
    ],
  },
  Spy: {
    timing: "Every night · one watch",
    facts: [
      "Observe one living player's submitted visit, even if their attack was not selected. Repeats and self-watching are allowed.",
      "Godfather visits the direct victim on Night 1 or the chosen attacker from Night 2. Accountant visits the concealed teammate.",
      "Accountant can hide Godfather/Killer visits. Judge and Journalist visit nobody. One private result if you survive, even if the watched player dies. No bonus watch.",
    ],
  },
  Mayor: {
    timing: "Initial vote & runoff",
    facts: [
      "Your confirmed daytime vote weighs two in both rounds; result screens do not label your extra weight.",
      "Fixer cancels both units for the selected round, without notifying you. You must still confirm.",
      "Killer intelligence never labels your double weight. No night action.",
    ],
  },
  Judge: {
    timing: "Night · one activation",
    facts: [
      "Optionally activate for the following day's final vote-out. A submitted unconfirmed activation still executes at the deadline.",
      "Voting and one possible runoff continue normally. Everyone sees the normal ballot results and a public cancellation announcement: no one is eliminated by voting. Your identity stays private.",
      "Spent even if you die that night, voting ties, or nobody is eliminated. Does not stop the daytime bullet.",
    ],
  },
  Town: {
    timing: "Discussion & voting",
    facts: [
      "No night ability. Read the morning report, ask questions, and compare claims.",
      "Confirm a vote for another eligible living player in both initial voting and any runoff. You win with Town even if eliminated.",
    ],
  },
};
const briefs: Partial<Record<Role, string>> = {
  Lawyer: "Prepare one defense. Save one person from the next vote-out.",
  Interrogator: "Two people. One comparison. No team labels.",
  Informant: "Count the danger still at the table, once per game.",
  Mafia: "Keep your cover. Help your team choose one night kill.",
  Heir: "Carry on a fallen teammate’s work. Detective will always suspect you.",
  Godfather:
    "Lead the Mafia without knowing every ally. You appear Town to Detective.",
  Killer:
    "Carry out the chosen attack. Keep a private record of completed voting choices.",
  Hitman: "You belong to Town, even when Detective sees Mafia.",
  Accountant:
    "Keep a teammate's visit out of sight, without changing their action.",
  Silencer: "Take one voice out of a discussion, once per game.",
  Fixer: "Let a vote be cast, then quietly remove its weight.",
  Journalist:
    "Your first morning brings three names and one dangerous possibility.",
  Analyst:
    "Look back at one vote elimination. Learn the truth about their team.",
  Bodyguard:
    "One vest. A personal first-night safeguard and a later protective choice.",
  Doctor: "Protect one person each night. Choose carefully; you cannot repeat.",
  Detective:
    "Investigate one player each night. Some appearances are deceiving.",
  Spy: "Watch one visit each night. A submitted choice can tell its own story.",
  Mayor: "One quiet advantage: your vote counts twice.",
  Judge: "Let the vote happen. Prevent its final elimination, once.",
  Town: "No special power. Your questions, instincts, and vote matter.",
};
const simplifiedExtra: typeof extra = {
  Godfather: {
    timing: extra.Godfather!.timing,
    facts: [
      "Night 1 is your direct attack. The shuffled Killer/Hitman pair cannot be targeted. Godfather and Killer are the only Mafia-aligned roles.",
      "From Night 2, with Killer alive, choose an eligible attacker name without seeing their role or target. Only their submitted attack executes. The pair stays unlabeled.",
      "Killer's death starts your direct takeover the next night and unlocks one secret bullet for a subsequent morning/discussion. Self and Hitman are ineligible.",
      "Doctor and Judge cannot stop the daytime bullet. Applicable Bodyguard protection can. The shot is spent even if blocked and does not kill you. Victory is checked at normal night/final-vote resolution.",
    ],
  },
  Killer: {
    timing: extra.Killer!.timing,
    facts: [
      extra.Killer!.facts[0],
      "Know Godfather. Completed voting choices are visible to everyone; Mayor's weight stays hidden.",
      extra.Killer!.facts[2],
    ],
  },
  Detective: {
    timing: extra.Detective!.timing,
    facts: [
      extra.Detective!.facts[0],
      "Godfather appears Town; Hitman and Killer appear Mafia. Other Town roles appear Town.",
      extra.Detective!.facts[2],
    ],
  },
  Spy: {
    timing: extra.Spy!.timing,
    facts: [
      extra.Spy!.facts[0],
      "Godfather visits the direct victim on Night 1 or the chosen attacker from Night 2. There is no Accountant to conceal visits.",
      "Judge and Journalist visit nobody. Receive one private result if you survive, even if the watched player dies. No bonus watch.",
    ],
  },
  Mayor: {
    timing: extra.Mayor!.timing,
    facts: [
      extra.Mayor!.facts[0],
      "There is no Fixer cancellation. You must still confirm your vote in each round.",
      "Completed vote records never label your double weight. No night action.",
    ],
  },
};
const heirExtra: typeof extra = {
  Godfather: {
    timing: "Night · discussion bullet from Day 2",
    facts: [
      "Night 1: attack directly. Self and Killer are ineligible. From Night 2 select Killer to execute their submitted attack; you cannot see their target.",
      "If Killer dies, your direct night takeover starts the next night. Hitman is removed, so there is no second hidden attacker.",
      "Your one secret bullet unlocks from Day 2 during discussion only, even while Killer is alive. It is unavailable during morning, night and voting.",
      "Bodyguard can block the shot; Doctor and Judge cannot. The bullet is spent even if blocked. You survive firing. Normal night/final-vote victory checks remain.",
    ],
  },
  Killer: {
    timing: "Night 2 onward",
    facts: [
      "No action on Night 1. From Night 2 submit one living Town target. Attack if Godfather selects you, or if Godfather is dead.",
      "You know Godfather. Heir is a normal eligible Town target. Completed ballot choices remain visible without secret weights.",
    ],
  },
  Detective: {
    timing: extra.Detective!.timing,
    facts: [
      extra.Detective!.facts[0],
      "Godfather appears Town. Killer and Heir appear Mafia. Heir always appears Mafia, including after inheritance. Other Town players appear Town.",
      extra.Detective!.facts[2],
    ],
  },
  Journalist: {
    timing: extra.Journalist!.timing,
    facts: [
      "Survive Night 1 to receive three shuffled names: living Godfather and two other living true Town players. You are excluded; Heir can be included.",
      extra.Journalist!.facts[1],
      extra.Journalist!.facts[2],
    ],
  },
  Analyst: {
    timing: extra.Analyst!.timing,
    facts: [
      "While alive, optionally inspect any prior actual daytime vote elimination. Learn true Mafia/Town alignment, never the exact role. Heir returns Town even after inheriting.",
      extra.Analyst!.facts[1],
      extra.Analyst!.facts[2],
    ],
  },
  Heir: {
    timing: "First Town teammate death · automatic · once",
    facts: [
      "While alive, inherit the role of the first Town teammate killed, on any day or night. This is automatic; you cannot choose a different fallen player or inherit again.",
      "Keep your Town alignment and permanently appear Mafia to Detective. Analyst sees Town. You can be killed normally; you have no Hitman bullet or immunity.",
      "Only the remaining powers transfer. Spent uses stay spent, an intact vest transfers, and Doctor's previous target restriction carries over. No private reports, old choices or active protection are copied.",
      "Your new power starts after the death resolves. No retroactive night action or missed Morning 1 report. If Ordinary Town dies first, you gain no special power. If you die before inheriting, you gain nothing.",
      "Your inherited role and its instructions appear only on your own screen. Other players receive no public inheritance announcement.",
    ],
  },
};
const scaledExtra: typeof extra = {
  Spy: {
    timing: extra.Spy!.timing,
    facts: [
      extra.Spy!.facts[0],
      "Each Mafia member, including Godfather, visits their submitted Town target. A submitted target can be observed even if another target wins the collective choice.",
      "Judge and Journalist visit nobody. Receive one private result if you survive, even if the watched player dies.",
    ],
  },
  Godfather: {
    timing: heirExtra.Godfather!.timing,
    facts: [
      "Know every Mafia teammate and appear Town to Detective. From Night 1, join the team's collective night kill choice. Mafia teammates are ineligible targets.",
      "All living Mafia see each other's draft targets and confirmations in real time. The highest submitted total chooses one victim; highest ties are random. No Godfather tie-breaking privilege.",
      "You do not choose an attacker or take over after another role dies. Surviving Mafia continue the same collective choice, with one total night kill attempt.",
      heirExtra.Godfather!.facts[2],
      heirExtra.Godfather!.facts[3],
    ],
  },
  Killer: {
    timing: "Every night · collective kill choice",
    facts: [
      "From Night 1, choose a living Town target together with Godfather and regular Mafia. All teammates see draft targets and confirmation status in real time.",
      "Highest submitted total wins; highest ties are random. Missing choices do nothing. Godfather does not select an attacker.",
      "Only one night kill is attempted, regardless of Mafia team size. Mafia teammates cannot be targeted.",
    ],
  },
  Mafia: {
    timing: "Every night · collective kill choice",
    facts: [
      "From Night 1, choose a living Town target with all living Mafia teammates. Share draft targets and confirmation status in real time.",
      "Highest submitted total wins; highest ties are random. Godfather has no special tie-break. Missing choices do nothing.",
      "No extra kill, bullet or daytime power. One total night kill attempt. Mafia teammates are ineligible targets.",
    ],
  },
  Detective: {
    timing: extra.Detective!.timing,
    facts: [
      extra.Detective!.facts[0],
      "Godfather appears Town. Killer, regular Mafia and Heir appear Mafia. Heir always appears Mafia, even after inheriting.",
      extra.Detective!.facts[2],
    ],
  },
};
// Presentation only: keep the complete original rules, split into readable
// sentences without dropping timing, exceptions or limits.
const ruleBullets = (text: string) =>
  text.split(/(?<=[.!?])\s+(?=[A-Z])|;\s+/).filter(Boolean);
export function RoleReference({
  role,
  mode,
  version = 8,
  compact = false,
  notesOnly = false,
  analystAtNight = true,
}: {
  role: Role;
  mode: Mode;
  version?: number;
  compact?: boolean;
  notesOnly?: boolean;
  analystAtNight?: boolean;
}) {
  const baseDetail =
    mode === "plus" && version >= 2
      ? version >= 3
        ? (simplifiedExtra[role] ?? extra[role])
        : extra[role]
      : undefined;
  const heirDetail =
    mode === "plus" && version >= 4
      ? (heirExtra[role] ?? baseDetail)
      : baseDetail;
  const scaledDetail =
    mode === "plus" && version >= 5
      ? (scaledExtra[role] ?? heirDetail)
      : heirDetail;
  const renamedDetail =
    mode === "plus" && version >= 6 && scaledDetail
      ? {
          ...scaledDetail,
          facts: scaledDetail.facts.map((fact) =>
            fact
              .replace(/Killer, regular Mafia/g, "Mafia")
              .replace(
                /even while Killer is alive/g,
                "regardless of teammate deaths",
              ),
          ),
        }
      : scaledDetail;
  const previousDetail =
    mode === "plus" && version >= 7 && role === "Godfather" && renamedDetail
      ? {
          ...renamedDetail,
          timing: "Night · sacrifice shot from Day 2 discussion",
          facts: [
            ...renamedDetail.facts
              .slice(0, -1)
              .map((fact) => fact.replace("secret bullet", "daytime bullet")),
            "Firing kills you immediately, whether the target dies or Bodyguard blocks the shot. Doctor, Judge and Bodyguard cannot prevent your sacrifice. The target's applicable vest protection still works. Victory is checked only after the shot and your death resolve.",
          ],
        }
      : renamedDetail;
  const v8Details: Partial<Record<Role, { timing: string; facts: string[] }>> =
    {
      Lawyer: {
        timing: "Night · once per game",
        facts: [
          "Choose one other living player at night, or save your ability by choosing no action.",
          "Protect only that person from the following day's final voting elimination, including a runoff. Everyone still votes normally; nobody else is eliminated instead.",
          "Protection expires before the next night. You cannot protect yourself or block night attacks.",
          "The use is spent when the night resolves, even if you or your client die that night, Judge cancels the vote, or your client receives no votes.",
          "Spy can see your visit. Eligible as a Mafia cover identity; a cover grants no power.",
        ],
      },
      Interrogator: {
        timing: "Night · once per game",
        facts: [
          "Choose two different living players other than yourself, or save your ability with no action.",
          "Compare their Detective-visible teams: Godfather reads Town; Heir reads Mafia, even after inheritance.",
          "Your private result says only Same team or Different teams. No team names or roles are revealed.",
          "The use is spent on a complete pair at night resolution. Receive the result only if you survive, even if a target dies.",
          "Spy watching you learns both people you visited.",
          "Eligible as a Mafia cover identity; a cover grants no power.",
        ],
      },
      Mafia: {
        timing: "Every night · collective kill choice",
        facts: [
          ...scaledExtra.Mafia!.facts,
          "Your unique private Town cover identity grants no abilities and never overlaps an actual Town role.",
        ],
      },
      Detective: {
        timing: "Every night · one investigation",
        facts: [
          "Choose one living player; self-investigation and repeats are allowed.",
          "Godfather appears Town; Mafia and Heir appear Mafia. Heir keeps this appearance after inheritance.",
          "Receive the private result if you survive, even if the target dies.",
        ],
      },
      Spy: {
        timing: "Every night · one watch",
        facts: [
          "Watch one living player, including yourself. Learn their submitted visits if you survive, even if they die.",
          "Interrogator visits both selected players; your report names both.",
          "Each Mafia visits their own submitted target, even when another target wins the collective choice.",
          "Lawyer visits their chosen client. Informant, Judge, Journalist and passive roles visit nobody. A saved one-use ability makes no visit.",
        ],
      },
      Mayor: {
        timing: "Initial vote & runoff",
        facts: [
          "Your vote counts twice in both voting rounds.",
          "You must still confirm normally. Your extra weight and role remain private.",
          "No night action.",
        ],
      },
      Heir: {
        ...heirExtra.Heir!,
        facts: heirExtra.Heir!.facts.map((fact) =>
          fact.replace(
            "You can be killed normally; you have no Hitman bullet or immunity.",
            "Interrogator also sees you as Mafia. You can be killed normally.",
          ),
        ),
      },
      Informant: {
        timing: "Night · once per game",
        facts: [
          "Activate at night, or save your one use.",
          "If you survive, privately learn how many actual Mafia are still alive after that night's attack, including Godfather.",
          "Heir does not count as Mafia. Cover identities never change the count.",
          "No target or visit. Activation spends the use even if you die that night.",
          "Eligible as a Mafia cover identity; a cover grants no power.",
        ],
      },
      Godfather: {
        timing: "Every night",
        facts: [
          "Join your Mafia teammates in choosing one Town player for the collective night attack.",
          "You appear Town to Detective and Interrogator.",
          "All living Mafia members can see each other's night choices and confirmations.",
          "The highest number of selections determines the target. Ties are resolved randomly.",
          "Mafia teammates cannot be targeted.",
          "You receive a unique secret Town identity, but none of its abilities.",
          "There is no daytime shooting in v8.",
        ],
      },

      Bodyguard: {
        timing: "Passive · every night",
        facts: [
          "You have one personal protective vest for the entire game.",
          "Your vest automatically blocks one Mafia night attack against you.",
          "Your vest remains available until consumed, regardless of the night number.",
          "If Doctor successfully protects you, your vest is not consumed.",
          "Once consumed, your vest cannot be restored.",
          "You cannot protect other players.",
          "No target selection or confirmation is required.",
        ],
      },

      Doctor: {
        timing: "Every night",
        facts: [
          "Protect one living player, including yourself, from the Mafia night attack.",
          "You cannot protect the same player on consecutive nights.",
          "Doctor protection resolves before Bodyguard's personal vest.",
          "If your protection saves Bodyguard, their vest remains available.",
          "You cannot restore a consumed vest.",
        ],
      },

      Judge: {
        timing: "Night · once per game",
        facts: [
          "Choose whether to cancel the following day's final voting elimination.",
          "All living players still participate in voting.",
          "Voting results are displayed normally.",
          "Your ability is consumed even if nobody would have been eliminated.",
          "Your submitted activation still applies if you die that night.",
        ],
      },

      Analyst: {
        timing: "Night · once per game",
        facts: [
          "Inspect a player previously eliminated by daytime voting.",
          "If you survive, receive their actual Mafia or Town alignment privately next morning, never their exact role.",
          "A submitted inspection spends the one use at night resolution, even if you die. No eligible vote elimination means no night action. Spy sees no visit to a living player.",
          "Godfather returns Mafia.",
          "Heir returns Town even after inheriting an ability.",
          "Night deaths and canceled voting eliminations are ineligible.",
        ],
      },
    };

  const detail =
    mode === "plus" && version >= 8
      ? role === "Analyst" && !analystAtNight
        ? previousDetail
        : (v8Details[role] ?? previousDetail)
      : previousDetail;
  if (notesOnly)
    return (
      <section className="role-notes-content">
        <span className="eyebrow">
          {roleLabel(role, mode)} · {team(role)}
        </span>
        <h2>Keep in mind</h2>
        {detail && (
          <p className="notes-timing">
            <Clock3 size={16} />
            {detail.timing}
          </p>
        )}
        <ul className="role-bullets">
          {(detail
            ? detail.facts.flatMap(ruleBullets)
            : ruleBullets(roleSummary(role, mode, version))
          ).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <p className="notes-privacy">
          Private reports stay on your screen. Eliminated players cannot act or
          vote.
        </p>
      </section>
    );
  return (
    <div className={`role-reference ${compact ? "compact" : ""}`}>
      {detail ? (
        <p className="role-lead">
          {version >= 5 && role === "Godfather"
            ? "Lead from the shadows. Choose the night target together."
            : version >= 3 && role === "Killer"
              ? "Carry out the chosen attack. Keep Godfather’s identity secret."
              : mode === "plus" && version >= 8 && role === "Bodyguard"
                ? "One personal vest. One automatic night attack protection."
                : briefs[role]}
        </p>
      ) : (
        <section className="role-rule-block">
          <span className="eyebrow">YOUR ROLE AT A GLANCE</span>
          <ul className="role-bullets">
            {ruleBullets(roleSummary(role, mode, version)).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </section>
      )}
      {detail && (
        <>
          <div className="ability-timing">
            <Clock3 size={17} />
            <div>
              <small>WHEN YOU ACT</small>
              <strong>{detail.timing}</strong>
            </div>
          </div>
          <section className="ability-feature">
            <span className="eyebrow">YOUR MOVE</span>
            <ul className="role-bullets">
              {ruleBullets(detail.facts[0]).map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </section>
          <section className="role-rule-block">
            <span className="eyebrow">KEEP IN MIND</span>
            <ul className="role-bullets">
              {detail.facts
                .slice(1)
                .flatMap(ruleBullets)
                .map((text) => (
                  <li key={text}>{text}</li>
                ))}
            </ul>
          </section>
        </>
      )}
      <div className="reference-footnote">
        <Shield size={13} />
        <span>
          Your choices save until the deadline. Missing actions do nothing.
          Eliminated players cannot act or vote.
        </span>
      </div>
    </div>
  );
}
export function RoundWalkthrough() {
  const [step, setStep] = useState(0);
  const pages = [
    {
      type: "night" as const,
      name: "Night",
      title: "Make your move in secret.",
      text: "Your role decides what you can do. Choose a target, confirm, and let the town sleep. Every eligible player acts at the same time.",
      note: "Change your mind until the deadline. No choice means no action.",
    },
    {
      type: "day" as const,
      name: "Discuss",
      title: "A new day. A different story.",
      text: "Read the morning report. Compare claims, ask the awkward question, and decide who you believe. Keep your private results to yourself—or use them carefully.",
      note: "After the minimum, everyone alive can agree to vote early.",
    },
    {
      type: "vote" as const,
      name: "Vote",
      title: "Put your instincts to a vote.",
      text: "Choose another eligible player and confirm. Every living player takes part. A highest tie gets one runoff; a second tie means no elimination.",
      note: "The timer never invents or skips a missing vote.",
    },
  ];
  return (
    <section className="round-walkthrough">
      <div className="section-title">
        <div>
          <span className="eyebrow">THE GAME IN THREE MOVES</span>
          <h3>One night changes everything.</h3>
        </div>
      </div>
      <div className="flow-picker">
        {pages.map((p, i) => (
          <button
            key={p.type}
            aria-pressed={step === i}
            onClick={() => setStep(i)}
          >
            <span className="guide-phase-icon" aria-hidden="true">
              {p.type === "night" ? (
                <Moon />
              ) : p.type === "day" ? (
                <Sun />
              ) : (
                <Vote />
              )}
            </span>
            <span>
              <small>0{i + 1}</small>
              {p.name}
            </span>
          </button>
        ))}
      </div>
      <div className="phase-story-stack" aria-live="polite">
        {pages.map((page, i) => (
          <div
            key={page.type}
            className="phase-story"
            data-active={step === i}
            aria-hidden={step !== i}
          >
            <span className="eyebrow">
              0{i + 1} / {page.name.toUpperCase()}
            </span>
            <h3>{page.title}</h3>
            <p>{page.text}</p>
            <div className="story-note">{page.note}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
export function RuleSections({
  mode,
  version = 8,
  online = false,
}: {
  mode: Mode;
  version?: number;
  online?: boolean;
}) {
  const modern = mode === "plus" && version >= 2;
  const supportingMafia = mode === "plus" && version === 2;
  const sections = [
    ...(mode === "plus" && version >= 8
      ? [
          {
            title: "Hidden roles & secret identities",
            sub: "Your actual role and your cover identity",
            icon: Shield,
            points: [
              "Detective and Doctor are always assigned to actual Town players.",
              "Other actual Town roles are selected randomly when the game starts.",
              "Unique Town roles cannot be assigned to multiple actual players.",
              "Ordinary Town may be assigned to multiple actual Town players.",
              "Every Mafia member, including Godfather, receives a different secret Town identity.",
              "Secret identities never overlap with actual Town roles.",
              "Secret identities grant no abilities and do not change actual team alignment.",
              "A fake Bodyguard does not receive a protective vest.",
              "Lawyer, Interrogator and Informant can be actual Town roles or powerless Mafia covers.",
              "Secret identities remain private and persist through refresh and rejoining.",
              "The public role pool does not reveal the exact assigned Town lineup.",
            ],
          },
        ]
      : []),
    {
      title: "The rhythm of the game",
      sub: "Reveal → night → morning → discussion → vote",
      icon: Moon,
      points: [
        "The room host starts a full, valid 8–16-player room. Roles are assigned once. Reveal lasts until everyone is ready or 20 seconds have passed.",
        ...(mode === "plus" && version >= 3
          ? [
              version >= 5
                ? `Mafia team sizes: 8–9 players → 2 Mafia; 10–11 → 3; 12–13 → 4; 14–15 → 5; 16 → 6. ${version >= 6 ? "One Godfather; every other Mafia seat is Mafia. No separate Killer role." : "One Godfather, one Killer and the remaining Mafia seats are regular Mafia."} Accountant, Silencer and Fixer are unavailable.`
                : "Exactly one Godfather and one Killer at every player count. All other roles are Town. Accountant, Silencer and Fixer are not available.",
            ]
          : []),
        "Eligible players act simultaneously at night. Morning delivers outcomes and private results. Discuss, confirm votes, view results, and repeat until a team wins.",
        "One highest-total tie starts one runoff among tied candidates. A second tie eliminates nobody. Everyone's screen follows the same phase.",
      ],
    },
    {
      title: "Night actions & countdowns",
      sub: "Editable choices. One shared deadline.",
      icon: Moon,
      points: [
        "Select/confirm your action, or explicitly confirm no action. All required confirmations start a five-second final countdown, bounded by the original deadline.",
        "Editing a confirmed choice cancels the countdown and requires confirmation again. At the deadline, the last valid submitted choice executes even if unconfirmed.",
        "An absent selection does nothing. No invented targets. Refreshing/rejoining never restarts a timer.",
        "New rooms include Night Signal: a ready-to-play circuit puzzle earns one anonymous whisper each night for every living player. Save a valid role choice or no action for direct access without the puzzle; you can compose before confirming. Automatic and spent powers use the puzzle. Whisper access resets each night.",
        "Whispers use preset claims with player names. Queue, edit or withdraw during night; queued claims appear together, shuffled and unverified, when discussion begins—even if the author died that night. They grant no role powers, and never delay the night timer.",
        ...(mode === "plus" && version >= 8
          ? [
              "Lawyer, Interrogator and Informant are one-use Town powers, activated at night or saved with no action. Complete valid choices spend the use when the night resolves, even if their user dies. Interrogator and Informant receive results only if they survive.",
            ]
          : []),
      ],
    },
    {
      title: "Discussion & early voting",
      sub: "Take your time, or agree together",
      icon: Sun,
      points: [
        "The room host configures minimum/maximum discussion lengths. Early voting is unavailable before the minimum.",
        "Afterwards, all living players must agree to advance early; agreement may be withdrawn while discussion is open. The maximum ends discussion automatically.",
        ...(supportingMafia
          ? [
              "Silence lasts for the entire applicable discussion but never removes voting rights. An unlocked secret Godfather bullet can be fired during a subsequent morning/discussion.",
            ]
          : []),
        ...(mode === "plus" && version >= 4 && version < 8
          ? [
              "Godfather's one-use daytime bullet is available from Day 2 during discussion only, regardless of teammate deaths. It is unavailable in morning, night and voting. The normal vest/protection rules still apply.",
            ]
          : []),
      ],
    },
    {
      title: "Voting, runoffs & missing players",
      sub: "Every living player confirms",
      icon: Vote,
      points: [
        "Vote for another eligible living player. No self-vote, abstention, skipped vote, or random replacement. Edit until all living players confirm.",
        "The voting target timer never closes an incomplete vote. A runoff restricts candidates to the tied highest; every living player votes again. Completed rounds show each voter and target.",
        "After the timer, the room host may request emergency resolution for unconfirmed voters missing over 60 seconds. Every other living voter must be connected within 30 seconds and approve. A returning missing player cancels the request. Unavailable votes are logged, never fabricated.",
        mode === "plus"
          ? `Plus results hide weights and counts. Mayor has double weight in both rounds; Judge can cancel the final elimination.${supportingMafia ? " Fixer can secretly cancel a voter's full weight in the current round, without removing their confirmation duty." : ""}`
          : "Classic votes each count once and result screens include counts. No Mayor, Judge or Fixer powers.",
        ...(mode === "plus" && version >= 8
          ? [
              "Lawyer can protect one other player from the following day's final vote-out, including a runoff, by choosing them the previous night. Everyone still votes. If the protected client wins the final tally, nobody is eliminated instead. The one use stays spent even if no save is needed.",
            ]
          : []),
      ],
    },
    {
      title: "Winning & eliminated players",
      sub: "One team wins together",
      icon: Trophy,
      points: [
        `Town wins when all Mafia-aligned players are dead. Mafia wins when living Mafia equals or exceeds living Town.${mode === "plus" ? (version >= 4 ? " Heir is Town even when Detective sees Mafia." : " Hitman's true team is Town.") : ""}`,
        modern
          ? version >= 8
            ? "Victory is checked after night resolution and final voting. There are no forced extra rounds."
            : version >= 7
              ? "Victory is checked after night resolution, final voting, and after the entire Godfather sacrifice shot resolves. Never check between the target outcome and Godfather's death."
              : "Normal victory checks run after night and final-vote resolution. The secret daytime bullet has no special immediate check. There are no forced extra rounds."
          : "Victory follows existing attack/elimination resolution points. Classic has no daytime gun.",
        "Eliminated players can use Reveal all roles to see every assignment privately. Keep it from living players and stay muted. Every role is revealed to everyone at game over.",
      ],
    },
    {
      title: "Rejoining & protecting your seat",
      sub: "Your identity survives a refresh",
      icon: KeyRound,
      points: [
        "This browser remembers your identity. Tabs share one seat. Renaming or leaving the game screen never changes your role, life status, saved choices or deadlines.",
        "Save your private recovery credential for another device. Recovery rotates it and revokes the previous controller. A name or room code cannot reclaim a seat.",
        "Without a credential, request owner help and privately verify the request ID. Owner privileges cannot transfer to a guest. Keep credentials and role screens private.",
        "If all browsers close, the next authenticated request catches up original deadlines, stopping at mandatory voting.",
      ],
    },
    {
      title: "Playing style & privacy",
      sub: online
        ? "Online · external voice chat"
        : "In Person · your devices, your table",
      icon: Radio,
      points: [
        "Playing style is fixed at creation and never changes the rules. The app never requests microphone or camera access in either playing style.",
        "For Online games, use your preferred external call app. Mafia Night provides the game, voting and private actions.",
        `Respect private phases and do not discuss hidden information. Eliminated players must stay muted.${supportingMafia ? " Silenced players must stay muted until voting begins." : ""} Players are responsible for muting in their external call.`,
        "Hosts manage their own rooms. Only the designated owner can access the all-games dashboard and permanently delete games. Host controls do not reveal others' private roles.",
      ],
    },
  ];
  return (
    <div className="rule-sections">
      {(version >= 8 ? currentRuleChapters(mode, online) : sections).map(
        ({ title, sub, icon: Icon, points }) => (
          <details className="reference-row" key={title}>
            <summary>
              <span className="small-icon">
                <Icon size={18} />
              </span>
              <span>
                <strong>{title}</strong>
                <small>{sub}</small>
              </span>
              <ChevronDown size={16} />
            </summary>
            <ul className="rule-points">
              {points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </details>
        ),
      )}
    </div>
  );
}
export function Guide({
  mode: initialMode = "plus",
  version = 8,
  locked = false,
  online = false,
  analystAtNight = true,
}: {
  mode?: Mode;
  version?: number;
  locked?: boolean;
  online?: boolean;
  analystAtNight?: boolean;
}) {
  const [mode, setMode] = useState(initialMode),
    [tab, setTab] = useState<"essentials" | "roles">("essentials"),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All");
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sheet = view.current?.closest(".modal");
    if (sheet) sheet.scrollTo({ top: 0, behavior: "instant" });
  }, [selectedRole, tab]);
  const activeMode = locked ? initialMode : mode;
  const roles = modeRoles(activeMode, version).filter(
    (r) =>
      (filter === "All" || team(r) === filter) &&
      `${roleLabel(r, activeMode)} ${roleSummary(r, activeMode, version)}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (selectedRole)
    return (
      <div ref={view} className="guide role-detail-page">
        <button
          className="text-button back"
          onClick={() => setSelectedRole(null)}
        >
          <ArrowLeft size={16} />
          All roles
        </button>
        <RoleDeck
          key={`${activeMode}-${selectedRole}`}
          label={`${roleLabel(selectedRole, activeMode)} role reference`}
          notes={
            <RoleReference
              notesOnly
              role={selectedRole}
              analystAtNight={analystAtNight}
              mode={activeMode}
              version={version}
            />
          }
        >
          {version >= 8 || activeMode === "classic" ? (
            <RolePoster role={selectedRole} mode={activeMode} />
          ) : (
            <RoleReference
              role={selectedRole}
              analystAtNight={analystAtNight}
              mode={activeMode}
              version={version}
            />
          )}
        </RoleDeck>
      </div>
    );
  return (
    <div className="guide" ref={view}>
      <div className="playbook-heading">
        <span className="eyebrow">THE PLAYBOOK</span>
        <h2>Know the game.</h2>
      </div>
      {!locked && (
        <div className="segmented" aria-label="Guide game mode">
          {(["plus", "classic"] as Mode[]).map((m) => (
            <button
              key={m}
              aria-pressed={activeMode === m}
              onClick={() => {
                setMode(m);
                setQuery("");
                setFilter("All");
              }}
            >
              {m === "plus" ? "Mafia Plus" : "Classic Mafia"}
            </button>
          ))}
        </div>
      )}
      {locked && (
        <span className="chip">
          {activeMode === "plus" ? "Mafia Plus" : "Classic Mafia"} ·{" "}
          {version === 1 && activeMode === "plus"
            ? "Legacy match"
            : "Your table's rules"}
        </span>
      )}
      <div className="guide-tabs">
        {(["essentials", "roles"] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "essentials"
              ? "How to play"
              : `Role library · ${modeRoles(activeMode, version).length}`}
          </button>
        ))}
      </div>
      <div className="guide-content">
        {tab === "essentials" ? (
          <>
            <RoundWalkthrough />
            <section className="objective-cards">
              <div className="objective town">
                <span className="guide-team-icon town">
                  <Users aria-hidden="true" />
                </span>
                <span>THE TOWN</span>
                <h3>Find the Mafia.</h3>
                <p>{teamObjectives.Town}</p>
              </div>
              <div className="objective mafia">
                <span className="guide-team-icon mafia">
                  <VenetianMask aria-hidden="true" />
                </span>
                <span>THE MAFIA</span>
                <h3>Keep your cover.</h3>
                <p>{teamObjectives.Mafia}</p>
              </div>
            </section>
            <div className="reference-title">
              <span className="eyebrow">WHEN YOU NEED THE DETAILS</span>
              <h3>The finer points.</h3>
              <p>Tap a chapter. Keep the rest for later.</p>
            </div>
            <RuleSections mode={activeMode} version={version} online={online} />
          </>
        ) : (
          <>
            <label className="search-field">
              <Search size={17} />
              <input
                aria-label="Search roles"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a role or ability…"
                type="search"
              />
            </label>
            <div className="filter-row" aria-label="Filter role teams">
              {["All", "Town", "Mafia"].map((f) => (
                <button
                  key={f}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="role-library illustrated-library">
              {roles.map((r) => (
                <button
                  key={r}
                  className={`role-cover ${team(r).toLowerCase()}`}
                  onClick={() => setSelectedRole(r)}
                >
                  {version >= 8 || activeMode === "classic" ? (
                    <RoleLibraryPreview role={r} mode={activeMode} />
                  ) : (
                    <>
                      <RoleGlyph role={r} />
                      <h3>{roleLabel(r, activeMode)}</h3>
                    </>
                  )}
                  <span className="role-cover-cta">
                    Discover the role
                    <ArrowUpRight size={13} />
                  </span>
                </button>
              ))}
            </div>
            {roles.length === 0 && (
              <p className="empty-state">
                No roles match. Try another name or ability.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

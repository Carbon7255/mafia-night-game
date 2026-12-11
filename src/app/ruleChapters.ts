import { Shield, Moon, Sun, Vote, Trophy, KeyRound, Radio } from "lucide-react";
import type { Mode } from "../../shared/model";

export function currentRuleChapters(mode: Mode, online: boolean) {
  const plus = mode === "plus";
  return [
    {
      title: "Roles & identities",
      sub: plus
        ? "Your real role. Your private cover."
        : "Five roles. Two teams.",
      icon: Shield,
      points: plus
        ? [
            "Detective and Doctor are guaranteed. Other Town powers are assigned randomly.",
            "Special roles are unique. Ordinary Town may repeat. The public pool does not confirm which Town roles are present.",
            "Each Mafia receives a different Town cover. Covers never overlap actual Town roles and grant no powers or protection.",
            "Godfather appears Town to Detective and Interrogator. Heir appears Mafia, but belongs to Town—even after inheriting.",
            "One Godfather; all other Mafia seats are Mafia. No daytime shooting.",
            "Mafia counts: 8–9 players → 2; 10–11 → 3; 12–13 → 4; 14–15 → 5; 16 → 6.",
          ]
        : [
            "Classic uses Godfather, Mafia, Detective, Doctor and Civilian.",
            "Mafia know their teammates. Godfather appears Town to Detective.",
            "Classic has no cover identities, extra Town powers or daytime shooting.",
          ],
    },
    {
      title: "From reveal to morning",
      sub: "Private actions. Shared phases.",
      icon: Moon,
      points: [
        "The host starts when all 8–16 configured seats are filled. Roles are assigned once.",
        "Reveal your role privately. The first night begins when everyone is ready or after 20 seconds.",
        "At night, save an action or no action, then confirm. You can edit until the deadline.",
        "All eligible confirmations start a five-second final countdown. Editing cancels it and requires reconfirmation.",
        "At the deadline, your last valid submitted action executes even if unconfirmed. Missing or incomplete actions do nothing.",
        plus
          ? "Mafia choose one collective target. The highest selection total wins; ties are random."
          : "Mafia choose one collective target. Godfather breaks a highest tie when their choice is among the tied targets; otherwise, the tie is random.",
        "Morning shows the public outcome and your own private reports. Most investigative reports require you to survive.",
        ...(plus
          ? [
              "One-use night powers are spent at resolution, even if their user dies. Choosing no action saves the use.",
            ]
          : []),
      ],
    },
    {
      title: "Discussion",
      sub: "Compare claims. Decide together.",
      icon: Sun,
      points: [
        "Use the morning results to compare stories and question claims.",
        "New games have no active daytime role abilities. Analyst inspections happen at night.",
        "After the minimum discussion time, every living player must agree to advance early.",
        "The maximum discussion time advances the phase automatically.",
      ],
    },
    {
      title: "Voting & runoffs",
      sub: "Every living player votes.",
      icon: Vote,
      points: [
        "Choose another eligible living player and confirm. No self-votes or abstentions.",
        "Choices stay private until the round resolves; then everyone sees who voted for whom.",
        "A highest tie starts one runoff among the tied players. Everyone alive votes again. A second tie eliminates nobody.",
        "The voting timer never skips a missing vote or invents a choice.",
        plus
          ? "Mayor counts twice in both rounds. Weights and totals stay hidden."
          : "Every vote counts once. Classic results show totals.",
        ...(plus
          ? [
              "Judge cancels the final elimination; voting still happens.",
              "Lawyer protects only the chosen client from that day's final vote-out, including a runoff. No replacement is eliminated.",
            ]
          : []),
        "After the timer, the host may request resolution for unconfirmed voters disconnected over 60 seconds. Every other living voter must be connected within 30 seconds and approve.",
        "A missing player's return cancels that request. Unavailable votes are recorded, never fabricated.",
      ],
    },
    {
      title: "Night Signal",
      sub: "One anonymous whisper each night.",
      icon: Radio,
      points: [
        "Without an available role action, solve the optional circuit to earn a whisper.",
        "With an available action, save a valid choice or no action to unlock the whisper directly. You may write before confirming.",
        "Automatic or spent powers use the ready-to-play puzzle. Access resets each night for living players.",
        "Use preset claims and player names. Queue, edit or withdraw during the night; no custom text.",
        "Queued claims appear together at discussion, shuffled and anonymous—even if their author died that night.",
        "Claims are unverified: they may be true, mistaken or lies. No extra powers, votes or protection are awarded.",
        "The puzzle never extends the timer. Eliminated players cannot submit new whispers.",
      ],
    },
    {
      title: "Winning & elimination",
      sub: "Your team wins together.",
      icon: Trophy,
      points: [
        "Town wins when every Mafia member is dead.",
        "Mafia wins when living Mafia equal or outnumber living Town.",
        "Victory is checked after night resolution and final voting. No forced extra rounds.",
        "Eliminated players cannot act or vote. Their optional view of all roles stays private from living players.",
        "At game over, every role is revealed to everyone.",
      ],
    },
    {
      title: "Rejoining & privacy",
      sub: online
        ? "Online · use your own call app"
        : "In Person · your devices, your table",
      icon: KeyRound,
      points: [
        "Refresh or rejoin to restore your seat, phase, powers, saved choices and original deadlines.",
        "This browser remembers your identity; its tabs share one seat. Changing your name never changes your role.",
        "Save your recovery credential for another device. Recovering replaces the previous controller and rotates the credential.",
        "Without it, request host assistance and verify your request ID privately. A name or room code cannot reclaim a seat.",
        "Playing style stays fixed. Neither style requests microphone or camera access; Online uses your preferred external call app.",
        "Keep role cards, reports and credentials private. Stay silent in private phases and after elimination.",
        "Hosts manage their own rooms. Global owner access never transfers through seat recovery.",
        "If all browsers close, the next authenticated request catches up elapsed phases and stops at mandatory voting.",
      ],
    },
  ];
}

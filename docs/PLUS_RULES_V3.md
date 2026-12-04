> Historical rules for saved matches only. New games use [v8](PLUS_RULES_V8.md).

# Mafia Plus v3 — simplify the Mafia team

Saved v3 rooms retain these rules. New rooms use [v4](PLUS_RULES_V4.md), replacing
Hitman with Heir and changing the daytime bullet unlock to Day 2 discussion.

This change applies only to newly created rooms. Existing rooms keep their
stored v2 or unversioned rules, roles, actions, timers and recovery state.
Classic Mafia is unchanged.

## Approved change

- Godfather and Killer are the only Mafia-aligned roles available in Plus.
- Exactly one Godfather and one Killer at every supported size (8–16), including
  custom lineups. Accountant, Silencer and Fixer cannot be configured or assigned.
- The removed roles' recommended seats become Ordinary Town. Other Town roles
  keep the same availability by player count.
- Names remain Godfather and Killer for this step. Killer has not been renamed.

## Rules intentionally retained

All other v2 rules in [PLUS_RULES_V2.md](PLUS_RULES_V2.md) continue to apply,
except for references to the three removed roles and their effects.

Night 1 is still a direct Godfather attack excluding the shuffled, unlabeled
Killer/Hitman pair. From Night 2 Godfather chooses an unlabeled attacker without
seeing their role or target. Killer knows Godfather and attacks if selected,
or supplies the existing fallback after Godfather dies. Killer's death ends
Hitman's eligibility and starts Godfather's direct takeover the next night.

Godfather's daytime bullet is retained with its existing unlock, targeting,
protection and victory-check behavior. Firing does **not** kill Godfather.
Bodyguard's vest and daytime protection are unchanged. The proposed sacrifice
shot and further balance changes have not been implemented.

Judge, Mayor, Doctor, Detective, Spy, Journalist, Analyst, Hitman, Bodyguard and
Ordinary Town keep their powers. With no Accountant, visits are not concealed;
with no Silencer, there is no discussion-silence effect; with no Fixer, votes
are not canceled. Godfather has no extra Mafia teammates to reveal on Morning 1.

Voting visibility, spectator reveals, inline personal morning reports, timers,
host/owner permissions and reconnection stay unchanged. The full legacy role
registry remains in source solely to support saved matches; new-room role
selection and server validation use the v3 allowlist.

## Recommended lineup

Every size starts with Godfather, Killer, Hitman, Detective, Doctor, Spy, Mayor
and Journalist. Add Judge from 9, Bodyguard from 12, and Analyst at 11 or 13–16.
Fill the remaining seats with Ordinary Town.

| Players | Godfather | Killer | Ordinary Town |
| --- | --- | --- | --- |
| 8 | 1 | 1 | 0 |
| 9 | 1 | 1 | 0 |
| 10 | 1 | 1 | 1 |
| 11 | 1 | 1 | 1 |
| 12 | 1 | 1 | 2 |
| 13 | 1 | 1 | 2 |
| 14 | 1 | 1 | 3 |
| 15 | 1 | 1 | 4 |
| 16 | 1 | 1 | 5 |

Build verification is performed separately; automated tests are not run at the
user's request. Regression cases cover the new allowlist/lineups and retained
bullet/vest behavior. Existing v2 regression fixtures explicitly pin v2.

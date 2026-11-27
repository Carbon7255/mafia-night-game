# Roles

V7 Godfather has a sacrifice shot: from Day 2 discussion, fire once and die
immediately whether the target dies or Bodyguard blocks. Protection does not
save Godfather from the cost. Victory follows the full combined resolution.
This supersedes earlier non-sacrifice descriptions for new rooms only.

Current new v6 rooms have **Godfather and Mafia** as their only Mafia-aligned
role types. Killer was renamed Mafia and is not a separate seat or selectable
role. The total Mafia counts and collective night mechanics are unchanged.
Historical descriptions below apply only to saved versions. See PLUS_RULES_V6.md.

New v5 rooms add regular Mafia to the scaled team sizes in [v5](PLUS_RULES_V5.md).
Godfather, Killer and regular Mafia all join the collective night choice from
Night 1. Living Mafia share draft targets and confirmations; Godfather neither
selects an attacker nor breaks ties. One night kill attempt regardless of team
size. Detective sees regular Mafia as Mafia. Heir/Day 2 bullet rules remain.

New v4 rooms replace Hitman with **Heir** (Town, always Mafia to Detective).
While alive, Heir inherits the first killed Town teammate's remaining powers,
on any day/night, without their private reports. Godfather's daytime shot now
unlocks Day 2 discussion, independently of Killer's death. Saved versions retain
their roles and timing. See [v4](PLUS_RULES_V4.md) for exact inheritance rules.

New Plus rooms use the [v3 allowlist](PLUS_RULES_V3.md): Godfather and Killer
are the only Mafia-aligned roles; Accountant, Silencer and Fixer are unavailable.
Their definitions below remain for saved v2/legacy matches. Other powers and
Classic are unchanged. Completed voter/target choices are now public to all.

The authoritative role registry, descriptions, recommended lineups and alignment/investigation functions are in `shared/model.ts`; role powers and validation are in `shared/engine.ts`. Classic collective killing is isolated in `shared/classic.ts`. Mode-specific descriptions appear in the rules UI.

| Role | True team | Detective appearance | New Plus ability |
| --- | --- | --- | --- |
| Godfather | Mafia | Town | Direct Night 1; later unlabeled named attacker choice; one secret daytime bullet unlocked by Killer death |
| Killer | Mafia | Mafia | Selected night attack/fallback; exclusive earned voter/target history, without weights |
| Accountant | Mafia | Mafia | Conceal living Godfather/Killer visit |
| Silencer | Mafia | Mafia | One night target silenced for the next entire discussion; voting unaffected |
| Fixer | Mafia | Mafia | One secret vote cancellation during Voting, current round only |
| Hitman | Town | Mafia | One selected attack from Night 2; only Killer's night attack or voting can kill Hitman |
| Detective | Town | Town | One private apparent-team investigation per night |
| Doctor | Town | Town | Night protection including self, no consecutive repeat; never repairs a vest |
| Spy | Town | Town | One submitted-visit watch per night, subject to concealment |
| Mayor | Town | Town | Hidden double vote in both rounds |
| Journalist | Town | Town | Automatic Morning 1 report: Godfather + two other living Town, shuffled/unlabeled |
| Judge | Town | Town | One night activation cancels following final vote-out, spent even without elimination |
| Bodyguard | Town | Town | One Night 1 personal vest; if intact, from Night 2 protect another from the following daytime bullet |
| Analyst | Town | Town | One optional later-discussion inspection of a prior vote elimination; actual team only |
| Ordinary Town (internal Town) | Town | Town | No night power |

Analyst sees Hitman as Town and every other inspected player by their actual
team, never exact role. All Mafia except Godfather know Mafia teammates and roles.
Godfather receives only surviving non-Killer Mafia after Night 1; the pair remains
unlabeled during play. Game over reveals all roles as explicitly approved.

Classic exposes Godfather, Regular Mafia (`Mafia`), Detective, Doctor and Civilian
(`Town`) only. It has the existing collective night voting and tie break, no new
Plus powers or knowledge. Unversioned Plus games keep their legacy role metadata
and rules. See GAME_RULES.md and PLUS_RULES_V2.md for the complete approved rules.

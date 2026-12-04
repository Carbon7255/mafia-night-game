> Historical rules for saved matches only. New games use [v8](PLUS_RULES_V8.md).

# Mafia Plus v4 — Heir and Day 2 bullet

Saved v4 rooms retain these rules. New rooms use [v5](PLUS_RULES_V5.md), which
scales Mafia teams and replaces Godfather's selector with a collective night kill.

New rooms use v4. Saved v3, v2 and unversioned rooms keep their original rules.
Classic is unchanged. The simplified team remains one Godfather and one Killer;
Accountant, Silencer and Fixer remain unavailable.

## Godfather

The one-use daytime bullet unlocks from Day 2, during discussion only. Killer
does not need to die. Morning, night and voting cannot accept a shot. A living
Godfather can keep the bullet for a later discussion, but a spent use never
returns. Bodyguard can block it; Doctor and Judge cannot. The bullet is spent
even when blocked. Firing does not kill Godfather; the proposed sacrifice rule
is not implemented. Existing normal night/final-vote victory checks remain.

With Hitman removed, Killer is the only night attacker option. Night 1 remains
a direct Godfather attack excluding self/Killer. From Night 2 Godfather selects
Killer's submitted attack without seeing its target. Godfather takes over
directly from the next night after Killer dies; Killer supplies the fallback
when Godfather dies. Daytime and night attack counts remain unchanged.

## Heir replaces Hitman

- True team: Town. Detective always sees Mafia, even after inheritance. Analyst
  sees Town. Heir has no Hitman attack, bullet, or special immunity.
- If alive, automatically inherit from the first **other Town player actually
  killed**, on any night or day. Night kills, shots and vote eliminations count.
  Mafia deaths and Judge-canceled eliminations do not. There is no Day 1 limit.
- No target selection and no second inheritance. If Ordinary Town dies first,
  Heir remains a normal Town player with no special power. A dead Heir cannot
  inherit later. There is no retroactive inheritance from a later victim.
- Copy the fallen role's remaining powers: spent uses stay spent; remaining
  vests transfer; Doctor's previous-protection restriction transfers. Do not
  copy private reports, knowledge, old actions or ongoing Bodyguard protection.
- Inheritance starts after the death's resolution. A night inheritance does
  not grant a retroactive action/report that night. Journalist's automatic
  Morning 1 report is not replayed if inherited after that timing window.
- Notify only Heir via their own private report and inline inheritance card.
  Show their inherited ability instructions and remaining resources. No public
  inheritance announcement or living-player team partition is added.
- Recovery keeps the same seat, Heir identity, inherited role and remaining
  resources. Spectator/game-over identity reveals continue to label them Heir.

Recommended lineups replace the single Hitman seat with one Heir at every
supported size. Custom v4 lineups allow at most one Heir and reject Hitman.
Other Town powers, phase timers, voting and recovery remain unchanged.

The production build is checked separately. Regression cases for inheritance,
privacy, resources and shot timing are included but automated tests are not run
at the user's request.

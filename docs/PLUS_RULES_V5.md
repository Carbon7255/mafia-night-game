> Historical rules for saved matches only. New games use [v8](PLUS_RULES_V8.md).

# Mafia Plus v5 — scaled teams and collective night choice

Saved v5 rooms retain this schema. New rooms use [v6](PLUS_RULES_V6.md), which
corrects the separate Killer seat to Mafia without changing team totals.

Applies to new rooms. Saved v4/v3/v2/unversioned rooms retain their roles,
night mechanics, deadlines and recovery state. Classic remains unchanged.

## Approved team sizes

Mafia totals include one Godfather, one Killer and the indicated regular Mafia.
Other Town powers and their availability by player count remain unchanged;
Ordinary Town fills any remaining seats. Custom lineups enforce these totals.

| Players | Mafia total | Town total | Godfather | Killer | Regular Mafia |
| --- | --- | --- | --- | --- | --- |
| 8 | 2 | 6 | 1 | 1 | 0 |
| 9 | 2 | 7 | 1 | 1 | 0 |
| 10 | 3 | 7 | 1 | 1 | 1 |
| 11 | 3 | 8 | 1 | 1 | 1 |
| 12 | 4 | 8 | 1 | 1 | 2 |
| 13 | 4 | 9 | 1 | 1 | 2 |
| 14 | 5 | 9 | 1 | 1 | 3 |
| 15 | 5 | 10 | 1 | 1 | 3 |
| 16 | 6 | 10 | 1 | 1 | 4 |

The final user corrections are **14 = 5M/9T** and **16 = 6M/10T**.
Accountant, Silencer, Fixer and Hitman remain unavailable. Heir remains Town.

## Collective night kill — no Godfather selection

- All living Mafia, including Godfather, Killer and regular Mafia, participate
  from **Night 1**. They know their teammates and roles.
- Each submits a Town target or no action. Teammates see draft targets and
  confirmation status in real time. Town and dead Mafia receive no live choices.
- Godfather does not choose an attacker, override the team, or break ties.
  There is no hidden attacker pair or direct-takeover system in new v5 games.
- The highest submitted target total determines **one** night kill attempt.
  Highest ties are resolved randomly. Missing choices do nothing. Existing
  editable action/confirmation/deadline rules remain unchanged.
- Mafia cannot target Mafia teammates at night. Doctor/vest protection still
  applies to the chosen victim. Multiple Mafia never create multiple night kills.
- The same collective mechanism continues after Godfather or Killer dies.
- Spy sees the watched player's submitted target, even if another target wins.

Godfather still appears Town to Detective and keeps the v4 one-use daytime
bullet from Day 2 discussion. Heir keeps v4 inheritance and always appears Mafia
to Detective. Regular Mafia appears Mafia to Detective and has no extra bullet
or daytime power. All remaining [v4 rules](PLUS_RULES_V4.md), public ballot
results, private morning updates, owner/host controls and recovery stay intact.
There is still no sacrifice-shot rule.

The production build is verified separately. Automated tests are not executed
per user preference; regression cases cover team totals, collective Night 1
choices, team-only draft visibility, one casualty and random ties without
Godfather priority.

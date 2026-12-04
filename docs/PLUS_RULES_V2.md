> Historical rules for saved matches only. New games use [v8](PLUS_RULES_V8.md).

# Current visibility update

Saved v2 rooms retain these rules. New rooms use [PLUS_RULES_V3.md](PLUS_RULES_V3.md),
which removes Accountant, Silencer and Fixer while retaining the other powers.

Completed voting rounds publish each voter and chosen target once. Plus never
publishes weights, counts or secret Fixer cancellation markers; Classic includes vote counts.
Ongoing ballots stay private. Eliminated players can toggle all roles from their
own private view; living players never receive those assignments. Mafia lists
group only already-known allies. Living Plus Godfather sees the two unlabeled
options above Other players. Classic living Mafia privately share draft choices
and confirmation state in real time. The role mechanics described below remain
unchanged; earlier voting-visibility restrictions are superseded by this update.

# MAFIA NIGHT — IMPLEMENT APPROVED MAFIA PLUS CHANGES

You are working inside my **existing Mafia Night application**.

**IMPORTANT: This is an update to an existing game, NOT a request to build a new game.**

Inspect the current repository, existing roles, game phases, Firestore structure, Cloud Functions, UI components, and documentation before making changes.

Your objective is to implement the approved Mafia Plus rule changes below while preserving all existing functionality that does not conflict with these changes.

## 1. Development requirements

1. Do not recreate the project, replace its architecture, or rewrite working components unnecessarily.
2. Preserve Classic Mafia and its existing independent rules.
3. Reuse existing role assignment, room creation, voting, timer, reconnection, and game-state systems.
4. Implement game-critical changes in authoritative server-side logic.
5. Update role descriptions, player interfaces, game rules, and automated tests.
6. Maintain existing UI styling and responsive layouts.
7. Ensure no secret information leaks through Firestore documents, client payloads, logs, or role interfaces.
8. If a rule is ambiguous, inspect the existing implementation and identify the conflict before changing behavior.
9. Implement changes incrementally and run tests after each major change.

Before editing, provide a brief implementation plan identifying which existing files and systems require modification.

---

# 2. Updated Mafia Plus recommended lineups

Replace the existing recommended Mafia Plus lineups with these exact configurations.

| Players | Mafia | Town |
|---|---|---|
| 8 | Godfather, Killer | Hitman, Detective, Doctor, Spy, Mayor, Journalist |
| 9 | Godfather, Killer | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge |
| 10 | Godfather, Killer, Accountant | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge |
| 11 | Godfather, Killer, Accountant | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, Analyst |
| 12 | Godfather, Killer, Accountant, Silencer | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, Bodyguard |
| 13 | Godfather, Killer, Accountant, Silencer | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, Bodyguard, Analyst |
| 14 | Same four Mafia | Same nine Town + one Ordinary Town |
| 15 | Godfather, Killer, Accountant, Silencer, Fixer | Same nine Town + one Ordinary Town |
| 16 | Same five Mafia | Same nine Town + two Ordinary Town |

There must be **exactly one Killer** in each recommended Mafia Plus game.

If the existing application uses Regular Mafia for this Mafia Plus role, migrate the role identifier safely and consistently.

Do not automatically rename or change Classic Mafia's regular Mafia role.

Validate that each recommended lineup contains exactly the configured number of players.

---

# 3. Godfather — hidden team knowledge

This is a critical gameplay change.

All Mafia members **except the Godfather** know their Mafia teammates and their roles.

The Godfather has deliberately incomplete information.

### Night 1

The Godfather sees two shuffled player names at the top of the attack screen:

- Killer
- Hitman

The Godfather must not know which name belongs to which role.

Both names are unavailable as direct Night 1 kill targets.

The Godfather personally chooses a victim from the remaining eligible living players.

The Godfather initially does not know the identities of the Accountant, Silencer, or Fixer.

Therefore, the Godfather can accidentally kill another Mafia teammate on Night 1.

Do not make Night 1 an attacker-selection phase. It is a **direct Godfather kill**.

### Morning 1 teammate reveal

After Night 1 resolves, privately reveal to the Godfather all surviving Mafia teammates **other than the Killer**.

Display their names and Mafia roles.

For example, in a 12-player game, the Godfather learns the surviving Accountant and Silencer identities.

The Killer must remain hidden among the original Killer/Hitman pair.

Never identify which of those two names is the Killer, including through teammate lists, role badges, history, action logs, or notifications.

The other Mafia members already know their teammates and do not need a Morning 1 reveal.

Do not reveal dead Mafia teammates as surviving teammates.

---

# 4. Godfather — attacker selection from Night 2

While the Killer is alive, the Godfather chooses between the eligible hidden attacker names:

- Killer
- Hitman

The two names must remain unlabeled.

The Killer independently selects a target each night.

The Hitman independently selects a target while their one bullet remains available.

When the Godfather chooses the Killer, execute the Killer's submitted attack.

When the Godfather chooses the Hitman, execute the Hitman's submitted attack.

The Hitman's bullet is consumed if their attack executes, even when the target survives because of Doctor protection.

Once the Hitman's bullet is spent, the Hitman must no longer appear as an available attacker.

If the Hitman dies, remove them from attacker selection.

If the Killer dies, the Godfather takes over direct nighttime attacks.

The Godfather must not be able to target the Hitman through direct nighttime attacks.

Preserve the existing approved Mafia fallback behavior if the Godfather dies while the Killer remains alive.

---

# 5. Godfather — conditional daytime bullet

The Godfather receives **one secret daytime bullet only when the Killer dies**.

Rules:

- Unlock immediately when the Killer dies.
- May only be fired during a subsequent Morning/Day Discussion phase.
- Cannot be fired during the night.
- One use per game.
- Godfather identity remains hidden.
- Can target any eligible living player except the Godfather or Hitman.
- Can accidentally kill another Mafia member.
- Doctor cannot protect against this bullet.
- Applicable Bodyguard protection can block it.
- Bullet is consumed even if blocked.

Do not add an immediate special victory check specifically when this bullet is fired.

Use the existing approved normal phase-resolution victory checks.

---

# 6. Hitman changes

Hitman is **Town-aligned**.

The Detective sees Hitman as Mafia.

The Analyst sees Hitman as Town.

Hitman has one bullet per game.

The Hitman can choose any other living player as a target, including Mafia members.

The attack executes only when selected by the Godfather.

The Hitman can be killed only by:

1. Killer's nighttime attack.
2. Daytime voting.

The Hitman cannot be directly killed by the Godfather's nighttime attack or daytime bullet.

Exclude the Hitman from those Godfather target selectors rather than allowing an attack that is silently wasted.

If the Killer dies or the Godfather dies, the Hitman loses their attacker eligibility under the existing takeover/fallback rules.

---

# 7. Killer — exclusive Vote Intelligence

There is exactly one Killer.

The Killer has a private Vote Intelligence ability.

After each completed voting round, including runoff rounds, show the Killer:

- Which players voted.
- Who each player voted for.
- Historical voting records from completed rounds.

Do not reveal Mayor double-vote weighting.

No other role should automatically receive this complete vote breakdown.

Preserve the Killer's existing nighttime targeting behavior.

---

# 8. Accountant

The Accountant is Mafia-aligned.

Every night, the Accountant may conceal the visit of one eligible living Mafia teammate:

- Godfather
- Killer

The Accountant cannot conceal themselves, the Hitman, or Town players.

When the Spy watches the concealed teammate, the Spy receives the result:

**"Visited nobody."**

If the Spy watches the Accountant, the Spy sees the Accountant's concealment target.

If there are no eligible concealment targets, the Accountant has no valid concealment action.

The Accountant's concealment affects Spy information, not the actual execution of the concealed player's action.

---

# 9. Silencer

The Silencer is Mafia-aligned.

The Silencer may silence one Town player **once per game**.

The effect lasts for the entire applicable Day Discussion phase.

The silenced player cannot speak through the game's communication system during that discussion.

The silenced player can still vote.

Do not shorten the silence duration or allow it to carry into unrelated phases.

Preserve existing timing and eligibility behavior where not explicitly changed.

---

# 10. Fixer

The Fixer is Mafia-aligned.

Available in recommended 15–16-player games.

The Fixer can secretly cancel one player's vote **once per game**.

This action must be selected **during the Voting phase**, not during Night.

The affected player votes normally and receives no notification that their vote was canceled.

The canceled vote contributes zero voting weight.

If the Fixer targets the Mayor, both units of the Mayor's double vote are canceled.

Do not publicly reveal that the Fixer acted.

Preserve existing runoff handling unless it conflicts with the approved one-use restriction. Flag any unresolved runoff interpretation before changing it.

---

# 11. Journalist — automatic Morning 1 report

Remove the Journalist's manual once-per-game activation.

The Journalist automatically receives a private report on **Morning 1**, provided they survive Night 1.

The report contains exactly three shuffled, unlabeled names:

1. The Godfather.
2. One randomly selected living Town player.
3. Another randomly selected living Town player.

Exclude the Journalist from the two Town selections.

All three candidates must be alive when the report is delivered.

Under the approved Night 1 rules, the Godfather is guaranteed to be alive on Morning 1.

Therefore, the Mafia candidate is always the Godfather. Do not introduce unnecessary fallback logic that substitutes another Mafia member.

The report must not indicate which name is the Godfather.

The report is private to the Journalist.

The Journalist receives no further reports during the game.

Important: The Godfather appears Town to the Detective, so investigating the three Journalist candidates cannot directly identify which one is the Godfather.

---

# 12. Detective and Spy — no bonus investigations

Do not add extra investigations or watches.

**Detective:**

- Exactly one investigation each night.
- Godfather appears Town.
- Hitman appears Mafia.
- Other roles return their normal apparent alignment.
- Results are private.
- Results are delivered if Detective survives the night.

**Spy:**

- Exactly one watch each night.
- Learns who the watched player visited.
- Subject to Accountant concealment.
- Godfather choosing an attacker counts as visiting the selected attacker.
- Journalist and Judge do not make visits.
- Results are private.
- Results are delivered if Spy survives the night.

If previous experimental code added a Night 1 bonus investigation, remove that bonus in Mafia Plus.

---

# 13. Analyst

Analyst is Town-aligned.

The Analyst has one optional inspection per game.

The Analyst chooses whether and when to inspect a player who was eliminated through daytime voting.

The inspection reveals the player's **actual team alignment**, Mafia or Town.

It does not reveal the exact role.

The Hitman must return Town.

Night-killed players are not eligible.

The ability is not automatic.

Do not implement the Analyst as a nightly Detective or as an automatic Coroner report.

Preserve already approved eligibility and timing rules where present. If the inspection window is not defined in the existing implementation, flag it for confirmation.

---

# 14. Doctor, Bodyguard, Mayor, and Judge

Ensure these existing abilities remain consistent with the approved rules.

**Doctor**

- Protects one living player per night, including self.
- Cannot protect the same player on consecutive nights.
- Protects against regular nighttime attacks.
- Does not block Godfather's daytime bullet.
- Cannot restore Bodyguard's vest.

**Bodyguard**

- Has a personal vest on Night 1.
- If actually attacked on Night 1, the vest absorbs the attack.
- Vest is permanently destroyed.
- A Bodyguard who loses the vest cannot protect others.
- If the vest remains intact, starting Night 2, Bodyguard may select one other living player to protect from the Godfather's following daytime bullet.
- Bodyguard does not protect other players from normal nighttime attacks.

**Mayor**

- Hidden role.
- Vote counts double during initial votes and runoffs.
- Double weight is not publicly revealed through Vote Intelligence.

**Judge**

- Once per game, may choose at night to cancel the following day's vote-out.
- Voting still takes place.
- Intended elimination is determined before cancellation.
- If canceled, no player is eliminated by that vote. Normal voter-to-target results remain visible without Plus vote counts or weights.
- Everyone receives a public announcement that the Judge canceled the vote and nobody is eliminated by voting, including when the final vote is tied. The Judge’s identity remains private.
- Ability is spent even if there is a tie or no elimination.
- No random selection if Judge does not act.
- Judge's ability does not cancel the Godfather's daytime bullet.

---

# 15. Night action and phase behavior

Preserve the approved simultaneous-night system.

- Eligible players act simultaneously.
- Players can select, confirm, and change actions before the deadline.
- All required confirmations trigger a five-second early-advance countdown.
- If someone changes an action, cancel the early-advance countdown as appropriate.
- At the deadline, lock submitted actions.
- If a player never submitted an action, treat it as no action.
- Do not assign random targets automatically.
- If a player selected a target but did not press Confirm, preserve the last valid selection according to the existing approved behavior.

For Day Discussion, preserve the configured minimum duration, unanimous skip behavior, and maximum duration.

For Voting:

- Every living player must vote.
- No abstain or automatic random vote.
- Players may change their vote before voting closes.
- Voting closes when all required living players confirm.
- Missing votes must not be fabricated.
- Preserve the approved disconnect/reconnect emergency voting procedure.

For ties:

- Run one runoff among tied highest candidates.
- All living players vote again.
- Mayor's vote counts double.
- If runoff ties again, no elimination occurs.

Dead players cannot perform living-player actions or vote.

---

# 16. Victory conditions and balance requirements

Keep normal victory conditions:

**Town wins:** All Mafia members are dead.

**Mafia wins:** Living Mafia count is greater than or equal to living Town count.

Do not introduce artificial minimum game lengths or forced extra rounds.

The approved recommended lineups are designed so neither team can win by the end of Voting 1 under normal rules.

A victory at Voting 2 is valid and desirable if earned through strategy.

Ensure victory checks occur at the correct approved phase-resolution points.

Do not introduce a new immediate victory check specifically for the Godfather's daytime bullet.

Important design principle:

**Losing one important role must not automatically end the game or disable a team's fundamental ability to continue playing.**

Preserve accumulated information and history where authorized.

Do not introduce new public vote-history disclosures that would undermine the Killer's exclusive Vote Intelligence.

---

# 17. Classic Mafia must remain separate

Do not apply Mafia Plus abilities to Classic Mafia.

Classic Mafia must retain its independent mechanics, including:

- Godfather
- Regular Mafia
- Detective
- Doctor
- Civilian

Classic Godfather does not receive the Mafia Plus daytime bullet, hidden Killer/Hitman attacker choice, or Mafia Plus teammate-reveal behavior.

Preserve Classic Mafia's existing collective Mafia night-vote mechanics and Godfather tie-breaking rules.

Use mode-specific role definitions and resolution logic wherever necessary.

---

# 18. Security and reconnection

All hidden information must be protected on the backend.

Players must not be able to read private role information by inspecting Firestore, network requests, or client state.

Implement or preserve role-specific private data delivery.

Ensure:

- The Godfather cannot read the Killer's identity through another Mafia teammate's data.
- The Hitman cannot read Mafia teammate information.
- The Journalist's report is visible only to the Journalist.
- The Killer's Vote Intelligence is visible only to the Killer.
- Detective, Spy, and Analyst results remain private.
- Secret Fixer cancellations do not appear in public results.
- Reconnecting players regain only information they are authorized to see.
- Refreshing or reconnecting cannot duplicate actions, bullets, investigations, reports, or deaths.

Do not change existing room codes, player recovery, host permissions, or authentication behavior unless required to fix a conflict.

---

# 19. Required automated tests

Add or update tests for:

1. Exact recommended lineups at every player count from 8 through 16.
2. Exactly one Killer per Mafia Plus game.
3. Godfather Night 1 eligible targets and possible friendly fire.
4. Killer/Hitman names remaining indistinguishable to Godfather.
5. Morning 1 reveal of surviving non-Killer Mafia teammates.
6. Journalist's automatic three-name report and survival condition.
7. Detective's Godfather/Hitman deception results.
8. Spy concealment through Accountant.
9. Hitman's one-bullet consumption and protection.
10. Hitman's immunity to Godfather direct attacks.
11. Godfather takeover when Killer dies.
12. Godfather's conditional daytime bullet.
13. Bodyguard vest and daytime protection.
14. Doctor's consecutive-night restriction.
15. Judge cancellation and Mayor double voting.
16. Fixer's hidden vote cancellation.
17. Analyst's actual-alignment inspection.
18. Silencer's full-discussion effect.
19. Runoff and no-elimination ties.
20. Victory conditions and normal phase resolution.
21. No recommended lineup winning by Voting 1 under valid first-round action sequences.
22. Reconnection and duplicate-action prevention.
23. Role-based Firestore privacy.
24. Classic Mafia regression tests.

Use deterministic seeded randomness in tests wherever practical.

Test both normal outcomes and edge cases where important roles die early.

---

# 20. Implementation workflow

Work in phases:

**Phase 1 — Audit**

Inspect the existing project and list the exact changes required. Identify current behavior that already matches the specification.

**Phase 2 — Game configuration**

Update role identifiers, recommended lineups, and role metadata.

**Phase 3 — Core mechanics**

Implement Godfather, Killer, Hitman, teammate knowledge, Journalist, and attacker selection.

**Phase 4 — Supporting abilities**

Implement or update Accountant, Silencer, Fixer, Analyst, Doctor, Bodyguard, Mayor, Judge, Detective, and Spy.

**Phase 5 — UI and privacy**

Update role screens, action selectors, private reports, results, role descriptions, and authorized visibility.

**Phase 6 — Testing**

Run automated tests, Firebase emulator tests, and multiplayer scenario tests.

**Phase 7 — Documentation**

Update the project's existing rule and development documentation.

At the end of each phase, report:

- Files changed.
- Rules implemented.
- Tests passed or failed.
- Outstanding issues.
- Any decisions requiring my approval.

Do not mark a phase complete if important tests fail.

## Final instruction

**Modify my existing Mafia Night application to match these approved Mafia Plus rules. Do not rebuild the game. Do not change unrelated working functionality. Do not add new roles, bonuses, investigations, or balancing mechanics without my approval.**

Start by auditing the repository and presenting the implementation plan before making code changes.

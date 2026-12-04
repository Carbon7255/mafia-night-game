# Historical original requirements — not current game rules

For current behavior see [v8](../PLUS_RULES_V8.md).

# CODEX MASTER PROMPT — BUILD MAFIA NIGHT

Historical original requirements. For new Mafia Plus matches the later approved
[PLUS_RULES_V7.md](PLUS_RULES_V7.md) and confirmed decisions in DECISIONS.md
supersede conflicting rules here. The existing free-only Vercel API, owner access,
playing styles and recovery architecture are retained; this is an update, not a
new build.

You are a senior full-stack engineer, multiplayer game architect, UI/UX designer, and quality assurance engineer.

Build a complete, polished, production-ready browser-based multiplayer social deduction game called **MAFIA NIGHT**.

This is a real-time, mobile-friendly party game for 8–16 players. Players join a private room using a room code, receive secret roles, perform nighttime actions, discuss during the day, vote to eliminate players, and continue until Mafia or Town wins.

**IMPORTANT: This is a fresh implementation. Do not reuse outdated Mafia Night game logic.** If an existing repository is present, inspect it first, preserve useful infrastructure, and replace incompatible logic carefully.

Do not simply build a visual prototype. Build a functional multiplayer game with real synchronization, persistent rooms, secure role assignments, server-authoritative game logic, reconnection, and automated tests.

---

# 1. TECHNOLOGY AND ARCHITECTURE

Preferred stack:

- React + TypeScript + Vite
- Firebase Authentication with anonymous authentication
- Firebase Firestore for persistent game data
- Firebase Cloud Functions for authoritative game operations
- Firebase Hosting or Vercel for frontend deployment
- Tailwind CSS for responsive styling
- Vitest for unit tests
- Firebase Emulator Suite for integration tests

Use an architecture that supports multiple rooms playing simultaneously.

Never trust client-side code for secret role assignments, night resolution, vote counting, or win conditions.

All sensitive game actions must be validated server-side.

Use server timestamps and authoritative phase deadlines so closing or refreshing a browser cannot reset a timer.

Do not expose hidden roles, investigation results, Mafia identities, or private actions through publicly readable Firestore documents.

Use private per-player data with properly restricted access.

Build clean, maintainable modules instead of one giant component.

---

# 2. GAME MODES

The home screen offers:

1. Mafia Plus
2. Classic Mafia

**Mafia Plus is the primary implementation and must follow all rules below.**

Classic Mafia should remain a separate mode with its own role configurations and traditional rules. Do not accidentally apply Mafia Plus-specific powers to Classic Mafia.

If Classic Mafia rules are not completely specified, implement a clearly documented basic Classic mode and keep its rules configurable independently.

---

# 3. PLAYER PROFILE SYSTEM

Each browser has one persistent player profile.

When someone first opens the game:

- Ask for a display name.
- Generate a secure persistent player identity.
- Save the identity in browser storage.
- Remember the display name for future games.
- Allow the player to edit their display name anytime.
- Do not allow duplicate display names within the same room.
- A name change must never change the player's identity, role, votes, or game history.
- Opening multiple tabs in the same browser must not create duplicate players.

A player may have a different name in future games, but their active game identity must remain consistent.

Use Firebase anonymous authentication for the underlying authenticated session, with a separate room membership record.

---

# 4. REJOINING AND RECOVERY — CRITICAL PRIORITY

**This is one of the most important features in the entire game.**

A player must be able to:

- Refresh the page.
- Close the browser.
- Lose internet temporarily.
- Experience an application error.
- Leave the game screen.
- Reopen the website.
- Rejoin the original room.
- Continue from the game's actual current phase.

Rejoining must never:

- Create a duplicate player.
- Assign a new role.
- Reset the game.
- Restart a timer.
- Change alive/dead status.
- Remove an existing vote or action.
- Return the player to an outdated phase.

A dead player who reconnects must remain dead.

A host who reconnects must retain host privileges.

Implement three recovery layers:

**Layer 1 — Automatic Rejoin**

Use the saved browser identity to find the player's active room and restore their session.

**Layer 2 — Private Recovery Code**

Generate a secure recovery credential for each room membership.

Allow the player to reclaim their original seat from another device using the room code and private recovery credential.

Never store recovery credentials in plaintext. Store only secure hashes or equivalent protected verification records.

**Layer 3 — Host-Assisted Recovery**

Provide a host-initiated recovery workflow for a player who lost their original browser session and recovery code.

Do not permit identity takeover based only on a display name or room code. Require an explicit, protected recovery process. The host must never be shown another player's secret role.

When a seat is transferred successfully, invalidate the previous active control session.

Store player identity separately from display names.

Persist room membership and game state on the backend.

Test reconnection during every phase, including the final seconds of a timer.

---

# 5. HOME SCREEN AND NAVIGATION

Home screen:

- Create Game
- Join Game
- Rejoin Game
- My Profile
- How to Play

All setup and menu screens must have a Back button.

Examples:

Home → Create Game → Role Settings → Timer Settings → Lobby

Back navigation should work throughout these setup menus.

**Once the game begins, the active phase screen must not have a Back button.**

Instead, provide a menu icon containing:

- My Role
- Game Info
- Roles & Rules
- My Profile
- Leave Game Screen

Each submenu has a Back button returning to the current active phase.

Leaving the game screen does not remove, kill, or surrender the player.

Do not allow navigation to reverse an already completed game phase.

---

# 6. HOST GAME CREATION

The host can configure:

- Game mode
- Maximum players, from 8 to 16
- Recommended or Custom role lineup
- Night action timer
- Minimum discussion timer
- Maximum discussion timer
- Voting target timer
- Morning results display duration
- Voting results display duration
- Bodyguard vest count in Custom mode

Recommended default settings:

| Setting                            | Default    |
| ---------------------------------- | ---------- |
| Night actions                      | 90 seconds |
| Minimum discussion                 | 3 minutes  |
| Maximum discussion                 | 5 minutes  |
| Voting target                      | 90 seconds |
| Morning results                    | 30 seconds |
| Voting results                     | 20 seconds |
| Final night confirmation countdown | 5 seconds  |

The host can modify configurable durations before starting the game.

Validate that maximum discussion time is not shorter than minimum discussion time.

Store all settings with the room.

The host can share the room code and see players joining in real time.

Prevent starting a game with an invalid role configuration.

---

# 7. RECOMMENDED MAFIA PLUS ROLE LINEUPS

Use these exact default configurations.

| Players | Mafia Roles                    | Town Roles                                                                |
| ------- | ------------------------------ | ------------------------------------------------------------------------- |
| 8       | Godfather, Mafia               | Hitman, Detective, Doctor, Spy, Mayor, Journalist                         |
| 9       | Godfather, Mafia               | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge                  |
| 10      | Godfather, Mafia, Accountant   | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge                  |
| 11      | Godfather, Mafia, Accountant   | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, 1 Ordinary Town |
| 12      | Godfather, 2 Mafia, Accountant | Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, Bodyguard       |
| 13      | Godfather, 2 Mafia, Accountant | Same eight special Town roles plus 1 Ordinary Town                        |
| 14      | Godfather, 2 Mafia, Accountant | Same eight special Town roles plus 2 Ordinary Town                        |
| 15      | Godfather, 3 Mafia, Accountant | Same eight special Town roles plus 2 Ordinary Town                        |
| 16      | Godfather, 3 Mafia, Accountant | Same eight special Town roles plus 3 Ordinary Town                        |

These are recommended presets, not statistically validated win-rate guarantees.

Custom Lineup:

- Host can add or remove available roles.
- Host can adjust role quantities.
- Host sees Mafia/Town totals.
- Host receives warnings for potentially unbalanced combinations.
- Provide Reset to Recommended.
- Allow creative configurations, but block impossible or technically invalid configurations.
- Ensure role quantities add up to the lobby size.

Ordinary Town should primarily be used for balancing or filling slots when all unique special roles are already included.

---

# 8. TEAM ALIGNMENTS AND VICTORY

Mafia-aligned:

- Godfather
- Regular Mafia
- Accountant

Town-aligned:

- Hitman
- Detective
- Doctor
- Spy
- Mayor
- Judge
- Journalist
- Bodyguard
- Ordinary Town

Mafia wins immediately when living Mafia-aligned players are greater than or equal to living Town-aligned players.

Town wins immediately when no Mafia-aligned players remain alive.

Check victory after every event that changes the living player count, including night attacks, Godfather's daytime bullet, and vote eliminations.

A living Accountant counts as Mafia even if no regular Mafia survive.

Do not confuse Hitman's investigation result with their actual Town alignment.

---

# 9. GODFATHER

Team: Mafia.

Investigation result: Town.

Godfather does not know which anonymous killer is regular Mafia and which is Hitman.

## Nighttime killer selection

While regular Mafia are alive:

- Each living regular Mafia independently submits a target.
- Hitman independently submits a target while their bullet remains available.
- Godfather sees anonymous shuffled killer options.
- Godfather chooses one killer.
- Only the chosen killer's submitted attack is executed.
- Godfather does not see the killers' target choices when selecting.
- Regular Mafia cannot target known Mafia teammates or Godfather.
- Hitman can target any other living player.

Godfather's killer selection counts as visiting the selected killer for Spy purposes.

## Godfather's daytime bullet

Godfather has exactly one special daytime bullet per game.

It unlocks only when BOTH conditions are satisfied:

1. At least one regular Mafia member has died.
2. The game has reached Morning 3 or later.

Once unlocked:

- Godfather can shoot one living player during daytime discussion before voting.
- The bullet may directly create Mafia parity and immediately win the game.
- Firing publicly reveals Godfather's identity.
- Bodyguard protection can block the shot.
- Doctor cannot block it.
- Judge cannot cancel it.
- The bullet is consumed even when blocked.
- The bullet cannot be used again.

## Godfather's nighttime takeover

When all regular Mafia members are dead:

- Godfather personally performs one nighttime attack per night, starting on the next night after the final regular Mafia dies.
- This replaces anonymous killer selection.
- Doctor and Bodyguard can block this attack.
- Godfather does not publicly reveal their identity by performing this nighttime attack.
- Accountant may still be alive.
- Hitman no longer performs attacks after this takeover begins.

If Godfather dies while regular Mafia survive, use the collective Mafia killing rule below.

---

# 10. REGULAR MAFIA

Team: Mafia.

Investigation result: Mafia.

Regular Mafia know Godfather and the other regular Mafia members.

They do not know Hitman's identity.

While Godfather is alive:

- Each Mafia independently selects a target.
- They cannot see other Mafia selections.
- They cannot target known Mafia teammates or Godfather.
- Only the killer chosen by Godfather actually attacks.

If Godfather dies:

- Surviving regular Mafia collectively choose one nighttime target.
- They can see one another's target votes.
- The most-voted valid target is attacked.
- Ties are resolved randomly among tied valid targets.
- Hitman loses the ability to attack permanently.
- No replacement Godfather is created.

This tie-breaking randomness is specific to collective Mafia target resolution; do not use random fallback selections for inactive players.

---

# 11. HITMAN

Team: Town.

Detective investigation result: Mafia.

Hitman does not know Mafia identities.

Hitman has exactly one bullet per game.

- Hitman selects a living target other than themselves.
- The bullet is consumed only when Godfather chooses Hitman and the attack is executed.
- The bullet is consumed even if Doctor or Bodyguard blocks the attack.
- If Godfather selects regular Mafia instead, Hitman's bullet is not consumed.
- Hitman may accidentally kill Town or Mafia.

After Hitman's bullet is used:

- Godfather privately learns Hitman's identity.
- Hitman is removed from future anonymous killer options.
- Regular Mafia do not automatically learn Hitman's identity.
- Other players are not publicly informed that Hitman was identified.

When all regular Mafia die and Godfather takes over nighttime killing, Hitman loses their remaining attack ability.

If Godfather dies, Hitman also permanently loses their attack ability.

---

# 12. ACCOUNTANT

Team: Mafia.

Investigation result: Mafia.

Accountant knows Godfather and regular Mafia.

Accountant does not know Hitman.

Each night Accountant can conceal one living Godfather or regular Mafia member's visit from Spy.

Accountant cannot conceal:

- Themselves
- Hitman
- Town members

Concealing Godfather makes Spy observing Godfather receive "Visited nobody."

Concealing a selected regular Mafia hides that Mafia member's own submitted visit.

It does not automatically conceal another player's visit.

Spy observing Accountant can see whom Accountant chose to conceal.

If no eligible Mafia teammates remain, disable Accountant's concealment action.

Accountant remains able to vote and counts toward Mafia parity.

---

# 13. DETECTIVE

Team: Town.

Every night Detective investigates one living player.

Repeated investigations are allowed.

Results:

- Godfather → Town
- Hitman → Mafia
- Regular Mafia → Mafia
- Accountant → Mafia
- All other Town roles → Town

Results are private.

If the investigated player dies that night, Detective still receives the result if Detective survives to receive it.

---

# 14. DOCTOR

Team: Town.

Every night Doctor protects one living player, including themselves.

Doctor cannot select the same player on consecutive nights.

Doctor's protection blocks nighttime attacks.

Doctor cannot block Godfather's daytime bullet.

Protection has unlimited uses while Doctor remains alive.

---

# 15. SPY

Team: Town.

Every night Spy observes one living player.

Repeated observations are allowed.

Spy learns whom the observed player submitted as a visit or target.

Spy does not learn the observed player's role or the purpose of the visit.

Examples:

- Observing a regular Mafia reveals their submitted target even if Godfather selects another killer.
- Observing Godfather reveals the anonymous killer Godfather selected.
- Observing Accountant reveals the Mafia teammate Accountant concealed.
- Observing Journalist or Judge returns "Visited nobody."
- Accountant's concealment can hide an observed Mafia teammate's visit.

Spy still receives the observation if the observed player dies that night, provided Spy survives to receive the result.

---

# 16. JOURNALIST

Team: Town.

Journalist has one report per game.

Journalist can activate the report during a night only when at least five players, including Journalist, are alive.

If Journalist survives the night, the next morning they privately receive exactly three other living players:

- One Mafia-aligned player
- Two Town-aligned players

Shuffle the names.

Do not identify which person belongs to Mafia.

Hitman counts as Town.

If Journalist dies that night, the report is lost.

If a valid report cannot be generated because of the remaining team composition, provide no report.

Journalist's activation does not count as a visit.

---

# 17. BODYGUARD

Team: Town.

Bodyguard protects one other living player per night.

Bodyguard cannot protect themselves.

They may protect the same player on consecutive nights.

Recommended vest counts:

- 8–11 players: 1 vest if Bodyguard is included through Custom Lineup.
- 12–16 players: 2 vests.

Bodyguard is included in recommended lineups beginning at 12 players.

A vest is consumed only when it blocks an attack.

A successful block protects both Bodyguard and the selected player.

Protection applies to the nighttime attack and the following morning's Godfather daytime bullet.

Each blocked attack consumes one available vest.

Once all vests are spent, Bodyguard cannot protect anyone.

---

# 18. MAYOR

Team: Town.

Mayor's identity is hidden.

Mayor's daytime vote counts as two votes.

The voting system must calculate weighted totals correctly.

Individual voting choices remain anonymous.

Mayor's double vote applies to both regular voting and tie-breaker voting.

---

# 19. JUDGE

Team: Town.

Judge can cancel one daytime vote elimination per game.

Judge chooses during the preceding night whether to activate the ability for the following day.

The vote still happens normally.

After vote resolution, display the player who would have been eliminated, then reveal that the elimination was canceled without revealing Judge's identity.

The ability is consumed if activated, even when voting results in no elimination.

Judge cannot block Godfather's daytime bullet.

Judge's ability does not count as a visit.

---

# 20. ORDINARY TOWN

Team: Town.

No special night ability.

Participates in discussion and voting.

Can win with Town.

---

# 21. ROLE REVEAL

After the host starts the game:

- Assign roles securely and randomly on the backend.
- Each player privately views their role.
- Show role name, team, ability, and important instructions.
- Provide a button to hide the role.
- Do not keep the role permanently visible on the main game screen.
- Allow players to reopen their role information anytime through My Role.
- Never show secret roles to other players.
- Rejoining must not repeat role assignment.

---

# 22. GAME PHASE STRUCTURE

Implement this cycle:

Lobby → Role Reveal → Night → Morning Results → Day Discussion → Day Voting → Vote Results → Next Night.

Repeat until a victory condition is met.

All players must be synchronized to the authoritative current phase.

A player's browser may be on a different screen when the phase changes; it must automatically update.

---

# 23. NIGHT ACTION TIMERS

The host selects the night duration during game creation.

All eligible night actions happen simultaneously.

Players can submit and change selections while the timer is active.

If everyone required has confirmed before the timer expires:

- Start a five-second final countdown.
- Allow changes during the countdown.
- If someone changes their action, cancel the countdown and resume the original timer.
- If everyone reconfirms while time remains, restart the five-second countdown.
- If the countdown completes, resolve the night immediately.

When the original timer expires:

- Lock all submitted decisions.
- Do not allow previously submitted decisions to be changed.
- Do not randomly select targets for missing actions.
- Missing night actions resolve as no action.
- Proceed with night resolution.

Use one server-authoritative timer, not separate independent client timers.

Handle simultaneous countdown completion and original deadline expiration safely.

---

# 24. MORNING RESULTS

After night resolution:

- Show players who died.
- Apply all relevant protections.
- Privately deliver Detective, Spy, Journalist, and other applicable results.
- Update living/dead status.
- Check victory.
- If nobody wins, proceed to discussion.

Dead players can continue viewing public game information but cannot submit active-player actions or vote.

---

# 25. DAY DISCUSSION

The host configures minimum and maximum discussion durations.

Recommended defaults:

- Minimum: 3 minutes.
- Maximum: 5 minutes.

During the minimum discussion period, voting cannot begin.

After the minimum duration expires:

- Every living player can vote Yes to advance early.
- All living players must agree.
- If anyone has not agreed, discussion continues.
- Players can withdraw their Yes while the phase remains active.

When maximum discussion time expires, automatically proceed to voting regardless of skip votes.

Godfather's unlocked daytime bullet may be used during the discussion phase.

If a successful bullet causes Mafia parity, end the game immediately.

---

# 26. DAYTIME VOTING

Every living player must vote.

There is:

- No abstain button.
- No skip vote.
- No random vote.
- No automatic vote assignment.

Players select another eligible living player.

Players can change their votes until all living players confirm.

When every living player confirms, voting closes immediately.

All votes are saved persistently.

If the voting target timer expires while players are missing:

- Display a waiting screen.
- Continue waiting for the missing players.
- Allow disconnected players to rejoin and vote.
- Do not silently count missing votes as abstentions.

Individual votes remain anonymous.

Mayor's vote counts twice.

---

# 27. TIE-BREAKER VOTING

If the initial vote has a tie for the highest vote total:

- Start one tie-breaker round.
- Only the tied players are eligible elimination candidates.
- All living players vote again.
- No abstaining.
- Mayor's vote counts twice.
- Voting closes when everyone confirms.

If the tie-breaker has one highest-voted player, eliminate that player.

If the tie-breaker still has a tie for the highest vote total, nobody is eliminated.

Do not start a second tie-breaker.

Judge's cancellation applies to the final elimination outcome.

---

# 28. EMERGENCY VOTING RECOVERY

If a player cannot reconnect and mandatory voting is blocked:

- The host can request emergency vote resolution after the configured voting target timer expires.
- All other connected, living players must approve the request.
- The missing player's vote is recorded as unavailable due to disconnection.
- Never invent or randomly assign a vote.
- If the missing player reconnects before resolution, cancel the emergency request.
- Record the emergency action in the public game history.
- The host cannot unilaterally skip another player's vote.

Ensure this mechanism is implemented securely and cannot be exploited to remove inconvenient voters.

---

# 29. GAME INFO AND ROLE INFORMATION

Accessible during every phase through the game menu.

Game Info displays:

- Room code
- Game mode
- Current night/day
- Current phase
- Player list
- Alive/dead status
- Public game history
- Configured timers
- Public voting results

Do not reveal secret role assignments before the game ends.

Roles & Rules displays all roles and their abilities.

My Role displays only the current player's assigned role and private ability information.

All information screens have a Back button returning to the current active phase.

---

# 30. USER INTERFACE DESIGN

Build a polished, modern, dark-themed multiplayer party game.

Suggested visual identity:

- Deep navy and charcoal backgrounds
- Dark red accents for Mafia
- Cool blue accents for Town
- Elegant typography
- Smooth animations
- Clear countdown timers
- Large mobile-friendly buttons
- Responsive layouts for phones, tablets, and desktop

Avoid unnecessary animation, flashing, and distracting effects.

Make the game feel professional and engaging.

Prioritize readability and fast interaction during live gameplay.

Use clear states such as:

- Waiting for players
- Action submitted
- Waiting for others
- Five-second countdown
- Reconnecting
- Vote submitted
- Waiting for missing votes
- You are eliminated
- Game over

Do not reveal private information through animations, notifications, or shared UI.

---

# 31. DATA MODEL

Design a robust backend data model covering:

- Player browser profiles
- Anonymous authentication identities
- Rooms
- Room membership
- Host identity
- Game settings
- Role configurations
- Secret role assignments
- Alive/dead status
- Current phase
- Phase deadlines
- Night actions
- Confirmations
- Voting rounds
- Weighted votes
- Tie-breaker rounds
- Special ability usage
- Bodyguard vest inventory
- Hitman bullet usage
- Godfather bullet usage
- Private investigation results
- Recovery credentials
- Public game history
- Game winner

Use unique immutable IDs for rooms, players, actions, and phase instances.

Use transactions or equivalent atomic operations to prevent double resolution.

Use a phase version or generation number so delayed actions from earlier phases are rejected.

Ensure recovery, voting, and game resolution remain consistent under concurrent requests.

---

# 32. TESTING REQUIREMENTS

Write automated tests for all important mechanics.

At minimum, test:

1. All recommended lineups from 8–16 players have correct counts.
2. Custom role configuration validation.
3. Godfather Morning 3 bullet unlock conditions.
4. Godfather bullet causing immediate Mafia victory.
5. Bodyguard blocking Godfather's bullet.
6. Godfather nighttime takeover after all regular Mafia die.
7. Hitman bullet consumption and identity reveal.
8. Hitman removal from future killer options.
9. Accountant concealment and Spy observations.
10. Detective investigation results.
11. Doctor consecutive-night protection restriction.
12. Journalist report generation.
13. Bodyguard vest consumption.
14. Mayor's weighted vote.
15. Judge's vote cancellation.
16. Voting tie-breakers.
17. No elimination after a second tie.
18. Missing night actions resolving without random selections.
19. Five-second night countdown cancellation.
20. Discussion minimum and maximum timers.
21. Mandatory voting.
22. Emergency voting recovery.
23. Mafia parity victory.
24. Town victory.
25. Browser refresh during every phase.
26. Rejoining after disconnection.
27. Rejoining after death.
28. Host reconnecting.
29. Player name changes without losing identity.
30. Multiple tabs attempting to control the same player.
31. Two clients submitting simultaneously.
32. Duplicate requests and delayed network messages.
33. Unauthorized attempts to access secret roles.
34. Recovery attempts using invalid credentials.

Run tests and fix failures before marking the project complete.

---

# 33. DEVELOPMENT PROCESS

Work in manageable stages.

**Stage 1 — Foundation**

- Initialize project.
- Configure Firebase.
- Build profile system.
- Implement secure room creation and joining.
- Implement automatic rejoining.
- Build responsive home screen and lobby.

**Stage 2 — Host Setup**

- Recommended/custom role selection.
- Timer configuration.
- Room validation.
- Host controls.

**Stage 3 — Game Engine**

- Role assignment.
- Phase state machine.
- Server-authoritative timers.
- Victory checks.

**Stage 4 — Mafia Plus Roles**

- Implement every role and special ability.
- Implement night resolution.
- Implement private information delivery.

**Stage 5 — Daytime Gameplay**

- Morning results.
- Discussion timers.
- Skip voting.
- Godfather daytime bullet.
- Mandatory voting.
- Tie-breakers.
- Judge cancellation.

**Stage 6 — Reliability**

- Recovery codes.
- Host-assisted recovery.
- Disconnection handling.
- Multiple-tab synchronization.
- Emergency voting recovery.

**Stage 7 — Testing and Polish**

- Automated tests.
- End-to-end multiplayer testing.
- Mobile responsiveness.
- Error handling.
- UI improvements.
- Deployment preparation.

After each stage, verify that existing features still work.

Do not claim a feature is complete without implementing and testing it.

---

# 34. DOCUMENTATION

Maintain:

- README.md — installation and usage
- AGENTS.md — development instructions and project conventions
- docs/ARCHITECTURE.md — backend/frontend architecture
- docs/GAME_RULES.md — complete rules
- docs/ROLES.md — role behavior
- docs/GAME_STATE.md — phase transitions
- docs/RECONNECTION.md — identity and recovery system
- docs/DECISIONS.md — approved design decisions
- docs/PROGRESS.md — completed work, current status, next steps

Keep documentation synchronized with the implementation.

---

# 35. FINAL INSTRUCTIONS

Build the actual working application, not a mockup.

Prioritize correct multiplayer behavior, secure hidden information, and reliable reconnection over visual decoration.

Do not silently change the specified game rules.

If a rule is ambiguous, choose the simplest reasonable behavior, document the assumption, and identify any decision that materially affects balance or security.

Do not implement fake backend actions or pretend that UI buttons work.

Provide clear instructions for any Firebase credentials, environment variables, or deployment steps that require my participation.

I am not an experienced developer, so explain setup steps clearly and briefly.

Start by inspecting the repository and creating an implementation plan. Then proceed with Stage 1 and continue through the stages, running tests as you go.

**The final goal is a fully functional Mafia Night multiplayer game that 8–16 people can play from their own browsers, with secure roles, synchronized gameplay, customizable host settings, and reliable rejoining even after crashes or disconnections.**

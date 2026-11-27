# Current visibility update

New rooms now store rulesVersion 3. Plus v3 uses the v2 phase/action engine with
a restricted role allowlist: Godfather and Killer are its only Mafia roles.
The server validates custom and recommended lineups against the stored version
when starting a room. Saved v2 rooms retain their roles and engine behavior;
unversioned rooms still use legacy-engine.ts. Never rewrite assigned roles on
reconnect. See PLUS_RULES_V3.md for the deliberately limited change.

Completed voting rounds publish each voter and chosen target once. Plus never
publishes weights, counts or cancellation markers; Classic includes vote counts.
Ongoing ballots stay private. Eliminated players can toggle all roles from their
own private view; living players never receive those assignments. Mafia lists
group only already-known allies. Living Plus Godfather sees the two unlabeled
options above Other players. Classic living Mafia privately share draft choices
and confirmation state in real time. The role mechanics described below remain
unchanged; earlier voting-visibility restrictions are superseded by this update.

# Phase state

Lobby → private role reveal → Night 1 → Morning 1 → Discussion 1 → Vote 1 → optional one tie-breaker → Vote results → Night 2 … → Game over.

`version` increases on every phase transition, including tie-breaker entry. Every non-profile gameplay request includes its observed version. Delayed requests reject. `started`, `deadline`, `finalDeadline` are epoch milliseconds set by backend time. Transition handlers are transactional. No browser navigation changes the phase.

Role reveal waits for everyone to acknowledge, or 20 seconds. Role assignment happens exactly once when the host starts a full, valid lobby.

Night actions can be changed until the original deadline. Editing a confirmed action cancels its confirmation and the five-second countdown. Reconfirmation may start a new countdown, bounded by the original deadline. At expiry, submitted unconfirmed actions still execute; missing actions do nothing. No automatic targets.

Morning and vote result screens expire at configured deadlines. Discussion ends
at the maximum or unanimous living-player agreement after the minimum. New Plus
permits the unlocked secret bullet in morning/discussion and defers victory to
normal night/final-vote resolution; it does not end the game inside the shot.

Voting closes only when every living player confirms, or the protected emergency workflow marks disconnected votes unavailable. An expired voting target timer does not advance the phase. One highest-total tie enters a fresh voting phase with tied candidates only. A second tie produces no elimination. Self-votes are prohibited in both rounds.

Victory is checked at night/final-vote resolution. Game over publishes every
role, as explicitly confirmed by the owner. Legacy Plus keeps its former immediate
shot check. Classic mechanics remain independent.

New Plus Night 1 has only the direct Godfather attack; Killer/Hitman have no attack
selection. Morning 1 delivers the automatic Journalist report and surviving
non-Killer Mafia reveal. From Night 2 attacker choices are shuffled name options.
Silencer acts at night for the next entire discussion. Fixer acts only in Voting
and its effect clears on runoff without refund. Analyst acts only in a later
discussion on a prior vote elimination. These commands use the existing version,
transaction, receipt, and living-player checks.

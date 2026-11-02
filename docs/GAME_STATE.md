# Phase state

Lobby → private role reveal → Night 1 → Morning 1 → Discussion 1 → Vote 1 → optional one tie-breaker → Vote results → Night 2 … → Game over.

`version` increases on every phase transition, including tie-breaker entry. Every non-profile gameplay request includes its observed version. Delayed requests reject. `started`, `deadline`, `finalDeadline` are epoch milliseconds set by backend time. Transition handlers are transactional. No browser navigation changes the phase.

Role reveal waits for everyone to acknowledge, or 20 seconds. Role assignment happens exactly once when the host starts a full, valid lobby.

Night actions can be changed until the original deadline. Editing a confirmed action cancels its confirmation and the five-second countdown. Reconfirmation may start a new countdown, bounded by the original deadline. At expiry, submitted unconfirmed actions still execute; missing actions do nothing. No automatic targets.

Morning and vote result screens expire at configured deadlines. Discussion ends at the maximum or unanimous living-player agreement after the minimum. A daytime shot can end the game immediately.

Voting closes only when every living player confirms, or the protected emergency workflow marks disconnected votes unavailable. An expired voting target timer does not advance the phase. One highest-total tie enters a fresh voting phase with tied candidates only. A second tie produces no elimination. Self-votes are prohibited in both rounds.

Victory is checked after every attack/elimination resolution. Game over publishes roles for all seats.

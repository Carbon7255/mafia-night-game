> Historical rules for saved matches only. New games use [v8](PLUS_RULES_V8.md).

# Mafia Plus v7 — Godfather's sacrifice shot

Saved v7 rooms use these rules. Saved v6 and earlier rooms keep their pinned rules. Classic,
team counts, collective night choice, Heir and the Day 2 discussion unlock stay
unchanged from [v6](PLUS_RULES_V6.md).

- The daytime bullet is a one-use **sacrifice shot**. Resolve the valid target's
  shot/protection first, then kill Godfather immediately in the same transaction.
- Godfather dies even if Bodyguard blocks the shot and saves the target. The
  target's applicable vest is consumed normally. No Doctor, Judge, vest or
  Bodyguard protection prevents Godfather's sacrifice cost.
- The bullet stays spent. Invalid/locked requests do not fire or sacrifice the
  actor. Self-targeting remains invalid. A dead Godfather cannot act again.
- Publish Godfather's death and the target outcome immediately; both seats and
  early-vote agreements update atomically. This action inherently identifies
  its actor; the confirmation button explicitly says it sacrifices the player.
- Check victory **after the target outcome and Godfather's death both resolve**,
  never at temporary parity between them. Normal night/final-vote checks remain.
  If Godfather was the last Mafia, the sacrifice leaves Town victorious.
- Record the actor's death as `sacrifice`, not a vote elimination. Analyst cannot
  inspect it. A Town shot victim can trigger Heir normally; Godfather's Mafia
  sacrifice cannot grant Heir a Mafia power.

Build verification only. Automated tests remain skipped per user preference;
regression cases cover unblocked/blocked shots, unconditional sacrifice, atomic
victory evaluation, last-Mafia sacrifice, invalid requests and saved v6 behavior.

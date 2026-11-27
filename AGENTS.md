# Development conventions

- Exactly one permanent Firebase account is designated by `config/owner` for
  global owner administration. Password-only login uses server scrypt and Firebase
  custom-token session generations. Guests may host/manage only their own room;
  guest recovery never grants global ownership. Owner passwords never enter Git.
- The user removed all in-game calls. Do not load Jitsi, LiveKit, meeting embeds
  or device permissions. Online multiplayer remains available with external
  calling. Keep private silence/elimination reminders and every existing game
  rule, vote result, spectator toggle, recovery and owner control intact.

- Update the existing app incrementally. Do not rebuild its architecture or restore
  browser-authoritative services. New Plus games use rulesVersion 7; preserve
  unversioned assigned matches through shared/legacy-engine.ts, without relabeling
  seats or resetting actions/timers. Existing v2/v3/v4/v5 games stay pinned to their rules.
  Classic keeps its independent Mafia role. Plus v3 has exactly one Godfather
  and one Killer; Accountant, Silencer and Fixer are unavailable and their seats
  become Town. V4 replaces Hitman with Town Heir: always Mafia to Detective;
  inherit the first actual Town teammate death on any day/night, remaining
  powers only, no private report/action copying, no revival or second inheritance.
  Godfather's bullet unlocks Day 2 discussion regardless of Killer's life state.
  Keep the vest. V7's daytime shot always kills Godfather immediately, even if
  Bodyguard blocks the target's shot. The sacrifice itself is unprotectable.
  Check victory only after the entire shot plus sacrifice resolve. Saved v6 and
  earlier rooms keep their prior behavior; saved v3 keeps its old unlock timing.
- V5 scales Mafia totals: 8–9→2, 10–11→3, 12–13→4, 14–15→5, 16→6.
  V6 corrects the unintended separate Killer: one Godfather, all other Mafia
  seats named Mafia. Killer is excluded from new recommended/custom lineups.
  Keep the same team totals. All living
  Mafia collectively choose one night kill from Night 1 with real-time shared
  draft targets/confirmation. Highest submitted total wins; highest ties random.
  Godfather never chooses an attacker or breaks a tie. No multiple night kills.
- Current Plus rules are in docs/PLUS_RULES_V7.md and docs/GAME_RULES.md. Analyst:
  one optional inspection in any later discussion of any prior vote elimination.
  Fixer: current round only, no refund on runoff. Game-over role reveal is retained.
- Resolved rounds now publish one voter→target row per player. Plus never exposes
  weights, aggregate counts or secret Fixer cancellation flags; Classic shows actual counts.
  Keep ongoing ballots private. Saved v2/v3 Godfather sees unlabeled attacker
  options, never an explicit Killer label. In v4 Killer is the sole attacker
  because Hitman is removed. V5 exposes live collective choices to living Mafia
  only and has no attacker selector. Full roles are sent only to eliminated players
  in their own private projection, with a personal reveal toggle. Living Town
  never receives team partitions or spectator roles. Classic draft kill choices
  and confirmation status are private to living Mafia teammates only.
- Silenced players receive a private instruction not to speak.
- `src/app`: React client. `shared`: typed game rules. `server`: trusted transactional service and private Firebase initialization. `api/game.ts`: Vercel HTTP endpoint. No Firebase Cloud Functions or paid scheduler.
- Deployment constraint: Vercel Hobby + Firebase Spark only. Never enable billing, paid features or overages. The user explicitly declined plan upgrades.
- `gamesV2` is server-only; publish only allowlisted room/private projections. Never spread a Player/Game into publicly readable documents. Browser imports never authorize writes.
- Every API request verifies its Firebase ID token. Ignore caller-supplied UIDs. Role assignment, targeting, voting, recovery and timers remain server-authoritative.
- Immutable seat IDs, server clocks, Firestore transactions, phase versions and request IDs protect concurrency/recovery. Display names never authenticate a player.
- Heartbeats must not rewrite unchanged projections/membership/indexes; avoid idle lobby/game-over writes. Catch up elapsed phases using original deadlines and stop at mandatory votes.
- Private server credentials belong only in Vercel environment settings, never `VITE_` variables, Git, logs or browser code. Emulator configuration must fail closed in production.
- Run `npm test` and `npm run build`. For backend/rules changes also run `npm run test:emulator`. Test only the demo-mafia-night emulators.
- Classic kill voting remains separate in `shared/classic.ts`; no Plus gun, anonymous killers, or takeover in Classic.
- Keep deployment/rules/docs synchronized. Publishing to the connected main branch is authorized for the user's deployment request; verify checks and exclude secrets before pushing. Never force-push over remote changes.

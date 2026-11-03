# Development conventions

- Exactly one permanent Firebase account is designated by `config/owner` for
  global owner administration. Password-only login uses server scrypt and Firebase
  custom-token session generations. Guests may host/manage only their own room;
  guest recovery never grants global ownership. Owner passwords never enter Git.
- Both playing styles use the same game engine. In Person must never initialize
  LiveKit or request devices. Online uses only LiveKit Cloud's free, hard-capped
  Build plan without a payment method. Never activate billing/paid overages.
- Media tokens start receive-only. Serialize online grants with gameplay and
  acknowledge revocation before committing private-phase/life/controller changes.

- Update the existing app incrementally. Do not rebuild its architecture or restore
  browser-authoritative services. New Plus games use rulesVersion 2; preserve
  unversioned assigned matches through shared/legacy-engine.ts, without relabeling
  seats or resetting actions/timers. Classic keeps its independent Mafia role.
- Current Plus rules are in docs/PLUS_RULES_V2.md and docs/GAME_RULES.md. Analyst:
  one optional inspection in any later discussion of any prior vote elimination.
  Fixer: current round only, no refund on runoff. Game-over role reveal is retained.
- Plus vote intelligence is private to Killer and contains no weights/cancellation
  flags. Never publish voter breakdowns or explicit Killer identity to Godfather
  during play. Enforce Silencer microphone denial on the media server.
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

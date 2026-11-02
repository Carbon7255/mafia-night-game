# Development conventions

- This is a fresh implementation. Never restore legacy browser-authoritative game services.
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

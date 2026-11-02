# Current progress — free-plan migration

The user explicitly approved Vercel Hobby + Firebase Spark only and declined billing upgrades. The game API has been moved from Firebase Cloud Functions to `api/game.ts` / `server/game.ts`. All Cloud Functions, Cloud Tasks, cron deployment configuration and the paid Functions codebase were removed. Game roles/rules remain server-authoritative and separate for Plus and Classic.

Verified locally:

- TypeScript/production build passes.
- 60 unit/security tests pass: the 50 existing engine tests, two deadline catch-up regressions, four server configuration/runtime checks, and four client identity regressions.
- 14 real HTTP API/emulator integration and security-rule tests pass, including complete Plus and Classic games, recovery, unauthorized/forged token rejection, cross-UID control rejection, offline catch-up and heartbeat write reduction.
- Total: 74 passing tests.
- Production dependency audit: zero reported vulnerabilities. Development-only tooling has upstream moderate advisories; it is not the Vercel server runtime dependency set.
- GitHub push access is confirmed. Existing Vercel project is `mafia-night-game` under `carbon1230`, with the production domain https://mafia-night-game.vercel.app. CLI is installed and signed in as carbon7255. The official user-scoped Codex plugin was installed. MCP was skipped at the user's request; the added standalone MCP config was removed.

Deployment prerequisites still required before a playable live release:

1. Firebase Anonymous sign-in was enabled after the user explicitly approved it. The client now waits for automatic guest identity initialization and listens for Auth changes.
2. Configure a dedicated Firebase server identity with Firestore read/write permission and store its credential only in Vercel. No credential or environment variable was found in the existing Vercel project.
3. Deploy restrictive Firestore rules before creating real games. Existing legacy rooms are intentionally incompatible.
4. Publish the validated code to the connected main branch, then check the live API and a multiplayer staging session.

Free timers use authenticated browser deadline pulses plus server reconciliation. If every browser closes, the next request catches up using original deadlines and stops at mandatory voting. There is no always-on paid task worker. Quotas remain finite; no paid upgrades or overages are authorized.

Original UI QA covered live setup/lobby, role reveal, same-seat browser refresh/multiple tabs and a 390×844 phone layout. The migrated Vercel production API still requires live verification after credentials and Auth are configured. Local tests ran on Node 24; repository CI targets Node 24 to match the deployment engine setting.

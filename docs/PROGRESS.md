# Deployment and verification status

## Live

Play at https://mafia-night-game.vercel.app.

The existing Vercel project `mafia-night-game` is deployed from `Carbon7255/mafia-night-game` main on Node 24. Vercel remains on Hobby and Firebase remains on Spark. No billing account, Blaze upgrade, paid worker or paid overage was enabled.

Firebase Anonymous sign-in is enabled. The dedicated `mafia-night-vercel` server identity has only the project-level Cloud Datastore User role. Its key is stored as a sensitive, production-only Vercel variable named `FIREBASE_SERVICE_ACCOUNT_JSON`. No private key was printed, written to a local file or committed. `FIREBASE_PROJECT_ID` selects the existing project. Unstored verification keys were revoked.

The restrictive Firestore rules are deployed: authoritative state is inaccessible to browsers; room reads require membership; private roles/results require the owning authenticated UID; all client writes are denied. Legacy `rooms` state is intentionally not migrated.

## Verified

- Production build and TypeScript compilation pass.
- 60 unit/security tests pass: 52 engine tests, four server configuration/runtime regressions and four client identity regressions.
- 14 Auth/Firestore emulator HTTP integration/security-rule tests pass. Total automated suite: 74 tests.
- Production dependency audit reports zero known vulnerabilities. Development-only tooling retains upstream moderate advisories.
- Real production Anonymous sign-in was verified with a disposable identity.
- Real production eight-player Classic and Mafia Plus sessions both completed through Town victory. Verified room creation/join, private role assignment, forbidden cross-player/master reads, original-deadline phase progression, mandatory voting, elimination and rejoining after death.
- Production private-credential seat transfer preserved identity/role/host/life status and revoked the old controller's API and private-document access.
- Disposable live verification rooms and test identities were removed after the checks.
- Temporary setup/verification helpers were removed; they are not part of the published game source.

## Operating limits

This is for personal party games within free-plan limits, not unlimited public traffic. No paid upgrades or overages are authorized. Heartbeats avoid rewriting unchanged projections and idle lobby/game-over state. With every browser closed, the next authorized request catches up elapsed phases using original deadlines and stops at mandatory voting; there is no always-on paid scheduler. Room retention is manual.

The Vercel CLI is installed and authenticated. The official Codex plugin was installed in user scope. The separate MCP connection was skipped at the user's request. Existing Vercel/GitHub/Firebase project identities are preserved.

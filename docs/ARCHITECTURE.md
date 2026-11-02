# Architecture — Vercel Hobby + Firebase Spark

Owner administration and optional video are described in
[OWNER_AND_VIDEO.md](OWNER_AND_VIDEO.md). The protected `config/owner` document
designates one permanent Firebase account. The API checks token revocation and
owner UID for administrative operations; a recovered seat never confers owner
authorization. `mediaLocks/{code}` coordinates online gameplay with server-side
LiveKit permission changes. In-Person games skip all media calls. Online uses
LiveKit Cloud Build only ($0, no payment method, hard caps).

The React/TypeScript/Vite frontend and `POST /api/game` are deployed together on Vercel. Firebase Spark provides anonymous Authentication and standard Firestore. There are no Firebase Functions, Cloud Tasks, cron jobs, Blaze dependencies, or always-on processes.

The API verifies the bearer Firebase ID token, including revocation, and calls
`server/game.ts` with the verified UID. It rejects forged identities and ignores
body UID claims. A private, project-matched service credential is read only by
`server/admin.ts` from Vercel settings. It needs Cloud Datastore User and Firebase
Authentication Viewer for the revocation check. Browser configuration is public,
never a server credential.

The API validates input and runs each room command in a Firestore transaction. It authenticates seat control, catches up elapsed phases, validates the expected generation, applies game rules, and writes an explicit public projection and account-restricted private projections. Secure Node randomness handles roles, room codes, anonymous options, recovery credentials and allowed random ties.

Data paths:

- `gamesV2/{code}`: complete authoritative state, credential hashes, bounded command receipts and expiring recovery requests. No browser access.
- `roomsV2/{code}`: member-readable public phase/deadlines, player names/status,
  outcome/history and game winner. No hidden roles before game over, submitted
  targets, votes, UIDs, or private results. New Plus omits aggregate vote totals;
  Classic/legacy anonymous totals remain unchanged.
- `roomsV2/{code}/members/{uid}`: own immutable seat binding, server-written.
- `roomsV2/{code}/private/{uid}`: own role/action/results and explicitly permitted teammate/collective vote knowledge. Host sees pending recovery requests, not others' roles.
- `usersV2/{uid}`: own active-room/seat index and create-idempotency record. Server-written.

Firestore rules deny all client writes and all access to authoritative state. Recovery atomically changes the owning UID and removes old membership/private access.

New Plus games persist `rulesVersion: 2`, a stable hidden attacker pair,
Godfather's earned teammate knowledge, death causes, current discussion silence,
current-round Fixer target and per-seat earned vote intelligence inside gamesV2.
Only explicit own-role projections publish each authorized subset. No new public
collection or browser query is needed. Analyst uses death causes privately;
Killer intelligence is voter/target pairs without weights/cancellation metadata.
Existing unversioned Plus games retain frozen rules through legacy-engine.ts;
shared/classic.ts keeps Classic collective targeting unchanged.

Silence is enforced by LiveKit source permissions: an alive silenced participant
may publish camera but not microphone throughout discussion. Token/grant requests
derive this from authoritative game state, including recovery. In Person performs
no media calls and shows a private instruction instead.

## Timers without paid workers

The server stores epoch deadlines. Active browsers send ordinary authenticated heartbeats and a one-shot heartbeat at the nearest phase/final-countdown deadline. Client clocks only affect display and request timing, never validation. Any connected browser can prompt reconciliation, including a recovered seat; only the server performs transitions. Duplicate requests cannot resolve a phase twice.

When no browsers are connected, no server is running. The next authorized request catches up through elapsed timed phases using each original deadline, stopping at mandatory voting. No timer is restarted at reconnection and no missing action or vote is invented. This gives correct recovered state without a paid queue or cron service.

## Quota control

Heartbeats update only the authoritative presence timestamp. Public/private views are compared with the prior state and written only when changed; unchanged membership documents are not rewritten. Repeated tab heartbeats inside ten seconds cause no database write. The client stops regular heartbeat writes for lobbies and completed games. Actions still publish the updates necessary for realtime play.

Firestore/Vercel free usage remains finite. One room has at most 16 players. Monitor actual quota for concurrent parties; no promise of unlimited free usage. Room retention/cleanup is manual. Local tests use Auth 9099, Firestore 8085 and an HTTP API on 3001; Vite proxies `/api` to that local API. Vercel runs the same handler directly.

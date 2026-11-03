# Architecture — Vercel Hobby + Firebase Spark

Owner administration and optional video are described in
[OWNER_AND_VIDEO.md](OWNER_AND_VIDEO.md). The protected `config/owner` document
designates one permanent Firebase account. The API checks token revocation and
owner UID for administrative operations; a recovered seat never confers owner
authorization. The legacy-named `mediaLocks/{code}` collection is now used only
for close/delete lifecycle leases. Both playing styles use the same transactional
game service without media dependencies. Optional Jitsi calls are a client-only
embed loaded after Join Call, with no backend media permissions or API keys.
An opaque meeting name uses the existing random immutable host seat so it is
stable through recovery and not guessable from the six-character room code.
The call receives a display name, never Firebase tokens, roles or credentials.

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
  night targets, in-progress ballots, UIDs, or private results. Resolved rounds
  contain allowlisted voter/target pairs. Plus omits counts, weights and secret
  cancellation metadata; Classic also includes actual vote counts.
- `roomsV2/{code}/members/{uid}`: own immutable seat binding, server-written.
- `roomsV2/{code}/private/{uid}`: own role/action/results and explicitly permitted teammate/collective vote knowledge. Host sees pending recovery requests, not others' roles.
- `usersV2/{uid}`: own active-room/seat index and create-idempotency record. Server-written.

Firestore rules deny all client writes and all access to authoritative state. Recovery atomically changes the owning UID and removes old membership/private access.

New Plus games persist `rulesVersion: 2`, a stable hidden attacker pair,
Godfather's earned teammate knowledge, death causes, current discussion silence,
current-round Fixer target and per-seat earned vote intelligence inside gamesV2.
Only explicit own-role projections publish each authorized subset. No new public
collection or browser query is needed. Analyst uses death causes privately;
Resolved public ballot history is voter/target pairs without weights or
cancellation metadata. Classic alone includes counts. Killer's existing private
records remain compatible. Dead-only spectator roles are written to the owning
private document; they are never added to the public room during play. Classic
living Mafia receive each other's draft target and confirmation in private views.
Projection schema 3 refreshes old active-room projections once, preserving all
roles, actions, phase versions and deadlines, without idle repeated writes.
Existing unversioned Plus games retain frozen rules through legacy-engine.ts;
shared/classic.ts keeps Classic collective targeting unchanged.

The Silencer rule is unchanged: the target receives a private instruction not to
speak during discussion, including in external voice chat. Microphone muting is voluntary, with private reminders for silenced/eliminated
players. Jitsi meeting moderators can use native controls; game-owner status does
not confer a Jitsi moderator role. Legacy media commands remain rejected.
Completed players can leave through leaveFinished, which conditionally clears only
their matching active-room index. Closing and ending rooms require no media API.

## Timers without paid workers

The server stores epoch deadlines. Active browsers send ordinary authenticated heartbeats and a one-shot heartbeat at the nearest phase/final-countdown deadline. Client clocks only affect display and request timing, never validation. Any connected browser can prompt reconciliation, including a recovered seat; only the server performs transitions. Duplicate requests cannot resolve a phase twice.

When no browsers are connected, no server is running. The next authorized request catches up through elapsed timed phases using each original deadline, stopping at mandatory voting. No timer is restarted at reconnection and no missing action or vote is invented. This gives correct recovered state without a paid queue or cron service.

## Quota control

Heartbeats update only the authoritative presence timestamp. Public/private views are compared with the prior state and written only when changed; unchanged membership documents are not rewritten. Repeated tab heartbeats inside ten seconds cause no database write. The client stops regular heartbeat writes for lobbies and completed games. Actions still publish the updates necessary for realtime play.

Firestore/Vercel free usage remains finite. One room has at most 16 players. Monitor actual quota for concurrent parties; no promise of unlimited free usage. Room retention/cleanup is manual. Local tests use Auth 9099, Firestore 8085 and an HTTP API on 3001; Vite proxies `/api` to that local API. Vercel runs the same handler directly.

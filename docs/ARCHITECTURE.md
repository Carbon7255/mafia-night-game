# Architecture — Vercel Hobby + Firebase Spark

The React/TypeScript/Vite frontend and `POST /api/game` are deployed together on Vercel. Firebase Spark provides anonymous Authentication and standard Firestore. There are no Firebase Functions, Cloud Tasks, cron jobs, Blaze dependencies, or always-on processes.

The API verifies the bearer Firebase ID token and calls `server/game.ts` with the verified UID. It rejects missing/forged identities and ignores body UID claims. A private, project-matched service-account credential is read only by `server/admin.ts`. It must be stored in Vercel environment settings. The recommended identity has only project-level Cloud Datastore User access. Browser SDK configuration is public and is not a server credential.

The API validates input and runs each room command in a Firestore transaction. It authenticates seat control, catches up elapsed phases, validates the expected generation, applies game rules, and writes an explicit public projection and account-restricted private projections. Secure Node randomness handles roles, room codes, anonymous options, recovery credentials and allowed random ties.

Data paths:

- `gamesV2/{code}`: complete authoritative state, credential hashes, bounded command receipts and expiring recovery requests. No browser access.
- `roomsV2/{code}`: member-readable public phase/deadlines, player names/status, anonymous totals/history and game winner. No hidden roles before game over, submitted targets, votes, UIDs, or private results.
- `roomsV2/{code}/members/{uid}`: own immutable seat binding, server-written.
- `roomsV2/{code}/private/{uid}`: own role/action/results and explicitly permitted teammate/collective vote knowledge. Host sees pending recovery requests, not others' roles.
- `usersV2/{uid}`: own active-room/seat index and create-idempotency record. Server-written.

Firestore rules deny all client writes and all access to authoritative state. Recovery atomically changes the owning UID and removes old membership/private access.

## Timers without paid workers

The server stores epoch deadlines. Active browsers send ordinary authenticated heartbeats and a one-shot heartbeat at the nearest phase/final-countdown deadline. Client clocks only affect display and request timing, never validation. Any connected browser can prompt reconciliation, including a recovered seat; only the server performs transitions. Duplicate requests cannot resolve a phase twice.

When no browsers are connected, no server is running. The next authorized request catches up through elapsed timed phases using each original deadline, stopping at mandatory voting. No timer is restarted at reconnection and no missing action or vote is invented. This gives correct recovered state without a paid queue or cron service.

## Quota control

Heartbeats update only the authoritative presence timestamp. Public/private views are compared with the prior state and written only when changed; unchanged membership documents are not rewritten. Repeated tab heartbeats inside ten seconds cause no database write. The client stops regular heartbeat writes for lobbies and completed games. Actions still publish the updates necessary for realtime play.

Firestore/Vercel free usage remains finite. One room has at most 16 players. Monitor actual quota for concurrent parties; no promise of unlimited free usage. Room retention/cleanup is manual. Local tests use Auth 9099, Firestore 8085 and an HTTP API on 3001; Vite proxies `/api` to that local API. Vercel runs the same handler directly.

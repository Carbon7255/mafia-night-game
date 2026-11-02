# Reconnection and recovery

Owner privileges now belong only to the configured permanent Firebase account.
The owner signs in with that same account on another device. Guest recovery
credentials and owner-assisted transfers can recover guest seats but cannot
transfer the owner seat or administrative rights to a guest. This supersedes
earlier documentation that let host privileges follow a transferred seat.
Online call reconnection uses fresh authenticated tokens and current phase/life
and silence permissions; private phases keep devices disconnected. See OWNER_AND_VIDEO.md.

Plus v2 stores role knowledge, hidden-pair order, one-use resources, death causes,
Fixer round state and earned Killer intelligence with immutable seat IDs. Recovery
changes only controller UID/credential. Its new private projection contains only
that role's authorized information. Retried requests cannot duplicate an Analyst
inspection, Fixer cancellation, report, shot or death. Unversioned existing Plus
games keep v1 rules and role identifiers; new games use the approved Killer role.

## Automatic recovery

Anonymous Firebase Auth persists in IndexedDB. Tabs share one UID. `usersV2/{uid}` points to the active room and immutable seat. Refresh subscribes to the current server projection; it never creates another seat or assigns another role. Name changes, dead status, host status, submitted actions/votes and deadlines stay in authoritative state. Leaving the game screen keeps the listeners and seat; it is not surrender.

## Private credential

Before a match starts, a guest can choose **Leave this lobby** to release their
seat and invalidate its recovery credential. The owner can choose **Close lobby
& start over** to close the unstarted room for everyone and open fresh game setup.
Closing clears active-room indexes only when they still point at that room;
it cannot clear a newer room. Online media is revoked before committing closure
or departure. These controls are unavailable once the match starts. Leaving the
game screen during a match continues to preserve the seat.

A membership receives a 192-bit random base64url credential. Only its SHA-256 hash is stored by the backend. High-entropy credentials are not human passwords; SHA-256 here verifies a uniformly random secret. The client displays the credential once and keeps it in session storage for that tab session; players should save it privately. The recovery panel can rotate it at any time.

A new authenticated browser supplies the room code and credential to a transaction. A constant-time hash comparison finds the original immutable seat. Transfer changes its owning UID, rotates the credential, updates indexes/projections, removes the prior account's membership/private projection, and cancels emergency resolution involving that seat. Previous controllers lose permission immediately. A fresh credential is displayed to the new controller. A name alone never proves ownership.

## Host assistance

A new authenticated device submits a random request ID with a label. The request expires in five minutes. The host sees requests and public seat names. They must verify the request ID directly with the person in a trusted conversation and explicitly select the original seat. The server restricts approval to the host seat, transfers the requester UID, revokes the prior controller and old recovery code, and records the transfer publicly. The recovered player can rotate a new credential. The host never sees other roles or credentials. Host social verification is a trust decision, not cryptographic proof of real-world identity.

## Voting emergency

After the voting target deadline, the host can request resolution only for unconfirmed voters whose own server heartbeat is older than 60 seconds. Every other living voter must be currently connected (heartbeat within 30 seconds), remain connected, and explicitly approve. Heartbeats from a missing seat cancel the request atomically. No approval invents a vote; missing seats are recorded as unavailable and publicly logged. Dead players cannot approve. The host alone cannot skip anyone.

Local emulator integration tests exercise all phases, invalid credentials, duplicate concurrent joins, host recovery, recovery after death, private data restrictions and old-controller revocation. A real browser refresh and a multi-tab shared identity are checked separately in UI QA. The HTTP API also tests original-deadline catch-up after every browser closes. Production cross-device and internet-loss behavior still need a deployed staging session.

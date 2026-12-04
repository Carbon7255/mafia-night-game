# Current requirements

Implement the existing app incrementally. New Mafia Plus rooms use
[PLUS_RULES_V8.md](PLUS_RULES_V8.md), [GAME_RULES.md](GAME_RULES.md) and
[ROLES.md](ROLES.md). These supersede historical role/rule descriptions.

- Private mobile-first games for 8–16 friends; no public discovery or matchmaking.
- Guests host and manage their own rooms without registration. One authenticated
  global owner manages rooms through the existing secure password/session system.
- Server-authoritative role assignment, targets, one-use abilities, votes, clocks,
  victory checks, seat identity and recovery. Public projections never include
  secret roles, reports, actions or cover identities for living Town.
- Both Mafia Plus and Classic, and both In Person and Online play styles.
  External calling only; no camera/microphone requests or built-in media services.
- Persist roles, reports, actions, spent powers, current phase and deadlines
  through refresh/reconnection. Preserve pinned older assigned games.
- New v8 roles: Lawyer, Interrogator and Informant. All are Town and are eligible
  powerless Mafia cover identities. Exact targeting/timing is specified in v8.
- Premium readable mobile interface, concise bullet-point role instructions,
  clear personal morning results and grouped public voting results.
- Vercel Hobby and Firebase Spark only. No billing, paid services or schedulers.
- Authentication, authorization, Firestore allowlists and secrets remain enforced
  on the backend; names and room codes never grant global owner privileges.

Deployment: [OWNER_LOGIN.md](OWNER_LOGIN.md) and the repository README. Recovery: [RECONNECTION.md](RECONNECTION.md).
The [original requirements](archive/ORIGINAL_REQUIREMENTS.md) are archived for
history, not instructions to restore removed rules or infrastructure.

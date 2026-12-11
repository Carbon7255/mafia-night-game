# Development conventions

- Exactly one permanent Firebase account is designated by `config/owner` for
  global owner administration. Password-only login uses server scrypt and Firebase
  custom-token session generations. Guests may host/manage only their own room;
  guest recovery never grants global ownership. Owner passwords never enter Git.
- The user removed all in-game calls. Do not load Jitsi, LiveKit, meeting embeds
  or device permissions. Online multiplayer remains available with external
  calling. Keep private silence/elimination reminders and every existing game
  rule, vote result, spectator toggle, recovery and owner control intact.

- Update the existing app incrementally. New Plus rooms use rulesVersion 8.
  Current rules: docs/PLUS_RULES_V8.md, docs/GAME_RULES.md and docs/ROLES.md.
  Detective/Doctor are guaranteed; other actual Town roles are randomized from
  the pool left after unique Mafia cover identities are drawn. Covers grant no
  powers and never overlap actual Town roles. Never expose covers publicly.
- Plus has exactly one Godfather and the rest Mafia: 8–9→2, 10–11→3,
  12–13→4, 14–15→5, 16→6. All living Mafia choose one collective night kill
  with private live drafts, highest total and random ties. No daytime shot.
  Bodyguard automatically blocks one night attack on self on any night; Doctor
  resolves first. Heir remains Town, reads Mafia to Detective/Interrogator and
  inherits the first actual Town teammate death's remaining powers, not reports.
- Lawyer, Interrogator and Informant are one-use Town roles eligible as Mafia
  covers. New roles are excluded from older rules and Classic. Keep night
  targeting, one-use spending, comparisons and counts server-authoritative.
- New rooms opt into `analystAtNight` and `nightSignal`; do not retrofit assigned
  rooms. Analyst inspects a previous vote elimination at night, spends at resolution,
  and reports true team next morning only if alive. No active daytime role ability.
- Night Signal is shared by both modes: one anonymous templated whisper per living player each night.
  Save an available role choice/no-action for direct earned access; otherwise
  solve a prebuilt, server-validated circuit locally. Access resets each night. Queue/edit/
  withdraw at night. Publish shuffled text only at discussion, including night-dead
  authors; never reveal authors, unlock method, order or timing. Never extend timers.
- Preserve already assigned rooms and their saved actions/timers. Pinned v1–v7
  mechanics and version-specific help remain for recovery; historical behavior
  is not the current v8 rulebook. Never migrate or relabel live assigned seats.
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

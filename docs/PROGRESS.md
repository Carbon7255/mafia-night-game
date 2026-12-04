# December 4 — Night Signal and nighttime Analyst

New rooms opt into a one-whisper-per-match circuit minigame for idle night
players. Available night actors unlock directly after saving a valid action or no
action. Preset claims publish anonymously, shuffled and unverified at discussion.
No timer changes or per-tap writes. Analyst now inspects a prior vote elimination
at night and receives true alignment next morning if alive. Assigned older rooms
remain pinned. Gameplay/emulator tests skipped at user request.

# December 4 — current v8 update

Current rules are [PLUS_RULES_V8.md](PLUS_RULES_V8.md). Add Town Lawyer,
Interrogator and Informant to both the real-role and Mafia cover pool. Retain
randomized Town assignments, unique powerless covers, no daytime shooting,
automatic personal Bodyguard vest and existing Mafia totals/collective attack.
Earlier entries below are chronological history, not current v8 instructions.

# Judge cancellation and Mayor verification — November 2, 2026

## November 27 — v7 unconditional Godfather sacrifice

Firing a valid daytime bullet now kills Godfather immediately in new v7 rooms,
including when Bodyguard saves the target. Target outcome and sacrifice resolve
in one game transaction; victory is evaluated after both, never at interim
parity. Added explicit sacrifice UI/copy, public death/result, `sacrifice` cause,
and regression cases. Saved v6 behavior is pinned. Build verification only;
automated tests remain skipped per user preference.

## November 27 — v6 Killer rename correction

Removed the unintended distinct Killer role from new Plus lineups and custom
configuration. Exactly one Godfather; remaining Mafia-aligned seats are Mafia.
Team totals, collective night choice, Heir and Day 2 bullet remain unchanged.
Saved versions retain their pinned roles. Build verification only; automated
tests remain skipped at the user's request.

## November 27 — v5 team corrections and collective night choice

Implemented final Plus team totals: 8=2M/6T, 9=2M/7T, 10=3M/7T, 11=3M/8T,
12=4M/8T, 13=4M/9T, 14=5M/9T, 15=5M/10T, 16=6M/10T. One Godfather and
one Killer, with extra regular Mafia. All living Mafia act collectively from
Night 1, see teammate drafts/confirmation privately in real time, and attempt
one kill against the highest submitted target. Highest ties random, no Godfather
override or attacker selection. Custom lineups enforce the same team totals.
Heir, Day 2 bullet and saved v4/earlier games remain intact; Classic is unchanged.
Production build/TypeScript pass. Automated tests were not run per user preference.

## November 27 — v4 Heir and Day 2 discussion shot

Implemented new-room v4 rules: Heir replaces Hitman, always appears Mafia to
Detective, and automatically inherits the first killed Town teammate's remaining
powers on any day/night. Reports/old actions/active protection are not copied.
Spent powers remain spent; no second inheritance or retroactive night action.
The inherited ability and notice use only the player's own private projection.
Godfather's one-use bullet unlocks from Day 2 discussion, even with Killer alive.
The proposed sacrifice is not implemented. Earlier versions retain their rules;
Classic is unchanged. TypeScript/production build passes. Automated tests were
not run per user preference; inheritance/privacy/resource/timing cases are added.

Clarified the Judge's private night control: choose whether to cancel the following
day's final vote elimination or save the once-per-game use. Ballots and existing
runoff rules still execute normally. Final public results explicitly announce
Judge cancellation and no voting elimination, including tied/no-winner outcomes.
The intended victim is shown when there is one; Judge identity remains private.
The daytime gun keeps its existing unlock, targeting, timing and protection rules.
Existing assigned legacy games receive the same announcement wording only.

Mayor already counts twice in both initial voting and runoff; dedicated decisive
outcome tests now cover both. Plus still publishes only voter-to-target rows,
never vote counts or weights. Classic rules are unchanged.

Verification: 122 unit/UI/privacy tests, 35 demo Auth/Firestore emulator checks,
and TypeScript/production build pass.

---

# Consistent interface polish — November 2, 2026

Refined the existing illustrated theme across home, setup, game phases, players,
voting results, guide, profile and owner management. Improved typography, control
sizes, focus states, mobile spacing, named setup steps, ballot rows and dashboard
cards. Host End Game now uses the existing accessible in-app confirmation dialog.
The same backend operation, game rules, role visibility and permissions remain.
No calls, services, dependencies or billing changes were introduced.

Verification: 116 tests pass; TypeScript and production build pass. Browser access
is disabled in Work settings, so rendered mobile visual checks were unavailable.
See UI_DESIGN.md for scope. Earlier implementation records below are historical.

---

# External calling only — November 2, 2026

Removed the optional Jitsi embed, provider script loader, call controls, call CSS
and obsolete call tests at the user's request. Online multiplayer uses an external
call app; the game never requests microphone/camera access. Silence and elimination
reminders remain. No backend, Firestore rules, game mechanics, credentials or
billing settings changed. Voting results, private Mafia partitions, Classic draft
choices, the dead-player role toggle, owner access and room exits are preserved.

Verification: all 116 remaining unit/UI/privacy checks and the production build
pass. Source checks confirm no Jitsi imports, call widgets or meeting script URLs
remain in the application. The previous backend/emulator checks remain applicable;
backend and shared engine files are unchanged by this removal.

Earlier calling implementation notes below are historical.

---

# Voting results, private team lists and dead-player role toggle — November 2, 2026

Implemented the user's visibility update for both modes. Completed rounds store
allowlisted voter/target pairs; Plus publishes each choice once without weights,
counts or Fixer markers. Classic adds one-vote-per-player counts. Results are
shown after the round, including runoff history and game-winning votes, and remain
available in Game Info. Ongoing ballots remain private. Legacy Plus weighted-total
history is filtered out of public views and the UI; tally mechanics are unchanged.

Player lists group known Mafia teammates above Town. Living Town remains ungrouped.
Plus Godfather instead sees the two unlabeled options above Other players, with
opaque option-token selection preserved. Eliminated players receive all role
assignments only in their own private document; a personal Reveal all roles toggle
defaults off. No roles are published publicly during play. Classic living Mafia
and Godfather privately receive each other's draft targets and confirmation state
through existing realtime private listeners. Dead Mafia/Town do not receive these
drafts. No roles, victory rules, night abilities, vote weights or timers changed.

Projection schema 3 refreshes older active-room public/private views once on an
authorized request without resetting roles, actions, phase versions or deadlines.
Existing room codes, profiles, recovery, owner authorization and calls are intact.
No new credentials, billing, permissions, rules changes or paid services.

Verified: 121 unit/UI/privacy tests, 35 demo Auth/Firestore emulator checks and
production TypeScript/Vite build. Coverage includes Mayor/Fixer non-disclosure,
Classic counts, raw draft updates, runoff snapshots, dead-only role access,
living-player denial, old-room migration, safe list grouping and Godfather option
mapping. Physical-device visual checks are separate from automated verification.
Earlier notes below are historical where they differ.

---

# Optional simple Jitsi call — November 2, 2026

The user authorized optional calls with voluntary muting. Added an Online-only
Jitsi panel, loaded after Join Call, with devices off, private silence/elimination
reminders, Leave/Retry controls and a separate-tab fallback. Private phases dispose
the embedded call; separately opened tabs remain the user's responsibility.
Jitsi meeting moderators use native mute controls. App owner/host permissions do
not automatically confer a Jitsi moderator role. The public meeting starter must
sign in to Jitsi; guests can subsequently join without accounts.

No backend game logic, owner authentication, Firestore rules, role mechanics,
room lifecycle, service credentials, dependencies, or billing settings changed.
Calls never participate in gameplay transactions or room closure. The opaque
meeting name uses the existing immutable random host seat and short room code;
no role, vote, Firebase token, owner password or recovery credential is supplied.
In Person and screens outside the game never initialize the call.

Verification: 110 unit/policy tests and the production TypeScript/Vite build pass.
New checks cover room isolation, invalid meeting IDs, voluntary reminders, no
script load on import, shared concurrent loading, network-failure retry and
load-timeout recovery. Jitsi embed script and public service return HTTP 200.
No physical-device two-person media call has been verified in this session;
the meeting starter must complete Jitsi sign-in and test with another device.
Existing backend/emulator verification remains applicable because backend files
were not changed. Current instructions: docs/OWNER_AND_VIDEO.md.

The following sections record earlier implementation states.

---

# Built-in calling removed and room exits fixed — November 2, 2026

Removed the LiveKit browser/server integration, device controls, media token/grant
handling, packages, call styling and Vercel call settings at the user's request.
Both Online and In Person retain the same multiplayer engine, roles, room codes,
owner login, recovery and timers. Online uses external voice chat. Role engines
were not changed; Silencer's private do-not-speak instruction remains.

Room closure no longer depends on a failing external call service. Successful
close/end/leave operations explicitly clear local room state and navigate to
setup/home. Added authenticated leaveFinished to release only the caller's
matching completed-room index, with no effect on active games or newer rooms.
The host can close a lobby and start over, or end an active game. Closed games
remain terminal and available in the owner dashboard until explicitly deleted.

Verification: 105 unit/policy checks, 33 demo emulator checks and the production
build pass. Existing full multiplayer/voting/role/recovery/owner/deletion checks
remain. Removed obsolete media tests; added finished-room return, repeat-call,
active-game denial and newer-room isolation checks for both playing styles.
No Firebase rules or IAM changes, paid services, or plan upgrades were required.
The following sections are historical where they differ from this update.

---

# Password-only owner access and room management — November 2, 2026

Implemented password-only owner access using server-side scrypt verification and
Firebase custom-token sessions tied to the administratively designated UID.
Settings changes require the current password and atomically rotate the session
generation; API and Firestore reads reject all previous owner sessions. Verified
administrator setup stores only a salted hash; no owner password or server key
is in source control. The existing server already has Datastore User and Firebase
Authentication Viewer; no additional role grant was required.

Added mobile Active Games / Closed Games / Settings, allowlisted paginated
metadata, confirmation dialogs, atomic owner closure of any room, room-scoped
host ending, player notifications, terminal action/recovery guards, and recursive
retryable deletion with index cleanup and code reservations. Regular guests may
create/manage their own rooms without the owner password. Game rules and the
existing Plus/Classic engines were preserved. No paid services were enabled.

Verification: 115 unit/policy tests, 34 demo Auth/Firestore emulator checks, and
production TypeScript/Vite build pass. Rules dry-run compilation passes. Tests
cover password login from independent sessions, incorrect passwords, password
changes and old-session denial, host/owner/player authorization, active closure,
reconnection denial, nested cleanup, partial-deletion retry, other-room isolation,
and existing multiplayer/roles/victory. Build retains bundle-size advisories.
Physical phone/computer visual testing is not available in this session.

Current instructions: docs/OWNER_LOGIN.md. The chronological notes below record
earlier behavior and are superseded where they differ.

---

# Deployment and verification status

## November 27 — simplified Mafia team

New Plus rooms now use v3: one Godfather and one Killer, with Accountant,
Silencer and Fixer removed from recommended/custom lineups. Their seats become
Town. Existing v2 and unversioned rooms keep their pinned behavior; Classic,
the current daytime bullet, vest and other powers are unchanged. No sacrifice
shot or Killer rename was implemented. Setup and role guides follow the room
version. The production build passes. Automated tests were not run at the user's
request; new cases and pinned historical regression fixtures are included.

## Approved Mafia Plus v2 — implemented locally, November 2, 2026

| Phase | Files/systems | Result |
| --- | --- | --- |
| 1. Audit | model/engine, Classic, API, private/public projections, media, UI and docs | Reused existing Vercel/Firestore architecture; no Cloud Functions or rebuild |
| 2. Configuration | shared/model.ts, CreateSetup.tsx, Home.tsx | Exact 8–16 lineups, one Killer, 15 Plus roles, one Bodyguard vest; 10 configuration checks initially passed |
| 3. Core | shared/engine.ts, shared/legacy-engine.ts | Direct Night 1, unlabeled named attackers from Night 2, private surviving teammate reveal, automatic Journalist report; first 67 engine checks passed |
| 4. Supporting abilities | engine, server/game.ts, server/media.ts | Approved Analyst/Fixer/Silencer, secret bullet, new Bodyguard, private intelligence; complete unit/policy suite passes |
| 5. UI/privacy | App, GameContent, OnlineCall, role/setup screens | Private role-specific controls and history, morning reveal, camera-only silenced participants; production build passes |
| 6. Verification | tests/plus.test.ts, engine, media, integration tests | 112 unit/policy + 22 demo emulator tests pass; 134 total, including real 16-player scenarios in both styles |
| 7. Documentation | GAME_RULES, PLUS_RULES_V2, ROLES, GAME_STATE, DECISIONS, ARCHITECTURE, RECONNECTION, README, AGENTS | Approved changes, migration behavior, confirmations and limits recorded |

Owner confirmations: Analyst can inspect any prior actual vote elimination in
any later discussion while alive; Fixer affects the current round only and stays
spent after runoff; existing all-role game-over reveal remains. No outstanding
rule-approval questions. Normal night/final-vote victory checks remain, without
a new immediate daytime-shot check or forced extra rounds.

New matches persist rulesVersion 2. Unversioned assigned Plus matches retain
their original engine behavior, roles, actions and deadlines. Classic keeps its
Regular Mafia role and independent collective kill/tie mechanics. There are no
changes to room codes, identity, recovery, owner authorization or paid services.

Verification used a clean dependency copy outside OneDrive, containing the same
source. The TypeScript/Vite production build passes with existing bundle-size
advisories. Tests use only demo-mafia-night emulators and mocked LiveKit controls;
no production accounts, secrets, billing settings or deployments were changed.
Live-device audio/video still needs the previously documented service setup and
deployed validation. The sections below record earlier implementation/deployment.

## Owner and playing styles — implemented locally, November 2, 2026

- One designated permanent Firebase owner account controls creation/start and
  administration. Anonymous players join by private codes/invitation links.
  Recovery of guest seats cannot transfer owner privileges.
- Immutable In-Person/Online selection works for both game modes. In Person
  does not load or initialize calling. Online has optional microphone/camera,
  audio-only listening, mobile tiles, and receive-only eliminated players.
- Server-generated receive-only LiveKit tokens, authenticated publishing grants,
  explicit cached-token revocation, generation/controller isolation, and a
  Firestore lease coordinate calls with phase/death/recovery transitions.
  A transaction-time deadline guard closes the preflight/commit timing race.
- Client device/call/bundle errors stay local to the call UI. A media-control
  outage that cannot acknowledge revocation temporarily fails a private-phase
  transition closed; this explicit privacy safeguard is documented.
- Fresh isolated verification outside the OneDrive-backed dependency folder:
  68 unit/policy tests pass; 20 demo Auth/Firestore emulator tests pass; production
  TypeScript/Vite build passes; production dependency audit reports zero known
  vulnerabilities. The build retains large-chunk size advisories. Tests cover
  guest admin denial, permanent owner auth, immutable style, guest recovery,
  owner-seat takeover denial, real rule checks, signed media grants, stale-phase
  token denial, revocation-before-commit, failure rollback, and grant/phase races.
- Setup is documented in OWNER_AND_VIDEO.md. Owner designation, Email/Password
  sign-in, the server's Firebase Auth Viewer role, LiveKit free Build keys, and
  coordinated rules/app deployment still require production configuration.
  Real-device video/audio and deployed owner access have not been live verified.
- No live services, accounts, billing settings, or deployments were changed.
  Only Vercel Hobby + Firebase Spark + no-card LiveKit Build ($0, hard caps) are
  supported. No paid plans, overages, billing activation, or trial upgrades.

The sections below record the **earlier deployment**, before these local changes.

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

## November 2 — illustrated mobile revamp

Added warm editorial styling, original hero art, illustrated role library, visual phase guide, detailed rule chapters and mobile bottom sheets/navigation. Added server-authorized pregame lobby closure and guest departure. See docs/UI_DESIGN.md for asset provenance and verification scope. Unit/policy suite (113) and production build passed before the user requested no further testing; new lobby emulator cases remain unrun.


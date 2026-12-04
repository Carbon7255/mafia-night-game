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

# Current update — external calls only

## November 27 — Godfather sacrifice is required

The user clarified that firing the daytime bullet immediately kills Godfather.
V7 resolves target protection/shot and unconditional actor death atomically,
then checks victory after both outcomes. A blocked shot still costs Godfather's
life. The actor's sacrifice cannot be protected or inspected as a vote-out.
Keep Day 2 discussion activation, vest blocking for the target, agreed counts,
collective night choice and Heir. Saved v6 and earlier behavior stays pinned.

## November 27 — correct Killer rename

The user clarified that Killer was to be renamed Mafia, not retained beside
regular Mafia. V6 has exactly one Godfather and all other Mafia seats are Mafia.
Exclude Killer from recommended/custom new games and the current role library.
Keep agreed team counts, collective night choice from Night 1, random ties,
Heir and Day 2 discussion bullet. Do not reintroduce Killer as a separate new
role. Historical Killer code remains only for saved v5 and earlier matches.

## November 27 — corrected team sizes and collective night kill

The user confirmed regular Mafia fill the extra seats and corrected the final
counts to 14 players = 5M/9T and 16 = 6M/10T. Other totals: 8=2/6, 9=2/7,
10=3/7, 11=3/8, 12=4/8, 13=4/9, 15=5/10. New rooms pin v5.
The user explicitly rejected Godfather choosing an attacker. All living Mafia
instead choose collectively from Night 1, sharing draft choices/confirmations
privately in real time. Highest submitted total determines one kill attempt;
highest ties random, no Godfather tie privilege. Classic remains unchanged.
Heir, Day 2 discussion bullet, vest and all older pinned matches are preserved.

## November 27 — Heir and Day 2 bullet

New v4 rooms replace Hitman with Town Heir. The user confirmed inheritance from
the first killed Town teammate on any day/night, keeping Detective's Mafia
appearance permanently and copying only remaining powers, not private reports.
No retroactive actions, report replay or second inheritance. Ordinary Town
can be the first victim, granting no special power. Only the living Heir learns
the inherited role. Retain original Heir identity for investigative/spectator
purposes while the engine applies the inherited Town power.

Godfather's daytime shot is available from Day 2 discussion without requiring
Killer's death. The sacrifice shot remains unapproved/unimplemented. Saved v3
and older rooms retain previous unlock/timing/roles. See PLUS_RULES_V4.md.

## November 27 — simplify the Mafia team first

New Plus rooms use rulesVersion 3: exactly one Godfather and one Killer, with
Accountant, Silencer and Fixer removed from both recommended/custom lineups.
Replace their recommended seats with Ordinary Town. Do not implement the
discussed Godfather sacrifice shot or rename Killer in this step. Keep the
existing bullet, vest, Town powers and Classic rules. Existing v2/unversioned
rooms keep their pinned behavior. See PLUS_RULES_V3.md.

The user removed the Jitsi integration. All calls now happen outside Mafia Night.
Keep Online multiplayer and voluntary silence/elimination reminders; do not load
meeting SDKs, embeds, provider scripts or device permissions. Voting results,
Mafia grouping, dead-player role views and room lifecycle are unchanged. Previous
calling notes below are historical.

# Current update — optional simple Jitsi calls

The user explicitly authorizes voluntary muting. Online rooms offer the free
public Jitsi embed after Join Call; In Person never loads it. Silenced and
eliminated players are reminded to stay muted. Native Jitsi moderator privileges
are independent of app ownership. No game/room lifecycle command contacts the
call service, and no LiveKit integration or credentials are restored. The prior
calling notes below are historical.

# Current update — built-in calls removed

The user requested removal of the non-working call integration. LiveKit client,
server, controls and packages are removed. Online multiplayer remains available
with external voice chat. Game actions and room closure never depend on media
services. Regular hosts can manage their own rooms; global owner privileges stay
password-protected. Completed rooms support a conditional, idempotent Return Home
operation. Earlier calling and owner-only hosting notes below are historical.

# Rule decisions

## Approved Plus v2 — current for new games

The approved source is [PLUS_RULES_V2.md](PLUS_RULES_V2.md). This section overrides
conflicting older Plus assumptions below; Classic stays independent.

- Only new Plus games use `Killer`, `Silencer`, `Fixer`, `Analyst` and the new
  lineups. Exactly one Killer is required; Classic retains repeatable `Mafia`.
  `rulesVersion: 2` pins the new behavior. Assigned legacy seats/actions are never
  relabeled on reconnect. Legacy lineups/descriptions/resolution stay available
  through the frozen legacy engine, sharing existing phase and recovery systems.
- Night 1 is Godfather's direct attack, with the unlabeled pair excluded. Killer
  and Hitman have no attack choice then. Other eligible roles act simultaneously.
  Custom Plus without Godfather uses Killer fallback; Hitman requires both core
  Mafia roles, and Journalist requires Godfather for the guaranteed report.
- Godfather receives surviving non-Killer Mafia roles on Morning 1; that earned
  knowledge persists. Never add explicit Killer/Hitman identity notifications.
  The owner confirmed that the existing all-role game-over reveal remains.
- Killer death unlocks the one secret daytime bullet; subsequent morning or
  discussion allows firing. Self/Hitman are excluded. No immediate bullet victory
  check is added: normal night/final-vote checks remain. Public logs omit shooter.
- **Confirmed by owner:** Analyst may optionally inspect any prior actual vote
  elimination in any later discussion while alive. One use; only actual team is
  reported. Night/shot deaths and Judge-canceled vote-outs are excluded.
- **Confirmed by owner:** Fixer cancellation applies only to the selected voting
  round. A runoff clears the effect without refund. It is an irrevocable explicit
  command before the round closes, and never removes the target's voting duty.
- Silencer is a once-only night target on Town, effective for the next full
  discussion. Like other simultaneous night effects, it can apply if Silencer
  dies that night. Silence resets for subsequent discussions and never affects
  voting. Online source grants deny microphone while permitting camera. In
  Person shows an instruction; the app cannot physically mute people.
- Bodyguard has one personal vest, automatically blocking an attack on self only
  on Night 1. If intact, Night 2 onward may protect another from the following
  daytime shot. It does not block others' night attacks or personal later-night
  attacks. Any vest block destroys the vest, ahead of Doctor overlap. A dead
  Bodyguard cannot supply protection.
- Journalist has no action; Morning 1 reports Godfather plus two other surviving
  true Town once, if Journalist survives. There is no substitute Mafia candidate.
- Killer gets completed-round voter/target records earned while alive, including
  the round eliminating Killer. Dead Killer retains earned records but gains no
  future ability information. Canceled votes stay recorded as submitted, with no
  weights/cancellation flags. New Plus omits public aggregate totals to avoid
  exposing a hidden cancellation; Classic/legacy retain existing totals.
- No bonus investigation, automatic random target/vote, forced extra round, paid
  service, or change to owner/room/recovery authentication has been introduced.

## Owner and playing-style requirements (supersede earlier host-transfer and calling notes)

- One permanent Firebase account, designated in protected `config/owner`, alone
  creates/starts/administers games. Anonymous guests cannot administer. Recovery
  of a player seat does not grant owner rights; owner-seat transfers to guests
  are prohibited. The owner can participate normally.
- The owner selects immutable `playingStyle` at creation: `in-person` or `online`.
  Existing rooms without the field behave as In Person. Game rules are shared.
- Online uses optional LiveKit Cloud Build ($0, no card, hard caps) calls only in
  the lobby/discussion, with listener-first server tokens and server-side grants.
  No paid scheduler or service is introduced. In Person never initializes media.
- Calls also pause during morning/results/game over; these display phases do not
  grant publishing. Dead players are receive-only during discussion.
- A media control-service outage that prevents acknowledged revocation temporarily
  fails a phase transition closed; ordinary client/device errors do not prevent
  gameplay. See OWNER_AND_VIDEO.md for the explicit privacy/availability tradeoff.
- Owner and video infrastructure require configuration and deployed verification;
  no billing or live infrastructure changes are part of the local implementation.

## Historical v1 decisions (Plus conflicts superseded above)

The original specification remains in REQUIREMENTS.md. The following records
explain persisted v1 behavior and the independent Classic rules; they are not
current Plus v2 rules. Owner/account rules above also supersede host-seat transfer
privileges described in this historical record.

- Classic has exactly Godfather, regular Mafia, Detective, Doctor and Civilian. Internally Civilian is the `Town` role key. Recommended Classic Mafia count is floor(players/4), including one Godfather; one Detective, one Doctor, and remaining Civilians. Host can configure the five-role lineup independently.
- Classic highest night vote wins. Godfather breaks a tied highest total only when alive and personally voting for a tied target. If their target is not tied or they did not vote, randomize among tied highest targets, as when Godfather is dead. No missing-action fallback.
- Special roles are unique; regular Mafia and Civilian may repeat. Duplicate Doctors/Spies/etc. require ambiguous interactions and are rejected. A custom Hitman requires both Godfather and regular Mafia. A Plus game without Godfather uses collective regular Mafia killing from its first night.
- Self-votes are prohibited in both daytime rounds. Every tied candidate can select another tied player; no abstention or invented vote is needed.
- Detective and Spy may target themselves (not prohibited by the specification). Doctor may self-protect; Bodyguard and all attackers may not target themselves.
- During Plus takeover, Godfather can target any other living seat except known regular Mafia. Accountant is not disclosed through target eligibility. Godfather is not automatically told Accountant's identity.
- Bodyguard's active protection includes both their chosen target and themselves. Each attack consumes one vest if blocked, with Bodyguard checked before Doctor for overlapping protection. No vest is consumed on nights with no incoming protected attack. Last night's protection persists through that day's discussion; it resets at the next night.
- Unconfirmed submitted night actions still execute at the original deadline, as required by locking submitted decisions; absent actions do nothing. Declining an ability is a valid confirmed no-action choice. Night confirmation edits require reconfirmation.
- Journalist activation consumes the report even when no valid survivor composition exists. Judge activation consumes the cancellation even if Judge dies that night or voting produces no elimination. Reports themselves go only to surviving recipients.
- Anonymous killer option order is freshly shuffled each night and stable within that night. Option IDs encode a generation, not identities. Godfather's action target list is empty while selecting anonymously.
- Reveal acknowledgment has a fixed 20-second maximum so an absent player cannot block Night 1. Starting requires exactly the configured number of players.
- Host-assisted recovery deliberately trusts the host's out-of-band verification of request ID and person. This is documented in the interface. It never reveals roles to the host. Transferring the host seat is allowed after explicit host approval; the host privilege follows the seat.
- Emergency presence is based on authenticated server heartbeats: 12-second heartbeat interval, 60-second missing grace, 30-second connected window. Closing a tab is not immediately trusted as disconnection.
- Connected browsers estimate server clock offset from authenticated callable round trips. Authoritative deadlines remain backend-only regardless of local clock tampering.
- Firebase and Vercel infrastructure are retained; no Sites hosting migration. CSS is used directly instead of Tailwind. Legacy active rooms are not migrated because browser-authored roles/identities cannot establish the new security guarantees.

## Free-only deployment decision (supersedes earlier hosting/queue notes)

The user declined any plan upgrade and approved a free backend replacement. Trusted operations now run in a Vercel Node API, with Firebase Spark Auth/Firestore. Firebase Functions, Cloud Tasks, scheduled sweeps and the Functions codebase were removed. No billing setup is authorized. Timers reconcile original deadlines on authenticated requests, with browser deadline pulses and offline catch-up. This replaces background task scheduling; no always-on work runs while all browsers are closed. Server secrets remain mandatory for privileged validation and are kept only in Vercel, not public client configuration.

Firebase Admin's current jwks-rsa 4 dependency synchronously requires ESM-only jose, which fails under Vercel's runtime module loader even on Node 24. Scope an override to Firebase Admin's jwks-rsa 3.2.2 for compatible CommonJS imports. A regression test imports the Admin Auth/Firestore modules with Node's CommonJS-to-ESM bridging disabled. Runtime dependencies pass npm audit; revisit the override when the upstream loader compatibility issue is resolved.

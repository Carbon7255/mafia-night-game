# Rule decisions

These are implementation assumptions, not user-approved balance changes. The full original specification is retained in REQUIREMENTS.md. The later Classic request overrides the original fallback Classic description.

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

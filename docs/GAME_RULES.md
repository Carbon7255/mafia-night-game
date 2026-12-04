# Game rules — current v8

New Mafia Plus rooms use [the complete v8 rules](PLUS_RULES_V8.md).
The [role reference](ROLES.md) describes only current roles. Saved older rooms
retain their version-specific mechanics; historical rule files are not v8 rules.

## Shared play

A host creates a private room for 8–16 players, chooses its
mode/lineup, timers and playing style, and shares its six-character code or
invitation link. Guests join without registering. The room host can configure
and start their own game. Every player uses their own browser identity and unique room
display name. Names can change without changing seats. Save each private
recovery credential.

The host starts a full, valid room. Everyone privately views/hides their role.
The synchronized cycle is role reveal → night → morning → discussion → voting →
results → next night. In Person uses conversation at the table; Online uses
your preferred external call app. There is no in-game calling. Muting in the
external call is the player's responsibility.
Respect private phases, silence and elimination rules in that conversation.
Playing style stays fixed and does not change any game mechanics.

Night actions are simultaneous and editable until the server deadline. All confirmed actions start a five-second final countdown; an edit cancels it and requires reconfirmation. The original deadline always wins. Missing actions do nothing. Doctor cannot repeat their previous night's target.

Discussion has minimum/maximum durations. Before the minimum, early voting is forbidden. Afterwards all living players must agree to advance early. The maximum automatically begins voting. Every living player votes for another eligible living player and confirms; choices stay private until that round resolves. Completed rounds show voter→target pairs; Plus hides weights and totals, while Classic includes counts. The target timer can expire but never invents votes or skips them. A highest-total tie starts one tie-breaker among tied candidates. A second tie eliminates nobody. Self-votes are prohibited in both rounds.

Dead players cannot act or vote. Their own private view now includes all role
assignments, available through a personal Reveal all roles toggle. They must not
share this knowledge with living players. Town wins when all Mafia are dead; Mafia wins at parity or
majority. Normal checks run after night resolution and final daytime voting.
Mafia Plus v8 has no daytime bullet.

## Mafia Plus v8

Detective and Doctor are guaranteed Town. All Mafia receive different powerless
Town cover identities; those identities are removed from the actual Town pool.
Other Town roles are drawn randomly from the remaining pool, with Ordinary Town
filling extra seats. No daytime shooting. Bodyguard has one automatic personal
night vest. See [v8](PLUS_RULES_V8.md) for all roles, counts and voting details.

## Classic Mafia

Five roles only: Godfather, regular Mafia, Detective, Doctor, Civilian. Godfather and regular Mafia know each other and each cast one nighttime kill vote. No anonymous options, Hitman interactions, gun, or takeover. Mafia cannot target living Mafia teammates. Highest total wins; a living Godfather's voted target breaks a highest tie if it is among tied targets, otherwise randomly choose among highest ties. Missing votes do nothing.

Detective: Godfather appears Town, regular Mafia Mafia, everybody else Town. Doctor blocks night attacks, may self-protect, and may not repeat consecutive targets. Civilian has no nighttime power. All shared voting, recovery, timers, and team victory rules apply. There is no Mayor weighting or Judge cancellation in Classic.

See RECONNECTION.md for protected recovery/emergency workflows and DECISIONS.md for ambiguity resolutions.

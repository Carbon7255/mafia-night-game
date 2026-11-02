# Game rules

## Shared play

Create a private room for 8–16 players, choose a mode/lineup and timers, then share its six-character code. Every player uses their own browser identity and unique room display name. Names can change without changing seats. Save each private recovery credential.

The host starts a full, valid room. Everyone privately views/hides their role. The synchronized cycle is role reveal → night → morning → discussion → voting → results → next night. Players talk together in person or on their own voice call; built-in voice/text chat is not provided.

Night actions are simultaneous and editable until the server deadline. All confirmed actions start a five-second final countdown; an edit cancels it and requires reconfirmation. The original deadline always wins. Missing actions do nothing. Doctor cannot repeat their previous night's target.

Discussion has minimum/maximum durations. Before the minimum, early voting is forbidden. Afterwards all living players must agree to advance early. The maximum automatically begins voting. Every living player votes for another eligible living player and confirms; individual choices stay secret. The target timer can expire but never invents votes or skips them. A highest-total tie starts one tie-breaker among tied candidates. A second tie eliminates nobody. Self-votes are prohibited in both rounds.

Dead players can watch public game information and retain access to their own role/results but cannot act or vote. Victory is checked after every living-count change: Mafia wins at parity or majority, Town wins when no Mafia-aligned player remains.

## Mafia Plus

Use the exact 8–16 presets implemented in shared/model.ts and covered by tests. These are not statistical balance guarantees. Custom lineups must total the room size, include Mafia and an initial Town majority, and use technically compatible quantities. Bodyguard defaults to one vest below 12 players and two at 12–16.

Godfather, regular Mafia and Accountant are Mafia-aligned. Hitman, Detective, Doctor, Spy, Mayor, Journalist, Judge, Bodyguard and Civilian are Town-aligned. Hitman's investigation appearance never changes Town alignment.

Godfather selects an anonymous shuffled living regular Mafia/eligible Hitman option without seeing its submitted target. Only that killer's submitted attack executes. Regular Mafia submit independently and cannot target known Godfather/regular Mafia teammates. Hitman can select any other living player with their single bullet. Its bullet is spent only when selected and an attack executes, even if blocked; only Godfather then learns Hitman's identity. Hitman is removed from future killer options. Godfather does not initially know which anonymous option belongs to whom.

When all regular Mafia die, Godfather attacks directly starting the next night. Hitman loses its remaining attack ability. When Godfather dies first, regular Mafia collectively vote for a single target, see their teammates' target votes, and randomize among highest ties. Hitman permanently loses attack power. Accountant remains Mafia for parity even when other Mafia die.

After a regular Mafia death and Morning 3, Godfather may fire one daytime shot during discussion. The shot publicly reveals Godfather and is consumed even if blocked. Bodyguard blocks it; Doctor and Judge do not. Check victory immediately.

Accountant conceals one living Godfather/regular Mafia submitted visit from Spy, not another player's visit. Spy can observe Accountant's own concealment target. Accountant cannot conceal self, Hitman, or Town.

Detective receives private Mafia/Town appearance (Godfather Town, Hitman Mafia, other roles by alignment). Spy receives only a submitted visit, regardless of whether an attack was selected; Judge/Journalist visit nobody. Surviving investigators get results even if their observed target died that night.

Journalist has one non-visiting activation with at least five alive. If alive next morning, receive three shuffled other living names: one true Mafia and two true Town, including Hitman as Town. If impossible, no named report; death loses the report.

Bodyguard protects another player and self through night and following daytime discussion; each blocked attack spends one vest. It does not kill Bodyguard. Targets may repeat. Mayor's anonymous vote has weight two in both rounds. Judge's one night activation cancels the following day's final vote elimination, publicly showing who would have died, without identifying Judge. Activation is consumed even without an elimination. Civilian has no night power.

## Classic Mafia

Five roles only: Godfather, regular Mafia, Detective, Doctor, Civilian. Godfather and regular Mafia know each other and each cast one nighttime kill vote. No anonymous options, Hitman interactions, gun, or takeover. Mafia cannot target living Mafia teammates. Highest total wins; a living Godfather's voted target breaks a highest tie if it is among tied targets, otherwise randomly choose among highest ties. Missing votes do nothing.

Detective: Godfather appears Town, regular Mafia Mafia, everybody else Town. Doctor blocks night attacks, may self-protect, and may not repeat consecutive targets. Civilian has no nighttime power. All shared voting, recovery, timers, and team victory rules apply. There is no Mayor weighting or Judge cancellation in Classic.

See RECONNECTION.md for protected recovery/emergency workflows and DECISIONS.md for ambiguity resolutions.

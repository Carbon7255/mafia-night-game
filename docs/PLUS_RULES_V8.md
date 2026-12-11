# Mafia Plus v8 — current rules

New Mafia Plus rooms use v8. Classic is separate. Already assigned older rooms
retain their saved rules, roles, actions and deadlines; this update never
reassigns a live match. In Person and Online use the same rules. Online calls
take place in an external app; Mafia Night requests no camera or microphone.

## Teams and assignment

| Players | Mafia | Town |
| ------- | ----- | ---- |
| 8       | 2     | 6    |
| 9       | 2     | 7    |
| 10      | 3     | 7    |
| 11      | 3     | 8    |
| 12      | 4     | 8    |
| 13      | 4     | 9    |
| 14      | 5     | 9    |
| 15      | 5     | 10   |
| 16      | 6     | 10   |

- Exactly one Godfather; all other Mafia seats are Mafia.
- Detective and Doctor are guaranteed actual Town roles.
- Shuffle Spy, Mayor, Journalist, Judge, Bodyguard, Analyst, Heir, Lawyer,
  Interrogator and Informant. First draw a different cover for each Mafia.
  Draw remaining actual Town special roles from the rest; fill extra Town
  seats with Ordinary Town. Each special role appears at most once.
- Covers do not overlap actual Town roles. Detective, Doctor and Ordinary Town
  are not covers. All three new roles are eligible covers.
- Covers grant no abilities, resources or alternate investigation result.
  They are private to their Mafia holder and persist through reconnection.
- The public role pool lists possibilities, never the assigned Town lineup.
  No daytime shots, separate Killer, Hitman, Accountant, Silencer or Fixer.

## Night actions and reports

Night actions are simultaneous. Submit a choice or no action, then confirm.
All eligible confirmations start a five-second final countdown bounded by the
original night deadline. Changing a choice cancels that countdown and requires
confirmation again. The last valid complete submitted action executes at the
deadline even if unconfirmed; missing/incomplete actions do nothing. Merely
drafting or confirming no action never spends a one-use ability.

One-use night abilities are spent when the night resolves, even if their user
dies that night. Detective, Spy, Interrogator and Informant receive new private
reports only if they survive. Reports appear on their own game screen and remain
with their seat after reconnecting. Nobody else's private results are published.

## Roles

**Godfather — Mafia.** Knows the Mafia team. Appears Town to Detective and
Interrogator. Joins the same collective night attack as every other Mafia.
No extra attack, attacker selection, special tie-break or daytime bullet.

**Mafia — Mafia.** All living Mafia see teammates' draft night targets and
confirmation states in real time. Each chooses one living non-Mafia target.
Highest submitted total wins; highest ties are random. Missing choices do
nothing. Exactly one attack is attempted, regardless of team size. Spy sees
each member's individual submitted visit, even if a different target wins.

**Detective — Town.** Investigates one living player nightly, including self
and repeats. Godfather returns Town; Mafia and Heir return Mafia. Heir keeps
that appearance after inheriting. Everyone else returns Town. A dying target
can still be investigated if Detective survives.

**Doctor — Town.** Protects one living player, including self. Cannot repeat
the previous night's target. Blocks the Mafia attack. Doctor resolves before
Bodyguard, preserving their vest when both protections apply.

**Spy — Town.** Watches one living player's submitted visits, including self
and repeats. Reports both people visited by Interrogator. Lawyer visits their
client. Informant, Judge, Journalist, passive roles and unused abilities visit
nobody. A watched player dying does not erase the submitted visit.

**Mayor — Town.** Vote weighs two in both initial voting and runoff. The
extra weight remains secret; no night action.

**Journalist — Town.** Automatically receives one Morning 1 report if alive:
three shuffled other survivors, containing Godfather and two true Town players.
Heir may be included. No label identifies Godfather. No substitute candidate
or later report if the required composition is unavailable. No manual action.

**Judge — Town, once.** Activates at night to cancel the following day's final
voting elimination. Voting and any runoff still happen. Spent even if Judge
dies that night, voting ties, or nobody would be eliminated. Public results
announce cancellation without identifying Judge.

**Bodyguard — Town.** One personal vest automatically blocks one Mafia night
attack against self on any night. Doctor protection preserves the vest. No
target selection, confirmation, protection of others or replenishment.

**Analyst — Town, once.** At night, selects any player previously eliminated
by daytime voting. Spends the use at night resolution, even if Analyst dies.
If alive in the morning, privately learns true Mafia/Town alignment, not role.
Godfather returns Mafia; Heir returns Town. Night deaths and canceled eliminations
are ineligible. With no eligible elimination, Analyst has no night action.
This action makes no visit to a living player. Daytime is discussion and voting.

**Heir — Town.** While alive, automatically inherits the first Town teammate
killed on any day/night. Cannot choose another death or inherit twice. Always
reads Mafia to Detective and Interrogator, even after inheritance. Only remaining
powers transfer: spent uses stay spent, remaining vest and Doctor's previous
target restriction carry over. No reports, choices or ongoing protection are
copied. New powers begin after that death resolves, with no retroactive action
or missed Morning 1 report. Inheriting Ordinary Town gives no special power.

**Lawyer — Town, once.** At night chooses one other living player to save from
the following day's final voting elimination, including a runoff. Protection
expires before the next night. Cannot protect self or prevent night death.
Everyone still votes normally; no replacement player is eliminated. The use
is spent even if Lawyer/client dies that night, Judge cancels, or the client
would not have been eliminated. Spy sees the client visit.

**Interrogator — Town, once.** At night chooses two different living players
other than self. Privately learns only **Same team** or **Different teams**,
using Detective appearances: Godfather reads Town, Heir reads Mafia even after
inheritance. No team names or roles are disclosed. A complete pair spends the
use. Receive the report if alive, even if a selected player dies. Spy watching
Interrogator sees both selected names. No action saves the power.

**Informant — Town, once.** Activates at night without selecting or visiting
anyone. If alive after resolution, learns the number of actual living Mafia,
including Godfather if alive. Heir is Town and is excluded. Covers never alter
the count. No action saves the power; activation spends it even if Informant dies.

**Ordinary Town — Town.** No night power. Discuss, compare claims and vote.

## Daytime voting and victory

- Morning shows the public outcome and each player's own private reports.
- Discussion has configured minimum/maximum durations. After the minimum,
  unanimous living-player agreement can advance early; maximum advances automatically.
- Every living player votes for another eligible living player and confirms.
  Self-votes are prohibited. Choices stay private until that round resolves.
- Publish voter-to-target names after resolution. Plus hides vote weights and
  aggregate totals; Mayor's weight still determines the actual outcome.
- A highest tie starts one runoff among tied candidates. A second tie eliminates
  nobody. A voting timer never fabricates votes or silently skips missing voters.
  Existing unanimous disconnected-voter recovery remains available after its grace period.
- Judge cancels the final elimination. Lawyer protects only their chosen client;
  an actual saved client causes no death, inheritance or Analyst eligibility.
- Town wins when all Mafia die. Mafia wins when living Mafia equals or exceeds
  living Town. Check after night resolution and final daytime voting.
- Eliminated players cannot act/vote. Their personal role-reveal toggle is
  private; never share it with living players. All roles are revealed at game over.

## Persistence and hosting

Roles, covers, spent powers, reports, action pairs and protection persist on the
server. Refresh/recovery restores the existing phase/deadline without a new
assignment, extra use or timer reset. Recovery never grants owner privileges.
The backend validates targets and authorizes every action. Public projections
never expose secret selections, covers or living Town's team partitions.
Vercel Hobby and Firebase Spark remain the only required hosting services.

## Night Signal and anonymous whispers

New rooms in both modes include Night Signal. Everyone sees the same night
layout with a private instructions section. Players with an available role action
can save a valid choice or no action, then unlock an optional whisper directly.
They can compose before confirming; the existing night deadline still applies.
Players without an available action complete a small 3×3 circuit puzzle. Automatic
powers, spent one-use powers and Heir without an actionable inheritance use the
puzzle. Analyst uses the puzzle until a prior vote elimination becomes eligible.

- One anonymous whisper per living player each night. A prebuilt circuit loads
  immediately; earned access is for the current night and resets next night. It never grants role powers, votes, protection or verified information.
- Preset claims with living-player name slots only, including suspect, trust,
  connection, investigate and claimed-team messages. No custom text.
- Queue, edit or withdraw during night. Withdrawal preserves the earned use.
- At discussion start, publish all queued messages in one shuffled batch,
  including messages from players killed that night. No author, role, puzzle
  status, submission order or timestamps are public. Claims are explicitly
  unverified and may be true, mistaken or deliberate lies.
- Private earned access, queued claims and puzzles survive reconnection. Tile
  rotations stay on-device; the server validates a completed circuit. No writes
  per tap. Nothing requires completion or extends the existing night countdown.
- Eliminated players cannot earn access or submit new messages.
- New rooms opt into Night Signal and nighttime Analyst. Existing assigned
  matches keep their original mechanics and actions; start a new room to use this update.

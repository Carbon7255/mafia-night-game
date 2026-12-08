# Owner login and game management

## UI Studio — a navigable mock game

Sign in as owner, then choose **UI Studio** in the owner dashboard. No game needs
to be created or started. Select Mafia Plus or Classic, any current role and any
phase from lobby through game over. Previous/next controls let you work through
the screens in order. Open Role card, Game info, Rules, Private reports or Voting
results directly. Use scenarios for spent abilities/vests, inherited powers,
eliminated players, runoffs and earned/used whispers. Phone, tablet and available
canvas widths help review the layout; resize the actual browser to check viewport
media queries precisely.

The studio renders the live game's shared components with fictional in-memory
fixtures and a frozen clock. Selecting a different phase, role or scenario resets
the sample. Interaction is local only; no rooms, seats or real game actions are
created. The preview API verifies the Firebase ID token, current owner session
and designated owner UID. Anonymous users and regular hosts cannot access it.
This is a UI review environment, not a multiplayer engine simulation or code editor.

## Using the site

Open https://mafia-night-game.vercel.app/?owner=1 on your phone or computer.
Enter the owner password. No email or Google sign-in is required. The same
password opens the same owner dashboard on every device. Ordinary players and
hosts continue using guest identities, names, room codes, and seat recovery.

Choose Active Games or Closed Games. Refresh loads current room state; Load more
includes older pages. Naturally finished games appear under Closed Games as
Finished. Close Game ends a room for everyone after confirmation and keeps its
data. Delete Game requires a separate permanent-deletion confirmation and removes
the room, private/member documents, nested subcollections, and game state. A
minimal server-only code reservation prevents an old link ever binding to a
new room. It contains no player data. Interrupted cleanup appears as Deleting;
Retry Deletion safely resumes it. Other accounts, rooms and config are preserved.

Regular hosts use End Game in their own room. They cannot list all rooms,
change owner settings, close other rooms, or permanently delete rooms.

Settings → Change Password requires the current password and matching new
passwords (10–128 characters). Saving invalidates all earlier owner sessions,
including unexpired tokens and their refreshed descendants. Log in again on
each device with the new password. Logout ends the current device's session.

## Initial setup or administrator recovery

Only a verified administrator of Firebase project mafia-companion-7255 can
provision ownership. From any computer with project access, run firebase login
and then node scripts/setup-owner.mjs. The script checks existing ownership,
validates an existing permanent account, and asks for a hidden password. If no
owner exists it creates a dedicated account through the administrative API,
then atomically sets its UID and password configuration. It never designates
an arbitrary guest or exposes an owner-claim endpoint. Existing configuration
is protected by compare-and-swap. For administrator recovery only, explicitly
use node scripts/setup-owner.mjs --reset. Do not put passwords in command lines,
source files, environment files, Git, screenshots, or logs.

The existing Vercel server identity needs Cloud Datastore User and Firebase
Authentication Viewer. It signs custom Firebase tokens using the existing
private server credential. No Firebase user-administration role, paid scheduler,
Cloud Functions, or billing upgrade is needed. Keep Firebase Spark and Vercel
Hobby. Deploy app and firestore.rules together before configuring a password.

## Security and operation

Passwords are verified only on the server using Node scrypt, a random 256-bit
salt and constant-time comparison. Only a salted hash is stored in the
server-only config/ownerAuth document. Successful login issues a Firebase
custom token scoped to the designated owner UID and current session generation.
Firebase SDK session persistence stores tokens, never passwords. All commands
verify Firebase ID tokens; owner sessions also check the generation. Firestore
rules apply the same generation check to direct reads. All browser writes,
collection lists, password records, throttles, cleanup jobs and authoritative
game state remain denied. The dashboard receives allowlisted metadata from
the authenticated server, never private role/action/recovery data.

Login and current-password checks use transactional per-address limits of ten
attempts in each 15-minute window, shared across server instances. Only a
one-way hash of the address/window is stored. Attempt records can be removed
administratively after their expires date; no paid TTL service is enabled.
Close/delete use existing room leases and transactions,
stop deadlines, clear actions/recovery, notify indexed players, and prevent
reconnection or catch-up from reopening a room. Deletion is recursive and
retryable; large cleanup may require Retry Deletion after a request timeout.

In-game calling has been removed. Online players use their preferred external
call app; silenced and eliminated players are responsible for muting there.
Neither playing style requests microphone or camera access.

# Simple Jitsi group calls

Online games offer an optional Join Call panel in the lobby and discussion.
No API keys, server credentials, new accounts for players, or paid plans are
configured by Mafia Night. Jitsi's public free meet.jit.si service is used.
The person starting the meeting must sign in to Jitsi; subsequent participants
can join as guests. This sign-in is separate from the game's password-only
Owner Login. Starting the call as the game owner does not automatically give
that account Jitsi moderator privileges.

## Using the call

1. Create/join an Online game and select Join Call.
2. The meeting starter completes Jitsi sign-in in its panel. If a popup/cookie
   restriction interferes, use Open call in another tab and sign in there.
3. Everyone starts with microphone and camera off. Use Jitsi's controls to
   enable them. Audio-only is supported; devices remain optional.
4. Silenced and eliminated players see private instructions to stay muted.
   Muting is voluntary and remains the player's responsibility. A Jitsi meeting
   moderator can mute through its participants menu or mute-everyone control.
   There is no automatic promotion based on app owner/host status.
5. The embedded call is disposed during private phases, leaving the game screen,
   ending the game or closing the room. If you opened another call tab, mute or
   leave it yourself. The app cannot control that separate tab or other clients.
6. Leave Call ends only your call connection. It never ends or modifies the game.

The shared meeting name includes a random immutable host-seat identifier, so
members of the same game use the same meeting after reconnection and short room
codes alone cannot guess the call. Treat the meeting link as private. Jitsi is
an independent public meeting service; its authentication/moderation rules apply.
The app supplies only display names and the meeting identifier, never Firebase
ID tokens, roles, actions, votes, owner passwords or recovery credentials.

In Person never loads the Jitsi script or requests devices. Call load failures
show Retry Call and the separate-tab fallback. They never affect game commands,
room closure or recovery; there are no server-side media locks or media grants
for calling. Existing lifecycle leases remain for close/delete coordination.

The approved Classic/Plus game engine is unchanged. Only the voluntary calling
interface and its reminders changed. Owner and room-management instructions are
in OWNER_LOGIN.md.

Official references:
- https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-iframe/
- https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-iframe-commands/
- https://jitsi.org/blog/authentication-on-meet-jit-si/

# Current owner login

Owner access now uses one password, without email. Regular guests may host their
own rooms. Follow [OWNER_LOGIN.md](OWNER_LOGIN.md) for current setup, password
changes, dashboard management, and administrator recovery. The email/owner-only
host instructions below describe the earlier implementation and are superseded.
The LiveKit setup section still applies.

# Private owner and free online calling

Mafia Night has one designated owner. All other players join private rooms with
anonymous Firebase sessions, a six-character room code or an invitation link.
There are no public room listings, registration flow, or matchmaking.

## Initial owner setup (no passwords in source code)

1. In your existing Firebase project, open Authentication → Sign-in method.
   Keep Anonymous enabled for guests. Enable Email/Password (not email-link).
2. In Authentication → Users, choose Add user. Create your own account with an
   email address you control and a strong, unique password. Copy its Firebase
   **UID**, not its email, display name, or password.
3. In Firestore Console, create the document **config/owner**. Add one string
   field named **uid** containing that exact UID. Use only a permanent account;
   never designate an anonymous guest. Console access is protected by your
   Firebase/Google project administration, independent of browser game rules.
   There is deliberately no public “claim owner” or setup endpoint.
4. Deploy the supplied Firestore rules and the application together. The rules
   deny all browser game writes, including owner writes and changes to the owner
   configuration. The owner can read their own designation; guests cannot.
5. The API now checks revoked/disabled Firebase tokens as well as their
   signature. Give the existing Vercel service identity the **Firebase
   Authentication Viewer** role in addition to its existing **Cloud Datastore
   User** role. Do not grant Owner/Editor. Both roles are for server operation;
   no billing upgrade is required. Never expose its JSON credential to browsers.
6. Open the site, choose **Owner sign-in** in the footer, and sign in. Create
   Game and setup controls appear only for this account. The API independently
   verifies the UID against config/owner for create, start, recovery approval,
   and emergency administration. Anonymous tokens cannot administer even if
   someone accidentally designates an anonymous UID.

The owner occupies one of the 8–16 seats and plays normally. Sign in with the
same owner account on another device to restore the owner seat. A guest cannot
take that seat through a recovery credential or host-assisted transfer. Guest
seat recovery continues to rotate credentials and revoke the old controller.
Administration belongs to the account and does not follow a transferred seat.
Changing the designated owner is an intentional Console operation; finish active
games first. Use Firebase's account/password recovery or the Console if you lose
owner account access. There is no fallback based on a room code or name.

Before starting, the owner can choose **Close lobby & start over** to end an
unstarted lobby and return directly to fresh game setup. Guests can choose
**Leave this lobby** to release their own seat. Both actions revoke applicable
online media before changing state. Closing never reveals unassigned roles.
These controls are unavailable after the match starts; leaving the game screen
then preserves the existing seat for reconnection.

## Playing style

Choose **In Person** or **Online** in the first Create Game step. Both support
Classic and Plus with the same engine, roles, timers, voting, and victory rules.
The style is stored in settings and there is no command that changes it.

In Person uses only devices for game actions. It never loads the LiveKit browser
bundle, connects to a media service, or asks for camera/microphone access.

Online offers an optional call in the lobby and daytime discussion. Players
initially join as listeners with devices off, then may independently enable their
microphone or camera. Audio-only is supported. Device denial and client network
failure show a call-local error; the game, voting, and recovery remain usable.
Eliminated players can listen/watch but cannot publish audio, video, or data.
In approved Plus v2, Silencer's target receives camera-only publishing for the
entire applicable discussion: microphone publishing is denied on LiveKit even
after recovery/reconnect. Voting is unaffected. In-Person players receive a
private instruction not to speak, without initializing any media infrastructure.
Calls disconnect during reveal, night, morning, voting, results, and game over.
Rejoining requests a new token and server permission for the actual phase and
current seat controller. Device choices are kept only in the mounted call
component; a fresh page starts with devices off.

Invitation links use `?room=ABC234`. They grant permission to request a lobby seat,
not administration or access to private state. Keep invitations and room codes
private. A link never contains a recovery credential.

## LiveKit setup — $0, hard caps, no payment method

The only supported production video service is **LiveKit Cloud Build**, the
ongoing free plan. Do not select Ship/Scale, enter a payment method, activate a
trial of a paid plan, or enable paid overages. No recording, egress, agents,
telephony, or paid scheduler is used. Vercel stays Hobby and Firebase stays Spark.

1. Create a LiveKit Cloud account without a credit card and select Build ($0).
2. In its project settings, copy the secure WebSocket URL and create API keys.
3. In Vercel's private server environment settings add `LIVEKIT_URL`,
   `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and `LIVEKIT_FREE_PLAN=build`.
   Never use VITE_ prefixes. Redeploy after setting the variables.
4. Confirm the project still shows Build and has no billing/payment method.
   The opt-in variable records this deployment requirement; the application
   cannot independently inspect or prevent changes to your LiveKit billing plan.
5. Verify on separate devices: lobby audio/video, camera denial with audio-only,
   silent private phases, dead-player listening, recovery and old-device denial.

LiveKit currently lists 5,000 WebRTC participant minutes, 50 GB downstream data,
and 100 concurrent connections on Build. Allowances are shared across free
projects and capped. 16 connected players for an hour consume 960 participant
minutes; video bandwidth may hit its cap sooner. Tiles use low-resolution video,
adaptive subscriptions, and simulcast to reduce bandwidth. The call disconnects
in private phases and has short empty-room timeouts. When a free limit is reached,
calling becomes unavailable; continue the game without upgrading.

Official sources (checked November 2, 2026):
- [Pricing](https://livekit.com/pricing)
- [Free-plan hard caps](https://docs.livekit.io/deploy/admin/quotas-and-limits/)
- [Server permissions and token revocation](https://docs.livekit.io/frontends/reference/tokens-grants/)

## Media authorization and failure behavior

Tokens are signed on the authenticated backend, scoped to one generation-specific
room and one seat/controller identity, and expire after 60 seconds. Initial tokens
always prohibit publishing, data publishing, and metadata edits. An authenticated
mediaReady request after connection grants camera/microphone publishing only to a
living player in the lobby/discussion. Screen sharing is not granted. No role,
action, vote, or recovery secret is sent to LiveKit.

Online commands and media grants share a Firestore lease. Before a transition out
of an open call, a daytime shot, or a seat transfer, the backend removes every
known controller with an explicit token-revocation cutoff and deletes the old
media room. This happens before committing game state, outside retryable game
transactions. Room generations isolate subsequent phases; controller-specific
identities isolate recovery. LiveKit Cloud is required because self-hosted
LiveKit does not invalidate cached JWTs after permission changes/removal.
Presence-only heartbeats avoid lease writes; a transaction-time guard still
requires acknowledged call revocation before crossing a discussion boundary.

Client connection/device failure does not block gameplay. Missing media setup
also permits gameplay without calling. If a configured media server's control
API cannot acknowledge revocation at a private-phase boundary, that transition
fails closed and can be retried rather than claiming microphones are silenced.
This is a privacy safeguard for a control-service outage, distinct from a
player's failed call connection. Never remove live media credentials mid-game.
As with existing game deadlines, phase reconciliation happens on authenticated
requests; there is no background paid worker. A closed game screen does not
reset timers. Remaining call participants cannot observe a new private phase
until the server has revoked the preceding call.

The media lease lasts 60 seconds (longer than Vercel's 30-second function limit).
Its lease ID is rechecked in gameplay transactions and release is conditional;
concurrent callers retry rather than granting against an older phase. Locks and
the full game state are never browser-readable. No emulator test contacts a
production media service; media control and token policy have isolated tests.

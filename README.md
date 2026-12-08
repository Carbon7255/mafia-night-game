# Mafia Night — free-plan edition

A fresh Mafia Plus and Classic Mafia game for 8–16 friends. The web app and trusted game API run on **Vercel Hobby**. Player identities and persistent game state use **Firebase Spark**. No Blaze upgrade, Firebase Cloud Functions, Cloud Tasks, paid scheduler, or billing account is required by this code.

New Mafia Plus matches use [v8 rules](docs/PLUS_RULES_V8.md): randomized Town roles,
unique private Mafia cover identities, no daytime shooting, and one automatic
personal Bodyguard vest. Lawyer, Interrogator and Informant are one-use Town
roles and may instead be assigned as powerless Mafia disguises. Detective and
Doctor are guaranteed actual Town roles; other assigned roles remain hidden.
Mafia totals: 8–9 players → 2; 10–11 → 3; 12–13 → 4; 14–15 → 5; 16 → 6.
One Godfather, all other Mafia seats named Mafia. All living Mafia collectively
choose one night kill; highest total wins and ties are random.

New rooms also include **Night Signal**: inactive night players earn one anonymous
whisper through a circuit puzzle; players who save a role choice get direct
access. Preset player claims publish together at discussion, unverified. Analyst
now inspects previous vote eliminations at night, reporting next morning if alive.

See [game rules](docs/GAME_RULES.md) and the [role reference](docs/ROLES.md).
Classic remains separate. Saved older matches retain their pinned mechanics.
Resolved ballots show who voted for whom; Plus hides weights/counts and Classic
includes counts. Eliminated players retain their private role-reveal toggle.

The owner dashboard includes **UI Studio**, a navigable mock game for reviewing
every phase and current role without creating a room. It uses the actual game UI
with fictional players; controls cannot affect live games.

Owner access uses a single password across devices. Regular hosts create and
manage their own rooms without passwords; the owner dashboard can close or
permanently delete any room. See [owner login and management](docs/OWNER_LOGIN.md).
Online multiplayer uses your preferred external call app. In-game video/audio
calling has been removed; Mafia Night never loads a meeting service or requests
camera/microphone access. Silenced and eliminated players must stay muted in
their external call.

Free plans have usage limits; this is intended for personal party games, not unlimited public traffic. Keep the accounts on Hobby and Spark. If their quotas are exhausted, service can stop until the quotas reset; do not enable paid overages to resolve this.

## Publish to your existing Vercel project

Repository: `Carbon7255/mafia-night-game` · Vercel project: `mafia-night-game` · Firebase project: `mafia-companion-7255`.

The repository includes the API at `api/game.ts`. Vercel deploys it with the frontend automatically. Build command: `npm run build`; output: `dist`; Node: 24.x. The SPA rewrite excludes `/api/` so game commands reach the real server.

There are two one-time Firebase prerequisites:

1. Enable **Anonymous** under Firebase Console → Authentication → Sign-in method. This gives every browser an authenticated identity; it does not make game secrets public.
2. Give the Vercel server a private Firebase credential. Prefer a dedicated Google service account with **Cloud Datastore User** and **Firebase Authentication Viewer** roles on this project. Create a JSON key and add the entire JSON as **FIREBASE_SERVICE_ACCOUNT_JSON** in Vercel → mafia-night-game → Settings → Environment Variables. Add **FIREBASE_PROJECT_ID=mafia-companion-7255**. Store the credential only in Vercel's private environment settings, never in GitHub or chat. Do not prefix server credentials with `VITE_`.

Keep **VITE_USE_EMULATORS=false** in Vercel (or unset it). Public Firebase web settings already default to the existing project. Do not copy `.env.local` to Vercel; it is for local demo emulators only.

Before allowing play, deploy the supplied security rules:

```sh
npx firebase deploy --only firestore:rules --project mafia-companion-7255
```

These rules deliberately block the old browser-authoritative `rooms` collection. Coordinate this rollout with no old game running. The new API writes `gamesV2` and restricted `roomsV2` projections. Old games are not migrated.

Redeploy Vercel after adding the private environment variables. Then open [the existing site](https://mafia-night-game.vercel.app), create a room, join using separate browsers, and save each recovery credential. A missing server credential produces an explicit setup error, not fake gameplay.

## Local development (no private credential needed)

Install Node 24 and Java 21 or newer. In this folder:

```sh
npm ci
```

Copy `.env.example` to `.env.local`. Open three terminals in this folder:

```sh
npm run emulators -- --only auth,firestore
```

```sh
npm run dev:api
```

```sh
npm run dev
```

Open Vite's local URL, usually http://localhost:5173. The local API only connects to the `demo-mafia-night` emulators. Tabs in one browser profile share a seat; separate browser profiles represent independent players. Emulator state is disposable unless exported.

## Checks

```sh
npm test
npm run build
npm run test:emulator
npm audit --omit=dev
```

The emulator suite starts the same HTTP API used on Vercel and tests real anonymous sessions, eight-player games, both modes through victory, recovery, request authentication, Firestore privacy, offline deadline catch-up, and heartbeat write reduction. It never uses the live Firebase project. Stop existing emulator servers before running it.

## How free-plan timers work

All deadlines are written and checked on the server. Browsers display them and send an authenticated heartbeat at phase deadlines, plus a regular heartbeat during active games. The server alone decides whether time expired and resolves the phase transactionally. Unchanged public/private projections are not rewritten on heartbeats.

There is no always-on paid worker. If every browser closes, the next request reconciles all elapsed phases using their original deadlines, stopping at mandatory voting. Rejoining never restarts timers or invents missing actions/votes. This is an intentional free-plan deployment design.

[Architecture](docs/ARCHITECTURE.md) · [Game rules](docs/GAME_RULES.md) · [Recovery](docs/RECONNECTION.md) · [Decisions](docs/DECISIONS.md) · [Progress](docs/PROGRESS.md)

Official quota details: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Firestore free quota](https://firebase.google.com/docs/firestore/quotas).

## Previously verified deployment

The existing project is at https://mafia-night-game.vercel.app. Earlier game and
recovery verification is recorded in docs/PROGRESS.md. Owner-only access and
online calling are local changes until deployed and configured; their live
behavior has not been verified against your accounts.

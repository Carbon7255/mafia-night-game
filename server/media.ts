import { createHash } from "node:crypto";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import type { Game, Player } from "../shared/model.js";
import { GameError } from "./errors.js";

export function callOpen(g: Game) {
  return (
    g.settings.playingStyle === "online" &&
    (g.phase === "lobby" || g.phase === "discussion")
  );
}
export function mayPublish(g: Game, p: Player) {
  return callOpen(g) && p.alive;
}
export function maySpeak(g: Game, p: Player) {
  return (
    mayPublish(g, p) &&
    !(
      g.settings.mode === "plus" &&
      g.rulesVersion === 2 &&
      g.phase === "discussion" &&
      g.silenced === p.id
    )
  );
}
export function mediaRoom(g: Game) {
  return `mafia-${g.code}-${g.created}-${g.version}`;
}
export function mediaIdentity(p: Player) {
  return `${p.id}-${createHash("sha256").update(p.uid).digest("hex").slice(0, 20)}`;
}
function configuration() {
  const url = process.env.LIVEKIT_URL;
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  // Cloud revocation is required. Self-hosted LiveKit doesn't revoke cached JWTs.
  // Opt in only after choosing the free, hard-capped Build plan without billing.
  if (!url || !key || !secret || process.env.LIVEKIT_FREE_PLAN !== "build")
    throw new GameError(
      "unavailable",
      "Online calling is not configured. You can continue playing without the call.",
    );
  const parsed = new URL(url);
  if (
    parsed.protocol !== "wss:" ||
    !parsed.hostname.endsWith(".livekit.cloud") ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parsed.pathname !== "/"
  )
    throw new GameError(
      "unavailable",
      "Use the secure LiveKit Cloud URL for the free Build project.",
    );
  return { url, key, secret };
}
export function mediaConfigured() {
  try {
    configuration();
    return true;
  } catch {
    return false;
  }
}
function service() {
  const config = configuration();
  return new RoomServiceClient(
    config.url.replace("wss:", "https:"),
    config.key,
    config.secret,
    { requestTimeout: 3, failover: false },
  );
}
function missing(error: unknown) {
  return (error as { code?: string })?.code === "not_found";
}

// Called while holding the same room lease as all gameplay and token requests,
// BEFORE a transition/death/transfer is committed. Revoke disconnected identities
// too, so cached/refreshed tokens can't reconnect with an earlier grant.
export async function closeMedia(g: Game) {
  if (!callOpen(g) || !mediaConfigured()) return;
  const api = service();
  const room = mediaRoom(g);
  const cutoff = BigInt(Math.floor(Date.now() / 1000) + 1);
  await Promise.all(
    g.players.map(async (p) => {
      try {
        await api.removeParticipant(room, mediaIdentity(p), {
          revokeTokenTs: cutoff,
        });
      } catch (error) {
        if (!missing(error)) throw error;
      }
    }),
  );
  try {
    await api.deleteRoom(room);
  } catch (error) {
    if (!missing(error)) throw error;
  }
}
export async function revokeMediaSeat(g: Game, p: Player) {
  if (!callOpen(g) || !mediaConfigured()) return;
  try {
    await service().removeParticipant(mediaRoom(g), mediaIdentity(p), {
      revokeTokenTs: BigInt(Math.floor(Date.now() / 1000) + 1),
    });
  } catch (error) {
    if (!missing(error)) throw error;
  }
}

export async function issueMediaToken(g: Game, p: Player) {
  if (!callOpen(g))
    throw new GameError(
      "failed-precondition",
      "The call is paused for this phase.",
    );
  const config = configuration();
  const api = service();
  await api.createRoom({
    name: mediaRoom(g),
    maxParticipants: g.settings.size,
    emptyTimeout: 60,
    departureTimeout: 20,
  });
  const token = new AccessToken(config.key, config.secret, {
    identity: mediaIdentity(p),
    name: p.name,
    ttl: 60,
  });
  // Always connect as a listener. Only a second authenticated request, after
  // connection, can promote this participant using the current server state.
  token.addGrant({
    roomJoin: true,
    room: mediaRoom(g),
    canSubscribe: true,
    canPublish: false,
    canPublishData: false,
    canUpdateOwnMetadata: false,
  });
  return { token: await token.toJwt(), url: config.url, version: g.version };
}

export async function grantMedia(g: Game, p: Player) {
  if (!callOpen(g))
    throw new GameError(
      "failed-precondition",
      "The call is paused for this phase.",
    );
  await service().updateParticipant(mediaRoom(g), mediaIdentity(p), {
    name: p.name,
    permission: {
      canSubscribe: true,
      canPublish: mayPublish(g, p),
      canPublishData: false,
      canUpdateMetadata: false,
      canPublishSources: maySpeak(g, p) ? [1, 2] : [1],
    }, // camera and microphone; no screen sharing
  });
  return {
    canPublish: mayPublish(g, p),
    canSpeak: maySpeak(g, p),
    version: g.version,
  };
}

import { afterEach, describe, expect, it, vi } from "vitest";
import { defaults, newGame, newPlayer, type Phase } from "../shared/model";
const mocks = vi.hoisted(() => ({
  createRoom: vi.fn(async () => ({})),
  removeParticipant: vi.fn(async () => {}),
  deleteRoom: vi.fn(async () => {}),
  updateParticipant: vi.fn(async () => ({})),
}));
vi.mock("livekit-server-sdk", async (original) => ({
  ...(await original<typeof import("livekit-server-sdk")>()),
  RoomServiceClient: class {
    createRoom = mocks.createRoom;
    removeParticipant = mocks.removeParticipant;
    deleteRoom = mocks.deleteRoom;
    updateParticipant = mocks.updateParticipant;
  },
}));
import { TokenVerifier } from "livekit-server-sdk";
import {
  callOpen,
  closeMedia,
  grantMedia,
  issueMediaToken,
  mayPublish,
  mediaIdentity,
  mediaRoom,
  revokeMediaSeat,
} from "../server/media";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
function fixture() {
  const p = newPlayer("seat", "uid", "Player", 1000);
  return newGame("ABC234", p, { ...defaults, playingStyle: "online" }, 1000);
}
function configure() {
  vi.stubEnv("LIVEKIT_URL", "wss://test.livekit.cloud");
  vi.stubEnv("LIVEKIT_API_KEY", "test-key");
  vi.stubEnv("LIVEKIT_API_SECRET", "test-secret-never-a-real-credential");
  vi.stubEnv("LIVEKIT_FREE_PLAN", "build");
}
describe("server media policy", () => {
  it("leaving a lobby revokes only the departing controller without deleting the other players' call", async () => {
    configure();
    const g = fixture();
    const p = g.players[0];
    await revokeMediaSeat(g, p);
    expect(mocks.removeParticipant).toHaveBeenCalledTimes(1);
    expect(mocks.removeParticipant).toHaveBeenCalledWith(
      mediaRoom(g),
      mediaIdentity(p),
      { revokeTokenTs: expect.any(BigInt) },
    );
    expect(mocks.deleteRoom).not.toHaveBeenCalled();
  });
  it("Silencer removes microphone publishing for the entire discussion while preserving optional camera", async () => {
    configure();
    const g = fixture();
    g.phase = "discussion";
    g.silenced = g.players[0].id;
    const result = await grantMedia(g, g.players[0]);
    expect(result.canPublish).toBe(true);
    expect(result.canSpeak).toBe(false);
    expect(mocks.updateParticipant).toHaveBeenLastCalledWith(
      mediaRoom(g),
      mediaIdentity(g.players[0]),
      expect.objectContaining({
        permission: expect.objectContaining({
          canPublish: true,
          canPublishSources: [1],
        }),
      }),
    );
    g.settings.mode = "classic";
    expect((await grantMedia(g, g.players[0])).canSpeak).toBe(true);
  });
  it.each(["plus", "classic"] as const)(
    "%s uses the same phase and life permissions",
    (mode) => {
      const g = fixture();
      g.settings.mode = mode;
      for (const phase of [
        "lobby",
        "reveal",
        "night",
        "morning",
        "discussion",
        "voting",
        "results",
        "over",
      ] as Phase[]) {
        g.phase = phase;
        expect(callOpen(g)).toBe(["lobby", "discussion"].includes(phase));
        expect(mayPublish(g, g.players[0])).toBe(callOpen(g));
        g.players[0].alive = false;
        expect(mayPublish(g, g.players[0])).toBe(false);
        g.players[0].alive = true;
      }
    },
  );
  it("in-person games never call a media service even with credentials present", async () => {
    configure();
    const g = fixture();
    g.settings.playingStyle = "in-person";
    await closeMedia(g);
    await expect(issueMediaToken(g, g.players[0])).rejects.toThrow("paused");
    expect(mocks.createRoom).not.toHaveBeenCalled();
    expect(mocks.removeParticipant).not.toHaveBeenCalled();
  });
  it("issues a signed short-lived room-scoped listener token without admin or publishing grants", async () => {
    configure();
    const g = fixture();
    const access = await issueMediaToken(g, g.players[0]);
    const claims = await new TokenVerifier(
      "test-key",
      "test-secret-never-a-real-credential",
    ).verify(access.token);
    expect(claims.video).toMatchObject({
      room: mediaRoom(g),
      roomJoin: true,
      canPublish: false,
      canSubscribe: true,
      canPublishData: false,
    });
    expect(claims.video?.roomAdmin).toBeUndefined();
    const payload = JSON.parse(
      Buffer.from(access.token.split(".")[1], "base64url").toString(),
    );
    expect(payload.exp - payload.nbf).toBeLessThanOrEqual(60);
    expect(payload.sub).toBe(mediaIdentity(g.players[0]));
  });
  it("enforces spectator permissions at LiveKit, including camera and data", async () => {
    configure();
    const g = fixture();
    g.phase = "discussion";
    g.players[0].alive = false;
    await grantMedia(g, g.players[0]);
    expect(mocks.updateParticipant).toHaveBeenCalledWith(
      mediaRoom(g),
      mediaIdentity(g.players[0]),
      expect.objectContaining({
        permission: expect.objectContaining({
          canPublish: false,
          canPublishData: false,
          canSubscribe: true,
        }),
      }),
    );
    g.players[0].alive = true;
    await grantMedia(g, g.players[0]);
    expect(mocks.updateParticipant).toHaveBeenLastCalledWith(
      mediaRoom(g),
      mediaIdentity(g.players[0]),
      expect.objectContaining({
        permission: expect.objectContaining({
          canPublish: true,
          canPublishSources: [1, 2],
        }),
      }),
    );
  });
  it("revokes even disconnected cached identities with an explicit cutoff before deleting the call", async () => {
    configure();
    const g = fixture();
    await closeMedia(g);
    expect(mocks.removeParticipant).toHaveBeenCalledWith(
      mediaRoom(g),
      mediaIdentity(g.players[0]),
      { revokeTokenTs: expect.any(BigInt) },
    );
    expect(mocks.removeParticipant.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.deleteRoom.mock.invocationCallOrder[0],
    );
    const old = mediaIdentity(g.players[0]);
    g.players[0].uid = "recovered";
    expect(mediaIdentity(g.players[0])).not.toBe(old);
    const oldRoom = mediaRoom(g);
    g.version++;
    expect(mediaRoom(g)).not.toBe(oldRoom);
  });
  it("fails closed if revocation fails", async () => {
    configure();
    const g = fixture();
    mocks.removeParticipant.mockRejectedValueOnce(Error("offline"));
    await expect(closeMedia(g)).rejects.toThrow("offline");
    expect(mocks.deleteRoom).not.toHaveBeenCalled();
  });
  it("rejects private-phase requests and unconfigured or non-free service settings", async () => {
    const g = fixture();
    await expect(issueMediaToken(g, g.players[0])).rejects.toThrow(
      "not configured",
    );
    configure();
    vi.stubEnv("LIVEKIT_FREE_PLAN", "ship");
    await expect(issueMediaToken(g, g.players[0])).rejects.toThrow(
      "not configured",
    );
    configure();
    vi.stubEnv("LIVEKIT_URL", "ws://localhost:7880");
    await expect(issueMediaToken(g, g.players[0])).rejects.toThrow("secure");
    configure();
    g.phase = "night";
    await expect(grantMedia(g, g.players[0])).rejects.toThrow("paused");
  });
});

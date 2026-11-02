import { it, expect, vi, afterEach, beforeEach } from "vitest";
const mocks = vi.hoisted(() => {
  const user = {
    uid: "guest-uid",
    getIdToken: vi.fn(async () => "test-id-token"),
  };
  const auth: {
    currentUser: typeof user | null;
    authStateReady: ReturnType<typeof vi.fn>;
  } = { currentUser: null, authStateReady: vi.fn(async () => {}) };
  return {
    user,
    auth,
    persist: vi.fn(async () => {}),
    signIn: vi.fn(async () => {
      auth.currentUser = user;
      return { user };
    }),
  };
});
vi.mock("firebase/app", () => ({ initializeApp: () => ({}) }));
vi.mock("firebase/auth", () => ({
  getAuth: () => mocks.auth,
  setPersistence: mocks.persist,
  indexedDBLocalPersistence: {},
  signInAnonymously: mocks.signIn,
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  connectAuthEmulator: vi.fn(),
}));
vi.mock("firebase/firestore", () => ({
  getFirestore: () => ({}),
  connectFirestoreEmulator: vi.fn(),
}));
beforeEach(() => {
  vi.resetModules();
  mocks.auth.currentUser = null;
  vi.clearAllMocks();
  vi.stubGlobal("navigator", { locks: undefined });
});
afterEach(() => vi.unstubAllGlobals());
it("a game command waits for automatic guest sign-in and sends its token", async () => {
  const fetch = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(
        JSON.stringify({ result: { code: "ABC234", serverNow: Date.now() } }),
        { headers: { "content-type": "application/json" } },
      ),
  );
  vi.stubGlobal("fetch", fetch);
  const { command } = await import("../src/app/firebase");
  const result = await command({ op: "join", code: "ABC234", name: "Guest" });
  expect(result.code).toBe("ABC234");
  expect(mocks.signIn).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][1]?.headers).toMatchObject({
    Authorization: "Bearer test-id-token",
  });
});
it("concurrent bootstrap calls share one guest identity request", async () => {
  const { initializeIdentity } = await import("../src/app/firebase");
  const [a, b] = await Promise.all([
    initializeIdentity(),
    initializeIdentity(),
  ]);
  expect(a.uid).toBe(b.uid);
  expect(mocks.signIn).toHaveBeenCalledTimes(1);
});
it("a disabled provider produces an actionable free-setup error and can retry after it is enabled", async () => {
  mocks.signIn.mockRejectedValueOnce(
    Object.assign(new Error("configuration-not-found"), {
      code: "auth/configuration-not-found",
    }),
  );
  const { initializeIdentity } = await import("../src/app/firebase");
  await expect(initializeIdentity()).rejects.toThrow("Anonymous sign-in");
  expect((await initializeIdentity()).uid).toBe("guest-uid");
});
it("non-JSON API failures have a readable error instead of a JSON parsing exception", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response("A server error has occurred", {
          status: 500,
          headers: { "content-type": "text/plain" },
        }),
    ),
  );
  const { command } = await import("../src/app/firebase");
  await expect(command({ op: "create" })).rejects.toThrow(
    "server is temporarily unavailable",
  );
});

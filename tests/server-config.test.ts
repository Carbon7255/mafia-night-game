import { it, expect, vi, afterEach } from "vitest";
import { adminServices } from "../server/admin";
afterEach(() => vi.unstubAllEnvs());
it("production refuses emulator configuration", () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8085");
  expect(() => adminServices()).toThrow("Emulators must never");
});
it("production does not fall back to developer credentials or public web API keys", () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("FIRESTORE_EMULATOR_HOST", "");
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "");
  expect(() => adminServices()).toThrow(
    "Add the private FIREBASE_SERVICE_ACCOUNT_JSON",
  );
});
it("server credentials must belong to the configured project", () => {
  vi.stubEnv("FIRESTORE_EMULATOR_HOST", "");
  vi.stubEnv("FIREBASE_PROJECT_ID", "mafia-companion-7255");
  vi.stubEnv(
    "FIREBASE_SERVICE_ACCOUNT_JSON",
    JSON.stringify({ project_id: "some-other-project" }),
  );
  expect(() => adminServices()).toThrow("does not match");
});

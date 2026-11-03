import { expect, it } from "vitest";
import { passwordRecord, passwordMatches } from "../server/owner-auth";
it("passwords are salted, verified on the server, and never stored as plaintext", async () => {
  const password = "test-only-" + crypto.randomUUID();
  const a = await passwordRecord(password),
    b = await passwordRecord(password);
  expect(a.hash).not.toBe(b.hash);
  expect(a.session).not.toBe(b.session);
  expect(JSON.stringify(a)).not.toContain(password);
  expect(await passwordMatches(password, a)).toBe(true);
  expect(await passwordMatches("incorrect", a)).toBe(false);
  expect(await passwordMatches(undefined, a)).toBe(false);
  expect(await passwordMatches("x".repeat(129), a)).toBe(false);
});
it("password policy bounds hashing inputs", async () => {
  await expect(passwordRecord("short")).rejects.toThrow("10 and 128");
  await expect(passwordRecord("x".repeat(129))).rejects.toThrow("10 and 128");
});

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { meetingName, callReminder } from "../src/app/jitsi";
beforeEach(() => {
  vi.resetModules();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("call rooms are stable for a recovered host seat and isolated from reused short codes", () => {
  const seat = "a".repeat(32);
  expect(meetingName("ABC234", seat)).toBe(meetingName("ABC234", seat));
  expect(meetingName("ABC234", seat)).not.toBe(
    meetingName("ABC234", "b".repeat(32)),
  );
  expect(meetingName("ABC234", seat)).not.toBe(meetingName("DEF567", seat));
  expect(() => meetingName("ABC234", "../private-key")).toThrow();
  expect(() => meetingName("../bad", seat)).toThrow();
});
it("silence, elimination and private phases show honest voluntary-mute reminders", () => {
  expect(callReminder(false, false, true)).toMatch(/eliminated.*muted/i);
  expect(callReminder(false, false, true)).toContain("does not lock");
  expect(callReminder(true, true, true)).toContain("silenced");
  expect(callReminder(true, true, true)).toContain("still vote");
  expect(callReminder(true, false, false)).toContain("separate call tab");
});
function browser() {
  const scripts: any[] = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    createElement: () => ({ remove: vi.fn() }),
    head: { appendChild: (script: any) => scripts.push(script) },
  });
  return scripts;
}
it("importing the call helper performs no network load; concurrent joins share one script", async () => {
  const scripts = browser();
  const { loadJitsi } = await import("../src/app/jitsi");
  expect(scripts).toHaveLength(0);
  const a = loadJitsi(),
    b = loadJitsi();
  expect(scripts).toHaveLength(1);
  expect(a).toBe(b);
  expect(scripts[0].src).toBe("https://meet.jit.si/external_api.js");
  const Constructor = class {} as any;
  window.JitsiMeetExternalAPI = Constructor;
  scripts[0].onload();
  expect(await a).toBe(Constructor);
});
it("a blocked call script can be retried instead of leaving a permanently rejected connection", async () => {
  const scripts = browser();
  const { loadJitsi } = await import("../src/app/jitsi");
  const failed = loadJitsi();
  const check = expect(failed).rejects.toThrow("could not load");
  scripts[0].onerror();
  await check;
  const retry = loadJitsi();
  expect(scripts).toHaveLength(2);
  window.JitsiMeetExternalAPI = class {} as any;
  scripts[1].onload();
  await retry;
});
it("a stalled call script times out and permits a fresh attempt", async () => {
  vi.useFakeTimers();
  const scripts = browser();
  const { loadJitsi } = await import("../src/app/jitsi");
  const failed = loadJitsi();
  const check = expect(failed).rejects.toThrow("could not load");
  await vi.advanceTimersByTimeAsync(15000);
  await check;
  expect(scripts[0].remove).toHaveBeenCalled();
  const retry = loadJitsi();
  window.JitsiMeetExternalAPI = class {} as any;
  scripts[1].onload();
  await retry;
});

// Meeting names use the existing random, immutable host seat, not the short
// room code alone. No Firebase UID, role or recovery credential is sent.
export function meetingName(code: string, hostSeat: string) {
  if (!/^[A-Z2-9]{6}$/.test(code) || !/^[a-f0-9]{32}$/.test(hostSeat))
    throw Error("The call is unavailable for this room.");
  return `mafia-night-${code.toLowerCase()}-${hostSeat}`;
}
export function callReminder(alive: boolean, silenced: boolean, open: boolean) {
  if (!open)
    return "Private phase: stay muted. The call is paused on this page. If you opened a separate call tab, mute it there too.";
  if (!alive)
    return "You are eliminated. Keep your microphone muted and listen only. This is your responsibility; the app does not lock your microphone.";
  if (silenced)
    return "You are silenced for this discussion. Keep your microphone muted until voting begins. You can still vote.";
  return "Silenced and eliminated players must stay muted. Use the call controls to mute yourself; meeting moderators can also mute participants.";
}
export interface JitsiApi {
  addEventListener(event: string, listener: (...args: any[]) => void): void;
  executeCommand(command: string, ...args: unknown[]): void;
  getIFrame(): HTMLIFrameElement;
  dispose(): void;
}
export type JitsiConstructor = new (
  domain: string,
  options: Record<string, unknown>,
) => JitsiApi;
declare global {
  interface Window {
    JitsiMeetExternalAPI?: JitsiConstructor;
  }
}
let scriptPromise: Promise<JitsiConstructor> | undefined;
// Called only after Join Call, never during guest authentication or gameplay.
export function loadJitsi(): Promise<JitsiConstructor> {
  if (window.JitsiMeetExternalAPI)
    return Promise.resolve(window.JitsiMeetExternalAPI);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<JitsiConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://meet.jit.si/external_api.js";
    script.async = true;
    script.referrerPolicy = "no-referrer";
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      reject(
        Error("Jitsi could not load. Retry or open the call in another tab."),
      );
    };
    const timer = setTimeout(fail, 15000);
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      if (window.JitsiMeetExternalAPI) resolve(window.JitsiMeetExternalAPI);
      else fail();
    };
    document.head.appendChild(script);
  }).catch((error) => {
    scriptPromise = undefined;
    throw error;
  });
  return scriptPromise;
}

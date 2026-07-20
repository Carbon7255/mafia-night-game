import { runNightResolution } from "./nightEngine";

// Only the host schedules the resolution. Every non-host client returns
// null immediately, so we don't get 8 competing setTimeouts racing to
// resolve the same night.
export function startNightTimer(roomCode, seconds = 60, isHost = false) {
  if (!isHost) return null;

  const timer = setTimeout(async () => {
    await runNightResolution(roomCode);
  }, seconds * 1000);

  return timer;
}

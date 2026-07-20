import { runNightResolution } from "./nightEngine";

export function startNightTimer(
  roomCode,
  seconds = 10,
  isHost = false
) {

  if (!isHost) {
    console.log("Not host");
    return null;
  }

  console.log("Timer created");

  setTimeout(async () => {

    console.log("Timer ended");

    try {

      await runNightResolution(roomCode);

      console.log("Night resolution finished");

    } catch (error) {

      console.error(
        "Night resolution error:",
        error
      );

    }

  }, seconds * 1000);

}
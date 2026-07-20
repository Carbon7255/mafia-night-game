import { runNightResolution } from "./nightEngine";


export function startNightTimer(
  roomCode,
  seconds = 10,
  isHost = false
) {

  if (!isHost) {
    console.log("Not host. Timer skipped.");
    return null;
  }


  const timer = setTimeout(async () => {

    console.log("Timer finished. Starting resolver...");


    try {

      const result =
        await runNightResolution(roomCode);


      console.log(
        "Resolver completed:",
        result
      );


    } catch(error) {

      console.error(
        "Resolver ERROR:",
        error
      );

    }


  }, seconds * 1000);


  return timer;

}
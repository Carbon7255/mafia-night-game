import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";

import { getPlayerId } from "../services/playerService";

import { nightActions } from "../data/nightActions";
import { roleRules } from "../data/roleRules";

import { getAvailableTargets } from "../services/game/nightService";
import { submitNightAction } from "../services/nightActionService";

import NightTimer from "../components/game/NightTimer";
import { startNightTimer } from "../services/game/nightTimerService";
import { usePhaseSync } from "../hooks/usePhaseSync";


function Night() {

  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [done, setDone] = useState(false);
  const [remaining, setRemaining] = useState(10);

  const timerStartedRef = useRef(false);



  useEffect(() => {

    const roomRef = doc(
      db,
      "rooms",
      code.toUpperCase()
    );


    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {

        if (snapshot.exists()) {
          setRoom(snapshot.data());
        }

      }
    );


    return () => unsubscribe();

  }, [code]);



  // Only host starts night resolution timer

  useEffect(() => {

    if (!room || timerStartedRef.current) return;


    const player = room.players.find(
      (p) => p.id === getPlayerId()
    );


    if (!player) return;


    const isHost =
      room.hostId === player.id;

    console.log("HOST CHECK", {
      roomHost: room.hostId,
      playerId: player.id,
      isHost
    });


    if (!isHost) {

      timerStartedRef.current = true;
      return;

    }


    timerStartedRef.current = true;

    console.log("Starting timer");
    const timer = startNightTimer(
      code,
      10,
      true
    );


    return () => {

      if (timer) {
        clearTimeout(timer);
      }

    };


  }, [room, code]);



  // Visual countdown

  const nightStartedAt = room?.nightStartedAt;


  useEffect(() => {

    if (!nightStartedAt) return;


    function tick() {

      const secondsLeft =
        10 -
        Math.floor(
          (Date.now() - nightStartedAt) / 1000
        );


      setRemaining(
        Math.max(0, secondsLeft)
      );

    }


    tick();


    const interval =
      setInterval(
        tick,
        1000
      );


    return () =>
      clearInterval(interval);


  }, [nightStartedAt]);



  usePhaseSync(
    room?.phase,
    code,
    "night"
  );



  if (!room) {
    return <h2>Loading night...</h2>;
  }



  const player =
    room.players.find(
      (p) => p.id === getPlayerId()
    );



  if (!player) {
    return <h2>Player not found</h2>;
  }



  if (player.alive === false) {

    return (

      <div>

        <h1>Night</h1>

        <h2>
          You are dead. Watching in silence...
        </h2>

      </div>

    );

  }



  const action =
    nightActions[player.role];



  if (!action || action.type === "none") {

    return (

      <div>

        <h1>Mafia Night</h1>

        <h2>{player.role}</h2>

        <h3>No action tonight</h3>

        <NightTimer
          seconds={remaining}
          onFinish={() => {}}
        />

      </div>

    );

  }



  const targets =
    action.type === "target" ||
    action.type === "killer"

      ? getAvailableTargets(
          player,
          room.players,
          roleRules,
          nightActions,
          {
            lastProtectedPlayer:
              player.lastProtected,
          }
        )

      : [];



  async function confirmAction() {

    const payload = {

      role: player.role,

      type: action.type,

      targetId:
        selectedTarget?.id || null,

    };


    if (action.type === "judge") {

      payload.choice =
        selectedChoice;

    }


    await submitNightAction(
      code,
      player.id,
      payload
    );


    setDone(true);

  }



  if (done) {

    return (

      <div>

        <h1>Night</h1>

        <h2>
          Waiting for night to end...
        </h2>


        <NightTimer
          seconds={remaining}
          onFinish={() => {}}
        />


        <button
          onClick={() => setDone(false)}
        >
          Change Action
        </button>


      </div>

    );

  }



  return (

    <div>

      <h1>Mafia Night</h1>


      <h2>
        {player.role}
      </h2>


      <h3>
        {action.title}
      </h3>



      {
        (
          action.type === "target" ||
          action.type === "killer"
        )

        &&

        targets.map(
          (target) => (

            <button
              key={target.id}
              onClick={() =>
                setSelectedTarget(target)
              }
            >

              {target.name}

            </button>

          )

        )

      }



      {
        action.type === "judge" &&

        <div>

          <button
            onClick={() =>
              setSelectedChoice("yes")
            }
          >
            Cancel Execution
          </button>


          <button
            onClick={() =>
              setSelectedChoice("no")
            }
          >
            Allow Execution
          </button>

        </div>

      }



      {selectedTarget &&
        <p>
          Selected: {selectedTarget.name}
        </p>
      }



      {selectedChoice &&
        <p>
          Choice: {selectedChoice}
        </p>
      }



      <button

        disabled={
          (
            action.type === "target" ||
            action.type === "killer"
          )
          &&
          !selectedTarget

          ||

          action.type === "judge"
          &&
          !selectedChoice
        }


        onClick={confirmAction}

      >

        Done

      </button>


    </div>

  );

}


export default Night;
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";
import { usePhaseSync } from "../hooks/usePhaseSync";

function Morning() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        setRoom(snapshot.data());
      }
    });

    return () => unsubscribe();
  }, [code]);

  // Once the host clicks "Continue to Voting", every other client here
  // gets redirected too.
  usePhaseSync(room?.phase, code, "morning");

  if (!room) {
    return <h2>Loading morning...</h2>;
  }

  const player = room.players.find((p) => p.id === getPlayerId());
  const result = room.nightResult || {};
  const deaths = result.deaths || [];
  const deadPlayers = room.players.filter((p) => deaths.includes(p.id));

  // Investigation/spy results are private — only shown to the player who
  // submitted that action.
  const myInvestigation = result.investigations?.find(
    (inv) => inv.playerId === player?.id
  );

  const mySpyReport = result.spyReports?.find(
    (report) => report.playerId === player?.id
  );

  async function continueToVoting() {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    await updateDoc(roomRef, {
      phase: "voting",
      votes: {},
    });
  }

  return (
    <div>
      <h1>Morning</h1>

      {deadPlayers.length === 0 ? (
        <h2>No one died last night.</h2>
      ) : (
        <div>
          <h2>Died last night:</h2>
          {deadPlayers.map((p) => (
            <p key={p.id}>{p.name}</p>
          ))}
        </div>
      )}

      {myInvestigation && (
        <p>Your investigation result: {myInvestigation.result}</p>
      )}

      {mySpyReport && (
        <p>
          You saw them visit:{" "}
          {room.players.find((p) => p.id === mySpyReport.visited)?.name ||
            "no one"}
        </p>
      )}

      {player?.isHost && (
        <button onClick={continueToVoting}>Continue to Voting</button>
      )}
    </div>
  );
}

export default Morning;

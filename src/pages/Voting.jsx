import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";
import { submitVote, resolveVoting } from "../services/game/voteService";
import { usePhaseSync } from "../hooks/usePhaseSync";

function Voting() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);
  const [selected, setSelected] = useState(null);
  const [voted, setVoted] = useState(false);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        setRoom(snapshot.data());
      }
    });

    return () => unsubscribe();
  }, [code]);

  // Once the host tallies votes (phase -> "night" or "gameOver"), every
  // other client here gets redirected too.
  usePhaseSync(room?.phase, code, "voting");

  if (!room) {
    return <h2>Loading voting...</h2>;
  }

  const player = room.players.find((p) => p.id === getPlayerId());

  if (!player) {
    return <h2>Player not found</h2>;
  }

  if (player.alive === false) {
    return (
      <div>
        <h1>Voting</h1>
        <h2>You are dead. Watching in silence...</h2>
      </div>
    );
  }

  const alivePlayers = room.players.filter((p) => p.alive !== false);
  const votes = room.votes || {};
  const votedCount = Object.keys(votes).length;

  async function castVote(targetId) {
    await submitVote(code, player.id, targetId ?? null);
    setVoted(true);
  }

  async function tallyVotes() {
    await resolveVoting(code);
  }

  if (voted) {
    return (
      <div>
        <h1>Voting</h1>
        <h2>
          Waiting for others to vote... ({votedCount}/{alivePlayers.length})
        </h2>
        <button onClick={() => setVoted(false)}>Change Vote</button>
        {player.isHost && <button onClick={tallyVotes}>Tally Votes</button>}
      </div>
    );
  }

  return (
    <div>
      <h1>Day Voting</h1>

      <h3>Who should be executed?</h3>

      {alivePlayers
        .filter((p) => p.id !== player.id)
        .map((p) => (
          <button key={p.id} onClick={() => setSelected(p)}>
            {p.name}
          </button>
        ))}

      {selected && <p>Selected: {selected.name}</p>}

      <button disabled={!selected} onClick={() => castVote(selected?.id)}>
        Confirm Vote
      </button>

      <button onClick={() => castVote(null)}>Abstain</button>

      {player.isHost && <button onClick={tallyVotes}>Tally Votes</button>}
    </div>
  );
}

export default Voting;

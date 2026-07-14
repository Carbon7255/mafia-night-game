import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";
import { startGame } from "../services/roomService";
import { useNavigate } from "react-router-dom";

function GameRoom() {
  const { code } = useParams();
  const navigate = useNavigate();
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

  if (!room) {
    return <h2>Loading room...</h2>;
  }


  useEffect(() => {
  if (!room) return;

  switch (room.phase) {
    case "roleReveal":
      navigate(`/role/${code}`);
      break;

    case "night":
      navigate(`/night/${code}`);
      break;

    case "morning":
      navigate(`/morning/${code}`);
      break;

    case "voting":
      navigate(`/vote/${code}`);
      break;

    default:
      break;
    }
  }, [room, code, navigate]);


  const currentPlayer = room.players.find(
  (player) => player.id === getPlayerId()
);

  const isHost = currentPlayer?.isHost;

  return (
    <div>
      <h1>Mafia Night</h1>

      <h2>
        Room Code: {code}
      </h2>

      <h3>
        Players ({room.players?.length || 0}/{room.maxPlayers})
      </h3>

      {room.players?.map((player) => (
        <p key={player.id}>
          {player.name}
          {player.isHost && " (Host)"}
        </p>
      ))}

      {isHost && (
      <button onClick={() => startGame(code)}>
        Start Game
      </button>
      )}

      <h3>
        Waiting for players...
      </h3>
    </div>
  );
}

export default GameRoom;
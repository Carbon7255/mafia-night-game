import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";
import { startGame } from "../services/roomService";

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

      case "gameOver":
        navigate(`/gameover/${code}`);
        break;

      default:
        break;
    }
  }, [room, code, navigate]);

  if (!room) {
    return (
      <div className="page">
        <div className="game-card">
          <h1>Loading Room...</h1>
        </div>
      </div>
    );
  }

  const currentPlayer = room.players.find(
    (player) => player.id === getPlayerId()
  );

  const isHost = currentPlayer?.isHost;

  function copyCode() {
    navigator.clipboard.writeText(code);
  }

  return (
    <div className="page">

      <div className="game-card">

        <h1>Game Lobby</h1>

        <p className="section-text">
          Invite your friends using the room code.
        </p>

        <div className="select-card selected">

          <h2 style={{ fontSize: "34px", letterSpacing: "4px" }}>
            {code}
          </h2>

          <button
            className="secondary-btn"
            style={{ marginTop: "15px" }}
            onClick={copyCode}
          >
            Copy Room Code
          </button>

        </div>

        <div className="section">

          <h2>
            Players ({room.players.length}/{room.maxPlayers})
          </h2>

          <div className="role-grid">

            {room.players.map((player) => (

              <div
                key={player.id}
                className="role-card locked"
              >
                <div>

                  <strong>{player.name}</strong>

                  {player.isHost && (
                    <div
                      style={{
                        marginTop: "8px",
                        color: "#3b82f6",
                        fontSize: "14px",
                        fontWeight: "bold",
                      }}
                    >
                      HOST
                    </div>
                  )}

                </div>
              </div>

            ))}

          </div>

        </div>

        <div
          style={{
            marginTop: "30px",
            textAlign: "center",
            color: "#9ca3af",
            fontSize: "18px",
          }}
        >
          Waiting for players...
        </div>

        {isHost && (

          <button
            className="primary-btn"
            onClick={() => startGame(code)}
          >
            Start Game
          </button>

        )}

      </div>

    </div>
  );
}

export default GameRoom;
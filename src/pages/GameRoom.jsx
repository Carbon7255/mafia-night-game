
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { startGame } from "../services/roomService";

function GameRoom() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!code) {
      setError("Room code is missing.");
      setLoading(false);
      return;
    }

    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setError("Room not found.");
          setRoom(null);
          setLoading(false);
          return;
        }

        setRoom(snapshot.data());
        setError("");
        setLoading(false);
      },
      (err) => {
        console.error("Room subscription error:", err);
        setError("Unable to load the room.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [code]);

  useEffect(() => {
    if (!room || !code) return;

    const routes = {
      roleReveal: "role",
      night: "night",
      morning: "morning",
      voting: "voting",
      voteResults: "vote-results",
    };

    const route = routes[room.phase];

    if (route) {
      navigate(`/${route}/${code}`, { replace: true });
    }
  }, [room?.phase, code, navigate]);

  const players = room?.players || [];
  const currentPlayerId = getPlayerId();

  const currentPlayer = players.find(
    (player) => player.id === currentPlayerId
  );

  const isHost =
    room?.hostId === currentPlayerId ||
    currentPlayer?.isHost === true;

  async function handleStartGame() {
    if (!isHost || starting) return;

    setStarting(true);
    setError("");

    try {
      await startGame(code.toUpperCase());
    } catch (err) {
      console.error("Failed to start game:", err);
      setError(err.message || "Unable to start the game.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div style={styles.page}>
        <h2>Loading room...</h2>
      </div>
    );
  }

  if (!room) {
    return (
      <div style={styles.page}>
        <h2>{error || "Room not found."}</h2>
        <button onClick={() => navigate("/")}>
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1>Mafia Night</h1>

        <h2>Game Lobby</h2>

        <div style={styles.card}>
          <p>Room Code</p>
          <h2>{code?.toUpperCase()}</h2>
          <p>Share this code with your friends.</p>
        </div>

        <div style={styles.card}>
          <h3>Players ({players.length})</h3>

          {players.length === 0 ? (
            <p>Waiting for players...</p>
          ) : (
            players.map((player, index) => (
              <div key={player.id || index} style={styles.player}>
                <span>{player.name || "Player"}</span>
                <span>
                  {player.id === room.hostId || player.isHost
                    ? "Host"
                    : ""}
                </span>
              </div>
            ))
          )}
        </div>

        {error && <p style={styles.error}>{error}</p>}

        {isHost ? (
          <button
            style={styles.button}
            onClick={handleStartGame}
            disabled={starting}
          >
            {starting ? "Starting..." : "Start Game"}
          </button>
        ) : (
          <p>Waiting for the host to start the game...</p>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#101827",
    color: "#ffffff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    width: "100%",
    maxWidth: "520px",
    textAlign: "center",
  },
  card: {
    background: "#1e293b",
    borderRadius: "12px",
    padding: "20px",
    marginBottom: "20px",
  },
  player: {
    display: "flex",
    justifyContent: "space-between",
    padding: "12px",
    borderBottom: "1px solid #334155",
  },
  button: {
    width: "100%",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#d4af37",
    color: "#101827",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
  },
  error: {
    color: "#f87171",
  },
};

export default GameRoom;

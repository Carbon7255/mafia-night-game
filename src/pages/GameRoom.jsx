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
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());
    return onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) setRoom(snapshot.data());
      else setError("Room not found.");
    }, (err) => setError(err.message));
  }, [code]);

  useEffect(() => {
    if (!room) return;
    const paths = {
      roleReveal: "role", night: "night", morning: "morning",
      voting: "vote", voteResults: "vote-results", gameOver: "gameover",
    };
    const path = paths[room.phase];
    if (path) navigate(`/${path}/${code}`);
  }, [room, code, navigate]);

  async function handleStart() {
    setError("");
    setStarting(true);
    try { await startGame(code); }
    catch (err) { setError(err.message || "Could not start game."); }
    finally { setStarting(false); }
  }

  if (!room) return <div className="page"><div className="game-card"><h1>Loading Room...</h1>{error && <p className="form-error" role="alert">{error}</p>}</div></div>;

  const players = room.players || [];
  const currentPlayer = players.find((player) => player.id === getPlayerId());
  const isHost = currentPlayer?.isHost;

  function copyCode() { navigator.clipboard.writeText(code); }

  return (
    <div className="page"><div className="game-card">
      <h1>Game Lobby</h1>
      <p className="section-text">Invite your friends using the room code.</p>
      <div className="select-card selected">
        <h2 style={{ fontSize: "34px", letterSpacing: "4px" }}>{code}</h2>
        <button className="secondary-btn" style={{ marginTop: "15px" }} onClick={copyCode}>Copy Room Code</button>
      </div>
      <div className="section">
        <h2>Players ({players.length}/{room.maxPlayers})</h2>
        <div className="role-grid">
          {players.map((player) => (
            <div key={player.id} className="role-card locked"><div>
              <strong>{player.name}</strong>
              {player.isHost && <div style={{ marginTop: "8px", color: "#3b82f6", fontSize: "14px", fontWeight: "bold" }}>HOST</div>}
            </div></div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: "30px", textAlign: "center", color: "#9ca3af", fontSize: "18px" }}>
        {players.length < 2 ? "Waiting for at least 2 players..." : "Ready to start"}
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {isHost && <button className="primary-btn" onClick={handleStart} disabled={starting || players.length < 2 || room.phase !== "lobby"}>
        {starting ? "Starting..." : "Start Game"}
      </button>}
    </div></div>
  );
}
export default GameRoom;

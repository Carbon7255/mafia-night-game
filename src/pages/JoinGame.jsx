import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { addPlayer } from "../services/playerService";

function JoinGame() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);

  async function joinGame() {
    const playerName = name.trim();
    const roomCode = code.trim().toUpperCase();

    if (!playerName || !roomCode) {
      alert("Please enter your name and room code.");
      return;
    }

    setJoining(true);

    try {
      await addPlayer(roomCode, playerName);

      navigate(`/room/${roomCode}`);
    } catch (error) {
      alert(error.message);
      setJoining(false);
    }
  }

  return (
    <div className="page">
      <div className="game-card">

        <h1>Join Game</h1>

        <p className="section-text">
          Enter your name and the room code from the host.
        </p>

        <div className="input-group">

          <label>Your Name</label>

          <input
            className="game-input"
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

        </div>

        <div className="input-group">

          <label>Room Code</label>

          <input
            className="game-input room-code-input"
            type="text"
            placeholder="ABC123"
            maxLength={6}
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase())
            }
          />

        </div>

        <button
          className="primary-btn"
          onClick={joinGame}
          disabled={joining}
        >
          {joining ? "Joining..." : "Join Game"}
        </button>

        <button
          className="secondary-btn"
          onClick={() => navigate("/")}
        >
          Back
        </button>

      </div>
    </div>
  );
}

export default JoinGame;
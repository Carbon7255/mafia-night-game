import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addPlayer } from "../services/playerService";

function JoinGame() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const navigate = useNavigate();

  async function joinGame() {
    const roomCode = code.trim().toUpperCase();
    const playerName = name.trim();

    if (!playerName || !roomCode) {
      alert("Please enter your name and room code.");
      return;
    }

    try {
      await addPlayer(roomCode, playerName);

      navigate(`/room/${roomCode}`);
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  }

  return (
    <div>
      <h1>Join Game</h1>

      <input
        type="text"
        placeholder="Your Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <br />
      <br />

      <input
        type="text"
        placeholder="Enter Room Code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />

      <br />
      <br />

      <button onClick={joinGame}>
        Join Game
      </button>
    </div>
  );
}

export default JoinGame;
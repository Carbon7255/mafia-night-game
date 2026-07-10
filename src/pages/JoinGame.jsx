import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addPlayer } from "../services/playerService";

function JoinGame() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  async function joinGame() {
    if (code.trim() !== "" && name.trim() !== "") {
      await addPlayer(code.toUpperCase(), name);

      navigate(`/room/${code.toUpperCase()}`);
    }
  }

  return (
    <div>
      <h1>Join Game</h1>

      <input
        type="text"
        placeholder="Enter Your Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        type="text"
        placeholder="Enter Room Code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />

      <button onClick={joinGame}>
        Join
      </button>
    </div>
  );
}

export default JoinGame;
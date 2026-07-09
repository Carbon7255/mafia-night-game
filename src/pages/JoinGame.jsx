import { useState } from "react";
import { useNavigate } from "react-router-dom";

function JoinGame() {
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  function joinGame() {
    if (code.trim() !== "") {
      navigate(`/room/${code.toUpperCase()}`);
    }
  }

  return (
    <div>
      <h1>Join Game</h1>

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
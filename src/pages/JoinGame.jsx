import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { addPlayer } from "../services/playerService";

function getPhaseRoute(
  phase,
  roomCode
) {
  const routes = {
    lobby: `/room/${roomCode}`,
    roleReveal: `/role/${roomCode}`,
    night: `/night/${roomCode}`,
    morning: `/morning/${roomCode}`,
    voting: `/vote/${roomCode}`,
    voteResults:
      `/vote-results/${roomCode}`,
    gameOver:
      `/gameover/${roomCode}`,
  };

  return (
    routes[phase] ||
    `/room/${roomCode}`
  );
}

function JoinGame() {
  const navigate = useNavigate();

  const [name, setName] =
    useState("");

  const [code, setCode] =
    useState("");

  const [joining, setJoining] =
    useState(false);

  const [error, setError] =
    useState("");

  async function joinGame() {
    if (joining) return;

    const playerName =
      name.trim();

    const roomCode =
      code.trim().toUpperCase();

    setError("");

    if (!playerName) {
      setError(
        "Enter your name."
      );
      return;
    }

    if (!roomCode) {
      setError(
        "Enter the room code."
      );
      return;
    }

    if (roomCode.length !== 6) {
      setError(
        "The room code must contain 6 characters."
      );
      return;
    }

    setJoining(true);

    try {
      const result =
        await addPlayer(
          roomCode,
          playerName
        );

      navigate(
        getPhaseRoute(
          result.phase,
          roomCode
        )
      );
    } catch (error) {
      setError(
        error.message ||
          "Unable to join the room."
      );

      setJoining(false);
    }
  }

  function handleKeyDown(
    event
  ) {
    if (
      event.key === "Enter" &&
      !joining
    ) {
      joinGame();
    }
  }

  return (
    <div className="page">
      <div className="game-card">
        <h1>Join Game</h1>

        <p className="section-text">
          Enter your name and the room code from the host.
        </p>

        {error && (
          <div
            className="form-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="input-group">
          <label>Your Name</label>

          <input
            className="game-input"
            type="text"
            placeholder="Enter your name"
            value={name}
            disabled={joining}
            onKeyDown={
              handleKeyDown
            }
            onChange={(event) => {
              setName(
                event.target.value
              );

              setError("");
            }}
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
            disabled={joining}
            onKeyDown={
              handleKeyDown
            }
            onChange={(event) => {
              const cleanCode =
                event.target.value
                  .toUpperCase()
                  .replace(
                    /[^A-Z0-9]/g,
                    ""
                  );

              setCode(cleanCode);
              setError("");
            }}
          />
        </div>

        <button
          type="button"
          className="primary-btn"
          onClick={joinGame}
          disabled={joining}
        >
          {joining
            ? "Joining..."
            : "Join Game"}
        </button>

        <button
          type="button"
          className="secondary-btn"
          onClick={() =>
            navigate("/")
          }
          disabled={joining}
        >
          Back
        </button>
      </div>
    </div>
  );
}

export default JoinGame;
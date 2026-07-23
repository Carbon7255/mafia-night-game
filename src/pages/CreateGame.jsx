import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { gameModes } from "../data/gameModes";

function CreateGame() {
  const navigate = useNavigate();

  const [hostName, setHostName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [gameMode, setGameMode] = useState("classic");
  const [extraRoles, setExtraRoles] = useState([]);

  const mode = gameModes[gameMode];

  function toggleOptionalRole(role) {
    if (extraRoles.includes(role.name)) {
      setExtraRoles(extraRoles.filter((r) => r !== role.name));
      return;
    }

    if (role.limitGroup === "townSpecial" && maxPlayers === 10) {
      const alreadySelected = extraRoles.some(
        (selected) =>
          selected === "Spy" ||
          selected === "Town Roleblocker"
      );

      if (alreadySelected) return;
    }

    setExtraRoles([...extraRoles, role.name]);
  }

  function createGame() {
    if (!hostName.trim()) {
      alert("Enter your name.");
      return;
    }

    const fixedRoles = mode.fixedRoles;

    if (fixedRoles.length > maxPlayers) {
      alert("Too many fixed roles.");
      return;
    }

    if (fixedRoles.length + extraRoles.length > maxPlayers) {
      alert("Too many roles selected.");
      return;
    }

    navigate("/preview", {
      state: {
        mode,
        maxPlayers,
        hostName,
        extraRoles,
      },
    });
  }

  return (
    <div className="page">

      <div className="game-card">

        <h1>Create Game</h1>

        <p className="section-text">
          Setup your Mafia Night game.
        </p>

        <div className="input-group">

          <label>Your Name</label>

          <input
            className="game-input"
            type="text"
            placeholder="Enter your name"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
          />

        </div>

        <div className="section">

          <h2>Game Mode</h2>

          <div className="card-grid">

            {Object.entries(gameModes).map(([key, value]) => (

              <div
                key={key}
                className={`select-card ${
                  gameMode === key ? "selected" : ""
                }`}
                onClick={() => setGameMode(key)}
              >

                <h3>{value.name}</h3>

              </div>

            ))}

          </div>

        </div>

        <div className="section">

          <h2>Players</h2>

          <div className="player-grid">

            {[8, 9, 10, 11, 12].map((count) => (

              <button
                key={count}
                className={
                  maxPlayers === count
                    ? "player-btn active"
                    : "player-btn"
                }
                onClick={() => setMaxPlayers(count)}
              >
                {count}
              </button>

            ))}

          </div>

        </div>

        <div className="section">

          <h2>Fixed Roles</h2>

          <div className="role-grid">

            {mode.fixedRoles.map((role) => (

              <div
                key={role}
                className="role-card locked"
              >
                {role}
              </div>

            ))}

          </div>

        </div>

        <div className="section">

          <h2>Town Specials</h2>

          <div className="role-grid">

            {mode.optionalRoles.town.map((role) => (

              <div
                key={role.name}
                onClick={() => {
                  if (maxPlayers >= role.minPlayers) {
                    toggleOptionalRole(role);
                  }
                }}
                className={`role-card ${
                  extraRoles.includes(role.name)
                    ? "selected"
                    : ""
                } ${
                  maxPlayers < role.minPlayers
                    ? "disabled"
                    : ""
                }`}
              >

                <strong>{role.name}</strong>

              </div>

            ))}

          </div>

        </div>

        <div className="section">

          <h2>Mafia Specials</h2>

          <div className="role-grid">

            {mode.optionalRoles.mafia.map((role) => (

              <div
                key={role.name}
                onClick={() => {
                  if (maxPlayers >= role.minPlayers) {
                    toggleOptionalRole(role);
                  }
                }}
                className={`role-card ${
                  extraRoles.includes(role.name)
                    ? "selected"
                    : ""
                } ${
                  maxPlayers < role.minPlayers
                    ? "disabled"
                    : ""
                }`}
              >

                <strong>{role.name}</strong>

              </div>

            ))}

          </div>

        </div>

        <button
          className="primary-btn"
          onClick={createGame}
        >
          Create Room
        </button>

      </div>

    </div>
  );
}

export default CreateGame;
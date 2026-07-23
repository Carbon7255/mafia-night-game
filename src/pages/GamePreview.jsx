import { useLocation, useNavigate } from "react-router-dom";
import { generateRoles } from "../services/roleService";

function GamePreview() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    mode,
    maxPlayers,
    hostName,
    extraRoles,
    timers,
  } = location.state || {};

  if (!mode) {
    return (
      <div className="page">
        <div className="game-card">
          <h2>No game setup found.</h2>

          <button
            className="primary-btn"
            onClick={() => navigate("/")}
          >
            Home
          </button>
        </div>
      </div>
    );
  }

  const finalRoles = generateRoles(
    mode,
    maxPlayers,
    extraRoles
  );

  return (
    <div className="page">
      <div className="game-card">
        <h1>Game Preview</h1>

        <p className="section-text">
          Review your game before creating the room.
        </p>

        <div className="section">
          <h2>Game Mode</h2>

          <div className="select-card selected">
            <strong>{mode.name}</strong>
          </div>
        </div>

        <div className="section">
          <h2>Players</h2>

          <div className="select-card selected">
            <strong>{maxPlayers} Players</strong>
          </div>
        </div>

        <div className="section">
          <h2>Game Timers</h2>

          <div className="timer-summary-list">
            <div className="timer-summary-row">
              <span>Role Reveal</span>
              <strong>{timers?.roleReveal || 10}s</strong>
            </div>

            <div className="timer-summary-row">
              <span>Night</span>
              <strong>{timers?.night || 60}s</strong>
            </div>

            <div className="timer-summary-row">
              <span>Discussion</span>
              <strong>
                {Math.round((timers?.discussion || 180) / 60)} min
              </strong>
            </div>

            <div className="timer-summary-row">
              <span>Voting</span>
              <strong>{timers?.voting || 60}s</strong>
            </div>

            <div className="timer-summary-row">
              <span>Vote Results</span>
              <strong>{timers?.voteResults || 10}s</strong>
            </div>
          </div>
        </div>

        <div className="section">
          <h2>Final Roles ({finalRoles.length})</h2>

          <div className="role-grid">
            {finalRoles.map((role, index) => (
              <div
                key={`${role}-${index}`}
                className="role-card locked"
              >
                {role}
              </div>
            ))}
          </div>
        </div>

        <button
          className="primary-btn"
          onClick={() =>
            navigate("/create-room", {
              state: {
                mode,
                maxPlayers,
                hostName,
                finalRoles,
                extraRoles,
                timers: timers || {
                roleReveal: 10,
                night: 60,
                discussion: 180,
                voting: 60,
                voteResults: 10,
              },
              },
            })
          }
        >
          Create Room
        </button>

        <button
          className="secondary-btn"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>
    </div>
  );
}

export default GamePreview;
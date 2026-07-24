import { useLocation, useNavigate } from "react-router-dom";
import { generateRoles } from "../services/roleService";

function GamePreview() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    gameModeKey,
    mode,
    maxPlayers,
    hostName,
    extraRoles,
    roleCounts,
    timers,
  } = location.state || {};

  if (!mode || !gameModeKey) {
    return (
      <div className="page">
        <div className="game-card">
          <h2>
            No game setup found.
          </h2>

          <button
            className="primary-btn"
            onClick={() =>
              navigate("/")
            }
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
    extraRoles,
    roleCounts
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
            <strong>
              {mode.name}
            </strong>
          </div>
        </div>

        <div className="section">
          <h2>Players</h2>

          <div className="select-card selected">
            <strong>
              {maxPlayers} Players
            </strong>
          </div>
        </div>

        <div className="section">
          <h2>Game Timers</h2>

          <div className="timer-summary-list">
            <TimerSummary
              label="Role Reveal"
              value={`${timers?.roleReveal || 10}s`}
            />

            <TimerSummary
              label="Night"
              value={`${timers?.night || 60}s`}
            />

            <TimerSummary
              label="Discussion"
              value={`${Math.round(
                (timers?.discussion ||
                  180) / 60
              )} min`}
            />

            <TimerSummary
              label="Voting"
              value={`${timers?.voting || 60}s`}
            />

            <TimerSummary
              label="Vote Results"
              value={`${timers?.voteResults || 10}s`}
            />
          </div>
        </div>

        <div className="section">
          <h2>
            Final Roles (
            {finalRoles.length})
          </h2>

          <div className="role-grid">
            {finalRoles.map(
              (role, index) => (
                <div
                  key={`${role}-${index}`}
                  className="role-card locked"
                >
                  {role}
                </div>
              )
            )}
          </div>
        </div>

        <button
          className="primary-btn"
          onClick={() =>
            navigate(
              "/create-room",
              {
                state: {
                  gameModeKey,
                  mode,
                  maxPlayers,
                  hostName,
                  finalRoles,
                  extraRoles,
                  roleCounts,
                  timers,
                },
              }
            )
          }
        >
          Create Room
        </button>

        <button
          className="secondary-btn"
          onClick={() =>
            navigate(-1)
          }
        >
          Back
        </button>
      </div>
    </div>
  );
}

function TimerSummary({
  label,
  value,
}) {
  return (
    <div className="timer-summary-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default GamePreview;
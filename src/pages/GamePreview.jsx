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

          <h2>Final Roles ({finalRoles.length})</h2>

          <div className="role-grid">

            {finalRoles.map((role, index) => (

              <div
                key={index}
                className="role-card locked"
              >
                {role}
              </div>

            ))}

          </div>

        </div>

        <div
          style={{
            display: "flex",
            gap: "15px",
            marginTop: "35px",
          }}
        >

          <button
            className="secondary-btn"
            onClick={() => navigate(-1)}
          >
            Back
          </button>

          <button
            className="primary-btn"
            onClick={() =>
              navigate("/create-room", {
                state: {
                  mode,
                  maxPlayers,
                  hostName,
                  finalRoles,
                },
              })
            }
          >
            Create Room
          </button>

        </div>

      </div>

    </div>
  );
}

export default GamePreview;
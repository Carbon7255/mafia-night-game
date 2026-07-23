import { useNavigate } from "react-router-dom";

function Credits() {
  const navigate = useNavigate();

  return (
    <div className="page">
      <div className="game-card credits-card">

        <div className="credits-logo">
          🎭
        </div>

        <h1>Mafia Night</h1>

        <p className="section-text">
          A modern companion app for Mafia and Werewolf style games.
        </p>

        <div className="credits-section">

          <h2>Developer</h2>

          <p>Raj Kakadia</p>

        </div>

        <div className="credits-section">

          <h2>Built With</h2>

          <div className="credits-tags">
            <span>React</span>
            <span>Firebase</span>
            <span>Vite</span>
          </div>

        </div>

        <div className="credits-section">

          <h2>Special Thanks</h2>

          <p>
            To everyone who tests the game and helps improve it.
          </p>

        </div>

        <button
          className="primary-btn"
          onClick={() => navigate("/")}
        >
          Back to Home
        </button>

      </div>
    </div>
  );
}

export default Credits;
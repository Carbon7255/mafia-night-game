import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="page">
      <div className="game-card home-card">
        <div className="credits-logo">
          🎭
        </div>

        <h1>MAFIA NIGHT</h1>

        <button
          className="primary-btn"
          onClick={() => navigate("/create")}
        >
          Create Game
        </button>

        <button
          className="primary-btn home-action-btn"
          onClick={() => navigate("/join")}
        >
          Join Game
        </button>

        <button
        type="button"
        className="secondary-btn"
        onClick={() => navigate("/info")}
      >
        Game Info
      </button>

        <button
          className="secondary-btn"
          onClick={() => navigate("/credits")}
        >
          Credits
        </button>
      </div>
    </div>
  );
}

export default Home;
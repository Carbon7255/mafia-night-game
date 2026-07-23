import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="page">

      <div className="home-card">

        <h1 className="logo">🎭</h1>

        <h1 className="title">MAFIA NIGHT</h1>

        <p className="subtitle">
          Companion Game
        </p>

        <button
          className="primary-btn"
          onClick={() => navigate("/create")}
        >
          Create Game
        </button>

        <button
          className="primary-btn"
          onClick={() => navigate("/join")}
        >
          Join Game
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
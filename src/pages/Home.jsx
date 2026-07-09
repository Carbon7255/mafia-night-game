import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  function createGame() {
    const code = Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase();

    navigate(`/room/${code}`);
  }

  return (
    <div>
      <h1>Mafia Mystery</h1>

      <button onClick={createGame}>
        Create Game
      </button>

      <button onClick={() => navigate("/join")}>
        Join Game
      </button>
    </div>
  );
}

export default Home;
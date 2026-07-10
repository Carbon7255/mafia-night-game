import { useNavigate } from "react-router-dom";
import { createRoom } from "../services/roomService";

function Home() {
  const navigate = useNavigate();

  async function createGame() {
    const code = Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase();

    await createRoom(code);


    navigate(`/room/${code}`);
  }

  return (
    <div>
      <h1>Mafia Night</h1>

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
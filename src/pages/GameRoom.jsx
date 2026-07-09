import { useParams } from "react-router-dom";

function GameRoom() {
  const { code } = useParams();

  return (
    <div>
      <h1>Game Room</h1>

      <h2>Room Code: {code}</h2>

      <p>Players will appear here.</p>
    </div>
  );
}

export default GameRoom;
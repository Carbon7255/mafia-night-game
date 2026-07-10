import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { db } from "../firebase";
import { collection, onSnapshot } from "firebase/firestore";

function GameRoom() {
  const { code } = useParams();
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    const playersRef = collection(db, "rooms", code, "players");

    const unsubscribe = onSnapshot(playersRef, (snapshot) => {
      const playerList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setPlayers(playerList);
    });

    return () => unsubscribe();
  }, [code]);

  return (
    <div>
      <h1>Game Room</h1>

      <h2>Room Code: {code}</h2>

      <h3>Players:</h3>

      {players.map((player) => (
        <p key={player.id}>
          {player.name}
        </p>
      ))}
    </div>
  );
}

export default GameRoom;
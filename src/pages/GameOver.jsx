import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";

function GameOver() {
  const { code } = useParams();
  const [room, setRoom] = useState(null);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        setRoom(snapshot.data());
      }
    });

    return () => unsubscribe();
  }, [code]);

  if (!room) {
    return <h2>Loading...</h2>;
  }

  return (
    <div>
      <h1>Game Over</h1>

      <h2>{room.winner} Wins!</h2>

      <h3>Final Roles</h3>

      {room.players?.map((player) => (
        <p key={player.id}>
          {player.name} — {player.role}{" "}
          {player.alive === false ? "(dead)" : "(alive)"}
        </p>
      ))}
    </div>
  );
}

export default GameOver;

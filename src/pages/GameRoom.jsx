import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";

function GameRoom() {

  const { code } = useParams();

  const [room, setRoom] = useState(null);


  useEffect(() => {

    const roomRef = doc(db, "rooms", code);


    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {

        if (snapshot.exists()) {
          setRoom(snapshot.data());
        }

      }
    );


    return () => unsubscribe();

  }, [code]);


  if (!room) {
    return (
      <h2>
        Loading room...
      </h2>
    );
  }


  return (
    <div>

      <h1>Mafia Night</h1>


      <h2>
        Room Code: {code}
      </h2>


      <h3>
        Players ({room.players.length}/{room.maxPlayers})
      </h3>


      {room.players.map((player) => (
        <p key={player.id}>
          {player.name}
          {player.isHost && " (Host)"}
        </p>
      ))}


      <h3>
        Waiting for players...
      </h3>


    </div>
  );
}

export default GameRoom;
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";

function RoleReveal() {
  const { code } = useParams();

  const [role, setRole] = useState(null);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        const room = snapshot.data();

        const player = room.players.find(
          (p) => p.id === getPlayerId()
        );

        if (player) {
          setRole(player.role);
        }
      }
    });

    return () => unsubscribe();
  }, [code]);

  if (!role) {
    return (
      <h2>
        Revealing role...
      </h2>
    );
  }

  return (
    <div>
      <h1>Mafia Night</h1>

      <h2>Your Role</h2>

      <h1>
        {role}
      </h1>

    </div>
  );
}

export default RoleReveal;
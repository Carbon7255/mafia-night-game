import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot, updateDoc, getDoc } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";

function RoleReveal() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [role, setRole] = useState(null);


  // Get player's role
  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (!snapshot.exists()) return;

      const room = snapshot.data();

      const player = room.players.find(
        (p) => p.id === getPlayerId()
      );

      if (player) {
        setRole(player.role);
      }
    });

    return () => unsubscribe();

  }, [code]);


  // Move to night phase
  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (!snapshot.exists()) return;

      const room = snapshot.data();

      if (room.phase === "night") {
        navigate(`/night/${code}`);
      }
    });

    return () => unsubscribe();

  }, [code, navigate]);


// Only the host starts the night
useEffect(() => {
  if (!role) return;

  const timer = setTimeout(async () => {

    const roomRef = doc(db, "rooms", code.toUpperCase());

    const snap = await getDoc(roomRef);

    if (!snap.exists()) return;

    const room = snap.data();

    const player = room.players.find(
      (p) => p.id === getPlayerId()
    );

    if (!player) return;

    const isHost = room.hostId === player.id;

    if (!isHost) return;

    if (room.phase === "roleReveal") {
      await updateDoc(roomRef, {
        phase: "night",
        nightStartedAt: Date.now(),
      });
    }

  }, 10000);

  return () => clearTimeout(timer);

}, [role, code]);


  if (!role) {
    return <h2>Revealing role...</h2>;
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
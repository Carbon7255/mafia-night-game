import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { getPlayerId } from "../services/playerService";
import { useNavigate } from "react-router-dom";
import { updateDoc } from "firebase/firestore";
import { getDoc } from "firebase/firestore";

function RoleReveal() {
  const { code } = useParams();
  const navigate = useNavigate();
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

  useEffect(() => {
  const roomRef = doc(db, "rooms", code.toUpperCase());

  const unsubscribe = onSnapshot(roomRef, (snapshot) => {
    if (!snapshot.exists()) return;

    const room = snapshot.data();

    if (room.phase === "night") {
      navigate(`/night/${code}`);
    }
  });

  useEffect(() => {
  if (!role) return;

  const timer = setTimeout(async () => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const snap = await getDoc(roomRef);

    if (!snap.exists()) return;

    const room = snap.data();

    if (room.phase === "roleReveal") {
      await updateDoc(roomRef, {
        phase: "night",
      });
    }
  }, 10000);

  return () => clearTimeout(timer);

}, [role]);

  return () => unsubscribe();
}, [code, navigate]);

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
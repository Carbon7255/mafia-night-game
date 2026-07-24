import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";


// Stores each player's action under nightActions.<playerId> (a map, not an
// array). Re-submitting overwrites the previous entry for that player,
// which is what lets "Change Action" work.
export async function submitNightAction(roomCode, playerId, action) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  await updateDoc(roomRef, {
    [`nightActions.${playerId}`]: {
      playerId,
      ...action,
      confirmed: true,
      submittedAt: Date.now(),
    },


  });
}

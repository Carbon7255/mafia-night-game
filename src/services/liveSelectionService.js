import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

export async function updateLiveSelection(
  roomCode,
  playerId,
  targetId
) {
  await updateDoc(
    doc(db, "rooms", roomCode.toUpperCase()),
    {
      [`liveSelections.${playerId}`]:
      targetId,
    }
  );
}
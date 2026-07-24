import {
  doc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";

export async function updateMafiaLiveSelection(
  roomCode,
  playerId,
  targetId
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  await updateDoc(roomRef, {
    [`liveSelections.${playerId}`]:
      targetId,
  });
}

export async function updateDetectiveLiveSelection(
  roomCode,
  playerId,
  targetId
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  await updateDoc(roomRef, {
    [`detectiveLiveSelections.${playerId}`]:
      targetId,
  });
}
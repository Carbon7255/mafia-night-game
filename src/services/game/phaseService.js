import {
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase";


export async function transitionRoomPhase(
  roomCode,
  expectedPhase,
  nextPhase,
  additionalUpdates = {}
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  return runTransaction(
    db,
    async (transaction) => {
      const snapshot =
        await transaction.get(
          roomRef
        );

      if (!snapshot.exists()) {
        throw new Error(
          "Room not found"
        );
      }

      const room =
        snapshot.data();

      if (
        room.phase !== expectedPhase
      ) {
        return false;
      }

      transaction.update(
        roomRef,
        {
          phase: nextPhase,

          updatedAt:
            serverTimestamp(),



          ...additionalUpdates,
        }
      );

      return true;
    }
  );
}
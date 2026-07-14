import { db } from "../firebase";
import { doc, updateDoc } from "firebase/firestore";

export async function setPhase(roomCode, phase) {
  await updateDoc(doc(db, "rooms", roomCode.toUpperCase()), {
    phase,
  });
}
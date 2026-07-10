import { db } from "../firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export async function createRoom(roomCode) {
  await setDoc(doc(db, "rooms", roomCode), {
    status: "lobby",
    createdAt: serverTimestamp(),
    players: [],
  });
}
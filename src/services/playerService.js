import { db } from "../firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

function generatePlayerId() {
  return crypto.randomUUID();
}

export function getPlayerId() {
  let playerId = localStorage.getItem("playerId");

  if (!playerId) {
    playerId = generatePlayerId();
    localStorage.setItem("playerId", playerId);
  }

  return playerId;
}

export async function addPlayer(roomCode, name) {
  const playerId = getPlayerId();

await setDoc(
  doc(db, "rooms", roomCode, "players", playerId),
  {
    name,
    alive: true,
    connected: true,
    joinedAt: serverTimestamp(),
  },
  { merge: true }
);

  return playerId;
}
import { db } from "../firebase";
import {
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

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

export async function addPlayer(roomCode, playerName) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  const playerId = getPlayerId();

  await runTransaction(db, async (transaction) => {
    const roomSnapshot = await transaction.get(roomRef);

    if (!roomSnapshot.exists()) {
      throw new Error("Room not found");
    }

    const roomData = roomSnapshot.data();

    const players = roomData.players || [];

    const duplicate = players.some(
      (player) =>
        player.name.toLowerCase() === playerName.trim().toLowerCase()
    );

    if (duplicate) {
      throw new Error("Name already taken");
    }

    const newPlayer = {
      id: playerId,
      name: playerName.trim(),
      isHost: false,
      joinedAt: Date.now(),
    };

    transaction.update(roomRef, {
      players: [
        ...players,
        newPlayer,
      ],
      updatedAt: serverTimestamp(),
    });
  });
}
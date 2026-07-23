import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

import { resolveNight } from "./nightResolver";
import { checkWinCondition } from "./winService";

export async function runNightResolution(roomCode) {
  console.log("ENGINE STARTED", roomCode);
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  const snapshot = await getDoc(roomRef);

  if (!snapshot.exists()) {
    throw new Error("Room not found");
  }

  const room = snapshot.data();
  const actions = room.nightActions || {};
  const result = resolveNight(room);

  const doctorAction = Object.values(actions).find(
    (action) => action.role === "Doctor"
  );

  // Apply the resolver's output back onto the players array: deaths,
  // vest consumption, Godfather succession, and Doctor's last-protected
  // target (needed so they can't protect the same person twice in a row).
  const updatedPlayers = (room.players || []).map((player) => {
    const updated = { ...player };

    if (result.deaths.includes(player.id)) {
      updated.alive = false;
    }

    if (result.vestConsumed === player.id) {
      updated.vest = false;
    }

    if (result.newGodfather === player.id) {
      updated.role = "Godfather";
    }

    if (doctorAction && doctorAction.playerId === player.id) {
      updated.lastProtected = doctorAction.targetId || null;
    }

    return updated;
  });

  const winner = checkWinCondition(updatedPlayers);

  await updateDoc(roomRef, {
    players: updatedPlayers,
    nightResult: result,
    phase: winner ? "gameOver" : "morning",
    winner: winner || null,
    nightActions: {},
    nightNumber: (room.nightNumber || 1) + 1,
    morningStartedAt: winner ? null : Date.now(),
  });

  return result;
}

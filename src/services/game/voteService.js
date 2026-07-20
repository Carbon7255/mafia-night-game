import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { roleRules } from "../../data/roleRules";
import { checkWinCondition } from "./winService";

// Votes are stored as votes.<voterId> = targetId, same map pattern as
// nightActions, so re-voting overwrites cleanly.
export async function submitVote(roomCode, voterId, targetId) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  await updateDoc(roomRef, {
    [`votes.${voterId}`]: targetId,
  });
}

export async function resolveVoting(roomCode) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());
  const snapshot = await getDoc(roomRef);

  if (!snapshot.exists()) {
    throw new Error("Room not found");
  }

  const room = snapshot.data();
  const players = room.players || [];
  const votes = room.votes || {};

  // Judge's decision was locked in during the night that just ended.
  const executionCancelled = room.nightResult?.executionCancelled === true;

  let executedId = null;

  if (!executionCancelled) {
    const tally = {};

    Object.entries(votes).forEach(([voterId, targetId]) => {
      if (!targetId) return; // no vote / abstain doesn't count

      const voter = players.find((p) => p.id === voterId);
      if (!voter || voter.alive === false) return;

      const weight = roleRules[voter.role]?.votePower || 1;
      tally[targetId] = (tally[targetId] || 0) + weight;
    });

    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);

    // Only execute on a clear plurality — a tie for first means no one dies.
    if (sorted.length > 0 && (sorted.length === 1 || sorted[0][1] > sorted[1][1])) {
      executedId = sorted[0][0];
    }
  }

  const updatedPlayers = players.map((player) =>
    player.id === executedId ? { ...player, alive: false } : player
  );

  const winner = checkWinCondition(updatedPlayers);

  await updateDoc(roomRef, {
    players: updatedPlayers,
    executedId: executedId || null,
    executionCancelled,
    votes: {},
    winner: winner || null,
    phase: winner ? "gameOver" : "night",
    dayNumber: (room.dayNumber || 1) + 1,
    nightNumber: winner ? room.nightNumber || 1 : (room.nightNumber || 1) + 1,
    nightStartedAt: winner ? null : Date.now(),
  });

  return { executedId, winner };
}

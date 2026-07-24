import {
  doc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../../firebase";
import { roleRules } from "../../data/roleRules";
import { checkWinCondition } from "./winService";

export async function submitVote(
  roomCode,
  voterId,
  targetId
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  await updateDoc(roomRef, {
    [`votes.${voterId}`]:
      targetId,
  });
}

export async function resolveVoting(
  roomCode
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  let claimedRoom = null;

  const claimed = await runTransaction(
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
        room.phase !== "voting" ||
        room.votingResolving ===
          true
      ) {
        return false;
      }

      claimedRoom = room;

      transaction.update(
        roomRef,
        {
          votingResolving:
            true,
          updatedAt:
            serverTimestamp(),
        }
      );

      return true;
    }
  );

  if (!claimed || !claimedRoom) {
    return null;
  }

  try {
    const room =
      claimedRoom;

    const players =
      room.players || [];

    const votes =
      room.votes || {};

    const alivePlayers =
      players.filter(
        (player) =>
          player.alive !== false
      );

    const executionCancelled =
      room.nightResult
        ?.executionCancelled ===
      true;

    const tally = {};

    Object.entries(
      votes
    ).forEach(
      ([voterId, targetId]) => {
        if (!targetId) return;

        const voter =
          players.find(
            (player) =>
              player.id ===
              voterId
          );

        const target =
          players.find(
            (player) =>
              player.id ===
              targetId
          );

        if (
          !voter ||
          voter.alive ===
            false ||
          !target ||
          target.alive ===
            false
        ) {
          return;
        }

        const weight =
          roleRules[
            voter.role
          ]?.votePower || 1;

        tally[targetId] =
          (
            tally[targetId] ||
            0
          ) + weight;
      }
    );

    const sorted =
      Object.entries(
        tally
      ).sort(
        (first, second) =>
          second[1] -
          first[1]
      );

    let executedId =
      null;

    let tie = false;

    if (
      !executionCancelled &&
      sorted.length > 0
    ) {
      if (
        sorted.length > 1 &&
        sorted[0][1] ===
          sorted[1][1]
      ) {
        tie = true;
      } else {
        executedId =
          sorted[0][0];
      }
    }

    const updatedPlayers =
      players.map(
        (player) =>
          player.id ===
          executedId
            ? {
                ...player,
                alive: false,
              }
            : player
      );

    const winner =
      checkWinCondition(
        updatedPlayers
      );

    const counts =
      sorted.map(
        ([targetId, count]) => {
          const target =
            players.find(
              (player) =>
                player.id ===
                targetId
            );

          return {
            targetId,
            name:
              target?.name ||
              "Unknown",
            votes: count,
          };
        }
      );

    const revealedVotes =
      room.gameMode ===
      "oldSchoolMafia"
        ? Object.entries(
            votes
          )
            .map(
              ([
                voterId,
                targetId,
              ]) => {
                const voter =
                  players.find(
                    (player) =>
                      player.id ===
                      voterId
                  );

                const target =
                  targetId
                    ? players.find(
                        (player) =>
                          player.id ===
                          targetId
                      )
                    : null;

                if (
                  !voter ||
                  voter.alive ===
                    false
                ) {
                  return null;
                }

                return {
                  voterId,
                  voterName:
                    voter.name,
                  targetId:
                    targetId ||
                    null,
                  targetName:
                    target?.name ||
                    "Abstain",
                };
              }
            )
            .filter(Boolean)
        : [];

    const voteResult = {
      counts,
      ballotsCast:
        Object.keys(
          votes
        ).length,
      eligibleVoters:
        alivePlayers.length,
      executedId,
      executionCancelled,
      tie,
      revealedVotes,
    };

    await updateDoc(
      roomRef,
      {
        players:
          updatedPlayers,

        executedId:
          executedId || null,

        executionCancelled,
        voteResult,

        votes: {},

        winner:
          winner || null,

        phase:
          "voteResults",

        voteResultsStartedAt:
          serverTimestamp(),

        votingResolving:
          false,

        updatedAt:
          serverTimestamp(),
      }
    );

    return {
      executedId,
      winner,
      voteResult,
    };
  } catch (error) {
    await updateDoc(
      roomRef,
      {
        votingResolving:
          false,
      }
    );

    throw error;
  }
}

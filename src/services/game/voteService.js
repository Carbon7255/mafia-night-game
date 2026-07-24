import {
  doc,
  runTransaction,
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

  await runTransaction(
    db,
    async (transaction) => {
      const snapshot =
        await transaction.get(roomRef);

      if (!snapshot.exists()) {
        throw new Error("Room not found");
      }

      const room = snapshot.data();

      if (room.phase !== "voting") {
        throw new Error(
          "Voting has already ended"
        );
      }

      const voter =
        room.players?.find(
          (player) =>
            player.id === voterId
        );

      if (!voter || voter.alive === false) {
        throw new Error(
          "You cannot vote"
        );
      }

      transaction.update(roomRef, {
        [`votes.${voterId}`]:
          targetId || null,
      });
    }
  );
}

export async function resolveVoting(
  roomCode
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
        await transaction.get(roomRef);

      if (!snapshot.exists()) {
        throw new Error("Room not found");
      }

      const room = snapshot.data();

      if (room.phase !== "voting") {
        return {
          alreadyResolved: true,
        };
      }

      const players =
        room.players || [];

      const votes =
        room.votes || {};

      const executionCancelled =
        room.nightResult
          ?.executionCancelled === true;

      const tally = {};
      let abstainVotes = 0;
      let ballotsCast = 0;

      Object.entries(votes).forEach(
        ([voterId, targetId]) => {
          const voter = players.find(
            (player) =>
              player.id === voterId
          );

          if (
            !voter ||
            voter.alive === false
          ) {
            return;
          }

          ballotsCast += 1;

          const votePower =
            roleRules[voter.role]
              ?.votePower || 1;

          if (!targetId) {
            abstainVotes += votePower;
            return;
          }

          const target = players.find(
            (player) =>
              player.id === targetId
          );

          if (
            !target ||
            target.alive === false
          ) {
            return;
          }

          tally[targetId] =
            (tally[targetId] || 0) +
            votePower;
        }
      );

      const sortedVotes =
        Object.entries(tally)
          .map(
            ([targetId, count]) => ({
              targetId,
              count,
            })
          )
          .sort(
            (first, second) =>
              second.count -
              first.count
          );

      const tie =
        sortedVotes.length > 1 &&
        sortedVotes[0].count ===
          sortedVotes[1].count;

      let executedId = null;

      if (
        !executionCancelled &&
        !tie &&
        sortedVotes.length > 0
      ) {
        executedId =
          sortedVotes[0].targetId;
      }

      const updatedPlayers =
        players.map((player) =>
          player.id === executedId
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
        sortedVotes.map((entry) => {
          const target =
            players.find(
              (player) =>
                player.id ===
                entry.targetId
            );

          return {
            targetId:
              entry.targetId,
            name:
              target?.name ||
              "Unknown",
            votes: entry.count,
          };
        });

      if (abstainVotes > 0) {
        counts.push({
          targetId: null,
          name: "Abstain",
          votes: abstainVotes,
        });
      }

      const eligibleVoters =
        players.filter(
          (player) =>
            player.alive !== false
        ).length;

        const revealedVotes =
          room.gameMode === "oldSchoolMafia"
            ? Object.entries(votes)
                .map(([voterId, targetId]) => {
                  const voter = players.find(
                    (player) => player.id === voterId
                  );

                  const target = targetId
                    ? players.find(
                        (player) => player.id === targetId
                      )
                    : null;

                  if (!voter || voter.alive === false) {
                    return null;
                  }

                  return {
                    voterId,
                    voterName: voter.name,
                    targetId: targetId || null,
                    targetName: target?.name || "Abstain",
                  };
                })
                .filter(Boolean)
            : [];

      transaction.update(roomRef, {
        players: updatedPlayers,

        voteResult: {
          counts,
          ballotsCast,
          eligibleVoters,
          executedId,
          executionCancelled,
          tie,
        },

        executedId:
          executedId || null,

        executionCancelled,

        winner:
          winner || null,

        votes: {},

        phase: "voteResults",

        voteResultsStartedAt:
          Date.now(),
      });

      return {
        executedId,
        executionCancelled,
        tie,
        winner,
        counts,
      };
    }
  );
}
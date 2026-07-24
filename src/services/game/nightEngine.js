import {
  doc,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../../firebase";
import { resolveNight } from "./nightResolver";
import { resolveOldSchoolNight } from "./oldSchoolNightResolver";
import { checkWinCondition } from "./winService";

export async function runNightResolution(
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
        room.phase !== "night" ||
        room.nightResolving === true
      ) {
        return false;
      }

      claimedRoom = room;

      transaction.update(
        roomRef,
        {
          nightResolving: true,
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
    const room = claimedRoom;
    const actions =
      room.nightActions || {};

    const result =
      room.gameMode ===
      "oldSchoolMafia"
        ? resolveOldSchoolNight(
            room
          )
        : resolveNight(room);

    const doctorActions =
      Object.values(
        actions
      ).filter(
        (action) =>
          action.role ===
          "Doctor"
      );

    const updatedPlayers =
      (
        room.players || []
      ).map((player) => {
        const updated = {
          ...player,
        };

        if (
          result.deaths.includes(
            player.id
          )
        ) {
          updated.alive =
            false;
        }

        if (
          result.vestConsumed ===
          player.id
        ) {
          updated.vest =
            false;
        }

        if (
          result.newGodfather ===
          player.id
        ) {
          updated.role =
            "Godfather";
        }

        const doctorAction =
          doctorActions.find(
            (action) =>
              action.playerId ===
              player.id
          );

        if (doctorAction) {
          updated.lastProtected =
            doctorAction.targetId ||
            null;
        }

        if (
          result.vigilanteLostPower?.includes(
            player.id
          )
        ) {
          updated.lostKillPower =
            true;
        }

        return updated;
      });

    const winner =
      checkWinCondition(
        updatedPlayers
      );

    await updateDoc(
      roomRef,
      {
        players:
          updatedPlayers,

        nightResult:
          result,

        phase: winner
          ? "gameOver"
          : "morning",

        winner:
          winner || null,

        nightActions: {},
        liveSelections: {},
        detectiveLiveSelections:
          {},

        morningStartedAt:
          winner
            ? null
            : serverTimestamp(),

        nightResolving:
          false,

        updatedAt:
          serverTimestamp(),
      }
    );

    return result;
  } catch (error) {
    await updateDoc(
      roomRef,
      {
        nightResolving:
          false,
      }
    );

    throw error;
  }
}

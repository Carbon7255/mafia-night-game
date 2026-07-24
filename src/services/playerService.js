import {
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";


const PLAYER_ID_KEY =
  "playerId";

export function getPlayerId() {
  let playerId =
    localStorage.getItem(
      PLAYER_ID_KEY
    );

  if (!playerId) {
    playerId =
      crypto.randomUUID();

    localStorage.setItem(
      PLAYER_ID_KEY,
      playerId
    );
  }

  return playerId;
}

export async function addPlayer(
  roomCode,
  playerName
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  const playerId =
    getPlayerId();

  const cleanName =
    playerName.trim();

  if (!cleanName) {
    throw new Error(
      "Enter your name."
    );
  }

  return runTransaction(
    db,
    async (transaction) => {
      const snapshot =
        await transaction.get(
          roomRef
        );

      if (!snapshot.exists()) {
        throw new Error(
          "Room not found."
        );
      }

      const room =
        snapshot.data();

      const players =
        room.players || [];

      /*
        RETURNING PLAYER

        If this browser already owns a player
        inside the room, reconnect without
        creating another player.
      */
      const existingPlayer =
        players.find(
          (player) =>
            player.id === playerId
        );

      if (existingPlayer) {
        transaction.update(
          roomRef,
          {
            updatedAt:
              serverTimestamp(),


          }
        );

        return {
          player:
            existingPlayer,

          reconnected:
            true,

          phase:
            room.phase ||
            "lobby",
        };
      }

      /*
        DUPLICATE NAME

        Another device cannot take an existing
        player's name.
      */
      const duplicateName =
        players.some(
          (player) =>
            player.name
              .trim()
              .toLowerCase() ===
            cleanName.toLowerCase()
        );

      if (duplicateName) {
        throw new Error(
          "That name is already being used."
        );
      }

      /*
        NEW PLAYERS MAY ONLY JOIN
        WHILE THE ROOM IS IN THE LOBBY.
      */
      if (
        room.phase !== "lobby" ||
        room.status !== "lobby"
      ) {
        throw new Error(
          "This game has already started."
        );
      }

      if (
        players.length >=
        room.maxPlayers
      ) {
        throw new Error(
          "This room is full."
        );
      }

      const newPlayer = {
        id: playerId,
        name: cleanName,
        isHost: false,
        joinedAt:
          Date.now(),
      };

      transaction.update(
        roomRef,
        {
          players: [
            ...players,
            newPlayer,
          ],

          updatedAt:
            serverTimestamp(),


        }
      );

      return {
        player:
          newPlayer,

        reconnected:
          false,

        phase:
          room.phase ||
          "lobby",
      };
    }
  );
}
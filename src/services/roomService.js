import {
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

export async function createRoom(roomCode, data) {
  await setDoc(doc(db, "rooms", roomCode.toUpperCase()), {
    status: "lobby",

    createdAt: serverTimestamp(),

    hostId: data.hostId,

    hostName: data.hostName,

    maxPlayers: data.maxPlayers,

    roles: data.roles,

    players: [
      {
        id: data.hostId,
        name: data.hostName,
        isHost: true,
        joinedAt: Date.now(),
      },
    ],
  });
}

export async function roomExists(roomCode) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  const roomSnapshot = await getDoc(roomRef);

  return roomSnapshot.exists();
}

export async function startGame(roomCode) {
  const roomRef = doc(db, "rooms", roomCode.toUpperCase());

  const roomSnap = await getDoc(roomRef);

  if (!roomSnap.exists()) {
    throw new Error("Room not found");
  }

  const room = roomSnap.data();

  const roles = [...room.roles.finalRoles];

  const shuffledRoles = roles.sort(
    () => Math.random() - 0.5
  );

  const updatedPlayers = room.players.map(
    (player, index) => ({
      ...player,
      role: shuffledRoles[index],
      alive: true,
      ...(shuffledRoles[index] === "Bodyguard" ? { vest: true } : {}),
    })
  );


  await updateDoc(roomRef, {
  players: updatedPlayers,

  status: "playing",

  phase: "roleReveal",

  dayNumber: 1,

  nightNumber: 1,
  });
}
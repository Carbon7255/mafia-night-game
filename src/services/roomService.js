import {
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
  collection,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase";

export async function createRoom(roomCode, data) {

  await setDoc(doc(db, "rooms", roomCode), {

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
      }
    ],

  });

}

export async function roomExists(roomCode) {
  const roomRef = doc(db, "rooms", roomCode);
  const roomSnap = await getDoc(roomRef);

  return roomSnap.exists();
}

export async function isNameTaken(roomCode, name) {
  const playersRef = collection(db, "rooms", roomCode, "players");
  const snapshot = await getDocs(playersRef);

  return snapshot.docs.some(
    (player) =>
      player.data().name.toLowerCase() === name.trim().toLowerCase()
  );
}
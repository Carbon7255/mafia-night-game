
import {
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";

export async function createRoom(
  roomCode,
  data
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  await setDoc(roomRef, {
    status: "lobby",
    phase: "lobby",

    createdAt:
      serverTimestamp(),
    updatedAt:
      serverTimestamp(),

    hostId: data.hostId,
    hostName: data.hostName,

    maxPlayers:
      data.maxPlayers,

    gameMode:
      data.gameMode ||
      "classic",

    roleCounts:
      data.gameMode ===
      "oldSchoolMafia"
        ? data.roleCounts ||
          null
        : null,

    timers:
      data.timers || {
        roleReveal: 10,
        night: 60,
        discussion: 180,
        voting: 60,
        voteResults: 10,
      },

    roles: data.roles,

    selectedSpecialRoles:
      data.selectedSpecialRoles ||
      [],

    players: [
      {
        id: data.hostId,
        name: data.hostName,
        isHost: true,
        joinedAt:
          Date.now(),
      },
    ],

    nightActions: {},
    votes: {},
    liveSelections: {},
    detectiveLiveSelections:
      {},
    nightResolving: false,
    votingResolving: false,
  });
}

export async function roomExists(
  roomCode
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  const roomSnapshot =
    await getDoc(roomRef);

  return roomSnapshot.exists();
}

export async function startGame(
  roomCode
) {
  const roomRef = doc(
    db,
    "rooms",
    roomCode.toUpperCase()
  );

  const roomSnap =
    await getDoc(roomRef);

  if (!roomSnap.exists()) {
    throw new Error(
      "Room not found"
    );
  }

  const room =
    roomSnap.data();

  const players =
    room.players || [];

  // Restore the original minimum player requirement.
  if (players.length < 8) {
    throw new Error(
      "At least 8 players are required to start the game."
    );
  }

  const roles = [
    ...(
      room.roles
        ?.finalRoles || []
    ),
  ];

  if (
    players.length !==
    roles.length
  ) {
    throw new Error(
      `The room has ${players.length} players but ${roles.length} roles.`
    );
  }

  const shuffledRoles = [
    ...roles,
  ];

  for (
    let index =
      shuffledRoles.length -
      1;
    index > 0;
    index -= 1
  ) {
    const randomIndex =
      Math.floor(
        Math.random() *
          (index + 1)
      );

    [
      shuffledRoles[index],
      shuffledRoles[
        randomIndex
      ],
    ] = [
      shuffledRoles[
        randomIndex
      ],
      shuffledRoles[index],
    ];
  }

  const updatedPlayers =
    players.map(
      (player, index) => {
        const role =
          shuffledRoles[
            index
          ];

        return {
          ...player,
          role,
          alive: true,
          lastProtected:
            null,
          lostKillPower:
            false,
          ...(role ===
          "Bodyguard"
            ? { vest: true }
            : {}),
        };
      }
    );

  await updateDoc(
    roomRef,
    {
      players:
        updatedPlayers,

      status: "playing",
      phase:
        "roleReveal",

      dayNumber: 1,
      nightNumber: 1,

      roleRevealStartedAt:
        serverTimestamp(),

      nightActions: {},
      votes: {},
      nightResult: null,
      voteResult: null,
      winner: null,

      liveSelections: {},
      detectiveLiveSelections:
        {},
      nightResolving:
        false,
      votingResolving:
        false,

      updatedAt:
        serverTimestamp(),
    }
  );
}

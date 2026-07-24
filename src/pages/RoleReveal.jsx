import { useParams } from "react-router-dom";
import {
  useEffect,
  useState,
} from "react";
import {
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import {
  serverTimestamp,
} from "firebase/firestore";

import { useSynchronizedTimer } from "../hooks/useSynchronizedTimer";
import { transitionRoomPhase } from "../services/game/phaseService";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { getRoleInfo } from "../data/roleInfo";
import { usePhaseSync } from "../hooks/usePhaseSync";

const DEFAULT_REVEAL_TIME = 10;

function RoleReveal() {
  const { code } = useParams();
  const isHost =
  room?.hostId ===
    currentPlayer?.id ||
  currentPlayer?.isHost === true;

async function beginNight() {
  await transitionRoomPhase(
    code,
    "roleReveal",
    "night",
    {
      nightStartedAt:
        serverTimestamp(),

      nightActions: {},
      liveSelections: {},
      detectiveLiveSelections: {},
    }
  );
}

const remaining =
  useSynchronizedTimer({
    startedAt:
      room?.roleRevealStartedAt,

    durationSeconds:
      revealDuration,

    enabled:
      room?.phase ===
      "roleReveal",

    shouldFinish: isHost,

    onFinish: beginNight,
  });

  const [room, setRoom] = useState(null);

  const [
    currentPlayer,
    setCurrentPlayer,
  ] = useState(null);


  useEffect(() => {
    const roomRef = doc(
      db,
      "rooms",
      code.toUpperCase()
    );

    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (!snapshot.exists()) return;

        const roomData =
          snapshot.data();

        setRoom(roomData);

        const player =
          roomData.players?.find(
            (item) =>
              item.id ===
              getPlayerId()
          );

        setCurrentPlayer(
          player || null
        );
      }
    );

    return () => unsubscribe();
  }, [code]);

  usePhaseSync(
    room?.phase,
    code,
    "roleReveal"
  );

  const revealDuration =
    room?.timers?.roleReveal ||
    DEFAULT_REVEAL_TIME;

  const roleRevealStartedAt =
    room?.roleRevealStartedAt;

  useEffect(() => {
    if (!roleRevealStartedAt) {
      return;
    }

    function updateRemaining() {
      const elapsed = Math.floor(
        (
          Date.now() -
          roleRevealStartedAt
        ) / 1000
      );

      setRemaining(
        Math.max(
          0,
          revealDuration - elapsed
        )
      );
    }

    updateRemaining();

    const interval = setInterval(
      updateRemaining,
      250
    );

    return () =>
      clearInterval(interval);
  }, [
    roleRevealStartedAt,
    revealDuration,
  ]);

  useEffect(() => {
    if (
      !room ||
      !currentPlayer ||
      !roleRevealStartedAt ||
      room.phase !== "roleReveal"
    ) {
      return;
    }

    const isHost =
      room.hostId ===
        currentPlayer.id ||
      currentPlayer.isHost === true;

    if (!isHost) {
      return;
    }

    const elapsed =
      Date.now() -
      roleRevealStartedAt;

    const timeLeft = Math.max(
      0,
      revealDuration * 1000 -
        elapsed
    );

    const timer = setTimeout(
      async () => {
        try {
          const roomRef = doc(
            db,
            "rooms",
            code.toUpperCase()
          );

          const snapshot =
            await getDoc(roomRef);

          if (!snapshot.exists()) {
            return;
          }

          const latestRoom =
            snapshot.data();

          if (
            latestRoom.phase !==
            "roleReveal"
          ) {
            return;
          }

          await updateDoc(roomRef, {
            phase: "night",
            nightStartedAt:
              Date.now(),
            nightActions: {},
            liveSelections: {},
            detectiveLiveSelections: {},
          });
        } catch (error) {
          console.error(
            "Could not start night:",
            error
          );
        }
      },
      timeLeft
    );

    return () =>
      clearTimeout(timer);
  }, [
    room?.phase,
    room?.hostId,
    currentPlayer?.id,
    currentPlayer?.isHost,
    code,
    roleRevealStartedAt,
    revealDuration,
  ]);

  if (!room || !currentPlayer) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />

          <h2>
            Revealing Role...
          </h2>
        </div>
      </div>
    );
  }

  const info = getRoleInfo(
    currentPlayer.role,
    room.gameMode
  );

  const isOldSchoolMafiaTeam =
    room.gameMode ===
      "oldSchoolMafia" &&
    (
      currentPlayer.role ===
        "Mafia" ||
      currentPlayer.role ===
        "Godfather"
    );

  const mafiaTeammates =
    isOldSchoolMafiaTeam
      ? room.players.filter(
          (player) =>
            player.id !==
              currentPlayer.id &&
            (
              player.role ===
                "Mafia" ||
              player.role ===
                "Godfather"
            )
        )
      : [];

  const timerClass =
    remaining <= 3
      ? "timer-badge timer-danger"
      : remaining <= 5
        ? "timer-badge timer-warning"
        : "timer-badge";

  return (
    <div className="page">
      <div className="game-card role-reveal-card">
        <div className="phase-row">
          <span className="phase-label">
            ROLE REVEAL
          </span>

          <span
            className={timerClass}
          >
            {remaining}s
          </span>
        </div>

        <p className="section-text">
          Keep your role secret.
        </p>

        <div
          className="role-display"
          style={{
            borderColor:
              info.color,
            boxShadow:
              `0 0 28px ${info.color}35`,
          }}
        >
          <div
            className="role-icon"
            style={{
              color: info.color,
            }}
          >
            {info.icon}
          </div>

          <p
            className="team-label"
            style={{
              color: info.color,
            }}
          >
            {info.team}
          </p>

          <h1 className="role-name">
            {currentPlayer.role}
          </h1>
        </div>

        {isOldSchoolMafiaTeam && (
          <div className="old-school-team-card">
            <p className="info-heading">
              Mafia Team
            </p>

            {mafiaTeammates.length ===
            0 ? (
              <p className="info-text">
                You have no Mafia teammates.
              </p>
            ) : (
              <div className="old-school-team-list">
                {mafiaTeammates.map(
                  (teammate) => (
                    <div
                      key={teammate.id}
                      className="old-school-team-row"
                    >
                      <span className="target-avatar">
                        {teammate.name
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </span>

                      <div>
                        <strong>
                          {teammate.name}
                        </strong>

                        <p>
                          {teammate.role}
                        </p>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}

        <div className="info-card">
          <p className="info-heading">
            Ability
          </p>

          <p className="info-text">
            {info.ability}
          </p>
        </div>

        {info.rules.length > 0 && (
          <div className="info-card">
            <p className="info-heading">
              Rules
            </p>

            <div className="rule-list">
              {info.rules.map(
                (rule) => (
                  <p key={rule}>
                    • {rule}
                  </p>
                )
              )}
            </div>
          </div>
        )}

        <div className="info-card">
          <p className="info-heading">
            Goal
          </p>

          <p className="info-text">
            {info.goal}
          </p>
        </div>

        <p className="reveal-warning">
          Night begins automatically in{" "}
          {remaining} seconds.
        </p>
      </div>
    </div>
  );
}

export default RoleReveal;
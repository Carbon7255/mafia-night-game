import { useParams } from "react-router-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  doc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { usePhaseSync } from "../hooks/usePhaseSync";
import { transitionRoomPhase } from "../services/game/phaseService";
import RoleModal from "../components/game/RoleModal";

const DEFAULT_DISCUSSION_DURATION = 180;

function Morning() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [continuing, setContinuing] =
    useState(false);
  const [remaining, setRemaining] =
    useState(DEFAULT_DISCUSSION_DURATION);
  const [showRole, setShowRole] =
    useState(false);

  const transitionedRef = useRef(false);

  useEffect(() => {
    const roomRef = doc(
      db,
      "rooms",
      code.toUpperCase()
    );

    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setRoom(snapshot.data());
        }
      }
    );

    return () => unsubscribe();
  }, [code]);

  const player = room?.players?.find(
    (item) => item.id === getPlayerId()
  );

  const isHost =
    room?.hostId === player?.id ||
    player?.isHost === true;

  const discussionDuration =
    room?.timers?.discussion ||
    DEFAULT_DISCUSSION_DURATION;

  const morningStartedAt =
    room?.morningStartedAt;

  useEffect(() => {
    if (!morningStartedAt) return;

    function updateRemaining() {
      const elapsed = Math.floor(
        (Date.now() - morningStartedAt) /
          1000
      );

      setRemaining(
        Math.max(
          0,
          discussionDuration - elapsed
        )
      );
    }

    updateRemaining();

    const interval = setInterval(
      updateRemaining,
      250
    );

    return () => clearInterval(interval);
  }, [
    morningStartedAt,
    discussionDuration,
  ]);

  const continueToVoting = useCallback(
    async () => {
      if (
        !isHost ||
        continuing ||
        transitionedRef.current
      ) {
        return;
      }

      transitionedRef.current = true;
      setContinuing(true);

      try {
        const changed =
          await transitionRoomPhase(
            code,
            "morning",
            "voting",
            {
              votes: {},
              votingStartedAt: Date.now(),
            }
          );

        if (!changed) {
          transitionedRef.current = false;
        }
      } catch (error) {
        transitionedRef.current = false;
        console.error(
          "Could not start voting:",
          error
        );
      } finally {
        setContinuing(false);
      }
    },
    [code, isHost, continuing]
  );

  useEffect(() => {
    if (
      !isHost ||
      !morningStartedAt ||
      transitionedRef.current
    ) {
      return;
    }

    const elapsed =
      Date.now() - morningStartedAt;

    const timeLeft = Math.max(
      0,
      discussionDuration * 1000 -
        elapsed
    );

    const timer = setTimeout(
      continueToVoting,
      timeLeft
    );

    return () => clearTimeout(timer);
  }, [
    isHost,
    morningStartedAt,
    discussionDuration,
    continueToVoting,
  ]);

  usePhaseSync(
    room?.phase,
    code,
    "morning"
  );

  if (!room || !player) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading Morning...</h2>
        </div>
      </div>
    );
  }

  const result =
    room.nightResult || {};

  const deaths =
    result.deaths || [];

  const deadPlayers =
    room.players.filter((item) =>
      deaths.includes(item.id)
    );

  const myInvestigation =
    result.investigations?.find(
      (investigation) =>
        investigation.playerId ===
        player.id
    );

  const mySpyReport =
    result.spyReports?.find(
      (report) =>
        report.playerId === player.id
    );

  const spyTarget = room.players.find(
    (item) =>
      item.id === mySpyReport?.visited
  );

  const timerClass =
    remaining <= 10
      ? "timer-badge timer-danger"
      : remaining <= 20
        ? "timer-badge timer-warning"
        : "timer-badge";

  return (
    <div className="page">
      <div className="game-card morning-card">
        <div className="phase-row">
          <span className="phase-label">
            MORNING — DAY{" "}
            {room.dayNumber || 1}
          </span>

          <span className={timerClass}>
            {remaining}s
          </span>
        </div>

        <button
          type="button"
          className="role-open-btn"
          onClick={() =>
            setShowRole(true)
          }
        >
          Role
        </button>

        <RoleModal
          role={player.role}
          open={showRole}
          gameMode={room.gameMode}
          onClose={() =>
            setShowRole(false)
          }
        />

        <div className="morning-hero">
          <div className="morning-icon">
            ☀
          </div>

          <h1>Morning Has Arrived</h1>

          <p>
            The town gathers to discover what
            happened during the night.
          </p>
        </div>

        <div
          className={
            deadPlayers.length === 0
              ? "morning-result-card safe-morning"
              : "morning-result-card danger-morning"
          }
        >
          {deadPlayers.length === 0 ? (
            <>
              <div className="morning-result-icon">
                ✓
              </div>

              <h2>No One Died</h2>
              <p>Everyone survived the night.</p>
            </>
          ) : (
            <>
              <div className="morning-result-icon">
                !
              </div>

              <h2>
                {deadPlayers.length === 1
                  ? "One Player Died"
                  : `${deadPlayers.length} Players Died`}
              </h2>

              <div className="dead-player-list">
                {deadPlayers.map(
                  (deadPlayer) => (
                    <div
                      key={deadPlayer.id}
                      className="dead-player-card"
                    >
                      <span className="dead-avatar">
                        {deadPlayer.name
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </span>

                      <strong>
                        {deadPlayer.name}
                      </strong>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>

        {myInvestigation && (
          <div className="private-result-card investigation-card">
            <p className="private-result-label">
              PRIVATE DETECTIVE RESULT
            </p>

            <h2>
              Result:{" "}
              {myInvestigation.result}
            </h2>

            <p>
              Only you can see this information.
            </p>
          </div>
        )}

        {mySpyReport && (
          <div className="private-result-card spy-result-card">
            <p className="private-result-label">
              PRIVATE SPY REPORT
            </p>

            <h2>
              {spyTarget
                ? `They visited ${spyTarget.name}`
                : "They visited no one"}
            </h2>

            <p>
              Only you can see this information.
            </p>
          </div>
        )}

        <div className="discussion-card">
          <p className="info-heading">
            Discussion
          </p>

          <h2>Talk With the Town</h2>

          <p>
            Discuss what happened and decide who
            may be suspicious.
          </p>
        </div>

        {isHost ? (
          <button
            className="primary-btn"
            onClick={continueToVoting}
            disabled={continuing}
          >
            {continuing
              ? "Starting Voting..."
              : "Continue to Voting"}
          </button>
        ) : (
          <div className="host-waiting-card">
            <div className="waiting-pulse" />

            <p>
              Voting begins automatically in{" "}
              {remaining} seconds.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Morning;
import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { usePhaseSync } from "../hooks/usePhaseSync";

const DEFAULT_RESULTS_DURATION = 10;

function VoteResults() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [continuing, setContinuing] = useState(false);
  const [remaining, setRemaining] = useState(
    DEFAULT_RESULTS_DURATION
  );

  const continuedRef = useRef(false);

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

  const resultsDuration =
    room?.timers?.voteResults ||
    DEFAULT_RESULTS_DURATION;

  const voteResultsStartedAt =
    room?.voteResultsStartedAt;

  useEffect(() => {
    if (!voteResultsStartedAt) return;

    function updateRemaining() {
      const elapsed = Math.floor(
        (Date.now() - voteResultsStartedAt) / 1000
      );

      setRemaining(
        Math.max(
          0,
          resultsDuration - elapsed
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
    voteResultsStartedAt,
    resultsDuration,
  ]);

  usePhaseSync(
    room?.phase,
    code,
    "voteResults"
  );

  const currentPlayer = room?.players?.find(
    (player) =>
      player.id === getPlayerId()
  );

  const isHost =
    room?.hostId === currentPlayer?.id ||
    currentPlayer?.isHost === true;

  async function continueGame() {
    if (
      !room ||
      !isHost ||
      continuing ||
      continuedRef.current
    ) {
      return;
    }

    continuedRef.current = true;
    setContinuing(true);

    const roomRef = doc(
      db,
      "rooms",
      code.toUpperCase()
    );

    try {
      if (room.winner) {
        await updateDoc(roomRef, {
          phase: "gameOver",
        });

        return;
      }

      await updateDoc(roomRef, {
        phase: "night",

        dayNumber:
          (room.dayNumber || 1) + 1,

        nightNumber:
          (room.nightNumber || 1) + 1,

        nightStartedAt: Date.now(),

        nightActions: {},
      });
    } catch (error) {
      continuedRef.current = false;
      setContinuing(false);

      console.error(
        "Could not continue after vote results:",
        error
      );
    }
  }

  useEffect(() => {
    if (
      !room ||
      !isHost ||
      !voteResultsStartedAt ||
      continuedRef.current
    ) {
      return;
    }

    const elapsed =
      Date.now() - voteResultsStartedAt;

    const timeLeft = Math.max(
      0,
      resultsDuration * 1000 - elapsed
    );

    const timer = setTimeout(() => {
      continueGame();
    }, timeLeft);

    return () => clearTimeout(timer);
  }, [
    room,
    isHost,
    voteResultsStartedAt,
    resultsDuration,
  ]);

  if (!room) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />

          <h2>Counting Votes...</h2>
        </div>
      </div>
    );
  }

  if (!currentPlayer) {
    return (
      <div className="page">
        <div className="game-card">
          <h2>Player not found.</h2>
        </div>
      </div>
    );
  }

  const result = room.voteResult || {};
  const counts = result.counts || [];
  const revealedVotes =
  room.gameMode === "oldSchoolMafia"
    ? result.revealedVotes || []
    : [];

  const executedPlayer = room.players.find(
    (player) =>
      player.id === result.executedId
  );

  const highestVotes = Math.max(
    ...counts.map((item) => item.votes),
    1
  );

  const timerClass =
    remaining <= 3
      ? "timer-badge timer-danger"
      : remaining <= 5
        ? "timer-badge timer-warning"
        : "timer-badge";

  return (
    <div className="page">
      <div className="game-card vote-results-card">
        <div className="phase-row">
          <span className="phase-label">
            VOTE RESULTS
          </span>

          <span className={timerClass}>
            {remaining}s
          </span>
        </div>

        <div className="results-hero">
          <div className="results-icon">
            ✓
          </div>

          <h1>Votes Counted</h1>

          <p>
            {result.ballotsCast || 0}/
            {result.eligibleVoters || 0} players voted
          </p>
        </div>

        <div className="vote-count-list">
          {counts.length === 0 ? (
            <div className="empty-vote-result">
              No votes were cast.
            </div>
          ) : (
            counts.map((item) => {
              const percentage =
                (item.votes / highestVotes) *
                100;

              return (
                <div
                  key={
                    item.targetId ||
                    "abstain"
                  }
                  className="vote-count-card"
                >
                  <div className="vote-count-heading">
                    <strong>
                      {item.name}
                    </strong>

                    <span>
                      {item.votes}{" "}
                      {item.votes === 1
                        ? "vote"
                        : "votes"}
                    </span>
                  </div>

                  <div className="vote-bar-track">
                    <div
                      className="vote-bar-fill"
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {room.gameMode === "oldSchoolMafia" && (
          <div className="revealed-votes-section">
            <p className="info-heading">
              Who Voted for Whom
            </p>

            {revealedVotes.length === 0 ? (
              <div className="empty-vote-result">
                No votes were submitted.
              </div>
            ) : (
              <div className="revealed-vote-list">
                {revealedVotes.map((vote) => (
                  <div
                    key={vote.voterId}
                    className="revealed-vote-row"
                  >
                    <strong>{vote.voterName}</strong>

                    <span>→</span>

                    <strong className="revealed-vote-target">
                      {vote.targetName}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div
          className={
            result.executionCancelled
              ? "execution-result warning-result"
              : result.tie ||
                  !executedPlayer
                ? "execution-result neutral-result"
                : "execution-result danger-result"
          }
        >
          {result.executionCancelled ? (
            <>
              <div className="execution-result-icon">
                ⚖
              </div>

              <h2>Execution Cancelled</h2>

              <p>
                The Judge cancelled today's
                execution.
              </p>
            </>
          ) : result.tie ? (
            <>
              <div className="execution-result-icon">
                =
              </div>

              <h2>Vote Tied</h2>

              <p>
                No player was executed.
              </p>
            </>
          ) : executedPlayer ? (
            <>
              <div className="execution-result-icon">
                !
              </div>

              <h2>
                {executedPlayer.name} Was Executed
              </h2>

              <p>
                Their role remains secret.
              </p>
            </>
          ) : (
            <>
              <div className="execution-result-icon">
                —
              </div>

              <h2>No Execution</h2>

              <p>
                No player received enough votes.
              </p>
            </>
          )}
        </div>

        {isHost ? (
          <button
            className="primary-btn"
            onClick={continueGame}
            disabled={continuing}
          >
            {continuing
              ? "Continuing..."
              : room.winner
                ? "View Game Results"
                : "Continue to Night"}
          </button>
        ) : (
          <div className="host-waiting-card">
            <div className="waiting-pulse" />

            <p>
              Continuing automatically in{" "}
              {remaining} seconds...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default VoteResults;
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { usePhaseSync } from "../hooks/usePhaseSync";

function VoteResults() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [continuing, setContinuing] = useState(false);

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

  usePhaseSync(
    room?.phase,
    code,
    "voteResults"
  );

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

  const currentPlayer = room.players.find(
    (player) => player.id === getPlayerId()
  );

  const isHost =
    room.hostId === currentPlayer?.id ||
    currentPlayer?.isHost === true;

  const result = room.voteResult || {};
  const counts = result.counts || [];

  const executedPlayer = room.players.find(
    (player) => player.id === result.executedId
  );

  const highestVotes = Math.max(
    ...counts.map((item) => item.votes),
    1
  );

  async function continueGame() {
    if (!isHost || continuing) return;

    setContinuing(true);

    try {
      const roomRef = doc(
        db,
        "rooms",
        code.toUpperCase()
      );

      if (room.winner) {
        await updateDoc(roomRef, {
          phase: "gameOver",
        });

        return;
      }

      await updateDoc(roomRef, {
        phase: "night",
        dayNumber: (room.dayNumber || 1) + 1,
        nightNumber: (room.nightNumber || 1) + 1,
        nightStartedAt: Date.now(),
        nightActions: {},
      });
    } finally {
      setContinuing(false);
    }
  }

  return (
    <div className="page">
      <div className="game-card vote-results-card">
        <div className="phase-row">
          <span className="phase-label">
            VOTE RESULTS
          </span>

          <span className="day-badge">
            DAY {room.dayNumber || 1}
          </span>
        </div>

        <div className="results-hero">
          <div className="results-icon">✓</div>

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
                (item.votes / highestVotes) * 100;

              return (
                <div
                  key={item.targetId || "abstain"}
                  className="vote-count-card"
                >
                  <div className="vote-count-heading">
                    <strong>{item.name}</strong>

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

        <div
          className={
            result.executionCancelled
              ? "execution-result warning-result"
              : result.tie || !executedPlayer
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
                The Judge cancelled today's execution.
              </p>
            </>
          ) : result.tie ? (
            <>
              <div className="execution-result-icon">
                =
              </div>

              <h2>Vote Tied</h2>

              <p>No player was executed.</p>
            </>
          ) : executedPlayer ? (
            <>
              <div className="execution-result-icon">
                !
              </div>

              <h2>{executedPlayer.name} Was Executed</h2>

              <p>Their role remains secret.</p>
            </>
          ) : (
            <>
              <div className="execution-result-icon">
                —
              </div>

              <h2>No Execution</h2>

              <p>No player received enough votes.</p>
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
              Waiting for the host to continue...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default VoteResults;
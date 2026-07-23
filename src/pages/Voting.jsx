import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import {
  submitVote,
  resolveVoting,
} from "../services/game/voteService";
import { usePhaseSync } from "../hooks/usePhaseSync";

function Voting() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [selected, setSelected] = useState(null);
  const [voted, setVoted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tallying, setTallying] = useState(false);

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

  usePhaseSync(room?.phase, code, "voting");

  if (!room) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading Voting...</h2>
        </div>
      </div>
    );
  }

  const player = room.players.find(
    (item) => item.id === getPlayerId()
  );

  if (!player) {
    return (
      <div className="page">
        <div className="game-card">
          <h2>Player not found.</h2>
        </div>
      </div>
    );
  }

  const alivePlayers = room.players.filter(
    (item) => item.alive !== false
  );

  const votes = room.votes || {};
  const votedCount = Object.keys(votes).length;

  const isHost =
    room.hostId === player.id ||
    player.isHost === true;

  async function castVote(targetId) {
    if (submitting) return;

    setSubmitting(true);

    try {
      await submitVote(
        code,
        player.id,
        targetId
      );

      setVoted(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function tallyVotes() {
    if (!isHost || tallying) return;

    setTallying(true);

    try {
      await resolveVoting(code);
    } finally {
      setTallying(false);
    }
  }

  if (player.alive === false) {
    return (
      <div className="page">
        <div className="game-card voting-card">
          <div className="phase-row">
            <span className="phase-label">
              VOTING
            </span>

            <span className="day-badge">
              DAY {room.dayNumber || 1}
            </span>
          </div>

          <div className="vote-status-card">
            <div className="night-symbol">✕</div>

            <h1>You Are Dead</h1>

            <p>
              Watch the voting in silence.
            </p>

            <div className="vote-progress">
              {votedCount}/{alivePlayers.length} votes cast
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (voted) {
    return (
      <div className="page">
        <div className="game-card voting-card">
          <div className="phase-row">
            <span className="phase-label">
              VOTING
            </span>

            <span className="day-badge">
              DAY {room.dayNumber || 1}
            </span>
          </div>

          <div className="vote-status-card submitted-card">
            <div className="submitted-check">✓</div>

            <h1>Vote Submitted</h1>

            <p>
              Waiting for the other players.
            </p>

            <div className="vote-progress">
              {votedCount}/{alivePlayers.length} votes cast
            </div>
          </div>

          <button
            className="secondary-btn vote-change-button"
            onClick={() => setVoted(false)}
          >
            Change Vote
          </button>

          {isHost && (
            <button
              className="primary-btn"
              onClick={tallyVotes}
              disabled={tallying}
            >
              {tallying
                ? "Counting Votes..."
                : "Count Votes"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="game-card voting-card">
        <div className="phase-row">
          <span className="phase-label">
            VOTING
          </span>

          <span className="day-badge">
            DAY {room.dayNumber || 1}
          </span>
        </div>

        <div className="voting-hero">
          <div className="voting-icon">✓</div>

          <h1>Cast Your Vote</h1>

          <p>
            Who should be executed today?
          </p>
        </div>

        <div className="vote-progress-card">
          <span>Votes Cast</span>

          <strong>
            {votedCount}/{alivePlayers.length}
          </strong>
        </div>

        <div className="vote-target-grid">
          {alivePlayers
            .filter(
              (candidate) =>
                candidate.id !== player.id
            )
            .map((candidate) => {
              const isSelected =
                selected?.id === candidate.id;

              return (
                <button
                  key={candidate.id}
                  type="button"
                  className={
                    isSelected
                      ? "vote-target selected-vote-target"
                      : "vote-target"
                  }
                  onClick={() =>
                    setSelected(candidate)
                  }
                >
                  <span className="target-avatar">
                    {candidate.name
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </span>

                  <span>{candidate.name}</span>

                  {isSelected && (
                    <span className="target-check">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        <button
          className="abstain-button"
          onClick={() => setSelected(null)}
        >
          Abstain
        </button>

        <button
          className="primary-btn"
          disabled={!selected || submitting}
          onClick={() => castVote(selected.id)}
        >
          {submitting
            ? "Submitting..."
            : "Confirm Vote"}
        </button>

        <button
          className="secondary-btn abstain-confirm-button"
          disabled={submitting}
          onClick={() => castVote(null)}
        >
          Confirm Abstain
        </button>

        {isHost && (
          <button
            className="host-tally-button"
            onClick={tallyVotes}
            disabled={tallying}
          >
            {tallying
              ? "Counting Votes..."
              : "Count Votes Now"}
          </button>
        )}
      </div>
    </div>
  );
}

export default Voting;
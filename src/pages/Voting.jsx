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
import {
  submitVote,
  resolveVoting,
} from "../services/game/voteService";
import { usePhaseSync } from "../hooks/usePhaseSync";
import RoleModal from "../components/game/RoleModal";

const DEFAULT_VOTING_DURATION = 60;

function Voting() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [selected, setSelected] =
    useState(null);
  const [voted, setVoted] =
    useState(false);
  const [submitting, setSubmitting] =
    useState(false);
  const [tallying, setTallying] =
    useState(false);
  const [remaining, setRemaining] =
    useState(DEFAULT_VOTING_DURATION);
  const [showRole, setShowRole] =
    useState(false);

  const autoVoteRef = useRef(false);
  const votingResolvedRef = useRef(false);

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

  const alivePlayers =
    room?.players?.filter(
      (item) => item.alive !== false
    ) || [];

  const votes = room?.votes || {};

  const hasSubmittedVote =
    player &&
    Object.prototype.hasOwnProperty.call(
      votes,
      player.id
    );

  const votedCount =
    Object.keys(votes).length;

  const isHost =
    room?.hostId === player?.id ||
    player?.isHost === true;

  const votingDuration =
    room?.timers?.voting ||
    DEFAULT_VOTING_DURATION;

  const votingStartedAt =
    room?.votingStartedAt;

  useEffect(() => {
    if (hasSubmittedVote) {
      setVoted(true);
    }
  }, [hasSubmittedVote]);

  useEffect(() => {
    if (!votingStartedAt) return;

    function updateRemaining() {
      const elapsed = Math.floor(
        (Date.now() - votingStartedAt) /
          1000
      );

      setRemaining(
        Math.max(
          0,
          votingDuration - elapsed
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
    votingStartedAt,
    votingDuration,
  ]);

  const castVote = useCallback(
    async (targetId) => {
      if (
        !player ||
        submitting ||
        room?.phase !== "voting"
      ) {
        return;
      }

      setSubmitting(true);

      try {
        await submitVote(
          code,
          player.id,
          targetId
        );

        setVoted(true);
      } catch (error) {
        console.error(
          "Vote submission failed:",
          error
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      player,
      submitting,
      room?.phase,
      code,
    ]
  );

  useEffect(() => {
    if (
      remaining > 0 ||
      !room ||
      !player ||
      player.alive === false ||
      hasSubmittedVote ||
      autoVoteRef.current
    ) {
      return;
    }

    autoVoteRef.current = true;

    castVote(selected?.id || null).catch(
      () => {
        autoVoteRef.current = false;
      }
    );
  }, [
    remaining,
    room,
    player,
    selected,
    hasSubmittedVote,
    castVote,
  ]);

  const tallyVotes = useCallback(
    async () => {
      if (
        !isHost ||
        tallying ||
        votingResolvedRef.current
      ) {
        return;
      }

      votingResolvedRef.current = true;
      setTallying(true);

      try {
        await resolveVoting(code);
      } catch (error) {
        votingResolvedRef.current = false;

        console.error(
          "Voting resolution failed:",
          error
        );
      } finally {
        setTallying(false);
      }
    },
    [isHost, tallying, code]
  );

  useEffect(() => {
    if (
      !isHost ||
      !votingStartedAt ||
      votingResolvedRef.current
    ) {
      return;
    }

    const elapsed =
      Date.now() - votingStartedAt;

    const timeLeft = Math.max(
      0,
      votingDuration * 1000 -
        elapsed
    );

    const timer = setTimeout(
      tallyVotes,
      timeLeft + 800
    );

    return () => clearTimeout(timer);
  }, [
    isHost,
    votingStartedAt,
    votingDuration,
    tallyVotes,
  ]);

  usePhaseSync(
    room?.phase,
    code,
    "voting"
  );

  if (!room || !player) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading Voting...</h2>
        </div>
      </div>
    );
  }

  const timerClass =
    remaining <= 10
      ? "timer-badge timer-danger"
      : remaining <= 20
        ? "timer-badge timer-warning"
        : "timer-badge";

  const roleButton = (
    <>
      <button
        type="button"
        className="role-open-btn"
        onClick={() => setShowRole(true)}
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
    </>
  );

  const phaseHeader = (
    <div className="phase-row">
      <span className="phase-label">
        VOTING — DAY{" "}
        {room.dayNumber || 1}
      </span>

      <span className={timerClass}>
        {remaining}s
      </span>
    </div>
  );

  if (player.alive === false) {
    return (
      <div className="page">
        <div className="game-card voting-card">
          {phaseHeader}
          {roleButton}

          <div className="vote-status-card">
            <div className="night-symbol">
              ✕
            </div>

            <h1>You Are Dead</h1>

            <p>
              Watch the voting in silence.
            </p>

            <div className="vote-progress">
              {votedCount}/
              {alivePlayers.length} votes cast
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
          {phaseHeader}
          {roleButton}

          <div className="vote-status-card submitted-card">
            <div className="submitted-check">
              ✓
            </div>

            <h1>Vote Submitted</h1>

            <p>
              Waiting for the other players.
            </p>

            <div className="vote-progress">
              {votedCount}/
              {alivePlayers.length} votes cast
            </div>
          </div>

          {remaining > 0 && (
            <button
              type="button"
              className="secondary-btn vote-change-button"
              onClick={() =>
                setVoted(false)
              }
            >
              Change Vote
            </button>
          )}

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
        {phaseHeader}
        {roleButton}

        <div className="voting-hero">
          <div className="voting-icon">
            ✓
          </div>

          <h1>Cast Your Vote</h1>
          <p>Who should be executed today?</p>
        </div>

        <div className="vote-progress-card">
          <span>Votes Cast</span>

          <strong>
            {votedCount}/
            {alivePlayers.length}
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
                selected?.id ===
                candidate.id;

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

                  <span>
                    {candidate.name}
                  </span>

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
          className="primary-btn"
          disabled={
            !selected ||
            submitting ||
            remaining <= 0
          }
          onClick={() =>
            castVote(selected.id)
          }
        >
          {submitting
            ? "Submitting..."
            : "Confirm Vote"}
        </button>

        <button
          className="secondary-btn abstain-confirm-button"
          disabled={
            submitting ||
            remaining <= 0
          }
          onClick={() => castVote(null)}
        >
          Abstain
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
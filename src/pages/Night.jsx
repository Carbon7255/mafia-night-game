import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";

import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { nightActions } from "../data/nightActions";
import { roleRules } from "../data/roleRules";
import { getAvailableTargets } from "../services/game/nightService";
import { submitNightAction } from "../services/nightActionService";
import { startNightTimer } from "../services/game/nightTimerService";
import { usePhaseSync } from "../hooks/usePhaseSync";

const NIGHT_DURATION = 10;

const roleDescriptions = {
  Detective: "Investigate one player and learn whether they appear Town or Mafia.",
  Doctor: "Protect one player from tonight's attack.",
  Mayor: "You have no night action. Your vote counts twice during voting.",
  Judge: "Choose whether tomorrow's execution should be cancelled.",
  Vigilante: "Choose a possible target for tonight's kill.",
  Bodyguard: "Protect one player using your vest and sacrifice ability.",
  Spy: "Watch one player and learn who they visited tonight.",
  Mafia: "Choose a target. The Godfather decides whose target is used.",
  Godfather: "Choose which Mafia member or Vigilante performs tonight's kill.",
  "Town Roleblocker": "Choose one player and block their night action.",
  "Mafia Roleblocker": "Choose one player and block their night action.",
  Town: "You have no night action tonight.",
};

function getRoleColor(role) {
  if (role === "Mafia" || role === "Godfather" || role === "Mafia Roleblocker") {
    return "#ef4444";
  }

  if (role === "Judge") {
    return "#f59e0b";
  }

  if (role === "Vigilante") {
    return "#8b5cf6";
  }

  if (role === "Doctor") {
    return "#22c55e";
  }

  if (role === "Bodyguard") {
    return "#14b8a6";
  }

  return "#3b82f6";
}

function Night() {
  const { code } = useParams();

  const [room, setRoom] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [done, setDone] = useState(false);
  const [remaining, setRemaining] = useState(NIGHT_DURATION);
  const [submitting, setSubmitting] = useState(false);

  const timerStartedRef = useRef(false);

  useEffect(() => {
    const roomRef = doc(db, "rooms", code.toUpperCase());

    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        setRoom(snapshot.data());
      }
    });

    return () => unsubscribe();
  }, [code]);

  useEffect(() => {
    if (!room || timerStartedRef.current) return;

    const player = room.players.find(
      (item) => item.id === getPlayerId()
    );

    if (!player) return;

    const isHost = room.hostId === player.id;

    timerStartedRef.current = true;

    if (!isHost) return;

    const timer = startNightTimer(
      code,
      NIGHT_DURATION,
      true
    );

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [room, code]);

  const nightStartedAt = room?.nightStartedAt;

  useEffect(() => {
    if (!nightStartedAt) return;

    function updateRemaining() {
      const elapsed = Math.floor(
        (Date.now() - nightStartedAt) / 1000
      );

      setRemaining(
        Math.max(0, NIGHT_DURATION - elapsed)
      );
    }

    updateRemaining();

    const interval = setInterval(updateRemaining, 250);

    return () => clearInterval(interval);
  }, [nightStartedAt]);

  usePhaseSync(room?.phase, code, "night");

  if (!room) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading Night...</h2>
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

  const action = nightActions[player.role];
  const roleColor = getRoleColor(player.role);
  const description =
    roleDescriptions[player.role] ||
    "Complete your night action before time expires.";

  const timerClass =
    remaining <= 3
      ? "timer-badge timer-danger"
      : remaining <= 5
        ? "timer-badge timer-warning"
        : "timer-badge";

  if (player.alive === false) {
    return (
      <div className="page">
        <div className="game-card night-card">
          <div className="phase-row">
            <span className="phase-label">
              NIGHT {room.nightNumber || 1}
            </span>

            <span className={timerClass}>
              {remaining}s
            </span>
          </div>

          <div className="night-status-card">
            <div className="night-symbol">☾</div>
            <h1>You Are Dead</h1>
            <p>Watch the game in silence.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!action || action.type === "none") {
    return (
      <div className="page">
        <div className="game-card night-card">
          <div className="phase-row">
            <span className="phase-label">
              NIGHT {room.nightNumber || 1}
            </span>

            <span className={timerClass}>
              {remaining}s
            </span>
          </div>

          <div
            className="night-role-card"
            style={{
              borderColor: roleColor,
              boxShadow: `0 0 24px ${roleColor}25`,
            }}
          >
            <p
              className="night-team-label"
              style={{ color: roleColor }}
            >
              {roleRules[player.role]?.team || "Town"}
            </p>

            <h1>{player.role}</h1>

            <p>{description}</p>
          </div>

          <div className="night-status-card">
            <div className="waiting-pulse" />
            <h2>No Action Tonight</h2>
            <p>Waiting for the night to end...</p>
          </div>
        </div>
      </div>
    );
  }

  const targets =
    action.type === "target" || action.type === "killer"
      ? getAvailableTargets(
          player,
          room.players,
          roleRules,
          nightActions,
          {
            lastProtectedPlayer: player.lastProtected,
          }
        )
      : [];

  async function confirmAction() {
    if (submitting) return;

    setSubmitting(true);

    try {
      const payload = {
        role: player.role,
        type: action.type,
        targetId: selectedTarget?.id || null,
      };

      if (action.type === "judge") {
        payload.choice = selectedChoice;
      }

      await submitNightAction(
        code,
        player.id,
        payload
      );

      setDone(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="page">
        <div className="game-card night-card">
          <div className="phase-row">
            <span className="phase-label">
              NIGHT {room.nightNumber || 1}
            </span>

            <span className={timerClass}>
              {remaining}s
            </span>
          </div>

          <div className="night-status-card submitted-card">
            <div className="submitted-check">✓</div>

            <h1>Action Submitted</h1>

            <p>
              Waiting for the night to end.
            </p>
          </div>

          {remaining > 0 && (
            <button
              className="secondary-btn night-change-button"
              onClick={() => setDone(false)}
            >
              Change Action
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="game-card night-card">
        <div className="phase-row">
          <span className="phase-label">
            NIGHT {room.nightNumber || 1}
          </span>

          <span className={timerClass}>
            {remaining}s
          </span>
        </div>

        <div
          className="night-role-card"
          style={{
            borderColor: roleColor,
            boxShadow: `0 0 24px ${roleColor}25`,
          }}
        >
          <p
            className="night-team-label"
            style={{ color: roleColor }}
          >
            {roleRules[player.role]?.team || "Town"}
          </p>

          <h1>{player.role}</h1>

          <p>{description}</p>
        </div>

        <div className="night-action-section">
          <h2>{action.title}</h2>

          {(action.type === "target" ||
            action.type === "killer") && (
            <div className="target-grid">
              {targets.map((target) => {
                const selected =
                  selectedTarget?.id === target.id;

                return (
                  <button
                    key={target.id}
                    type="button"
                    className={
                      selected
                        ? "target-button selected-target"
                        : "target-button"
                    }
                    onClick={() =>
                      setSelectedTarget(target)
                    }
                  >
                    <span className="target-avatar">
                      {target.name
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </span>

                    <span>{target.name}</span>

                    {selected && (
                      <span className="target-check">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {action.type === "judge" && (
            <div className="judge-grid">
              <button
                type="button"
                className={
                  selectedChoice === "yes"
                    ? "choice-button danger-choice selected-choice"
                    : "choice-button danger-choice"
                }
                onClick={() =>
                  setSelectedChoice("yes")
                }
              >
                Cancel Execution
              </button>

              <button
                type="button"
                className={
                  selectedChoice === "no"
                    ? "choice-button safe-choice selected-choice"
                    : "choice-button safe-choice"
                }
                onClick={() =>
                  setSelectedChoice("no")
                }
              >
                Allow Execution
              </button>
            </div>
          )}
        </div>

        <button
          className="primary-btn night-confirm-button"
          disabled={
            submitting ||
            remaining <= 0 ||
            ((action.type === "target" ||
              action.type === "killer") &&
              !selectedTarget) ||
            (action.type === "judge" &&
              !selectedChoice)
          }
          onClick={confirmAction}
        >
          {submitting
            ? "Submitting..."
            : "Confirm Selection"}
        </button>
      </div>
    </div>
  );
}

export default Night;
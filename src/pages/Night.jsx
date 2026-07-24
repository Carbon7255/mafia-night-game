import { useParams } from "react-router-dom";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  doc,
  onSnapshot,
} from "firebase/firestore";

import {
  updateMafiaLiveSelection,
  updateDetectiveLiveSelection,
} from "../services/liveSelectionService";
import { db } from "../firebase";
import { getPlayerId } from "../services/playerService";
import { nightActions } from "../data/nightActions";
import { oldSchoolNightActions } from "../data/oldSchoolNightActions";
import { roleRules } from "../data/roleRules";
import { getAvailableTargets } from "../services/game/nightService";
import { submitNightAction } from "../services/nightActionService";
import { runNightResolution } from "../services/game/nightEngine";
import { usePhaseSync } from "../hooks/usePhaseSync";
import { useSynchronizedTimer } from "../hooks/useSynchronizedTimer";
import RoleModal from "../components/game/RoleModal";
import { getRoleInfo } from "../data/roleInfo";

const DEFAULT_NIGHT_DURATION = 60;

function Night() {
  const { code } = useParams();

  const [room, setRoom] =
    useState(null);

  const [
    selectedTarget,
    setSelectedTarget,
  ] = useState(null);

  const [
    selectedChoice,
    setSelectedChoice,
  ] = useState(null);

  const [done, setDone] =
    useState(false);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [showRole, setShowRole] =
    useState(false);

  const [
    autoMessage,
    setAutoMessage,
  ] = useState("");

  const autoSubmittedRef =
    useRef(false);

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

  const player =
    room?.players?.find(
      (item) =>
        item.id === getPlayerId()
    );

  const actionTable =
    room?.gameMode ===
    "oldSchoolMafia"
      ? oldSchoolNightActions
      : nightActions;

  const action = player
    ? actionTable[player.role]
    : null;

  const roleInfo = player
    ? getRoleInfo(
        player.role,
        room?.gameMode
      )
    : null;

  const isOldSchool =
    room?.gameMode ===
    "oldSchoolMafia";

  const isOldSchoolMafiaTeam =
    isOldSchool &&
    (
      player?.role === "Mafia" ||
      player?.role === "Godfather"
    );

  const isOldSchoolDetective =
    isOldSchool &&
    player?.role === "Detective";

  const isHost =
    room?.hostId === player?.id ||
    player?.isHost === true;

  const nightDuration =
    room?.timers?.night ||
    DEFAULT_NIGHT_DURATION;

  const targets =
    room &&
    player &&
    action &&
    (
      action.type === "target" ||
      action.type === "killer"
    )
      ? getAvailableTargets(
          player,
          room.players,
          roleRules,
          actionTable,
          {
            lastProtectedPlayer:
              player.lastProtected,
          }
        )
      : [];

  async function finishNight() {
    if (
      room?.phase !== "night"
    ) {
      return;
    }

    await runNightResolution(code);
  }

  const remaining =
    useSynchronizedTimer({
      startedAt:
        room?.nightStartedAt,
      durationSeconds:
        nightDuration,
      enabled:
        room?.phase === "night",
      shouldFinish: isHost,
      onFinish: finishNight,
    });

  useEffect(() => {
    autoSubmittedRef.current =
      false;

    setDone(false);
    setSelectedTarget(null);
    setSelectedChoice(null);
    setAutoMessage("");
  }, [room?.nightStartedAt]);

  useEffect(() => {
    if (
      remaining > 0 ||
      !room ||
      !player ||
      !action ||
      action.type === "none" ||
      player.alive === false ||
      autoSubmittedRef.current
    ) {
      return;
    }

    const existingAction =
      room.nightActions?.[
        player.id
      ];

    if (
      existingAction?.confirmed
    ) {
      autoSubmittedRef.current =
        true;
      setDone(true);
      return;
    }

    autoSubmittedRef.current =
      true;

    async function autoSubmit() {
      try {
        let target =
          selectedTarget;

        let choice =
          selectedChoice;

        let randomlySelected =
          false;

        if (
          (
            action.type ===
              "target" ||
            action.type ===
              "killer"
          ) &&
          !target &&
          targets.length > 0
        ) {
          const randomIndex =
            Math.floor(
              Math.random() *
                targets.length
            );

          target =
            targets[randomIndex];

          randomlySelected =
            true;

          setSelectedTarget(
            target
          );

          if (
            isOldSchoolMafiaTeam
          ) {
            await updateMafiaLiveSelection(
              code,
              player.id,
              target.id
            );
          }

          if (
            isOldSchoolDetective
          ) {
            await updateDetectiveLiveSelection(
              code,
              player.id,
              target.id
            );
          }
        }

        if (
          action.type === "judge" &&
          !choice
        ) {
          choice = "no";
          setSelectedChoice("no");
        }

        const payload = {
          role: player.role,
          type: action.type,
          targetId:
            target?.id || null,
          autoSubmitted: true,
          randomlySelected,
        };

        if (
          action.type === "judge"
        ) {
          payload.choice =
            choice;
        }

        await submitNightAction(
          code,
          player.id,
          payload
        );

        if (
          randomlySelected &&
          target
        ) {
          setAutoMessage(
            `Time expired. ${target.name} was selected randomly.`
          );
        } else {
          setAutoMessage(
            "Time expired. Your current selection was submitted."
          );
        }

        setDone(true);
      } catch (error) {
        autoSubmittedRef.current =
          false;

        console.error(
          "Automatic night submission failed:",
          error
        );
      }
    }

    autoSubmit();
  }, [
    remaining,
    room,
    player,
    action,
    selectedTarget,
    selectedChoice,
    targets,
    code,
    isOldSchoolMafiaTeam,
    isOldSchoolDetective,
  ]);

  usePhaseSync(
    room?.phase,
    code,
    "night"
  );

  async function selectTarget(
    target
  ) {
    setSelectedTarget(target);

    try {
      if (
        isOldSchoolMafiaTeam
      ) {
        await updateMafiaLiveSelection(
          code,
          player.id,
          target.id
        );
      }

      if (
        isOldSchoolDetective
      ) {
        await updateDetectiveLiveSelection(
          code,
          player.id,
          target.id
        );
      }
    } catch (error) {
      console.error(
        "Could not update live selection:",
        error
      );
    }
  }

  async function confirmAction() {
    if (
      !player ||
      !action ||
      submitting ||
      remaining <= 0
    ) {
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        role: player.role,
        type: action.type,
        targetId:
          selectedTarget?.id ||
          null,
      };

      if (
        action.type === "judge"
      ) {
        payload.choice =
          selectedChoice;
      }

      await submitNightAction(
        code,
        player.id,
        payload
      );

      setDone(true);
    } catch (error) {
      console.error(
        "Night action failed:",
        error
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!room || !player) {
    return (
      <div className="page">
        <div className="game-card loading-card">
          <div className="loading-spinner" />
          <h2>Loading Night...</h2>
        </div>
      </div>
    );
  }

  const timerClass =
    remaining <= 3
      ? "timer-badge timer-danger"
      : remaining <= 5
        ? "timer-badge timer-warning"
        : "timer-badge";

  const phaseHeader = (
    <div className="phase-row">
      <span className="phase-label">
        NIGHT{" "}
        {room.nightNumber || 1}
      </span>

      <span className={timerClass}>
        {remaining}s
      </span>
    </div>
  );

  const roleButton = (
    <>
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
        gameMode={room.gameMode}
        open={showRole}
        roomCode={code}
        onClose={() =>
          setShowRole(false)
        }
      />
    </>
  );

  if (
    player.alive === false
  ) {
    return (
      <div className="page">
        <div className="game-card night-card">
          {phaseHeader}
          {roleButton}

          <div className="night-status-card">
            <div className="night-symbol">
              ☾
            </div>

            <h1>You Are Dead</h1>

            <p>
              Watch the game in silence.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (
    !action ||
    action.type === "none"
  ) {
    return (
      <div className="page">
        <div className="game-card night-card">
          {phaseHeader}
          {roleButton}

          <div className="night-status-card">
            <div className="waiting-pulse" />

            <h2>
              No Action Tonight
            </h2>

            <p>
              Waiting for the night to end...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="page">
        <div className="game-card night-card">
          {phaseHeader}
          {roleButton}

          <div className="night-status-card submitted-card">
            <div className="submitted-check">
              ✓
            </div>

            <h1>
              Action Submitted
            </h1>

            <p>
              {autoMessage ||
                "Waiting for the night to end."}
            </p>
          </div>

          {remaining > 0 && (
            <button
              type="button"
              className="secondary-btn night-change-button"
              onClick={() => {
                setDone(false);
                setAutoMessage("");
              }}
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
        {phaseHeader}

        <div
          className="night-role-card"
          style={{
            borderColor:
              roleInfo.color,
            boxShadow:
              `0 0 24px ${roleInfo.color}25`,
          }}
        >
          <p
            className="night-team-label"
            style={{
              color:
                roleInfo.color,
            }}
          >
            {roleInfo.team}
          </p>

          <h1>{player.role}</h1>
          <p>{roleInfo.ability}</p>
        </div>

        {roleButton}

        <div className="night-action-section">
          <h2>{action.title}</h2>

          {(
            action.type ===
              "target" ||
            action.type ===
              "killer"
          ) && (
            <div className="target-grid">
              {targets.map(
                (target) => {
                  const selected =
                    selectedTarget?.id ===
                    target.id;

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
                        selectTarget(
                          target
                        )
                      }
                    >
                      <span className="target-avatar">
                        {target.name
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </span>

                      <span>
                        {target.name}
                      </span>

                      {selected && (
                        <span className="target-check">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                }
              )}
            </div>
          )}

          {action.type ===
            "judge" && (
            <div className="judge-grid">
              <button
                type="button"
                className={
                  selectedChoice ===
                  "yes"
                    ? "choice-button danger-choice selected-choice"
                    : "choice-button danger-choice"
                }
                onClick={() =>
                  setSelectedChoice(
                    "yes"
                  )
                }
              >
                Cancel Execution
              </button>

              <button
                type="button"
                className={
                  selectedChoice ===
                  "no"
                    ? "choice-button safe-choice selected-choice"
                    : "choice-button safe-choice"
                }
                onClick={() =>
                  setSelectedChoice(
                    "no"
                  )
                }
              >
                Allow Execution
              </button>
            </div>
          )}
        </div>

        {isOldSchoolMafiaTeam && (
          <div className="info-card">
            <p className="info-heading">
              Mafia Choices
            </p>

            {Object.entries(
              room.liveSelections || {}
            ).map(
              ([id, targetId]) => {
                const mafia =
                  room.players.find(
                    (item) =>
                      item.id === id
                  );

                const target =
                  room.players.find(
                    (item) =>
                      item.id ===
                      targetId
                  );

                if (
                  !mafia ||
                  (
                    mafia.role !==
                      "Mafia" &&
                    mafia.role !==
                      "Godfather"
                  )
                ) {
                  return null;
                }

                return (
                  <p key={id}>
                    <strong>
                      {mafia.name}
                    </strong>
                    {" → "}
                    {target
                      ? target.name
                      : "No selection"}
                  </p>
                );
              }
            )}
          </div>
        )}

        {isOldSchoolDetective && (
          <div className="detective-live-card">
            <p className="info-heading">
              Other Detective Choices
            </p>

            {Object.entries(
              room.detectiveLiveSelections ||
                {}
            ).filter(
              ([detectiveId]) =>
                detectiveId !==
                player.id
            ).length === 0 ? (
              <p className="detective-live-empty">
                No other Detective has selected anyone yet.
              </p>
            ) : (
              <div className="detective-live-list">
                {Object.entries(
                  room.detectiveLiveSelections ||
                    {}
                )
                  .filter(
                    ([detectiveId]) => {
                      if (
                        detectiveId ===
                        player.id
                      ) {
                        return false;
                      }

                      const detective =
                        room.players.find(
                          (item) =>
                            item.id ===
                            detectiveId
                        );

                      return (
                        detective &&
                        detective.alive !==
                          false &&
                        detective.role ===
                          "Detective"
                      );
                    }
                  )
                  .map(
                    (
                      [
                        detectiveId,
                        targetId,
                      ],
                      index
                    ) => {
                      const target =
                        room.players.find(
                          (item) =>
                            item.id ===
                            targetId
                        );

                      return (
                        <div
                          key={
                            detectiveId
                          }
                          className="detective-live-row"
                        >
                          <strong>
                            Detective{" "}
                            {index + 1}
                          </strong>

                          <span>→</span>

                          <strong>
                            {target?.name ||
                              "No selection"}
                          </strong>
                        </div>
                      );
                    }
                  )}
              </div>
            )}

            <p className="detective-live-note">
              Detective identities remain anonymous.
            </p>
          </div>
        )}

        <button
          className="primary-btn night-confirm-button"
          disabled={
            submitting ||
            remaining <= 0 ||
            (
              (
                action.type ===
                  "target" ||
                action.type ===
                  "killer"
              ) &&
              !selectedTarget
            ) ||
            (
              action.type ===
                "judge" &&
              !selectedChoice
            )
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

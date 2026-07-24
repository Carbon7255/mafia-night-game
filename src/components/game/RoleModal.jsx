import { useEffect } from "react";
import { getRoleInfo } from "../../data/roleInfo";

function RoleModal({
  role,
  roomCode,
  gameMode = "classic",
  open,
  onClose,
}) {
  const info = getRoleInfo(
    role,
    gameMode
  );

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.body.style.overflow =
      "hidden";

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        "";

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="role-modal-overlay"
      onMouseDown={onClose}
    >
      <div
        className="role-modal"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        <button
          type="button"
          className="role-modal-close"
          onClick={onClose}
          aria-label="Close role information"
        >
          ×
        </button>

        {roomCode && (
          <div className="role-modal-room-code">
            <span>ROOM CODE</span>

            <strong>
              {roomCode.toUpperCase()}
            </strong>
          </div>
        )}

        <div
          className="role-modal-display"
          style={{
            borderColor: info.color,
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
            {role}
          </h1>
        </div>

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

        <button
          type="button"
          className="primary-btn role-modal-done"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
}

export default RoleModal;
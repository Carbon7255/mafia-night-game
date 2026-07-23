import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { gameModes } from "../data/gameModes";

const DEFAULT_TIMERS = {
  roleReveal: 10,
  night: 60,
  discussion: 180,
  voting: 60,
  voteResults: 10,
};

function CreateGame() {
  const navigate = useNavigate();

  const [hostName, setHostName] =
    useState("");
  const [maxPlayers, setMaxPlayers] =
    useState(8);
  const [gameMode, setGameMode] =
    useState("classic");
  const [extraRoles, setExtraRoles] =
    useState([]);
  const [timers, setTimers] =
    useState(DEFAULT_TIMERS);
  const [error, setError] =
    useState("");

  const mode = gameModes[gameMode];

  function updateTimer(name, value) {
    setTimers((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function toggleOptionalRole(role) {
    setError("");

    if (
      extraRoles.includes(role.name)
    ) {
      setExtraRoles(
        extraRoles.filter(
          (selectedRole) =>
            selectedRole !== role.name
        )
      );

      return;
    }

    if (
      role.limitGroup ===
        "townSpecial" &&
      maxPlayers === 10
    ) {
      const alreadySelected =
        extraRoles.some(
          (selected) =>
            selected === "Spy" ||
            selected ===
              "Town Roleblocker"
        );

      if (alreadySelected) {
        setError(
          "Only one Town special role is allowed with 10 players."
        );

        return;
      }
    }

    setExtraRoles([
      ...extraRoles,
      role.name,
    ]);
  }

  function createGame() {
    setError("");

    const cleanName =
      hostName.trim();

    if (!cleanName) {
      setError(
        "Enter your name before continuing."
      );
      return;
    }

    const fixedRoles =
      mode.fixedRoles;

    if (
      fixedRoles.length >
      maxPlayers
    ) {
      setError(
        "This mode has too many fixed roles for the selected player count."
      );
      return;
    }

    if (
      fixedRoles.length +
        extraRoles.length >
      maxPlayers
    ) {
      setError(
        "Too many optional roles are selected."
      );
      return;
    }

    navigate("/preview", {
      state: {
        mode,
        maxPlayers,
        hostName: cleanName,
        extraRoles,
        timers,
      },
    });
  }

  return (
    <div className="page">
      <div className="game-card">
        <h1>Create Game</h1>

        <p className="section-text">
          Set up your Mafia Night game.
        </p>

        {error && (
          <div
            className="form-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="input-group">
          <label>Your Name</label>

          <input
            className="game-input"
            type="text"
            placeholder="Enter your name"
            value={hostName}
            onChange={(event) => {
              setHostName(
                event.target.value
              );
              setError("");
            }}
          />
        </div>

        <div className="section">
          <h2>Game Mode</h2>

          <div className="card-grid">
            {Object.entries(
              gameModes
            ).map(([key, value]) => (
              <button
                key={key}
                type="button"
                className={`select-card ${
                  gameMode === key
                    ? "selected"
                    : ""
                }`}
                onClick={() => {
                  setGameMode(key);
                  setExtraRoles([]);
                  setError("");
                }}
              >
                <h3>{value.name}</h3>

                {gameMode === key && (
                  <span className="option-check">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="section">
          <h2>Players</h2>

          <div className="player-grid">
            {[8, 9, 10, 11, 12].map(
              (count) => (
                <button
                  key={count}
                  type="button"
                  className={
                    maxPlayers === count
                      ? "player-btn active"
                      : "player-btn"
                  }
                  onClick={() => {
                    setMaxPlayers(count);
                    setExtraRoles(
                      (current) =>
                        current.filter(
                          (roleName) => {
                            const allRoles = [
                              ...mode
                                .optionalRoles
                                .town,
                              ...mode
                                .optionalRoles
                                .mafia,
                            ];

                            const config =
                              allRoles.find(
                                (role) =>
                                  role.name ===
                                  roleName
                              );

                            return (
                              !config ||
                              count >=
                                config.minPlayers
                            );
                          }
                        )
                    );
                    setError("");
                  }}
                >
                  {count}
                </button>
              )
            )}
          </div>
        </div>

        <div className="section">
          <h2>Game Timers</h2>

          <TimerSetting
            title="Role Reveal"
            options={[5, 10, 15]}
            value={
              timers.roleReveal
            }
            onChange={(value) =>
              updateTimer(
                "roleReveal",
                value
              )
            }
          />

          <TimerSetting
            title="Night"
            options={[
              30,
              45,
              60,
              90,
            ]}
            value={timers.night}
            onChange={(value) =>
              updateTimer(
                "night",
                value
              )
            }
          />

          <TimerSetting
            title="Discussion"
            options={[
              60,
              120,
              180,
              300,
            ]}
            value={
              timers.discussion
            }
            onChange={(value) =>
              updateTimer(
                "discussion",
                value
              )
            }
            minutes
          />

          <TimerSetting
            title="Voting"
            options={[
              30,
              45,
              60,
              90,
            ]}
            value={timers.voting}
            onChange={(value) =>
              updateTimer(
                "voting",
                value
              )
            }
          />

          <TimerSetting
            title="Vote Results"
            options={[5, 10, 15]}
            value={
              timers.voteResults
            }
            onChange={(value) =>
              updateTimer(
                "voteResults",
                value
              )
            }
          />
        </div>

        <RoleSection
          title="Fixed Roles"
          roles={mode.fixedRoles}
          locked
        />

        <OptionalRoleSection
          title="Town Specials"
          roles={
            mode.optionalRoles.town
          }
          maxPlayers={maxPlayers}
          selectedRoles={extraRoles}
          onToggle={
            toggleOptionalRole
          }
        />

        <OptionalRoleSection
          title="Mafia Specials"
          roles={
            mode.optionalRoles.mafia
          }
          maxPlayers={maxPlayers}
          selectedRoles={extraRoles}
          onToggle={
            toggleOptionalRole
          }
        />

        <button
          className="primary-btn"
          onClick={createGame}
        >
          Continue
        </button>

        <button
          className="secondary-btn"
          onClick={() =>
            navigate("/")
          }
        >
          Back
        </button>
      </div>
    </div>
  );
}

function TimerSetting({
  title,
  options,
  value,
  onChange,
  minutes = false,
}) {
  function formatTime(seconds) {
    if (minutes) {
      return seconds === 60
        ? "1 min"
        : `${seconds / 60} min`;
    }

    return `${seconds}s`;
  }

  return (
    <div className="timer-setting">
      <h3>{title}</h3>

      <div className="timer-option-grid">
        {options.map((seconds) => (
          <button
            key={seconds}
            type="button"
            className={
              value === seconds
                ? "timer-option active"
                : "timer-option"
            }
            onClick={() =>
              onChange(seconds)
            }
          >
            <strong>
              {formatTime(seconds)}
            </strong>

            {value === seconds && (
              <span className="option-check">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function RoleSection({
  title,
  roles,
}) {
  return (
    <div className="section">
      <h2>{title}</h2>

      <div className="role-grid">
        {roles.map((role) => (
          <div
            key={role}
            className="role-card locked"
          >
            {role}
          </div>
        ))}
      </div>
    </div>
  );
}

function OptionalRoleSection({
  title,
  roles,
  maxPlayers,
  selectedRoles,
  onToggle,
}) {
  return (
    <div className="section">
      <h2>{title}</h2>

      <div className="role-grid">
        {roles.map((role) => {
          const selected =
            selectedRoles.includes(
              role.name
            );

          const disabled =
            maxPlayers <
            role.minPlayers;

          return (
            <button
              key={role.name}
              type="button"
              disabled={disabled}
              onClick={() =>
                onToggle(role)
              }
              className={`role-card ${
                selected
                  ? "selected"
                  : ""
              } ${
                disabled
                  ? "disabled"
                  : ""
              }`}
            >
              <strong>
                {role.name}
              </strong>

              {selected && (
                <span className="option-check">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default CreateGame;
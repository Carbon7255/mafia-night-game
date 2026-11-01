import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { gameModes } from "../data/gameModes";

const DEFAULT_TIMERS = {
  roleReveal: 10,
  night: 60,
  discussion: 180,
  voting: 60,
  voteResults: 10,
};

function getOldSchoolDefaults(playerCount) {
  if (playerCount < 4) {
    return { Godfather: 1, Mafia: 0, Doctor: 0, Detective: 0, Town: playerCount - 1 };
  }

  return {
    Godfather: 1,
    Mafia: 1,
    Doctor: 1,
    Detective: 1,
    Town: Math.max(
      0,
      playerCount - 4
    ),
  };
}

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

  const [oldSchoolRoleCounts, setOldSchoolRoleCounts] =
    useState(
      getOldSchoolDefaults(8)
    );

  const [timers, setTimers] =
    useState(DEFAULT_TIMERS);

  const [error, setError] =
    useState("");

  const mode = gameModes[gameMode];

  const isOldSchool =
    gameMode === "oldSchoolMafia";

  const playerCounts = isOldSchool
    ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
    : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const oldSchoolTotal =
    Object.values(
      oldSchoolRoleCounts
    ).reduce(
      (total, count) =>
        total + count,
      0
    );

  useEffect(() => {
    if (!isOldSchool) return;

    setOldSchoolRoleCounts(
      getOldSchoolDefaults(maxPlayers)
    );
  }, [maxPlayers, isOldSchool]);

  function updateTimer(name, value) {
    setTimers((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateOldSchoolRole(
    role,
    change
  ) {
    setError("");

    setOldSchoolRoleCounts(
      (current) => {
        const minimum =
          role === "Godfather"
            ? 1
            : 0;

        const nextValue = Math.max(
          minimum,
          current[role] + change
        );

        return {
          ...current,
          [role]: nextValue,
        };
      }
    );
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

  function changeGameMode(key) {
    setGameMode(key);
    setExtraRoles([]);
    setError("");

    if (key === "classic") {
      setMaxPlayers((current) => Math.min(current, 12));
    }

    if (
      key === "oldSchoolMafia"
    ) {
      setOldSchoolRoleCounts(
        getOldSchoolDefaults(
          maxPlayers
        )
      );
    }
  }

  function changePlayerCount(count) {
    setMaxPlayers(count);
    setError("");

    if (isOldSchool) {
      setOldSchoolRoleCounts(
        getOldSchoolDefaults(count)
      );

      return;
    }

    setExtraRoles((current) =>
      current.filter(
        (roleName) => {
          const allRoles = [
            ...mode.optionalRoles.town,
            ...mode.optionalRoles.mafia,
          ];

          const config =
            allRoles.find(
              (role) =>
                role.name === roleName
            );

          return (
            !config ||
            count >=
              config.minPlayers
          );
        }
      )
    );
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

    if (isOldSchool) {
      if (
        oldSchoolTotal !==
        maxPlayers
      ) {
        setError(
          `Role total must equal ${maxPlayers}. Currently selected: ${oldSchoolTotal}.`
        );

        return;
      }

      if (
        oldSchoolRoleCounts.Godfather !==
        1
      ) {
        setError(
          "Old School Mafia requires exactly one Godfather."
        );

        return;
      }

      const mafiaTeamCount =
        oldSchoolRoleCounts.Godfather +
        oldSchoolRoleCounts.Mafia;

      if (mafiaTeamCount < (maxPlayers < 4 ? 1 : 2)) {
        setError(
          maxPlayers < 4
            ? "At least one Mafia-team player is required."
            : "Old School Mafia requires at least two Mafia-team players."
        );

        return;
      }
    } else {
      const fixedRoles =
        maxPlayers < 8
          ? ["Mafia", ...Array(maxPlayers - 1).fill("Town")]
          : mode.fixedRoles;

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
          (maxPlayers < 8 ? 0 : extraRoles.length) >
        maxPlayers
      ) {
        setError(
          "Too many optional roles are selected."
        );

        return;
      }
    }

    navigate("/preview", {
      state: {
        gameModeKey: gameMode,
        mode: !isOldSchool && maxPlayers < 8
          ? { ...mode, fixedRoles: ["Mafia", ...Array(maxPlayers - 1).fill("Town")] }
          : mode,
        maxPlayers,
        hostName: cleanName,
        extraRoles: !isOldSchool && maxPlayers < 8 ? [] : extraRoles,
        roleCounts:
          isOldSchool
            ? oldSchoolRoleCounts
            : null,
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
            ).map(
              ([key, value]) => (
                <button
                  key={key}
                  type="button"
                  className={`select-card ${
                    gameMode === key
                      ? "selected"
                      : ""
                  }`}
                  onClick={() =>
                    changeGameMode(key)
                  }
                >
                  <h3>
                    {value.name}
                  </h3>

                  {gameMode === key && (
                    <span className="option-check">
                      ✓
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        </div>

        <div className="section">
          <h2>Players</h2>

          <div className="player-grid">
            {playerCounts.map(
              (count) => (
                <button
                  key={count}
                  type="button"
                  className={
                    maxPlayers === count
                      ? "player-btn active"
                      : "player-btn"
                  }
                  onClick={() =>
                    changePlayerCount(
                      count
                    )
                  }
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

        {isOldSchool ? (
          <OldSchoolRoleSetup
            counts={
              oldSchoolRoleCounts
            }
            total={oldSchoolTotal}
            maxPlayers={maxPlayers}
            onChange={
              updateOldSchoolRole
            }
          />
        ) : (
          <>
            <RoleSection
              title="Fixed Roles"
              roles={
                maxPlayers < 8
                  ? ["Mafia", ...Array(maxPlayers - 1).fill("Town")]
                  : mode.fixedRoles
              }
            />

            <OptionalRoleSection
              title="Town Specials"
              roles={
                maxPlayers < 8 ? [] : mode.optionalRoles
                  .town
              }
              maxPlayers={
                maxPlayers
              }
              selectedRoles={
                extraRoles
              }
              onToggle={
                toggleOptionalRole
              }
            />

            <OptionalRoleSection
              title="Mafia Specials"
              roles={
                maxPlayers < 8 ? [] : mode.optionalRoles
                  .mafia
              }
              maxPlayers={
                maxPlayers
              }
              selectedRoles={
                extraRoles
              }
              onToggle={
                toggleOptionalRole
              }
            />
          </>
        )}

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

function OldSchoolRoleSetup({
  counts,
  total,
  maxPlayers,
  onChange,
}) {
  const roles = [
    "Godfather",
    "Mafia",
    "Doctor",
    "Detective",
    "Town",
  ];

  return (
    <div className="section">
      <div className="role-count-heading">
        <h2>Role Setup</h2>

        <span
          className={
            total === maxPlayers
              ? "role-total valid-total"
              : "role-total invalid-total"
          }
        >
          {total}/{maxPlayers}
        </span>
      </div>

      <div className="role-count-list">
        {roles.map((role) => (
          <div
            key={role}
            className="role-count-row"
          >
            <strong>{role}</strong>

            <div className="role-count-controls">
              <button
                type="button"
                onClick={() =>
                  onChange(role, -1)
                }
                disabled={
                  role === "Godfather"
                    ? counts[role] <= 1
                    : counts[role] <= 0
                }
              >
                −
              </button>

              <span>
                {counts[role]}
              </span>

              <button
                type="button"
                onClick={() =>
                  onChange(role, 1)
                }
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="role-count-help">
        Total roles must equal the selected number of players.
      </p>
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

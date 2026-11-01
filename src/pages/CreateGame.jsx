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


import type { ReactNode } from "react";
import {
  recommended,
  team,
  validateSettings,
  modeRoles,
  CURRENT_RULES_VERSION,
  type Settings,
  type Role,
} from "../../shared/model";

const label = (r: Role, mode: string) =>
  r === "Town"
    ? mode === "classic"
      ? "Civilian"
      : "Ordinary Town"
    : r === "Mafia"
      ? mode === "classic"
        ? "Regular Mafia"
        : "Mafia"
      : r;

interface Props {
  step: number;
  name: string;
  settings: Settings;
  setName: (v: string) => void;
  setSettings: (v: Settings) => void;
  setStep: (v: number) => void;
  run: (op: string, extra?: Record<string, unknown>) => Promise<any>;
  btn: (
    text: string,
    fn: () => void,
    secondary?: boolean,
    disabled?: boolean,
  ) => ReactNode;
}

export function CreateSetup({
  step,
  name,
  settings,
  setName,
  setSettings,
  setStep,
  run,
  btn,
}: Props) {
  const plusV8 =
    settings.mode === "plus" &&
    CURRENT_RULES_VERSION >= 8;

  const availableRoles = modeRoles(settings.mode);

  const lineup = settings.custom
    ? settings.lineup
    : recommended(settings.size, settings.mode);

  const mafiaCount = lineup.filter(
    (r) => team(r) === "Mafia",
  ).length;

  const townCount = lineup.filter(
    (r) => team(r) === "Town",
  ).length;

  const possibleTownRoles = availableRoles.filter(
    (r) => team(r) === "Town",
  );

  const editableRoles = plusV8
    ? availableRoles.filter((r) => team(r) === "Mafia")
    : availableRoles;

  return (
    <>
      <ol
        className="setup-steps"
        aria-label={`Setup step ${step + 1} of 3`}
      >
        {["Your room", "The roles", "The pace"].map(
          (title, i) => (
            <li
              key={title}
              className={
                i < step
                  ? "complete"
                  : i === step
                    ? "current"
                    : ""
              }
              aria-current={i === step ? "step" : undefined}
            >
              <span
                className="step-number"
                aria-hidden="true"
              >
                {i < step ? "✓" : i + 1}
              </span>
              <span>{title}</span>
            </li>
          ),
        )}
      </ol>

      <div className="eyebrow">
        HOST A PRIVATE GAME · STEP {step + 1} OF 3
      </div>

      <h1>
        {
          [
            "Set the scene.",
            "Choose the cast.",
            "Set the pace.",
          ][step]
        }
      </h1>

      <section className="card">
        {step === 0 ? (
          <>
            <label>
              Your display name
              <input
                value={name}
                maxLength={24}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="What should we call you?"
              />
            </label>

            <label>
              Game mode
              <select
                value={settings.mode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    mode: e.target.value as Settings["mode"],
                    lineup: recommended(
                      settings.size,
                      e.target.value as Settings["mode"],
                    ),
                    custom: false,
                  })
                }
              >
                <option value="plus">Mafia Plus</option>
                <option value="classic">
                  Classic Mafia
                </option>
              </select>
            </label>

            <label>
              Playing style
              <select
                value={settings.playingStyle}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    playingStyle:
                      e.target.value as Settings["playingStyle"],
                  })
                }
              >
                <option value="in-person">
                  In Person
                </option>
                <option value="online">
                  Online · external voice chat
                </option>
              </select>
            </label>

            <p className="muted">
              {settings.playingStyle === "online"
                ? "Play remotely using your preferred call app. Mafia Night does not use your microphone or camera."
                : "Play together using your own devices. No camera or microphone access."}{" "}
              This choice stays fixed for the game.
            </p>

            <label>
              Players
              <select
                value={settings.size}
                onChange={(e) => {
                  const size = Number(e.target.value);

                  setSettings({
                    ...settings,
                    size,
                    lineup: recommended(
                      size,
                      settings.mode,
                    ),
                    vests: 1,
                  });
                }}
              >
                {Array.from(
                  { length: 9 },
                  (_, i) => (
                    <option key={i} value={i + 8}>
                      {i + 8} players
                    </option>
                  ),
                )}
              </select>
            </label>

            <p className="muted">
              The game starts once every configured
              seat is filled.
            </p>
          </>
        ) : step === 1 ? (
          <>
            <div className="actions">
              {btn(
                settings.custom
                  ? "Use recommended"
                  : "Recommended lineup",
                () =>
                  setSettings({
                    ...settings,
                    custom: false,
                    lineup: recommended(
                      settings.size,
                      settings.mode,
                    ),
                  }),
                true,
              )}

              {btn(
                plusV8
                  ? "Customize Mafia"
                  : "Customize roles",
                () =>
                  setSettings({
                    ...settings,
                    custom: true,
                    lineup,
                  }),
                !settings.custom,
              )}
            </div>

            {plusV8 && (
              <div className="notice">
                <h3>Randomized Town lineup</h3>

                <p>
                  Detective and Doctor are always
                  assigned to actual Town players.
                  Other Town roles are selected
                  randomly when the game starts.
                </p>

                <p>
                  Every Mafia member receives a
                  different secret Town identity.
                  These identities are not assigned
                  to actual Town players and do not
                  grant additional abilities.
                </p>

                <p>
                  Ordinary Town may be assigned to
                  multiple actual Town players when
                  needed.
                </p>
              </div>
            )}

            {plusV8 && (
              <div className="eyebrow">
                MAFIA CONFIGURATION
              </div>
            )}

            <div className="role-counts">
              {editableRoles.map((r) => (
                <label key={r}>
                  <span>
                    {label(r, settings.mode)}
                    <small>{team(r)} team</small>
                  </span>

                  <input
                    aria-label={`${r} count`}
                    type="number"
                    min="0"
                    max={
                      ["Town", "Mafia"].includes(r)
                        ? 16
                        : 1
                    }
                    disabled={!settings.custom}
                    value={
                      lineup.filter((x) => x === r)
                        .length
                    }
                    onChange={(e) => {
                      const n = Math.max(
                        0,
                        Math.min(
                          ["Town", "Mafia"].includes(r)
                            ? 16
                            : 1,
                          Math.floor(
                            Number(e.target.value) || 0,
                          ),
                        ),
                      );

                      if (plusV8) {
                        const mafiaRoles = [
                          ...lineup.filter(
                            (x) =>
                              team(x) === "Mafia" &&
                              x !== r,
                          ),
                          ...Array<Role>(n).fill(r),
                        ];

                        const remaining =
                          settings.size -
                          mafiaRoles.length;

                        const townRoles: Role[] =
                          remaining >= 2
                            ? [
                                "Detective",
                                "Doctor",
                                ...Array<Role>(
                                  remaining - 2,
                                ).fill("Town"),
                              ]
                            : Array<Role>(
                                Math.max(0, remaining),
                              ).fill("Town");

                        setSettings({
                          ...settings,
                          lineup: [
                            ...mafiaRoles,
                            ...townRoles,
                          ],
                        });

                        return;
                      }

                      setSettings({
                        ...settings,
                        lineup: [
                          ...settings.lineup.filter(
                            (x) => x !== r,
                          ),
                          ...Array<Role>(n).fill(r),
                        ],
                      });
                    }}
                  />
                </label>
              ))}
            </div>

            {plusV8 && (
              <>
                <div className="divider" />

                <div className="eyebrow">
                  POSSIBLE TOWN ROLES
                </div>

                <p className="muted">
                  The exact Town lineup remains
                  hidden until the game ends.
                </p>

                <div className="role-counts">
                  {possibleTownRoles.map((r) => (
                    <div
                      className="player"
                      key={r}
                    >
                      <span>
                        {label(r, settings.mode)}
                      </span>

                      <small>
                        {r === "Detective" ||
                        r === "Doctor"
                          ? "Guaranteed"
                          : r === "Town"
                            ? "Repeatable"
                            : "Random selection"}
                      </small>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="notice">
              {mafiaCount} Mafia · {townCount} Town
              · {lineup.length} / {settings.size} seats
            </div>

            {mafiaCount / settings.size > 0.32 && (
              <p className="warning">
                A high Mafia count may favor Mafia.
                Recommended presets are not
                win-rate guarantees.
              </p>
            )}

            {plusV8 &&
              validateSettings(settings).map((e) => (
                <p className="warning" key={e}>
                  {e}
                </p>
              ))}
          </>
        ) : (
          <>
            <div className="fields-grid">
              {(
                [
                  "night",
                  "minDiscussion",
                  "maxDiscussion",
                  "voting",
                  "morning",
                  "results",
                ] as const
              ).map((k) => (
                <label key={k}>
                  {
                    {
                      night: "Night actions",
                      minDiscussion:
                        "Minimum discussion",
                      maxDiscussion:
                        "Maximum discussion",
                      voting: "Voting target",
                      morning: "Morning results",
                      results: "Voting results",
                    }[k]
                  }

                  <span className="input-unit">
                    <input
                      type="number"
                      min="1"
                      max="3600"
                      value={settings[k]}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          [k]: Number(e.target.value),
                        })
                      }
                    />

                    <small>seconds</small>
                  </span>
                </label>
              ))}
            </div>

            {settings.mode === "plus" && (
              <p className="muted">
                {plusV8
                  ? "If assigned, Bodyguard has one personal vest for the entire game. It automatically blocks one Mafia night attack against the Bodyguard and cannot be replenished."
                  : "Bodyguard has one personal vest. It cannot be replenished."}
              </p>
            )}

            <p className="muted">
              Night confirmation countdown:
              5 seconds. Voting waits for every
              living voter even after its target
              timer.
            </p>

            {validateSettings(settings).map((e) => (
              <p className="warning" key={e}>
                {e}
              </p>
            ))}
          </>
        )}

        {step < 2
          ? btn(
              "Continue",
              () => setStep(step + 1),
              false,
              !name.trim(),
            )
          : btn(
              "Create private room",
              () => {
                localStorage.setItem(
                  "mn.name",
                  name.trim(),
                );

                void run("create", {
                  name,
                  settings,
                });
              },
              false,
              validateSettings(settings).length > 0,
            )}
      </section>
    </>
  );
}

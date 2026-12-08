import { useState, type ReactNode } from "react";
import { Dialog } from "./Dialog";
import {
  DoorOpen,
  VenetianMask,
  Timer,
  ChevronDown,
  ShieldCheck,
  Users,
  Monitor,
  Minus,
  Plus,
  Moon,
  Sun,
  Vote,
  Sunrise,
  ScrollText,
  LockKeyhole,
} from "lucide-react";
import "./create.css";
import { RoleGlyph, roleCaptions } from "./RoleGlyph";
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
  const [help, setHelp] = useState<
    "style" | "roles" | "rules" | "timing" | null
  >(null);
  const [rolePage, setRolePage] = useState(0);
  const plusV8 = settings.mode === "plus" && CURRENT_RULES_VERSION >= 8;

  const availableRoles = modeRoles(settings.mode);

  const lineup = settings.custom
    ? settings.lineup
    : recommended(settings.size, settings.mode);

  const mafiaCount = lineup.filter((r) => team(r) === "Mafia").length;

  const townCount = lineup.filter((r) => team(r) === "Town").length;

  const possibleTownRoles = availableRoles.filter((r) => team(r) === "Town");

  const editableRoles = plusV8
    ? availableRoles.filter((r) => team(r) === "Mafia")
    : availableRoles;
  const StepIcon = [DoorOpen, VenetianMask, Timer][step] ?? DoorOpen;

  return (
    <div className="create-noir" data-step={step}>
      <ol className="setup-steps" aria-label={`Setup step ${step + 1} of 3`}>
        {["Your room", "The roles", "The pace"].map((title, i) => (
          <li
            key={title}
            className={i < step ? "complete" : i === step ? "current" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span className="step-number" aria-hidden="true">
              {i < step ? "✓" : i + 1}
            </span>
            <span>{title}</span>
          </li>
        ))}
      </ol>

      <div className="create-intro">
        <span className="create-emblem" aria-hidden="true">
          <StepIcon />
        </span>
        <div className="eyebrow">
          HOST A PRIVATE GAME · STEP {step + 1} OF 3
        </div>

        <h1>{["Create Game", "Choose the Cast", "Game Settings"][step]}</h1>
        <p className="create-subtitle">
          {
            [
              "Set the scene for tonight.",
              "The cast changes. The secrets stay hidden.",
              "Set the timer limits for each phase.",
            ][step]
          }
        </p>
      </div>

      <section className="card create-panel">
        <div className="create-step-content">
          {step === 0 ? (
            <>
              <label>
                Your display name
                <input
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="What should we call you?"
                />
              </label>

              <div className="form-section-label">Game mode</div>
              <div
                className="mode-choice-grid"
                role="radiogroup"
                aria-label="Game mode"
              >
                {(["classic", "plus"] as const).map((mode) => (
                  <label
                    key={mode}
                    className={`poster-choice mode-choice ${settings.mode === mode ? "is-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="game-mode"
                      value={mode}
                      checked={settings.mode === mode}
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
                    />
                    <span
                      className={`mode-portrait portrait-${mode}`}
                      aria-hidden="true"
                    />
                    <strong>
                      {mode === "classic" ? "Classic Mafia" : "Mafia Plus"}
                    </strong>
                    <small>
                      {mode === "classic"
                        ? "Classic roles. Pure deduction."
                        : "Hidden powers. More possibilities."}
                    </small>
                  </label>
                ))}
              </div>
              <div className="player-selector">
                <span className="form-section-label">Players</span>
                <span className="player-stepper">
                  <button
                    type="button"
                    className="stepper-button"
                    aria-label="Fewer players"
                    disabled={settings.size <= 8}
                    onClick={() =>
                      setSettings({
                        ...settings,
                        size: settings.size - 1,
                        lineup: recommended(settings.size - 1, settings.mode),
                        vests: 1,
                      })
                    }
                  >
                    <Minus />
                  </button>
                  <span className="player-count-control">
                    <Users aria-hidden="true" />
                    <select
                      aria-label="Number of players"
                      value={settings.size}
                      onChange={(e) => {
                        const size = Number(e.target.value);
                        setSettings({
                          ...settings,
                          size,
                          lineup: recommended(size, settings.mode),
                          vests: 1,
                        });
                      }}
                    >
                      {Array.from({ length: 9 }, (_, i) => (
                        <option key={i} value={i + 8}>
                          {i + 8}
                        </option>
                      ))}
                    </select>
                  </span>
                  <button
                    type="button"
                    className="stepper-button"
                    aria-label="More players"
                    disabled={settings.size >= 16}
                    onClick={() =>
                      setSettings({
                        ...settings,
                        size: settings.size + 1,
                        lineup: recommended(settings.size + 1, settings.mode),
                        vests: 1,
                      })
                    }
                  >
                    <Plus />
                  </button>
                </span>
                <small className="selection-caption">
                  8–16 players · Every seat must be filled to start
                </small>
              </div>
              <div className="form-section-label">Playing style</div>
              <div
                className="mode-choice-grid"
                role="radiogroup"
                aria-label="Playing style"
              >
                {(["in-person", "online"] as const).map((style) => (
                  <label
                    key={style}
                    className={`poster-choice style-choice ${settings.playingStyle === style ? "is-selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="playing-style"
                      value={style}
                      checked={settings.playingStyle === style}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          playingStyle: e.target
                            .value as Settings["playingStyle"],
                        })
                      }
                    />
                    {style === "in-person" ? (
                      <Users aria-hidden="true" />
                    ) : (
                      <Monitor aria-hidden="true" />
                    )}
                    <strong>
                      {style === "in-person" ? "In Person" : "Online"}
                    </strong>
                    <small>
                      {style === "in-person"
                        ? "Together in the same room."
                        : "Remote play. Use your own call app."}
                    </small>
                  </label>
                ))}
              </div>

              <button
                type="button"
                className="create-help-link"
                onClick={() => setHelp("style")}
              >
                Playing style details
              </button>
            </>
          ) : step === 1 ? (
            <>
              <div className="cast-context">
                <span>
                  <Users size={16} /> {settings.size} players
                </span>
                <span>
                  <VenetianMask size={16} />{" "}
                  {settings.mode === "plus" ? "Mafia Plus" : "Classic Mafia"}
                </span>
              </div>
              <div className="actions">
                {btn(
                  settings.custom ? "Use recommended" : "Recommended lineup",
                  () =>
                    setSettings({
                      ...settings,
                      custom: false,
                      lineup: recommended(settings.size, settings.mode),
                    }),
                  true,
                )}

                {btn(
                  plusV8 ? "Customize Mafia" : "Customize roles",
                  () =>
                    setSettings({
                      ...settings,
                      custom: true,
                      lineup,
                    }),
                  !settings.custom,
                )}
              </div>

              {plusV8 && <div className="eyebrow">MAFIA CONFIGURATION</div>}

              <div className="role-counts cast-config">
                {editableRoles.map((r) => (
                  <label
                    key={r}
                    className={`cast-card ${team(r).toLowerCase()}`}
                  >
                    <RoleGlyph role={r} />
                    <span>
                      {label(r, settings.mode)}
                      <small>{team(r)} team</small>
                    </span>

                    <input
                      aria-label={`${r} count`}
                      type="number"
                      min="0"
                      max={["Town", "Mafia"].includes(r) ? 16 : 1}
                      disabled={!settings.custom}
                      value={lineup.filter((x) => x === r).length}
                      onChange={(e) => {
                        const n = Math.max(
                          0,
                          Math.min(
                            ["Town", "Mafia"].includes(r) ? 16 : 1,
                            Math.floor(Number(e.target.value) || 0),
                          ),
                        );

                        if (plusV8) {
                          const mafiaRoles = [
                            ...lineup.filter(
                              (x) => team(x) === "Mafia" && x !== r,
                            ),
                            ...Array<Role>(n).fill(r),
                          ];

                          const remaining = settings.size - mafiaRoles.length;

                          const townRoles: Role[] =
                            remaining >= 2
                              ? [
                                  "Detective",
                                  "Doctor",
                                  ...Array<Role>(remaining - 2).fill("Town"),
                                ]
                              : Array<Role>(Math.max(0, remaining)).fill(
                                  "Town",
                                );

                          setSettings({
                            ...settings,
                            lineup: [...mafiaRoles, ...townRoles],
                          });

                          return;
                        }

                        setSettings({
                          ...settings,
                          lineup: [
                            ...settings.lineup.filter((x) => x !== r),
                            ...Array<Role>(n).fill(r),
                          ],
                        });
                      }}
                    />
                  </label>
                ))}
              </div>

              {plusV8 && (
                <div className="create-help-row">
                  <button
                    type="button"
                    className="create-help-link"
                    onClick={() => {
                      setRolePage(0);
                      setHelp("roles");
                    }}
                  >
                    Town role pool
                  </button>
                  <button
                    type="button"
                    className="create-help-link"
                    onClick={() => setHelp("rules")}
                  >
                    Assignment rules
                  </button>
                </div>
              )}

              <div className="notice create-seat-summary">
                {mafiaCount} Mafia · {townCount} Town · {lineup.length} /{" "}
                {settings.size} seats
              </div>

              {mafiaCount / settings.size > 0.32 && (
                <p className="warning">
                  A high Mafia count may favor Mafia. Recommended presets are
                  not win-rate guarantees.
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
              <div className="fields-grid timer-card-grid">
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
                  <div key={k} className={`timer-card timer-${k}`}>
                    <span className="timer-card-title">
                      {k === "night" ? (
                        <Moon />
                      ) : k === "voting" ? (
                        <Vote />
                      ) : k === "morning" ? (
                        <Sunrise />
                      ) : k === "results" ? (
                        <ScrollText />
                      ) : (
                        <Sun />
                      )}
                      {
                        {
                          night: "Night actions",
                          minDiscussion: "Minimum discussion",
                          maxDiscussion: "Maximum discussion",
                          voting: "Voting target",
                          morning: "Morning results",
                          results: "Voting results",
                        }[k]
                      }
                    </span>
                    <span className="timer-clock">
                      {Math.floor(settings[k] / 60)}:
                      {String(settings[k] % 60).padStart(2, "0")}
                    </span>
                    <span className="timer-adjustment">
                      <button
                        type="button"
                        className="stepper-button"
                        aria-label={`Decrease ${k} by 15 seconds`}
                        disabled={settings[k] <= 1}
                        onClick={() =>
                          setSettings({
                            ...settings,
                            [k]: Math.max(1, settings[k] - 15),
                          })
                        }
                      >
                        <Minus />
                      </button>
                      <span className="input-unit">
                        <input
                          type="number"
                          min="1"
                          max="3600"
                          value={settings[k]}
                          aria-label={`${k} duration in seconds`}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [k]: Number(e.target.value),
                            })
                          }
                        />

                        <small>sec</small>
                      </span>
                      <button
                        type="button"
                        className="stepper-button"
                        aria-label={`Increase ${k} by 15 seconds`}
                        disabled={settings[k] >= 3600}
                        onClick={() =>
                          setSettings({
                            ...settings,
                            [k]: Math.min(3600, settings[k] + 15),
                          })
                        }
                      >
                        <Plus />
                      </button>
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="create-help-link"
                onClick={() => setHelp("timing")}
              >
                Protection & timing details
              </button>

              {validateSettings(settings).map((e) => (
                <p className="warning" key={e}>
                  {e}
                </p>
              ))}
            </>
          )}
        </div>
        <div className="create-continue">
          {step < 2
            ? btn("Continue", () => setStep(step + 1), false, !name.trim())
            : btn(
                "Create private room",
                () => {
                  localStorage.setItem("mn.name", name.trim());

                  void run("create", {
                    name,
                    settings,
                  });
                },
                false,
                validateSettings(settings).length > 0,
              )}
          <span className="create-footnote">
            {step < 2
              ? "Your room is created after the final step."
              : "Private by invitation. Your settings, your table."}
          </span>
        </div>
      </section>
      {help && (
        <Dialog
          label={
            help === "roles"
              ? "Possible Town roles"
              : help === "rules"
                ? "How roles are assigned"
                : help === "style"
                  ? "Playing styles"
                  : "Protection & timers"
          }
          onClose={() => setHelp(null)}
        >
          <div className="create-panel create-help-panel">
            <div className="create-help-heading">
              <h2>
                {help === "roles"
                  ? "Town role pool"
                  : help === "rules"
                    ? "Hidden by design"
                    : help === "style"
                      ? "Playing styles"
                      : "Protection & timers"}
              </h2>
              <button
                type="button"
                aria-label="Close information"
                onClick={() => setHelp(null)}
              >
                ×
              </button>
            </div>
            {help === "style" && (
              <div>
                {" "}
                <p className="muted">
                  {settings.playingStyle === "online"
                    ? "Play remotely using your preferred call app. Mafia Night does not use your microphone or camera."
                    : "Play together using your own devices. No camera or microphone access."}{" "}
                  This choice stays fixed for the game.
                </p>
              </div>
            )}
            {help === "rules" && (
              <div className="notice create-lineup-note">
                <h3>
                  <ShieldCheck size={17} /> Hidden by design
                </h3>
                <ul>
                  <li>
                    Detective and Doctor are always assigned to actual Town
                    players. Other Town roles are selected randomly when the
                    game starts.
                  </li>

                  <li>
                    Every Mafia member receives a different secret Town
                    identity. These identities are not assigned to actual Town
                    players and do not grant additional abilities.
                  </li>

                  <li>
                    Ordinary Town may be assigned to multiple actual Town
                    players when needed.
                  </li>
                </ul>
              </div>
            )}
            {help === "timing" && (
              <div>
                {" "}
                {settings.mode === "plus" && (
                  <p className="muted">
                    {plusV8
                      ? "If assigned, Bodyguard has one personal vest for the entire game. It automatically blocks one Mafia night attack against the Bodyguard and cannot be replenished."
                      : "Bodyguard has one personal vest. It cannot be replenished."}
                  </p>
                )}
                <p className="muted">
                  Night confirmation countdown: 5 seconds. Voting waits for
                  every living voter even after its target timer.
                </p>
              </div>
            )}
            {help === "roles" && (
              <div className="create-role-reference create-role-pages">
                {" "}
                <p className="muted">
                  The exact Town lineup remains hidden until the game ends.
                </p>
                <div className="role-counts">
                  {possibleTownRoles
                    .slice(rolePage * 4, rolePage * 4 + 4)
                    .map((r) => (
                      <div
                        className={`player cast-pool-card ${["Detective", "Doctor"].includes(r) ? "guaranteed-role" : ""}`}
                        key={r}
                      >
                        <RoleGlyph role={r} />
                        <span>{label(r, settings.mode)}</span>
                        <p className="role-caption">{roleCaptions[r]}</p>

                        <small>
                          {r === "Detective" || r === "Doctor"
                            ? "Guaranteed"
                            : r === "Town"
                              ? "Repeatable"
                              : "Random selection"}
                        </small>
                      </div>
                    ))}
                </div>
                <div className="role-pool-pagination">
                  <button
                    type="button"
                    className="secondary"
                    disabled={rolePage === 0}
                    onClick={() => setRolePage(rolePage - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    {rolePage + 1} / {Math.ceil(possibleTownRoles.length / 4)}
                  </span>
                  <button
                    type="button"
                    className="secondary"
                    disabled={(rolePage + 1) * 4 >= possibleTownRoles.length}
                    onClick={() => setRolePage(rolePage + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}

import type { ReactNode } from "react";
import {
  defaults,
  recommended,
  ROLES,
  team,
  validateSettings,
  type Settings,
  type Role,
} from "../../shared/model";
const label = (r: Role, _mode: string) =>
  r === "Town" ? "Civilian" : r === "Mafia" ? "Regular Mafia" : r;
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
  return (
    <>
      <div className="eyebrow">HOST A PRIVATE GAME · STEP {step + 1} OF 3</div>
      <h1>{["Set the scene.", "Choose the cast.", "Set the pace."][step]}</h1>
      <section className="card">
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
                <option value="classic">Classic Mafia</option>
              </select>
            </label>
            <label>
              Players
              <select
                value={settings.size}
                onChange={(e) => {
                  const size = Number(e.target.value);
                  setSettings({
                    ...settings,
                    size,
                    lineup: recommended(size, settings.mode),
                    vests: size >= 12 ? 2 : 1,
                  });
                }}
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <option key={i} value={i + 8}>
                    {i + 8} players
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              The game starts once every configured seat is filled.
            </p>
          </>
        ) : step === 1 ? (
          <>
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
                "Customize roles",
                () => setSettings({ ...settings, custom: true }),
                !settings.custom,
              )}
            </div>
            <div className="role-counts">
              {ROLES.filter(
                (r) =>
                  settings.mode === "plus" ||
                  [
                    "Godfather",
                    "Mafia",
                    "Detective",
                    "Doctor",
                    "Town",
                  ].includes(r),
              ).map((r) => (
                <label key={r}>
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
                    value={settings.lineup.filter((x) => x === r).length}
                    onChange={(e) => {
                      const n = Math.max(
                        0,
                        Math.min(16, Number(e.target.value) || 0),
                      );
                      setSettings({
                        ...settings,
                        lineup: [
                          ...settings.lineup.filter((x) => x !== r),
                          ...Array(n).fill(r),
                        ],
                      });
                    }}
                  />
                </label>
              ))}
            </div>
            <div className="notice">
              {settings.lineup.filter((r) => team(r) === "Mafia").length} Mafia
              · {settings.lineup.filter((r) => team(r) === "Town").length} Town
              · {settings.lineup.length} / {settings.size} seats
            </div>
            {settings.lineup.filter((r) => team(r) === "Mafia").length /
              settings.size >
              0.32 && (
              <p className="warning">
                A high Mafia count may favor Mafia. Recommended presets are not
                win-rate guarantees.
              </p>
            )}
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
                      minDiscussion: "Minimum discussion",
                      maxDiscussion: "Maximum discussion",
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
            {settings.mode === "plus" && settings.custom && (
              <label>
                Bodyguard vests
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={settings.vests}
                  onChange={(e) =>
                    setSettings({ ...settings, vests: Number(e.target.value) })
                  }
                />
              </label>
            )}
            <p className="muted">
              Night confirmation countdown: 5 seconds. Voting waits for every
              living voter even after its target timer.
            </p>
            {validateSettings(settings).map((e) => (
              <p className="warning" key={e}>
                {e}
              </p>
            ))}
          </>
        )}
        {step < 2
          ? btn("Continue", () => setStep(step + 1), false, !name.trim())
          : btn(
              "Create private room",
              () => {
                localStorage.setItem("mn.name", name.trim());
                void run("create", { name, settings });
              },
              false,
              validateSettings(settings).length > 0,
            )}
      </section>
    </>
  );
}

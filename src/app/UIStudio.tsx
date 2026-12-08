import { useEffect, useState, type ReactNode } from "react";
import { command } from "./firebase";
import {
  modeRoles,
  type Mode,
  type Phase,
  type Role,
} from "../../shared/model";
import { connectedSignal, rotateTile } from "../../shared/signal";
import { GameContent } from "./GameContent";
import { RoleCard } from "./RoleCard";
import { GameHeading } from "./GameHeading";
import { MorningBriefing } from "./MorningBriefing";
import { PlayerList } from "./PlayerList";
import { GameInfo } from "./GameInfo";
import { Guide, roleLabel } from "./Guide";
import { VoteResults } from "./VoteResults";
import { WhisperBoard } from "./NightSignal";
import type { Room, Private, Panel } from "./types";
import "./studio.css";

const phases: Phase[] = [
  "lobby",
  "reveal",
  "night",
  "morning",
  "discussion",
  "voting",
  "results",
  "over",
];
type View = "phase" | "role" | "info" | "rules" | "reports" | "ballots";
export function UIStudio() {
  const [mode, setMode] = useState<Mode>("plus");
  const [phase, setPhase] = useState<Phase>("reveal");
  const [role, setRole] = useState<Role>("Godfather");
  const [state, setState] = useState("normal");
  const [view, setView] = useState<View>("phase");
  const [width, setWidth] = useState("phone");
  const [sample, setSample] = useState<{
    room: Room;
    priv: Private;
    serverNow: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState("");
  const [toggle, setToggle] = useState(false);
  const [showRole, setShowRole] = useState(true);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    setSample(null);
    setTarget("");
    setToggle(false);
    setShowRole(true);
    setNotice("");
    // This is the only API call: an owner-authorized, read-only fictional fixture.
    command({ op: "uiPreview", mode, phase, role, state })
      .then((result) => {
        if (current)
          setSample({
            room: result.room,
            priv: result.priv,
            serverNow: result.serverNow,
          });
      })
      .catch((e) => {
        if (current) setError(e.message);
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [mode, phase, role, state]);
  const room = sample?.room,
    priv = sample?.priv;
  function openPanel(panel: Panel) {
    setView(
      panel === "role"
        ? "role"
        : panel === "info"
          ? "info"
          : panel === "rules"
            ? "rules"
            : "phase",
    );
    if (panel === "menu")
      setNotice(
        "Use the phase and role selectors to navigate this mock game. No real room is connected.",
      );
  }
  // Deliberately isolated from App.run/command: sample interactions can never
  // create rooms, start matches, vote in a game, or change a real player's seat.
  async function run(op: string, data: Record<string, any> = {}) {
    if (!sample) return;
    const next = structuredClone(sample);
    const p = next.priv;
    if (op === "start" || op === "ready") {
      setPhase(op === "start" ? "reveal" : "night");
      return { preview: true };
    }
    if (op === "night") {
      p.action = data.action;
      p.signal.direct =
        p.kind !== "none" &&
        (p.kind !== "pair" ||
          !data.action.target ||
          !!data.action.secondTarget);
    } else if (op === "vote") p.vote = data.action;
    else if (op === "signalStart") {
      if (p.signal.direct) p.signal.earned = true;
    } else if (op === "signalSolve") {
      if (
        !p.signal.puzzle ||
        !connectedSignal(
          p.signal.puzzle.tiles.map((tile, i) =>
            rotateTile(tile, data.rotations[i]),
          ),
        )
      ) {
        setNotice("Connect the preview circuit first.");
        return;
      }
      p.signal.earned = true;
    } else if (op === "whisper")
      p.signal.draft = data.whisper
        ? { ...data.whisper, day: next.room.day }
        : null;
    else if (op === "skip") next.room.skip = data.yes ? [p.id] : [];
    setSample(next);
    setNotice("Preview updated locally. No live game was changed.");
    return { preview: true };
  }
  const btn = (
    text: string,
    fn: () => void,
    secondary = false,
    disabled = false,
  ): ReactNode => (
    <button
      className={secondary ? "secondary" : ""}
      disabled={disabled || busy}
      onClick={fn}
    >
      {text}
    </button>
  );
  const names = (ids: string[]) =>
    ids
      .map((id) => room?.players.find((p) => p.id === id)?.name ?? id)
      .join(", ");
  const me = room?.players.find((p) => p.id === priv?.id);
  const playerList = (selectable = false, ids?: string[]) => (
    <PlayerList
      room={room ?? null}
      priv={priv ?? null}
      me={me}
      target={target}
      toggle={toggle}
      busy={busy}
      revealRoles={state === "eliminated"}
      selectable={selectable}
      ids={ids}
      setTarget={setTarget}
      run={run}
    />
  );
  const roleContent = () => (
    <RoleCard
      room={room ?? null}
      priv={priv ?? null}
      onOpenGuide={() => setView("rules")}
    />
  );
  return (
    <div className="ui-studio">
      <div className="eyebrow">OWNER ONLY · UI STUDIO</div>
      <h2>Your mock game.</h2>
      <p>
        Jump to any phase or role. These are the real screen components with
        fictional players and a frozen clock. Use this space to refine each
        screen before changing the next.
      </p>
      <div className="studio-controls">
        <label>
          Mode
          <select
            value={mode}
            onChange={(e) => {
              const next = e.target.value as Mode;
              setMode(next);
              if (!modeRoles(next).includes(role)) setRole("Town");
            }}
          >
            {["plus", "classic"].map((m) => (
              <option key={m} value={m}>
                {m === "plus" ? "Mafia Plus" : "Classic Mafia"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Phase
          <select
            value={phase}
            onChange={(e) => {
              setPhase(e.target.value as Phase);
              setView("phase");
            }}
          >
            {phases.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Your role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {modeRoles(mode).map((r) => (
              <option key={r} value={r}>
                {roleLabel(r, mode)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scenario
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="normal">Normal / ability available</option>
            <option value="spent">Ability / vest spent</option>
            <option value="inherited">Heir inherited Doctor</option>
            <option value="eliminated">Eliminated player</option>
            <option value="runoff">Voting runoff</option>
            <option value="signal-earned">Whisper unlocked</option>
            <option value="signal-used">Whisper already used</option>
          </select>
        </label>
        <label>
          Canvas width
          <select value={width} onChange={(e) => setWidth(e.target.value)}>
            <option value="phone">Phone · 390px</option>
            <option value="tablet">Tablet · 768px</option>
            <option value="full">Available width</option>
          </select>
        </label>
      </div>
      <div className="studio-navigation">
        {btn(
          "← Previous phase",
          () => {
            setPhase(
              phases[
                (phases.indexOf(phase) + phases.length - 1) % phases.length
              ],
            );
            setView("phase");
          },
          true,
        )}
        {btn("Next phase →", () => {
          setPhase(phases[(phases.indexOf(phase) + 1) % phases.length]);
          setView("phase");
        })}
      </div>
      <div className="studio-views" aria-label="Preview panels">
        {(
          [
            ["phase", "Game screen"],
            ["role", "Role card"],
            ["info", "Game info"],
            ["rules", "Rules"],
            ["reports", "Private reports"],
            ["ballots", "Voting results"],
          ] as [View, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            className={view === key ? "" : "secondary"}
            aria-pressed={view === key}
            onClick={() => {
              setView(key);
              if (key === "role" && phase === "lobby") setPhase("reveal");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="studio-warning">
        PREVIEW ONLY · No game is created · Controls affect fictional data only
      </p>
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {busy && <p role="status">Loading owner preview…</p>}
      {room && priv && (
        <div className={`studio-canvas studio-${width}`} data-phase={phase}>
          <header className="studio-game-heading">
            <span className="eyebrow">MAFIA NIGHT · PREVIEW</span>
            <strong>
              {phase} · {roleLabel(role, mode)}
            </strong>
            <small>Day {room.day || "—"} · frozen timer 01:05</small>
          </header>
          <GameHeading room={room} code="PREVIEW" seconds={65} />
          {view === "role" ? (
            <section className="card">{roleContent()}</section>
          ) : view === "info" ? (
            <GameInfo
              room={room}
              players={playerList()}
              openGuide={() => setView("rules")}
            />
          ) : view === "rules" ? (
            <Guide mode={mode} version={8} locked analystAtNight />
          ) : view === "reports" ? (
            <>
              <MorningBriefing
                room={{ ...room, phase: "morning" }}
                priv={priv}
              />
              <section className="card">
                <h2>Your private results</h2>
                {priv.reports.map((r, i) => (
                  <p key={i}>
                    <strong>Night {r.night}</strong> · {r.text}
                  </p>
                ))}
              </section>
            </>
          ) : view === "ballots" ? (
            <section className="card">
              <VoteResults room={room} rounds={room.voteResults} />
            </section>
          ) : (
            <>
              <MorningBriefing room={room} priv={priv} />
              {["results", "over"].includes(phase) && (
                <section className="card">
                  <VoteResults room={room} rounds={room.voteResults} />
                </section>
              )}
              <WhisperBoard room={room} />
              <GameContent
                key={`${mode}-${phase}-${role}-${state}`}
                busy={false}
                room={room}
                priv={priv}
                me={me}
                host
                seconds={65}
                now={sample!.serverNow}
                target={target}
                toggle={toggle}
                showRole={showRole}
                setError={setNotice}
                setScreen={() => setView("phase")}
                setPanel={openPanel}
                setShowRole={setShowRole}
                setTarget={setTarget}
                setToggle={setToggle}
                run={run}
                btn={btn}
                playerList={playerList}
                roleContent={roleContent}
                names={names}
                restartLobby={async () => {
                  setPhase("lobby");
                  return true;
                }}
              />
            </>
          )}
          <nav className="studio-game-nav" aria-label="Mock game navigation">
            {(
              [
                ["phase", "Game"],
                ["role", "My role"],
                ["info", "Table"],
                ["rules", "Guide"],
              ] as [View, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                className="secondary"
                aria-pressed={view === key}
                onClick={() => setView(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}

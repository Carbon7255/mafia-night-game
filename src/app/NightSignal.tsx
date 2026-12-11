import { useEffect, useRef, useState } from "react";
import { Radio, LockKeyhole, Check } from "lucide-react";
import {
  connectedSignal,
  rotateTile,
  whisperTemplates,
} from "../../shared/signal";
import type { Room, Private } from "./types";
import "./signal.css";

export function NightSignal({
  room,
  priv,
  busy,
  active = true,
  run,
}: {
  room: Room;
  priv: Private;
  busy: boolean;
  active?: boolean;
  run: (op: string, extra?: Record<string, unknown>) => Promise<any>;
}) {
  const signal = priv.signal ?? {
    enabled: false,
    earned: false,
    used: false,
    direct: false,
    actionable: false,
    puzzle: null,
    draft: null,
  };
  const key = `mn.signal.${room.code}.${priv.id}.${room.day}`;
  const [rotations, setRotations] = useState<number[]>(Array(9).fill(0));
  const [template, setTemplate] = useState(0);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [alignment, setAlignment] = useState<"Town" | "Mafia">("Town");
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
      setRotations(
        Array.isArray(saved) &&
          saved.length === 9 &&
          saved.every((n) => Number.isInteger(n) && n >= 0 && n < 4)
          ? saved
          : Array(9).fill(0),
      );
    } catch {
      setRotations(Array(9).fill(0));
    }
  }, [key]);
  useEffect(() => {
    setTemplate(signal.draft?.template ?? 0);
    setFirst(signal.draft?.targets[0] ?? "");
    setSecond(signal.draft?.targets[1] ?? "");
    setAlignment(signal.draft?.alignment ?? "Town");
  }, [
    room.day,
    signal.draft?.template,
    signal.draft?.targets.join(","),
    signal.draft?.alignment,
  ]);
  const started = useRef("");
  const [opening, setOpening] = useState(false);
  const canOpen =
    active &&
    room.phase === "night" &&
    signal.enabled &&
    !signal.used &&
    !signal.earned &&
    signal.direct &&
    !!room.players.find((p) => p.id === priv.id && p.alive);
  useEffect(() => {
    if (!canOpen || busy || started.current === key) return;
    started.current = key;
    setOpening(true);
    void run("signalStart").finally(() => setOpening(false));
  }, [canOpen, busy, key, run]);
  if (!signal.enabled) return null;
  const tiles = signal.puzzle?.tiles.map((tile, i) =>
    rotateTile(tile, rotations[i]),
  );
  const players = room.players.filter((p) => p.alive);
  const firstName = players.find((p) => p.id === first)?.name ?? "…";
  const secondName = players.find((p) => p.id === second)?.name ?? "…";
  const preview = [
    `I suspect ${firstName}.`,
    `I believe ${firstName} is Town.`,
    `Watch the connection between ${firstName} and ${secondName}.`,
    `Consider investigating ${firstName}.`,
    `My information suggests ${firstName} is ${alignment}.`,
  ][template];
  const valid = !!first && (template !== 2 || (!!second && first !== second));
  const nameSelect = (
    value: string,
    change: (value: string) => void,
    exclude?: string,
  ) => (
    <select
      value={value}
      disabled={busy}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">Choose a player</option>
      {players
        .filter((p) => p.id !== exclude)
        .map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
    </select>
  );
  return (
    <section className="night-signal">
      <div className="eyebrow">
        <Radio size={16} /> NIGHT SIGNAL
      </div>
      <h3>
        {signal.used
          ? "Your voice is in the town."
          : signal.earned
            ? "Your anonymous whisper"
            : "Rotate the tiles. Connect the signal."}
      </h3>
      <p>
        Earn one anonymous whisper each night. Tell the truth, raise a
        suspicion, or bluff. No extra role powers.
      </p>
      {signal.used ? (
        <p className="signal-status">
          <Check size={18} /> Your whisper for this night has been published.
        </p>
      ) : !signal.earned ? (
        <>
          {signal.direct ? (
            <>
              <p>
                Your night choice is saved. You can unlock your optional whisper
                without the puzzle.
              </p>
              <button disabled={busy} onClick={() => void run("signalStart")}>
                Unlock my whisper
              </button>
            </>
          ) : (
            <>
              {signal.actionable && (
                <p className="muted">
                  Save your role choice or no action for direct access; confirm
                  after composing. Or play the puzzle below.
                </p>
              )}
              {!tiles ? (
                <button
                  disabled={busy || opening}
                  onClick={() => void run("signalStart")}
                >
                  {opening ? "Opening your puzzle�" : "Open night puzzle"}
                </button>
              ) : (
                <>
                  <p>
                    Tap tiles to rotate them. Connect every tile from{" "}
                    <strong>IN</strong> to <strong>OUT</strong>.
                  </p>
                  <div className="signal-puzzle">
                    <span className="signal-in">IN →</span>
                    <div className="signal-grid">
                      {tiles.map((mask, i) => (
                        <button
                          key={i}
                          className="signal-tile"
                          disabled={busy}
                          aria-label={`Rotate circuit tile ${i + 1}`}
                          onClick={() => {
                            const next = rotations.map((r, j) =>
                              j === i ? (r + 1) % 4 : r,
                            );
                            setRotations(next);
                            try {
                              sessionStorage.setItem(key, JSON.stringify(next));
                            } catch {
                              /* Puzzle remains playable without storage. */
                            }
                          }}
                        >
                          <svg viewBox="0 0 60 60" aria-hidden="true">
                            {[1, 2, 4, 8]
                              .filter((port) => mask & port)
                              .map((port) => (
                                <path
                                  key={port}
                                  d={`M30 30 L${port === 2 ? 60 : port === 8 ? 0 : 30} ${port === 1 ? 0 : port === 4 ? 60 : 30}`}
                                />
                              ))}
                            <circle cx="30" cy="30" r="5" />
                          </svg>
                        </button>
                      ))}
                    </div>
                    <span className="signal-out">→ OUT</span>
                  </div>
                  <button
                    disabled={busy || !connectedSignal(tiles)}
                    onClick={() => void run("signalSolve", { rotations })}
                  >
                    Check circuit
                  </button>
                </>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <p className="signal-status">
            <LockKeyhole size={16} /> Whisper unlocked for tonight. Queue your
            claim before night ends.
          </p>
          <label>
            Your claim
            <select
              value={template}
              disabled={busy}
              onChange={(e) => setTemplate(Number(e.target.value))}
            >
              {whisperTemplates.map((text, i) => (
                <option key={text} value={i}>
                  {text}…
                </option>
              ))}
            </select>
          </label>
          <label>
            {template === 2 ? "First player" : "Player"}
            {nameSelect(first, setFirst)}
          </label>
          {template === 2 && (
            <label>Second player{nameSelect(second, setSecond, first)}</label>
          )}
          {template === 4 && (
            <label>
              Claimed team
              <select
                value={alignment}
                disabled={busy}
                onChange={(e) =>
                  setAlignment(e.target.value as "Town" | "Mafia")
                }
              >
                <option>Town</option>
                <option>Mafia</option>
              </select>
            </label>
          )}
          <div className="whisper-preview">
            <small>Preview · no author will be shown</small>
            <p>{preview}</p>
          </div>
          <div className="actions">
            <button
              disabled={busy || !valid}
              onClick={() =>
                void run("whisper", {
                  whisper: {
                    template,
                    targets: template === 2 ? [first, second] : [first],
                    alignment,
                  },
                })
              }
            >
              {signal.draft ? "Update queued whisper" : "Queue my whisper"}
            </button>
            {signal.draft && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void run("whisper", { whisper: null })}
              >
                Withdraw · save for later
              </button>
            )}
          </div>
          {signal.draft && (
            <p role="status">
              Queued privately. You may edit or withdraw before night ends. It
              publishes at discussion even if you die tonight.
            </p>
          )}
        </>
      )}
      <p className="muted">
        Optional. No public completion status. The night timer keeps running.
      </p>
    </section>
  );
}

export function WhisperBoard({ room }: { room: Room | null }) {
  if (
    !room ||
    !["discussion", "voting", "results", "over"].includes(room.phase)
  )
    return null;
  const messages = room.whispers?.find(
    (batch) => batch.day === room.day,
  )?.messages;
  if (!messages?.length) return null;
  return (
    <section className="card whisper-board">
      <div className="eyebrow">
        <Radio size={16} /> THE TOWN'S WHISPERS
      </div>
      <h3>
        Night whispers{" "}
        <span className="unverified-badge">Unverified claims</span>
      </h3>
      <div className="whisper-list">
        {messages.map((message, i) => (
          <blockquote key={i}>{message}</blockquote>
        ))}
      </div>
    </section>
  );
}

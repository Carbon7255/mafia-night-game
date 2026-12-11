import {
  ArrowLeft,
  Settings,
  Users,
  VenetianMask,
  Copy,
  Crown,
  UserRound,
  Play,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Room } from "./types";
import "./table.css";

export function LobbyTable({
  room,
  host,
  busy,
  me,
  onExit,
  onSettings,
  onStart,
  onError,
  owner = false,
  onFillBots,
  onRemoveBots,
}: {
  room: Room;
  host: boolean;
  busy: boolean;
  me?: string;
  onExit: () => void;
  onSettings: () => void;
  onStart: () => void;
  onError: (message: string) => void;
  owner?: boolean;
  onFillBots?: () => void;
  onRemoveBots?: () => void;
}) {
  const full = room.players.length === room.settings.size;
  const players = [...room.players].sort(
    (a, b) => Number(b.id === room.host) - Number(a.id === room.host),
  );
  const copy = (text: string) =>
    void navigator.clipboard
      .writeText(text)
      .catch(() => onError("Copy the room code shown here."));
  // Fixed clockwise positions keep all sixteen chairs visible before anyone joins.
  const seats = [
    [50, 10],
    [67, 10],
    [84, 10],
    [92, 29],
    [92, 48],
    [92, 67],
    [84, 86],
    [67, 86],
    [50, 86],
    [33, 86],
    [16, 86],
    [8, 67],
    [8, 48],
    [8, 29],
    [16, 10],
    [33, 10],
  ];
  return (
    <section className="noir-lobby" aria-label="Game table lobby">
      <div className="table-topbar">
        <button
          className="table-icon"
          aria-label={host ? "Close lobby and start over" : "Leave lobby"}
          onClick={onExit}
        >
          <ArrowLeft />
        </button>
        <div className="table-wordmark">
          MAFIA
          <br />
          NIGHT<span aria-hidden="true">✦</span>
        </div>
        <button
          className="table-icon"
          aria-label="View roles and game settings"
          onClick={onSettings}
        >
          <Settings />
        </button>
      </div>
      <h1>Game Table</h1>
      <div className="table-room-strip">
        <button
          className="table-code"
          onClick={() => copy(room.code)}
          aria-label={`Copy room code ${room.code}`}
        >
          <Users />
          <span>
            <small>Room Code</small>
            <strong>{room.code}</strong>
          </span>
          <Copy className="table-copy" />
        </button>
        <div>
          <VenetianMask className="table-mode-icon" />
          <span>
            <small>Mode</small>
            <strong>
              {room.settings.mode === "plus" ? "Mafia Plus" : "Classic Mafia"}
            </strong>
          </span>
        </div>
        <div>
          <Users />
          <span>
            <small>Players</small>
            <strong>
              {room.players.length} / {room.settings.size}
            </strong>
          </span>
        </div>
      </div>
      <div className="table-stage table-sixteen">
        <img
          className="table-artwork"
          src="/art/lobby-table-overhead.jpg"
          alt=""
        />
        <ol className="table-seats" aria-label="Players at the table">
          {seats.map(([x, y], i) => {
            const p = players[i];
            const style = {
              "--seat-x": `${x}%`,
              "--seat-y": `${y}%`,
            } as CSSProperties;
            return (
              <li
                key={`seat-${i}`}
                style={style}
                className={`table-seat ${!p ? "is-empty" : ""} ${p?.id === room.host ? "is-host" : ""}`}
                title={p?.name ?? `Empty seat ${i + 1}`}
                aria-label={
                  p
                    ? `${p.name}${p.id === room.host ? ", host" : ""}`
                    : `Empty seat ${i + 1}`
                }
              >
                <span className="seat-chair" aria-hidden="true" />
                <span className="seat-avatar">
                  {p && <UserRound aria-hidden="true" />}
                </span>
                {p?.id === room.host && (
                  <span className="seat-host">
                    <Crown size={10} /> Host
                  </span>
                )}
                <strong className="seat-name">{p?.name ?? "Empty"}</strong>
                {p && p.id === me && <span className="seat-you">You</span>}
                {p?.bot && <span className="seat-you">Test bot</span>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="table-actions">
        {owner && host && (
          <div className="test-bot-controls">
            {!full && (
              <button
                className="table-invite"
                disabled={busy}
                onClick={onFillBots}
              >
                Fill empty seats with bots
              </button>
            )}
            {room.players.some((p) => p.bot) && (
              <button
                className="table-invite"
                disabled={busy}
                onClick={onRemoveBots}
              >
                Remove test bots
              </button>
            )}
            <small>
              Test bots ready up and choose randomly. Normal timers apply.
            </small>
          </div>
        )}
        {host && (
          <button
            className="table-start"
            disabled={busy || !full}
            onClick={onStart}
          >
            <Play fill="currentColor" />
            Start Game
          </button>
        )}
      </div>
    </section>
  );
}

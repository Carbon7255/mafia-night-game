import {
  ArrowLeft,
  Settings,
  Users,
  VenetianMask,
  Copy,
  Crown,
  UserRound,
  Clock,
  Play,
  UserPlus,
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
}: {
  room: Room;
  host: boolean;
  busy: boolean;
  me?: string;
  onExit: () => void;
  onSettings: () => void;
  onStart: () => void;
  onError: (message: string) => void;
}) {
  const full = room.players.length === room.settings.size;
  const players = [...room.players].sort(
    (a, b) => Number(b.id === room.host) - Number(a.id === room.host),
  );
  const copy = (text: string) =>
    void navigator.clipboard
      .writeText(text)
      .catch(() => onError("Copy the room code shown here."));
  function invite() {
    const url = new URL(location.origin);
    url.searchParams.set("room", room.code);
    copy(url.toString());
  }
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
      <div className="table-stage" data-crowded={players.length > 12}>
        <img className="table-artwork" src="/art/lobby-table.jpg" alt="" />
        <ol className="table-seats" aria-label="Players at the table">
          {players.map((p, i) => {
            const angle =
              -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(8, players.length);
            const style = {
              "--seat-x": `${50 + 41 * Math.cos(angle)}%`,
              "--seat-y": `${50 + 37 * Math.sin(angle)}%`,
            } as CSSProperties;
            return (
              <li
                key={p.id}
                style={style}
                className={`table-seat ${p.id === room.host ? "is-host" : ""}`}
                title={p.name}
              >
                <span className="seat-chair" aria-hidden="true" />
                <span className="seat-avatar">
                  <UserRound aria-hidden="true" />
                </span>
                {p.id === room.host && (
                  <span className="seat-host">
                    <Crown size={10} /> Host
                  </span>
                )}
                <strong className="seat-name">{p.name}</strong>
                {p.id === me && <span className="seat-you">You</span>}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="table-flourish" aria-hidden="true">
        <span />✦<span />
      </div>
      <div className="table-waiting">
        <Clock />
        <span>
          <strong>{full ? "Everyone is here." : "Waiting for players…"}</strong>
          <small>
            {host
              ? full
                ? "Your table is ready. Begin when you are."
                : `${room.settings.size - room.players.length} more needed. Invite your friends.`
              : "The game will start once the host begins."}
          </small>
        </span>
      </div>
      <div className="table-actions">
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
        <button className="table-invite" onClick={invite}>
          <UserPlus />
          Invite Players
        </button>
      </div>
    </section>
  );
}

import { Crown, UserRound } from "lucide-react";
import { RoleGlyph } from "./RoleGlyph";
import { roleLabel } from "./Guide";
import { team, type Role } from "../../shared/model";
import type { Room, Private } from "./types";

export function TablePlayers({
  room,
  priv,
  revealRoles = false,
}: {
  room: Room;
  priv: Private | null;
  revealRoles?: boolean;
}) {
  const alive = room.players.filter((p) => p.alive).length;
  const spectator = room.players.some((p) => p.id === priv?.id && !p.alive);
  const roles = new Map(
    spectator && revealRoles
      ? priv?.spectatorRoles?.map((p) => [p.id, p.role] as const)
      : [],
  );
  return (
    <section className="table-player-screen">
      <h2>At the table</h2>
      <div className="phase-counts">
        <span>{alive} alive</span>
        <span>{room.players.length - alive} eliminated</span>
      </div>
      <div
        className="name-scroll player-grid-window"
        tabIndex={0}
        aria-label="Players at the table"
      >
        <div className="table-player-grid">
          {room.players.map((p) => (
            <div
              key={p.id}
              className={`table-player-tile ${p.alive ? "" : "is-eliminated"}`}
            >
              <UserRound aria-hidden="true" />
              <strong title={p.name}>{p.name}</strong>
              <small>
                {p.bot ? (
                  "Test bot"
                ) : p.id === room.host ? (
                  <>
                    <Crown size={10} />
                    Host
                  </>
                ) : p.id === priv?.id ? (
                  "You"
                ) : !p.alive ? (
                  "Eliminated"
                ) : (
                  " "
                )}
              </small>
              {roles.has(p.id) && (
                <span className="spectator-role">
                  {roleLabel(roles.get(p.id)!, room.settings.mode)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="phase-note">
        {roles.size
          ? "Private spectator reveal. Keep it from living players."
          : "Roles stay hidden during the game."}
      </p>
    </section>
  );
}
export function FinalRoles({ room }: { room: Room }) {
  if (room.phase !== "over" || room.closedLobby) return null;
  return (
    <section className="final-reveal-roster">
      <h3>Behind Every Alibi</h3>
      <div
        className="name-scroll final-role-grid"
        tabIndex={0}
        aria-label="All roles revealed after game over"
      >
        {room.players.map((p) => {
          const r = "role" in p ? (p.role as Role) : null;
          return (
            <div
              className={`final-role-tile ${r && team(r) === "Mafia" ? "team-mafia" : "team-town"}`}
              key={p.id}
            >
              {r && <RoleGlyph role={r} />}
              <div>
                <strong title={p.name}>{p.name}</strong>
                <small>
                  {r ? roleLabel(r, room.settings.mode) : "Role unavailable"}
                </small>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

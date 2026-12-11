import { Skull, Check, Crown, UserRound } from "lucide-react";
import { Fragment } from "react";
import { roleLabel } from "./Guide";
import { playerGroups } from "./playerGroups";
import type { Room, Private } from "./types";
interface Props {
  room: Room | null;
  priv: Private | null;
  revealRoles: boolean;
  me: Room["players"][number] | undefined;
  target: string;
  busy: boolean;
  toggle: boolean;
  selectable?: boolean;
  ids?: string[];
  setTarget: (v: string) => void;
  run: (op: string, extra?: Record<string, unknown>) => Promise<any>;
}
export function PlayerList({
  room,
  priv,
  revealRoles,
  me,
  target,
  busy,
  toggle,
  selectable = false,
  ids,
  setTarget,
  run,
}: Props) {
  const roles = new Map(
    me && !me.alive && revealRoles
      ? priv?.spectatorRoles?.map((p) => [p.id, p.role] as const)
      : [],
  );
  const groups = room ? playerGroups(room, priv, revealRoles) : [];
  // Older Godfather selectors retain the full roster beneath their opaque options.
  const showOtherPlayers =
    selectable && room?.phase === "night" && priv?.kind === "select";
  return (
    <div className="players">
      {groups
        .filter(
          (group) =>
            !selectable ||
            showOtherPlayers ||
            !ids ||
            group.players.some((p) => ids.includes(p.id)),
        )
        .map((group) => (
          <Fragment key={group.label || "players"}>
            {group.label && (
              <div className="player-divider">
                <span>{group.label}</span>
              </div>
            )}
            {group.players.map((p, i) => {
              if (
                !room ||
                (selectable && !showOtherPlayers && ids && !ids.includes(p.id))
              )
                return null;
              const option =
                selectable && room.phase === "night" && priv?.kind === "select"
                  ? priv.attackerChoices?.find((choice) => choice.seat === p.id)
                      ?.id
                  : undefined;
              const selection = option ?? p.id;
              const selected = target === selection;
              const eligible = p.alive && (!ids || ids.includes(p.id));
              const mafiaChoices =
                selectable && room.phase === "night" && me?.alive
                  ? (priv?.collective ?? []).filter(
                      (choice) => choice.target === p.id,
                    )
                  : [];
              return (
                <button
                  type="button"
                  key={p.id}
                  className={`player ${!p.alive ? "dead" : ""} ${selectable && !eligible ? "ineligible" : ""} ${selected ? "selected" : ""}`}
                  title={p.name}
                  aria-pressed={selectable ? selected : undefined}
                  disabled={!selectable || !eligible || busy}
                  onClick={() => {
                    setTarget(selection);
                    if (room.phase === "night")
                      void run("night", {
                        action: {
                          target: selection,
                          active: toggle,
                          confirmed: false,
                        },
                      });
                    else if (room.phase === "voting")
                      void run("vote", {
                        action: {
                          target: p.id,
                          active: false,
                          confirmed: false,
                        },
                      });
                  }}
                >
                  <span className={`avatar a${i % 4}`}>
                    {p.alive ? (
                      <UserRound size={24} aria-hidden="true" />
                    ) : (
                      <Skull size={18} />
                    )}
                  </span>
                  <span className="player-name">
                    <span className="player-title">
                      {p.name}
                      {p.id === me?.id && (
                        <small className="you-tag">YOU</small>
                      )}
                    </span>
                    <small>
                      {!p.alive
                        ? "Eliminated"
                        : p.id === room.host
                          ? "Host"
                          : "In the room"}
                    </small>
                    {mafiaChoices.length > 0 && (
                      <span
                        className="mafia-target-voters"
                        aria-label="Mafia choosing this player"
                      >
                        {mafiaChoices.map((choice) => (
                          <span
                            key={choice.id}
                            data-confirmed={choice.confirmed}
                            title={choice.confirmed ? "Confirmed" : "Draft"}
                          >
                            {room.players.find(
                              (player) => player.id === choice.id,
                            )?.name ?? "Teammate"}
                          </span>
                        ))}
                      </span>
                    )}
                    {roles.has(p.id) && (
                      <small className="spectator-role">
                        {roleLabel(roles.get(p.id)!, room.settings.mode)}
                      </small>
                    )}
                  </span>
                  {selected && selectable ? (
                    <Check size={18} />
                  ) : p.id === room.host ? (
                    <Crown size={16} />
                  ) : (
                    <span className="status-dot" />
                  )}
                </button>
              );
            })}
          </Fragment>
        ))}
    </div>
  );
}

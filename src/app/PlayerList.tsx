import { Skull, Check, Crown } from "lucide-react";
import type { Room, Private } from "./types";
interface Props {
  room: Room | null;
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
  me,
  target,
  busy,
  toggle,
  selectable = false,
  ids,
  setTarget,
  run,
}: Props) {
  return (
    <div className="players">
      {room?.players.map((p, i) => {
        const eligible = p.alive && (!ids || ids.includes(p.id));
        return (
          <button
            type="button"
            key={p.id}
            className={`player ${!p.alive ? "dead" : ""} ${selectable && !eligible ? "ineligible" : ""} ${target === p.id ? "selected" : ""}`}
            title={p.name}
            aria-pressed={selectable ? target === p.id : undefined}
            disabled={!selectable || !eligible || busy}
            onClick={() => {
              setTarget(p.id);
              if (room.phase === "night")
                void run("night", {
                  action: { target: p.id, active: toggle, confirmed: false },
                });
              else if (room.phase === "voting")
                void run("vote", {
                  action: { target: p.id, active: false, confirmed: false },
                });
            }}
          >
            <span className={`avatar a${i % 4}`}>
              {p.alive ? p.name.slice(0, 2).toUpperCase() : <Skull size={18} />}
            </span>
            <span className="player-name">
              {p.name}{" "}
              {p.id === me?.id && <small className="you-tag">YOU</small>}
              <small>
                {!p.alive
                  ? "Eliminated"
                  : p.id === room.host
                    ? "Host"
                    : "In the room"}
              </small>
            </span>
            {target === p.id && selectable ? (
              <Check size={18} />
            ) : p.id === room.host ? (
              <Crown size={16} />
            ) : (
              <span className="status-dot" />
            )}
          </button>
        );
      })}
    </div>
  );
}

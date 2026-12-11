import { Moon, Sun, Vote, IdCard, Trophy } from "lucide-react";
import type { Room } from "./types";
export function GameHeading({
  room,
  code,
  seconds,
}: {
  room: Room | null;
  code: string;
  seconds: number;
}) {
  if (!room || room.phase === "lobby") return null;
  const p = room.phase;
  const title =
    p === "night"
      ? `Night ${room.day}`
      : p === "morning"
        ? `Morning ${room.day}`
        : p === "discussion"
          ? `Day ${room.day} · Discussion`
          : p === "voting"
            ? `Day ${room.day} · ${room.round ? "Runoff" : "Voting"}`
            : p === "results"
              ? `Day ${room.day} · The verdict`
              : p === "reveal"
                ? "Your secret role"
                : "The final reveal";
  const Icon =
    p === "night"
      ? Moon
      : p === "reveal"
        ? IdCard
        : p === "over"
          ? Trophy
          : p === "voting" || p === "results"
            ? Vote
            : Sun;
  return (
    <div className={`game-heading noir-phase-heading heading-${p}`}>
      <div className="phase-heading-title">
        <Icon aria-hidden="true" />
        <h1>{title}</h1>
      </div>
      {room.deadline && p !== "over" && (
        <div
          className={`timer ${seconds <= 5 ? "urgent" : ""}`}
          aria-label={`${room.finalDeadline ? "Final countdown" : "Phase remaining"} ${seconds} seconds`}
        >
          <strong>
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </strong>
        </div>
      )}
      <span className="sr-only">Room {code}</span>
    </div>
  );
}

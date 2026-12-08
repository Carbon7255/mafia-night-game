import type { Room } from "./types";
const phaseNames: Record<string, string> = {
  lobby: "At the table",
  reveal: "Your secret role",
  night: "Night actions",
  morning: "Morning report",
  discussion: "Day discussion",
  voting: "Cast your vote",
  results: "The verdict",
  over: "Game over",
};
const phaseHints: Record<string, string> = {
  lobby: "Your people. Your private table.",
  reveal: "Your identity stays between us.",
  night: "Make your move before the town wakes.",
  morning: "A new day. A different story.",
  discussion: "Compare stories. Follow your instincts.",
  voting: "Every choice matters. Every living player votes.",
  results: "The town has spoken.",
  over: "One story ends. Another night awaits.",
};

export function GameHeading({
  room,
  code,
  seconds,
}: {
  room: Room | null;
  code: string;
  seconds: number;
}) {
  return (
    <div className="game-heading">
      <div>
        <div className="eyebrow">
          <span className="mode-pill">
            {room?.settings.mode === "classic" ? "Classic Mafia" : "Mafia Plus"}
          </span>
          <span className="room-tag">ROOM {code}</span>
        </div>
        <h1>{phaseNames[room?.phase || "lobby"]}</h1>
        <p className="phase-caption">{phaseHints[room?.phase || "lobby"]}</p>
      </div>
      {room?.deadline && room.phase !== "over" && (
        <div className={`timer ${seconds <= 5 ? "urgent" : ""}`}>
          <span>
            {room.finalDeadline
              ? "FINAL COUNTDOWN"
              : room.phase === "voting" && seconds === 0
                ? "WAITING FOR VOTES"
                : "PHASE REMAINING"}
          </span>
          <strong>
            {Math.floor(seconds / 60)
              .toString()
              .padStart(2, "0")}
            :{(seconds % 60).toString().padStart(2, "0")}
          </strong>
        </div>
      )}
    </div>
  );
}

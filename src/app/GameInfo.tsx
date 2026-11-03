import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { recommended } from "../../shared/model";
import { roleLabel, RuleSections } from "./Guide";
import type { Room } from "./types";
import { VoteResults } from "./VoteResults";
import { PhasePicture, RoleArt } from "./RoleArt";
const duration = (n: number) =>
  n < 60 ? `${n}s` : `${Math.floor(n / 60)}m${n % 60 ? ` ${n % 60}s` : ""}`;
export function GameInfo({
  room,
  players,
  openGuide,
}: {
  room: Room | null;
  players: ReactNode;
  openGuide: () => void;
}) {
  if (!room) return <p>Restoring your table…</p>;
  const lineup = room.settings.custom
    ? room.settings.lineup
    : recommended(
        room.settings.size,
        room.settings.mode,
        room.rulesVersion ?? 1,
      );
  const counts = new Map(
    lineup.map((r) => [r, lineup.filter((x) => x === r).length]),
  );
  const alive = room.players.filter((p) => p.alive).length;
  const history =
    room.settings.mode === "plus"
      ? room.history.filter(
          (line) => !/^Day \d+, (tie-breaker|vote) totals:/.test(line),
        )
      : room.history;
  return (
    <div className="game-info">
      <div className="section-intro table-ticket">
        <PhasePicture type="night" />
        <span className="eyebrow">YOUR PRIVATE TABLE</span>
        <h2>Room {room.code}</h2>
        <p>
          {room.settings.mode === "plus" ? "Mafia Plus" : "Classic Mafia"} ·{" "}
          {room.settings.playingStyle === "online" ? "Online" : "In Person"}
        </p>
      </div>
      <div className="info-stats">
        <div>
          <strong>
            {alive}
            <small>/{room.players.length}</small>
          </strong>
          <span>Alive</span>
        </div>
        <div>
          <strong>{room.day || "—"}</strong>
          <span>Day / night</span>
        </div>
        <div>
          <strong className="phase-value">{room.phase}</strong>
          <span>Current phase</span>
        </div>
      </div>
      <details className="reference-row">
        <summary>
          <span>
            <strong>At the table</strong>
            <small>
              {room.players.length} of {room.settings.size} seats filled
            </small>
          </span>
          <ChevronDown size={16} />
        </summary>
        {players}
      </details>
      <details className="reference-row">
        <summary>
          <span>
            <strong>The cast</strong>
            <small>Public lineup · identities stay private</small>
          </span>
          <ChevronDown size={16} />
        </summary>
        <div className="lineup-chips">
          {[...counts].map(([r, n]) => (
            <span key={r} className="chip">
              <RoleArt role={r} />
              {roleLabel(r, room.settings.mode)}
              {n > 1 ? ` ×${n}` : ""}
            </span>
          ))}
        </div>
      </details>
      <details className="reference-row">
        <summary>
          <span>
            <strong>The pace</strong>
            <small>Fixed for this game</small>
          </span>
          <ChevronDown size={16} />
        </summary>
        <dl className="timer-grid">
          {[
            ["Night", duration(room.settings.night)],
            [
              "Discussion",
              `${duration(room.settings.minDiscussion)}–${duration(room.settings.maxDiscussion)}`,
            ],
            ["Voting target", duration(room.settings.voting)],
            ["Morning", duration(room.settings.morning)],
            ["Results", duration(room.settings.results)],
            ["Final confirmation", "5s"],
          ].map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="muted">
          Voting waits for every living player after its target timer. Rejoining
          never resets a deadline.
        </p>
      </details>
      {!!room.voteResults?.length && (
        <details className="reference-row">
          <summary>
            <span>
              <strong>Voting results</strong>
              <small>Resolved rounds · latest first</small>
            </span>
            <ChevronDown size={16} />
          </summary>
          <VoteResults room={room} rounds={room.voteResults} />
        </details>
      )}
      <details className="reference-row">
        <summary>
          <span>
            <strong>Table history</strong>
            <small>{history.length} public updates · latest first</small>
          </span>
          <ChevronDown size={16} />
        </summary>
        <ol className="history-list">
          {history
            .slice()
            .reverse()
            .map((h, i) => (
              <li key={i}>{h}</li>
            ))}
        </ol>
      </details>
      <details className="reference-row">
        <summary>
          <span>
            <strong>The rules at this table</strong>
            <small>Phases, voting, victory & recovery</small>
          </span>
          <ChevronDown size={16} />
        </summary>
        <RuleSections
          mode={room.settings.mode}
          version={room.rulesVersion ?? 1}
          online={room.settings.playingStyle === "online"}
        />
      </details>
      <button className="secondary full-width" onClick={openGuide}>
        Explore every role & interaction
      </button>
    </div>
  );
}

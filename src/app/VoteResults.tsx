import type { Room } from "./types";
import { ArrowRight, Vote } from "lucide-react";
export function VoteResults({
  room,
  rounds,
}: {
  room: Room;
  rounds: Room["voteResults"];
}) {
  const name = (id: string) =>
    room.players.find((p) => p.id === id)?.name || "Former player";
  if (!rounds?.length) return null;
  return (
    <section className="vote-results" aria-label="Resolved voting results">
      <div className="result-heading">
        <span className="result-symbol">
          <Vote size={19} />
        </span>
        <div>
          <span className="eyebrow">THE VOTE RECORD</span>
          <h3>Who voted for whom</h3>
        </div>
      </div>
      {room.settings.mode === "plus" && (
        <p className="muted">
          Each player’s choice is shown once. Vote weights, totals and secret
          cancellations are hidden.
        </p>
      )}
      {rounds
        .slice()
        .reverse()
        .map((round) => (
          <div className="vote-round" key={`${round.day}-${round.round}`}>
            <h4 className="round-label">
              Day {round.day} · {round.round ? "Tie-breaker" : "First vote"}
            </h4>
            {round.votes.length ? (
              <ul className="ballot-list">
                {round.votes.map((v) => (
                  <li key={v.voter}>
                    <span className="ballot-person">
                      <span className="ballot-avatar" aria-hidden="true">
                        {name(v.voter).slice(0, 2).toUpperCase()}
                      </span>
                      <span>{name(v.voter)}</span>
                    </span>
                    <span className="ballot-arrow" aria-label="voted for">
                      <ArrowRight size={16} />
                    </span>
                    <strong className="ballot-target">{name(v.target)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No available confirmed ballots.</p>
            )}
            {room.settings.mode === "classic" && round.counts && (
              <div className="classic-counts">
                <h4>Vote counts</h4>
                <ul>
                  {Object.entries(round.counts).map(([id, count]) => (
                    <li key={id}>
                      <span>{name(id)}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
    </section>
  );
}

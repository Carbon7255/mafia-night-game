import type { Room } from "./types";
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
      <h3>Who voted for whom</h3>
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
            <h4>
              Day {round.day} · {round.round ? "Tie-breaker" : "First vote"}
            </h4>
            {round.votes.length ? (
              <ul className="ballot-list">
                {round.votes.map((v) => (
                  <li key={v.voter}>
                    <span>{name(v.voter)}</span>
                    <span aria-label="voted for">→</span>
                    <strong>{name(v.target)}</strong>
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
                      {name(id)}: <strong>{count}</strong>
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

import type { Room } from "./types";
import { Vote } from "lucide-react";

// Keep the stored verdict intact; only shorten the visible outcome headline.
export function voteOutcomeText(result: string) {
  if (/Judge cancel(?:ed|led) the vote/i.test(result))
    return "Voting was cancelled.";
  if (/Lawyer.s protection saved them/i.test(result))
    return "The voted-out player was saved.";
  return result;
}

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
      <p className="ballot-caption">
        Most selected first. Each name beside a player is someone who voted for
        them.
      </p>
      {room.settings.mode === "plus" && (
        <p className="ballot-privacy">
          Ordered by visible ballot choices.{" "}
          {(room.rulesVersion ?? 1) >= 3
            ? "Secret weights stay hidden"
            : "Secret weights and cancellations stay hidden"}
          ; the verdict determines elimination.
        </p>
      )}
      {rounds
        .slice()
        .reverse()
        .map((round) => {
          const groups = new Map<string, string[]>();
          for (const vote of round.votes)
            groups.set(vote.target, [
              ...(groups.get(vote.target) ?? []),
              vote.voter,
            ]);
          // Rank only already-public ballots, never secret Mayor/Fixer weights.
          const ordered = [...groups].sort(
            (a, b) =>
              b[1].length - a[1].length ||
              name(a[0]).localeCompare(name(b[0])) ||
              a[0].localeCompare(b[0]),
          );
          const highest = ordered[0]?.[1].length ?? 0;
          const tied =
            ordered.filter(([, voters]) => voters.length === highest).length >
            1;
          return (
            <div className="vote-round" key={`${round.day}-${round.round}`}>
              <h4 className="round-label">
                Day {round.day} <span>·</span>{" "}
                {round.round ? "Tie-breaker" : "First vote"}
              </h4>
              {ordered.length ? (
                <ul className="ballot-groups">
                  {ordered.map(([target, voters]) => (
                    <li
                      className={`ballot-group ${voters.length === highest ? "ballot-leading" : ""}`}
                      key={target}
                    >
                      <div className="ballot-recipient">
                        <span className="ballot-avatar" aria-hidden="true">
                          {name(target).slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <strong>{name(target)}</strong>
                          {voters.length === highest && (
                            <small>
                              {tied ? "Joint most selected" : "Most selected"}
                            </small>
                          )}
                          {room.settings.mode === "classic" && (
                            <small
                              className="classic-vote-count"
                              aria-label="Vote counts"
                            >
                              {round.counts?.[target] ?? voters.length}{" "}
                              {(round.counts?.[target] ?? voters.length) === 1
                                ? "vote"
                                : "votes"}
                            </small>
                          )}
                        </div>
                      </div>
                      <div className="ballot-supporters">
                        <span className="ballot-voter-label">
                          VOTED FOR {name(target)}
                        </span>
                        <ul
                          aria-label={`Players who voted for ${name(target)}`}
                        >
                          {voters.map((voter) => (
                            <li key={voter}>{name(voter)}</li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No available confirmed ballots.</p>
              )}
            </div>
          );
        })}
    </section>
  );
}

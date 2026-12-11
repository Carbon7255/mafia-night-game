import { LockKeyhole, Sun, Sparkles, Skull } from "lucide-react";
import type { Room, Private } from "./types";

// Accept only the current player's private projection; never fetch other seats.
export function MorningBriefing({ room, priv }: { room: Room; priv: Private }) {
  if (
    !["morning", "discussion"].includes(room.phase) ||
    !room.players.some((p) => p.id === priv.id)
  )
    return null;
  const reports = priv.reports.filter((report) => report.night === room.day);
  const godfatherReveal =
    room.rulesVersion === 2 && room.day === 1 && priv.role === "Godfather";
  const deathSuffix = " died during the night.";
  const nightDeaths = room.result.endsWith(deathSuffix)
    ? room.result.slice(0, -deathSuffix.length)
    : null;
  const playerName = (id: string) =>
    room.players.find((p) => p.id === id)?.name || "Former player";
  return (
    <section
      className="morning-briefing"
      aria-label={`Morning ${room.day} briefing`}
    >
      <div className="morning-public">
        <div className="briefing-title">
          <span className="briefing-sun">
            <Sun size={23} />
          </span>
          <span className="eyebrow">
            MORNING {room.day} <span>·</span> THE TOWN REPORT
          </span>
        </div>
        {nightDeaths ? (
          <div
            className="morning-casualty"
            role="status"
            aria-label={room.result}
          >
            <Skull size={24} aria-hidden="true" />
            <strong>{nightDeaths}</strong>
            <span>Eliminated last night</span>
          </div>
        ) : (
          <>
            <h2>
              {room.phase === "discussion" ? "Last night" : "The town wakes."}
            </h2>
            <p className="morning-outcome">{room.result}</p>
          </>
        )}
        <span className="briefing-public-label">
          Visible to everyone at the table
        </span>
      </div>
      <div className="morning-personal">
        <div className="personal-result-heading">
          <div>
            <Sparkles size={17} />
            <h3>Your morning update</h3>
          </div>
          <span className="only-you">
            <LockKeyhole size={12} />
            Only you
          </span>
        </div>
        {reports.length > 0 && (
          <ul className="personal-report-list">
            {reports.map((report, index) => (
              <li key={`${report.night}-${index}`}>{report.text}</li>
            ))}
          </ul>
        )}
        {godfatherReveal && (
          <div className="teammate-morning">
            <h4>Your Morning 1 teammate reveal</h4>
            {priv.teammateRoles?.length ? (
              <ul className="personal-report-list">
                {priv.teammateRoles.map((p) => (
                  <li key={p.id}>
                    <strong>{playerName(p.id)}</strong> <span>· {p.role}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No surviving non-Killer Mafia teammates to reveal.</p>
            )}
            <p className="briefing-note">
              The original attacker pair stays unlabeled.
            </p>
          </div>
        )}
        {priv.silenced && (
          <p className="personal-effect">
            You are silenced for today's discussion. Stay muted until voting
            begins. You can still vote.
          </p>
        )}
        {!reports.length && !godfatherReveal && !priv.silenced && (
          <p className="no-new-report">
            No new private report for you this morning.
          </p>
        )}
      </div>
    </section>
  );
}

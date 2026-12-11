import type { ReactNode } from "react";
import { Users, Zap } from "lucide-react";
import { team, type Role, type Mode } from "../../shared/model";
import { RoleGlyph } from "./RoleGlyph";
import "./table.css";
export const teamObjectives = {
  Mafia: "Work with other Mafia to eliminate Town and win.",
  Town: "Find and eliminate every Mafia member.",
};
export const posterLabel = (r: Role, mode: Mode) =>
  r === "Town"
    ? mode === "classic"
      ? "Civilian"
      : "Ordinary Town"
    : r === "Mafia" && mode === "classic"
      ? "Regular Mafia"
      : r;
export const approvedPowers: Partial<Record<Role, string>> = {
  Godfather: "Appears as Town to Detective and Interrogator.",
  Mafia: "Kill one Town each night.",
  Detective: "Investigate one player each night to know their team.",
  Doctor: "Protect one player each night. Cannot repeat consecutively.",
  Spy: "See whom the selected player visited each night.",
  Mayor: "Your vote counts as two.",
  Journalist: "Receive three names: Godfather and two Town players.",
  Judge: "Once, cancel the next day’s voting elimination. Activate at night.",
  Bodyguard: "Has one vest which will save from night kill once.",
  Analyst: "Once, learn a voted-out player’s true team. Choose at night.",
  Heir: "Inherit the first fallen Town teammate’s remaining powers. Appears Mafia.",
  Lawyer:
    "Once, protect another player from the next day’s vote-out. Choose at night.",
  Interrogator: "Once, compare two players’ apparent teams: same or different.",
  Informant: "Once, learn how many Mafia are alive.",
  Town: "No special power.",
};

const portraitRoles: Role[] = [
  "Detective",
  "Doctor",
  "Spy",
  "Mayor",
  "Journalist",
  "Judge",
  "Bodyguard",
  "Analyst",
  "Heir",
  "Lawyer",
  "Interrogator",
  "Informant",
];
export function RolePortrait({ role }: { role: Role }) {
  const portrait = portraitRoles.indexOf(role);
  return team(role) === "Mafia" ? (
    <img
      src={
        role === "Godfather"
          ? "/art/godfather-patriarch.jpg"
          : "/art/godfather-card.jpg"
      }
      alt=""
    />
  ) : portrait >= 0 ? (
    <div
      className="town-character"
      style={{
        backgroundPosition: `${((portrait % 4) * 100) / 3}% ${Math.floor(portrait / 4) * 50}%`,
      }}
    />
  ) : (
    <div className="town-civilian">
      <Users />
    </div>
  );
}
export function RolePoster({
  role,
  mode,
  cover,
  children,
}: {
  role: Role;
  mode: Mode;
  cover?: Role | null;
  children?: ReactNode;
}) {
  const mafia = team(role) === "Mafia";
  const power =
    mode === "classic" && role === "Godfather"
      ? "Appears as Town to Detective. Breaks tied Mafia night votes."
      : mode === "classic" && role === "Mafia"
        ? "Choose a night target with your Mafia teammates. The most-selected target is attacked. Godfather breaks eligible ties; otherwise, ties are random."
        : approvedPowers[role];
  return (
    <article
      className={`noir-role-card ${mafia ? "role-crimson" : "role-navy"} ${mafia && cover && mode === "plus" ? "has-disguise" : ""}`}
      aria-label={`${posterLabel(role, mode)} role card`}
    >
      <div className="role-poster-wordmark">
        MAFIA NIGHT<span aria-hidden="true">✦</span>
      </div>
      <div className="role-poster-hero">
        <div className="role-poster-art">
          <RolePortrait role={role} />
          <span className="role-diamond">
            <RoleGlyph role={role} />
          </span>
        </div>
        <div className="role-poster-identity">
          <span className="role-team-ribbon">
            <Users />
            {mafia ? "Mafia" : "Town"} Team
          </span>
          <h2>{posterLabel(role, mode)}</h2>
          <div className="role-poster-rule" aria-hidden="true">
            ✦
          </div>
          <h3 className="role-section-pill">Objective</h3>
          <p>{teamObjectives[mafia ? "Mafia" : "Town"]}</p>
        </div>
      </div>
      <section className="role-power-panel">
        <h3>
          <Zap fill="currentColor" />
          Role Power
        </h3>
        <p>{power}</p>
      </section>
      {mafia && cover && mode === "plus" && (
        <section className="role-cover-panel">
          <h3>
            <span className="cover-heading">Disguise - cover only</span>
            <span className="cover-identity">
              <RoleGlyph role={cover} />
              {posterLabel(cover, mode)}
            </span>
          </h3>
          <p>
            <b>Role Power:</b> {approvedPowers[cover]}
          </p>
          <em>This is a disguise role and you cannot use its powers.</em>
        </section>
      )}
      {children}
    </article>
  );
}

export function RoleLibraryPreview({ role, mode }: { role: Role; mode: Mode }) {
  const power =
    mode === "classic" && role === "Godfather"
      ? "Appears as Town to Detective. Breaks tied Mafia night votes."
      : approvedPowers[role];
  return (
    <article
      className={`library-preview ${team(role) === "Mafia" ? "preview-mafia" : "preview-town"}`}
    >
      <div className="library-preview-art">
        <RolePortrait role={role} />
        <span className="library-preview-symbol">
          <RoleGlyph role={role} />
        </span>
      </div>
      <div className="library-preview-copy">
        <span className="library-preview-team">{team(role)} Team</span>
        <h3>{posterLabel(role, mode)}</h3>
        <p>{power}</p>
      </div>
    </article>
  );
}

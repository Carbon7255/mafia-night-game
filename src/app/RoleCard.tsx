import { KeyRound, Users, Zap } from "lucide-react";
import { team, type Role } from "../../shared/model";
import "./table.css";
import { RoleGlyph } from "./RoleGlyph";
import { RoleArt } from "./RoleArt";
import { RoleReference, roleLabel as label } from "./Guide";
import type { Room, Private } from "./types";

export function LegacyRoleCard({
  room,
  priv,
  onOpenGuide,
}: {
  room: Room | null;
  priv: Private | null;
  onOpenGuide: () => void;
}) {
  const names = (ids: string[]) =>
    ids
      .map((id) => room?.players.find((p) => p.id === id)?.name ?? id)
      .join(", ");
  const r = priv?.heir ? "Heir" : priv?.role;
  if (!priv || !r) return <p>Roles will be assigned when the game starts.</p>;
  return (
    <>
      <div className="private-heading">
        <KeyRound size={13} />
        <span>FOR YOUR EYES ONLY</span>
      </div>
      <div className={`role-badge ${team(r) === "Mafia" ? "red" : "blue"}`}>
        <RoleArt role={r} />
        <div className="role-identity-copy">
          <span>{team(r)} team</span>
          <h2>{label(r, room?.settings.mode || "plus")}</h2>
          <small>Your identity. Your advantage.</small>
        </div>
      </div>
      {room?.settings.mode === "plus" && (
        <p className="private">
          {r === "Heir"
            ? priv.inheritedRole
              ? `Inherited power: ${label(priv.inheritedRole, "plus")}. You still appear Mafia to Detective.`
              : "Waiting for the first Town teammate to die. You appear Mafia to Detective."
            : r === "Bodyguard"
              ? (room.rulesVersion ?? 1) >= 8
                ? priv.vests > 0
                  ? "Your personal vest is available. It automatically blocks one Mafia night attack against you."
                  : "Your personal vest has been permanently consumed."
                : `${priv.vests} ${priv.vests === 1 ? "vest" : "vests"} remaining.`
              : r === "Hitman"
                ? priv.bullet
                  ? `Your bullet is available while Godfather and ${(room?.rulesVersion ?? 1) >= 2 ? "Killer" : "regular Mafia"} are alive.`
                  : "Your attack ability is no longer available."
                : r === "Godfather"
                  ? (room.rulesVersion ?? 1) >= 8
                    ? "Join your Mafia teammates in the collective night attack."
                    : (room.rulesVersion ?? 1) >= 4 &&
                        !priv.used &&
                        (room.day < 2 ||
                          room.phase === "reveal" ||
                          room.phase === "lobby")
                      ? "Your daytime bullet unlocks during discussion on Day 2."
                      : priv.bullet
                        ? (room.rulesVersion ?? 1) >= 7
                          ? "Bullet unspent. Firing costs your life."
                          : "Daytime bullet unspent."
                        : priv.used
                          ? "Daytime bullet spent."
                          : "Daytime bullet locked until Killer dies."
                  : [
                        "Judge",
                        "Silencer",
                        "Fixer",
                        "Analyst",
                        "Lawyer",
                        "Interrogator",
                        "Informant",
                      ].includes(r) ||
                      (r === "Journalist" && (room?.rulesVersion ?? 1) < 2)
                    ? priv.used
                      ? "One-use ability spent."
                      : "One-use ability available."
                    : "Your ability state is saved with your seat."}
        </p>
      )}
      {room?.settings.mode === "plus" &&
        (room.rulesVersion ?? 1) >= 8 &&
        team(r) === "Mafia" &&
        priv.secretIdentity && (
          <section className="role-rule-block">
            <span className="eyebrow">YOUR SECRET IDENTITY</span>

            <div className="role-badge blue">
              <RoleArt role={priv.secretIdentity} />
              <div className="role-identity-copy">
                <span>Town cover identity</span>
                <h2>{label(priv.secretIdentity, "plus")}</h2>
              </div>
            </div>

            <p>Use this identity to disguise yourself during discussions.</p>

            <RoleReference
              compact
              role={priv.secretIdentity}
              analystAtNight={room?.analystAtNight ?? false}
              mode="plus"
              version={8}
            />

            <p className="private">
              This is your cover identity only. You do not receive its
              abilities. Your actual team remains Mafia.
            </p>
          </section>
        )}
      {priv?.teammateRoles?.length > 0 ? (
        <section className="known-team">
          <span className="eyebrow">YOUR KNOWN TEAMMATES</span>
          <ul>
            {priv.teammateRoles.map((t) => (
              <li key={t.id}>
                <strong>{names([t.id])}</strong>
                <span>{label(t.role, "plus")}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        priv?.teammates.length > 0 && (
          <p className="private">Known Mafia: {names(priv.teammates)}</p>
        )
      )}
      {priv?.hitmanKnown && (
        <p className="private">
          Identified Hitman: {names([priv.hitmanKnown])}
        </p>
      )}
      <RoleReference
        compact
        role={r}
        analystAtNight={room?.analystAtNight ?? false}
        mode={room?.settings.mode ?? "plus"}
        version={room?.rulesVersion ?? 1}
      />
      {priv.heir && priv.inheritedRole && (
        <section className="role-rule-block">
          <span className="eyebrow">YOUR INHERITED POWER</span>
          <h3>{label(priv.inheritedRole, "plus")}</h3>
          <p className="muted">
            From {names([priv.inheritedFrom!])}. Remaining uses carry over;
            private reports do not.
          </p>
          {[
            "Judge",
            "Analyst",
            "Journalist",
            "Lawyer",
            "Interrogator",
            "Informant",
          ].includes(priv.inheritedRole) && (
            <p>
              {priv.used
                ? "One-use power already spent."
                : "One-use power not yet spent; its original timing still applies."}
            </p>
          )}
          {priv.inheritedRole === "Bodyguard" && (
            <p>{priv.vests} vest remaining.</p>
          )}
          <RoleReference
            compact
            role={priv.inheritedRole}
            analystAtNight={room?.analystAtNight ?? false}
            mode="plus"
            version={room?.rulesVersion ?? 4}
          />
        </section>
      )}
      <p className="muted">
        Keep your identity to yourself. Close this card before showing your
        screen.
      </p>
      <button className="secondary full-width" onClick={onOpenGuide}>
        Open the complete game guide
      </button>
    </>
  );
}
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
export function RoleCard(props: {
  room: Room | null;
  priv: Private | null;
  onOpenGuide: () => void;
}) {
  const { room, priv, onOpenGuide } = props;
  if (
    !room ||
    !priv?.role ||
    (room.settings.mode === "plus" && (room.rulesVersion ?? 1) < 8)
  )
    return <LegacyRoleCard {...props} />;
  const r = priv.heir ? "Heir" : priv.role;
  const mafia = team(r) === "Mafia";
  const classic = room.settings.mode === "classic";
  const power =
    classic && r === "Godfather"
      ? "Appears as Town to Detective. Breaks tied Mafia night votes."
      : classic && r === "Mafia"
        ? "Choose a night target with your Mafia teammates. The most-selected target is attacked. Godfather breaks eligible ties; otherwise, ties are random."
        : approvedPowers[r];
  const teammates = priv.teammateRoles?.length
    ? priv.teammateRoles.map((p) => ({ id: p.id, role: p.role }))
    : priv.teammates.map((id) => ({ id, role: null }));
  const name = (id: string) =>
    room.players.find((p) => p.id === id)?.name ?? id;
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
  const portrait = portraitRoles.indexOf(r);
  const oneUse = [
    "Judge",
    "Analyst",
    "Lawyer",
    "Interrogator",
    "Informant",
  ].includes(priv.inheritedRole ?? r);
  return (
    <article
      className={`noir-role-card ${mafia ? "role-crimson" : "role-navy"}`}
      aria-label={`Your private ${label(r, room.settings.mode)} role card`}
    >
      <div className="role-poster-wordmark">
        MAFIA NIGHT<span aria-hidden="true">✦</span>
      </div>
      <div className="role-poster-hero">
        <div className="role-poster-art">
          {mafia ? (
            <img src="/art/godfather-card.jpg" alt="" />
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
          )}
          <span className="role-diamond">
            <RoleGlyph role={r} />
          </span>
        </div>
        <div className="role-poster-identity">
          <span className="role-team-ribbon">
            <Users />
            {mafia ? "Mafia" : "Town"} Team
          </span>
          <h2>{label(r, room.settings.mode)}</h2>
          <div className="role-poster-rule" aria-hidden="true">
            ✦
          </div>
          <h3 className="role-section-pill">Objective</h3>
          <p>
            {mafia
              ? "Work with other Mafia to eliminate Town and win."
              : "Find and eliminate every Mafia member."}
          </p>
        </div>
      </div>
      <section className="role-power-panel">
        <h3>
          <Zap fill="currentColor" />
          Role Power
        </h3>
        <p>{power}</p>
      </section>
      {mafia && priv.secretIdentity && !classic && (
        <section className="role-cover-panel">
          <h3>
            Disguise (cover only){" "}
            <span>— {label(priv.secretIdentity, "plus")}</span>
          </h3>
          <p>
            <b>Role Power:</b> {approvedPowers[priv.secretIdentity]}
          </p>
          <em>This is a disguise role and you cannot use its powers.</em>
        </section>
      )}
      {priv.heir && priv.inheritedRole && (
        <section className="role-cover-panel">
          <h3>
            Inherited Power <span>— {label(priv.inheritedRole, "plus")}</span>
          </h3>
          <p>{approvedPowers[priv.inheritedRole]}</p>
          <small>
            From {name(priv.inheritedFrom!)} · Remaining powers only.
          </small>
        </section>
      )}
      {(oneUse || (priv.inheritedRole ?? r) === "Bodyguard") && (
        <p className="role-resource">
          {(priv.inheritedRole ?? r) === "Bodyguard"
            ? priv.vests > 0
              ? "Vest available"
              : "Vest used"
            : priv.used
              ? "Power used"
              : "Power available"}
        </p>
      )}
      {teammates.length > 0 && (
        <section className="role-team-private">
          <h3>Your Mafia teammates</h3>
          <ul>
            {teammates.map((p) => (
              <li key={p.id}>
                <strong>{name(p.id)}</strong>
                {p.role && <span>{label(p.role, room.settings.mode)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="role-poster-footer">
        <small>
          <KeyRound size={11} />
          For your eyes only
        </small>
        <button className="secondary" onClick={onOpenGuide}>
          Full role rules
        </button>
      </div>
    </article>
  );
}

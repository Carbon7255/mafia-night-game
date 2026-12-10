import { KeyRound } from "lucide-react";
import { team } from "../../shared/model";
import "./table.css";
import { RolePoster, approvedPowers } from "./RolePoster";
import { RoleDeck } from "./RoleDeck";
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

export function RoleCard(props: {
  room: Room | null;
  priv: Private | null;
  onOpenGuide: () => void;
}) {
  const { room, priv, onOpenGuide } = props;
  if (!room || !priv?.role) return <LegacyRoleCard {...props} />;
  const r = priv.heir ? "Heir" : priv.role;
  const oneUse = [
    "Judge",
    "Analyst",
    "Lawyer",
    "Interrogator",
    "Informant",
  ].includes(priv.inheritedRole ?? r);
  const name = (id: string) =>
    room.players.find((p) => p.id === id)?.name ?? id;
  const teammates = priv.teammateRoles?.length
    ? priv.teammateRoles.map((p) => ({ id: p.id, role: p.role }))
    : priv.teammates.map((id) => ({ id, role: null }));
  const notes = (
    <>
      <RoleReference
        notesOnly
        role={r}
        mode={room.settings.mode}
        version={room.rulesVersion ?? 1}
        analystAtNight={room.analystAtNight ?? false}
      />
      {priv.heir && priv.inheritedRole && (
        <section className="inherited-notes">
          <h3>Your inherited power</h3>
          <RoleReference
            notesOnly
            role={priv.inheritedRole}
            mode={room.settings.mode}
            version={room.rulesVersion ?? 1}
            analystAtNight={room.analystAtNight ?? false}
          />
        </section>
      )}
      <button className="secondary full-width" onClick={onOpenGuide}>
        Complete game rules
      </button>
    </>
  );
  const legacy = room.settings.mode === "plus" && (room.rulesVersion ?? 1) < 8;
  return (
    <RoleDeck
      key={`${r}-${priv.id}`}
      label={`${label(r, room.settings.mode)} · private role`}
      notes={notes}
    >
      {legacy ? (
        <LegacyRoleCard {...props} />
      ) : (
        <RolePoster
          role={r}
          mode={room.settings.mode}
          cover={priv.secretIdentity}
        >
          {priv.heir && priv.inheritedRole && (
            <section className="role-cover-panel">
              <h3>
                Inherited Power{" "}
                <span>— {label(priv.inheritedRole, "plus")}</span>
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
            <span>Swipe left for notes →</span>
          </div>
        </RolePoster>
      )}
    </RoleDeck>
  );
}

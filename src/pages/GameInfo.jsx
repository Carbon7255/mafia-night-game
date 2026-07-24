import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRoleInfo } from "../data/roleInfo";

const classicRoles = [
  "Detective",
  "Doctor",
  "Mayor",
  "Judge",
  "Vigilante",
  "Bodyguard",
  "Spy",
  "Town Roleblocker",
  "Mafia",
  "Godfather",
  "Mafia Roleblocker",
  "Town",
];

const oldSchoolRoles = [
  "Godfather",
  "Mafia",
  "Doctor",
  "Detective",
  "Town",
];

function GameInfo() {
  const navigate = useNavigate();

  const [selectedMode, setSelectedMode] =
    useState("classic");

  const [openRole, setOpenRole] =
    useState(null);

  const isClassic =
    selectedMode === "classic";

  const roles = isClassic
    ? classicRoles
    : oldSchoolRoles;

  return (
    <div className="page info-page">
      <div className="game-card info-main-card">
        <h1>How to Play</h1>

        <p className="section-text">
          Learn the game modes, phases, roles,
          and victory conditions.
        </p>

        <div className="info-mode-grid">
          <button
            type="button"
            className={
              isClassic
                ? "info-mode-button active-info-mode"
                : "info-mode-button"
            }
            onClick={() => {
              setSelectedMode("classic");
              setOpenRole(null);
            }}
          >
            <strong>Classic Mafia</strong>

            <span>
              Special roles and advanced night
              abilities
            </span>
          </button>

          <button
            type="button"
            className={
              !isClassic
                ? "info-mode-button active-info-mode"
                : "info-mode-button"
            }
            onClick={() => {
              setSelectedMode(
                "oldSchoolMafia"
              );
              setOpenRole(null);
            }}
          >
            <strong>Old School Mafia</strong>

            <span>
              Traditional team-based Mafia gameplay
            </span>
          </button>
        </div>

        {isClassic ? (
          <ClassicInformation />
        ) : (
          <OldSchoolInformation />
        )}

        <div className="section">
          <h2>Roles</h2>

          <p className="info-section-description">
            Select a role to read its ability,
            rules, and objective.
          </p>

          <div className="info-role-list">
            {roles.map((role) => {
              const info = getRoleInfo(
                role,
                selectedMode
              );

              const isOpen =
                openRole === role;

              return (
                <div
                  key={role}
                  className="info-role-item"
                >
                  <button
                    type="button"
                    className="info-role-header"
                    onClick={() =>
                      setOpenRole(
                        isOpen ? null : role
                      )
                    }
                  >
                    <span
                      className="info-role-icon"
                      style={{
                        color: info.color,
                        borderColor: info.color,
                      }}
                    >
                      {info.icon}
                    </span>

                    <span className="info-role-title">
                      <strong>{role}</strong>

                      <small
                        style={{
                          color: info.color,
                        }}
                      >
                        {info.team}
                      </small>
                    </span>

                    <span className="info-expand-icon">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="info-role-details">
                      <div>
                        <p className="info-heading">
                          Ability
                        </p>

                        <p className="info-text">
                          {info.ability}
                        </p>
                      </div>

                      {info.rules.length > 0 && (
                        <div>
                          <p className="info-heading">
                            Rules
                          </p>

                          <div className="rule-list">
                            {info.rules.map(
                              (rule) => (
                                <p key={rule}>
                                  • {rule}
                                </p>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="info-heading">
                          Goal
                        </p>

                        <p className="info-text">
                          {info.goal}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="secondary-btn"
          onClick={() => navigate("/")}
        >
          Back
        </button>
      </div>
    </div>
  );
}

function ClassicInformation() {
  return (
    <>
      <InfoSection title="Overview">
        <p>
          Classic Mafia is the advanced version of
          Mafia Night. It includes several Town and
          Mafia special roles with unique night
          abilities.
        </p>

        <p>
          Players secretly receive roles and move
          through Night, Morning, Discussion, Voting,
          and Vote Results phases until one team wins.
        </p>
      </InfoSection>

      <InfoSection title="Night Phase">
        <p>
          Players with night abilities privately
          choose their targets before the timer ends.
        </p>

        <p>
          Confirmed actions remain private. Players
          can change an action before the timer
          expires.
        </p>

        <p>
          If no target is selected before time runs
          out, the game may automatically choose a
          valid target for roles that require one.
        </p>
      </InfoSection>

      <InfoSection title="Morning and Discussion">
        <p>
          The game reveals who died during the night.
          Detective and Spy information is shown only
          to the player who earned it.
        </p>

        <p>
          Living players discuss what happened and
          try to identify suspicious players.
        </p>
      </InfoSection>

      <InfoSection title="Voting">
        <p>
          Every living player can vote for one other
          living player or abstain.
        </p>

        <p>
          Votes are anonymous. Only the final vote
          totals are displayed.
        </p>

        <p>
          The Mayor has additional voting power. A
          tied vote results in no execution. The Judge
          may cancel the execution.
        </p>
      </InfoSection>

      <InfoSection title="Mafia Attack">
        <p>
          The Godfather chooses which eligible killer
          performs the Mafia attack. The selected
          killer's chosen target becomes the attack
          target.
        </p>

        <p>
          The Doctor, Bodyguard, Roleblockers, and
          other abilities may change the final night
          result.
        </p>
      </InfoSection>

      <VictoryConditions />
    </>
  );
}

function OldSchoolInformation() {
  return (
    <>
      <InfoSection title="Overview">
        <p>
          Old School Mafia is a traditional
          team-focused mode using only Godfather,
          Mafia, Doctor, Detective, and Town roles.
        </p>

        <p>
          The host chooses the number of each role
          before creating the room. The total number
          of roles must equal the selected player
          count.
        </p>
      </InfoSection>

      <InfoSection title="Role Setup">
        <p>
          Every game has exactly one Godfather and at
          least one regular Mafia member.
        </p>

        <p>
          The host may select multiple Mafia,
          Doctors, Detectives, and Town players.
        </p>
      </InfoSection>

      <InfoSection title="Mafia Team">
        <p>
          Mafia members and the Godfather know each
          other's identities.
        </p>

        <p>
          During the night, each living Mafia-team
          player selects a person to attack. Their
          selections are visible live to the other
          Mafia-team members.
        </p>

        <p>
          Mafia-team players cannot select the
          Godfather or another Mafia member.
        </p>
      </InfoSection>

      <InfoSection title="Choosing the Mafia Target">
        <p>
          The player receiving the most Mafia-team
          selections becomes the attack target.
        </p>

        <p>
          When two or more targets are tied, the
          Godfather's selected target wins the tie.
        </p>

        <p>
          The Godfather appears as Town when
          investigated by a Detective.
        </p>
      </InfoSection>

      <InfoSection title="Doctor and Detective">
        <p>
          Each Doctor chooses one player to protect.
          If the Mafia attacks a protected player,
          that player survives.
        </p>

        <p>
          Each Detective investigates one player.
          Regular Mafia appears as Mafia, while the
          Godfather appears as Town.
        </p>
      </InfoSection>

      <InfoSection title="Voting">
        <p>
          Every living player can vote for another
          living player or abstain.
        </p>

        <p>
          Old School Mafia vote results reveal the
          complete voting record, including who voted
          for whom.
        </p>

        <p>
          A tied vote results in no execution.
        </p>
      </InfoSection>

      <VictoryConditions />
    </>
  );
}

function VictoryConditions() {
  return (
    <InfoSection title="Victory Conditions">
      <div className="victory-condition town-victory">
        <strong>Town Wins</strong>

        <p>
          The Town wins after every Mafia-team member
          has been eliminated.
        </p>
      </div>

      <div className="victory-condition mafia-victory">
        <strong>Mafia Wins</strong>

        <p>
          The Mafia wins when the number of living
          Mafia-team players equals or exceeds the
          number of living Town players.
        </p>
      </div>
    </InfoSection>
  );
}

function InfoSection({
  title,
  children,
}) {
  return (
    <div className="game-info-section">
      <h2>{title}</h2>

      <div className="game-info-content">
        {children}
      </div>
    </div>
  );
}

export default GameInfo;
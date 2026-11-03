import type { ReactNode } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Shield,
  Moon,
  KeyRound,
  Users,
} from "lucide-react";
import { defaults, recommended, type Settings } from "../../shared/model";
import { RoleArt } from "./RoleArt";
interface Props {
  isOwner: boolean;
  active: string;
  setStep: (v: number) => void;
  setSettings: (v: Settings) => void;
  setScreen: (v: "create" | "join" | "rules" | "game" | "recover") => void;
  btn: (
    text: string,
    fn: () => void,
    secondary?: boolean,
    disabled?: boolean,
  ) => ReactNode;
}
export function Home({
  isOwner,
  active,
  setStep,
  setSettings,
  setScreen,
  btn,
}: Props) {
  function choose(mode: Settings["mode"]) {
    setSettings({ ...defaults, mode, lineup: recommended(8, mode) });
    setStep(0);
    setScreen("create");
  }
  return (
    <div className="home-layout">
      <section className="hero">
        <div className="hero-visual">
          <img
            src="/art/mafia-night-editorial.jpg"
            alt="Stylish guests keeping secrets in a warmly lit moonlit town"
            width="1536"
            height="1024"
            fetchPriority="high"
          />
          <div className="poster-label">
            <span>A NIGHT OF BEAUTIFUL DECEPTION</span>
            <Moon size={17} />
          </div>
        </div>
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" /> YOUR PEOPLE. YOUR PRIVATE GAME.
          </div>
          <h1>
            Good company.
            <br />
            <em>Great alibis.</em>
          </h1>
          <p>
            A familiar face. A secret role. An evening of second guesses. Bring
            your friends. Trust your instincts.
          </p>
          <div className="hero-actions">
            {btn("Host a game", () => {
              setStep(0);
              setScreen("create");
            })}
            {btn("Join a private game", () => setScreen("join"), isOwner)}
          </div>
          <div className="hero-facts">
            <span>
              <Users size={14} />
              8–16 friends
            </span>
            <span>
              <Shield size={14} />
              Invite only
            </span>
            <span>
              <Moon size={14} />
              In person or online
            </span>
          </div>
        </div>
      </section>
      <div className="home-side">
        <button
          className="return-strip"
          onClick={() => setScreen(active ? "game" : "recover")}
        >
          <span className="small-icon">
            <KeyRound size={18} />
          </span>
          <span>
            <strong>
              {active ? "Your table is waiting" : "Already have a seat?"}
            </strong>
            <small>
              {active
                ? `Return to room ${active}`
                : "Pick up exactly where you left off"}
            </small>
          </span>
          <ArrowRight size={18} />
        </button>
        <section className="mode-section">
          <div className="section-title">
            <div>
              <div className="eyebrow">THE PLAYBOOK</div>
              <h2>Choose your night.</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Explore the rules"
              onClick={() => setScreen("rules")}
            >
              <ArrowUpRight size={20} />
            </button>
          </div>
          <div className="mode-grid">
            <button className="mode-card plus" onClick={() => choose("plus")}>
              <RoleArt role="Godfather" />
              <span className="mode-copy">
                <span className="tag">THE SIGNATURE EXPERIENCE</span>
                <h3>Mafia Plus</h3>
                <p>
                  Hidden powers. Unexpected alliances. Every choice has a
                  consequence.
                </p>
                <span className="mode-meta">
                  15 ROLES <span>8–16 PLAYERS</span>
                </span>
              </span>
              <ArrowUpRight size={20} />
            </button>
            <button className="mode-card" onClick={() => choose("classic")}>
              <RoleArt role="Detective" />
              <span className="mode-copy">
                <span className="tag">THE ORIGINAL MIND GAME</span>
                <h3>Classic Mafia</h3>
                <p>
                  Five timeless roles. A battle of words, intuition, and a
                  convincing story.
                </p>
                <span className="mode-meta">
                  5 ROLES <span>8–16 PLAYERS</span>
                </span>
              </span>
              <ArrowUpRight size={20} />
            </button>
          </div>
        </section>
        <p className="home-note">
          A private game for good company.
          <br />
          {isOwner
            ? "Set the rules. Invite your people. Take your seat."
            : "Ask your host for an invitation link or room code."}
        </p>
      </div>
    </div>
  );
}

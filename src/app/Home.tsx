import type { ReactNode } from "react";
import { Users, Shield, Moon, KeyRound, ArrowRight } from "lucide-react";
import { defaults, recommended, type Settings } from "../../shared/model";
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
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="red-dot" /> EIGHT FRIENDS. A FEW SECRETS.
          </div>
          <h1>
            Everyone has
            <br />a story.
            <br />
            <em>Who do you trust?</em>
          </h1>
          <p>
            A town full of familiar faces. A Mafia hiding in plain sight. Gather
            your friends for a night of instinct, deception, and one more
            accusation.
          </p>
          <div className="hero-actions">
            {isOwner &&
              btn("Create a game", () => {
                setStep(0);
                setScreen("create");
              })}
            {btn("Join a game", () => setScreen("join"), true)}
          </div>
          <div className="hero-facts">
            <span>
              <Users size={16} /> 8–16 players
            </span>
            <span>
              <Shield size={16} /> Private rooms
            </span>
            <span>
              <Moon size={16} /> Play anywhere
            </span>
          </div>
        </div>
        <div className="hero-art">
          <div className="moon-disc" />
          <div className="skyline">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="art-card">
            <span className="eyebrow">TONIGHT’S FORECAST</span>
            <h3>
              Suspicion.
              <br />
              With a chance
              <br />
              of betrayal.
            </h3>
            <span className="art-line" />
            <p>
              Keep your friends close.
              <br />
              Keep your role closer.
            </p>
            <Moon size={30} />
          </div>
          <span className="art-caption">THE TOWN IS WAITING FOR YOU.</span>
        </div>
      </section>
      <section className="mode-section">
        <div className="section-title">
          <div>
            <div className="eyebrow">PICK YOUR NIGHT</div>
            <h2>Two ways to play.</h2>
          </div>
          <button className="text-button" onClick={() => setScreen("rules")}>
            Learn the rules <ArrowRight size={16} />
          </button>
        </div>
        <div className="mode-grid">
          <button
            disabled={!isOwner}
            className="mode-card plus"
            onClick={() => {
              setSettings({ ...defaults, lineup: recommended(8) });
              setStep(0);
              setScreen("create");
            }}
          >
            <span className="tag">THE FULL EXPERIENCE</span>
            <Shield size={29} />
            <h3>
              Mafia Plus <ArrowUp />
            </h3>
            <p>
              Secret powers. Unexpected alliances. Fifteen roles that change
              everything.
            </p>
            <span className="mode-meta">
              15 ROLES <span>8–16 PLAYERS</span>
            </span>
          </button>
          <button
            disabled={!isOwner}
            className="mode-card"
            onClick={() => {
              setSettings({
                ...defaults,
                mode: "classic",
                lineup: recommended(8, "classic"),
              });
              setStep(0);
              setScreen("create");
            }}
          >
            <span className="tag">THE ORIGINAL MIND GAME</span>
            <Moon size={29} />
            <h3>
              Classic Mafia <ArrowUp />
            </h3>
            <p>
              Five familiar roles. Pure deduction. A battle of words, instincts,
              and trust.
            </p>
            <span className="mode-meta">
              5 ROLES <span>8–16 PLAYERS</span>
            </span>
          </button>
        </div>
      </section>
      {!isOwner && (
        <p className="muted">
          Private games, hosted by the owner. Join with your invitation link or
          room code.
        </p>
      )}
      <div className="return-strip">
        <KeyRound size={20} />
        <div>
          <strong>Already have a seat at the table?</strong>
          <p>
            A refresh doesn’t end your night. Pick up right where you left off.
          </p>
        </div>
        {btn(
          "Rejoin game",
          () => (active ? setScreen("game") : setScreen("recover")),
          true,
        )}
      </div>
    </>
  );
}
function ArrowUp() {
  return <ArrowRight size={22} className="diagonal" />;
}

import type { ReactNode } from "react";
import { ArrowRight, Hash, UserRound, KeyRound } from "lucide-react";
import "./create.css";

export function JoinGame({
  name,
  code,
  setName,
  setCode,
  setScreen,
  run,
  btn,
}: {
  name: string;
  code: string;
  setName: (name: string) => void;
  setCode: (code: string) => void;
  setScreen: (screen: "recover") => void;
  run: (op: string, extra?: Record<string, unknown>) => Promise<any>;
  btn: (
    text: string,
    fn: () => void,
    secondary?: boolean,
    disabled?: boolean,
  ) => ReactNode;
}) {
  return (
    <div className="join-noir">
      <div className="join-portrait" aria-hidden="true" />
      <div className="noir-heading-rule" aria-hidden="true">
        ✦
      </div>
      <h1>Join Game</h1>
      <p className="join-subtitle">
        An invitation. A secret identity. Your seat at the table.
      </p>
      <section className="card join-panel">
        <label>
          <span className="form-section-label">
            <UserRound size={18} /> Your display name
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="What should we call you?"
          />
        </label>
        <label>
          <span className="form-section-label">
            <Hash size={19} /> Room code
          </span>
          <input
            className="code-input"
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z2-9]/g, "")
                  .slice(0, 6),
              )
            }
            placeholder="ABC234"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <p className="join-code-note">
          Enter the six-character code from your host, or use their invitation
          link.
        </p>
        <div className="join-submit">
          {btn(
            "Join Game",
            () => {
              localStorage.setItem("mn.name", name.trim());
              void run("join", { name });
            },
            false,
            code.length !== 6 || !name.trim(),
          )}
        </div>
        <div className="join-separator">
          <span>Already have a seat?</span>
        </div>
        <button className="join-recovery" onClick={() => setScreen("recover")}>
          <KeyRound size={18} /> Reclaim your existing seat{" "}
          <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}

import type { ReactNode } from "react";
import {
  Users,
  Link,
  BookOpen,
  Settings as SettingsIcon,
  KeyRound,
} from "lucide-react";
import type { Settings } from "../../shared/model";
import "./menu.css";
interface Props {
  isOwner: boolean;
  active: string;
  setStep: (v: number) => void;
  setSettings: (v: Settings) => void;
  setScreen: (
    v: "create" | "join" | "rules" | "game" | "recover" | "profile" | "owner",
  ) => void;
  btn: (
    text: string,
    fn: () => void,
    secondary?: boolean,
    disabled?: boolean,
  ) => ReactNode;
}
export function Home({ isOwner, active, setStep, setScreen }: Props) {
  return (
    <div className="noir-menu">
      <div className="noir-menu-star" aria-hidden="true">
        ✦
      </div>
      <div className="noir-menu-title">
        <h1>
          <span>MAFIA</span>
          <span>NIGHT</span>
        </h1>
        <p>THE SOCIAL DEDUCTION GAME</p>
      </div>
      <p className="noir-menu-motto">
        <span>Trust no one.</span>
        <span>Question everyone.</span>
      </p>
      <nav className="noir-menu-actions" aria-label="Main menu">
        <button
          className="noir-menu-action noir-menu-create"
          onClick={() => {
            setStep(0);
            setScreen("create");
          }}
        >
          <span className="noir-menu-icon">
            <Users aria-hidden="true" />
          </span>
          <span>Create Game</span>
        </button>
        <button className="noir-menu-action" onClick={() => setScreen("join")}>
          <span className="noir-menu-icon">
            <Link aria-hidden="true" />
          </span>
          <span>Join Game</span>
        </button>
        <button className="noir-menu-action" onClick={() => setScreen("rules")}>
          <span className="noir-menu-icon">
            <BookOpen aria-hidden="true" />
          </span>
          <span>How to Play</span>
        </button>
      </nav>
      <button
        className="noir-menu-settings"
        onClick={() => setScreen("profile")}
      >
        <SettingsIcon aria-hidden="true" />
        <span>Settings</span>
      </button>
      <div className="noir-menu-utilities">
        <button onClick={() => setScreen(active ? "game" : "recover")}>
          <KeyRound size={14} aria-hidden="true" />
          {active ? `Return to room ${active}` : "Recover your seat"}
        </button>
        <span aria-hidden="true">·</span>
        <button onClick={() => setScreen("owner")}>
          {isOwner ? "Owner account" : "Owner sign-in"}
        </button>
      </div>
      <span className="noir-menu-player-count">8–16 friends · Invite only</span>
    </div>
  );
}

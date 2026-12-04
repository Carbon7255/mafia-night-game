import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  Moon,
  Sun,
  ArrowLeft,
  ArrowRight,
  Users,
  Shield,
  Menu,
  X,
  Check,
  Copy,
  Skull,
  Radio,
  Settings2,
  KeyRound,
  BookOpen,
  Crown,
  LogOut,
  UserRound,
  House,
} from "lucide-react";
import {
  auth,
  db,
  command,
  initializeIdentity,
  clockOffset,
  signInOwner,
  signOutOwner,
} from "./firebase";
import {
  defaults,
  recommended,
  descriptions,
  team,
  validateSettings,
  modeRoles,
  legacyDescriptions,
  type Settings,
  type Role,
} from "../../shared/model";
import type { Room, Private, Panel } from "./types";
import { GameContent } from "./GameContent";
import { WhisperBoard } from "./NightSignal";
import { Home } from "./Home";
import { CreateSetup } from "./CreateSetup";
import { VoteResults } from "./VoteResults";
import { MorningBriefing } from "./MorningBriefing";
import { PlayerList } from "./PlayerList";
import { Guide, RoleReference } from "./Guide";
import { GameInfo } from "./GameInfo";
import { Dialog } from "./Dialog";
import { OwnerDashboard } from "./OwnerDashboard";
import { RoleArt } from "./RoleArt";
type Screen =
  | "home"
  | "create"
  | "join"
  | "recover"
  | "profile"
  | "rules"
  | "game"
  | "owner";
const label = (r: Role, mode: string) =>
  r === "Town"
    ? mode === "classic"
      ? "Civilian"
      : "Ordinary Town"
    : r === "Mafia"
      ? mode === "classic"
        ? "Regular Mafia"
        : "Mafia"
      : r;
const phaseNames: Record<string, string> = {
  lobby: "At the table",
  reveal: "Your secret role",
  night: "Night actions",
  morning: "Morning report",
  discussion: "Day discussion",
  voting: "Cast your vote",
  results: "The verdict",
  over: "Game over",
};
const phaseHints: Record<string, string> = {
  lobby: "Your people. Your private table.",
  reveal: "Your identity stays between us.",
  night: "Make your move before the town wakes.",
  morning: "A new day. A different story.",
  discussion: "Compare stories. Follow your instincts.",
  voting: "Every choice matters. Every living player votes.",
  results: "The town has spoken.",
  over: "One story ends. Another night awaits.",
};
export default function App() {
  const restored = useRef("");
  const latestPhase = useRef("");
  const [uid, setUid] = useState(""),
    [isOwner, setIsOwner] = useState(false),
    [ownerPassword, setOwnerPassword] = useState(""),
    [screen, setScreen] = useState<Screen>("home"),
    [panel, setPanel] = useState<Panel>(null),
    [room, setRoom] = useState<Room | null>(null),
    [priv, setPriv] = useState<Private | null>(null),
    [active, setActive] = useState(""),
    [name, setName] = useState(localStorage.getItem("mn.name") || ""),
    [code, setCode] = useState(
      () =>
        new URLSearchParams(location.search)
          .get("room")
          ?.toUpperCase()
          .replace(/[^A-Z2-9]/g, "")
          .slice(0, 6) || "",
    ),
    [credential, setCredential] = useState(""),
    [recovery, setRecovery] = useState(""),
    [request, setRequest] = useState(""),
    [settings, setSettings] = useState<Settings>({
      ...defaults,
      lineup: recommended(8),
    }),
    [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [online, setOnline] = useState(navigator.onLine),
    [connected, setConnected] = useState(false),
    [now, setNow] = useState(Date.now()),
    [target, setTarget] = useState(""),
    [toggle, setToggle] = useState(false),
    [showRole, setShowRole] = useState(false),
    [showAllRoles, setShowAllRoles] = useState(false),
    [endGameOpen, setEndGameOpen] = useState(false),
    [needsProfile, setNeedsProfile] = useState(
      !localStorage.getItem("mn.name"),
    );
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen, screen === "game" ? room?.version : undefined]);
  useEffect(() => setEndGameOpen(false), [active]);
  latestPhase.current = room?.phase || "";
  useEffect(() => {
    if (new URLSearchParams(location.search).has("room")) setScreen("join");
    if (new URLSearchParams(location.search).has("owner")) setScreen("owner");
  }, []);
  useEffect(() => {
    setIsOwner(false);
    setRoom(null);
    setPriv(null);
    setActive("");
    restored.current = "";
    if (!uid) return;
    let current = true;
    command({ op: "session" })
      .then((r) => {
        if (current && auth.currentUser?.uid === uid)
          setIsOwner(r.isOwner === true);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [uid]);
  useEffect(() => {
    const stopAuth = onAuthStateChanged(auth, (user) =>
      setUid(user?.uid || ""),
    );
    initializeIdentity()
      .then((u) => setUid(u.uid))
      .catch((e) => setError(e.message));
    const timer = setInterval(() => setNow(Date.now() + clockOffset), 500);
    const on = () => setOnline(true),
      off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      stopAuth();
      clearInterval(timer);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db, "usersV2", uid),
      (snap) => {
        const c = snap.data()?.active || "";
        if (snap.data()?.notice) setError(snap.data()!.notice);
        setActive(c);
        if (c && restored.current !== c) {
          setCode(c);
          setScreen("game");
          restored.current = c;
        } else if (!c) {
          setRoom(null);
          setPriv(null);
          if (restored.current) setScreen("home");
          restored.current = "";
        }
      },
      (e) => setError(e.message),
    );
  }, [uid]);
  useEffect(() => {
    if (!active || !uid) return;
    const a = onSnapshot(
      doc(db, "roomsV2", active),
      { includeMetadataChanges: true },
      (snap) => {
        if (!snap.exists()) {
          setRoom(null);
          setPriv(null);
          setActive("");
          setScreen("home");
          setError("This game is no longer available.");
        }
        if (snap.exists()) {
          setRoom(snap.data() as Room);
          setConnected(!snap.metadata.fromCache);
        }
      },
      (e) => {
        setError(e.message);
        setConnected(false);
      },
    );
    const b = onSnapshot(
      doc(db, "roomsV2", active, "private", uid),
      (snap) => {
        setPriv(snap.exists() ? (snap.data() as Private) : null);
      },
      (e) => setError(e.message),
    );
    const beat = () =>
      command({ op: "heartbeat", code: active })
        .then(() => setConnected(true))
        .catch(() => setConnected(false));
    void beat();
    const t = setInterval(() => {
      if (!["lobby", "over"].includes(latestPhase.current)) void beat();
    }, 12000);
    return () => {
      a();
      b();
      clearInterval(t);
    };
  }, [active, uid]);
  useEffect(() => {
    if (!active || !room || ["lobby", "voting", "over"].includes(room.phase))
      return;
    const due = Math.min(
      room.deadline ?? Infinity,
      room.finalDeadline ?? Infinity,
    );
    if (!Number.isFinite(due)) return;
    const timer = setTimeout(
      () => {
        void command({ op: "heartbeat", code: active }).catch(() =>
          setConnected(false),
        );
      },
      Math.max(100, due - Date.now() - clockOffset + 100),
    );
    return () => clearTimeout(timer);
  }, [active, room?.version, room?.deadline, room?.finalDeadline, clockOffset]);
  useEffect(() => {
    setTarget("");
    setToggle(false);
    setShowRole(false);
    setPanel(null);
  }, [room?.version]);
  useEffect(() => {
    const a = room?.phase === "voting" ? priv?.vote : priv?.action;
    if (a) {
      setTarget(a.target || "");
      setToggle(a.active);
    }
  }, [
    priv?.action?.target,
    priv?.action?.active,
    priv?.vote?.target,
    room?.phase,
  ]);
  const me = room?.players.find((p) => p.id === priv?.id),
    host = !!me && room?.host === me.id;
  useEffect(() => setShowAllRoles(false), [active, uid, me?.alive]);
  const seconds = Math.max(
    0,
    Math.ceil(((room?.finalDeadline ?? room?.deadline ?? now) - now) / 1000),
  );
  async function run(op: string, extra: Record<string, unknown> = {}) {
    setError("");
    setBusy(true);
    try {
      const r = await command({
        op,
        code: active || code,
        version: room?.version,
        ...extra,
      });
      if (r.recovery) {
        setRecovery(r.recovery);
        sessionStorage.setItem(`mn.recovery.${r.code}`, r.recovery);
      }
      if (
        ["endGame", "leaveLobby", "leaveFinished", "closeLobby"].includes(op)
      ) {
        restored.current = "";
        setActive("");
        setRoom(null);
        setPriv(null);
        setPanel(null);
        if (op === "closeLobby") setStep(0);
        setScreen(op === "closeLobby" ? "create" : "home");
      }
      if (r.recoveryRequest) setRequest(r.recoveryRequest);
      if (r.code && ["create", "join", "recover"].includes(op)) {
        setCode(r.code);
        setActive(r.code);
        setScreen("game");
      }
      return r;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  async function saveName() {
    if (!name.trim()) {
      setError("Enter your display name.");
      return;
    }
    if (active && !(await run("rename", { name }))) return;
    localStorage.setItem("mn.name", name.trim());
    setNeedsProfile(false);
    if (!active) {
      setError("");
      setScreen("home");
    }
  }
  async function restartLobby() {
    return !!(await run("closeLobby"));
  }
  function back() {
    setError("");
    if (screen === "create" && step > 0) setStep(step - 1);
    else setScreen("home");
  }
  const btn = (
    text: string,
    fn: () => void,
    secondary = false,
    disabled = false,
  ) => (
    <button
      className={secondary ? "secondary" : ""}
      disabled={busy || disabled}
      onClick={fn}
    >
      {text}
    </button>
  );
  const names = (ids: string[]) =>
    ids
      .map((id) => room?.players.find((p) => p.id === id)?.name || id)
      .join(", ");
  function roleContent() {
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
        <button
          className="secondary full-width"
          onClick={() => setPanel("rules")}
        >
          Open the complete game guide
        </button>
      </>
    );
  }
  function rulesContent() {
    const inGame = screen === "game" && !!room;
    return (
      <Guide
        mode={inGame ? room.settings.mode : settings.mode}
        version={inGame ? (room.rulesVersion ?? 1) : 8}
        analystAtNight={inGame ? room.analystAtNight : true}
        locked={inGame}
        online={inGame && room.settings.playingStyle === "online"}
      />
    );
  }
  const playerList = (selectable = false, ids?: string[]) => (
    <PlayerList
      room={room}
      priv={priv}
      revealRoles={showAllRoles}
      me={me}
      target={target}
      busy={busy}
      toggle={toggle}
      selectable={selectable}
      ids={ids}
      setTarget={setTarget}
      run={run}
    />
  );

  return (
    <div
      className="app"
      data-screen={screen}
      data-phase={screen === "game" ? room?.phase : "home"}
    >
      <header>
        <button
          className="brand"
          onClick={() => {
            if (screen !== "game") setScreen("home");
          }}
        >
          <span className="brand-mark">
            <Moon size={21} />
          </span>
          MAFIA <b>NIGHT</b>
          <span className="edition">THE SOCIAL DEDUCTION GAME</span>
        </button>
        <div className="header-right">
          <span
            className={`connection ${online && (!active || connected) ? "" : "offline"}`}
          >
            <span className="status-dot" />
            {!online
              ? "Offline"
              : active && !connected
                ? "Reconnecting"
                : "Live"}
          </span>
          {screen === "game" ? (
            <button
              aria-label="Open game menu"
              className="icon-button"
              onClick={() => setPanel("menu")}
            >
              <Menu />
            </button>
          ) : (
            <button
              aria-label={
                name ? `Open profile for ${name}` : "Open your profile"
              }
              className="profile-button"
              onClick={() => setScreen("profile")}
            >
              <UserRound size={16} />
              {name || "Your profile"}
            </button>
          )}
        </div>
      </header>
      <main className={screen === "game" ? "shell screen-game" : "shell"}>
        {error && (
          <div className="error" role="alert">
            {error}
            <button aria-label="Dismiss error" onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {!online && (
          <div className="notice">
            You’re offline. Your seat is saved. Reconnecting will restore the
            current phase.
          </div>
        )}
        {screen === "home" ? (
          <Home
            {...{ isOwner, active, setStep, setSettings, setScreen, btn }}
          />
        ) : screen === "game" ? (
          <>
            <div className="game-heading">
              <div>
                <div className="eyebrow">
                  <span className="mode-pill">
                    {room?.settings.mode === "classic"
                      ? "Classic Mafia"
                      : "Mafia Plus"}
                  </span>
                  <span className="room-tag">ROOM {active}</span>
                </div>
                <h1>{phaseNames[room?.phase || "lobby"]}</h1>
                <p className="phase-caption">
                  {phaseHints[room?.phase || "lobby"]}
                </p>
              </div>
              {room?.deadline && room.phase !== "over" && (
                <div className={`timer ${seconds <= 5 ? "urgent" : ""}`}>
                  <span>
                    {room.finalDeadline
                      ? "FINAL COUNTDOWN"
                      : room.phase === "voting" && seconds === 0
                        ? "WAITING FOR VOTES"
                        : "PHASE REMAINING"}
                  </span>
                  <strong>
                    {Math.floor(seconds / 60)
                      .toString()
                      .padStart(2, "0")}
                    :{(seconds % 60).toString().padStart(2, "0")}
                  </strong>
                </div>
              )}
            </div>
            {room &&
              me &&
              !me.alive &&
              room.phase !== "over" &&
              !!priv?.spectatorRoles?.length && (
                <section className="card spectator-panel">
                  <label className="checkline">
                    <input
                      type="checkbox"
                      checked={showAllRoles}
                      onChange={(e) => setShowAllRoles(e.target.checked)}
                    />{" "}
                    Reveal all roles
                  </label>
                  <p className="muted">
                    Eliminated players only. Keep this information private from
                    living players and stay muted.
                  </p>
                </section>
              )}
            {room &&
              ["results", "over", ...(room.round ? ["voting"] : [])].includes(
                room.phase,
              ) &&
              !!room.voteResults?.some((r) => r.day === room.day) && (
                <section className="card">
                  <VoteResults
                    room={room}
                    rounds={room.voteResults.filter((r) => r.day === room.day)}
                  />
                </section>
              )}
            {host && room && room.phase !== "over" && (
              <div className="game-tools">
                <button
                  className="text-button end-game-button"
                  disabled={busy}
                  onClick={() => setEndGameOpen(true)}
                >
                  <LogOut size={15} /> End game
                </button>
              </div>
            )}
            {room && priv && <MorningBriefing room={room} priv={priv} />}
            {priv?.heir &&
              priv.inheritedRole &&
              room &&
              !["lobby", "over"].includes(room.phase) && (
                <section className="card personal-effect">
                  <span className="eyebrow">
                    <KeyRound size={12} /> ONLY YOU · INHERITANCE
                  </span>
                  <h3>You inherited {label(priv.inheritedRole, "plus")}.</h3>
                  <p>
                    {names([priv.inheritedFrom!])} was the first Town teammate
                    killed. You receive their remaining powers, not their
                    private reports. You still appear Mafia to Detective.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setPanel("role")}
                  >
                    Read your inherited ability <ArrowRight size={14} />
                  </button>
                </section>
              )}
            <WhisperBoard room={room} />
            <GameContent
              {...{
                busy,
                setError,
                setScreen,
                room,
                priv,
                me,
                host,
                seconds,
                now,
                target,
                toggle,
                showRole,
                setPanel,
                setShowRole,
                setTarget,
                setToggle,
                run,
                btn,
                playerList,
                roleContent,
                names,
                restartLobby,
              }}
            />
            {priv && room?.phase !== "lobby" && (
              <details className="card private-reports">
                <summary>Your report history ({priv.reports.length})</summary>
                {priv.reports.length ? (
                  priv.reports.map((r, i) => (
                    <p key={i}>
                      <strong>Night {r.night}</strong> · {r.text}
                    </p>
                  ))
                ) : (
                  <p>No private reports yet.</p>
                )}
              </details>
            )}
            {!!priv?.voteIntel?.length && (
              <details className="card private-reports">
                <summary>My private Vote Intelligence</summary>
                {priv.voteIntel.map((round, i) => (
                  <section key={i}>
                    <h3>
                      Day {round.day} ·{" "}
                      {round.round ? "runoff" : "initial vote"}
                    </h3>
                    {round.votes.map((v) => (
                      <p key={v.voter}>
                        {names([v.voter])} → {names([v.target])}
                      </p>
                    ))}
                  </section>
                ))}
              </details>
            )}
          </>
        ) : (
          <div className="setup">
            <button className="text-button back" onClick={back}>
              <ArrowLeft size={16} /> Back
            </button>
            {screen === "owner" ? (
              <section className="card owner-access">
                <span className="eyebrow">YOUR PRIVATE TABLE</span>
                <h1>{isOwner ? "Owner Dashboard" : "Owner access."}</h1>
                <p>
                  {isOwner
                    ? "Your rooms, all in one place."
                    : "Enter your password to manage your rooms."}
                </p>
                {isOwner ? (
                  <>
                    <OwnerDashboard
                      onLogout={async () => {
                        await signOutOwner();
                        setIsOwner(false);
                        setScreen("home");
                      }}
                    />
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setBusy(true);
                      setError("");
                      void signInOwner(ownerPassword)
                        .then(async () => {
                          const session = await command({ op: "session" });
                          if (!session.isOwner)
                            throw Error(
                              "This account is not the designated owner.",
                            );
                          setIsOwner(true);
                          setScreen("owner");
                        })
                        .catch((e) => setError(e.message))
                        .finally(() => {
                          setOwnerPassword("");
                          setBusy(false);
                        });
                    }}
                  >
                    <label>
                      Password
                      <input
                        type="password"
                        autoComplete="current-password"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        required
                      />
                    </label>
                    <button type="submit" disabled={busy}>
                      Sign in securely
                    </button>
                  </form>
                )}
              </section>
            ) : screen === "create" ? (
              <CreateSetup
                {...{
                  step,
                  name,
                  settings,
                  setName,
                  setSettings,
                  setStep,
                  run,
                  btn,
                }}
              />
            ) : screen === "join" ? (
              <>
                <div className="eyebrow">YOUR INVITATION TO THE NIGHT</div>
                <h1>Take your seat.</h1>
                <section className="card">
                  <label>
                    Your display name
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={24}
                    />
                  </label>
                  <label>
                    Room code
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
                    />
                  </label>
                  {btn(
                    "Join private room",
                    () => {
                      localStorage.setItem("mn.name", name.trim());
                      void run("join", { name });
                    },
                    false,
                    code.length !== 6 || !name.trim(),
                  )}
                  <button
                    className="text-button"
                    onClick={() => setScreen("recover")}
                  >
                    Reclaim an existing seat <ArrowRight size={15} />
                  </button>
                </section>
              </>
            ) : screen === "recover" ? (
              <>
                <div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div>
                <h1>Your seat is saved.</h1>
                <section className="card">
                  {active &&
                    btn("Return to my active room", () => setScreen("game"))}
                  <label>
                    Room code
                    <input
                      className="code-input"
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.toUpperCase().slice(0, 6))
                      }
                    />
                  </label>
                  <label>
                    Private recovery credential
                    <input
                      value={credential}
                      onChange={(e) => setCredential(e.target.value)}
                      autoComplete="off"
                      type="password"
                      placeholder="Paste your private credential"
                    />
                  </label>
                  {btn(
                    "Recover my original seat",
                    () => void run("recover", { credential }),
                    false,
                    code.length !== 6 || !credential,
                  )}
                  <div className="divider" />
                  <h3>Lost your credential?</h3>
                  <p>
                    Request host assistance. Tell your host the request ID in
                    person or over a trusted call. The host must explicitly
                    match it to your original seat.
                  </p>
                  {btn(
                    "Request host assistance",
                    () =>
                      void run("recoveryRequest", {
                        label: name || "New device",
                      }),
                    true,
                    code.length !== 6,
                  )}
                  {request && (
                    <p className="private">
                      Your request ID (valid 5 minutes):{" "}
                      <strong>{request}</strong>. Wait for host approval; this
                      page will restore your seat automatically.
                    </p>
                  )}
                </section>
              </>
            ) : screen === "profile" ? (
              <>
                <div className="eyebrow">ONE IDENTITY. EVERY NIGHT.</div>
                <h1>My profile.</h1>
                <section className="card">
                  <label>
                    Display name
                    <input
                      maxLength={24}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  {btn("Save display name", saveName)}
                  <p className="muted">
                    Your name can change. Your seat, role, and history stay with
                    you. Tabs in this browser share one authenticated identity.
                  </p>
                  {active &&
                    btn("Return to game", () => setScreen("game"), true)}
                </section>
              </>
            ) : (
              <>
                <div className="eyebrow">KNOW THE GAME</div>
                <h1 className="sr-only">Roles & rules</h1>
                <section className="card">{rulesContent()}</section>
              </>
            )}
          </div>
        )}
        <footer>
          <span>MAFIA NIGHT</span>
          <span>Good company. Questionable alibis.</span>
          {screen !== "game" && (
            <button onClick={() => setScreen("owner")}>
              {isOwner ? "Owner account" : "Owner sign-in"}
            </button>
          )}
          <button
            onClick={() =>
              screen === "game" ? setPanel("rules") : setScreen("rules")
            }
          >
            How to play
          </button>
        </footer>
      </main>
      <nav
        className="bottom-nav"
        aria-label={screen === "game" ? "Game navigation" : "Main navigation"}
      >
        {screen === "game" ? (
          <>
            <button
              aria-pressed={panel === "role"}
              onClick={() => setPanel("role")}
            >
              <Shield />
              <span>My role</span>
            </button>
            <button
              aria-pressed={panel === "info"}
              onClick={() => setPanel("info")}
            >
              <Users />
              <span>The table</span>
            </button>
            <button
              aria-pressed={panel === "rules"}
              onClick={() => setPanel("rules")}
            >
              <BookOpen />
              <span>Guide</span>
            </button>
            <button
              aria-pressed={panel === "menu"}
              onClick={() => setPanel("menu")}
            >
              <Menu />
              <span>More</span>
            </button>
          </>
        ) : (
          <>
            <button
              aria-current={screen === "home" ? "page" : undefined}
              onClick={() => setScreen("home")}
            >
              <House />
              <span>Home</span>
            </button>
            <button
              aria-current={screen === "rules" ? "page" : undefined}
              onClick={() => setScreen("rules")}
            >
              <BookOpen />
              <span>Playbook</span>
            </button>
            <button
              aria-current={screen === "profile" ? "page" : undefined}
              onClick={() => setScreen("profile")}
            >
              <UserRound />
              <span>Profile</span>
            </button>
          </>
        )}
      </nav>

      {endGameOpen && room && host && room.phase !== "over" && (
        <Dialog
          label="End this game?"
          onClose={() => !busy && setEndGameOpen(false)}
        >
          <LogOut className="dialog-symbol" size={28} />
          <span className="eyebrow">CLOSE THE TABLE</span>
          <h2>End this game?</h2>
          <p>
            This closes Room <strong>{room.code}</strong> for everyone. The game
            cannot continue. Its record will remain in Closed Games.
          </p>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            {btn("Keep playing", () => setEndGameOpen(false), true)}
            {btn("End game", () => {
              void run("endGame").then((result) => {
                if (result) setEndGameOpen(false);
              });
            })}
          </div>
        </Dialog>
      )}
      {needsProfile && !recovery && screen !== "owner" && (
        <Dialog label="Welcome to Mafia Night">
          <div className="eyebrow">WELCOME TO THE TABLE</div>
          <h2 id="welcome-heading">What should we call you?</h2>
          <p>
            Your browser remembers your identity. You can edit your name
            anytime.
          </p>
          <label>
            Display name
            <input
              value={name}
              maxLength={24}
              autoFocus
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {btn("Save my profile", () => void saveName(), false, !name.trim())}
          <button className="text-button" onClick={() => setScreen("owner")}>
            Owner Access
          </button>
        </Dialog>
      )}
      {recovery && (
        <Dialog label="Save your recovery credential">
          <KeyRound />
          <h2>Save your way back.</h2>
          <p>
            This credential restores your seat from another device. Keep it
            private. The server stores only its hash.
          </p>
          <code className="credential">{recovery}</code>
          <div className="actions">
            {btn(
              "Copy credential",
              () =>
                void navigator.clipboard
                  .writeText(recovery)
                  .catch(() =>
                    setError("Select and copy the credential manually."),
                  ),
              true,
            )}
            {btn("I’ve saved it", () => setRecovery(""))}
          </div>
        </Dialog>
      )}
      {panel && (
        <Dialog
          key={panel}
          label={
            panel === "role"
              ? "My private role"
              : panel === "info"
                ? "Game information"
                : panel === "rules"
                  ? "Game guide"
                  : "Game menu"
          }
          onClose={() => setPanel(null)}
        >
          <div className="modal-heading">
            <button
              className="text-button"
              onClick={() =>
                panel === "menu" ? setPanel(null) : setPanel("menu")
              }
            >
              <ArrowLeft size={16} /> Back to{" "}
              {panel === "menu" ? "game" : "menu"}
            </button>
            <button
              className="icon-button"
              aria-label="Close menu"
              onClick={() => setPanel(null)}
            >
              <X />
            </button>
          </div>
          {panel === "menu" ? (
            <>
              <h2>At your table.</h2>
              {(
                [
                  ["role", "My Role", Shield],
                  ["info", "Game Info", Users],
                  ["rules", "Roles & Rules", BookOpen],
                  ["profile", "My Profile", UserRound],
                  ["recovery", "Seat Recovery", KeyRound],
                ] as const
              ).map(([p, t, Icon]) => (
                <button
                  className="menu-item"
                  key={p}
                  onClick={() => setPanel(p)}
                >
                  <Icon size={18} />
                  {t}
                  <ArrowRight size={16} />
                </button>
              ))}
              <button
                className="menu-item"
                onClick={() => {
                  setPanel(null);
                  setScreen("home");
                }}
              >
                <LogOut size={18} />
                Leave Game Screen <ArrowRight size={16} />
              </button>
              <p className="muted">
                Leaving the screen keeps your seat and all saved actions.
              </p>
            </>
          ) : panel === "role" ? (
            roleContent()
          ) : panel === "rules" ? (
            rulesContent()
          ) : panel === "profile" ? (
            <>
              <h2>My profile</h2>
              <label>
                Display name
                <input
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              {btn("Save name", saveName)}
            </>
          ) : panel === "info" ? (
            <GameInfo
              room={room}
              players={playerList()}
              openGuide={() => setPanel("rules")}
            />
          ) : (
            <>
              <h2>Seat recovery</h2>
              <p>
                Generate a new credential to replace the previous one. The
                previous credential stops working immediately.
              </p>
              {btn(
                "Generate new private credential",
                () => void run("rotateRecovery"),
                true,
              )}
              {host && (
                <>
                  <div className="divider" />
                  <h3>Host-assisted transfers</h3>
                  <p>
                    Verify the request ID with the player over a trusted
                    channel. Select their original seat only after verifying
                    their identity. Approval immediately revokes the old device.
                  </p>
                  {Object.entries(priv?.recoveryRequests || {}).map(
                    ([id, r]) => (
                      <div className="danger-box" key={id}>
                        <p>
                          {r.label} · <strong>{id}</strong>
                        </p>
                        <select
                          defaultValue=""
                          onChange={(e) => setTarget(e.target.value)}
                        >
                          <option value="">Choose original seat</option>
                          {room?.players.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        {btn(
                          "Approve transfer to selected seat",
                          () =>
                            void run("approveRecovery", {
                              recoveryRequest: id,
                              seat: target,
                            }),
                          true,
                          !target,
                        )}
                      </div>
                    ),
                  )}
                </>
              )}
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}

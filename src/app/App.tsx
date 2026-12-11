import { useEffect, useRef, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  Moon,
  IdCard,
  Ellipsis,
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
import { RoleCard } from "./RoleCard";
import { TablePlayers } from "./PhasePanels";
import { GameHeading } from "./GameHeading";
import { WhisperBoard } from "./NightSignal";
import { Home } from "./Home";
import { CreateSetup } from "./CreateSetup";
import { JoinGame } from "./JoinGame";
import { VoteResults } from "./VoteResults";
import { MorningBriefing } from "./MorningBriefing";
import { PlayerList } from "./PlayerList";
import { Guide } from "./Guide";
import { GameInfo } from "./GameInfo";
import { Dialog } from "./Dialog";
import "./settings.css";
import { OwnerDashboard } from "./OwnerDashboard";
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
    return (
      <RoleCard room={room} priv={priv} onOpenGuide={() => setPanel("rules")} />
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
              <Settings2 />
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
            <GameHeading room={room} code={active} seconds={seconds} />
            <GameContent
              {...{
                busy,
                owner: isOwner,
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
                revealRoles: showAllRoles,
                setRevealRoles: setShowAllRoles,
              }}
            />
          </>
        ) : (
          <div className="setup">
            <button
              className="text-button back"
              aria-label="Back"
              onClick={back}
            >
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
              <JoinGame
                {...{ name, code, setName, setCode, setScreen, run, btn }}
              />
            ) : screen === "recover" ? (
              <>
                <div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div>
                <h1>Recover your seat</h1>
                <section className="card recovery-card">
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
                    Ask your host to verify your request ID privately and
                    restore your original seat.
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
                      Request ID: <strong>{request}</strong>
                      <br />
                      Valid for 5 minutes. Your seat restores after host
                      approval.
                    </p>
                  )}
                </section>
              </>
            ) : screen === "profile" ? (
              <>
                <div className="eyebrow">ONE IDENTITY. EVERY NIGHT.</div>
                <h1>Settings</h1>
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
      {screen === "game" && (
        <nav className="bottom-nav" aria-label="Game navigation">
          <button
            aria-pressed={panel === "role"}
            onClick={() => setPanel("role")}
          >
            <IdCard />
            <span>My role</span>
          </button>
          <button
            aria-pressed={panel === "players"}
            onClick={() => setPanel("players")}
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
            <Ellipsis />
            <span>More</span>
          </button>
        </nav>
      )}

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
          className={`noir-settings ${panel === "role" ? "noir-role-dialog" : ""}`}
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
              <span className="eyebrow">YOUR PRIVATE TABLE</span>
              <h2>Game settings</h2>
              {(
                [
                  ["role", "My Role", IdCard],
                  ["players", "Players", Users],
                  ["info", "Game Info", Settings2],
                  ["reports", "My Reports", KeyRound],
                  ...(priv?.voteIntel?.length
                    ? [
                        [
                          "vote-record",
                          "My Vote Intelligence",
                          BookOpen,
                        ] as const,
                      ]
                    : []),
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
              {host && room && room.phase !== "over" && (
                <button
                  className="menu-item end-game-button"
                  onClick={() => {
                    setPanel(null);
                    setEndGameOpen(true);
                  }}
                >
                  <LogOut size={18} />
                  End game
                  <ArrowRight size={16} />
                </button>
              )}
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
          ) : panel === "players" ? (
            room && (
              <TablePlayers
                room={room}
                priv={priv}
                revealRoles={showAllRoles}
              />
            )
          ) : panel === "reports" ? (
            <section className="report-history-panel">
              <span className="eyebrow">ONLY YOU</span>
              <h2>Your reports</h2>
              <div className="name-scroll">
                {priv?.reports.length ? (
                  priv.reports
                    .slice()
                    .reverse()
                    .map((r, i) => (
                      <p key={i}>
                        <strong>Night {r.night}</strong> · {r.text}
                      </p>
                    ))
                ) : (
                  <p>No private reports yet.</p>
                )}
              </div>
            </section>
          ) : panel === "vote-record" ? (
            <section className="report-history-panel">
              <span className="eyebrow">ONLY YOU</span>
              <h2>Vote intelligence</h2>
              <div className="name-scroll">
                {priv?.voteIntel?.map((r, i) => (
                  <section key={i}>
                    <h3>
                      Day {r.day} · {r.round ? "Runoff" : "First vote"}
                    </h3>
                    {r.votes.map((v) => (
                      <p key={v.voter}>
                        {names([v.voter])} → {names([v.target])}
                      </p>
                    ))}
                  </section>
                ))}
              </div>
            </section>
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

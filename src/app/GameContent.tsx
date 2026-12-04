import { useEffect, useState, type ReactNode } from "react";
import {
  Radio,
  Users,
  Moon,
  Sun,
  Skull,
  Crown,
  Shield,
  ArrowRight,
  Copy,
} from "lucide-react";
import type { Room, Private, Panel } from "./types";
import type { Role } from "../../shared/model";
import { Dialog } from "./Dialog";
import { NightSignal } from "./NightSignal";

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

interface Props {
  busy: boolean;
  setError: (v: string) => void;
  setScreen: (v: "home") => void;
  room: Room | null;
  priv: Private | null;
  me: Room["players"][number] | undefined;
  host: boolean;
  seconds: number;
  now: number;
  target: string;
  toggle: boolean;
  showRole: boolean;
  setPanel: (v: Panel) => void;
  setShowRole: (v: boolean) => void;
  setTarget: (v: string) => void;
  setToggle: (v: boolean) => void;
  run: (op: string, extra?: Record<string, unknown>) => Promise<any>;
  btn: (
    text: string,
    fn: () => void,
    secondary?: boolean,
    disabled?: boolean,
  ) => ReactNode;
  playerList: (selectable?: boolean, ids?: string[]) => ReactNode;
  roleContent: () => ReactNode;
  names: (ids: string[]) => string;
  restartLobby: () => Promise<boolean>;
}

export function GameContent({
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
}: Props) {
  const [abilityTarget, setAbilityTarget] = useState("");
  const [exitOpen, setExitOpen] = useState(false);
  const [pairFirst, setPairFirst] = useState("");
  const [pairSecond, setPairSecond] = useState("");

  useEffect(() => {
    setPairFirst(priv?.action?.target ?? "");
    setPairSecond(priv?.action?.secondTarget ?? "");
  }, [
    room?.version,
    priv?.id,
    priv?.action?.target,
    priv?.action?.secondTarget,
  ]);

  function choosePair(first: string, second: string) {
    setPairFirst(first);
    setPairSecond(second);
    void run("night", {
      action: {
        target: first || null,
        secondTarget: second || null,
        active: false,
        confirmed: false,
      },
    });
  }

  const plusV8 =
    room?.settings.mode === "plus" && (room.rulesVersion ?? 1) >= 8;

  useEffect(() => setAbilityTarget(""), [room?.version]);

  function shotControl() {
    if (!room || !priv?.canShoot || plusV8) return null;

    const eligible =
      priv.shotTargets ??
      room.players.filter((p) => p.alive && p.id !== me?.id).map((p) => p.id);

    return (
      <div className="danger-box">
        <h3>Daytime bullet</h3>
        <p>
          {(room.rulesVersion ?? 1) >= 7
            ? "From Day 2 discussion: fire once, then die immediately. Bodyguard can save your target, but you still die. Victory is checked after the shot and sacrifice resolve."
            : (room.rulesVersion ?? 1) >= 4
              ? "Available from Day 2 during discussion, regardless of teammate deaths. One secret shot. Bodyguard can block it."
              : (room.rulesVersion ?? 1) >= 2
                ? "Killer has died. One secret shot is available; Hitman cannot be targeted. Victory is checked at normal phase resolution."
                : "Shooting publicly reveals Godfather."}
        </p>
        <select
          value={abilityTarget}
          onChange={(e) => setAbilityTarget(e.target.value)}
        >
          <option value="">Choose a living target</option>
          {room.players
            .filter((p) => eligible.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
        {btn(
          (room.rulesVersion ?? 1) >= 7
            ? "Fire and sacrifice myself"
            : "Fire my one bullet",
          () => void run("shoot", { target: abilityTarget }),
          false,
          !eligible.includes(abilityTarget),
        )}
      </div>
    );
  }

  if (!room || !priv)
    return (
      <section className="card">
        <Radio />
        <h2>Restoring your seat…</h2>
        <p>Your current phase will appear as soon as the server connects.</p>
      </section>
    );

  if (room.phase === "lobby")
    return (
      <>
        <div className="lobby-grid">
          <section className="card">
            <div className="eyebrow">
              <Users size={14} /> THE GUEST LIST{" "}
              <span>
                {room.players.length} / {room.settings.size}
              </span>
            </div>
            {playerList()}
            <div className="notice">
              <Radio size={17} />
              <span>
                New arrivals appear here automatically. Keep this tab open.
              </span>
            </div>
          </section>

          <section className="card">
            <div className="eyebrow">PRIVATE ROOM</div>
            <h2>Invite your suspects.</h2>
            <p>
              Share this room code with your friends. Your recovery credential
              is private.
            </p>

            <button
              className="room-code"
              onClick={() =>
                void navigator.clipboard
                  .writeText(room.code)
                  .catch(() => setError("Copy the room code shown here."))
              }
            >
              {room.code}
              <Copy size={20} />
            </button>

            {btn(
              "Copy invitation link",
              () => {
                const url = new URL(location.origin);
                url.searchParams.set("room", room.code);
                void navigator.clipboard
                  .writeText(url.toString())
                  .catch(() => setError("Share the room code shown above."));
              },
              true,
            )}

            <p className="muted">
              {room.settings.playingStyle === "online"
                ? "Online · external voice chat"
                : "In Person · devices only"}
            </p>

            <div className="divider" />

            <p>
              <strong>
                {room.settings.mode === "plus" ? "Mafia Plus" : "Classic Mafia"}
              </strong>{" "}
              · {room.settings.size} players
            </p>

            <p className="muted">
              Night {room.settings.night}s · Discussion{" "}
              {room.settings.minDiscussion}–{room.settings.maxDiscussion}s
            </p>

            {host ? (
              btn(
                "Start the night",
                () => void run("start"),
                false,
                room.players.length !== room.settings.size,
              )
            ) : (
              <div className="notice">Waiting for the host to start.</div>
            )}

            <button className="text-button" onClick={() => setPanel("info")}>
              {plusV8
                ? "View possible roles & settings"
                : "View lineup & settings"}{" "}
              <ArrowRight size={15} />
            </button>

            <button
              className="text-button lobby-exit"
              onClick={() => setExitOpen(true)}
            >
              {host ? "Close lobby & start over" : "Leave this lobby"}
            </button>
          </section>
        </div>

        {exitOpen && (
          <Dialog
            label={host ? "Close this lobby?" : "Leave this lobby?"}
            onClose={() => setExitOpen(false)}
          >
            <span className="eyebrow">BEFORE THE NIGHT BEGINS</span>
            <h2>{host ? "A fresh table?" : "Leave this table?"}</h2>
            <p>
              {host
                ? "This closes the lobby for everyone and returns you to game setup. Your guests can join your next room with a new invitation."
                : "Your seat will be released. You can rejoin while the lobby is open, using its room code."}
            </p>
            <div className="actions">
              {btn("Stay in lobby", () => setExitOpen(false), true)}
              {btn(host ? "Close & create a new game" : "Leave lobby", () => {
                setExitOpen(false);
                if (host) void restartLobby();
                else void run("leaveLobby");
              })}
            </div>
          </Dialog>
        )}
      </>
    );

  if (room.phase === "over")
    return (
      <section className="card centered">
        <Crown size={48} />
        <div className="eyebrow">
          {room.closedLobby ? "LOBBY CLOSED" : "GAME OVER"}
        </div>
        <h2>
          {room.closedLobby
            ? "See you at the next table."
            : `${room.winner} wins.`}
        </h2>
        <p>{room.result}</p>
        {!room.closedLobby && (
          <div className="players">
            {room.players.map((p) => (
              <div className="player" key={p.id}>
                <span>{p.name}</span>
                <strong>
                  {"role" in p ? label(p.role as Role, room.settings.mode) : ""}
                </strong>
              </div>
            ))}
          </div>
        )}
        {btn("Return to home", () => void run("leaveFinished"))}
      </section>
    );

  if (room.phase === "reveal")
    return (
      <section className="card centered">
        <Shield size={40} />
        <h2>A secret worth keeping.</h2>
        <p>
          Find out who you are. When everyone is ready, the first night begins.
        </p>

        {showRole
          ? roleContent()
          : btn("Reveal my role", () => setShowRole(true))}

        {showRole && btn("Hide role", () => setShowRole(false), true)}

        {btn("I’m ready", () => void run("ready"), true)}
      </section>
    );

  if (!me?.alive)
    return (
      <section className="card">
        <Skull size={40} />
        <h2>You are eliminated.</h2>
        <p>
          You remain part of the room and win with your team. Watch the current
          phase and public history. Stay muted in your external call and do not
          share revealed roles with living players.
        </p>
        <p>{room.result}</p>
        {playerList()}
      </section>
    );

  if (room.phase === "night")
    return (
      <section className="card">
        <div className="eyebrow">
          <Moon size={16} /> NIGHT {room.day} · PRIVATE ACTION
        </div>

        <h2>Stay in the shadows.</h2>
        <details className="night-role-action" key={`${room.day}-${priv.id}`}>
          <summary>Your private night instructions</summary>

          {plusV8 && priv.role === "Bodyguard" && (
            <div className="private notice">
              <h3>
                <Shield size={18} /> Personal vest
              </h3>
              <p>
                <strong>
                  {priv.vests > 0 ? "Vest available" : "Vest consumed"}
                </strong>
              </p>
              <p>
                {priv.vests > 0
                  ? "Your vest automatically protects you from one Mafia night attack. It remains available until used. If the Doctor protects you, your vest is not consumed."
                  : "Your personal vest has been permanently consumed. You have no remaining vest protection."}
              </p>
              <p>No target selection is required.</p>
            </div>
          )}

          {!!priv.hiddenPair?.length && (
            <div className="private notice">
              {(room.rulesVersion ?? 1) >= 4
                ? "Night attackers: "
                : "Hidden attacker pair: "}
              {names(priv.hiddenPair)}.
              {(room.rulesVersion ?? 1) < 4 && " The names are unlabeled."}
              {room.day === 1 &&
                ((room.rulesVersion ?? 1) >= 4
                  ? " Tonight you attack directly. Your Mafia teammates cannot be your targets."
                  : " Tonight you attack directly. Neither of these players can be your target.")}
            </div>
          )}

          <p>
            {priv.kind === "none"
              ? plusV8 && priv.role === "Bodyguard"
                ? "Your ability is passive. Watch the countdown while the town sleeps."
                : "You have no available night action. Watch the countdown while the town sleeps."
              : priv.kind === "select"
                ? (room.rulesVersion ?? 1) >= 5
                  ? "Your team makes a collective target choice. No attacker selection is needed."
                  : room.rulesVersion === 4
                    ? "Select Killer to execute their submitted night attack. You cannot see their target."
                    : (room.rulesVersion ?? 1) >= 2
                      ? "Choose one of the unlabeled attacker names. You cannot see their target or role."
                      : "Choose an anonymous killer. Their identity and target are hidden."
                : priv.kind === "toggle"
                  ? priv.role === "Judge"
                    ? plusV8
                      ? "Choose tonight whether to cancel tomorrow’s vote elimination, or save your one use. Everyone still votes and sees the results. If activated, no one is eliminated by voting."
                      : "Choose tonight whether to cancel tomorrow’s vote elimination, or save your one use. Everyone still votes and sees the results. If activated, no one is eliminated by voting; daytime gunshots still work."
                    : priv.role === "Informant"
                      ? "Use your one report tonight to learn the true number of Mafia alive after the night attack, including Godfather. You must survive to receive it. Or save your ability."
                      : "Activate your ability for the following day, or save it."
                  : priv.kind === "pair"
                    ? "Compare two different living players once per game. The result uses Detective appearances: Godfather reads Town and Heir reads Mafia. You learn only same team or different teams. Spy can see both visits."
                    : priv.role === "Lawyer"
                      ? "Choose one other living client tonight to save from tomorrow’s final voting elimination, including a runoff. Or select no action to save your one use. Everyone still votes normally."
                      : (room.settings.mode === "classic" ||
                            (room.rulesVersion ?? 1) >= 5) &&
                          priv.collective.length
                        ? (room.rulesVersion ?? 1) >= 5 &&
                          room.settings.mode === "plus"
                          ? "Choose one Town target together. Your Mafia teammates see each draft choice and confirmation in real time. Most selections win; ties are random. Only one night kill is attempted."
                          : "Select your target. Your Mafia teammates see each draft choice and its confirmation status."
                        : "Select your target. Your choice is private."}
          </p>

          {priv.kind === "target" &&
            (priv.role === "Analyst" && room.analystAtNight ? (
              <label>
                Previously eliminated by voting
                <select
                  value={target}
                  disabled={busy}
                  onChange={(e) => {
                    setTarget(e.target.value);
                    void run("night", {
                      action: {
                        target: e.target.value || null,
                        active: false,
                        confirmed: false,
                      },
                    });
                  }}
                >
                  <option value="">Save my inspection</option>
                  {room.players
                    .filter((p) => priv.targets.includes(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                <span className="muted">
                  One use. Learn their actual Town/Mafia team tomorrow morning
                  if you survive.
                </span>
              </label>
            ) : (
              playerList(true, priv.targets)
            ))}

          {priv.kind === "pair" && (
            <div className="role-rule-block">
              <span className="eyebrow">ONE PRIVATE COMPARISON</span>
              <label>
                First player
                <select
                  value={pairFirst}
                  disabled={busy}
                  onChange={(e) =>
                    choosePair(
                      e.target.value,
                      e.target.value === pairSecond || !e.target.value
                        ? ""
                        : pairSecond,
                    )
                  }
                >
                  <option value="">Choose a player</option>
                  {room.players
                    .filter((p) => priv.targets.includes(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Second player
                <select
                  value={pairSecond}
                  disabled={busy || !pairFirst}
                  onChange={(e) => choosePair(pairFirst, e.target.value)}
                >
                  <option value="">Choose a different player</option>
                  {room.players
                    .filter(
                      (p) => priv.targets.includes(p.id) && p.id !== pairFirst,
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
              <p className="muted">
                No team names or roles are revealed. Select both players before
                confirming.
              </p>
            </div>
          )}

          {priv.kind === "select" &&
            (priv.attackerChoices?.length ? (
              playerList(
                true,
                priv.attackerChoices.map((choice) => choice.seat),
              )
            ) : (
              <div className="choices">
                {priv.options.map((id, i) => (
                  <button
                    className={
                      target === id ? "selected secondary" : "secondary"
                    }
                    key={id}
                    onClick={() => {
                      setTarget(id);
                      void run("night", {
                        action: { target: id, active: false, confirmed: false },
                      });
                    }}
                  >
                    {priv.attackerChoices?.find((choice) => choice.id === id)
                      ? names([
                          priv.attackerChoices.find(
                            (choice) => choice.id === id,
                          )!.seat,
                        ])
                      : `Anonymous killer ${i + 1}`}
                  </button>
                ))}
              </div>
            ))}

          {priv.kind === "toggle" && (
            <label className="checkline">
              <input
                type="checkbox"
                checked={toggle}
                onChange={(e) => {
                  setToggle(e.target.checked);
                  void run("night", {
                    action: {
                      target: null,
                      active: e.target.checked,
                      confirmed: false,
                    },
                  });
                }}
              />{" "}
              {priv.role === "Judge"
                ? "Cancel tomorrow’s vote elimination"
                : "Use my ability tonight"}
            </label>
          )}

          {priv.kind !== "none" && (
            <>
              <div className="actions">
                {btn(
                  priv.action?.confirmed
                    ? "Confirmed · waiting for others"
                    : priv.kind === "toggle" && priv.role === "Judge"
                      ? toggle
                        ? "Confirm cancellation"
                        : "Save my ability"
                      : !(priv.kind === "pair" ? pairFirst : target) &&
                          priv.kind !== "toggle"
                        ? "Confirm no action"
                        : "Confirm action",
                  () =>
                    void run("night", {
                      action: {
                        target:
                          (priv.kind === "pair" ? pairFirst : target) || null,
                        ...(priv.kind === "pair"
                          ? { secondTarget: pairSecond || null }
                          : {}),
                        active: toggle,
                        confirmed: true,
                      },
                    }),
                  false,
                  priv.kind === "pair" && !!pairFirst && !pairSecond,
                )}

                {btn(
                  "No action tonight",
                  () => {
                    setTarget("");
                    setToggle(false);
                    setPairFirst("");
                    setPairSecond("");
                    void run("night", {
                      action: {
                        target: null,
                        active: false,
                        confirmed: false,
                      },
                    });
                  },
                  true,
                )}
              </div>

              <p className="muted">
                Changing a confirmed action cancels the final countdown. Confirm
                again after editing. Missing actions resolve as no action.
              </p>
            </>
          )}

          {priv.collective.length > 0 && (
            <div className="notice">
              <h3>
                {room.settings.mode === "classic" ||
                (room.rulesVersion ?? 1) >= 5
                  ? "Live Mafia choices"
                  : "Mafia kill votes"}
              </h3>

              {priv.collective.map((v) => (
                <p key={v.id}>
                  <strong>{names([v.id])}:</strong>{" "}
                  {v.target
                    ? `${v.confirmed ? "confirmed" : "selecting"} ${names([v.target])}`
                    : v.confirmed
                      ? "confirmed no action"
                      : "not selected"}
                </p>
              ))}
            </div>
          )}
        </details>
        <NightSignal room={room} priv={priv} busy={busy} run={run} />
        <div className="notice">
          {room.confirmed} / {room.required} actions confirmed{" "}
          {room.finalDeadline && "· Final countdown"}
        </div>
      </section>
    );

  if (room.phase === "discussion")
    return (
      <section className="card">
        <div className="eyebrow">
          <Sun size={16} /> DAY {room.day}
        </div>

        <h2>Who’s telling the truth?</h2>

        {priv.silenced && (
          <p className="notice">
            You are silenced for this entire discussion. You can still vote. Do
            not speak until voting begins, including in your external call.
          </p>
        )}

        <p>
          {room.settings.playingStyle === "online"
            ? "Use your preferred external call app to talk. "
            : "Talk with your friends in person. "}
          Compare stories, ask questions, and watch what goes unsaid.
        </p>

        {playerList()}

        <div className="notice">
          {now < room.started + room.settings.minDiscussion * 1000
            ? `Voting unlocks in ${Math.ceil((room.started + room.settings.minDiscussion * 1000 - now) / 1000)} seconds.`
            : `${room.skip.length} / ${room.players.filter((p) => p.alive).length} agree to vote early.`}
        </div>

        {btn(
          room.skip.includes(me.id) ? "Withdraw my agreement" : "Ready to vote",
          () => void run("skip", { yes: !room.skip.includes(me.id) }),
          false,
          now < room.started + room.settings.minDiscussion * 1000,
        )}

        {!plusV8 && shotControl()}

        {!!priv.analystTargets?.length && (
          <div className="private notice">
            <h3>Optional Analyst inspection · one use</h3>

            <select
              value={abilityTarget}
              onChange={(e) => setAbilityTarget(e.target.value)}
            >
              <option value="">Choose a prior vote elimination</option>
              {priv.analystTargets.map((id) => (
                <option key={id} value={id}>
                  {names([id])}
                </option>
              ))}
            </select>

            {btn(
              "Inspect actual team",
              () =>
                void run("inspectElimination", {
                  target: abilityTarget,
                }),
              true,
              !priv.analystTargets.includes(abilityTarget),
            )}
          </div>
        )}
      </section>
    );

  if (room.phase === "voting") {
    const candidates = room.players
      .filter(
        (p) =>
          p.alive &&
          p.id !== me.id &&
          (!room.ties.length || room.ties.includes(p.id)),
      )
      .map((p) => p.id);

    return (
      <section className="card">
        <div className="eyebrow">
          {room.round ? "ONE TIE-BREAKER ROUND" : "DAYTIME VOTING"}
        </div>

        <h2>
          {seconds === 0
            ? "Waiting for every vote."
            : "Who should face the verdict?"}
        </h2>

        <p>
          Every living player must confirm. Choices stay private until this
          round finishes.{" "}
          {room.round
            ? "Only tied candidates are eligible. A second tie means no elimination."
            : "Choose another living player."}
        </p>

        {!!priv.fixerTargets?.length && (
          <div className="private notice">
            <h3>Secret vote cancellation · one use</h3>

            <p>
              Choose before this round closes. This cancels only this round's
              vote, including Mayor's full weight. The player is not notified.
            </p>

            <select
              value={abilityTarget}
              onChange={(e) => setAbilityTarget(e.target.value)}
            >
              <option value="">Choose a voter</option>
              {priv.fixerTargets.map((id) => (
                <option key={id} value={id}>
                  {names([id])}
                </option>
              ))}
            </select>

            {btn(
              "Spend my cancellation",
              () => void run("cancelVote", { target: abilityTarget }),
              true,
              !priv.fixerTargets.includes(abilityTarget),
            )}
          </div>
        )}

        {priv.fixerTarget && (
          <p className="private">
            Your cancellation is committed for this round.
          </p>
        )}

        {playerList(true, candidates)}

        {btn(
          priv.vote?.confirmed
            ? "Vote confirmed · change above"
            : "Confirm my vote",
          () =>
            void run("vote", {
              action: {
                target,
                confirmed: true,
                active: false,
              },
            }),
          false,
          !target,
        )}

        <div className="notice">
          {room.confirmed} / {room.required} votes confirmed.{" "}
          {seconds === 0 &&
            "The target timer ended. Missing votes are still required."}
        </div>

        {seconds === 0 &&
          host &&
          btn(
            "Request emergency resolution",
            () => void run("emergency"),
            true,
          )}

        {room.emergency && (
          <div className="danger-box">
            <h3>Disconnected voter recovery</h3>

            <p>
              Unavailable: {names(room.emergency.missing)}. All other living
              players must approve; reconnecting cancels the request.
            </p>

            {btn(
              `Approve (${room.emergency.approvals.length})`,
              () => void run("approveEmergency"),
              true,
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="card centered">
      <Sun size={40} />

      <div className="eyebrow">
        {room.phase === "morning" ? `MORNING ${room.day}` : "PUBLIC VERDICT"}
      </div>

      <h2>{room.phase === "morning" ? "At the table" : room.result}</h2>

      {room.phase === "morning" && !plusV8 && shotControl()}

      <p>The next phase begins automatically.</p>

      {playerList()}
    </section>
  );
}

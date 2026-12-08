import { useEffect, useState } from "react";
import { command } from "./firebase";
import { Dialog } from "./Dialog";
import { UIStudio } from "./UIStudio";
type Entry = {
  code: string;
  host: string;
  players: number;
  phase: string;
  day: number;
  created: number;
  closedAt: number | null;
  status: string;
};
export function OwnerDashboard({
  onLogout,
}: {
  onLogout: () => Promise<void>;
}) {
  const [tab, setTab] = useState("Active Games"),
    [games, setGames] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""),
    [confirmation, setConfirmation] = useState<{
      game: Entry;
      action: string;
    } | null>(null);
  const [current, setCurrent] = useState(""),
    [next, setNext] = useState(""),
    [confirm, setConfirm] = useState("");
  async function load(more = false) {
    setBusy(true);
    setMessage("");
    try {
      const r = await command({
        op: "listGames",
        ...(more && cursor ? { cursor } : {}),
      });
      setGames((g) =>
        more
          ? Array.from(
              new Map<string, Entry>(
                [...g, ...r.games].map((game: Entry) => [game.code, game]),
              ).values(),
            )
          : r.games,
      );
      setCursor(r.cursor);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load games.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function act() {
    if (!confirmation) return;
    setBusy(true);
    setMessage("");
    try {
      await command({ op: confirmation.action, code: confirmation.game.code });
      setConfirmation(null);
      await load();
      setMessage("Game updated.");
    } catch (e) {
      setMessage(
        (e instanceof Error ? e.message : "Cleanup interrupted.") +
          " You can safely retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  const visible = games.filter((g) =>
    tab === "Active Games" ? g.status === "Active" : g.status !== "Active",
  );
  return (
    <div className="owner-dashboard">
      <div className="owner-tabs" role="group" aria-label="Dashboard sections">
        {["Active Games", "Closed Games", "UI Studio", "Settings"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            className={tab === t ? "" : "secondary"}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {tab === "UI Studio" ? (
        <UIStudio />
      ) : tab === "Settings" ? (
        <>
          <h3>Change Password</h3>
          <p>
            Changing your password signs out all owner devices. Log in again
            with the new password.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                await command({
                  op: "changeOwnerPassword",
                  currentPassword: current,
                  newPassword: next,
                  confirmPassword: confirm,
                });
                await onLogout();
              } catch (e) {
                setMessage(
                  e instanceof Error
                    ? e.message
                    : "Could not change password. If the connection was interrupted, try logging in with the new password.",
                );
              } finally {
                setCurrent("");
                setNext("");
                setConfirm("");
                setBusy(false);
              }
            }}
          >
            <label>
              Current password
              <input
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                maxLength={128}
                required
              />
            </label>
            <label>
              New password
              <input
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                minLength={10}
                maxLength={128}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                minLength={10}
                maxLength={128}
                required
              />
            </label>
            <button disabled={busy || next !== confirm} type="submit">
              {busy ? "Saving…" : "Save Password & Sign Out"}
            </button>
          </form>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void onLogout().catch((e) => setMessage(e.message))}
          >
            Logout
          </button>
        </>
      ) : (
        <>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => void load()}
          >
            Refresh games
          </button>
          {busy && <p role="status">Loading…</p>}
          {!busy && !visible.length && (
            <div className="dashboard-empty">
              <span className="empty-moon" aria-hidden="true">
                ☾
              </span>
              <h3>No {tab.toLowerCase()} here.</h3>
              <p>
                Games will appear in this section as you create or close them.
                Use Load more if there are older pages.
              </p>
            </div>
          )}
          {visible.map((g) => (
            <article className="card owner-game" key={g.code}>
              <div className="owner-game-heading">
                <h3>
                  <span>Room</span> <code>{g.code}</code>
                </h3>
                <span
                  className="room-status"
                  data-status={g.status.toLowerCase()}
                >
                  {g.status}
                </span>
              </div>
              <dl>
                <dt>Host</dt>
                <dd>{g.host}</dd>
                <dt>Players</dt>
                <dd>{g.players}</dd>
                <dt>Phase</dt>
                <dd>
                  {g.phase}
                  {g.day ? ` · Day ${g.day}` : ""}
                </dd>
                <dt>Created</dt>
                <dd>{new Date(g.created).toLocaleString()}</dd>
                {g.closedAt && (
                  <>
                    <dt>Closed</dt>
                    <dd>{new Date(g.closedAt).toLocaleString()}</dd>
                  </>
                )}
              </dl>
              <div className="owner-actions">
                {g.status === "Active" && (
                  <button
                    disabled={busy}
                    className="secondary"
                    onClick={() =>
                      setConfirmation({ game: g, action: "closeGame" })
                    }
                  >
                    Close Game
                  </button>
                )}
                <button
                  disabled={busy}
                  className="danger"
                  onClick={() =>
                    setConfirmation({ game: g, action: "deleteGame" })
                  }
                >
                  {g.status === "Deleting" ? "Retry Deletion" : "Delete Game"}
                </button>
              </div>
            </article>
          ))}
          {cursor && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void load(true)}
            >
              Load more games
            </button>
          )}
        </>
      )}
      {confirmation && (
        <Dialog
          label={
            confirmation.action === "deleteGame"
              ? "Permanently Delete Game?"
              : "Close this game?"
          }
        >
          <h2>
            {confirmation.action === "deleteGame"
              ? "Permanently Delete Game?"
              : "Close this game?"}
          </h2>
          <p>
            {confirmation.action === "deleteGame"
              ? `Room ${confirmation.game.code} and its game data will be permanently deleted. This cannot be undone.`
              : `This will immediately end Room ${confirmation.game.code} for all players. The game cannot continue.`}
          </p>
          <button
            disabled={busy}
            className="secondary"
            onClick={() => setConfirmation(null)}
          >
            Cancel
          </button>
          <button disabled={busy} className="danger" onClick={() => void act()}>
            {busy
              ? "Working…"
              : confirmation.action === "deleteGame"
                ? "Delete Permanently"
                : "Close Game"}
          </button>
        </Dialog>
      )}
    </div>
  );
}

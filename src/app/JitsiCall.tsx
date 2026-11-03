import { useEffect, useRef, useState } from "react";
import { Video, ExternalLink } from "lucide-react";
import { callReminder, loadJitsi, meetingName, type JitsiApi } from "./jitsi";
import type { Room } from "./types";
export function JitsiCall({
  room,
  name,
  alive,
  silenced,
}: {
  room: Room;
  name: string;
  alive: boolean;
  silenced: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const apiRef = useRef<JitsiApi | null>(null);
  const latestName = useRef(name);
  latestName.current = name;
  const [requested, setRequested] = useState(false),
    [retry, setRetry] = useState(0);
  const [status, setStatus] = useState("Not joined"),
    [error, setError] = useState("");
  const open =
    !room.closedLobby &&
    (room.phase === "lobby" || room.phase === "discussion");
  let id = "";
  try {
    id = meetingName(room.code, room.host);
  } catch {
    /* Old/invalid rooms still support gameplay. */
  }
  const url = id
    ? `https://meet.jit.si/${id}#config.startWithAudioMuted=true&config.startWithVideoMuted=true`
    : "";
  useEffect(() => {
    if (!requested || !open || !id) return;
    let disposed = false;
    let api: JitsiApi | undefined;
    setStatus("Loading call…");
    setError("");
    void loadJitsi()
      .then((Constructor) => {
        if (disposed || !container.current) return;
        api = new Constructor("meet.jit.si", {
          roomName: id,
          parentNode: container.current,
          width: "100%",
          height: "100%",
          userInfo: { displayName: latestName.current },
          configOverwrite: {
            startWithAudioMuted: true,
            startWithVideoMuted: true,
            prejoinConfig: { enabled: true },
            disableDeepLinking: true,
            toolbarButtons: [
              "microphone",
              "camera",
              "participants-pane",
              "tileview",
              "settings",
              "fullscreen",
              "hangup",
              "mute-everyone",
            ],
          },
        });
        apiRef.current = api;
        api.getIFrame().title = "Mafia Night group call";
        api.getIFrame().referrerPolicy = "no-referrer";
        setStatus("Join using the call panel below");
        api.addEventListener("videoConferenceJoined", () => {
          if (!disposed) {
            setStatus("Call joined");
            setError("");
          }
        });
        api.addEventListener("readyToClose", () => {
          if (!disposed) {
            setRequested(false);
            setStatus("Call ended");
          }
        });
        api.addEventListener("errorOccurred", () => {
          if (!disposed)
            setError(
              "The call needs attention. Check the panel below, retry, or open it in another tab. Your game continues.",
            );
        });
      })
      .catch((error) => {
        if (!disposed) {
          setError(
            error instanceof Error
              ? error.message
              : "Call unavailable. Your game continues.",
          );
          setStatus("Call unavailable");
        }
      });
    return () => {
      disposed = true;
      if (apiRef.current === api) apiRef.current = null;
      try {
        api?.dispose();
      } catch {
        /* Call cleanup must never block leaving the game. */
      }
    };
    // Changing game phases/roles never restarts a live call while open. After a
    // private phase it rejoins with devices off; display-name edits are separate.
  }, [requested, retry, id, open]);
  useEffect(() => {
    try {
      apiRef.current?.executeCommand("displayName", name);
    } catch {
      /* Game names remain independent of the call. */
    }
  }, [name]);
  if (!id)
    return (
      <section className="card">
        <h2>Group call</h2>
        <p>
          The call is unavailable for this older room. You can keep playing
          normally.
        </p>
      </section>
    );
  return (
    <section className="card jitsi-panel" aria-label="Group call">
      <div className="jitsi-heading">
        <Video size={20} />
        <h2>Group call</h2>
        <span role="status">{open ? status : "Paused for this phase"}</span>
      </div>
      <p
        className={!alive || silenced || !open ? "notice" : "muted"}
        role={!alive || silenced ? "status" : undefined}
      >
        {callReminder(alive, silenced, open)}
      </p>
      {open && (
        <>
          <p className="muted">
            Start with microphone and camera off. The first person starting the
            Jitsi meeting must sign in to Jitsi; other players can join as
            guests. Jitsi moderator controls depend on your meeting role.
          </p>
          <div className="jitsi-actions">
            {!requested ? (
              <button onClick={() => setRequested(true)}>Join Call</button>
            ) : (
              <>
                <button
                  className="secondary"
                  onClick={() => {
                    setRequested(false);
                    setStatus("Not joined");
                    setError("");
                  }}
                >
                  Leave Call
                </button>
                {error && (
                  <button
                    className="secondary"
                    onClick={() => setRetry((n) => n + 1)}
                  >
                    Retry Call
                  </button>
                )}
              </>
            )}
            <a
              className="jitsi-link"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={16} /> Open call in another tab
            </a>
          </div>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          {requested && <div ref={container} className="jitsi-frame" />}
        </>
      )}
      <p className="muted">
        Calling is optional. Problems with the call will not stop the game or
        prevent closing the room. Only your display name and call room are
        supplied to Jitsi.
      </p>
    </section>
  );
}

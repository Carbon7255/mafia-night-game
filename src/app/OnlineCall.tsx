import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, type Participant } from "livekit-client";
import { command } from "./firebase";
import type { Room as GameRoom } from "./types";

function Media({ track, local = false }: { track: Track; local?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = track.attach();
    if (element instanceof HTMLVideoElement) {
      element.playsInline = true;
      element.muted = local;
    }
    if (local) element.muted = true;
    container.current?.appendChild(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [track, local]);
  return (
    <div
      className={track.kind === Track.Kind.Audio ? "call-audio" : "call-video"}
      ref={container}
    />
  );
}
function Tile({
  participant,
  local,
}: {
  participant: Participant;
  local: boolean;
}) {
  const video = participant.getTrackPublication(Track.Source.Camera);
  const audio = participant.getTrackPublication(Track.Source.Microphone);
  return (
    <div className="call-tile">
      {video?.track && !video.isMuted ? (
        <Media track={video.track} local={local} />
      ) : (
        <div className="call-avatar" aria-label="Camera off">
          {(participant.name || "Player").slice(0, 2).toUpperCase()}
        </div>
      )}
      {!local && audio?.track && <Media track={audio.track} />}
      <span>
        {participant.name || "Player"}
        {local ? " (you)" : ""}
        {!audio || audio.isMuted ? " · muted" : ""}
      </span>
    </div>
  );
}

export default function OnlineCall({
  room: game,
  uid,
  alive,
}: {
  room: GameRoom;
  uid: string;
  alive: boolean;
}) {
  const [joined, setJoined] = useState(false);
  const [retry, setRetry] = useState(0);
  const [call, setCall] = useState<Room | null>(null);
  const [status, setStatus] = useState("Call disconnected");
  const [error, setError] = useState("");
  const [allowed, setAllowed] = useState(false);
  const [audioAllowed, setAudioAllowed] = useState(false);
  const [mic, setMic] = useState(false);
  const [camera, setCamera] = useState(false);
  const [, render] = useState(0);
  const preferences = useRef({ mic: false, camera: false });
  const activeCall = useRef<Room | null>(null);
  const open = game.phase === "lobby" || game.phase === "discussion";

  useEffect(() => {
    setAllowed(false);
    setAudioAllowed(false);
    setMic(false);
    setCamera(false);
    setCall(null);
    setError("");
    if (!open || !joined || !uid) return;
    const media = new Room({
      adaptiveStream: true,
      dynacast: true,
      videoCaptureDefaults: {
        resolution: { width: 320, height: 180, frameRate: 15 },
      },
      publishDefaults: {
        simulcast: true,
        videoEncoding: { maxBitrate: 150000, maxFramerate: 15 },
      },
    });
    activeCall.current = media;
    let cancelled = false;
    const refresh = () => {
      if (!cancelled) render((n) => n + 1);
    };
    for (const event of [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,
    ])
      media.on(event, refresh);
    media.on(RoomEvent.Reconnecting, () => {
      if (!cancelled) {
        setAllowed(false);
        setStatus("Reconnecting call…");
      }
    });
    media.on(RoomEvent.ParticipantPermissionsChanged, () => {
      if (!cancelled) {
        setAllowed(media.localParticipant.permissions?.canPublish === true);
        setAudioAllowed(
          media.localParticipant.permissions?.canPublish === true &&
            (media.localParticipant.permissions?.canPublishSources?.includes(
              Track.sourceToProto(Track.Source.Microphone),
            ) ??
              true),
        );
      }
    });
    media.on(RoomEvent.Disconnected, () => {
      if (!cancelled) {
        setCall(null);
        setAllowed(false);
        setStatus("Call disconnected. Your game continues.");
      }
    });
    const authorize = async () => {
      const result = await command({
        op: "mediaReady",
        code: game.code,
        version: game.version,
      });
      if (cancelled) return;
      if (
        result.canPublish &&
        !media.localParticipant.permissions?.canPublish
      ) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            media.off(RoomEvent.ParticipantPermissionsChanged, changed);
            reject(Error("Media permission update timed out."));
          }, 5000);
          const changed = () => {
            if (!media.localParticipant.permissions?.canPublish) return;
            clearTimeout(timer);
            media.off(RoomEvent.ParticipantPermissionsChanged, changed);
            resolve();
          };
          media.on(RoomEvent.ParticipantPermissionsChanged, changed);
          changed();
        });
      }
      if (cancelled) return;
      setAllowed(result.canPublish === true);
      setAudioAllowed(result.canPublish === true && result.canSpeak !== false);
      setStatus(
        result.canPublish
          ? "Connected · microphone and camera are optional"
          : "Watching · eliminated players cannot transmit",
      );
      if (result.canPublish) {
        // Each device request is independent, so denying camera still allows audio.
        if (preferences.current.mic && result.canSpeak !== false) {
          try {
            await media.localParticipant.setMicrophoneEnabled(true);
            if (cancelled) {
              await media.localParticipant.setMicrophoneEnabled(false);
              return;
            }
            setMic(true);
          } catch {
            if (!cancelled)
              setError(
                "Microphone unavailable. You can keep listening and playing.",
              );
          }
        }
        if (cancelled) return;
        if (preferences.current.camera) {
          try {
            await media.localParticipant.setCameraEnabled(true);
            if (cancelled) {
              await media.localParticipant.setCameraEnabled(false);
              return;
            }
            setCamera(true);
          } catch {
            if (!cancelled)
              setError(
                "Camera unavailable. Audio-only participation is welcome.",
              );
          }
        }
      }
    };
    media.on(RoomEvent.Reconnected, () => {
      void authorize().catch(() => {
        if (!cancelled) {
          setAllowed(false);
          void media.disconnect();
        }
      });
    });
    void (async () => {
      try {
        setStatus("Connecting call…");
        const access = await command({
          op: "mediaToken",
          code: game.code,
          version: game.version,
        });
        if (cancelled) return;
        await media.connect(access.url, access.token);
        if (cancelled) {
          await media.disconnect();
          return;
        }
        setCall(media);
        await authorize();
        if (cancelled) await media.disconnect();
      } catch {
        await media.disconnect();
        if (!cancelled) {
          setCall(null);
          setAllowed(false);
          setError(
            "Call unavailable. Keep playing, or retry the call. No game actions were lost.",
          );
          setStatus("Call disconnected");
        }
      }
    })();
    return () => {
      cancelled = true;
      if (activeCall.current === media) activeCall.current = null;
      void media.disconnect();
    };
  }, [game.code, game.version, uid, open, joined, retry, alive]);

  async function toggle(source: "mic" | "camera") {
    if (!call || !allowed || !alive) return;
    if (source === "mic" && !audioAllowed) return;
    const enabled = source === "mic" ? !mic : !camera;
    setError("");
    try {
      if (source === "mic") {
        await call.localParticipant.setMicrophoneEnabled(enabled);
      } else {
        await call.localParticipant.setCameraEnabled(enabled);
      }
      if (activeCall.current !== call) {
        await call.localParticipant.setMicrophoneEnabled(false);
        await call.localParticipant.setCameraEnabled(false);
        await call.disconnect();
        return;
      }
      if (source === "mic") setMic(enabled);
      else setCamera(enabled);
      preferences.current[source] = enabled;
    } catch {
      if (activeCall.current !== call) return;
      preferences.current[source] = false;
      setError(
        `${source === "mic" ? "Microphone" : "Camera"} access was denied or is unavailable. You can continue playing.`,
      );
    }
  }
  if (!open)
    return (
      <section className="call-panel notice">
        Call paused for {game.phase}. Microphone and camera transmission are
        disabled.
      </section>
    );
  const participants = call
    ? [call.localParticipant, ...call.remoteParticipants.values()]
    : [];
  return (
    <section className="call-panel card" aria-label="Online discussion">
      <div className="call-heading">
        <strong>At the table · Online</strong>
        <span role="status">
          {joined ? status : "Join as a listener, then choose audio or video."}
        </span>
      </div>
      {error && (
        <p className="warning" role="status">
          {error}
        </p>
      )}
      {participants.length > 0 && (
        <div className="call-tiles">
          {participants.map((p) => (
            <Tile
              key={p.identity}
              participant={p}
              local={p === call?.localParticipant}
            />
          ))}
        </div>
      )}
      <div className="call-controls">
        {!joined ? (
          <button onClick={() => setJoined(true)}>
            Join call · devices off
          </button>
        ) : (
          <>
            <button
              className="secondary"
              disabled={!call || !allowed || !audioAllowed || !alive}
              aria-pressed={mic}
              onClick={() => void toggle("mic")}
            >
              {mic ? "Mute microphone" : "Enable microphone"}
            </button>
            <button
              className="secondary"
              disabled={!call || !allowed || !alive}
              aria-pressed={camera}
              onClick={() => void toggle("camera")}
            >
              {camera ? "Turn camera off" : "Enable camera"}
            </button>
            {!call && (
              <button
                className="secondary"
                onClick={() => setRetry((n) => n + 1)}
              >
                Retry call
              </button>
            )}
            {call && (
              <button
                className="secondary"
                onClick={() =>
                  void call
                    .startAudio()
                    .catch(() =>
                      setError("Tap again to allow sound in this browser."),
                    )
                }
              >
                Enable sound
              </button>
            )}
            <button
              className="text-button"
              onClick={() => {
                preferences.current = { mic: false, camera: false };
                setJoined(false);
              }}
            >
              Leave call
            </button>
          </>
        )}
      </div>
    </section>
  );
}

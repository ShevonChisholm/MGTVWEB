import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router";
import type { ApiMusic } from "@/context/MusicContext";
import { useNowPlayingPanel } from "@/components/music/useMusicPanels";
import { audioClock, seekKey } from "@/lib/audioPlayer";

function Icon({
  name,
}: {
  name:
    | "play"
    | "pause"
    | "previous"
    | "next"
    | "volume"
    | "muted"
    | "queue"
    | "close";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "play" ? (
        <path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none" />
      ) : name === "pause" ? (
        <>
          <path d="M8 5v14M16 5v14" strokeWidth="4" />
        </>
      ) : name === "previous" ? (
        <>
          <path d="M5 5v14M19 5l-10 7 10 7Z" />
        </>
      ) : name === "next" ? (
        <>
          <path d="M19 5v14M5 5l10 7-10 7Z" />
        </>
      ) : name === "queue" ? (
        <>
          <path d="M4 5h16M4 11h10M4 17h7m6-3 4 3-4 3Z" />
        </>
      ) : name === "close" ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : (
        <>
          <path d="m11 4-6 5H2v6h3l6 5Z" />
          {name === "muted" ? (
            <path d="m16 9 6 6m0-6-6 6" />
          ) : (
            <>
              <path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

type Props = {
  item: ApiMusic;
  audio: HTMLAudioElement | null;
  isPlaying: boolean;
  preview: boolean;
  handoff: boolean;
  notice: string;
  onNext?: () => Promise<void>;
  onClose: () => void;
  onContinue: () => Promise<void>;
  children: ReactNode;
};
/** Controls the existing authorized audio element; owns no stream/session state. */
export function MusicPlayerBar({
  item,
  audio,
  isPlaying,
  preview,
  handoff,
  notice,
  onNext,
  onClose,
  onContinue,
  children,
}: Props) {
  const location = useLocation();
  const inMusic = location.pathname === "/music";
  const { open: panelOpen, toggleSearch } = useNowPlayingPanel(location.search);
  const queueLabel = inMusic
    ? panelOpen
      ? "Close Now Playing panel"
      : "Open Now Playing panel"
    : "Open listening queue";
  const [position, setPosition] = useState(0),
    [duration, setDuration] = useState(0),
    [volume, setVolume] = useState(1),
    [muted, setMuted] = useState(false),
    [waiting, setWaiting] = useState(true),
    [failed, setFailed] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const scrubbing = useRef(false);
  useEffect(() => {
    scrubbing.current = false;
    setError("");
    setFailed(false);
    setPosition(0);
    setDuration(0);
    setWaiting(true);
    if (!audio) return;
    const sync = () => {
      if (!scrubbing.current)
        setPosition(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const sound = () => {
      setVolume(audio.volume);
      setMuted(audio.muted);
    };
    const ready = () => {
      setWaiting(false);
      sync();
    };
    const stall = () => setWaiting(true);
    const broken = () => {
      setWaiting(false);
      setFailed(true);
    };
    audio.addEventListener("timeupdate", sync);
    audio.addEventListener("durationchange", sync);
    audio.addEventListener("seeked", sync);
    audio.addEventListener("volumechange", sound);
    audio.addEventListener("loadedmetadata", sync);
    audio.addEventListener("canplay", ready);
    audio.addEventListener("playing", ready);
    audio.addEventListener("waiting", stall);
    audio.addEventListener("error", broken);
    sync();
    sound();
    if (audio.readyState >= 3) ready();
    return () => {
      audio.removeEventListener("timeupdate", sync);
      audio.removeEventListener("durationchange", sync);
      audio.removeEventListener("seeked", sync);
      audio.removeEventListener("volumechange", sound);
      audio.removeEventListener("loadedmetadata", sync);
      audio.removeEventListener("canplay", ready);
      audio.removeEventListener("playing", ready);
      audio.removeEventListener("waiting", stall);
      audio.removeEventListener("error", broken);
    };
  }, [audio, item.id]);
  const seekable = !!audio && duration > 0 && !handoff && !failed;
  function seek(value: number) {
    if (!audio || !seekable) return;
    audio.currentTime = Math.max(0, Math.min(duration, value));
    setPosition(audio.currentTime);
  }
  async function act(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try playback again.");
    } finally {
      setBusy(false);
    }
  }
  const percent = duration ? Math.min(100, (position / duration) * 100) : 0;
  const feedback =
    error ||
    (failed
      ? "Audio could not load. Close the player and reopen the track to check access."
      : handoff
        ? notice
        : waiting
          ? "Loading audio..."
          : notice);
  return (
    <div className="mgtv-audio-panel">
      <div className="mgtv-audio-identity">
        <Link
          to={"/music/track/" + item.id}
          className="mgtv-audio-avatar"
          title={item.title}
          aria-label={"Open " + item.title}
        >
          {item.artwork.portraitUrl || item.artwork.landscapeUrl ? (
            <img
              src={item.artwork.portraitUrl || item.artwork.landscapeUrl}
              alt=""
            />
          ) : (
            <span aria-hidden="true">♫</span>
          )}
        </Link>
        <div className="mgtv-audio-meta">
          <span className="mgtv-audio-eyebrow">
            {preview ? "Preview" : "Now playing"}
          </span>
          <Link
            className="mgtv-audio-title"
            to={"/music/track/" + item.id}
            title={item.title}
          >
            {item.title}
          </Link>
          <span className="mgtv-audio-artist" title={item.artist}>
            {item.artist}
          </span>
        </div>
      </div>
      <div className="mgtv-audio-centre">
        <div className="mgtv-audio-transport">
          <button
            type="button"
            className="mgtv-audio-control"
            aria-label="Restart track"
            title="Restart track"
            disabled={!seekable}
            onClick={() => {
              seek(0);
            }}
          >
            <Icon name="previous" />
          </button>
          <button
            type="button"
            className="mgtv-audio-play"
            aria-label={isPlaying ? "Pause track" : "Play track"}
            disabled={!audio || handoff || failed || busy}
            onClick={() =>
              void act(async () => {
                if (!audio) return;
                if (audio.paused) await audio.play();
                else audio.pause();
              })
            }
          >
            <Icon name={isPlaying ? "pause" : "play"} />
          </button>
          <button
            type="button"
            className="mgtv-audio-control"
            aria-label="Next track"
            title="Next track"
            disabled={!onNext || handoff || busy}
            onClick={() => onNext && void act(onNext)}
          >
            <Icon name="next" />
          </button>
        </div>
        <div className="mgtv-audio-timeline">
          <span aria-hidden="true">{audioClock(position)}</span>
          <input
            type="range"
            className="mgtv-audio-seek"
            aria-label="Track position"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(position, duration)}
            aria-valuetext={
              audioClock(position) + " of " + audioClock(duration)
            }
            disabled={!seekable}
            style={{ "--seek-progress": percent + "%" } as CSSProperties}
            onPointerDown={() => {
              scrubbing.current = true;
            }}
            onPointerUp={(event) => {
              if (!scrubbing.current) return;
              scrubbing.current = false;
              seek(Number(event.currentTarget.value));
            }}
            onPointerCancel={() => {
              scrubbing.current = false;
              setPosition(audio?.currentTime ?? 0);
            }}
            onBlur={() => {
              if (scrubbing.current) {
                scrubbing.current = false;
                seek(position);
              }
            }}
            onKeyDown={(event) => {
              const target = seekKey(event.key, position, duration);
              if (target === null) return;
              event.preventDefault();
              seek(target);
            }}
            onChange={(event) => {
              const target = Number(event.target.value);
              if (scrubbing.current) setPosition(target);
              else seek(target);
            }}
          />
          <span aria-hidden="true">{audioClock(duration)}</span>
        </div>
      </div>
      <div className="mgtv-audio-tools">
        <Link
          className="mgtv-audio-control"
          aria-label={queueLabel}
          title={queueLabel}
          to={
            inMusic
              ? { pathname: "/music", search: toggleSearch }
              : "/music/player"
          }
          replace={inMusic}
          preventScrollReset={inMusic}
        >
          <Icon name="queue" />
        </Link>
        <div className="mgtv-audio-volume">
          <button
            type="button"
            className="mgtv-audio-control"
            aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
            title={muted || volume === 0 ? "Unmute" : "Mute"}
            disabled={!audio}
            onClick={() => {
              if (audio) {
                if (audio.volume === 0) {
                  audio.volume = 0.5;
                  audio.muted = false;
                } else audio.muted = !audio.muted;
              }
            }}
          >
            <Icon name={muted || volume === 0 ? "muted" : "volume"} />
          </button>
          <input
            type="range"
            aria-label="Volume"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            disabled={!audio}
            aria-valuetext={Math.round(volume * 100) + " percent"}
            onChange={(e) => {
              if (audio) {
                audio.volume = Number(e.target.value);
                audio.muted = false;
              }
            }}
          />
        </div>
        <button
          type="button"
          className="mgtv-audio-control mgtv-audio-close"
          aria-label="Close player"
          title="Close player"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
      {(handoff || feedback) && (
        <div className="mgtv-audio-feedback">
          {handoff && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void act(onContinue)}
            >
              Continue here
            </button>
          )}
          {feedback && (
            <p role={failed || error ? "alert" : "status"}>{feedback}</p>
          )}
        </div>
      )}
    </div>
  );
}

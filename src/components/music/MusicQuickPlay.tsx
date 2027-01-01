import { useState } from "react"
import { type ApiMusic, useMusic } from "@/context/MusicContext"
import { useMusicAudio } from "@/context/MusicAudioContext"

export function MusicQuickPlay({
  item,
  queue,
}: {
  item: ApiMusic
  queue?: ApiMusic[]
}) {
  const music = useMusic()
  const audio = useMusicAudio()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const active = audio.activeItem?.id === item.id
  const playing = active && audio.isPlaying
  const preview = active ? audio.activePreview : !music.session
  if (
    music.profileRequired ||
    item.kind !== "track" ||
    (preview && !item.previewAvailable)
  )
    return null

  async function play() {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      if (active) await audio.toggleCurrent(item.id)
      else if (preview) await audio.start(item, true)
      else if (queue?.some((t) => t.id === item.id))
        await audio.startQueue(
          queue,
          queue.findIndex((t) => t.id === item.id),
        )
      else await audio.start(item)
    } catch (e) {
      setError(e instanceof Error ? e.message : "This track is unavailable.")
    } finally {
      setBusy(false)
    }
  }

  const label =
    (playing ? "Pause " : "Play ") + (preview ? "preview of " : "") + item.title
  return (
    <>
      <button
        type="button"
        className="riddim-play"
        data-active={active}
        aria-label={label}
        title={label}
        disabled={busy}
        aria-busy={busy}
        onClick={() => void play()}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="currentColor"
        >
          <path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"} />
        </svg>
      </button>
      {error && (
        <button
          type="button"
          className="riddim-play-error"
          onClick={() => setError("")}
        >
          <span role="alert">{error}</span>
          <span aria-label="Dismiss">×</span>
        </button>
      )}
    </>
  )
}

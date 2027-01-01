import { useState } from "react"
import { Link } from "react-router"
import { useMovies } from "@/context/MovieContext"
import { useMusic } from "@/context/MusicContext"
import { useShows } from "@/context/ShowsContext"
import { useSports } from "@/context/SportsContext"
import { ConnectedPlaylistMenu } from "@/components/music/ConnectedPlaylistMenu"
import { EngagementIcon } from "@/components/shared/EngagementIcon"
import { Badge } from "@/components/ui/Badge"
import { homepageItem, type HomepageEntry } from "@/lib/homepage"
import { contentPath, type CatalogItem } from "@/data/mockContent"
import "./home-rails.css"

export type ReleaseEntry = HomepageEntry & {
  destination: string
  lifecycle: { releaseAt: string | null; seasonFinale: boolean }
}

function Artwork({ first, alternate }: { first?: string; alternate?: string }) {
  const [failed, setFailed] = useState<string[]>([])
  const src = [first, alternate].find((url) => url && !failed.includes(url))
  return src ? (
    <img
      className="home-art"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed((old) => [...old, src])}
    />
  ) : (
    <img
      className="home-art-missing"
      src="/brand/mgtv-logo-gold-v1-128.webp"
      alt=""
    />
  )
}

function SaveAction({ item }: { item: CatalogItem }) {
  const movies = useMovies(),
    music = useMusic(),
    shows = useShows(),
    sports = useSports()
  const library =
    item.type === "sports"
      ? sports
      : item.type === "show"
        ? shows
        : item.type === "movie"
          ? movies
          : music
  const ref = {
    id: item.id,
    preference: item.sportsPreference ?? item.moviePreference,
  }
  const saved = library.preference(ref).saved
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  if (!library.session) {
    return (
      <Link
        className="home-action"
        to="/auth/sign-in"
        aria-label={`Sign in to save ${item.title}`}
      >
        <EngagementIcon name="save" />
      </Link>
    )
  }
  async function toggle() {
    setBusy(true)
    setError("")
    try {
      await library.save(ref, { saved: !saved })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update My List.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="home-action"
        disabled={busy}
        aria-pressed={saved}
        aria-label={`${saved ? "Remove" : "Save"} ${item.title} ${
          saved ? "from" : "to"
        } My List`}
        onClick={toggle}
      >
        <EngagementIcon name="save" active={saved} />
      </button>
      {error && (
        <button
          type="button"
          className="home-card-error"
          onClick={() => setError("")}
        >
          <span role="alert">{error}</span>
          <span className="sr-only">Dismiss</span> ×
        </button>
      )}
    </>
  )
}

function CardActions({ item }: { item: CatalogItem }) {
  if (item.type === "event") return null
  if (item.type === "episode") {
    return item.previewAvailable ? (
      <Link
        to={`/watch/episodes/${item.id}?preview=1`}
        className="home-actions home-preview"
        aria-label={`Free preview of ${item.title}`}
        title="Free preview"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <rect x="2" y="4" width="20" height="16" rx="3" />
          <path d="M10 9v6l5-3z" fill="currentColor" strokeLinejoin="round" />
        </svg>
      </Link>
    ) : null
  }
  return (
    <div className="home-actions">
      <SaveAction item={item} />
      {(item.type === "track" || item.type === "musicVideo") && (
        <ConnectedPlaylistMenu
          musicId={item.id}
          format={item.type === "track" ? "audio" : "video"}
          compact
        />
      )}
    </div>
  )
}

function ReleaseDate({ value, zone }: { value: string; zone?: string }) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const label = date.toLocaleDateString(undefined, {
    dateStyle: "long",
    timeZone: zone,
  })
  return (
    <time
      className="home-date"
      dateTime={value}
      aria-label={label}
      title={label}
    >
      <span>
        {date.toLocaleDateString("en-JM", { month: "short", timeZone: zone })}
      </span>
      {date.toLocaleDateString("en-JM", { day: "2-digit", timeZone: zone })}
    </time>
  )
}

function episodeLabel(item: CatalogItem) {
  if (item.type !== "episode" || item.episodeNumber == null) return ""
  return (
    (item.seasonNumber != null ? `S${item.seasonNumber} ` : "") +
    `E${item.episodeNumber}`
  )
}

export function MarqueeCard({
  entry,
  upcoming,
}: {
  entry: ReleaseEntry
  upcoming: boolean
}) {
  // Unreleased titles only have teaser data. Never request their catalogue artwork or preferences.
  const { content, lifecycle, destination } = entry
  const item = content.teaser ? null : homepageItem(entry)
  const { portraitUrl, landscapeUrl } = content.artwork
  const event = item?.eventRecord
  const status = event?.lifecycle
  const changed = status === "cancelled" || status === "postponed"
  const release = lifecycle.releaseAt ?? content.releaseAt ?? event?.startsAt
  const marker = changed
    ? status
    : item?.type === "episode"
      ? [episodeLabel(item), lifecycle.seasonFinale && "Season finale"]
          .filter(Boolean)
          .join(" · ")
      : event?.replayAvailable
        ? "Replay"
        : ""
  return (
    <article
      className="home-tile"
      data-content-id={entry.id}
      data-content-type={item?.type ?? entry.kind}
    >
      <Link to={destination} className="home-tile-link" title={content.title}>
        <Artwork
          first={upcoming ? landscapeUrl : portraitUrl}
          alternate={upcoming ? portraitUrl : landscapeUrl}
        />
        {upcoming && release && !changed && (
          <ReleaseDate value={release} zone={event?.timezone} />
        )}
        {!upcoming && item?.badge === "premium" && (
          <Badge variant="premium" className="home-plus" />
        )}
        <div className="home-caption">
          {marker && <span className="home-marker">{marker}</span>}
          <h3 className={content.title.length > 30 ? "home-title-long" : undefined}>{content.title}</h3>
        </div>
      </Link>
      {item && <CardActions item={item} />}
    </article>
  )
}

function remainingLabel(item: CatalogItem, progress: number) {
  if (!item.durationSeconds) return `${Math.round(progress)}% watched`
  const seconds = Math.max(
    0,
    Math.round(item.durationSeconds * (1 - progress / 100)),
  )
  if (seconds === 0) return "Almost done"
  return seconds < 60
    ? `${seconds} sec left`
    : `${Math.ceil(seconds / 60)} min left`
}

export function CinemaCard({ item }: { item: CatalogItem }) {
  const progress =
    item.progress && Number.isFinite(item.progress)
      ? Math.max(0, Math.min(100, item.progress))
      : 0
  const episode = episodeLabel(item)
  const remaining = remainingLabel(item, progress)
  const resume =
    item.type === "sports"
      ? `/sports/${item.id}/watch`
      : item.type === "episode"
        ? `/watch/episodes/${item.id}`
        : `/watch/${item.id}`
  return (
    <article
      className="home-tile"
      data-content-id={item.id}
      data-content-type={item.type}
    >
      <Link
        className="home-tile-link"
        to={resume}
        aria-label={[`Resume ${item.title}`, episode, remaining]
          .filter(Boolean)
          .join(", ")}
      >
        <Artwork first={item.landscapeThumbnail} alternate={item.thumbnail} />
        <span className="home-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 4a1 1 0 0 1 1.5-.9l13 8a1 1 0 0 1 0 1.8l-13 8A1 1 0 0 1 6 20Z" />
          </svg>
        </span>
      </Link>
      <div className="home-caption">
        <h3>
          {item.type === "episode" ? (
            item.title
          ) : (
            <Link to={contentPath(item)} title={item.title}>
              {item.title}
            </Link>
          )}
        </h3>
        <div className="home-time">
          <svg
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 6v6l4 2" />
          </svg>
          {episode && <span>{episode} · </span>}
          {remaining}
        </div>
      </div>
      <progress
        className="media-progress"
        max={100}
        value={progress}
        aria-label={`${item.title}: ${Math.round(progress)}% watched`}
      />
      <CardActions item={item} />
    </article>
  )
}

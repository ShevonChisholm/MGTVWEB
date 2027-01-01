import { CreatePlaylistDialog } from "./CreatePlaylistDialog"
import { MusicQuickPlay } from "./MusicQuickPlay"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useLocation, useSearchParams } from "react-router"
import { SessionDialog } from "@/components/shared/SessionDialog"
import { Button, ButtonLink } from "@/components/ui/Button"
import { useMusicAudio } from "@/context/MusicAudioContext"
import { musicItem, useMusic, type ApiMusic } from "@/context/MusicContext"
import { usePlaylists } from "@/context/PlaylistContext"
import { useSaved } from "@/context/SavedContext"
import { useCatalog } from "@/hooks/useCatalog"
import { contentPath } from "@/data/mockContent"
import { connectedAuth, customerApi } from "@/lib/customerAuth"
import { libraryPath } from "@/lib/musicLibrary"
import { audioClock } from "@/lib/audioPlayer"
import { MusicSearchBar } from "./MusicSearch"
import { useNowPlayingPanel, useLibrarySidebar } from "./useMusicPanels"
import "./music-workspace.css"

function PanelIcon({ kind }: { kind: "library" | "playing" | "close" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "library" ? (
        <path d="M4 5v14M9 5v14M14 5l5 14" />
      ) : kind === "close" ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : (
        <path d="M4 9h2v6H4zM9 5h2v14H9zM14 8h2v8h-2zM19 10h1v4h-1z" />
      )}
    </svg>
  )
}

function Cover({ src }: { src?: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  return (
    <span className="riddim-cover">
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden="true">♪</span>
      )}
    </span>
  )
}

function MusicRow({
  title,
  detail,
  artwork,
  to,
  onNavigate,
}: {
  title: string
  detail: string
  artwork?: string | null
  to: string
  onNavigate?: () => void
}) {
  return (
    <Link className="riddim-row" to={to} onClick={onNavigate}>
      <Cover src={artwork} />
      <span className="riddim-row-copy">
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
    </Link>
  )
}

type PersonalPlaylist = {
  id: string
  title: string
  playlistKind: "audio" | "video"
  coverUrl?: string
}

type LibraryActions = { onNavigate?: () => void; onCreate: () => void }
function ConnectedLibrary({ onNavigate, onCreate }: LibraryActions) {
  const music = useMusic()
  const profileId = music.session?.activeProfileId

  const [state, setState] = useState<{
    playlists?: PersonalPlaylist[]
    releases?: ApiMusic[]
    playlistError?: boolean
    releaseError?: boolean
  }>({})
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!profileId) return
    let current = true
    void customerApi("/my-playlists?limit=50", "GET", undefined, {
      "X-Profile-Context": profileId,
    }).then(
      (page) => {
        if (current) setState((s) => ({ ...s, playlists: page.items }))
      },
      () => {
        if (current) setState((s) => ({ ...s, playlistError: true }))
      },
    )
    void customerApi("/music?saved=true&limit=100", "GET", undefined, {
      "X-Profile-Context": profileId,
    }).then(
      (page) => {
        if (current) setState((s) => ({ ...s, releases: page.items }))
      },
      () => {
        if (current) setState((s) => ({ ...s, releaseError: true }))
      },
    )
    return () => {
      current = false
    }
  }, [profileId, retry])
  const [filter, setFilter] = useState<"All" | "Playlists" | "Saved" | "Liked">(
    "All",
  )
  const [query, setQuery] = useState("")
  const [alphabetical, setAlphabetical] = useState(false)
  const library = new Map<string, ApiMusic>()
  for (const release of [...(state.releases ?? []), ...music.items]) {
    const old = library.get(release.id)
    if (
      !old ||
      (old.preference?.version ?? 0) <= (release.preference?.version ?? 0)
    )
      library.set(release.id, release)
  }
  const playlists = (state.playlists ?? []).map((p) => ({
    title: p.title,
    detail: p.playlistKind === "audio" ? "Track playlist" : "Video playlist",
    artwork: p.coverUrl,
    to: libraryPath("playlists", p.id, true),
  }))
  const releases = [...library.values()]
    .filter((item) => {
      const preference = music.preference(item)
      return filter === "Liked"
        ? preference.liked
        : filter === "Saved"
          ? preference.saved
          : preference.saved || preference.liked
    })
    .map((item) => ({
      title: item.title,
      detail: item.artist,
      artwork: item.artwork.portraitUrl || item.artwork.landscapeUrl,
      to: contentPath(musicItem(item)),
    }))
  const rows = (
    filter === "Playlists"
      ? playlists
      : filter === "All"
        ? [...playlists, ...releases]
        : releases
  ).filter((row) =>
    (row.title + " " + row.detail)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  if (alphabetical) rows.sort((a, b) => a.title.localeCompare(b.title))
  const busy =
    (!state.playlists && !state.playlistError) ||
    (!state.releases && !state.releaseError)
  return (
    <>
      <div className="riddim-group riddim-shelf">
        <div className="riddim-shelf-tools">
          <button type="button" className="riddim-create" onClick={onCreate}>
            <span aria-hidden="true">＋</span> Create playlist
          </button>
          <button
            type="button"
            aria-label="Sort library alphabetically"
            title="Sort A–Z"
            aria-pressed={alphabetical}
            onClick={() => setAlphabetical((value) => !value)}
          >
            A–Z
          </button>
        </div>
        <input
          type="search"
          aria-label="Search your music"
          placeholder="Search your library"
          maxLength={120}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div
          role="group"
          aria-label="Filter your music"
          className="riddim-shelf-tabs"
        >
          {(["All", "Playlists", "Saved", "Liked"] as const).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        {rows.map((row) => (
          <MusicRow key={row.to} {...row} onNavigate={onNavigate} />
        ))}
        {!busy &&
          !rows.length &&
          !state.releaseError &&
          !state.playlistError && (
            <p role="status">
              {query.trim()
                ? "No matches in your library."
                : filter === "Playlists"
                  ? "Your playlists will appear here."
                  : filter === "Liked"
                    ? "Like a track or video to find it here."
                    : "Save your favourite tracks and videos here."}
            </p>
          )}
        <Link
          className="riddim-text-link"
          to="/music?view=playlists#music-catalog"
          onClick={onNavigate}
        >
          All playlists <span aria-hidden="true">›</span>
        </Link>
        <Link className="riddim-text-link" to="/my-list" onClick={onNavigate}>
          My List <span aria-hidden="true">›</span>
        </Link>
      </div>
      {busy && (
        <p className="riddim-panel-note" role="status">
          Loading your music…
        </p>
      )}
      {(state.playlistError || state.releaseError) && (
        <div className="riddim-panel-note" role="status">
          Part of your library couldn’t load.{" "}
          <button
            type="button"
            className="riddim-text-link"
            onClick={() => {
              setState({})
              setRetry((n) => n + 1)
            }}
          >
            Try again
          </button>
        </div>
      )}
    </>
  )
}

function PrototypeLibrary({ onNavigate }: { onNavigate?: () => void }) {
  const { playlists } = usePlaylists()
  const { saved } = useSaved()
  const { tracks, musicVideos } = useCatalog()
  return (
    <div className="riddim-group">
      {playlists
        .filter((p) => p.isOwn)
        .slice(0, 5)
        .map((p) => (
          <MusicRow
            key={p.id}
            title={p.name}
            detail="Personal playlist"
            artwork={p.coverImage}
            to={`/music/playlist/${p.id}`}
            onNavigate={onNavigate}
          />
        ))}
      {[...tracks, ...musicVideos]
        .filter((item) => saved.has(item.id))
        .slice(0, 5)
        .map((item) => (
          <MusicRow
            key={item.id}
            title={item.title}
            detail={item.artist ?? "Saved music"}
            artwork={item.thumbnail}
            to={contentPath(item)}
            onNavigate={onNavigate}
          />
        ))}
      <Link className="riddim-text-link" to="/my-list" onClick={onNavigate}>
        Open My List <span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}

function ResumeButton({ label }: { label: string }) {
  const audio = useMusicAudio()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const action = async () => {
    setBusy(true)
    setError("")
    try {
      await audio.resumeListening(audio.saved?.otherSession || audio.handoff)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Listening could not resume.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Button size="sm" disabled={busy} onClick={() => void action()}>
        {busy ? "Opening…" : label}
      </Button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}

function YourMusic({ onNavigate, onCreate }: LibraryActions) {
  const music = useMusic()
  const audio = useMusicAudio()
  const location = useLocation()
  const returnTo = encodeURIComponent(location.pathname + location.search)
  const recent = audio.saved?.current
  const canResume = !!recent && !audio.activeItem
  return (
    <>
      {recent && (
        <div className="riddim-group riddim-resume">
          <h3>Continue Listening</h3>
          <MusicRow
            title={recent.title}
            detail={
              recent.progress &&
              !recent.progress.completed &&
              recent.progress.seconds > 0
                ? `${recent.artist} · ${audioClock(recent.progress.seconds)} saved`
                : recent.artist
            }
            artwork={recent.artwork.portraitUrl}
            to="/music/player"
            onNavigate={onNavigate}
          />
          {canResume && (
            <ResumeButton
              key={music.audience}
              label={
                audio.saved?.otherSession || audio.handoff
                  ? "Continue here"
                  : "Resume"
              }
            />
          )}
        </div>
      )}
      {connectedAuth && music.session?.activeProfileId ? (
        <ConnectedLibrary
          key={music.audience}
          onNavigate={onNavigate}
          onCreate={onCreate}
        />
      ) : connectedAuth && music.profileRequired ? (
        <div className="riddim-group">
          <p>Choose a profile to open your music library.</p>
          <ButtonLink
            size="sm"
            to={`/profiles?returnTo=${returnTo}`}
            onClick={onNavigate}
          >
            Choose profile
          </ButtonLink>
        </div>
      ) : connectedAuth ? (
        <div className="riddim-group">
          <p>
            Sign in to save tracks, build playlists and pick up where you left
            off.
          </p>
          <ButtonLink
            size="sm"
            variant="outline"
            to={`/auth/sign-in?returnTo=${returnTo}`}
            onClick={onNavigate}
          >
            Sign in
          </ButtonLink>
        </div>
      ) : (
        <PrototypeLibrary onNavigate={onNavigate} />
      )}
      {connectedAuth && !music.session && (
        <nav className="riddim-group" aria-label="Music shortcuts">
          <h3>Explore</h3>
          <Link
            className="riddim-text-link"
            to="/music?view=artists#music-catalog"
            onClick={onNavigate}
          >
            Artists <span aria-hidden="true">›</span>
          </Link>
          <Link
            className="riddim-text-link"
            to="/music?view=tracks#music-catalog"
            onClick={onNavigate}
          >
            Tracks <span aria-hidden="true">›</span>
          </Link>
          <Link
            className="riddim-text-link"
            to="/music?view=albums#music-catalog"
            onClick={onNavigate}
          >
            Albums <span aria-hidden="true">›</span>
          </Link>
          <Link
            className="riddim-text-link"
            to="/music?view=playlists#music-catalog"
            onClick={onNavigate}
          >
            Playlists <span aria-hidden="true">›</span>
          </Link>
        </nav>
      )}
    </>
  )
}

function NowPlaying({ onNavigate }: { onNavigate?: () => void }) {
  const audio = useMusicAudio()
  const music = useMusic()
  const current = audio.activeItem ?? audio.saved?.current
  const suggestions = music.items
    .filter(
      (item) =>
        item.kind === "track" && (music.session || item.previewAvailable),
    )
    .slice(0, 5)
  const saved = audio.saved
  const upNext =
    saved && !audio.activePreview && current?.id === saved.current?.id
      ? saved.queueIds.slice(saved.index + 1)
      : []
  const byId = new Map(music.items.map((item) => [item.id, item]))
  const known = upNext.slice(0, 5).flatMap((id) => {
    const item = byId.get(id)
    return item ? [item] : []
  })
  return current ? (
    <>
      <div className="riddim-current">
        <Cover
          key={current.id}
          src={current.artwork.portraitUrl || current.artwork.landscapeUrl}
        />
        <p className="riddim-kicker">
          {audio.activeItem
            ? audio.activePreview
              ? "Track preview"
              : audio.isPlaying
                ? "Playing now"
                : "Paused"
            : "Continue Listening"}
        </p>
        <h3>
          <Link to={contentPath(musicItem(current))} onClick={onNavigate}>
            {current.title}
          </Link>
        </h3>
        <p>
          {current.artist}
          {current.album ? ` · ${current.album}` : ""}
        </p>
        {!audio.activeItem && (
          <ResumeButton
            key={music.audience}
            label={
              saved?.otherSession || audio.handoff
                ? "Continue here"
                : "Resume listening"
            }
          />
        )}
      </div>
      {upNext.length > 0 && (
        <div className="riddim-group">
          <h3>Up Next</h3>
          {known.map((item) => (
            <MusicRow
              key={item.id}
              title={item.title}
              detail={item.artist}
              artwork={item.artwork.portraitUrl}
              to={contentPath(musicItem(item))}
              onNavigate={onNavigate}
            />
          ))}
          {upNext.length > known.length && (
            <p>{upNext.length - known.length} more in the queue</p>
          )}
        </div>
      )}
      {!audio.activePreview && connectedAuth && (
        <Link
          className="riddim-text-link"
          to="/music/player"
          onClick={onNavigate}
        >
          Open listening session <span aria-hidden="true">›</span>
        </Link>
      )}
    </>
  ) : (
    <div className="riddim-panel-empty">
      {audio.restoring ? (
        <p role="status">Restoring your session…</p>
      ) : (
        <>
          {audio.restorationError && (
            <p role="status">{audio.restorationError}</p>
          )}
          <p className="riddim-kicker">
            {music.session ? "Start listening" : "Track previews"}
          </p>
          {suggestions.map((track) => (
            <div className="riddim-pick" key={track.id}>
              <MusicRow
                title={track.title}
                detail={track.artist}
                artwork={track.artwork.portraitUrl}
                to={contentPath(musicItem(track))}
                onNavigate={onNavigate}
              />
              <MusicQuickPlay item={track} queue={suggestions} />
            </div>
          ))}
        </>
      )}
      <Link
        className="riddim-text-link"
        to="/music?view=tracks#music-catalog"
        onClick={onNavigate}
      >
        Browse tracks <span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}

export function MusicWorkspace({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const libraryTrigger = useRef<HTMLButtonElement>(null)
  const playingTrigger = useRef<HTMLButtonElement>(null)
  const desktop = useLibrarySidebar()
  const {
    wide,
    open: playingOpen,
    toggleSearch,
  } = useNowPlayingPanel(params.toString())
  const music = useMusic()
  const [mobileLibraryOpen, setMobileLibraryOpen] = useState(false)
  const [creatingFor, setCreatingFor] = useState<string>()
  const create = () => {
    setMobileLibraryOpen(false)
    setCreatingFor(music.audience)
  }
  const [libraryOpen, setLibraryOpen] = useState(true)
  const side = libraryOpen && desktop
  const right = playingOpen && wide
  const libraryDrawer = mobileLibraryOpen && !desktop && !playingOpen
  useEffect(() => {
    if (desktop || playingOpen) setMobileLibraryOpen(false)
  }, [desktop, playingOpen])
  const togglePlaying = () =>
    setParams(toggleSearch, {
      replace: true,
      preventScrollReset: true,
    })
  return (
    <div className="riddim-workspace" data-library={side} data-playing={right}>
      <div className="riddim-toolbar" aria-label="Music workspace controls">
        <button
          type="button"
          ref={libraryTrigger}
          aria-expanded={side || libraryDrawer}
          onClick={() => {
            if (playingOpen && !wide) togglePlaying()
            if (desktop) setLibraryOpen(!side)
            else setMobileLibraryOpen(!libraryDrawer)
          }}
        >
          <PanelIcon kind="library" /> Your Music
        </button>
        <MusicSearchBar />
        <button
          type="button"
          ref={playingTrigger}
          aria-expanded={playingOpen}
          onClick={() => {
            if (!desktop) setMobileLibraryOpen(false)
            togglePlaying()
          }}
        >
          <PanelIcon kind="playing" /> Now Playing
        </button>
      </div>
      {side && (
        <aside className="riddim-panel riddim-library" aria-label="Your Music">
          <div className="riddim-panel-head">
            <h2>
              <PanelIcon kind="library" /> Your Music
            </h2>
            <button
              type="button"
              title="Collapse Your Music"
              aria-label="Collapse Your Music"
              onClick={() => {
                setLibraryOpen(false)
                libraryTrigger.current?.focus()
              }}
            >
              <PanelIcon kind="close" />
            </button>
          </div>
          <YourMusic onCreate={create} />
        </aside>
      )}
      <div className="riddim-center">{children}</div>
      {right && (
        <aside className="riddim-panel riddim-playing" aria-label="Now Playing">
          <div className="riddim-panel-head">
            <h2>
              <PanelIcon kind="playing" /> Now Playing
            </h2>
            <button
              type="button"
              title="Close Now Playing"
              aria-label="Close Now Playing"
              onClick={() => {
                togglePlaying()
                playingTrigger.current?.focus()
              }}
            >
              <PanelIcon kind="close" />
            </button>
          </div>
          <NowPlaying />
        </aside>
      )}
      {music.session?.activeProfileId && creatingFor === music.audience && (
        <CreatePlaylistDialog
          key={creatingFor}
          onClose={() => setCreatingFor(undefined)}
        />
      )}
      {libraryDrawer && (
        <SessionDialog
          title="Your Music"
          placement="drawer"
          onClose={() => setMobileLibraryOpen(false)}
        >
          <div className="riddim-drawer">
            <YourMusic
              onCreate={create}
              onNavigate={() => setMobileLibraryOpen(false)}
            />
          </div>
        </SessionDialog>
      )}
      {playingOpen && !wide && (
        <SessionDialog
          title="Now Playing"
          placement="drawer"
          onClose={() => togglePlaying()}
        >
          <div className="riddim-drawer">
            <NowPlaying />
          </div>
        </SessionDialog>
      )}
    </div>
  )
}

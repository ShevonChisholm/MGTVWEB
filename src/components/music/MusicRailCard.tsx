import { MusicQuickPlay } from "./MusicQuickPlay"
import type { ApiMusic } from "@/context/MusicContext"
import { Link } from "react-router"
import { MusicArtwork } from "./MusicArtwork"
import PlaylistArtwork from "./PlaylistArtwork"

type PlaylistCover = {
  coverUrl?: string
  previewArtwork?: string[]
  itemCount?: number
  playlistKind?: "audio" | "video"
}

export function MusicRailCard({
  title,
  detail,
  to,
  artwork,
  playlist,
  label,
  note,
  track,
  queue,
  portrait,
}: {
  title: string
  detail?: string
  to: string
  artwork?: string
  playlist?: PlaylistCover
  label?: string
  note?: string
  track?: ApiMusic
  queue?: ApiMusic[]
  portrait?: boolean
}) {
  return (
    <article className="riddim-rail-card" data-portrait={portrait}>
      <Link to={to} className="riddim-rail-card-link">
        <div className="riddim-rail-cover">
          {playlist ? (
            <PlaylistArtwork item={playlist} />
          ) : (
            <MusicArtwork
              key={artwork}
              src={artwork}
              label="Artwork unavailable"
            />
          )}
          {label && <span className="riddim-rail-label">{label}</span>}
        </div>
        <h3 className="riddim-rail-title">{title}</h3>
        {detail && <p className="riddim-rail-detail">{detail}</p>}
        {note && <p className="riddim-rail-note">{note}</p>}
      </Link>
      {track && <MusicQuickPlay item={track} queue={queue} />}
    </article>
  )
}

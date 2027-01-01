import { useSearchParams } from "react-router"
import { MusicRailCard } from "./MusicRailCard"
import { RailViewport } from "@/components/home/RailViewport"
import { usePlaylists } from "@/context/PlaylistContext"
import { useMusic } from "@/context/MusicContext"
import { libraryPath, useLibraryPage } from "@/lib/musicLibrary"
import { connectedAuth } from "@/lib/customerAuth"
import { contentPath, type ContentItem } from "@/data/mockContent"
import type { ReactNode } from "react"

type LibraryPreview = {
  id: string
  title: string
  coverUrl?: string
  previewArtwork?: string[]
  itemCount?: number
  playlistKind?: "audio" | "video"
  artistName?: string
  releaseYear?: number
}

function MusicRail({
  title,
  view,
  children,
}: {
  title: string
  view: string
  children: ReactNode[]
}) {
  const [params] = useSearchParams()
  const next = new URLSearchParams(params)
  next.set("view", view)
  if (!children.length) return null
  return (
    <div className="riddim-discovery-rail">
      <RailViewport
        title={title}
        format="artist"
        seeAllHref={"?" + next + "#music-catalog"}
        contained
      >
        {children}
      </RailViewport>
    </div>
  )
}

export function MusicBrowseRails({
  tracks,
  videos,
  artists,
}: {
  tracks: ContentItem[]
  videos: ContentItem[]
  artists: ContentItem[]
}) {
  const { playlists } = usePlaylists()
  const { audience, profileRequired, busy } = useMusic()
  return (
    <BrowseByAudience
      key={audience}
      tracks={tracks}
      videos={videos}
      artists={artists}
      playlists={playlists}
      enabled={!profileRequired && !busy}
    />
  )
}

function BrowseByAudience({
  tracks,
  videos,
  artists,
  playlists,
  enabled,
}: {
  tracks: ContentItem[]
  videos: ContentItem[]
  artists: ContentItem[]
  playlists: ReturnType<typeof usePlaylists>["playlists"]
  enabled: boolean
}) {
  const library = useMusic()
  const byId = new Map(
    library.items.filter((r) => r.kind === "track").map((r) => [r.id, r]),
  )
  const queue = tracks.slice(0, 10).flatMap((item) => byId.get(item.id) ?? [])
  const albums = useLibraryPage("/albums?limit=10", enabled)
  const collections = useLibraryPage("/playlists?limit=10", enabled)
  return (
    <div className="riddim-browse-rails">
      <MusicRail title="Music videos" view="videos">
        {videos.slice(0, 10).map((item) => (
          <MusicRailCard
            key={item.id}
            title={item.title}
            detail={item.artist}
            artwork={item.thumbnail || item.landscapeThumbnail}
            to={contentPath({ ...item, type: "musicVideo" })}
          />
        ))}
      </MusicRail>
      <MusicRail title="Tracks to discover" view="tracks">
        {tracks.slice(0, 10).map((item) => (
          <MusicRailCard
            key={item.id}
            title={item.title}
            detail={item.artist}
            artwork={item.thumbnail}
            track={byId.get(item.id)}
            queue={queue}
            to={contentPath({ ...item, type: "track" })}
          />
        ))}
      </MusicRail>
      <MusicRail title="Playlists" view="playlists">
        {connectedAuth
          ? (collections.data?.items ?? []).map((item: LibraryPreview) => (
              <MusicRailCard
                key={item.id}
                title={item.title}
                detail={
                  item.playlistKind === "video"
                    ? "Video playlist"
                    : "Track playlist"
                }
                playlist={item}
                to={libraryPath("playlists", item.id)}
              />
            ))
          : playlists.slice(0, 10).map((item) => (
              <MusicRailCard
                key={item.id}
                title={item.name}
                detail={
                  item.kind === "video" ? "Video playlist" : "Track playlist"
                }
                playlist={{
                  coverUrl: item.coverImage,
                  itemCount: item.itemIds.length,
                  playlistKind: item.kind,
                }}
                to={libraryPath("playlists", item.id)}
              />
            ))}
      </MusicRail>
      <MusicRail title="Behind the Sound" view="artists">
        {artists.slice(0, 10).map((item) => (
          <MusicRailCard
            key={item.id}
            title={item.title}
            portrait
            detail={item.genre}
            artwork={item.thumbnail}
            to={contentPath({ ...item, type: "artist" })}
          />
        ))}
      </MusicRail>
      <MusicRail title="Albums" view="albums">
        {(albums.data?.items ?? []).map((item: LibraryPreview) => (
          <MusicRailCard
            key={item.id}
            title={item.title}
            detail={
              item.artistName ||
              (item.releaseYear ? String(item.releaseYear) : "Album")
            }
            artwork={item.coverUrl}
            to={libraryPath("albums", item.id)}
          />
        ))}
      </MusicRail>
    </div>
  )
}

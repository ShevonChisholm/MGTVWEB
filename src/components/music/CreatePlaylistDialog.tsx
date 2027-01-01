import { useRef, useState } from "react"
import { useNavigate } from "react-router"
import { libraryPath, libraryRequest } from "@/lib/musicLibrary"
import { useMusic } from "@/context/MusicContext"
import { Button } from "@/components/ui/Button"
import { SessionDialog } from "@/components/shared/SessionDialog"

export function CreatePlaylistDialog({ onClose }: { onClose: () => void }) {
  const { session } = useMusic()
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [title, setTitle] = useState(""),
    [format, setFormat] = useState("audio")
  const navigate = useNavigate()
  const createKey = useRef<{ body: string; key: string } | null>(null)
  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    setError("")
    try {
      const body = {
        title: title.trim(),
        description: "",
        playlistKind: format,
        musicIds: [],
      }
      const serialized = JSON.stringify(body)
      if (createKey.current?.body !== serialized)
        createKey.current = { body: serialized, key: crypto.randomUUID() }
      const r = await libraryRequest(
        "/my-playlists",
        session,
        "POST",
        body,
        undefined,
        createKey.current!.key,
      )
      onClose()
      navigate(libraryPath("playlists", r.id, true))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SessionDialog title="Create playlist" onClose={onClose}>
      <form onSubmit={(e) => void create(e)} className="space-y-5">
        <label className="block">
          Playlist name
          <input
            className="mt-2 w-full rounded-lg border border-text-muted/30 bg-bg-elevated p-3"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="block">
          Format
          <select
            className="mt-2 w-full rounded-lg bg-bg-elevated p-3"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="audio">Tracks</option>
            <option value="video">Music videos</option>
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy || !title.trim()}>
          Create playlist
        </Button>
      </form>
    </SessionDialog>
  )
}

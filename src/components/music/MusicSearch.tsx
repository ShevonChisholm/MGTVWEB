import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router"
import DiscoveryCard from "@/components/search/DiscoveryCard"
import { MediaCard } from "@/components/home/MediaCard"
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton"
import { useDiscovery } from "@/lib/connectedDiscovery"
import { connectedAuth } from "@/lib/customerAuth"
import type { HomepageEntry } from "@/lib/homepage"
import type { ContentItem } from "@/data/mockContent"

const musicKinds = [
  { id: "music", label: "Tracks & videos" },
  { id: "artist", label: "Artists" },
  { id: "album", label: "Albums" },
  { id: "playlist", label: "Playlists" },
]

export function MusicSearchBar() {
  const [params, setParams] = useSearchParams()
  const query = params.get("musicQuery") ?? ""
  const [input, setInput] = useState(query)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => setInput(query), [query])

  function search(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set("musicQuery", value)
    else {
      next.delete("musicQuery")
      next.delete("musicKind")
    }
    setParams(next, { preventScrollReset: true })
  }

  return (
    <form
      className="riddim-search"
      role="search"
      aria-label="Music catalog"
      onSubmit={(event) => {
        event.preventDefault()
        const term = input.trim()
        if (term === query && term)
          document.getElementById("riddim-search-results")?.focus()
        else search(term)
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" strokeLinecap="round" />
      </svg>
      <input
        ref={field}
        type="search"
        aria-label="Search Music"
        placeholder="Search Music"
        maxLength={120}
        value={input}
        onChange={(event) => setInput(event.target.value)}
      />
      {query && (
        <button
          type="button"
          className="riddim-search-clear"
          aria-label="Clear music search"
          onClick={() => {
            setInput("")
            search("")
            field.current?.focus()
          }}
        >
          ×
        </button>
      )}
      <button type="submit">Search</button>
    </form>
  )
}

export function MusicSearchResults({
  query,
  samples,
}: {
  query: string
  samples: ContentItem[]
}) {
  const [params, setParams] = useSearchParams()
  const heading = useRef<HTMLHeadingElement>(null)
  const kind =
    musicKinds.find((item) => item.id === params.get("musicKind")) ??
    musicKinds[0]
  const request = new URLSearchParams({ q: query, kind: kind.id, limit: "24" })
  const state = useDiscovery(request.toString())
  const items = (state.data?.items ?? []) as HomepageEntry[]
  const term = query.toLowerCase()
  const local = connectedAuth
    ? []
    : samples.filter(
        (item) =>
          (kind.id === "artist"
            ? item.type === "artist"
            : item.type === "track" || item.type === "musicVideo") &&
          [item.title, item.artist, item.genre].some((value) =>
            value?.toLowerCase().includes(term),
          ),
      )
  useEffect(() => {
    heading.current?.focus()
  }, [query])

  return (
    <section
      className="riddim-search-results"
      aria-labelledby="riddim-search-results"
    >
      <h2
        id="riddim-search-results"
        ref={heading}
        tabIndex={-1}
        className="font-display text-3xl"
      >
        Results for “{query}”
      </h2>
      <div
        className="riddim-formats"
        role="group"
        aria-label="Music search categories"
      >
        {(connectedAuth ? musicKinds : musicKinds.slice(0, 2)).map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={kind.id === item.id}
            onClick={() => {
              const next = new URLSearchParams(params)
              next.set("musicKind", item.id)
              setParams(next, { preventScrollReset: true })
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {state.profileRequired ? (
        <Link
          className="riddim-text-link"
          to={"/profiles?returnTo=" + encodeURIComponent("/music?" + params)}
        >
          Choose a profile to search
        </Link>
      ) : state.loading ? (
        <LoadingSkeleton label="Finding music…" count={4} />
      ) : state.error ? (
        <div role="alert">
          <p>{state.error}</p>
          <button
            type="button"
            className="riddim-text-link"
            onClick={state.retry}
          >
            Try again
          </button>
        </div>
      ) : items.length || local.length ? (
        <div className="riddim-search-grid">
          {items.map((entry) => (
            <DiscoveryCard key={entry.kind + entry.id} entry={entry} />
          ))}
          {local.map((item) => (
            <MediaCard key={item.id} item={item} fluid />
          ))}
        </div>
      ) : (
        <p role="status" className="text-text-secondary">
          No matches in {kind.label.toLowerCase()}. Try another term or
          category.
        </p>
      )}
      {state.data?.nextCursor && (
        <Link
          className="riddim-text-link"
          to={"/search?" + new URLSearchParams({ q: query, kind: kind.id })}
        >
          Open all {kind.label.toLowerCase()} results{" "}
          <span aria-hidden="true">›</span>
        </Link>
      )}
    </section>
  )
}

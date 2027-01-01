import { useEffect, useState } from "react"

function useMediaMatch(query: string) {
  const [matched, setMatched] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  )
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatched(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [query])
  return matched
}

export function useNowPlayingPanel(search: string) {
  const wide = useMediaMatch("(min-width: 80rem)")
  const params = new URLSearchParams(search)
  const choice = params.get("panel")
  // On wide screens the queue is part of the workspace. Narrow screens only open it on request.
  const open = choice === "playing" || (wide && choice !== "closed")
  if (open) params.set("panel", "closed")
  else params.set("panel", "playing")
  return { wide, open, toggleSearch: params.toString() }
}

export function useLibrarySidebar() {
  return useMediaMatch("(min-width: 64rem)")
}

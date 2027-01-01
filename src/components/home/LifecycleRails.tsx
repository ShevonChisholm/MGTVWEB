import { useHomeStartupReady } from "@/lib/homeStartup";
import { RailViewport } from "./RailViewport";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  useCustomerSession,
  customerApi,
  connectedAuth,
} from "@/lib/customerAuth";
import { homepageItem } from "@/lib/homepage";
import { MarqueeCard, type ReleaseEntry } from "./HomeRailCards";
import { MediaCard } from "./MediaCard";
import {
  LoadingSkeleton,
  ErrorState,
} from "@/components/shared/LoadingSkeleton";
export function useLifecycle(path: string) {
  const startupReady = useHomeStartupReady();
  const auth = useCustomerSession(),
    scope =
      path +
      ":" +
      (auth.session?.activeProfileId ??
        (auth.session ? "profile-required" : "guest"));
  const [state, setState] = useState<{
      scope: string;
      data: any;
      error: string;
      loading: boolean;
    }>({ scope: "", data: null, error: "", loading: true }),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!connectedAuth || auth.loading || !startupReady) return;
    let active = true;
    const abort = new AbortController();
    if (auth.error || (auth.session && !auth.session.activeProfileId)) {
      setState({ scope, data: null, error: auth.error ?? "", loading: false });
      return;
    }
    const load = async () => {
      try {
        const data = auth.session
          ? await customerApi("/lifecycle/" + path)
          : await fetch("/api/v1/catalog/lifecycle/" + path, {
              credentials: "include",
              cache: "no-store",
              signal: abort.signal,
            }).then(async (r) => {
              const b = await r.json();
              if (!r.ok)
                throw Error(b.message ?? "The lineup could not be loaded.");
              return b;
            });
        if (active) setState({ scope, data, error: "", loading: false });
      } catch (e) {
        if (active && !(e instanceof Error && e.name === "AbortError"))
          setState({
            scope,
            data: null,
            error:
              e instanceof Error
                ? e.message
                : "The lineup could not be loaded.",
            loading: false,
          });
      }
    };
    setState({ scope, data: null, error: "", loading: true });
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60000);
    return () => {
      active = false;
      abort.abort();
      clearInterval(timer);
    };
  }, [scope, auth.loading, auth.error, revision, startupReady]);
  return {
    ...(state.scope === scope
      ? state
      : { data: null, error: "", loading: true }),
    profileRequired: !!auth.session && !auth.session.activeProfileId,
    retry: () => setRevision((v) => v + 1),
  };
}
const labels: Record<string, [string, string]> = {
  "new-releases": ["New Releases", "Fresh stories. New favourites."],
  "coming-soon": ["Coming Soon", "Your next MGTV moment is on the way."],
  "watch-again": ["Watch Again", "Some stories deserve another round."],
  "leaving-soon": ["Leaving Soon", "Make time for one more watch."],
};
const day = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function LifecycleRail({ section, home }: { section: any; home: boolean }) {
  const [title, description] = labels[section.kind];
  if (
    home &&
    (section.kind === "new-releases" || section.kind === "coming-soon")
  ) {
    const upcoming = section.kind === "coming-soon";
    return (
      <RailViewport
        title={title}
        format={upcoming ? "landscape" : "poster"}
        homeStyle="marquee"
      >
        {section.items.map((entry: ReleaseEntry) => (
          <MarqueeCard
            key={entry.kind + entry.id}
            entry={entry}
            upcoming={upcoming}
          />
        ))}
      </RailViewport>
    );
  }
  const format = section.items.every(
    (entry: any) => entry.kind === "music" && !entry.content.teaser,
  )
    ? "music"
    : "landscape";
  return (
    <RailViewport title={title} description={description} format={format}>
      {section.items.map((entry: any) => (
        <div
          key={entry.kind + entry.id}
          className="mgtv-rail-item flex shrink-0 snap-start flex-col gap-2"
        >
          {entry.content.teaser ? (
            <Link
              to={entry.destination}
              className="lifecycle-teaser-card group flex flex-1 flex-col overflow-hidden rounded-[22px_0_22px_0] border border-white/5 bg-bg-surface"
            >
              <div className="rail-artwork relative aspect-video">
                <img
                  className="h-full w-full object-cover"
                  src={
                    entry.content.artwork.landscapeUrl ??
                    entry.content.artwork.portraitUrl
                  }
                  alt=""
                  loading="lazy"
                />
                <span className="absolute left-2 top-2 rounded bg-black/80 px-2 py-1 text-xs text-gold">
                  Coming Soon
                </span>
              </div>
              <div className="flex min-h-48 flex-1 flex-col gap-3 p-4">
                <h3 className="font-display text-xl leading-tight group-hover:text-gold">
                  {entry.content.title}
                </h3>
                <p className="mt-2 text-xs text-text-secondary">
                  Arrives {day(entry.content.releaseAt)}
                </p>
                <p className="mt-auto inline-flex min-h-11 items-center text-sm text-gold">
                  Take a first look ›
                </p>
              </div>
            </Link>
          ) : (
            <MediaCard item={homepageItem(entry)} fluid railFormat={format} />
          )}
          {entry.lifecycle.seasonFinale && (
            <span className="text-xs font-semibold text-gold">
              Season finale
            </span>
          )}
          {section.kind === "leaving-soon" && entry.lifecycle.leavesAt && (
            <span className="text-xs text-gold">
              Leaves {day(entry.lifecycle.leavesAt)}
            </span>
          )}
        </div>
      ))}
    </RailViewport>
  );
}
export default function LifecycleRails({
  surface = "home",
  afterNewReleases,
}: {
  surface?: string;
  afterNewReleases?: ReactNode;
}) {
  const state = useLifecycle("rails?surface=" + surface);
  if (!connectedAuth || state.profileRequired) return null;
  if (state.loading)
    return (
      <div className="mx-auto max-w-[1760px] px-6 py-6 md:px-8">
        <LoadingSkeleton
          label="Finding what’s new and what’s next…"
          count={4}
        />
      </div>
    );
  if (state.error)
    return (
      <div className="mx-auto max-w-[1760px] px-6 py-6 md:px-8">
        <ErrorState message={state.error} onRetry={state.retry} />
      </div>
    );
  return (
    <>
      {(state.data?.sections ?? []).map((s: any) => (
        <Fragment key={s.kind}>
          <LifecycleRail section={s} home={surface === "home"} />
          {s.kind === "new-releases" && afterNewReleases}
        </Fragment>
      ))}
    </>
  );
}

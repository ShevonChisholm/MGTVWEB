import { useHomeStartupReady } from "@/lib/homeStartup";
import { useEffect, useState } from "react";
import {
  customerApi,
  useCustomerSession,
  connectedAuth,
} from "@/lib/customerAuth";
type SponsoredCard = {
  id: string;
  headline: string;
  destinationUrl: string;
  imageUrl: string;
};

export function SponsoredCards({
  kind,
  targetId,
  visitId,
}: {
  kind: string;
  targetId: string;
  visitId?: string;
}) {
  const startupReady = useHomeStartupReady();
  const { session, loading, error } = useCustomerSession();
  const profileId = session?.activeProfileId;
  const canLoad = connectedAuth && startupReady && !loading && !error && (!session || !!profileId);
  const scope = JSON.stringify([kind, targetId, visitId, profileId ?? "guest"]);
  const [result, setResult] = useState<{ scope: string; items: SponsoredCard[] }>();
  useEffect(() => {
    if (!canLoad) return;
    let active = true;
    const abort = new AbortController();
    const params = new URLSearchParams({ kind, targetId });
    if (visitId) params.set("visitId", visitId);
    const query = "?" + params;
    const work = profileId
      ? customerApi("/advertising/cards" + query)
      : fetch("/api/v1/catalog/advertising/cards" + query, {
          cache: "no-store",
          signal: abort.signal,
        }).then(async (r) => {
          if (!r.ok) throw Error("Sponsored cards unavailable.");
          return r.json();
        });
    void work
      .then(({ items }: { items: SponsoredCard[] }) => {
        if (active) setResult({ scope, items });
      })
      .catch(() => {});
    return () => {
      active = false;
      abort.abort();
    };
  }, [canLoad, kind, targetId, visitId, profileId, scope]);
  if (!canLoad || result?.scope !== scope || !result.items.length) return null;
  const items = kind === "home" ? result.items.slice(0, 1) : result.items;
  return (
    <section
      aria-label="Sponsored"
      className="mx-auto my-8 max-w-[1760px] px-6 md:px-8"
    >
      <div className={kind === "home" ? "grid max-w-3xl" : "grid gap-5 md:grid-cols-2"}>
        {items.map((item) => (
          <a
            key={item.id}
            href={item.destinationUrl}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="group flex min-w-0 overflow-hidden rounded-xl border border-border bg-bg-surface"
          >
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              className="aspect-video w-2/5 object-cover"
            />
            <div className="min-w-0 p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-accent">
                Sponsored
              </span>
              <p className="mt-2 break-words font-display text-xl text-text-primary">
                {item.headline}
              </p>
              <span className="mt-3 inline-block text-xs text-text-secondary">
                Discover more ↗
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

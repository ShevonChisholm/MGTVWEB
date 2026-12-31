import { useEffect, useState } from "react";
import { customerApi } from "@/lib/customerAuth";
import { Text } from "@/components/ui/Text";
import { ButtonLink } from "@/components/ui/Button";
import PlanChangeNotice, { type UpcomingChange } from "./PlanChangeNotice";
import SubscriptionPayments, { type Payment } from "./SubscriptionPayments";
type AccessPeriod = {
  payment?: Payment;
  id: string;
  tierName: string;
  status: "active" | "scheduled" | "expired" | "revoked";
  startsAt: string;
  endsAt: string;
  accessActive: boolean;
};

type SubscriptionAccessState = {
  items: AccessPeriod[];
  upcomingPlans?: { id: string; name: string; upcoming: UpcomingChange }[];
  entitlements: { profileLimit: number; streamLimit?: number; maxVideoHeight: number; tierIds: string[] };
};

export function SubscriptionAccess() {
  const [revision, reload] = useState(0);
  const [state, setState] = useState<SubscriptionAccessState | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    async function refresh() {
      try {
        const value: SubscriptionAccessState = await customerApi("/subscriptions");
        if (!active) return;
        setState(value);
        setError("");
        const boundaries = value.items.flatMap((period) => {
          if (period.accessActive) return [Date.parse(period.endsAt)];
          return period.status === "scheduled" ? [Date.parse(period.startsAt)] : [];
        });
        for (const plan of value.upcomingPlans ?? [])
          boundaries.push(Date.parse(plan.upcoming.effectiveAt));
        const next = Math.min(...boundaries.filter(Number.isFinite));
        if (Number.isFinite(next)) {
          const delay = next - Date.now();
          // Use a bounded retry if the browser clock is ahead of the API clock.
          timer = window.setTimeout(refresh, delay < 0 ? 15000 : Math.min(2147483647, delay + 250));
        }
      } catch (error) {
        if (active)
          setError(error instanceof Error ? error.message : "Could not check subscription access.");
      }
    }
    void refresh();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [revision]);
  return (
    <section
      id="subscriptions"
      className="mb-8 rounded-2xl border border-text-muted/25 bg-bg-surface p-5 md:p-8"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold">
        Your access
      </p>
      <Text as="h2" className="text-2xl">
        Room for your kind of viewing
      </Text>
      {error ? (
        <p role="alert" className="mt-4 text-rose-300">
          {error}
        </p>
      ) : !state ? (
        <p role="status" className="mt-4 text-sm text-text-secondary">
          Checking subscription access…
        </p>
      ) : (
        <>
          <p className="mb-4 mt-3 text-sm text-text-secondary">
            {state.entitlements.profileLimit} profile
            {state.entitlements.profileLimit === 1 ? "" : "s"} · Up to{" "}
            {state.entitlements.maxVideoHeight === 2160
              ? "4K"
              : state.entitlements.maxVideoHeight + "p"}{" "}
            where a matching video is available
            {state.entitlements.streamLimit !== undefined &&
              ` · ${state.entitlements.streamLimit} simultaneous ${state.entitlements.streamLimit === 1 ? "stream" : "streams"}`}
          </p>
          {state.items
            .filter(
              (item) => item.accessActive || item.status === "scheduled",
            )
            .map((item) => (
              <div
                key={item.id}
                className="mb-3 rounded-lg border border-gold/30 p-4"
              >
                <strong className="text-gold">{item.tierName}</strong>
                <p className="mt-1 text-sm text-text-secondary">
                  {item.status === "scheduled"
                    ? "Starts " +
                      new Date(item.startsAt).toLocaleDateString("en-GB",{timeZone:"America/Jamaica",dateStyle:"medium"}) +
                      " · ends "
                    : "Active until "}
                  {new Date(item.endsAt).toLocaleDateString("en-GB",{timeZone:"America/Jamaica",dateStyle:"medium"})}
                </p>
              </div>
            ))}
          {state.entitlements.tierIds.length === 0 && (
            <div className="mb-3 rounded-lg border border-text-muted/25 p-4">
              <strong className="text-gold">Free</strong>
              <p className="mt-1 text-sm text-text-secondary">
                Your main profile, free titles and saved history are available. Premium titles require an eligible MGTV+ plan.
              </p>
            </div>
          )}
          <SubscriptionPayments periods={state.items} reload={() => reload(value => value + 1)} />
          {state.upcomingPlans?.map((plan) => (
            <PlanChangeNotice key={plan.id} name={plan.name} upcoming={plan.upcoming} />
          ))}
          <ButtonLink to="/mgtv-plus" variant="outline">
            Explore MGTV tiers
          </ButtonLink>
          <p className="mt-4 text-xs leading-relaxed text-text-secondary">
            Renew when you choose. There are no automatic subscription charges.
            Staff cannot grant subscriptions. Ad delivery follows your tier.
            Eligible early event updates appear in your notification feed when
            MGTV sends them.
          </p>
        </>
      )}
    </section>
  );
}

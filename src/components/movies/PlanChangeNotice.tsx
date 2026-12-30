export type UpcomingChange = {
  effectiveAt: string;
  changes: string[];
  amountMinor: number;
};

export default function PlanChangeNotice({
  name, upcoming,
}: { name: string; upcoming: UpcomingChange }) {
  const date = new Date(upcoming.effectiveAt);
  return (
    <aside
      aria-label={name + " plan changes"}
      className="mb-5 space-y-2 rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm leading-relaxed [overflow-wrap:anywhere]"
    >
      <h3 className="flex items-center gap-2 font-semibold text-gold">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="shrink-0">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4m8-4v4m-8 8h3" />
        </svg>
        <span>Upcoming changes to {name}</span>
      </h3>
      <p>
        For purchases and renewals from{" "}
        <time dateTime={upcoming.effectiveAt}>
          {date.toLocaleString("en-GB", {
            timeZone: "America/Jamaica", day: "numeric", month: "short", year: "numeric",
            hour: "numeric", minute: "2-digit", hour12: true,
          })} Jamaica time
        </time>
      </p>
      <ul className="list-disc space-y-1 pl-5 marker:text-gold">
        {upcoming.changes.map((change) => <li key={change}>{change}</li>)}
      </ul>
      <p className="text-text-secondary">
        Your paid and prepaid months keep their original price and benefits.
      </p>
    </aside>
  );
}

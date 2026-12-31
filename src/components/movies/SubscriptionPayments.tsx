import { useState } from "react";
import { Link } from "react-router";
import {
  customerApi,
  CustomerAuthError,
  useCustomerSession,
} from "@/lib/customerAuth";
import { Button } from "@/components/ui/Button";
import ProfileVerification from "@/components/auth/ProfileVerification";

export type Payment = {
  amountMinor: number;
  status: string;
  request: string | null;
};
type Period = {
  id: string;
  tierName: string;
  startsAt: string;
  endsAt: string;
  status: string;
  payment?: Payment;
};

export function RefundPolicy() {
  return (
    <div className="mb-6 max-w-3xl border-l-2 border-gold/60 pl-4 text-sm leading-relaxed text-text-secondary">
      <p className="mb-1 font-semibold text-text-primary">
        Renew when you choose
      </p>
      To stop, simply let your month finish. You can request a full refund for a
      renewal that hasn’t started, a duplicate charge or access we couldn’t
      deliver. We review major outages individually. An open bank dispute is
      handled through your bank.{" "}
      <Link
        className="text-gold underline underline-offset-4"
        to="/account#subscriptions"
      >
        Your payments
      </Link>
      {" · "}
      <Link className="text-gold underline underline-offset-4" to="/contact">
        Contact MGTV
      </Link>
    </div>
  );
}

const statuses: Record<string, string> = {
  disputed:
    "Bank dispute open. Access for this payment is paused while the bank reviews it.",
  reversed: "Payment reversed. This payment no longer provides access.",
  refunded: "Full refund confirmed. This payment no longer provides access.",
  partial_review:
    "A partial refund was reported. MGTV needs to review this payment.",
  refund_pending: "The payment provider is processing your refund.",
  refund_failed:
    "The provider did not complete the refund. Contact MGTV for help.",
  conflict_review: "This payment needs further review. Contact MGTV for help.",
  upheld: "Your payment was upheld. The original dates still apply.",
};
const requests: Record<string, string> = {
  requested:
    "Your full refund request is under review. This request alone does not end your access.",
  approved:
    "Approved by MGTV. We’re waiting for confirmation from the payment provider.",
  declined:
    "Your refund request was declined. Contact MGTV if you have more information.",
  bank_review: "Please contact MGTV about your previous request.",
};
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    timeZone: "America/Jamaica",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function SubscriptionPayments({
  periods,
  reload,
}: {
  periods: Period[];
  reload: () => void;
}) {
  const { session } = useCustomerSession();
  const [selected, setSelected] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [verify, setVerify] = useState(false),
    [error, setError] = useState(""),
    [expanded, setExpanded] = useState<boolean | undefined>();
  const rows = periods.filter((p) => p.payment);
  if (!rows.length) return null;
  const toggle = (id: string) => {
    setSelected(id);
    setVerify(false);
    setReason("");
    setError("");
  };
  const submit = async () => {
    setBusy(true);
    setError("");
    setVerify(false);
    try {
      await customerApi(
        "/subscriptions/" + selected + "/refund-requests",
        "POST",
        { reason },
        { "X-Profile-Context": session?.activeProfileId ?? "" },
      );
      toggle("");
      setExpanded(true);
      reload();
    } catch (e) {
      if (
        e instanceof CustomerAuthError &&
        e.code === "PARENT_VERIFICATION_REQUIRED"
      )
        setVerify(true);
      else
        setError(
          e instanceof Error ? e.message : "Could not send the request.",
        );
    } finally {
      setBusy(false);
    }
  };
  return (
    <details
      className="mb-5 rounded-xl border border-white/10 bg-black/20 p-4"
      onToggle={(e) => setExpanded(e.currentTarget.open)}
      open={
        expanded ??
        rows.some(
          (r) =>
            r.payment?.request === "requested" ||
            [
              "disputed",
              "refund_pending",
              "conflict_review",
              "partial_review",
            ].includes(r.payment!.status),
        )
      }
    >
      <summary className="cursor-pointer font-semibold text-gold">
        Payments &amp; refunds
      </summary>
      <p className="mt-2 text-xs text-text-secondary">
        Dates follow Jamaica time. Each request covers one full payment.
      </p>

      <ul aria-live="polite" className="my-3 divide-y divide-white/10">
        {rows.map((p) => {
          const payment = p.payment!;
          const canRequest =
            !payment.request &&
            p.status !== "revoked" &&
            ["none", "upheld"].includes(payment.status);
          const message =
            payment.status === "none"
              ? (requests[payment.request ?? ""] ??
                (p.status === "revoked"
                  ? "Access for this payment has ended. Contact MGTV for details."
                  : ""))
              : payment.status === "upheld" &&
                  payment.request &&
                  payment.request !== "bank_review"
                ? requests[payment.request]
                : statuses[payment.status];
          return (
            <li key={p.id} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <strong>
                  {p.tierName} · JMD{" "}
                  {(payment.amountMinor / 100).toLocaleString("en-JM")}
                </strong>
                <span className="text-text-secondary">
                  {date(p.startsAt)} – {date(p.endsAt)}
                </span>
              </div>
              {message && (
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {message}
                </p>
              )}
              {canRequest && selected !== p.id && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggle(p.id)}
                  className="mt-3 text-sm font-medium text-gold hover:underline"
                >
                  Request a full refund
                </button>
              )}
              {selected === p.id && canRequest && (
                <div className="mt-4 space-y-4">
                  <label className="block text-sm">
                    What happened?
                    <select
                      className="mt-2 block w-full min-w-0 rounded-md border border-white/20 bg-neutral-900 p-3"
                      value={reason}
                      disabled={busy || verify}
                      onChange={(e) => setReason(e.target.value)}
                    >
                      <option value="">Choose a reason</option>
                      {p.status === "scheduled" && (
                        <option value="prepaid">
                          This renewal hasn’t started
                        </option>
                      )}
                      <option value="duplicate">I was charged twice</option>
                      <option value="unavailable">
                        I couldn’t access my plan
                      </option>
                      <option value="outage">There was a major outage</option>
                    </select>
                  </label>
                  <p className="text-sm text-text-secondary">
                    Only this month ends if the provider confirms a full refund.
                    Other paid months keep their dates.
                  </p>
                  {error && (
                    <p role="alert" className="text-sm text-rose-300">
                      {error}
                    </p>
                  )}
                  {verify && (
                    <ProfileVerification
                      purpose="refund"
                      onClose={() => setVerify(false)}
                      onVerified={submit}
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {!verify && (
                      <Button
                        size="sm"
                        disabled={!reason || busy}
                        onClick={() => void submit()}
                      >
                        Send request
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => toggle("")}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <Button size="sm" variant="outline" disabled={busy} onClick={reload}>
          Refresh status
        </Button>
        <Link to="/contact" className="text-sm text-gold hover:underline">
          Contact MGTV
        </Link>
      </div>
    </details>
  );
}

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { DialogSurface } from "@/components/shared/SessionDialog";
import { customerApi, CustomerAuthError } from "@/lib/customerAuth";
import { ProfileAvatar, ProfileIcon } from "./ProfileVisual";
import type { CustomerProfile } from "./CustomerProfileEditor";
import { Glyph, SignField, SixDigits } from "./SignInFields";
import "./sign-in.css";
import "./profile-verification.css";

const actions = {
  select: ["Unlock profile", "Unlock & continue"],
  manage: ["Manage profiles", "Continue"],
  create: ["Add a profile", "Continue"],
  setup: ["Set parental PIN", "Save parental PIN"],
  refund: ["Confirm refund request", "Verify and send request"],
  notifications: ["Confirm email preferences", "Verify and save preferences"],
} as const;

type Props = {
  onVerified: () => Promise<void> | void;
  onClose: () => void;
} & (
  | { purpose: "select"; profile: CustomerProfile }
  | { purpose: Exclude<keyof typeof actions, "select">; profile?: never }
);

export default function ProfileVerification({
  purpose,
  profile,
  onVerified,
  onClose,
}: Props) {
  const passwordId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [pinMode, setPinMode] = useState(purpose === "select");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const setup = purpose === "setup";
  const [heading, action] = actions[purpose];
  const title = profile ? "Unlock " + profile.name : heading;
  const canSubmit = setup
    ? !!password && pin.length === 6 && confirm.length === 6
    : pinMode
      ? pin.length === 6
      : !!password;

  useEffect(() => {
    form.current?.querySelector("input")?.focus();
  }, [pinMode]);

  function clearFields() {
    setPassword("");
    setPin("");
    setConfirm("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !canSubmit) return;
    if (setup && pin !== confirm) {
      setConfirm("");
      setError("The PINs don’t match. Enter the second PIN again.");
      form.current
        ?.querySelector<HTMLInputElement>("[data-confirm-pin] input")
        ?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (setup) {
        await customerApi("/auth/parent/pin", "POST", { password, pin });
      } else if (pinMode) {
        await customerApi("/auth/parent/verify-pin", "POST", { pin });
      } else {
        await customerApi("/auth/parent/verify-password", "POST", { password });
      }
      clearFields();
      // A route change or sign-out while verifying cancels the pending action.
      if (form.current?.isConnected) await onVerified();
    } catch (e) {
      clearFields();
      setError(
        e instanceof CustomerAuthError &&
          e.code === "PARENT_VERIFICATION_FAILED"
          ? pinMode
            ? "That PIN didn’t work. Try again or use your account password."
            : "Check your account password and try again."
          : e instanceof Error
            ? e.message
            : "Couldn’t verify your account. Try again.",
      );
      requestAnimationFrame(() =>
        form.current?.querySelector("input")?.focus(),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogSurface
      title={title}
      className="profile-dialog"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="profile-dialog-body">
        {profile ? (
          <div className="profile-dialog-person">
            <ProfileAvatar
              small
              name={profile.name}
              avatar={profile.avatar}
              src={profile.avatarUrl}
              type={profile.type}
            />
            <span>
              <ProfileIcon name="lock" size={15} />
            </span>
          </div>
        ) : (
          <div className="profile-dialog-icon">
            <ProfileIcon name={setup ? "shield" : "lock"} size={26} />
          </div>
        )}
        <h2>{title}</h2>
        <p>
          {setup
            ? "This six-digit PIN applies to all locked profiles on your account."
            : pinMode
              ? "Enter your six-digit parental PIN."
              : "Enter your account password to continue."}
        </p>
        <form ref={form} onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy}>
            {!pinMode && (
              <SignField
                id={passwordId}
                label="Account password"
                type="password"
                required
                maxLength={128}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
              />
            )}
            {(setup || pinMode) && (
              <div>
                {setup && (
                  <span className="profile-pin-label">New parental PIN</span>
                )}
                <SixDigits
                  masked
                  label={setup ? "New parental PIN" : "Parental PIN"}
                  value={pin}
                  change={(v) => {
                    setPin(v);
                    setError("");
                  }}
                  invalid={!setup && !!error}
                />
              </div>
            )}
            {setup && (
              <div data-confirm-pin>
                <span className="profile-pin-label">Confirm parental PIN</span>
                <SixDigits
                  masked
                  label="Confirm parental PIN"
                  value={confirm}
                  change={(v) => {
                    setConfirm(v);
                    setError("");
                  }}
                  invalid={!!error && !!pin}
                />
              </div>
            )}
            {error && (
              <div className="profile-dialog-error" role="alert">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="entry-primary"
              disabled={!canSubmit || busy}
            >
              {busy ? (setup ? "Saving…" : "Checking…") : action}
              {!busy && <Glyph name="next" />}
            </button>
            {!setup && (
              <button
                type="button"
                className="profile-dialog-switch"
                onClick={() => {
                  clearFields();
                  setError("");
                  setPinMode(!pinMode);
                }}
              >
                {pinMode
                  ? "Use account password instead"
                  : "Use parental PIN instead"}
              </button>
            )}
          </fieldset>
        </form>
        <button
          type="button"
          className="profile-dialog-close"
          disabled={busy}
          aria-label="Close"
          onClick={onClose}
        >
          <ProfileIcon name="close" size={22} />
        </button>
      </div>
    </DialogSurface>
  );
}

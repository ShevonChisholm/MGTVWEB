import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { authChanged, customerApi } from "@/lib/customerAuth";
import { safeReturnTo } from "@/lib/appState";
import {
  Glyph,
  SignField,
  SixDigits,
  Resend,
  type EmailChallenge,
} from "@/components/auth/SignInFields";

export default function CustomerSignIn() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<EmailChallenge | null>(null);
  const [canEmail, setCanEmail] = useState(false),
    [mode, setMode] = useState<"code" | "password" | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const register =
    "/auth/register" +
    (params.has("returnTo")
      ? "?returnTo=" + encodeURIComponent(safeReturnTo(params.get("returnTo")))
      : "");
  useEffect(() => {
    let live = true;
    // Keep password access available even when the options service is slow.
    const timer = window.setTimeout(() => {
      if (live) setMode("password");
    }, 2000);
    customerApi("/auth/sign-in-options")
      .then((result) => {
        if (!live) return;
        setCanEmail(result.emailCode === true);
        setMode(
          (current) => current ?? (result.emailCode ? "code" : "password"),
        );
      })
      .catch(() => {
        if (live) setMode("password");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  function start(method: "password" | "code") {
    setMode(method);
    setPassword("");
    setChallenge(null);
    setCode("");
    setError("");
    setNotice("");
  }
  async function submit(resend = false) {
    if (!mode || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "code" && (!challenge || resend)) {
        const result = await customerApi("/auth/code", "POST", {
          email: email.trim(),
        });
        setChallenge(result);
        setCode("");
        if (resend)
          setNotice("If this email is registered, a new code is on its way.");
        return;
      }
      if (challenge)
        await customerApi("/auth/code/verify", "POST", {
          challengeToken: challenge.challengeToken,
          code,
        });
      else
        await customerApi("/auth/login", "POST", {
          email: email.trim(),
          password,
        });
      setCode("");
      setPassword("");
      authChanged();
      navigate(
        params.has("returnTo")
          ? "/profiles?returnTo=" +
              encodeURIComponent(safeReturnTo(params.get("returnTo")))
          : "/profiles",
        { replace: true },
      );
    } catch (e) {
      if (!resend) setCode("");
      setError(
        e instanceof Error ? e.message : "Sign-in failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const passwordMode = mode === "password";
  return (
    <section className="entry-form" aria-labelledby="viewer-title">
      {challenge && (
        <button
          className="entry-back"
          disabled={busy}
          onClick={() => start("code")}
        >
          <Glyph name="back" />
          Change email
        </button>
      )}
      <h1 id="viewer-title">
        {challenge ? "Check your email" : "Welcome back"}
      </h1>
      {challenge ? (
        <p>
          If <strong>{email.trim()}</strong> is linked to an MGTV account,
          you’ll receive a six-digit code.
        </p>
      ) : (
        <p>
          {passwordMode
            ? "Sign in with your MGTV password."
            : "Enter your email to get a sign-in code."}
        </p>
      )}
      {error && (
        <div role="alert" className="entry-alert">
          {error}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={busy}>
          {challenge ? (
            <>
              <SixDigits
                key={challenge.challengeToken}
                label="Six-digit email code"
                value={code}
                change={(v) => {
                  setCode(v);
                  setError("");
                  setNotice("");
                }}
                invalid={!!error}
              />
              <p className="entry-expiry">Your code expires in 5 minutes.</p>
            </>
          ) : (
            <>
              <SignField
                id="signin-email"
                type="email"
                label="Email address"
                required
                autoComplete="username"
                maxLength={254}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {passwordMode && (
                <SignField
                  id="signin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  label="Password"
                  minLength={15}
                  maxLength={128}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  assist={
                    <Link to="/auth/forgot-password" className="entry-link">
                      Forgot password?
                    </Link>
                  }
                />
              )}
            </>
          )}
          <button
            className="entry-primary"
            type="submit"
            disabled={!mode || busy || (!!challenge && code.length !== 6)}
          >
            {busy
              ? "Please wait…"
              : !mode
                ? "Continue"
                : challenge
                  ? "Verify and sign in"
                  : passwordMode
                    ? "Sign in"
                    : "Email me a code"}
            {!busy && <Glyph name="next" />}
          </button>
          {challenge && (
            <Resend
              key={challenge.challengeToken}
              challenge={challenge}
              send={() => void submit(true)}
            />
          )}
          {canEmail && (
            <button
              className={challenge ? "entry-link" : "entry-alt"}
              type="button"
              onClick={() => start(passwordMode ? "code" : "password")}
            >
              {!challenge && <Glyph name={passwordMode ? "mail" : "key"} />}
              {passwordMode ? "Use an email code" : "Use a password instead"}
            </button>
          )}
        </fieldset>
      </form>
      {!challenge && (
        <div className="entry-after">
          New to MGTV?{" "}
          <Link className="entry-link" to={register}>
            Create an account
          </Link>
        </div>
      )}
    </section>
  );
}

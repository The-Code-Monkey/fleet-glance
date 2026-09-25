"use client";

import { type ChangeEvent, type SyntheticEvent, useCallback, useState } from "react";
import { readonlyURL } from "readonly-types";

import { linkStripeAccount } from "@/app/actions/stripe";
import { confirmationMessage, submitButtonLabel } from "@/lib/auth-form-utils";
import { createClient } from "@/lib/supabase/client";

const paymentLinkFailure = "Your payment is confirmed, but we could not link it to your account. Contact hello@fleetglance.co.uk with your order reference.";

export function AuthForm({
  initialEmail = "",
  mode,
  sessionId = "",
}: {
  readonly initialEmail?: string;
  readonly mode: "login" | "signup";
  readonly sessionId?: string;
}) {
  const supabase = createClient();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function linkStripePayment(result: { data: { user?: { id?: string } | null } }): Promise<void> {
    const userId = result.data.user?.id;

    if (userId === undefined || userId === "" || sessionId === "") {
      return;
    }

    try {
      const linked = await linkStripeAccount(userId, sessionId);

      if (!linked.isOk) {
        setMessage(paymentLinkFailure);
      }
    } catch {
      setMessage(paymentLinkFailure);
    }
  }

  function ensureSignupConfirmedSession(result: { data: { session?: { access_token: string } | null } }): void {
    if (result.data.session !== null && result.data.session !== undefined) {
      return;
    }

    setMessage((previous) => previous || "Check your email to confirm your FleetGlance account.");
  }

  async function finishSignIn(result: {
    data: { session?: { access_token: string } | null; user?: { id?: string } | null };
  }): Promise<void> {
    if (mode !== "signup") {
      globalThis.location.assign("/dashboard");

      return;
    }

    await linkStripePayment(result);
    ensureSignupConfirmedSession(result);
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    const callbackUrl = readonlyURL("/auth/callback", globalThis.location.origin)?.toString() ?? "/auth/callback";

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            options: { emailRedirectTo: `${callbackUrl}?next=${encodeURIComponent("/auth/login")}` },
            password,
          });

    if (result.error !== null && result.error !== undefined) {
      setMessage(confirmationMessage(result.error));
    } else {
      await finishSignIn(result);
    }

    setIsLoading(false);
  }

  const handleEmailChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setEmail(event.target.value);
    },
    [setEmail]
  );

  const handlePasswordChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setPassword(event.target.value);
    },
    [setPassword]
  );

  const handleSubmit = useCallback(
    (event: SyntheticEvent<HTMLFormElement>) => {
      void submit(event);
    },
    [submit]
  );

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <a className="brand auth-brand" href="/">
          <span className="brand-mark">F</span>
          <strong>FleetGlance</strong>
          <small>Vehicle operations</small>
        </a>
        <div className="auth-copy">
          <p className="eyebrow">Fleet operations, simplified</p>
          <h1>{mode === "login" ? "Welcome back." : "Set up your fleet."}</h1>
          <p>
            {mode === "login"
              ? "Sign in to see your vehicles, MOTs and compliance status."
              : "Your payment is complete. Create your FleetGlance password to access your dashboard."}
          </p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="auth-email">Work email</label>
          <input
            autoComplete="email"
            id="auth-email"
            onChange={handleEmailChange}
            placeholder="you@company.co.uk"
            required
            type="email"
            value={email}
          />
          <label htmlFor="auth-password">Password</label>
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            id="auth-password"
            minLength={8}
            onChange={handlePasswordChange}
            placeholder="At least 8 characters"
            required
            type="password"
            value={password}
          />
          <button className="primary-button auth-submit" disabled={isLoading} type="submit">
            {isLoading ? "Please wait…" : submitButtonLabel(mode)}
          </button>
          {mode === "login" && (
            <a className="auth-forgot" href="/auth/forgot-password">
              Forgot your password?
            </a>
          )}
          {Boolean(message) && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}
        </form>
        {mode === "login" && (
          <p className="auth-switch">
            New to FleetGlance? <a href="/auth/signup">Choose a plan</a>
          </p>
        )}
      </section>
    </main>
  );
}
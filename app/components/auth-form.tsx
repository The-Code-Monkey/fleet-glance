"use client";

import { type FormEvent, useState } from "react";

import { linkStripeAccount } from "@/app/actions/stripe";
import { createClient } from "@/lib/supabase/client";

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
  const buttonLabel = !isLoading && mode === "login" ? "Sign in to FleetGlance" : "Create account";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    const confirmationUrl = new URL("/auth/callback", globalThis.location.origin);

    confirmationUrl.searchParams.set("next", "/auth/login");

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            options: { emailRedirectTo: confirmationUrl.toString() },
            password,
          });

    if (result.error) {
      setMessage(
        result.error.message.toLowerCase().includes("confirm")
          ? "Check your email to confirm your account."
          : "Invalid email or password."
      );
    } else if (mode === "signup") {
      const userId = result.data.user?.id;

      if (userId && sessionId) {
        try {
          const linked = await linkStripeAccount(userId, sessionId);

          if (!linked.isOk) {
            setMessage(
              "Your payment is confirmed, but we could not link it to your account. Contact hello@fleetglance.co.uk with your order reference."
            );
          }
        } catch {
          setMessage(
            "Your payment is confirmed, but we could not link it to your account. Contact hello@fleetglance.co.uk with your order reference."
          );
        }
      }

      if (!result.data.session) {
        setMessage((previous) => previous || "Check your email to confirm your FleetGlance account.");
      }
    } else if (mode === "login") {
      globalThis.location.assign("/dashboard");
    }

    setIsLoading(false);
  }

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
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="auth-email">Work email</label>
          <input
            autoComplete="email"
            id="auth-email"
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            placeholder="you@company.co.uk"
            required
            type="email"
            value={email}
          />
          <label htmlFor="auth-password">Password</label>
          <input
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            id="auth-password"
            minLength={6}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            placeholder="At least 6 characters"
            required
            type="password"
            value={password}
          />
          <button className="primary-button auth-submit" disabled={isLoading} type="submit">
            {isLoading ? "Please wait…" : buttonLabel}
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

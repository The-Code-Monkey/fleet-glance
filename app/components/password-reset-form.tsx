"use client";

import { type FormEvent, useState } from "react";

import { createClient } from "@/lib/supabase/client";

function PasswordResetForm({ mode }: { readonly mode: "request" | "update" }) {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const submitLabel = !isLoading && mode === "request" ? "Email me a reset link" : "Update password";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    if (mode === "request") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${globalThis.location.origin}/auth/callback?next=/auth/reset-password`,
      });

      setMessage(
        error
          ? "We could not send that reset email. Please check the address and try again."
          : "Check your inbox for a secure password reset link."
      );
    } else if (password === confirmation) {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setMessage("We could not update your password. Please request a new reset link.");
      } else {
        setIsComplete(true);
        setMessage("Your password has been updated. You can now sign in.");
      }
    } else {
      setMessage("Your passwords do not match.");
    }

    setIsLoading(false);
  }

  if (isComplete) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <AuthBrand />
          <div className="auth-copy">
            <p className="eyebrow">Password updated</p>
            <h1>You&apos;re back in control.</h1>
            <p>{message}</p>
          </div>
          <a className="primary-button auth-submit auth-link-button" href="/auth/login">
            Return to sign in
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <AuthBrand />
        <div className="auth-copy">
          <p className="eyebrow">{mode === "request" ? "Account recovery" : "Choose a new password"}</p>
          <h1>{mode === "request" ? "Reset your password." : "Set a new password."}</h1>
          <p>
            {mode === "request"
              ? "Enter your work email and we&apos;ll send a secure link to get you back into FleetGlance."
              : "Choose a strong password for your FleetGlance account."}
          </p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === "request" ? (
            <>
              <label htmlFor="reset-email">Work email</label>
              <input
                autoComplete="email"
                id="reset-email"
                onChange={(event) => {
                  setEmail(event.target.value);
                }}
                placeholder="you@company.co.uk"
                required
                type="email"
                value={email}
              />
            </>
          ) : (
            <>
              <label htmlFor="new-password">New password</label>
              <input
                autoComplete="new-password"
                id="new-password"
                minLength={6}
                onChange={(event) => {
                  setPassword(event.target.value);
                }}
                placeholder="At least 6 characters"
                required
                type="password"
                value={password}
              />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                autoComplete="new-password"
                id="confirm-password"
                minLength={6}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                }}
                placeholder="Repeat your new password"
                required
                type="password"
                value={confirmation}
              />
            </>
          )}
          <button className="primary-button auth-submit" disabled={isLoading} type="submit">
            {isLoading ? "Please wait…" : submitLabel}
          </button>
          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}
        </form>
        <p className="auth-switch">
          <a href="/auth/login">Back to sign in</a>
        </p>
      </section>
    </main>
  );
}

function AuthBrand() {
  return (
    <a className="brand auth-brand" href="/">
      <span className="brand-mark">F</span>
        <strong>FleetGlance</strong>
        <small>Vehicle operations</small>
    </a>
  );
}

function PasswordResetPage() {
  return <PasswordResetForm mode="request" />;
}

function PasswordUpdatePage() {
  return <PasswordResetForm mode="update" />;
}

export { PasswordResetForm, PasswordResetPage, PasswordUpdatePage };

"use client";

import { type ChangeEvent, type SyntheticEvent, useCallback, useState } from "react";

import { passwordUpdateStatus, resetEmailStatus, submitButtonLabel } from "@/lib/password-reset";

function AuthBrand() {
  return (
    <a className="brand auth-brand" href="/">
      <span className="brand-mark">F</span>
      <strong>FleetGlance</strong>
      <small>Vehicle operations</small>
    </a>
  );
}

function PasswordResetComplete({ message }: { readonly message: string }) {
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

function PasswordResetForm({ mode }: { readonly mode: "request" | "update" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    const status =
      mode === "request"
        ? await resetEmailStatus(email, globalThis.location.origin)
        : await passwordUpdateStatus(password, confirmation);

    if (status.isComplete) {
      setIsComplete(true);
    }

    setMessage(status.message);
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

  const handleConfirmationChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setConfirmation(event.target.value);
    },
    [setConfirmation]
  );

  const handleSubmit = useCallback(
    (event: SyntheticEvent<HTMLFormElement>) => {
      void submit(event);
    },
    [submit]
  );

  if (isComplete) {
    return <PasswordResetComplete message={message} />;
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
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "request" ? (
            <>
              <label htmlFor="reset-email">Work email</label>
              <input
                autoComplete="email"
                id="reset-email"
                onChange={handleEmailChange}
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
                minLength={8}
                onChange={handlePasswordChange}
                placeholder="At least 8 characters"
                required
                type="password"
                value={password}
              />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                autoComplete="new-password"
                id="confirm-password"
                minLength={8}
                onChange={handleConfirmationChange}
                placeholder="Repeat your new password"
                required
                type="password"
                value={confirmation}
              />
            </>
          )}
          <button className="primary-button auth-submit" disabled={isLoading} type="submit">
            {isLoading ? "Please wait…" : submitButtonLabel(mode)}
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

function PasswordResetPage() {
  return <PasswordResetForm mode="request" />;
}

function PasswordUpdatePage() {
  return <PasswordResetForm mode="update" />;
}

export { PasswordResetForm, PasswordResetPage, PasswordUpdatePage };
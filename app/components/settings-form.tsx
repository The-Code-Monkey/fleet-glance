"use client";

import { type ChangeEvent, type FormEvent, useCallback, useState } from "react";

import {
  cancelSubscription,
  changePassword,
  deleteAccount,
  updateAccountEmail,
  updateAccountName,
} from "@/app/actions/account";

interface Status {
  isOk: boolean;
  message: string;
}

const planLabels: Record<string, string> = { enterprise: "Enterprise", pro: "Pro", standard: "Standard" };

export function SettingsForm({
  accountName,
  email,
  hasBilling,
  isCancelled,
  plan,
}: {
  readonly accountName: string;
  readonly email: string;
  readonly hasBilling: boolean;
  readonly isCancelled: boolean;
  readonly plan: string;
}) {
  const [name, setName] = useState(accountName);
  const [status, setStatus] = useState<Status | null>(null);

  async function run(
    event: FormEvent<HTMLFormElement>,
    action: () => Promise<{ isOk: true; message: string; } | { error: string; isOk: false }>
  ) {
    event.preventDefault();
    setStatus(null);

    const result = await action();

    setStatus(result.isOk ? { isOk: true, message: result.message } : { isOk: false, message: result.error });
  }

  const planLabel = planLabels[plan] ?? "Standard";

  const handleNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setName(event.target.value);
    },
    [setName]
  );

  const handleSubmitName = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void run(
        event,
        () => updateAccountName(name, String(new FormData(event.currentTarget).get("password") ?? ""))
      );
    },
    [name, run]
  );

  const handleSubmitEmail = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void run(
        event,
        () =>
          updateAccountEmail(
            String(new FormData(event.currentTarget).get("email") ?? ""),
            String(new FormData(event.currentTarget).get("password") ?? "")
          )
      );
    },
    [run]
  );

  const handleSubmitPassword = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void run(
        event,
        () =>
          changePassword(
            String(new FormData(event.currentTarget).get("password") ?? ""),
            String(new FormData(event.currentTarget).get("newPassword") ?? "")
          )
      );
    },
    [run]
  );

  const handleSubmitCancel = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void run(
        event,
        () => cancelSubscription(String(new FormData(event.currentTarget).get("password") ?? ""))
      );
    },
    [run]
  );

  const handleSubmitDelete = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void run(
        event,
        () => deleteAccount(String(new FormData(event.currentTarget).get("password") ?? ""))
      );
    },
    [run]
  );

  return (
    <div className="settings-grid">
      {status ? (
        <p className={`settings-status ${status.isOk ? "good" : "alert"}`} role="status">
          {status.message}
        </p>
      ) : null}
      <section aria-labelledby="settings-name-label" className="settings-card">
        <p className="eyebrow">Profile</p>
        <h2 id="settings-name-label">Account name</h2>
        <p>This is how your fleet appears in the dashboard.</p>
        <form
          className="settings-form"
          onSubmit={handleSubmitName}
        >
          <label htmlFor="settings-name">Business name</label>
          <input
            id="settings-name"
            onChange={handleNameChange}
            placeholder="e.g. Rowan & Co."
            required
            value={name}
          />
          <label htmlFor="settings-name-password">Current password</label>
          <input autoComplete="current-password" id="settings-name-password" name="password" required type="password" />
          <button className="primary-button" type="submit">
            Save name
          </button>
        </form>
      </section>
      <section aria-labelledby="settings-email-label" className="settings-card">
        <p className="eyebrow">Sign in</p>
        <h2 id="settings-email-label">Email address</h2>
        <p>Updates where you sign in and receive fleet alerts.</p>
        <form
          className="settings-form"
          onSubmit={handleSubmitEmail}
        >
          <label htmlFor="settings-email">Email address</label>
          <input defaultValue={email} id="settings-email" name="email" required type="email" />
          <label htmlFor="settings-email-password">Current password</label>
          <input
            autoComplete="current-password"
            id="settings-email-password"
            name="password"
            required
            type="password"
          />
          <button className="primary-button" type="submit">
            Save email
          </button>
        </form>
      </section>
      <section aria-labelledby="settings-password-label" className="settings-card">
        <p className="eyebrow">Security</p>
        <h2 id="settings-password-label">Change password</h2>
        <p>Use at least 8 characters for your new password.</p>
        <form
          className="settings-form"
          onSubmit={handleSubmitPassword}
        >
          <label htmlFor="settings-new-password">New password</label>
          <input
            autoComplete="new-password"
            id="settings-new-password"
            minLength={8}
            name="newPassword"
            required
            type="password"
          />
          <label htmlFor="settings-password-password">Current password</label>
          <input
            autoComplete="current-password"
            id="settings-password-password"
            name="password"
            required
            type="password"
          />
          <button className="primary-button" type="submit">
            Update password
          </button>
        </form>
      </section>
      <section aria-labelledby="settings-billing-label" className="settings-card">
        <p className="eyebrow">Billing</p>
        <h2 id="settings-billing-label">Subscription</h2>
        <p>
          {isCancelled
            ? "Your subscription has been cancelled. Your fleet stays visible but vehicles are no longer scanned and you will not receive reminder emails."
            : `You are on the ${planLabel} plan. Cancelling keeps your fleet visible but stops new vehicles, scans and reminder emails.`}
        </p>
        {isCancelled ? (
          <p className="settings-meta">Cancelled — {planLabel} plan</p>
        ) : (
          <form
            className="settings-form"
            onSubmit={handleSubmitCancel}
          >
            <label htmlFor="settings-cancel-password">Current password</label>
            <input
              autoComplete="current-password"
              id="settings-cancel-password"
              name="password"
              required
              type="password"
            />
            <button className="secondary-button" type="submit">
              Cancel subscription
            </button>
          </form>
        )}
        {!isCancelled && !hasBilling && <p className="settings-meta">No recurring payment is linked to this account.</p>}
      </section>
      <section aria-labelledby="settings-danger-label" className="settings-card danger">
        <p className="eyebrow">Danger zone</p>
        <h2 id="settings-danger-label">Delete account</h2>
        <p>This permanently removes your account, fleet and billing details. This cannot be undone.</p>
        <form
          className="settings-form"
          onSubmit={handleSubmitDelete}
        >
          <label htmlFor="settings-delete-password">Current password</label>
          <input
            autoComplete="current-password"
            id="settings-delete-password"
            name="password"
            required
            type="password"
          />
          <button className="danger-button" type="submit">
            Delete account
          </button>
        </form>
      </section>
    </div>
  );
}

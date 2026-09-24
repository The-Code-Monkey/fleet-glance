"use client";

import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

export function Topbar({
  accountInitial,
  accountName,
  date,
  heading,
}: {
  readonly accountInitial: string;
  readonly accountName: string;
  readonly date: string;
  readonly heading: string;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();

    await supabase.auth.signOut();
    globalThis.location.assign("/auth/login");
  }

  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">{date}</p>
        <h1>{heading}</h1>
      </div>
      <div className="profile">
        <button
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          className="profile-trigger"
          onClick={() => {
            setIsMenuOpen((isOpen) => !isOpen);
          }}
          type="button"
        >
          <span className="avatar">{accountInitial}</span>
          <span>
            <strong>{accountName}</strong>
            <small>Fleet manager</small>
          </span>
          <span aria-hidden="true">⌄</span>
        </button>
        {Boolean(isMenuOpen) && (
          <div className="profile-menu" role="menu">
            <a href="/dashboard/settings" role="menuitem">
              ⚙ Account settings
            </a>
            <button onClick={signOut} role="menuitem" type="button">
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

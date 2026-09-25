"use client";

import { useCallback, useState } from "react";

import { signOut } from "@/lib/sign-out";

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

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((isOpen) => !isOpen);
  }, [setIsMenuOpen]);

  const handleLogOut = useCallback(() => {
    void signOut();
  }, [signOut]);

  return (
    <header className="topbar">
        <p className="eyebrow">{date}</p>
        <h1>{heading}</h1>
      <div className="profile">
        <button
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          className="profile-trigger"
          onClick={toggleMenu}
          type="button"
        >
          <span className="avatar">{accountInitial}</span>
            <strong>{accountName}</strong>
            <small>Fleet manager</small>
          <span aria-hidden="true">⌄</span>
        </button>
        {Boolean(isMenuOpen) && (
          <div className="profile-menu" role="menu">
            <a href="/dashboard/settings" role="menuitem">
              ⚙ Account settings
            </a>
            <button onClick={handleLogOut} role="menuitem" type="button">
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

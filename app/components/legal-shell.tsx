import type { ReactNode } from "react";

export function LegalShell({ children }: { readonly children: ReactNode }) {
  return (
    <div className="legal-shell">
      <nav aria-label="Main navigation" className="marketing-nav">
        <a className="marketing-brand" href="/">
          <span className="brand-mark">F</span>
          <span>
            <strong>FleetGlance</strong>
            <small>Vehicle operations</small>
          </span>
        </a>
        <div className="marketing-links">
          <a href="/#how-it-works">How it works</a>
          <a href="/#features">Features</a>
          <a href="/#pricing">Pricing</a>
        </div>
        <div className="marketing-nav-actions">
          <a className="text-button" href="/auth/login">
            Sign in
          </a>
          <a className="lime-button" href="/auth/signup">
            Start tracking
          </a>
        </div>
      </nav>
      <main className="legal-content">{children}</main>
<footer className="marketing-footer">
        <a className="marketing-brand" href="/">
          <span className="brand-mark">F</span>
          <span>
            <strong>FleetGlance</strong>
            <small>Vehicle operations</small>
          </span>
        </a>
        <span>© {new Date().getFullYear()} FleetGlance.co.uk</span>
        <span>
          <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/cookies">Cookies</a> ·{" "}
          <a href="https://voxoradigital.com" rel="noopener" target="_blank">
            Design &amp; Build by Voxora Digital
          </a>
        </span>
      </footer>
    </div>
  );
}

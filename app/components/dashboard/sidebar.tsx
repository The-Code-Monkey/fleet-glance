export function Sidebar({ active = "dashboard" }: { readonly active?: "dashboard" | "settings" }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">F</span>
        <div>
          <strong>FleetGlance</strong>
          <small>Vehicle operations</small>
        </div>
      </div>
      <nav aria-label="Primary navigation">
        <a className={active === "dashboard" ? "active" : ""} href="/dashboard">
          ◈ Dashboard
        </a>
        <a className={active === "settings" ? "active" : ""} href="/dashboard/settings">
          ⚙ Settings
        </a>
      </nav>
      <div className="sidebar-footer">
        <span className="status-dot" />
        DVSA connection active
        <br />
        <small>Last synced 4 min ago</small>
      </div>
    </aside>
  );
}

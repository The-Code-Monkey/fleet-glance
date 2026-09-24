export function Intro({ onBulkOpen }: { readonly onBulkOpen: () => void }) {
  return (
    <section className="intro">
      <div>
        <p className="eyebrow">Fleet overview</p>
        <h2>Keep every vehicle moving.</h2>
        <p>Monitor your fleet&apos;s compliance, MOTs and recalls from one place.</p>
      </div>
      <div className="intro-actions">
        <button className="secondary-button" onClick={onBulkOpen} type="button">
          ＋ Add bulk VRMs
        </button>
        <a className="primary-button" href="#add-vehicle">
          ＋ Add vehicle
        </a>
      </div>
    </section>
  );
}

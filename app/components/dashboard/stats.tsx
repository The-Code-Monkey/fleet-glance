import type { Vehicle } from "./types";

export function Stats({ vehicles }: { readonly vehicles: Vehicle[] }) {
  const motCompliant = vehicles.filter((v) => v.mot === "Valid").length;
  const needsAttention = vehicles.filter((v) => v.mot !== "Valid" || v.tax !== "Valid" || v.recalls > 0).length;
  const openRecalls = vehicles.reduce((sum, v) => sum + v.recalls, 0);
  const vehiclesWithRecalls = vehicles.filter((v) => v.recalls > 0).length;

  return (
    <section aria-label="Fleet summary" className="stats">
      <article>
        <span className="stat-label">Total vehicles</span>
        <strong>{vehicles.length}</strong>
        <small>
          <b>+1</b> this month
        </small>
      </article>
      <article>
        <span className="stat-label">MOT compliant</span>
        <strong>
          {motCompliant}
          <em>/{vehicles.length}</em>
        </strong>
        <small className="good">
          ● {vehicles.length > 0 ? Math.round((motCompliant / vehicles.length) * 100) : 0}% of fleet
        </small>
      </article>
      <article>
        <span className="stat-label">Needs attention</span>
        <strong>{needsAttention}</strong>
        <small className="alert">● Review items below</small>
      </article>
      <article>
        <span className="stat-label">Open recalls</span>
        <strong>{openRecalls}</strong>
        <small className="alert">● Across {vehiclesWithRecalls} vehicles</small>
      </article>
    </section>
  );
}

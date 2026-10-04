import type { Vehicle, VehicleStatus } from "./types";

const statusTones: Record<VehicleStatus, string> = {
  "Due soon": "warning",
  Expired: "danger",
  Valid: "success",
};

function FleetTable({
  notice,
  onRefresh,
  vehicles,
}: {
  readonly notice: string;
  readonly onRefresh: () => void;
  readonly vehicles: readonly Vehicle[];
}) {
  return (
    <section className="fleet-section">
      <div className="section-heading">
        <h2>Your fleet</h2>
          <p>Live compliance status for all registered vehicles.</p>
        <button className="secondary-button" onClick={onRefresh} type="button">
          ↻ Refresh data
        </button>
      </div>
      {Boolean(notice) && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Registration</th>
              <th>Make &amp; model</th>
              <th>MOT status</th>
              <th>Tax status</th>
              <th>Recalls</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {vehicles.map((vehicle) => (
              <tr key={vehicle.registration}>
                <td>
                  <strong className="plate">{vehicle.registration}</strong>
                </td>
                <td>{vehicle.vehicle}</td>
                <td>
                  <span data-status={statusTones[vehicle.mot]}>
                    <i aria-hidden="true" />
                    {vehicle.mot}
                  </span>
                  <small>{vehicle.motDate}</small>
                </td>
                <td>
                  <span data-status={statusTones[vehicle.tax]}>
                    <i aria-hidden="true" />
                    {vehicle.tax}
                  </span>
                </td>
                <td>
                  <span className={vehicle.recalls ? "recall-count" : "recall-clear"}>
                    {vehicle.recalls ? `${vehicle.recalls} open` : "None"}
                  </span>
                </td>
                <td>
                  <button aria-label={`Open ${vehicle.registration}`} className="row-action" type="button">
                    •••
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export { FleetTable };
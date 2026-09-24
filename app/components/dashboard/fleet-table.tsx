import type { Vehicle, VehicleStatus } from "./types";

export function FleetTable({
  notice,
  onRefresh,
  vehicles,
}: {
  readonly notice: string;
  readonly onRefresh: () => void;
  readonly vehicles: Vehicle[];
}) {
  return (
    <section className="fleet-section">
      <div className="section-heading">
        <div>
          <h2>Your fleet</h2>
          <p>Live compliance status for all registered vehicles.</p>
        </div>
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
                  <Status value={vehicle.mot} />
                  <small>{vehicle.motDate}</small>
                </td>
                <td>
                  <Status value={vehicle.tax} />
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

function Status({ value }: { readonly value: VehicleStatus }) {
  const tone = value === "Valid" ? "success" : value === "Due soon" ? "warning" : "danger";

  return (
    <span data-status={tone}>
      <i aria-hidden="true" />
      {value}
    </span>
  );
}

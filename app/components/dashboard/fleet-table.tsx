import type { Vehicle, VehicleStatus } from './types'

function Status({ value }: { value: VehicleStatus }) {
  const tone = value === 'Valid' ? 'success' : value === 'Due soon' ? 'warning' : 'danger'
  return <span data-status={tone}><i aria-hidden="true" />{value}</span>
}

export function FleetTable({ vehicles, notice, onRefresh }: { vehicles: Vehicle[]; notice: string; onRefresh: () => void }) {
  return <section className="fleet-section"><div className="section-heading"><div><h2>Your fleet</h2><p>Live compliance status for all registered vehicles.</p></div><button className="secondary-button" type="button" onClick={onRefresh}>↻ Refresh data</button></div>{notice && <p className="notice" role="status">{notice}</p>}<div className="table-wrap"><table><thead><tr><th>Registration</th><th>Make &amp; model</th><th>MOT status</th><th>Tax status</th><th>Recalls</th><th aria-label="Actions" /></tr></thead><tbody>{vehicles.map(vehicle => <tr key={vehicle.registration}><td><strong className="plate">{vehicle.registration}</strong></td><td>{vehicle.vehicle}</td><td><Status value={vehicle.mot} /><small>{vehicle.motDate}</small></td><td><Status value={vehicle.tax} /></td><td><span className={vehicle.recalls ? 'recall-count' : 'recall-clear'}>{vehicle.recalls ? `${vehicle.recalls} open` : 'None'}</span></td><td><button className="row-action" type="button" aria-label={`Open ${vehicle.registration}`}>•••</button></td></tr>)}</tbody></table></div></section>
}
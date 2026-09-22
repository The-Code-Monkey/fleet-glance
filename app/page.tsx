'use client'

import { useState } from 'react'

type Vehicle = {
  registration: string
  vehicle: string
  mot: 'Valid' | 'Due soon' | 'Expired'
  motDate: string
  tax: 'Valid' | 'Due soon' | 'Expired'
  recalls: number
}

const initialVehicles: Vehicle[] = [
  { registration: 'LK21 XPT', vehicle: 'Ford Transit Custom', mot: 'Valid', motDate: '14 Mar 2025', tax: 'Valid', recalls: 0 },
  { registration: 'YR19 KDV', vehicle: 'Mercedes-Benz Sprinter', mot: 'Due soon', motDate: '08 Nov 2024', tax: 'Valid', recalls: 1 },
  { registration: 'MA72 ROU', vehicle: 'Vauxhall Vivaro', mot: 'Valid', motDate: '22 Jan 2025', tax: 'Valid', recalls: 0 },
  { registration: 'BD68 LHF', vehicle: 'Peugeot Boxer', mot: 'Expired', motDate: '30 Sep 2024', tax: 'Expired', recalls: 2 },
]

function Status({ value }: { value: string }) {
  const tone = value === 'Valid' ? 'success' : value === 'Due soon' ? 'warning' : 'danger'
  return <span data-status={tone}><i aria-hidden="true" />{value}</span>
}

export default function Page() {
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [plate, setPlate] = useState('')
  const [bulkPlates, setBulkPlates] = useState('')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [notice, setNotice] = useState('')

  function addVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registration = plate.trim().toUpperCase()
    if (!registration) return
    setVehicles((current) => [{ registration, vehicle: 'Vehicle lookup pending', mot: 'Valid', motDate: 'Checking…', tax: 'Valid', recalls: 0 }, ...current])
    setPlate('')
    setNotice(`${registration} added to your fleet`)
  }

  function addBulkVehicles(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registrations = bulkPlates.split(/[\\n,]+/).map((value) => value.trim().toUpperCase()).filter(Boolean)
    if (!registrations.length) return
    setVehicles((current) => [...registrations.map((registration) => ({ registration, vehicle: 'Vehicle lookup pending' as const, mot: 'Valid' as const, motDate: 'Checking…', tax: 'Valid' as const, recalls: 0 })), ...current])
    setBulkPlates('')
    setBulkOpen(false)
    setNotice(`${registrations.length} vehicle${registrations.length === 1 ? '' : 's'} added to your fleet`)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></div>
        <nav aria-label="Primary navigation">
          <a className="active" href="#dashboard"><span aria-hidden="true">◈</span>Dashboard</a>
          <a href="#add-vehicle"><span aria-hidden="true">＋</span>Add vehicle</a>
          <a href="#settings"><span aria-hidden="true">⚙</span>Settings</a>
        </nav>
        <div className="sidebar-footer"><span className="status-dot" />DVSA connection active<br /><small>Last synced 4 min ago</small></div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar"><div><p className="eyebrow">Tuesday, 22 October 2024</p><h1>Good morning, Rowan.</h1></div><div className="profile"><span className="avatar">RC</span><span><strong>Rowan & Co.</strong><small>Fleet manager</small></span><span aria-hidden="true">⌄</span></div></header>

        <section className="intro"><div><p className="eyebrow">Fleet overview</p><h2>Keep every vehicle moving.</h2><p>Monitor your fleet&apos;s compliance, MOTs and recalls from one place.</p></div><div className="intro-actions"><button className="secondary-button" type="button" onClick={() => setBulkOpen(true)}>＋ Add bulk VRMs</button><a className="primary-button" href="#add-vehicle">＋ Add vehicle</a></div></section>

        <section className="stats" aria-label="Fleet summary">
          <article><span className="stat-label">Total vehicles</span><strong>{vehicles.length}</strong><small><b>+1</b> this month</small></article>
          <article><span className="stat-label">MOT compliant</span><strong>{vehicles.filter((v) => v.mot === 'Valid').length}<em>/{vehicles.length}</em></strong><small className="good">● 75% of fleet</small></article>
          <article><span className="stat-label">Needs attention</span><strong>{vehicles.filter((v) => v.mot !== 'Valid' || v.tax !== 'Valid' || v.recalls > 0).length}</strong><small className="alert">● Review items below</small></article>
          <article><span className="stat-label">Open recalls</span><strong>{vehicles.reduce((sum, v) => sum + v.recalls, 0)}</strong><small className="alert">● Across 2 vehicles</small></article>
        </section>

        <section className="fleet-section"><div className="section-heading"><div><h2>Your fleet</h2><p>Live compliance status for all registered vehicles.</p></div><button className="secondary-button" type="button" onClick={() => setNotice('Fleet data is up to date')}>↻ Refresh data</button></div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="table-wrap"><table><thead><tr><th>Registration</th><th>Make &amp; model</th><th>MOT status</th><th>Tax status</th><th>Recalls</th><th aria-label="Actions" /></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.registration}><td><strong className="plate">{vehicle.registration}</strong></td><td>{vehicle.vehicle}</td><td><Status value={vehicle.mot} /><small>{vehicle.motDate}</small></td><td><Status value={vehicle.tax} /></td><td><span className={vehicle.recalls ? 'recall-count' : 'recall-clear'}>{vehicle.recalls ? `${vehicle.recalls} open` : 'None'}</span></td><td><button className="row-action" type="button" aria-label={`Open ${vehicle.registration}`}>•••</button></td></tr>)}</tbody></table></div>
        </section>

        {bulkOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBulkOpen(false) }}><section className="bulk-modal" role="dialog" aria-modal="true" aria-labelledby="bulk-title"><button className="modal-close" type="button" aria-label="Close bulk vehicle dialog" onClick={() => setBulkOpen(false)}>×</button><p className="eyebrow">Fleet import</p><h2 id="bulk-title">Add bulk VRMs</h2><p>Paste registrations separated by commas or one per line. We&apos;ll check each one with DVSA.</p><form onSubmit={addBulkVehicles}><label htmlFor="bulk-registrations">Vehicle registrations</label><textarea id="bulk-registrations" value={bulkPlates} onChange={(event) => setBulkPlates(event.target.value)} placeholder={'LK21 XPT\nYR19 KDV\nMA72 ROU'} rows={6} /><div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setBulkOpen(false)}>Cancel</button><button className="primary-button" type="submit">Check &amp; add vehicles</button></div></form></section></div>}

        <section className="add-section" id="add-vehicle"><div><p className="eyebrow">New vehicle</p><h2>Add to your fleet</h2><p>Enter a registration to check its DVSA record.</p></div><form onSubmit={addVehicle}><label htmlFor="registration">Vehicle registration</label><div className="form-row"><input id="registration" name="registration" value={plate} onChange={(event) => setPlate(event.target.value)} placeholder="e.g. LK21 XPT" /><button className="primary-button" type="submit">Check &amp; add vehicle</button></div></form></section>
      </main>
    </div>
  )
}

export { initialVehicles }


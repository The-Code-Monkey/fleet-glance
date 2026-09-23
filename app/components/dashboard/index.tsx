'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { loadFleetData, addVehiclesToFleet, type FleetData } from '@/lib/fleet-data'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { Intro } from './intro'
import { Stats } from './stats'
import { FleetTable } from './fleet-table'
import { BulkModal } from './bulk-modal'
import { AddVehicleSection } from './add-vehicle-section'
import type { Vehicle } from './types'

export default function Dashboard({ fleet }: { fleet: FleetData }) {
  const [accountId, setAccountId] = useState(fleet.accountId)
  const [accountName, setAccountName] = useState(fleet.accountName)
  const [accountInitial, setAccountInitial] = useState(fleet.accountInitial)
  const [date, setDate] = useState(fleet.date)
  const [heading, setHeading] = useState(fleet.heading)
  const [vehicles, setVehicles] = useState<Vehicle[]>(fleet.vehicles)
  const [plate, setPlate] = useState('')
  const [bulkPlates, setBulkPlates] = useState('')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [notice, setNotice] = useState('')

  function applyFleet(fleet: FleetData) {
    setAccountId(fleet.accountId)
    setAccountName(fleet.accountName)
    setAccountInitial(fleet.accountInitial)
    setDate(fleet.date)
    setHeading(fleet.heading)
    setVehicles(fleet.vehicles)
  }

  async function reloadFleet() {
    const supabase = createClient()
    const { data } = await supabase.auth.getUser()
    if (!data.user?.id) return
    applyFleet(await loadFleetData(supabase, data.user.id))
  }

  async function addVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registration = plate.trim().toUpperCase()
    if (!registration) return
    await addVehiclesToFleet(createClient(), accountId, [registration])
    await reloadFleet()
    setPlate('')
    setNotice(`${registration} added to your fleet`)
  }

  async function addBulkVehicles(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const registrations = bulkPlates.split(/[\n,]+/).map(value => value.trim().toUpperCase()).filter(Boolean)
    if (!registrations.length) return
    await addVehiclesToFleet(createClient(), accountId, registrations)
    await reloadFleet()
    setBulkPlates('')
    setBulkOpen(false)
    setNotice(`${registrations.length} vehicle${registrations.length === 1 ? '' : 's'} added to your fleet`)
  }

  return <div className="app-shell"><Sidebar active="dashboard" /><main className="main-content" id="dashboard"><Topbar date={date} heading={heading} accountName={accountName} accountInitial={accountInitial} />{fleet.cancelled && <p className="notice">Your subscription has been cancelled. You can still view your fleet, but new vehicles are paused and automatic checks are stopped.</p>}{fleet.cancelled ? null : <><Intro onBulkOpen={() => setBulkOpen(true)} /></>}<Stats vehicles={vehicles} /><FleetTable vehicles={vehicles} notice={notice} onRefresh={async () => { await reloadFleet(); setNotice('Fleet data is up to date') }} />{fleet.cancelled ? null : <>{bulkOpen && <BulkModal bulkPlates={bulkPlates} setBulkPlates={setBulkPlates} addBulkVehicles={addBulkVehicles} close={() => setBulkOpen(false)} />}<AddVehicleSection plate={plate} setPlate={setPlate} addVehicle={addVehicle} /></>}</main></div>
}
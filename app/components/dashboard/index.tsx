"use client";

import { useCallback, useState } from "react";

import { addVehiclesToFleet, type FleetData, loadFleetData } from "@/lib/fleet-data";
import { createClient } from "@/lib/supabase/client";

import { AddVehicleSection } from "./add-vehicle-section";
import { BulkModal } from "./bulk-modal";
import { FleetTable } from "./fleet-table";
import { Intro } from "./intro";
import { Sidebar } from "./sidebar";
import { Stats } from "./stats";
import { Topbar } from "./topbar";
import type { Vehicle } from "./types";

function useBulkImport(accountId: string, reloadFleet: () => Promise<void>, setNotice: (message: string) => void) {
  const [bulkPlates, setBulkPlates] = useState("");
  const [isBulkOpen, setIsBulkOpen] = useState(false);

  async function addBulkVehicles(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const registrations = bulkPlates
      .split(/[\n,]+/v)
      .map((value) => value.trim().toUpperCase())
      .filter(Boolean);

    if (registrations.length === 0) {
      return;
    }

    await addVehiclesToFleet(createClient(), accountId, registrations);
    await reloadFleet();
    setBulkPlates("");
    setIsBulkOpen(false);
    setNotice(`${registrations.length} vehicle${registrations.length === 1 ? "" : "s"} added to your fleet`);
  }

  const close = useCallback(() => {
    setIsBulkOpen(false);
  }, []);

  const onBulkOpen = useCallback(() => {
    setIsBulkOpen(true);
  }, []);

  return { addBulkVehicles, bulkPlates, close, isBulkOpen, onBulkOpen, setBulkPlates };
}

function useDashboardState(fleet: FleetData) {
  const [accountId, setAccountId] = useState(fleet.accountId);
  const [accountName, setAccountName] = useState(fleet.accountName);
  const [accountInitial, setAccountInitial] = useState(fleet.accountInitial);
  const [date, setDate] = useState(fleet.date);
  const [heading, setHeading] = useState(fleet.heading);
  const [vehicles, setVehicles] = useState<Vehicle[]>(fleet.vehicles);

  function applyFleet(incomingFleet: FleetData) {
    setAccountId(incomingFleet.accountId);
    setAccountName(incomingFleet.accountName);
    setAccountInitial(incomingFleet.accountInitial);
    setDate(incomingFleet.date);
    setHeading(incomingFleet.heading);
    setVehicles(incomingFleet.vehicles);
  }

  async function reloadFleet() {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const user = data.user;

    if (user === null || user === undefined) {
      return;
    }

    const userId = String(user.id);

    if (userId === "") {
      return;
    }

    applyFleet(await loadFleetData(supabase, userId));
  }

  return { accountId, accountInitial, accountName, date, heading, reloadFleet, setAccountId, vehicles };
}

function useSingleVehicleAdd(accountId: string, reloadFleet: () => Promise<void>) {
  const [plate, setPlate] = useState("");
  const [notice, setNotice] = useState("");

  async function addVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const registration = plate.trim().toUpperCase();

    if (registration === "") {
      return;
    }

    await addVehiclesToFleet(createClient(), accountId, [registration]);
    await reloadFleet();
    setPlate("");
    setNotice(`${registration} added to your fleet`);
  }

  return { addVehicle, notice, plate, setNotice, setPlate };
}

export default function Dashboard({ fleet }: { readonly fleet: FleetData }) {
  const { accountInitial, accountName, date, heading, reloadFleet, vehicles } = useDashboardState(fleet);
  const { addVehicle, notice, plate, setNotice, setPlate } = useSingleVehicleAdd(fleet.accountId, reloadFleet);
  const { addBulkVehicles, bulkPlates, close, isBulkOpen, onBulkOpen, setBulkPlates } = useBulkImport(
    fleet.accountId,
    reloadFleet,
    setNotice
  );

  const onRefresh = useCallback(() => {
    void reloadFleet();
    setNotice("Fleet data is up to date");
  }, [reloadFleet, setNotice]);

  return (
    <div className="app-shell">
      <Sidebar active="dashboard" />
      <main className="main-content" id="dashboard">
        <Topbar accountInitial={accountInitial} accountName={accountName} date={date} heading={heading} />
        {Boolean(fleet.cancelled) && (
          <p className="notice">
            Your subscription has been cancelled. You can still view your fleet, but new vehicles are paused and
            automatic checks are stopped.
          </p>
        )}
        {fleet.cancelled ? null : <Intro onBulkOpen={onBulkOpen} />}
        <Stats vehicles={vehicles} />
        <FleetTable notice={notice} onRefresh={onRefresh} vehicles={vehicles} />
        {fleet.cancelled ? null : (
          <>
            {Boolean(isBulkOpen) && (
              <BulkModal
                addBulkVehicles={addBulkVehicles}
                bulkPlates={bulkPlates}
                close={close}
                setBulkPlates={setBulkPlates}
              />
            )}
            <AddVehicleSection addVehicle={addVehicle} plate={plate} setPlate={setPlate} />
          </>
        )}
      </main>
    </div>
  );
}
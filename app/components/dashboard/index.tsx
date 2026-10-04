"use client";

import { type FormEvent, useCallback } from "react";

import {
  useBulkImport,
  useDashboardState,
  useSingleVehicleAdd,
} from "@/lib/dashboard-hooks";
import type { FleetData } from "@/lib/fleet-data";

import { AddVehicleSection } from "./add-vehicle-section";
import { BulkModal } from "./bulk-modal";
import { FleetTable } from "./fleet-table";
import { Intro } from "./intro";
import { Sidebar } from "./sidebar";
import { Stats } from "./stats";
import { Topbar } from "./topbar";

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

  const handleAddVehicle = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void addVehicle(event);
    },
    [addVehicle]
  );

  const handleAddBulkVehicles = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      void addBulkVehicles(event);
    },
    [addBulkVehicles]
  );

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
                addBulkVehicles={handleAddBulkVehicles}
                bulkPlates={bulkPlates}
                close={close}
                setBulkPlates={setBulkPlates}
              />
            )}
            <AddVehicleSection addVehicle={handleAddVehicle} plate={plate} setPlate={setPlate} />
          </>
        )}
      </main>
    </div>
  );
}
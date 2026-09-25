import { useCallback, useState } from "react";

import { addVehiclesToFleet, loadFleetData, type FleetData } from "@/lib/fleet-data";
import { createClient } from "@/lib/supabase/client";

import type { Vehicle } from "@/app/components/dashboard/types";

export function useBulkImport(accountId: string, reloadFleet: () => Promise<void>, setNotice: (message: string) => void) {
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

export function useDashboardState(fleet: FleetData) {
  const [accountId, setAccountId] = useState(fleet.accountId);
  const [accountName, setAccountName] = useState(fleet.accountName);
  const [accountInitial, setAccountInitial] = useState(fleet.accountInitial);
  const [date, setDate] = useState(fleet.date);
  const [heading, setHeading] = useState(fleet.heading);
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => [...fleet.vehicles]);

  function applyFleet(incomingFleet: FleetData) {
    setAccountId(incomingFleet.accountId);
    setAccountName(incomingFleet.accountName);
    setAccountInitial(incomingFleet.accountInitial);
    setDate(incomingFleet.date);
    setHeading(incomingFleet.heading);
    setVehicles([...incomingFleet.vehicles]);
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

export function useSingleVehicleAdd(accountId: string, reloadFleet: () => Promise<void>) {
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
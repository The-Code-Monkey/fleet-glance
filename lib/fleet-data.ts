import type { SupabaseClient } from "@supabase/supabase-js";

export interface DashboardVehicle {
  id: string;
  mot: VehicleStatus;
  motDate: string;
  recalls: number;
  registration: string;
  tax: VehicleStatus;
  vehicle: string;
}
export interface FleetData {
  hasAccountName: boolean;
  accountId: string;
  accountInitial: string;
  accountName: string;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  cancelled: boolean;
  date: string;
  greetingName: string;
  heading: string;
  vehicles: DashboardVehicle[];
}
export type VehicleStatus = "Valid" | "Due soon" | "Expired";

type EmbeddedName = { name: string } | null;

interface VehicleRow {
  brand: { name: string } | null;
  id: string;
  model: { name: string } | null;
  registration: string;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  vehicle_mots: { expiry_date: string }[] | null;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  vehicle_recalls: { status: string }[] | null;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  vehicle_tax: { expiry_date: string }[] | null;
}

const deadlineFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const calendarFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  weekday: "long",
  year: "numeric",
});

export async function addVehiclesToFleet(supabase: SupabaseClient, accountId: string, registrations: string[]) {
  const { error } = await supabase
    .from("vehicles")
    .insert(registrations.map((registration) => ({ account_id: accountId, registration })));

  if (error) {
    throw new Error("Unable to add vehicles");
  }
}

export function greetingFor(now: Date = new Date()): string {
  const hour = now.getHours();

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

export async function loadFleetData(supabase: SupabaseClient, userId: string): Promise<FleetData> {
  const { data: profile } = await supabase.from("profiles").select("account_id, email").eq("id", userId).single();
  const accountId = profile?.account_id;

  if (!accountId) {
    throw new Error("No account for user");
  }

  const { data: account } = await supabase.from("accounts").select("name, cancelled_at").eq("id", accountId).single();
  const { data: rows } = await supabase
    .from("vehicles")
    .select(
      "id, registration, brand:vehicle_brands(name), model:vehicle_models(name), vehicle_mots(expiry_date), vehicle_tax(expiry_date), vehicle_recalls(status)"
    )
    .eq("account_id", accountId)
    .order("created_at");

  const accountName = account?.name?.trim() || profile.email?.split("@")[0] || "Your business";
  const now = new Date();

  return {
    hasAccountName: Boolean(account?.name?.trim()),
    accountId,
    accountInitial: initialOf(accountName),
    accountName,
    // eslint-disable-next-line @typescript-eslint/naming-convention
    cancelled: Boolean(account?.cancelled_at),
    date: calendarFormat.format(now),
    greetingName: firstName(accountName),
    heading: `${greetingFor(now)}, ${firstName(accountName)}.`,
    vehicles: (rows ?? []).map((row) => mapVehicle(row as unknown as VehicleRow)),
  };
}

export function statusFor(expiry: string | null, now: Date = new Date()): VehicleStatus {
  if (!expiry) {
    return "Expired";
  }

  const days = Math.floor((new Date(expiry).getTime() - now.getTime()) / 1000 / 60 / 60 / 24);

  if (days < 0) {
    return "Expired";
  }

  if (days <= 30) {
    return "Due soon";
  }

  return "Valid";
}

function displayDate(expiry: string | null): string {
  return expiry ? deadlineFormat.format(new Date(`${expiry}T00:00:00`)) : "No record";
}

function firstName(name: string): string {
  return name.trim().split(/\s+/v)[0] || name;
}

function initialOf(name: string): string {
  const words = name
    .split(/\s+/v)
    .filter((w) => /[A-Za-z]/v.test(w))
    .slice(0, 2);

  return words.map((w) => w[0]!.toUpperCase()).join("") || "F";
}

// eslint-disable-next-line @typescript-eslint/naming-convention
function latestExpiry(rows: { expiry_date: string }[] | null): string | null {
  return rows?.length
    ? (rows
        .map((r) => r.expiry_date)
        .sort()
        .at(-1) ?? null)
    : null;
}

function mapVehicle(row: VehicleRow): DashboardVehicle {
  const motExpiry = latestExpiry(row.vehicle_mots);
  const taxExpiry = latestExpiry(row.vehicle_tax);
  const brand = row.brand?.name ?? null;
  const model = row.model?.name ?? null;

  return {
    id: row.id,
    mot: statusFor(motExpiry),
    motDate: displayDate(motExpiry),
    recalls: (row.vehicle_recalls ?? []).filter((r) => r.status === "open").length,
    registration: row.registration,
    tax: statusFor(taxExpiry),
    vehicle: brand && model ? `${brand} ${model}` : (brand ?? model ?? "Vehicle lookup pending"),
  };
}

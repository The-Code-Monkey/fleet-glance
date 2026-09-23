import type { SupabaseClient } from '@supabase/supabase-js'

export type VehicleStatus = 'Valid' | 'Due soon' | 'Expired'
export type DashboardVehicle = { id: string; registration: string; vehicle: string; mot: VehicleStatus; motDate: string; tax: VehicleStatus; recalls: number }
export type FleetData = { accountId: string; accountName: string; greetingName: string; accountInitial: string; date: string; heading: string; accountHasName: boolean; cancelled: boolean; vehicles: DashboardVehicle[] }

type EmbeddedName = { name: string } | null
type VehicleRow = {
  id: string
  registration: string
  brand: { name: string } | null
  model: { name: string } | null
  vehicle_mots: { expiry_date: string }[] | null
  vehicle_tax: { expiry_date: string }[] | null
  vehicle_recalls: { status: string }[] | null
}

const deadlineFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const calendarFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function statusFor(expiry: string | null, now: Date = new Date()): VehicleStatus {
  if (!expiry) return 'Expired'
  const days = Math.floor((new Date(expiry).getTime() - now.getTime()) / 1000 / 60 / 60 / 24)
  if (days < 0) return 'Expired'
  if (days <= 30) return 'Due soon'
  return 'Valid'
}

export function greetingFor(now: Date = new Date()): string {
  const hour = now.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function latestExpiry(rows: { expiry_date: string }[] | null): string | null {
  return rows?.length ? rows.map(r => r.expiry_date).sort().at(-1) ?? null : null
}

function displayDate(expiry: string | null): string {
  return expiry ? deadlineFormat.format(new Date(expiry + 'T00:00:00')) : 'No record'
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name
}

function initialOf(name: string): string {
  const words = name.split(/\s+/).filter(w => /[A-Za-z]/.test(w)).slice(0, 2)
  return words.map(w => w[0].toUpperCase()).join('') || 'F'
}

function mapVehicle(row: VehicleRow): DashboardVehicle {
  const motExpiry = latestExpiry(row.vehicle_mots)
  const taxExpiry = latestExpiry(row.vehicle_tax)
  const brand = row.brand?.name ?? null
  const model = row.model?.name ?? null
  return {
    id: row.id,
    registration: row.registration,
    vehicle: brand && model ? `${brand} ${model}` : brand ?? model ?? 'Vehicle lookup pending',
    mot: statusFor(motExpiry),
    motDate: displayDate(motExpiry),
    tax: statusFor(taxExpiry),
    recalls: (row.vehicle_recalls ?? []).filter(r => r.status === 'open').length,
  }
}

export async function loadFleetData(supabase: SupabaseClient, userId: string): Promise<FleetData> {
  const { data: profile } = await supabase.from('profiles').select('account_id, email').eq('id', userId).single()
  const accountId = profile?.account_id
  if (!accountId) throw new Error('No account for user')

  const { data: account } = await supabase.from('accounts').select('name, cancelled_at').eq('id', accountId).single()
  const { data: rows } = await supabase
    .from('vehicles')
    .select('id, registration, brand:vehicle_brands(name), model:vehicle_models(name), vehicle_mots(expiry_date), vehicle_tax(expiry_date), vehicle_recalls(status)')
    .eq('account_id', accountId)
    .order('created_at')

  const accountName = account?.name?.trim() || profile.email?.split('@')[0] || 'Your business'
  const now = new Date()
  return {
    accountId,
    accountName,
    greetingName: firstName(accountName),
    accountInitial: initialOf(accountName),
    date: calendarFormat.format(now),
    heading: `${greetingFor(now)}, ${firstName(accountName)}.`,
    accountHasName: Boolean(account?.name?.trim()),
    cancelled: Boolean(account?.cancelled_at),
    vehicles: (rows ?? []).map(row => mapVehicle(row as unknown as VehicleRow)),
  }
}

export async function addVehiclesToFleet(supabase: SupabaseClient, accountId: string, registrations: string[]) {
  const { error } = await supabase.from('vehicles').insert(registrations.map(registration => ({ account_id: accountId, registration })))
  if (error) throw new Error('Unable to add vehicles')
}
'use server'

export async function addVehicle(formData: FormData) {
  const registration = String(formData.get('registration') ?? '').trim().toUpperCase()
  if (!registration) return { ok: false, error: 'Enter a vehicle registration.' }
  return { ok: true, registration }
}

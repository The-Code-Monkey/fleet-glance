"use server";

export async function addVehicle(formData: FormData) {
  const registration = String(formData.get("registration") ?? "")
    .trim()
    .toUpperCase();

  if (!registration) {
    return { error: "Enter a vehicle registration.", isOk: false };
  }

  return { isOk: true, registration };
}

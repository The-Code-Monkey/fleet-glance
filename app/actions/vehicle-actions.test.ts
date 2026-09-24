

import { addVehicle } from "./vehicle-actions";

function form(values: { [key: string]: string }) {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
}

describe("addVehicle", () => {
  it("accepts a valid registration", async () => {
    await expect(addVehicle(form({ registration: "lk21 xpt" }))).resolves.toEqual({
      isOk: true,
      registration: "LK21 XPT",
    });
  });

  it("trims and normalises surrounding whitespace and case", async () => {
    await expect(addVehicle(form({ registration: "  yr19  kdv  " }))).resolves.toEqual({
      isOk: true,
      registration: "YR19  KDV",
    });
    await expect(addVehicle(form({ registration: "ma72 rou" }))).resolves.toEqual({
      isOk: true,
      registration: "MA72 ROU",
    });
  });

  it("rejects an empty registration", async () => {
    await expect(addVehicle(form({}))).resolves.toEqual({ error: "Enter a vehicle registration.", isOk: false });
  });

  it("rejects a whitespace-only registration", async () => {
    await expect(addVehicle(form({ registration: "   " }))).resolves.toEqual({
      error: "Enter a vehicle registration.",
      isOk: false,
    });
  });
});

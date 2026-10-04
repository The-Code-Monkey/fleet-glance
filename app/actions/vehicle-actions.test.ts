import { addVehicle } from "./vehicle-actions";

function form(values: { readonly [key: string]: string }) {
  const data = new FormData();

  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }

  return data;
}

describe("addVehicle", () => {
  it("accepts a valid registration", () => {
    expect(addVehicle(form({ registration: "lk21 xpt" }))).toEqual({
      isOk: true,
      registration: "LK21 XPT",
    });
  });

  it("trims and normalises surrounding whitespace and case", () => {
    expect(addVehicle(form({ registration: "  yr19  kdv  " }))).toEqual({
      isOk: true,
      registration: "YR19  KDV",
    });
    expect(addVehicle(form({ registration: "ma72 rou" }))).toEqual({
      isOk: true,
      registration: "MA72 ROU",
    });
  });

  it("rejects an empty registration", () => {
    expect(addVehicle(form({}))).toEqual({ error: "Enter a vehicle registration.", isOk: false });
  });

  it("rejects a whitespace-only registration", () => {
    expect(addVehicle(form({ registration: "   " }))).toEqual({
      error: "Enter a vehicle registration.",
      isOk: false,
    });
  });
});
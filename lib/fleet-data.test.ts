import {  vi } from "vitest";

import { addVehiclesToFleet, greetingFor, loadFleetData, statusFor } from "./fleet-data";

const now = new Date("2026-02-15T12:00:00Z");

describe("statusFor", () => {
  it("treats missing data as expired", () => {
    expect(statusFor(null, now)).toBe("Expired");
  });

  it("marks a future expiry as Valid", () => {
    expect(statusFor("2026-05-01", now)).toBe("Valid");
  });

  it("flags records within 30 days as due soon", () => {
    expect(statusFor("2026-02-20", now)).toBe("Due soon");
  });

  it("flags past expiry as Expired", () => {
    expect(statusFor("2026-01-01", now)).toBe("Expired");
  });
});

describe("greetingFor", () => {
  it("greets by the time of day", () => {
    expect(greetingFor(new Date("2026-02-15T09:00:00Z"))).toBe("Good morning");
    expect(greetingFor(new Date("2026-02-15T14:00:00Z"))).toBe("Good afternoon");
    expect(greetingFor(new Date("2026-02-15T20:00:00Z"))).toBe("Good evening");
  });
});

const supabaseMock = {
  from: vi.fn(),
};

function chain(row: unknown) {
  const builder = {
    eq: vi.fn(() => builder),
    insert: vi.fn().mockResolvedValue({ error: null }),
    order: vi.fn(() => builder),
    select: vi.fn(() => builder),
    single: vi.fn().mockResolvedValue({ data: row, error: null }),

    then: (resolve: (value: { data: unknown; error: null }) => void) => {
      resolve({ data: row, error: null });
    },
  };

  return builder;
}

describe("loadFleetData", () => {
  it("loads account details and mapped vehicles", async () => {
    const profile = { account_id: "acct-1", email: "rowan@company.co.uk" };
    const account = { name: "Rowan & Co." };
    const vehicles = [
      {
        brand: { name: "Ford" },
        id: "v1",
        model: { name: "Transit Custom" },
        registration: "LK21 XPT",
        vehicle_mots: [{ expiry_date: "2026-05-01" }],
        vehicle_recalls: [{ status: "open" }],
        vehicle_tax: [{ expiry_date: "2026-08-01" }],
      },
      {
        brand: null,
        id: "v2",
        model: null,
        registration: "YR19 KDV",
        vehicle_mots: null,
        vehicle_recalls: [],
        vehicle_tax: null,
      },
    ];

    supabaseMock.from.mockReturnValueOnce(chain(profile));
    supabaseMock.from.mockReturnValueOnce(chain(account));
    supabaseMock.from.mockReturnValueOnce(chain(vehicles));

    const fleet = await loadFleetData(supabaseMock as never, "user-1");

    expect(fleet.accountId).toBe("acct-1");
    expect(fleet.accountName).toBe("Rowan & Co.");
    expect(fleet.greetingName).toBe("Rowan");
    expect(fleet.accountInitial).toBe("RC");
    expect(fleet.hasAccountName).toBe(true);
    expect(fleet.cancelled).toBe(false);
    expect(fleet.heading).toMatch(/^Good (afternoon|evening|morning), Rowan\.$/v);
    expect(fleet.vehicles[0]).toMatchObject({ recalls: 1, registration: "LK21 XPT", vehicle: "Ford Transit Custom" });
    expect(fleet.vehicles[1]).toMatchObject({ registration: "YR19 KDV", vehicle: "Vehicle lookup pending" });
  });

  it("falls back to the email local part when the account has no name", async () => {
    const profile = { account_id: "acct-1", email: "sarah@company.co.uk" };
    const account = { name: null };
    const vehicles: unknown[] = [];

    supabaseMock.from.mockReset();
    supabaseMock.from.mockReturnValueOnce(chain(profile));
    supabaseMock.from.mockReturnValueOnce(chain(account));
    supabaseMock.from.mockReturnValueOnce(chain(vehicles));

    const fleet = await loadFleetData(supabaseMock as never, "user-1");

    expect(fleet.accountName).toBe("sarah");
    expect(fleet.greetingName).toBe("sarah");
  });

  it("throws when the user has no profile", async () => {
    supabaseMock.from.mockReset();
    supabaseMock.from.mockReturnValueOnce(chain(null));
    await expect(loadFleetData(supabaseMock as never, "user-1")).rejects.toThrow("No account for user");
  });
});

describe("addVehiclesToFleet", () => {
  it("inserts each registration into the vehicles table", async () => {
    supabaseMock.from.mockReset();
    supabaseMock.from.mockReturnValueOnce(chain(null));
    await addVehiclesToFleet(supabaseMock as never, "acct-1", ["AB12 CDE", "FG34 HIJ"]);
    expect(supabaseMock.from).toHaveBeenCalledWith("vehicles");
    expect(supabaseMock.from.mock.results[0]!.value.insert).toHaveBeenCalledWith([
      { account_id: "acct-1", registration: "AB12 CDE" },
      { account_id: "acct-1", registration: "FG34 HIJ" },
    ]);
  });
});

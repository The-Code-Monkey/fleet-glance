

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Dashboard from "./dashboard";

const { loadFleetDataMock, replaceMock, supabaseMock } = vi.hoisted(() => ({
  loadFleetDataMock: vi.fn(),
  replaceMock: vi.fn(),

  supabaseMock: {
    auth: {
      getUser: vi.fn(),
    },
  },
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => supabaseMock,
}));

vi.mock("@/lib/fleet-data", () => ({
  addVehiclesToFleet: vi.fn().mockResolvedValue(undefined),
  loadFleetData: loadFleetDataMock,
}));

const sampleFleet = {
  accountId: "acct-1",
  accountInitial: "RC",
  accountName: "Rowan & Co.",
  cancelled: false,
  date: "Tuesday, 22 October 2024",
  greetingName: "Rowan",
  hasAccountName: true,
  heading: "Good morning, Rowan.",

  vehicles: [
    {
      id: "v1",
      mot: "Valid" as const,
      motDate: "14 Mar 2025",
      recalls: 0,
      registration: "LK21 XPT",
      tax: "Valid" as const,
      vehicle: "Ford Transit Custom",
    },
    {
      id: "v2",
      mot: "Valid" as const,
      motDate: "22 Jan 2025",
      recalls: 0,
      registration: "MA72 ROU",
      tax: "Valid" as const,
      vehicle: "Vauxhall Vivaro",
    },
  ],
};

const cancelledFleet = { ...sampleFleet, cancelled: true };

async function renderDashboard() {
  const view = render(<Dashboard fleet={sampleFleet} />);

  expect(await screen.findByText("Good morning, Rowan.")).toBeInTheDocument();

  return view;
}

describe("Dashboard", () => {
  beforeEach(() => {
    supabaseMock.auth.getUser.mockReset();
    replaceMock.mockClear();
    loadFleetDataMock.mockReset();
    loadFleetDataMock.mockResolvedValue(sampleFleet);
  });

  it("renders the fleet summary and vehicle table for a signed-in user", async () => {
    await renderDashboard();
    expect(screen.getByText("Total vehicles")).toBeInTheDocument();
    expect(screen.getByText("LK21 XPT")).toBeInTheDocument();
    expect(screen.getByText("Ford Transit Custom")).toBeInTheDocument();
    expect(screen.getAllByText("Valid").length).toBeGreaterThan(0);
    expect(screen.getByText("Rowan & Co.")).toBeInTheDocument();
  });

  it("adds a single vehicle via the registration form", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();

    const input = screen.getByLabelText("Vehicle registration");

    await user.type(input, "lk21 xpt");
    await user.click(screen.getByRole("button", { name: "Check & add vehicle" }));
    expect(screen.getByRole("status")).toHaveTextContent("LK21 XPT added to your fleet");
  });

  it("opens the bulk modal, adds multiple vehicles and closes it", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));

    const dialog = await screen.findByRole("dialog", { name: "Add bulk VRMs" });
    const textarea = screen.getByLabelText("Vehicle registrations");

    await user.type(textarea, "AB12 CDE\nfg34 hij, KL56 MN");
    await user.click(screen.getByRole("button", { name: "Check & add vehicles" }));
    expect(screen.getByRole("status")).toHaveTextContent("3 vehicles added to your fleet");
    expect(dialog).not.toBeInTheDocument();
  });

  it("cancelling the bulk dialog closes it without adding vehicles", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));
    expect(await screen.findByRole("dialog", { name: "Add bulk VRMs" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the bulk dialog from its × close button", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));
    expect(await screen.findByRole("dialog", { name: "Add bulk VRMs" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close bulk vehicle dialog" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a notice when refresh data is clicked", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "↻ Refresh data" }));
    expect(screen.getByRole("status")).toHaveTextContent("Fleet data is up to date");
  });

  it("ignores an empty single vehicle submission", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.type(screen.getByLabelText("Vehicle registration"), "   ");
    await user.click(screen.getByRole("button", { name: "Check & add vehicle" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryAllByText("Vehicle lookup pending")).toHaveLength(0);
  });

  it("ignores an empty bulk submission", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));
    expect(await screen.findByRole("dialog", { name: "Add bulk VRMs" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Check & add vehicles" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("closes the bulk modal when the backdrop is clicked", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));

    const dialog = await screen.findByRole("dialog", { name: "Add bulk VRMs" });

    await user.pointer({
      coords: { clientX: 4, clientY: 4 },
      keys: "[MouseLeft]",
      target: screen.getByRole("presentation"),
    });
    expect(dialog).not.toBeInTheDocument();
  });

  it("uses a singular notice when a single bulk vehicle is added", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });

    const user = userEvent.setup();

    await renderDashboard();
    await user.click(screen.getByRole("button", { name: "＋ Add bulk VRMs" }));
    expect(await screen.findByRole("dialog", { name: "Add bulk VRMs" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Vehicle registrations"), "AB12 CDE");
    await user.click(screen.getByRole("button", { name: "Check & add vehicles" }));
    expect(screen.getByRole("status")).toHaveTextContent("1 vehicle added to your fleet");
  });

  it("hides add-vehicle controls and shows a notice when the account is cancelled", async () => {
    supabaseMock.auth.getUser.mockResolvedValue({ data: { user: { id: "1" } } });
    render(<Dashboard fleet={cancelledFleet} />);
    expect(await screen.findByText("Good morning, Rowan.")).toBeInTheDocument();
    expect(screen.getByText(/Your subscription has been cancelled/v)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "＋ Add bulk VRMs" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check & add vehicle" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Vehicle registration")).not.toBeInTheDocument();
    expect(screen.getByText("LK21 XPT")).toBeInTheDocument();
  });
});

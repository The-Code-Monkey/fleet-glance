/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/require-await, @typescript-eslint/prefer-destructuring */
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SignupPaymentForm } from "./signup-payment-form";

const { assignMock, startCheckoutMock } = vi.hoisted(() => ({
  assignMock: vi.fn(),
  startCheckoutMock: vi.fn(),
}));

vi.mock("@/app/actions/stripe", () => ({
  startFleetGlanceCheckout: startCheckoutMock,
}));

function stubLocation() {
  const original = globalThis.location;

  Object.defineProperty(globalThis, "location", {
     

    configurable: true,
    value: { ...original, assign: assignMock, href: "http://localhost:3000/auth/signup" },
     

    writable: true,
  });
}

describe("SignupPaymentForm", () => {
  beforeEach(() => {
    startCheckoutMock.mockReset();
    startCheckoutMock.mockResolvedValue("https://checkout.stripe.com/c/pay/xyz");
    assignMock.mockClear();
    stubLocation();
  });

  it("renders the plan options and a default monthly price", () => {
    render(<SignupPaymentForm />);
    expect(screen.getByRole("heading", { name: "Start with your fleet." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /StandardEmail/v })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ProSMS/v })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument();
  });

  it("switches to yearly billing and updates the price", async () => {
    const user = userEvent.setup();

    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /Yearly/v }));
    expect(screen.getByRole("button", { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /ProSMS/v }));
    expect(screen.getByRole("button", { name: /Continue for £136\.80 \/ year/v })).toBeInTheDocument();
  });

  it("adds extra vehicle charges above five", () => {
    render(<SignupPaymentForm />);

    const count = screen.getByLabelText(/How many vehicles/v);

    fireEvent.change(count, { target: { value: "7" } });
    expect(screen.getByRole("button", { name: /Continue for £9.00 \/ month/ })).toBeInTheDocument();
  });

  it("prices the pro plan on monthly billing", async () => {
    const user = userEvent.setup();

    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /ProSMS/v }));
    expect(screen.getByRole("button", { name: /Continue for £12.00 \/ month/ })).toBeInTheDocument();
  });

  it("switches back to monthly billing from yearly", async () => {
    const user = userEvent.setup();

    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /Yearly/v }));
    expect(screen.getByRole("button", { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByRole("button", { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument();
  });

  it("falls back to the base price when the vehicle count is cleared", async () => {
    render(<SignupPaymentForm />);

    const count = screen.getByLabelText("How many vehicles?");

    fireEvent.change(count, { target: { value: "7" } });
    expect(screen.getByRole("button", { name: /Continue for £9.00 \/ month/ })).toBeInTheDocument();
    fireEvent.change(count, { target: { value: "" } });
    expect(screen.getByRole("button", { name: /Continue for £5.00 \/ month/ })).toBeInTheDocument();
  });

  it("selects the standard plan", async () => {
    render(<SignupPaymentForm />);

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Yearly/v }));
    await user.click(screen.getByRole("button", { name: /ProSMS/v }));
    expect(screen.getByRole("button", { name: /Continue for £136\.80 \/ year/v })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /StandardEmail/v }));
    expect(screen.getByRole("button", { name: /Continue for £57.00 \/ year/ })).toBeInTheDocument();
  });

  it("opens the enterprise contact mailto link", async () => {
    const user = userEvent.setup();

    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /Enterprise/v }));
    expect(assignMock).toHaveBeenCalledWith("mailto:hello@fleetglance.co.uk?subject=Enterprise%20FleetGlance%20quote");
  });

  it("starts checkout with the selected plan, billing and vehicle count", async () => {
    const user = userEvent.setup();

    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /Yearly/v }));
    await user.click(screen.getByRole("button", { name: /ProSMS/v }));
    fireEvent.change(screen.getByLabelText(/How many vehicles/v), { target: { value: "10" } });
    await user.click(screen.getByRole("button", { name: /Continue for £/v }));
    expect(startCheckoutMock).toHaveBeenCalledWith("pro", "yearly", 10);
    expect(assignMock).toHaveBeenCalledWith("https://checkout.stripe.com/c/pay/xyz");
  });

  it("shows an error and re-enables the button when checkout fails", async () => {
    const user = userEvent.setup();

    startCheckoutMock.mockRejectedValue(new Error("stripe down"));
    render(<SignupPaymentForm />);
    await user.click(screen.getByRole("button", { name: /Continue for £/v }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Checkout is temporarily unavailable. Please try again."
    );
    expect(screen.getByRole("button", { name: /Continue for £/v })).toBeEnabled();
    expect(assignMock).not.toHaveBeenCalled();
  });
});

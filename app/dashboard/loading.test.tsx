import { render, screen } from "@testing-library/react";

import Loading from "./loading";

describe("Dashboard loading", () => {
  it("renders a full dashboard skeleton", () => {
    render(<Loading />);

    expect(screen.getByLabelText("Loading your fleet")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeInTheDocument();
    expect(screen.getByRole("table", { hidden: true })).toBeInTheDocument();
    expect(screen.getAllByRole("row", { hidden: true }).length).toBeGreaterThan(4);
  });
});

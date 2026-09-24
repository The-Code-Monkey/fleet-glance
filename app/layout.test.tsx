import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import RootLayout, { metadata, viewport } from "./layout";

const analyticsMock = vi.hoisted(() => vi.fn(() => <div aria-label="analytics" />));

// eslint-disable-next-line @typescript-eslint/naming-convention
vi.mock("@vercel/analytics/next", () => ({ Analytics: analyticsMock }));

vi.mock("./globals.css", () => ({}));

describe("RootLayout", () => {
  it("renders children inside an English document with analytics", () => {
    render(
      <RootLayout>
        <p>Dashboard content</p>
      </RootLayout>
    );
    expect(document.documentElement).toHaveAttribute("lang", "en");
    expect(screen.getByText("Dashboard content")).toBeInTheDocument();
    expect(screen.getByLabelText("analytics")).toBeInTheDocument();
  });

  it("configures defaults for metadata and viewport", () => {
    expect(metadata.description).toContain("MOTs");
    expect(metadata).toMatchObject({
      title: { default: "FleetGlance | Fleet Management for UK Businesses", template: "%s | FleetGlance" },
    });
    expect(metadata.openGraph).toMatchObject({ locale: "en_GB", siteName: "FleetGlance" });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(viewport).toMatchObject({ colorScheme: "light", themeColor: "#f4f5f0" });
  });
});

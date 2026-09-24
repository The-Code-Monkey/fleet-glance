import { render, screen } from "@testing-library/react";

import CookiesPage from "../cookies/page";
import PrivacyPage from "../privacy/page";
import TermsPage from "./page";

describe("legal pages", () => {
  it("renders the terms of service inside the legal shell", () => {
    render(<TermsPage />);
    expect(screen.getByRole("heading", { name: "Terms of Service" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/auth/login");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
  });

  it("renders the privacy policy", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeInTheDocument();
  });

  it("renders the cookie policy", () => {
    render(<CookiesPage />);
    expect(screen.getByRole("heading", { name: "Cookie Policy" })).toBeInTheDocument();
  });
});



import { getProduct, PRODUCTS } from "./products";

describe("PRODUCTS", () => {
  it("exposes four plans with GBP prices", () => {
    expect(PRODUCTS.standardMonthly).toMatchObject({
      currency: "gbp",
      id: "standard-monthly",
      name: "Standard plan",
      priceInCents: 500,
    });
    expect(PRODUCTS.standardYearly).toMatchObject({ currency: "gbp", id: "standard-yearly", priceInCents: 5700 });
    expect(PRODUCTS.proMonthly).toMatchObject({ currency: "gbp", id: "pro-monthly", priceInCents: 1200 });
    expect(PRODUCTS.proYearly).toMatchObject({ currency: "gbp", id: "pro-yearly", priceInCents: 13_680 });
  });

  it("yearly plans price at 12 months minus 5%", () => {
    expect(PRODUCTS.standardYearly.priceInCents).toBe(PRODUCTS.standardMonthly.priceInCents * 12 * 0.95);
    expect(PRODUCTS.proYearly.priceInCents).toBe(PRODUCTS.proMonthly.priceInCents * 12 * 0.95);
  });
});

describe("getProduct", () => {
  it("returns the standard monthly product", () => {
    expect(getProduct("standard", "monthly")).toBe(PRODUCTS.standardMonthly);
  });

  it("returns the standard yearly product", () => {
    expect(getProduct("standard", "yearly")).toBe(PRODUCTS.standardYearly);
  });

  it("returns the pro monthly product", () => {
    expect(getProduct("pro", "monthly")).toBe(PRODUCTS.proMonthly);
  });

  it("returns the pro yearly product", () => {
    expect(getProduct("pro", "yearly")).toBe(PRODUCTS.proYearly);
  });
});

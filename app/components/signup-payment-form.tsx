"use client";

import { useCallback } from "react";

import { BASE_PRICES, DECIMAL_PLACES, ENTERPRISE_MAILTO, MAX_VEHICLE_COUNT, MIN_VEHICLE_COUNT } from "@/lib/constants";
import { useCheckout, usePricingSelection } from "@/lib/pricing";

function SignupPaymentForm() {
  const { billing, handleSetBilling, handleSetPlan, handleVehicleCountChange, plan, total, vehicleCount } =
    usePricingSelection();
  const { error, handleCheckoutClick, isLoading } = useCheckout(billing, plan, vehicleCount);
  const handleEnterpriseClick = useCallback(() => {
    globalThis.location.assign(ENTERPRISE_MAILTO);
  }, []);

  return (
    <main className="auth-shell">
      <section className="auth-card paywall-card">
        <a className="brand auth-brand" href="/">
          <span className="brand-mark">F</span>
          <strong>FleetGlance</strong>
          <small>Vehicle operations</small>
        </a>
        <div className="auth-copy">
          <p className="eyebrow">Fleet compliance, without the chase</p>
          <h1>Start with your fleet.</h1>
          <p>Choose your plan and complete payment to create your FleetGlance account.</p>
        </div>

        <fieldset aria-label="Billing cycle" className="billing-toggle">
          <button
            className={billing === "monthly" ? "selected" : ""}
            id="monthly"
            onClick={handleSetBilling}
            type="button"
          >
            Monthly
          </button>
          <button
            className={billing === "yearly" ? "selected" : ""}
            id="yearly"
            onClick={handleSetBilling}
            type="button"
          >
            Yearly <small>5% off</small>
          </button>
        </fieldset>

        <div className="tier-grid">
          <button
            className={`tier-option ${plan === "standard" ? "selected" : ""}`}
            id="standard"
            onClick={handleSetPlan}
            type="button"
          >
            <strong>Standard</strong>
            <span>Email alerts &amp; core tracking</span>
            <b>
              £{BASE_PRICES.standard[billing].toFixed(DECIMAL_PLACES)}
              <small> / {billing === "monthly" ? "month" : "year"}</small>
            </b>
          </button>
          <button
            className={`tier-option ${plan === "pro" ? "selected" : ""}`}
            id="pro"
            onClick={handleSetPlan}
            type="button"
          >
            <strong>Pro</strong>
            <span>SMS, multiple users &amp; documents</span>
            <b>
              £{BASE_PRICES.pro[billing].toFixed(DECIMAL_PLACES)}
              <small> / {billing === "monthly" ? "month" : "year"}</small>
            </b>
          </button>
        </div>

        <button className="enterprise-card" onClick={handleEnterpriseClick} type="button">
          <strong>Enterprise</strong>
          <small>
            Everything in Pro, plus direct API access, bulk CSV scheduling, custom reporting and a dedicated account
            manager.
          </small>
          <span className="enterprise-link">
            Contact us for a tailored quote <b>→</b>
          </span>
        </button>

        <label className="vehicle-count" htmlFor="vehicle-count">
          How many vehicles?{" "}
          <input
            id="vehicle-count"
            max={MAX_VEHICLE_COUNT}
            min={MIN_VEHICLE_COUNT}
            onChange={handleVehicleCountChange}
            type="number"
            value={vehicleCount}
          />
        </label>

        <button className="primary-button auth-submit" disabled={isLoading} onClick={handleCheckoutClick} type="button">
          {isLoading
            ? "Opening secure checkout…"
            : `Continue for £${total.toFixed(DECIMAL_PLACES)} / ${billing === "monthly" ? "month" : "year"}`}
        </button>

        {Boolean(error) && (
          <p className="auth-message" role="alert">
            {error}
          </p>
        )}

        <p className="auth-switch">
          <a href="/auth/login">Already have an account? Sign in</a>
        </p>
      </section>
    </main>
  );
}

export { SignupPaymentForm };
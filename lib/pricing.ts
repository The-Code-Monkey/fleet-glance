import { type ChangeEvent, type MouseEvent, useCallback, useState } from "react";

import { startFleetGlanceCheckout } from "@/app/actions/stripe";
import { BASE_PRICES, BASE_VEHICLE_ALLOWANCE, BILLING_MULTIPLIER, EXTRA_RATES, MIN_VEHICLE_COUNT } from "@/lib/constants";

export type BasePricesType = keyof typeof BASE_PRICES;

export type BillingMultiplierType = keyof typeof BILLING_MULTIPLIER;

export function calculateTotal(plan: BasePricesType, billing: BillingMultiplierType, vehicleCount: number): number {
  const { [plan]: setPlan } = BASE_PRICES;
  const { [billing]: base } = setPlan;

  const { [plan]: extraRate } = EXTRA_RATES;
  const { [billing]: multiplier } = BILLING_MULTIPLIER;
  const extraVehicles = Math.max(0, vehicleCount - BASE_VEHICLE_ALLOWANCE);

  return base + extraVehicles * extraRate * multiplier;
}

export function useCheckout(billing: BillingMultiplierType, plan: BasePricesType, vehicleCount: number) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function runCheckout() {
    setIsLoading(true);
    setError("");

    try {
      const checkoutUrl = await startFleetGlanceCheckout(plan, billing, vehicleCount);

      globalThis.location.assign(checkoutUrl);
    } catch {
      setError("Checkout is temporarily unavailable. Please try again.");
      setIsLoading(false);
    }
  }

  const handleCheckoutClick = useCallback(() => {
    void runCheckout();
  }, [runCheckout]);

  return { error, handleCheckoutClick, isLoading };
}

export function usePricingSelection() {
  const [plan, setPlan] = useState<BasePricesType>("standard");
  const [billing, setBilling] = useState<BillingMultiplierType>("monthly");
  const [vehicleCount, setVehicleCount] = useState(BASE_VEHICLE_ALLOWANCE);
  const total = calculateTotal(plan, billing, vehicleCount);

  const handleSetBilling = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    setBilling(event.currentTarget.id as BillingMultiplierType);
  }, []);

  const handleSetPlan = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    setPlan(event.currentTarget.id as BasePricesType);
  }, []);

  const handleVehicleCountChange = useCallback((event: Readonly<ChangeEvent<HTMLInputElement>>) => {
    setVehicleCount(Number(event.target.value) || MIN_VEHICLE_COUNT);
  }, []);

  return { billing, handleSetBilling, handleSetPlan, handleVehicleCountChange, plan, total, vehicleCount };
}
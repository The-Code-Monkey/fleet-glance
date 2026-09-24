
export const BASE_VEHICLE_ALLOWANCE = 5;

export const MIN_VEHICLE_COUNT = 1;

export const MAX_VEHICLE_COUNT = 500;

export const DECIMAL_PLACES = 2;



export const BASE_PRICES = {
  standard: { monthly: 5, yearly: 57 },
  pro: { monthly: 12, yearly: 136.8 },
} as const;


export const EXTRA_RATES = {
  standard: 2,
  pro: 4,
} as const;


export const BILLING_MULTIPLIER = {
  monthly: 1,
  yearly: 11.4,
} as const;


export const ENTERPRISE_MAILTO = "mailto:hello@fleetglance.co.uk?subject=Enterprise%20FleetGlance%20quote";

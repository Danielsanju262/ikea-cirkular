// Central, configurable pricing parameters for IKEA Cirkulär.
// Change values here; every price in the app is derived from them.

export type TierId = "basic" | "comfort" | "complete";

export interface TierPricing {
  /** Delivery and handling cost per package, in euros. */
  deliveryCost: number;
  /** Monthly maintenance cost per package, in euros. */
  monthlyMaintenanceCost: number;
  /** Profit markup applied to the monthly furniture value (0.10 = 10%). */
  markupRate: number;
}

export const TIER_PRICING: Record<TierId, TierPricing> = {
  basic: { deliveryCost: 60, monthlyMaintenanceCost: 2, markupRate: 0.1 },
  comfort: { deliveryCost: 75, monthlyMaintenanceCost: 3, markupRate: 0.12 },
  complete: { deliveryCost: 90, monthlyMaintenanceCost: 4, markupRate: 0.13 },
};

export const TIER_ORDER: TierId[] = ["basic", "comfort", "complete"];

export const TIER_LABELS: Record<TierId, string> = {
  basic: "Basic",
  comfort: "Comfort",
  complete: "Complete",
};

/** Number of monthly furniture payments after which the customer owns an item. */
export const OWNERSHIP_INSTALMENTS = 24;

export type CommitmentMonths = 3 | 6 | 9 | 12;

export const COMMITMENT_OPTIONS: { months: CommitmentMonths; label: string }[] = [
  { months: 3, label: "Maximum flexibility" },
  { months: 6, label: "Short-term living" },
  { months: 9, label: "Extended stay" },
  { months: 12, label: "Lower monthly payments" },
];

/** Discount on new accessories bought together with a rental package. */
export const ADDON_DISCOUNT_RATE = 0.05;

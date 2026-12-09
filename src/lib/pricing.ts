import {
  OWNERSHIP_INSTALMENTS,
  TIER_PRICING,
  type CommitmentMonths,
  type TierId,
} from "@/data/pricing-config";

export interface RentBreakdown {
  /** Second-hand value spread over the ownership period. The only part that counts towards ownership. */
  monthlyFurnitureValue: number;
  profitMarkup: number;
  /** Delivery and handling recovery; only charged during the minimum commitment. */
  deliveryShare: number;
  maintenanceShare: number;
  /** Full-precision monthly rent during the minimum commitment. */
  initialMonthlyRent: number;
  /** Full-precision monthly rent after the minimum commitment. */
  loyaltyMonthlyRent: number;
}

/** Rounds to whole cents (half up), guarding against binary floating point noise. */
export function roundCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Monthly rent for one item. The second-hand value already reflects condition,
 * so no further condition discount is applied.
 */
export function calculateItemRent(
  secondHandValue: number,
  tier: TierId,
  packageItemLimit: number,
  commitmentMonths: CommitmentMonths,
): RentBreakdown {
  const params = TIER_PRICING[tier];
  const monthlyFurnitureValue = secondHandValue / OWNERSHIP_INSTALMENTS;
  const profitMarkup = monthlyFurnitureValue * params.markupRate;
  const deliveryShare = params.deliveryCost / packageItemLimit / commitmentMonths;
  const maintenanceShare = params.monthlyMaintenanceCost / packageItemLimit;
  const loyaltyMonthlyRent = monthlyFurnitureValue + profitMarkup + maintenanceShare;
  return {
    monthlyFurnitureValue,
    profitMarkup,
    deliveryShare,
    maintenanceShare,
    initialMonthlyRent: loyaltyMonthlyRent + deliveryShare,
    loyaltyMonthlyRent,
  };
}

/** Billed amounts for one item: each rent is rounded to cents once, and totals add those up. */
export function billedItemRent(
  secondHandValue: number,
  tier: TierId,
  packageItemLimit: number,
  commitmentMonths: CommitmentMonths,
): { initial: number; loyalty: number } {
  const b = calculateItemRent(secondHandValue, tier, packageItemLimit, commitmentMonths);
  return { initial: roundCents(b.initialMonthlyRent), loyalty: roundCents(b.loyaltyMonthlyRent) };
}

/** Instalments still to pay until ownership once the minimum commitment is complete. */
export function remainingInstalmentsAfterCommitment(commitmentMonths: number): number {
  return Math.max(0, OWNERSHIP_INSTALMENTS - commitmentMonths);
}

export interface OrderTotals {
  initialMonthly: number;
  loyaltyMonthly: number;
  monthlySaving: number;
  deposit: number;
  addOnsTotal: number;
  payableToday: number;
  commitmentRentTotal: number;
}

/**
 * Order totals. The first month's rent, a refundable deposit equal to one initial
 * monthly payment, and one-time add-ons are payable at checkout. Delivery and
 * maintenance are never charged separately: they are inside the monthly rent.
 */
export function calculateOrderTotals(
  secondHandValues: number[],
  tier: TierId,
  packageItemLimit: number,
  commitmentMonths: CommitmentMonths,
  addOnsTotal: number,
): OrderTotals {
  let initialCents = 0;
  let loyaltyCents = 0;
  for (const value of secondHandValues) {
    const r = billedItemRent(value, tier, packageItemLimit, commitmentMonths);
    initialCents += Math.round(r.initial * 100);
    loyaltyCents += Math.round(r.loyalty * 100);
  }
  const initialMonthly = initialCents / 100;
  const loyaltyMonthly = loyaltyCents / 100;
  const addOns = roundCents(addOnsTotal);
  return {
    initialMonthly,
    loyaltyMonthly,
    monthlySaving: (initialCents - loyaltyCents) / 100,
    deposit: initialMonthly,
    addOnsTotal: addOns,
    payableToday: roundCents(initialMonthly * 2 + addOns),
    commitmentRentTotal: (initialCents * commitmentMonths) / 100,
  };
}

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export function formatEuro(amount: number): string {
  return euro.format(roundCents(amount));
}

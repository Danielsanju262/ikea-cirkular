import { getProduct, type Product } from "@/data/inventory";
import {
  tierItemLimit,
  type CategoryId,
  type PackageDefinition,
  type TierSlot,
} from "@/data/packages";
import type { CommitmentMonths, TierId } from "@/data/pricing-config";
import { billedItemRent, calculateOrderTotals, type OrderTotals } from "./pricing";

export interface Selection {
  /** Unique id of this picked item, so two of the same product can be told apart. */
  uid: string;
  category: CategoryId;
  productId: string;
}

export function countInCategory(selections: Selection[], category: CategoryId): number {
  return selections.filter((s) => s.category === category).length;
}

export function countOfProduct(selections: Selection[], productId: string): number {
  return selections.filter((s) => s.productId === productId).length;
}

export type SelectBlock = "not-in-tier" | "category-full" | "package-full" | "out-of-stock";

/**
 * Why a product cannot be added, or null when it can. A tier fixes both how many
 * items each category takes and the overall item limit; more needs a tier upgrade.
 */
export function selectionBlock(
  pkg: PackageDefinition,
  tier: TierId,
  selections: Selection[],
  product: Product,
): SelectBlock | null {
  const slot = pkg.tiers[tier].find((s) => s.category === product.category);
  if (!slot) return "not-in-tier";
  if (countOfProduct(selections, product.id) >= product.availableQuantity) return "out-of-stock";
  if (countInCategory(selections, product.category) >= slot.quantity) return "category-full";
  if (selections.length >= tierItemLimit(pkg, tier)) return "package-full";
  return null;
}

/** Keeps only the selections that still fit when the package or tier changes. */
export function fitSelections(
  pkg: PackageDefinition,
  tier: TierId,
  selections: Selection[],
): Selection[] {
  const kept: Selection[] = [];
  for (const selection of selections) {
    const slot = pkg.tiers[tier].find((s) => s.category === selection.category);
    if (slot && countInCategory(kept, selection.category) < slot.quantity) kept.push(selection);
  }
  return kept;
}

export interface SlotProgress extends TierSlot {
  selected: number;
  remaining: number;
}

export function slotProgress(
  pkg: PackageDefinition,
  tier: TierId,
  selections: Selection[],
): SlotProgress[] {
  return pkg.tiers[tier].map((slot) => {
    const selected = Math.min(countInCategory(selections, slot.category), slot.quantity);
    return { ...slot, selected, remaining: slot.quantity - selected };
  });
}

/** Checkout is only allowed once every slot of the tier is filled. */
export function isPackageComplete(
  pkg: PackageDefinition,
  tier: TierId,
  selections: Selection[],
): boolean {
  return slotProgress(pkg, tier, selections).every((slot) => slot.remaining === 0);
}

export interface PricedSelection extends Selection {
  product: Product;
  initial: number;
  loyalty: number;
}

export function priceSelections(
  pkg: PackageDefinition,
  tier: TierId,
  commitment: CommitmentMonths,
  selections: Selection[],
): PricedSelection[] {
  const limit = tierItemLimit(pkg, tier);
  return selections.flatMap((selection) => {
    const product = getProduct(selection.productId);
    if (!product) return [];
    return [
      { ...selection, product, ...billedItemRent(product.secondHandValue, tier, limit, commitment) },
    ];
  });
}

export function builderTotals(
  pkg: PackageDefinition,
  tier: TierId,
  commitment: CommitmentMonths,
  selections: Selection[],
  addOnsTotal: number,
): OrderTotals {
  const values = selections.flatMap((s) => {
    const product = getProduct(s.productId);
    return product ? [product.secondHandValue] : [];
  });
  return calculateOrderTotals(values, tier, tierItemLimit(pkg, tier), commitment, addOnsTotal);
}

import { ADD_ONS, addOnPrice, type AddOn } from "@/data/addons";
import { getPackage, tierItemLimit, type PackageDefinition } from "@/data/packages";
import {
  builderTotals,
  isPackageComplete,
  priceSelections,
  slotProgress,
  type PricedSelection,
  type SlotProgress,
} from "./builder";
import type { OrderTotals } from "./pricing";
import { roundCents } from "./pricing";
import type { BuilderState } from "@/store/cirkular-store";

export interface AddOnLine {
  addOn: AddOn;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderView {
  pkg: PackageDefinition;
  itemLimit: number;
  items: PricedSelection[];
  slots: SlotProgress[];
  complete: boolean;
  addOnLines: AddOnLine[];
  totals: OrderTotals;
}

export function addOnLines(addOns: Record<string, number>): AddOnLine[] {
  return ADD_ONS.flatMap((addOn) => {
    const quantity = addOns[addOn.id] ?? 0;
    if (quantity <= 0) return [];
    const unitPrice = addOnPrice(addOn);
    return [{ addOn, quantity, unitPrice, lineTotal: roundCents(unitPrice * quantity) }];
  });
}

/** Everything the builder, cart and checkout show, derived from the saved choices. */
export function buildOrderView(builder: BuilderState): OrderView | null {
  const pkg = builder.packageId ? getPackage(builder.packageId) : undefined;
  if (!pkg) return null;
  const lines = addOnLines(builder.addOns);
  const addOnsTotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  return {
    pkg,
    itemLimit: tierItemLimit(pkg, builder.tier),
    items: priceSelections(pkg, builder.tier, builder.commitment, builder.selections),
    slots: slotProgress(pkg, builder.tier, builder.selections),
    complete: isPackageComplete(pkg, builder.tier, builder.selections),
    addOnLines: lines,
    totals: builderTotals(pkg, builder.tier, builder.commitment, builder.selections, addOnsTotal),
  };
}

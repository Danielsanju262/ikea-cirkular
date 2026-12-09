import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  OWNERSHIP_INSTALMENTS,
  TIER_LABELS,
  TIER_PRICING,
  type CommitmentMonths,
  type TierId,
} from "@/data/pricing-config";
import { calculateItemRent, formatEuro, roundCents } from "@/lib/pricing";

interface Props {
  tier: TierId;
  itemLimit: number;
  commitment: CommitmentMonths;
  /** Product used for the worked example. */
  example?: { name: string; secondHandValue: number } | undefined;
  children?: ReactNode;
}

const DEFAULT_EXAMPLE = { name: "STEFAN chair", secondHandValue: 32.99 };

const precise = (n: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(n);

export function RentExplainer({ tier, itemLimit, commitment, example, children }: Props) {
  const ex = example ?? DEFAULT_EXAMPLE;
  const params = TIER_PRICING[tier];
  const b = calculateItemRent(ex.secondHandValue, tier, itemLimit, commitment);
  const rows = [
    {
      title: "1. Furniture value",
      text: `The item's assessed second-hand value spread over ${OWNERSHIP_INSTALMENTS} months. This is the only part that counts towards owning it.`,
      formula: `${formatEuro(ex.secondHandValue)} ÷ ${OWNERSHIP_INSTALMENTS}`,
      value: b.monthlyFurnitureValue,
    },
    {
      title: "2. Service margin",
      text: `${roundCents(params.markupRate * 100)}% of the monthly furniture value for the ${TIER_LABELS[tier]} tier.`,
      formula: `${precise(b.monthlyFurnitureValue)} × ${roundCents(params.markupRate * 100)}%`,
      value: b.profitMarkup,
    },
    {
      title: "3. Delivery and handling",
      text: `${formatEuro(params.deliveryCost)} per package, shared between its ${itemLimit} items and spread over your ${commitment}-month commitment. It disappears once the commitment is complete.`,
      formula: `${formatEuro(params.deliveryCost)} ÷ ${itemLimit} ÷ ${commitment}`,
      value: b.deliveryShare,
    },
    {
      title: "4. Maintenance",
      text: `${formatEuro(params.monthlyMaintenanceCost)} a month per package, shared between its ${itemLimit} items.`,
      formula: `${formatEuro(params.monthlyMaintenanceCost)} ÷ ${itemLimit}`,
      value: b.maintenanceShare,
    },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        {children ?? (
          <button
            type="button"
            className="text-sm font-bold text-primary underline underline-offset-4 hover:no-underline"
          >
            How is my rent calculated?
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>How is my rent calculated?</DialogTitle>
          <DialogDescription>
            Every item's monthly rent is the sum of four parts. Example: {ex.name}, second-hand
            value {formatEuro(ex.secondHandValue)}, in a {TIER_LABELS[tier]} package of {itemLimit}{" "}
            items with a {commitment}-month commitment.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.title} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3">
              <div className="min-w-0">
                <p className="font-bold">{row.title}</p>
                <p className="text-sm text-muted-foreground">{row.text}</p>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">{row.formula}</p>
              </div>
              <p className="font-bold tabular-nums">{precise(row.value)}</p>
            </li>
          ))}
        </ul>
        <dl className="rounded-md bg-secondary p-4 text-sm">
          <div className="flex justify-between gap-4 font-bold">
            <dt>During your {commitment}-month commitment</dt>
            <dd className="tabular-nums">{formatEuro(b.initialMonthlyRent)}/month</dd>
          </div>
          <div className="mt-2 flex justify-between gap-4 font-bold text-success">
            <dt>After your commitment (parts 1, 2 and 4)</dt>
            <dd className="tabular-nums">{formatEuro(b.loyaltyMonthlyRent)}/month</dd>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Amounts are calculated at full precision and rounded to the cent once, per item. The
            second-hand value already reflects the item's condition, so no further condition
            discount applies.
          </p>
        </dl>
      </DialogContent>
    </Dialog>
  );
}

import type { ReactNode } from "react";

import { TIER_LABELS } from "@/data/pricing-config";
import type { OrderView } from "@/lib/order";
import { formatEuro } from "@/lib/pricing";
import type { BuilderState } from "@/store/cirkular-store";
import { SummaryRow } from "./shared";

export function OrderSummary({
  view,
  builder,
  children,
}: {
  view: OrderView;
  builder: BuilderState;
  children?: ReactNode;
}) {
  const t = view.totals;
  return (
    <aside aria-label="Order summary" className="border bg-card p-5">
      <h2 className="text-lg font-bold">Order summary</h2>
      <dl className="mt-3 divide-y">
        <SummaryRow label="Package" value={`${view.pkg.name} · ${TIER_LABELS[builder.tier]}`} />
        <SummaryRow label="Minimum commitment" value={`${builder.commitment} months`} />
        <SummaryRow
          label="Total initial monthly rent"
          hint={`For the first ${builder.commitment} months`}
          value={formatEuro(t.initialMonthly)}
        />
        <SummaryRow
          label="Total reduced monthly rent"
          hint="After your minimum commitment"
          value={formatEuro(t.loyaltyMonthly)}
        />
      </dl>

      <h3 className="mt-5 text-sm font-bold uppercase tracking-wide text-muted-foreground">
        Payable today
      </h3>
      <dl className="divide-y">
        <SummaryRow label="First month's rent" value={formatEuro(t.initialMonthly)} />
        <SummaryRow
          label="Refundable security deposit"
          hint="One initial monthly payment, returned to you later"
          value={formatEuro(t.deposit)}
        />
        <SummaryRow
          label="One-time add-on purchases"
          hint={view.addOnLines.length === 0 ? "None selected" : "New accessories, 10% off"}
          value={formatEuro(t.addOnsTotal)}
        />
        <SummaryRow label="Total payable today" value={formatEuro(t.payableToday)} strong />
      </dl>
      <dl className="mt-3 border-t">
        <SummaryRow
          label="Total rental payments during the minimum commitment"
          hint={`${builder.commitment} × ${formatEuro(t.initialMonthly)}, deposit not included`}
          value={formatEuro(t.commitmentRentTotal)}
        />
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        Delivery and maintenance are already included in your monthly rent and are never charged
        separately.
      </p>
      {children && <div className="mt-5">{children}</div>}
    </aside>
  );
}

import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { Progress } from "@/components/ui/progress";
import { categoryLabel, type CategoryId } from "@/data/packages";
import { TIER_LABELS } from "@/data/pricing-config";
import type { OrderView } from "@/lib/order";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { BuilderState } from "@/store/cirkular-store";
import { RentExplainer } from "./RentExplainer";

interface Props {
  view: OrderView;
  builder: BuilderState;
  activeCategory: CategoryId;
  onPickCategory: (category: CategoryId) => void;
  onReplace: (uid: string) => void;
  onRemove: (uid: string) => void;
  /** The Continue button. */
  children: ReactNode;
}

export function BuilderPanel({
  view,
  builder,
  activeCategory,
  onPickCategory,
  onReplace,
  onRemove,
  children,
}: Props) {
  const selected = view.items.length;
  const remaining = view.slots.filter((s) => s.remaining > 0);
  const link = "font-bold text-primary underline underline-offset-2 hover:no-underline";

  return (
    <aside aria-label="Your package" className="border bg-card p-5">
      <h2 className="text-lg font-bold">Your package</h2>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Package</dt>
          <dd className="font-bold">{view.pkg.name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Size</dt>
          <dd className="font-bold">{TIER_LABELS[builder.tier]}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Minimum commitment</dt>
          <dd className="font-bold">{builder.commitment} months</dd>
        </div>
      </dl>

      <div className="mt-4">
        <p className="flex justify-between text-sm font-bold">
          <span data-testid="items-selected">
            {selected} of {view.itemLimit} items selected
          </span>
          <span>{Math.round((selected / view.itemLimit) * 100)}%</span>
        </p>
        <Progress
          value={(selected / view.itemLimit) * 100}
          aria-label="Package completion"
          className="mt-2 h-2.5 bg-secondary"
        />
      </div>

      <ul className="mt-4 divide-y border-y text-sm">
        {view.slots.map((slot) => {
          const items = view.items.filter((i) => i.category === slot.category);
          return (
            <li key={slot.category} className="py-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onPickCategory(slot.category)}
                  className={cn(
                    "min-w-0 text-left font-bold hover:underline",
                    slot.category === activeCategory && "text-primary",
                  )}
                >
                  {categoryLabel(slot.category, slot.quantity)}
                </button>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 text-xs font-bold",
                    slot.remaining === 0 ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {slot.remaining === 0 && <Check className="size-3.5" />}
                  {slot.selected}/{slot.quantity}
                </span>
              </div>
              {items.map((item) => (
                <div key={item.uid} className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2">
                  <p className="min-w-0 truncate">{item.product.name}</p>
                  <p className="tabular-nums">{formatEuro(item.initial)}</p>
                  <p className="col-span-2 mt-0.5 flex gap-3 text-xs">
                    <button type="button" className={link} onClick={() => onReplace(item.uid)}>
                      Replace<span className="sr-only"> {item.product.name}</span>
                    </button>
                    <button type="button" className={link} onClick={() => onRemove(item.uid)}>
                      Remove<span className="sr-only"> {item.product.name}</span>
                    </button>
                  </p>
                </div>
              ))}
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-xs text-muted-foreground">
        {remaining.length === 0
          ? "Every slot is filled. You're ready to continue."
          : `Still to choose: ${remaining
              .map((s) => `${s.remaining} × ${categoryLabel(s.category, s.remaining).toLowerCase()}`)
              .join(", ")}.`}
      </p>

      <div className="mt-4">
        <p className="text-sm font-bold">Current monthly rent</p>
        <p className="mt-1">
          <span className="price-tag">
            <span className="text-2xl" data-testid="panel-total">
              {formatEuro(view.totals.initialMonthly)}
            </span>
            <span className="text-xs">/month</span>
          </span>
        </p>
        <p className="mt-2 text-xs">
          then{" "}
          <span className="font-bold text-success">
            {formatEuro(view.totals.loyaltyMonthly)}/month
          </span>{" "}
          after {builder.commitment} months
        </p>
        <div className="mt-2">
          <RentExplainer
            tier={builder.tier}
            itemLimit={view.itemLimit}
            commitment={builder.commitment}
            example={view.items[0]?.product}
          />
        </div>
      </div>

      <div className="mt-5">{children}</div>
    </aside>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { useMemo } from "react";

import { EmptyState, LoadingBlock, PageShell, Photo, StepBar } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { ADD_ONS, addOnPrice } from "@/data/addons";
import { ADDON_DISCOUNT_RATE } from "@/data/pricing-config";
import { pageHead } from "@/lib/head";
import { buildOrderView } from "@/lib/order";
import { formatEuro } from "@/lib/pricing";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/add-ons")({
  head: () =>
    pageHead(
      "Optional add-ons",
      "Add new IKEA accessories such as pillows, bedding and mugs to your Cirkulär rental at 10% off. One-time purchases, entirely optional.",
    ),
  component: AddOnsPage,
});

function AddOnsPage() {
  const store = useCirkular();
  const { builder } = store;
  const view = useMemo(() => buildOrderView(builder), [builder]);

  if (!store.hydrated) {
    return (
      <PageShell>
        <LoadingBlock />
      </PageShell>
    );
  }
  if (!view) {
    return (
      <PageShell>
        <EmptyState
          title="Build a package first"
          text="Add-ons are offered once your rental package is complete."
        >
          <Button asChild variant="dark" size="lg">
            <Link to="/packages">Browse packages</Link>
          </Button>
          {store.rental && (
            <Button asChild variant="outline" size="lg">
              <Link to="/my-cirkular">View My Cirkulär</Link>
            </Button>
          )}
        </EmptyState>
      </PageShell>
    );
  }
  if (!view.complete) {
    return (
      <PageShell>
        <EmptyState
          title="Your package isn't complete yet"
          text="Fill every furniture slot, then come back for optional add-ons."
        >
          <Button asChild variant="dark" size="lg">
            <Link to="/build">Back to your furniture</Link>
          </Button>
        </EmptyState>
      </PageShell>
    );
  }

  const sorted = [...ADD_ONS].sort(
    (a, b) =>
      Number(b.recommendedFor.includes(view.pkg.id)) -
      Number(a.recommendedFor.includes(view.pkg.id)),
  );
  const discount = Math.round(ADDON_DISCOUNT_RATE * 100);

  const addOnCount = Object.values(builder.addOns).reduce((sum, q) => sum + q, 0);

  return (
    <PageShell className="pb-28">
      <StepBar current={3} />
      <h1 className="text-3xl font-bold">Complete your home with new accessories</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Your {view.pkg.name} package is complete. These brand-new IKEA accessories are{" "}
        <strong className="text-foreground">{discount}% off</strong> when bought with your rental.
        They are one-time purchases: they don't count towards your {view.itemLimit}-item package
        and don't change your monthly rent.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y py-4">
        <div>
          <p className="text-sm font-bold">
            Optional step · Monthly rent stays at {formatEuro(view.totals.initialMonthly)}
          </p>
          <p className="text-xs text-muted-foreground">
            Add-ons total:{" "}
            <strong data-testid="addons-total" className="text-foreground">
              {formatEuro(view.totals.addOnsTotal)}
            </strong>{" "}
            (paid once at checkout)
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" size="lg">
            <Link to="/build">← Back to furniture</Link>
          </Button>
          <Button asChild variant="dark" size="lg">
            <Link to="/cart">Continue to cart</Link>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {sorted.map((addOn) => {
          const quantity = builder.addOns[addOn.id] ?? 0;
          const price = addOnPrice(addOn);
          const recommended = addOn.recommendedFor.includes(view.pkg.id);
          return (
            <article key={addOn.id} data-testid={`addon-${addOn.id}`} className="flex flex-col">
              <div className="relative bg-secondary">
                <Photo image={addOn.image} alt={addOn.name} className="aspect-square w-full" />
                {recommended && (
                  <span className="absolute left-2 top-2 rounded-sm bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
                    Goes with {view.pkg.name}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col pt-3">
                <p className="text-xs font-bold uppercase text-muted-foreground">New</p>
                <h2 className="font-bold">{addOn.name}</h2>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">{addOn.description}</p>
                <p className="mt-3 flex items-baseline gap-2">
                  <span className="price-tag text-lg">{formatEuro(price)}</span>
                  {addOn.discountEligible && (
                    <s className="text-sm text-muted-foreground">{formatEuro(addOn.price)}</s>
                  )}
                </p>
                <div className="mt-3">
                  {quantity === 0 ? (
                    <Button size="sm" onClick={() => store.setAddOn(addOn.id, 1)}>
                      Add<span className="sr-only"> {addOn.name}</span>
                    </Button>
                  ) : (
                    <div className="inline-flex items-center gap-1 rounded-full border border-foreground">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove one ${addOn.name}`}
                        onClick={() => store.setAddOn(addOn.id, quantity - 1)}
                      >
                        <Minus />
                      </Button>
                      <span className="w-6 text-center text-sm font-bold" aria-live="polite">
                        {quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Add one more ${addOn.name}`}
                        onClick={() => store.setAddOn(addOn.id, quantity + 1)}
                      >
                        <Plus />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-bold">
              {addOnCount === 0
                ? "No add-ons selected (optional)"
                : `${addOnCount} add-on${addOnCount === 1 ? "" : "s"} · ${formatEuro(view.totals.addOnsTotal)}`}
            </span>
            <span className="hidden text-muted-foreground sm:inline">
              {" "}
              · Monthly rent stays at {formatEuro(view.totals.initialMonthly)}
            </span>
          </p>
          <Button asChild variant="dark">
            <Link to="/cart">Continue to cart →</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}

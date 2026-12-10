import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";

import { OrderSummary } from "@/components/cirkular/OrderSummary";
import {
  ConditionBadge,
  EmptyState,
  LoadingBlock,
  PageShell,
  Photo,
  StepBar,
} from "@/components/cirkular/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/data/packages";
import { TIER_LABELS } from "@/data/pricing-config";
import { pageHead } from "@/lib/head";
import { buildOrderView } from "@/lib/order";
import { formatEuro, remainingInstalmentsAfterCommitment } from "@/lib/pricing";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/cart")({
  head: () =>
    pageHead(
      "Shopping cart",
      "Review your IKEA Cirkulär rental package, monthly rent, refundable deposit and add-ons before checkout.",
    ),
  component: CartPage,
});

const link = "text-sm font-bold underline underline-offset-4 hover:no-underline";

function CartPage() {
  const store = useCirkular();
  const { builder } = store;
  const navigate = useNavigate();
  const view = useMemo(() => buildOrderView(builder), [builder]);

  if (!store.hydrated) {
    return (
      <PageShell>
        <LoadingBlock />
      </PageShell>
    );
  }
  if (!view || (view.items.length === 0 && view.addOnLines.length === 0)) {
    return (
      <PageShell>
        <EmptyState
          title="Your shopping cart is empty"
          text="Choose a package and pick your furniture to see it here."
        >
          {builder.packageId && (
            <Button asChild variant="dark" size="lg">
              <Link to="/build">Continue your package →</Link>
            </Button>
          )}
          <Button asChild variant={builder.packageId ? "outline" : "dark"} size="lg">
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

  const t = view.totals;
  const remainingAfter = remainingInstalmentsAfterCommitment(builder.commitment);
  const missing = view.slots.filter((s) => s.remaining > 0);

  return (
    <PageShell className="pb-28 lg:pb-8">
      <StepBar current={4} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Shopping cart</h1>
          <p className="mt-2 text-muted-foreground">
            {view.pkg.name} · {TIER_LABELS[builder.tier]} · {view.items.length} of {view.itemLimit}{" "}
            rental items · {builder.commitment}-month minimum commitment
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              Clear cart
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear your shopping cart?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes all selected furniture and add-ons so you can start a fresh package.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep items</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  store.clearBuilder();
                  toast("Cart cleared");
                }}
              >
                Clear cart
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          {missing.length > 0 && (
            <div className="mb-6 bg-brand-yellow p-4 text-sm text-brand-yellow-foreground" role="alert">
              <p className="font-bold">Your package isn't complete yet.</p>
              <p>
                Still to choose:{" "}
                {missing
                  .map((s) => `${s.remaining} × ${categoryLabel(s.category, s.remaining).toLowerCase()}`)
                  .join(", ")}
                .{" "}
                <Link to="/build" className="font-bold underline">
                  Choose furniture
                </Link>
              </p>
            </div>
          )}

          <h2 className="text-xl font-bold">Rented furniture</h2>
          <ul className="mt-2 divide-y border-y">
            {view.items.map((item) => (
              <li
                key={item.uid}
                data-testid={`cart-item-${item.product.id}`}
                className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[8rem_minmax(0,1fr)]"
              >
                <Photo
                  image={item.product.image}
                  alt={item.product.name}
                  className="aspect-square w-full bg-secondary"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold">{item.product.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {categoryLabel(item.category)} · {item.product.colour} · {item.product.id}
                      </p>
                    </div>
                    <ConditionBadge condition={item.product.condition} />
                  </div>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Second-hand value</dt>
                      <dd className="font-bold">{formatEuro(item.product.secondHandValue)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Initial monthly rent</dt>
                      <dd className="font-bold">{formatEuro(item.initial)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Months to ownership after commitment
                      </dt>
                      <dd className="font-bold">{remainingAfter} months</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-4">
                    <button
                      type="button"
                      className={link}
                      onClick={() => {
                        store.startReplacing(item.uid);
                        void navigate({ to: "/build" });
                      }}
                    >
                      Replace<span className="sr-only"> {item.product.name}</span>
                    </button>
                    <button
                      type="button"
                      className={link}
                      onClick={() => store.removeSelection(item.uid)}
                    >
                      Remove<span className="sr-only"> {item.product.name}</span>
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-xl font-bold">One-time add-ons</h2>
          {view.addOnLines.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No add-ons selected.{" "}
              {view.complete && (
                <Link to="/add-ons" className="font-bold text-foreground underline">
                  Browse accessories
                </Link>
              )}
            </p>
          ) : (
            <ul className="mt-2 divide-y border-y">
              {view.addOnLines.map((line) => (
                <li
                  key={line.addOn.id}
                  className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-4 py-4"
                >
                  <Photo
                    image={line.addOn.image}
                    alt={line.addOn.name}
                    className="aspect-square w-full bg-secondary"
                  />
                  <div className="min-w-0">
                    <h3 className="font-bold">{line.addOn.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {line.quantity} × {formatEuro(line.unitPrice)} · new, bought once
                    </p>
                    <button
                      type="button"
                      className={link}
                      onClick={() => store.setAddOn(line.addOn.id, 0)}
                    >
                      Remove<span className="sr-only"> {line.addOn.name}</span>
                    </button>
                  </div>
                  <p className="font-bold tabular-nums">{formatEuro(line.lineTotal)}</p>
                </li>
              ))}
            </ul>
          )}

          <section className="mt-10 bg-secondary p-6" aria-label="Rent comparison">
            <h2 className="text-xl font-bold">What you pay each month</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="bg-background p-4">
                <dt className="text-sm">During your minimum commitment:</dt>
                <dd className="mt-1 text-2xl font-bold" data-testid="compare-initial">
                  {formatEuro(t.initialMonthly)}/month
                </dd>
              </div>
              <div className="bg-background p-4">
                <dt className="text-sm">After your minimum commitment:</dt>
                <dd className="mt-1 text-2xl font-bold text-success" data-testid="compare-loyalty">
                  {formatEuro(t.loyaltyMonthly)}/month
                </dd>
              </div>
            </dl>
            <p className="mt-4 font-bold" data-testid="compare-saving">
              You save {formatEuro(t.monthlySaving)}/month by continuing.
            </p>
          </section>
        </div>

        <div>
          <div className="lg:sticky lg:top-4">
            <OrderSummary view={view} builder={builder}>
              <Button
                variant="dark"
                size="lg"
                className="w-full"
                disabled={!view.complete}
                onClick={() => void navigate({ to: "/checkout" })}
              >
                Go to checkout
              </Button>
              <Button asChild variant="outline" className="mt-2 w-full">
                <Link to="/add-ons">← Back to add-ons</Link>
              </Button>
              {!view.complete && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Fill every furniture slot to check out.
                </p>
              )}
            </OrderSummary>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 shadow-lg lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="block font-bold">{formatEuro(t.initialMonthly)}/month</span>
            <span className="block truncate text-xs text-muted-foreground">
              {formatEuro(t.payableToday)} payable today
            </span>
          </p>
          <Button
            variant="dark"
            disabled={!view.complete}
            onClick={() => void navigate({ to: "/checkout" })}
          >
            Go to checkout →
          </Button>
        </div>
      </div>
    </PageShell>
  );
}

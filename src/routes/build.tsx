import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { BuilderPanel } from "@/components/cirkular/BuilderPanel";
import { ProductCard } from "@/components/cirkular/ProductCard";
import { EmptyState, LoadingBlock, PageShell, StepBar } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import {
  COLOURS,
  CONDITIONS,
  productsInCategory,
  type ConditionId,
  type Product,
} from "@/data/inventory";
import { categoryLabel, tierItemLimit, type CategoryId } from "@/data/packages";
import {
  COMMITMENT_OPTIONS,
  TIER_LABELS,
  TIER_ORDER,
  type CommitmentMonths,
  type TierId,
} from "@/data/pricing-config";
import { countOfProduct, fitSelections, selectionBlock } from "@/lib/builder";
import { pageHead } from "@/lib/head";
import { buildOrderView } from "@/lib/order";
import { billedItemRent, formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/build")({
  head: () =>
    pageHead(
      "Choose your furniture",
      "Pick quality-checked second-hand IKEA furniture for every slot in your rental package and see your monthly rent update as you go.",
    ),
  component: BuildPage,
});

const selectClass =
  "h-10 rounded-md border border-input bg-background px-3 text-sm font-bold outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function BuildPage() {
  const store = useCirkular();
  const { builder } = store;
  const navigate = useNavigate();
  const view = useMemo(() => buildOrderView(builder), [builder]);

  const [pickedCategory, setPickedCategory] = useState<CategoryId | null>(null);
  const [conditions, setConditions] = useState<ConditionId[]>([]);
  const [colour, setColour] = useState("all");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const continueRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const wasCompleteRef = useRef(false);

  useEffect(() => {
    const isComplete = Boolean(view?.complete);
    if (isComplete && !wasCompleteRef.current) {
      toast.success("All items selected! Ready to continue to add-ons.");
      continueRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    wasCompleteRef.current = isComplete;
  }, [view?.complete]);

  // Highest monthly rent of any product this package could hold: the top of the price filter.
  const priceCeiling = useMemo(() => {
    if (!view) return 1;
    let max = 1;
    for (const slot of view.slots) {
      for (const p of productsInCategory(slot.category)) {
        const rent = billedItemRent(p.secondHandValue, builder.tier, view.itemLimit, builder.commitment);
        max = Math.max(max, rent.initial);
      }
    }
    return Math.ceil(max);
  }, [view, builder.tier, builder.commitment]);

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
          title="Start by choosing a package"
          text="Pick a package, a size and a minimum commitment, then choose your furniture here."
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

  const { pkg, itemLimit } = view;
  const replacing = builder.selections.find((s) => s.uid === builder.replacingUid);
  const firstOpen = view.slots.find((s) => s.remaining > 0) ?? view.slots[0];
  const inTier = (c: CategoryId | null | undefined) =>
    c && view.slots.some((s) => s.category === c) ? c : null;
  const activeCategory =
    inTier(replacing?.category) ?? inTier(pickedCategory) ?? firstOpen?.category;
  if (!activeCategory) return null;
  const activeSlot = view.slots.find((s) => s.category === activeCategory);

  const priceLimit = maxPrice === null ? priceCeiling : Math.min(maxPrice, priceCeiling);
  const all = productsInCategory(activeCategory).map((product) => ({
    product,
    rent: billedItemRent(product.secondHandValue, builder.tier, itemLimit, builder.commitment),
  }));
  const visible = all.filter(
    ({ product, rent }) =>
      (conditions.length === 0 || conditions.includes(product.condition)) &&
      (colour === "all" || product.colour === colour) &&
      rent.initial <= priceLimit &&
      (!inStockOnly || product.availableQuantity > 0),
  );
  const filtersActive =
    conditions.length > 0 || colour !== "all" || maxPrice !== null || inStockOnly;

  const scrollToTabs = () => {
    window.setTimeout(() => {
      tablistRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const pickCategory = (category: CategoryId) => {
    store.startReplacing(null);
    setPickedCategory(category);
  };

  const replaceFromPanel = (uid: string) => {
    store.startReplacing(uid);
    scrollToTabs();
  };

  const changeTier = (tier: TierId) => {
    const before = builder.selections.length;
    const after = fitSelections(pkg, tier, builder.selections).length;
    store.setTier(tier);
    if (after < before) {
      toast("Package size changed", {
        description: "Items that don't fit the new size were removed. Prices have been updated.",
      });
    } else if (tier !== builder.tier) {
      toast(`Package size updated to ${TIER_LABELS[tier]}`);
    }
  };

  const select = (product: Product) => {
    if (store.selectProduct(product.id)) {
      toast.success(`${product.name} added to your package`);
      // If this fills the last slot of the active category (and package isn't complete yet),
      // scroll up to the category tabs so the user sees the next open category clearly.
      if (activeSlot && activeSlot.remaining === 1 && view.items.length + 1 < itemLimit) {
        window.setTimeout(() => {
          tablistRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
  };

  const actionsFor = (product: Product) => {
    const mine = builder.selections.filter((s) => s.productId === product.id);
    const used = countOfProduct(builder.selections, product.id);
    const stockLeft = product.availableQuantity - used;
    const removeButton = mine[0] && (
      <Button
        key="remove"
        variant="outline"
        size="sm"
        onClick={() => store.removeSelection(mine[0]!.uid)}
      >
        Remove<span className="sr-only"> {product.name}</span>
      </Button>
    );

    if (replacing && replacing.category === product.category) {
      if (replacing.productId === product.id) {
        return (
          <Button size="sm" variant="secondary" disabled>
            Current choice
          </Button>
        );
      }
      return (
        <Button
          size="sm"
          disabled={stockLeft <= 0}
          onClick={() => {
            store.replaceSelection(replacing.uid, product.id);
            toast.success(`Replaced with ${product.name}`);
          }}
        >
          {stockLeft <= 0 ? "Out of stock" : "Use this instead"}
          <span className="sr-only">: {product.name}</span>
        </Button>
      );
    }

    const block = selectionBlock(pkg, builder.tier, builder.selections, product);
    if (block === null) {
      return (
        <>
          <Button key="select" size="sm" onClick={() => select(product)}>
            {mine.length > 0 ? "Add another" : "Select"}
            <span className="sr-only"> {product.name}</span>
          </Button>
          {removeButton}
        </>
      );
    }
    if (block === "out-of-stock") {
      return (
        <>
          <Button key="stock" size="sm" variant="secondary" disabled>
            {product.availableQuantity === 0 ? "Out of stock" : "No more in stock"}
          </Button>
          {removeButton}
        </>
      );
    }
    if (block === "category-full" && mine.length === 0 && activeSlot?.quantity === 1) {
      const current = builder.selections.find((s) => s.category === product.category);
      return (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (!current) return;
            store.replaceSelection(current.uid, product.id);
            toast.success(`Replaced with ${product.name}`);
          }}
        >
          Choose this instead<span className="sr-only">: {product.name}</span>
        </Button>
      );
    }
    return (
      <>
        {mine.length === 0 && (
          <Button key="full" size="sm" variant="secondary" disabled>
            {block === "package-full" ? "Package full" : "Limit reached"}
          </Button>
        )}
        {removeButton}
      </>
    );
  };

  const continueButton = (
    <>
      <Button
        variant="dark"
        size="lg"
        className="w-full"
        disabled={!view.complete}
        onClick={() => void navigate({ to: "/add-ons" })}
      >
        Continue
      </Button>
      {!view.complete && (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Fill every slot to continue.
        </p>
      )}
    </>
  );

  return (
    <PageShell className="pb-28 lg:pb-8">
      <StepBar current={2} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">
            {pkg.englishName}
          </p>
          <h1 className="text-3xl font-bold">Choose your furniture for {pkg.name}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="text-xs font-bold">
            <span className="mb-1 block">Package size</span>
            <select
              className={selectClass}
              value={builder.tier}
              onChange={(e) => changeTier(e.target.value as TierId)}
            >
              {TIER_ORDER.map((t) => (
                <option key={t} value={t}>
                  {TIER_LABELS[t]} · {tierItemLimit(pkg, t)} items
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold">
            <span className="mb-1 block">Minimum commitment</span>
            <select
              className={selectClass}
              value={builder.commitment}
              onChange={(e) => store.setCommitment(Number(e.target.value) as CommitmentMonths)}
            >
              {COMMITMENT_OPTIONS.map((o) => (
                <option key={o.months} value={o.months}>
                  {o.months} months
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Second-hand stock sourced from IKEA Seconde Vie. Prices and stock are illustrative demo
        data. One photo is shown per furniture type, so colours may differ from the picture.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="Furniture categories"
            className="flex scroll-mt-4 gap-2 overflow-x-auto pb-2"
          >
            {view.slots.map((slot) => {
              const isActive = slot.category === activeCategory;
              return (
                <button
                  key={slot.category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => pickCategory(slot.category)}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-secondary hover:border-foreground hover:bg-accent",
                  )}
                >
                  {categoryLabel(slot.category, slot.quantity)}{" "}
                  <span className={cn(!isActive && slot.remaining === 0 && "text-success")}>
                    {slot.selected}/{slot.quantity}
                  </span>
                </button>
              );
            })}
          </div>

          {view.complete && !replacing && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-success bg-success-soft p-4 text-sm">
              <p>
                <strong>Your {pkg.name} package is complete!</strong> All {itemLimit} items are
                selected.
              </p>
              <Button variant="dark" size="sm" onClick={() => void navigate({ to: "/add-ons" })}>
                Continue to add-ons →
              </Button>
            </div>
          )}

          {replacing && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-info-soft p-4 text-sm">
              <p>
                <strong>Replacing your {categoryLabel(replacing.category).toLowerCase()}.</strong>{" "}
                Pick the piece you'd like instead.
              </p>
              <Button size="sm" variant="outline" onClick={() => store.startReplacing(null)}>
                Cancel
              </Button>
            </div>
          )}

          <fieldset className="mt-4 grid gap-4 bg-secondary p-4 sm:grid-cols-2 xl:grid-cols-4">
            <legend className="sr-only">Filter furniture</legend>
            <div>
              <p className="text-xs font-bold">Condition</p>
              <div className="mt-2 space-y-1.5">
                {(Object.keys(CONDITIONS) as ConditionId[]).map((id) => (
                  <label key={id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={conditions.includes(id)}
                      onChange={(e) =>
                        setConditions((c) =>
                          e.target.checked ? [...c, id] : c.filter((x) => x !== id),
                        )
                      }
                    />
                    {CONDITIONS[id].french}
                  </label>
                ))}
              </div>
            </div>
            <label className="text-xs font-bold">
              <span className="mb-2 block">Colour</span>
              <select
                className={cn(selectClass, "w-full font-normal")}
                value={colour}
                onChange={(e) => setColour(e.target.value)}
              >
                <option value="all">All colours</option>
                {COLOURS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <p className="text-xs font-bold" id="price-filter-label">
                Monthly rent up to {formatEuro(priceLimit)}
              </p>
              <Slider
                className="mt-4"
                aria-labelledby="price-filter-label"
                min={1}
                max={priceCeiling}
                step={0.5}
                value={[priceLimit]}
                onValueChange={(v) => setMaxPrice(v[0] ?? null)}
              />
            </div>
            <div>
              <p className="text-xs font-bold">Availability</p>
              <label className="mt-2 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                In stock only
              </label>
              {filtersActive && (
                <button
                  type="button"
                  className="mt-2 text-xs font-bold text-primary underline underline-offset-2"
                  onClick={() => {
                    setConditions([]);
                    setColour("all");
                    setMaxPrice(null);
                    setInStockOnly(false);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          </fieldset>

          <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold">
              {categoryLabel(activeCategory, activeSlot?.quantity ?? 1)}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                choose {activeSlot?.quantity ?? 1} · {visible.length} of {all.length} shown
              </span>
            </h2>
            {activeSlot && activeSlot.remaining === 0 && !replacing && (
              <p className="text-sm font-bold text-success">
                Limit reached for this category. Upgrade your package size to rent more.
              </p>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="mt-6 bg-secondary p-6 text-sm">
              No furniture matches these filters. Try clearing them.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map(({ product, rent }) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rent={rent}
                  commitment={builder.commitment}
                  selectedCount={countOfProduct(builder.selections, product.id)}
                  isFavourite={store.favourites.includes(product.id)}
                  onToggleFavourite={() => store.toggleFavourite(product.id)}
                  actions={actionsFor(product)}
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <div ref={continueRef} className="lg:sticky lg:top-4">
            <BuilderPanel
              view={view}
              builder={builder}
              activeCategory={activeCategory}
              onPickCategory={(c) => {
                pickCategory(c);
                scrollToTabs();
              }}
              onReplace={replaceFromPanel}
              onRemove={store.removeSelection}
            >
              {continueButton}
            </BuilderPanel>
            <p className="mt-3 text-center text-sm">
              <Link
                to="/packages/$packageId"
                params={{ packageId: pkg.id }}
                className="font-bold underline underline-offset-4"
              >
                Back to package options
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t p-3 shadow-lg",
          view.complete ? "border-t-2 border-success bg-success-soft" : "bg-background lg:hidden",
        )}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
          <p className="min-w-0 text-sm">
            <span className="block font-bold">
              {view.complete
                ? `All ${itemLimit} items selected!`
                : `${view.items.length} of ${itemLimit} items`}
            </span>
            <span className="block truncate text-muted-foreground">
              {formatEuro(view.totals.initialMonthly)}/month
              {view.complete ? " · Ready for add-ons" : ""}
            </span>
          </p>
          <Dialog open={mobilePanelOpen} onOpenChange={setMobilePanelOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="lg:hidden">
                View package
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto p-4 sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{pkg.name} package</DialogTitle>
                <DialogDescription>
                  Review your slots, replace pieces, or continue when every slot is filled.
                </DialogDescription>
              </DialogHeader>
              <BuilderPanel
                view={view}
                builder={builder}
                activeCategory={activeCategory}
                onPickCategory={(c) => {
                  pickCategory(c);
                  setMobilePanelOpen(false);
                  scrollToTabs();
                }}
                onReplace={(uid) => {
                  setMobilePanelOpen(false);
                  replaceFromPanel(uid);
                }}
                onRemove={store.removeSelection}
              >
                {continueButton}
              </BuilderPanel>
            </DialogContent>
          </Dialog>
          <Button
            variant="dark"
            disabled={!view.complete}
            onClick={() => void navigate({ to: "/add-ons" })}
          >
            {view.complete ? "Continue to add-ons →" : "Continue"}
          </Button>
        </div>
      </div>
    </PageShell>
  );
}

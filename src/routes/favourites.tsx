import { createFileRoute, Link } from "@tanstack/react-router";

import { ReviewsDialog } from "@/components/cirkular/ReviewsDialog";
import { StarRating } from "@/components/cirkular/StarRating";
import {
  ConditionBadge,
  EmptyState,
  LoadingBlock,
  PageShell,
  Photo,
} from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { getProduct } from "@/data/inventory";
import { categoryLabel, getPackage } from "@/data/packages";
import { getReviewsForProduct, summarizeReviews } from "@/data/reviews";
import { pageHead } from "@/lib/head";
import { formatEuro } from "@/lib/pricing";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/favourites")({
  head: () =>
    pageHead("Favourites", "The second-hand IKEA furniture you saved while building a package."),
  component: FavouritesPage,
});

function FavouritesPage() {
  const store = useCirkular();
  if (!store.hydrated) {
    return (
      <PageShell>
        <LoadingBlock />
      </PageShell>
    );
  }
  const products = store.favourites.flatMap((id) => {
    const p = getProduct(id);
    return p ? [p] : [];
  });
  if (products.length === 0) {
    return (
      <PageShell>
        <EmptyState
          title="No favourites yet"
          text="Tap the heart on any piece of furniture to save it here."
        />
      </PageShell>
    );
  }
  return (
    <PageShell>
      <h1 className="text-3xl font-bold">Favourites</h1>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => {
          const summary = summarizeReviews(getReviewsForProduct(p.id, store.reviews));
          return (
            <li key={p.id} className="flex flex-col">
              <Photo image={p.image} alt={p.name} className="aspect-square w-full bg-secondary" />
              <div className="pt-3">
                <ConditionBadge condition={p.condition} />
                <h2 className="mt-2 font-bold">{p.name}</h2>
                <ReviewsDialog productId={p.id} productName={p.name} condition={p.condition}>
                  <button
                    type="button"
                    className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs hover:underline"
                  >
                    <StarRating rating={summary.average} size="sm" />
                    <span className="font-bold tabular-nums">{summary.average.toFixed(1)}</span>
                    <span className="text-muted-foreground tabular-nums">({summary.totalCount})</span>
                  </button>
                </ReviewsDialog>
                <p className="mt-1 text-sm text-muted-foreground">
                  {categoryLabel(p.category)} · {formatEuro(p.secondHandValue)} second-hand value
                </p>
              <p className="mt-2 text-sm">
                Available in:{" "}
                {p.compatiblePackages.map((id, i) => {
                  const pkg = getPackage(id);
                  if (!pkg) return null;
                  return (
                    <span key={id}>
                      {i > 0 && ", "}
                      <Link
                        to="/packages/$packageId"
                        params={{ packageId: id }}
                        className="font-bold underline underline-offset-2"
                      >
                        {pkg.name}
                      </Link>
                    </span>
                  );
                })}
              </p>
              {p.compatiblePackages[0] && (
                <div className="mt-3">
                  <Button asChild variant="dark" size="sm">
                    <Link
                      to="/packages/$packageId"
                      params={{ packageId: p.compatiblePackages[0] }}
                    >
                      Explore package →
                    </Link>
                  </Button>
                </div>
              )}
              <button
                type="button"
                className="mt-2 block text-sm font-bold underline underline-offset-4"
                onClick={() => store.toggleFavourite(p.id)}
              >
                Remove<span className="sr-only"> {p.name} from favourites</span>
              </button>
            </div>
          </li>
          );
        })}
      </ul>
    </PageShell>
  );
}

import { Check, Heart } from "lucide-react";
import { useMemo, type ReactNode } from "react";

import type { Product } from "@/data/inventory";
import { getReviewsForProduct, summarizeReviews } from "@/data/reviews";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";
import { ReviewsDialog } from "./ReviewsDialog";
import { StarRating } from "./StarRating";
import { ConditionBadge, MonthlyPrice, Photo } from "./shared";

interface Props {
  product: Product;
  rent: { initial: number; loyalty: number };
  commitment: number;
  selectedCount: number;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  /** The select, replace or remove buttons for this card. */
  actions: ReactNode;
  explainer?: ReactNode;
}

export function ProductCard({
  product,
  rent,
  commitment,
  selectedCount,
  isFavourite,
  onToggleFavourite,
  actions,
  explainer,
}: Props) {
  const { reviews } = useCirkular();
  const summary = useMemo(
    () => summarizeReviews(getReviewsForProduct(product.id, reviews)),
    [product.id, reviews],
  );
  const soldOut = product.availableQuantity === 0;
  return (
    <article
      data-testid={`product-${product.id}`}
      className={cn(
        "relative flex flex-col border-2 bg-card",
        selectedCount > 0 ? "border-primary" : "border-transparent",
      )}
    >
      <div className="relative bg-secondary">
        <Photo
          image={product.image}
          alt={product.name}
          className={cn("aspect-square w-full", soldOut && "opacity-50")}
        />
        <button
          type="button"
          onClick={onToggleFavourite}
          aria-pressed={isFavourite}
          aria-label={`${isFavourite ? "Remove" : "Save"} ${product.name} ${isFavourite ? "from" : "to"} favourites`}
          className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full bg-background/90 transition-transform duration-150 ease-out hover:scale-110 hover:bg-background active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart className={cn("size-5", isFavourite && "fill-foreground")} />
        </button>
        {selectedCount > 0 && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
            <Check className="size-3.5" />
            {selectedCount > 1 ? `${selectedCount} selected` : "Selected"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <ConditionBadge condition={product.condition} />
        <h3 className="mt-2 font-bold leading-snug">{product.name}</h3>
        <ReviewsDialog
          productId={product.id}
          productName={product.name}
          condition={product.condition}
        >
          <button
            type="button"
            className="mt-1 inline-flex cursor-pointer items-center gap-1.5 self-start text-xs hover:underline"
          >
            <StarRating rating={summary.average} size="sm" />
            <span className="font-bold tabular-nums">{summary.average.toFixed(1)}</span>
            <span className="text-muted-foreground tabular-nums">({summary.totalCount})</span>
          </button>
        </ReviewsDialog>
        <p className="mt-1.5 text-sm text-muted-foreground">{product.description}</p>
        <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Colour</dt>
          <dd>{product.colour}</dd>
          <dt className="text-muted-foreground">Size</dt>
          <dd>{product.dimensions}</dd>
          <dt className="text-muted-foreground">Item no.</dt>
          <dd>{product.id}</dd>
          <dt className="text-muted-foreground">Value</dt>
          <dd>
            <span className="font-bold">{formatEuro(product.secondHandValue)} second-hand</span>
            <span className="text-muted-foreground">
              {" "}
              · <s>{formatEuro(product.newPrice)}</s> new
            </span>
          </dd>
        </dl>

        <div className="mt-4 flex-1">
          <MonthlyPrice amount={rent.initial} />
          {explainer && <div className="mt-1">{explainer}</div>}
        </div>

        <p
          className={cn(
            "mt-3 text-xs font-bold",
            soldOut ? "text-destructive" : "text-success",
          )}
        >
          {soldOut
            ? "Out of stock"
            : `${product.availableQuantity} available`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
      </div>
    </article>
  );
}

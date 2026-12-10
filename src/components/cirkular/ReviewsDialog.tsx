import { CheckCircle2, ThumbsUp } from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ConditionId } from "@/data/inventory";
import {
  getReviewsForProduct,
  summarizeReviews,
  type ProductReview,
  type SubRatings,
} from "@/data/reviews";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";
import { StarInput, StarRating } from "./StarRating";
import { ConditionBadge } from "./shared";

interface ReviewsDialogProps {
  productId: string;
  productName: string;
  condition: ConditionId;
  defaultOpenWrite?: boolean;
  children: ReactNode;
}

type SortKey = "recent" | "highest" | "lowest" | "helpful";

const INITIAL_VISIBLE = 3;
const PAGE_SIZE = 5;

const SUB_LABELS: { key: keyof SubRatings; label: string }[] = [
  { key: "value", label: "Value for money" },
  { key: "quality", label: "Product quality" },
  { key: "appearance", label: "Appearance" },
  { key: "condition", label: "Condition accuracy" },
];

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function ReviewsDialog({
  productId,
  productName,
  condition,
  defaultOpenWrite = false,
  children,
}: ReviewsDialogProps) {
  const store = useCirkular();
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(defaultOpenWrite);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [sort, setSort] = useState<SortKey>("recent");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  // Review form state
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [subRatings, setSubRatings] = useState<SubRatings>({
    value: 5,
    quality: 5,
    appearance: 5,
    condition: 5,
  });
  const [recommends, setRecommends] = useState(true);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [author, setAuthor] = useState("");
  const [city, setCity] = useState(store.location || "Paris");

  const helpfulOverrides = useMemo(() => {
    const map: Record<string, number> = {};
    for (const id of store.helpfulIds ?? []) map[id] = 1;
    return map;
  }, [store.helpfulIds]);

  const allReviews = useMemo(
    () => getReviewsForProduct(productId, store.reviews ?? [], helpfulOverrides),
    [productId, store.reviews, helpfulOverrides],
  );

  const summary = useMemo(() => summarizeReviews(allReviews), [allReviews]);

  const filtered = useMemo(() => {
    let list = starFilter ? allReviews.filter((r) => r.rating === starFilter) : allReviews;
    list = [...list];
    if (sort === "recent") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else if (sort === "highest") list.sort((a, b) => b.rating - a.rating);
    else if (sort === "lowest") list.sort((a, b) => a.rating - b.rating);
    else if (sort === "helpful") list.sort((a, b) => b.helpfulCount - a.helpfulCount);
    return list;
  }, [allReviews, starFilter, sort]);

  const shown = filtered.slice(0, visibleCount);
  const remaining = filtered.length - shown.length;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setVisibleCount(INITIAL_VISIBLE);
      setWriting(defaultOpenWrite);
    }
  };

  const submitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !comment.trim()) {
      toast.error("Please add a review title and comment.");
      return;
    }
    store.addReview({
      productId,
      author: author.trim() || "Verified Renter",
      city: city.trim() || store.location || "Paris",
      rating,
      subRatings,
      recommends,
      title: title.trim(),
      comment: comment.trim(),
      condition,
      verified: Boolean(store.rental),
    });
    setTitle("");
    setComment("");
    setWriting(false);
    setStarFilter(null);
    setSort("recent");
    setVisibleCount(INITIAL_VISIBLE);
    toast.success("Thank you! Your review has been published.");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Reviews · {productName}</DialogTitle>
          <DialogDescription>
            Ratings and feedback from IKEA Cirkulär renters.
          </DialogDescription>
        </DialogHeader>

        {/* IKEA-style overall rating + histogram + sub-ratings */}
        <div className="grid gap-6 border-y py-5 md:grid-cols-[auto_1fr_1fr]">
          <div className="pr-4">
            <p className="text-4xl font-bold tabular-nums">{summary.average.toFixed(1)}</p>
            <StarRating rating={summary.average} size="md" className="mt-1" />
            <p className="mt-1 text-sm text-muted-foreground">
              {summary.totalCount} {summary.totalCount === 1 ? "review" : "reviews"}
            </p>
            <p className="mt-2 text-xs font-bold">
              {summary.recommendPercent}% would recommend this product
            </p>
            <Button
              type="button"
              size="sm"
              variant={writing ? "outline" : "dark"}
              className="mt-4"
              onClick={() => setWriting((v) => !v)}
            >
              {writing ? "Cancel review" : "Write a review"}
            </Button>
          </div>

          {/* 5-star to 1-star clickable distribution bars */}
          <div className="space-y-1.5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Rating snapshot
            </p>
            {summary.distribution.map((row) => {
              const active = starFilter === row.stars;
              return (
                <button
                  key={row.stars}
                  type="button"
                  onClick={() => {
                    setStarFilter(active ? null : row.stars);
                    setVisibleCount(INITIAL_VISIBLE);
                  }}
                  className={cn(
                    "grid w-full cursor-pointer grid-cols-[2.5rem_1fr_2.2rem] items-center gap-2 rounded-sm px-1 py-0.5 text-xs transition-colors hover:bg-secondary",
                    active && "bg-info-soft font-bold",
                  )}
                >
                  <span className="text-left tabular-nums">{row.stars} ★</span>
                  <span className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full bg-foreground transition-all"
                      style={{ width: `${row.percent}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-muted-foreground">
                    {row.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* IKEA multidimensional sub-ratings */}
          <div className="space-y-2.5">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Average customer ratings
            </p>
            {SUB_LABELS.map(({ key, label }) => {
              const val = summary.subAverages[key];
              return (
                <div key={key} className="text-xs">
                  <div className="flex justify-between gap-2">
                    <span>{label}</span>
                    <span className="font-bold tabular-nums">{val.toFixed(1)} / 5</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(val / 5) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collapsible Write a Review Form */}
        {writing && (
          <form onSubmit={submitReview} className="space-y-4 border bg-secondary/50 p-4">
            <h3 className="text-lg font-bold">Write your review</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block">Overall rating</Label>
                <StarInput value={rating} onChange={setRating} label="Overall rating" />
              </div>
              <div>
                <Label className="mb-1.5 block">Would you recommend this product?</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={recommends ? "dark" : "outline"}
                    onClick={() => setRecommends(true)}
                  >
                    Yes
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={!recommends ? "dark" : "outline"}
                    onClick={() => setRecommends(false)}
                  >
                    No
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {SUB_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium">{label}</span>
                  <StarInput
                    value={subRatings[key]}
                    onChange={(v) => setSubRatings((s) => ({ ...s, [key]: v }))}
                    label={label}
                  />
                </div>
              ))}
            </div>

            <div>
              <Label htmlFor={`rev-title-${productId}`}>Review title</Label>
              <Input
                id={`rev-title-${productId}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience in a few words"
                maxLength={100}
                className="mt-1 bg-background"
                required
              />
            </div>

            <div>
              <Label htmlFor={`rev-comment-${productId}`}>Your review</Label>
              <textarea
                id={`rev-comment-${productId}`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the condition, comfort, and overall quality?"
                rows={3}
                maxLength={600}
                required
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`rev-name-${productId}`}>Your name (optional)</Label>
                <Input
                  id={`rev-name-${productId}`}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Camille"
                  maxLength={50}
                  className="mt-1 bg-background"
                />
              </div>
              <div>
                <Label htmlFor={`rev-city-${productId}`}>City</Label>
                <Input
                  id={`rev-city-${productId}`}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Paris"
                  maxLength={50}
                  className="mt-1 bg-background"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setWriting(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="dark" size="sm">
                Submit review
              </Button>
            </div>
          </form>
        )}

        {/* Controls: count, active filter, sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold">
              Showing {shown.length} of {filtered.length} reviews
            </span>
            {starFilter !== null && (
              <button
                type="button"
                onClick={() => setStarFilter(null)}
                className="rounded-full bg-info-soft px-3 py-0.5 text-xs font-bold text-primary hover:underline"
              >
                {starFilter} ★ only ×
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-bold">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs font-normal"
            >
              <option value="recent">Most recent</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
              <option value="helpful">Most helpful</option>
            </select>
          </label>
        </div>

        {/* Review list (initially only 3!) */}
        {shown.length === 0 ? (
          <p className="bg-secondary p-6 text-center text-sm text-muted-foreground">
            No reviews match this star filter.{" "}
            <button
              type="button"
              className="font-bold text-primary underline"
              onClick={() => setStarFilter(null)}
            >
              Show all reviews
            </button>
          </p>
        ) : (
          <ul className="divide-y">
            {shown.map((r: ProductReview) => {
              const voted = (store.helpfulIds ?? []).includes(r.id);
              return (
                <li key={r.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StarRating rating={r.rating} size="sm" />
                      <span className="text-xs text-muted-foreground">
                        {dateFmt.format(new Date(r.createdAt))}
                      </span>
                    </div>
                    <ConditionBadge condition={r.condition} />
                  </div>
                  <h4 className="mt-2 font-bold">{r.title}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">{r.comment}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
                      <span className="font-bold text-foreground">
                        {r.author} · {r.city}
                      </span>
                      {r.verified && (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="size-3.5" />
                          Verified renter
                        </span>
                      )}
                      {r.recommends && <span>· Recommends this product</span>}
                    </p>
                    <button
                      type="button"
                      onClick={() => store.toggleHelpful(r.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                        voted
                          ? "border-primary bg-info-soft text-primary"
                          : "border-border hover:border-foreground",
                      )}
                    >
                      <ThumbsUp className="size-3" />
                      Helpful ({r.helpfulCount})
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {remaining > 0 && (
          <div className="pt-2 text-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            >
              Show more reviews ({remaining} remaining)
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

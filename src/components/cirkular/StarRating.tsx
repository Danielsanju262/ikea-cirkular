import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
};

/** IKEA-style charcoal 5-star rating display supporting partial fills. */
export function StarRating({ rating, size = "md", className }: StarRatingProps) {
  const iconSize = SIZE_MAP[size];
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, rating - (star - 1)));
        if (fill >= 0.75) {
          return (
            <Star
              key={star}
              className={cn(iconSize, "fill-foreground text-foreground")}
              aria-hidden="true"
            />
          );
        }
        if (fill >= 0.25) {
          return (
            <span key={star} className={cn("relative inline-block", iconSize)} aria-hidden="true">
              <Star className={cn(iconSize, "text-muted-foreground/40")} />
              <span className="absolute inset-0 w-1/2 overflow-hidden">
                <Star className={cn(iconSize, "fill-foreground text-foreground")} />
              </span>
            </span>
          );
        }
        return (
          <Star
            key={star}
            className={cn(iconSize, "text-muted-foreground/40")}
            aria-hidden="true"
          />
        );
      })}
    </span>
  );
}

interface StarInputProps {
  value: number;
  onChange: (value: 1 | 2 | 3 | 4 | 5) => void;
  label: string;
}

export function StarInput({ value, onChange, label }: StarInputProps) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label={label}>
      {([1, 2, 3, 4, 5] as const).map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onClick={() => onChange(star)}
            className="cursor-pointer rounded-sm p-0.5 transition-colors hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star
              className={cn(
                "size-5",
                active ? "fill-foreground text-foreground" : "text-muted-foreground/40",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

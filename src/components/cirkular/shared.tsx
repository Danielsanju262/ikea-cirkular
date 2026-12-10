import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { CONDITIONS, type ConditionId } from "@/data/inventory";
import { imageUrl } from "@/data/images";
import { getPackage } from "@/data/packages";
import { isPackageComplete } from "@/lib/builder";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";
import { Button } from "@/components/ui/button";

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("mx-auto max-w-7xl px-4 py-8 sm:px-6", className)}>{children}</main>;
}

export function Photo({
  image,
  alt,
  className,
  priority = false,
  width = 720,
  height = 720,
}: {
  image: string;
  alt: string;
  className?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}) {
  return (
    <img
      src={imageUrl(image)}
      alt={alt}
      width={width}
      height={height}
      {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      className={cn("object-cover", className)}
    />
  );
}

const CONDITION_STYLE: Record<ConditionId, string> = {
  "comme-neuf": "bg-success-soft text-success",
  "tres-bon-etat": "bg-info-soft text-primary",
  "bon-etat": "bg-secondary text-foreground",
};

export function ConditionBadge({ condition }: { condition: ConditionId }) {
  const c = CONDITIONS[condition];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-bold",
        CONDITION_STYLE[condition],
      )}
    >
      {c.french}
      <span className="font-normal">&nbsp;· {c.english}</span>
    </span>
  );
}

/** IKEA-style yellow price label for a monthly amount. */
export function MonthlyPrice({ amount, size = "md" }: { amount: number; size?: "md" | "lg" }) {
  return (
    <span className="price-tag">
      <span className={size === "lg" ? "text-3xl" : "text-xl"}>{formatEuro(amount)}</span>
      <span className="text-xs">/month</span>
    </span>
  );
}

const STEPS = [
  { label: "Package", to: "/packages" },
  { label: "Furniture", to: "/build" },
  { label: "Add-ons", to: "/add-ons" },
  { label: "Cart", to: "/cart" },
  { label: "Checkout", to: "/checkout" },
] as const;

export function StepBar({ current }: { current: 1 | 2 | 3 | 4 | 5 }) {
  const { builder } = useCirkular();
  const pkg = builder.packageId ? getPackage(builder.packageId) : undefined;
  const packageComplete = pkg ? isPackageComplete(pkg, builder.tier, builder.selections) : false;

  return (
    <ol className="mb-8 flex items-center gap-2 overflow-x-auto text-sm" aria-label="Steps">
      {STEPS.map((step, i) => {
        const n = i + 1;
        const done = n < current;
        const canJumpForward = n > current && packageComplete;
        const clickable = done || canJumpForward;
        return (
          <li key={step.label} className="flex shrink-0 items-center gap-2">
            {i > 0 && <span className="h-px w-4 bg-border sm:w-8" />}
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full text-xs font-bold",
                n === current && "bg-primary text-primary-foreground",
                done && "bg-foreground text-background",
                n > current && "bg-secondary text-muted-foreground",
              )}
            >
              {done ? <Check className="size-3.5" /> : n}
            </span>
            {clickable ? (
              <Link to={step.to} className="font-bold underline-offset-4 hover:underline">
                {step.label}
              </Link>
            ) : (
              <span className={n === current ? "font-bold" : "text-muted-foreground"}>
                {step.label}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {children ?? (
          <Button asChild variant="dark" size="lg">
            <Link to="/packages">Browse packages</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

export function LoadingBlock() {
  return (
    <div className="py-24 text-center text-sm text-muted-foreground" role="status">
      Loading your selection…
    </div>
  );
}

export function SummaryRow({
  label,
  value,
  strong = false,
  hint,
}: {
  label: string;
  value: string;
  strong?: boolean;
  hint?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-2", strong && "font-bold")}>
      <dt className="min-w-0 text-sm">
        {label}
        {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      </dt>
      <dd className={cn("shrink-0 text-sm tabular-nums", strong && "text-base")}>{value}</dd>
    </div>
  );
}
